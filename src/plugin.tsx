import {
  registerCommercePlugin as registerPlugin,
  Resource,
} from '@builder.io/commerce-plugin-tools';
import pkg from '../package.json';
import appState from '@builder.io/app-context';
import uniq from 'lodash/uniq';
import isEqual from 'lodash/isEqual';
import { action } from 'mobx';
import {
  getTranslationModelTemplate,
  getTranslationModel,
  translationModelName,
} from './model-template';
import {
  registerBulkAction,
  registerContentAction,
  registerContextMenuAction,
  CustomReactEditorProps,
  fastClone,
  registerEditorOnLoad,
} from './plugin-helpers';
import { LokaliseConfigurationEditor } from './lokalise-configuration-editor';
import { LokaliseApi, Project, setGlobalApi } from './lokalise';
import { showJobNotification, showOutdatedNotifications, showConfigurationNotification } from './snackbar-utils';
import { LokaliseTranslationWorkflow } from './translation-workflow';
// ConfigurationDialog will be created inline to avoid import issues
import { Builder } from '@builder.io/react';
import React from 'react';
import { getTranslateableFields } from '@builder.io/utils';
import hash from 'object-hash';
import stringify from 'fast-json-stable-stringify';
// translation status that indicate the content is being queued for translations
const enabledTranslationStatuses = ['pending', 'local'];

function updatePublishCTA(content: any, translationModel: any) {
  let publishButtonText = undefined;
  let publishedToastMessage = undefined;

  // establish that it's a job's content entry that we are currently in
  if (content.modelId === translationModel?.id) {
    const pluginSettings = appState.user.organization?.value?.settings?.plugins?.get(pkg.name);
    if (!pluginSettings) {
      return;
    }

    const enableJobAutoAuthorization = pluginSettings.get('enableJobAutoAuthorization');

    // if 'enableJobAutoAuthorization' is undefined then assume it to be true and proceed likewise
    if (enableJobAutoAuthorization === undefined || enableJobAutoAuthorization === true) {
      publishButtonText = 'Send to Lokalise';
      publishedToastMessage = 'Sent to Lokalise';
    } else {
      publishButtonText = 'Create Task';
      publishedToastMessage = 'Task Created';
    }
  }

  appState.designerState.editorOptions.publishButtonText = publishButtonText;
  appState.designerState.editorOptions.publishedToastMessage = publishedToastMessage;
}

// ============================================================================
// LOKALISE TRANSLATION PLUGIN FOR BUILDER.IO
// ============================================================================
// This plugin integrates Builder.io with Lokalise (translation management service)
// Architecture:
// - Frontend Plugin (this file): Handles UI, registration, workflow management
// - Backend API: Express.js server deployed on Railway (lokalise-backend/)
// - Data Flow: Builder.io → Plugin → Backend → Lokalise API
// - Storage: Plugin settings in Builder.io + localStorage fallback
// - Models: Creates 'translation-job' model for managing translation workflows
// ============================================================================

console.log(`🚀 Lokalise Plugin v${pkg.version} loaded`);

// ============================================================================
// DEVELOPMENT UTILITIES
// ============================================================================
// Development override - force clear plugin settings only when needed
// Usage: Add ?resetPlugin=true to URL to clear all plugin settings
// This is useful when testing configuration flows or debugging state issues
const isDevelopment = window.location.hostname === 'localhost' || 
                     window.location.hostname.includes('dev') ||
                     window.location.search.includes('resetPlugin=true');

if (isDevelopment && window.location.search.includes('resetPlugin=true')) {
  console.log('🧹 Clearing plugin settings for development');
  try {
    // Clear both possible plugin name variations
    appState.user.organization?.value?.settings?.plugins?.delete('@builder.io/plugin-lokalise');
    appState.user.organization?.value?.settings?.plugins?.delete(pkg.name);
    console.log('✅ Cleared Builder.io plugin settings');
  } catch (error) {
    console.warn('⚠️ Could not clear plugin settings:', error);
  }
  
  // Clear localStorage too
  try {
    localStorage.removeItem(`lokalise-plugin-${pkg.name}`);
    localStorage.removeItem(`lokalise-plugin-@builder.io/plugin-lokalise`);
    // Clear any lokalise-related keys
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.includes('lokalise')) {
        localStorage.removeItem(key);
      }
    }
    console.log('✅ Cleared localStorage');
  } catch (error) {
    console.warn('⚠️ Could not clear localStorage:', error);
  }
  
  // Set force configuration flag
  localStorage.setItem('force-lokalise-config', 'true');
  
  // Force page reload to reset plugin state
  console.log('🔄 Reloading page to reset plugin state...');
  setTimeout(() => {
    window.location.href = window.location.href.replace(/[?&]resetPlugin=true/, '');
  }, 1000);
}

// ============================================================================
// DEBUG UTILITIES (Available in browser console)
// ============================================================================
// Manual reset function for reliable configuration clearing
(window as any).resetLokalisePlugin = () => {
  console.log('🧹 Manually resetting Lokalise plugin...');
  
  // Clear Builder.io settings more aggressively
  try {
    const pluginSettings = appState.user.organization?.value?.settings?.plugins;
    if (pluginSettings) {
      // Clear all possible plugin name variations
      pluginSettings.delete('@builder.io/plugin-lokalise');
      pluginSettings.delete(pkg.name);
      pluginSettings.delete('@hgillispie/lokalise-plugin');
      
      // Force clear all fields if the plugin still exists
      const remaining = pluginSettings.get(pkg.name);
      if (remaining) {
        remaining.clear();
        console.log('🔧 Force cleared remaining plugin data');
      }
    }
    console.log('✅ Cleared Builder.io plugin settings');
  } catch (error) {
    console.warn('⚠️ Could not clear plugin settings:', error);
  }
  
  // Clear all possible localStorage variations
  try {
    localStorage.removeItem(`lokalise-plugin-${pkg.name}`);
    localStorage.removeItem(`lokalise-plugin-@builder.io/plugin-lokalise`);
    localStorage.removeItem('lokalise-plugin-@hgillispie/lokalise-plugin');
    // Also clear any potential cached keys
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.includes('lokalise')) {
        localStorage.removeItem(key);
        console.log('🧹 Cleared cached key:', key);
      }
    }
    console.log('✅ Cleared localStorage');
  } catch (error) {
    console.warn('⚠️ Could not clear localStorage:', error);
  }
  
  // Set a flag to force configuration dialog on next load
  localStorage.setItem('force-lokalise-config', 'true');
  
  console.log('🔄 Please refresh the page to see configuration dialog');
  return 'Plugin reset complete. Refresh the page.';
};

// Test function to manually trigger Lokalise workflow
// Usage: In browser console, call window.testLokaliseWorkflow()
// This helps debug translation job publishing and content state
(window as any).testLokaliseWorkflow = () => {
  console.log('🧪 Manual Lokalise workflow test triggered');
  const currentContent = appState.designerState.editingContentModel;
  if (currentContent) {
    console.log('📋 Current content:', currentContent.toJSON());
    console.log('🔍 Model ID:', currentContent.modelId);
    console.log('📊 Published state:', currentContent.published);
  } else {
    console.log('❌ No content currently being edited');
  }
};

// ============================================================================
// PLUGIN REGISTRATION WITH BUILDER.IO
// ============================================================================
// This registers the plugin with Builder.io's commerce plugin system
// - Creates plugin settings UI for backendUrl, apiToken, projectId
// - Sets up the main plugin callback that initializes all functionality
// - Defines required configuration fields with validation
registerPlugin(
  {
    name: 'Lokalise',
    id: pkg.name,
    settings: [
      {
        name: 'backendUrl',
        type: 'string',
        required: true,
        defaultValue: 'https://talented-delight-production.up.railway.app',
        helperText: 'URL of your Lokalise backend API server (deployed on Railway or other platform)',
      },
      {
        name: 'apiToken',
        type: 'string',
        required: true,
        helperText: 'Get your API token from Profile > API tokens in Lokalise dashboard',
      },
      {
        name: 'projectId',
        type: 'string',
        required: true,
        helperText: 'Your Lokalise project ID',
      },
    ],
    onSave: async actions => {
      const pluginPrivateKey = await appState.globalState.getPluginPrivateKey(pkg.name);
      if (!getTranslationModel()) {
        console.log('📝 Adding translation model');
        actions.addModel(
          getTranslationModelTemplate(pluginPrivateKey, appState.user.apiKey, pkg.name) as any
        );
      }
    },
    ctaText: `Connect your Lokalise account`,
    noPreviewTypes: true,
  },
  // ============================================================================
// MAIN PLUGIN INITIALIZATION CALLBACK
// ============================================================================
// This callback runs when the plugin is loaded and settings are available
// It initializes:
// - API clients (LokaliseApi, LokaliseTranslationWorkflow)
// - Configuration validation and localStorage fallback
// - Translation job publishing handlers
// - UI components and actions
// - Project/resource integration
async (settings) => {
    console.log('🔥 CALLBACK STARTED - Plugin registration callback executing!');
    console.log('✅ Plugin registered successfully! Settings:', settings);
    console.log('📋 Settings data:', settings.toJSON());
    console.log('🎯 Starting plugin initialization...');
    try {
      console.log('🔧 Creating API instances...');
      const copyLokaliseLocales = settings.get('copyLokaliseLocales');
      
      // ========================================================================
      // CONFIGURATION VALIDATION AND FALLBACK SYSTEM
      // ========================================================================
      // Check if configuration is complete and show snackbar if missing
      // The plugin uses a dual storage approach:
      // 1. Primary: Builder.io plugin settings (synced across org)
      // 2. Fallback: localStorage (survives page refreshes when primary fails)
      // If ANY required setting is missing, show configuration dialog
      let backendUrl = settings.get('backendUrl');
      const apiToken = settings.get('apiToken');
      const projectId = settings.get('projectId');
      
      // Fallback: try to read from localStorage if not in settings
      if (!backendUrl) {
        try {
          const localStorageData = localStorage.getItem(`lokalise-plugin-${pkg.name}`);
          if (localStorageData) {
            const parsed = JSON.parse(localStorageData);
            backendUrl = parsed.backendUrl;
            console.log('🔄 Loaded backendUrl from localStorage:', backendUrl);
          }
        } catch (e) {
          console.warn('Could not read from localStorage:', e);
        }
      }
      
      // Final fallback: use default Railway backend URL if still no backend URL
      if (!backendUrl) {
        backendUrl = 'https://talented-delight-production.up.railway.app';
        console.log('🔧 Using default backend URL:', backendUrl);
      }
      
      // Check for force configuration flag
      const forceConfig = localStorage.getItem('force-lokalise-config') === 'true';
      if (forceConfig) {
        localStorage.removeItem('force-lokalise-config');
        console.log('🔧 Force configuration flag detected');
      }
      
      console.log('🔍 Configuration check:', { backendUrl, apiToken: !!apiToken, projectId, forceConfig });
      
      // Create API instance with loaded configuration
      const api = new LokaliseApi(backendUrl, apiToken, projectId);
      setGlobalApi(api); // Set the global API instance
      console.log('✅ LokaliseApi created');
      
      // Show configuration dialog if:
      // 1. API token or project ID is missing, OR
      // 2. Force configuration flag is set
      if (!apiToken || !projectId || forceConfig) {
        console.log('⚠️ Incomplete configuration detected, showing snackbar');
        setTimeout(() => {
          showConfigurationNotification(() => {
            console.log('🔧 Opening configuration dialog...');
            // Create and show custom configuration dialog
            const dialogContainer = document.createElement('div');
            dialogContainer.id = 'lokalise-config-dialog';
            document.body.appendChild(dialogContainer);
            
            // ================================================================
            // CONFIGURATION DIALOG (HTML Modal)
            // ================================================================
            // Create a simple HTML modal instead of React components to avoid dependency issues
            // This modal:
            // - Pre-populates with current settings
            // - Validates all required fields
            // - Saves to both Builder.io settings AND localStorage
            // - Reinitializes API clients without page reload
            const modal = document.createElement('div');
            modal.style.cssText = `
              position: fixed;
              top: 0;
              left: 0;
              width: 100%;
              height: 100%;
              background: rgba(0, 0, 0, 0.5);
              display: flex;
              align-items: center;
              justify-content: center;
              z-index: 10000;
            `;
            
            const dialog = document.createElement('div');
            dialog.style.cssText = `
              background: white;
              border-radius: 8px;
              padding: 24px;
              width: 90%;
              max-width: 500px;
              box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
            `;
            
            dialog.innerHTML = `
              <h2 style="margin: 0 0 20px 0; font-size: 20px; font-weight: 500;">Configure Lokalise Settings</h2>
              <form id="lokalise-config-form">
                <div style="margin-bottom: 16px;">
                  <label style="display: block; margin-bottom: 4px; font-weight: 500;">Backend URL</label>
                  <input 
                    type="text" 
                    id="backend-url" 
                    value="${settings.get('backendUrl') || 'https://talented-delight-production.up.railway.app'}"
                    style="width: 100%; padding: 8px 12px; border: 1px solid #ccc; border-radius: 4px; font-size: 16px;"
                    required
                  />
                  <small style="color: #666; font-size: 12px;">URL of your Lokalise backend API server</small>
                </div>
                <div style="margin-bottom: 16px;">
                  <label style="display: block; margin-bottom: 4px; font-weight: 500;">API Token</label>
                  <input 
                    type="password" 
                    id="api-token" 
                    value="${settings.get('apiToken') || ''}"
                    style="width: 100%; padding: 8px 12px; border: 1px solid #ccc; border-radius: 4px; font-size: 16px;"
                    required
                  />
                  <small style="color: #666; font-size: 12px;">Get from Profile > API tokens in Lokalise dashboard</small>
                </div>
                <div style="margin-bottom: 20px;">
                  <label style="display: block; margin-bottom: 4px; font-weight: 500;">Project ID</label>
                  <input 
                    type="text" 
                    id="project-id" 
                    value="${settings.get('projectId') || ''}"
                    style="width: 100%; padding: 8px 12px; border: 1px solid #ccc; border-radius: 4px; font-size: 16px;"
                    required
                  />
                  <small style="color: #666; font-size: 12px;">Your Lokalise project ID</small>
                </div>
                <div style="display: flex; gap: 12px; justify-content: flex-end;">
                  <button type="button" id="cancel-btn" style="padding: 8px 16px; border: 1px solid #ccc; background: white; border-radius: 4px; cursor: pointer;">Cancel</button>
                  <button type="submit" id="save-btn" style="padding: 8px 16px; border: none; background: #1976d2; color: white; border-radius: 4px; cursor: pointer;">Save Configuration</button>
                </div>
              </form>
            `;
            
            modal.appendChild(dialog);
            document.body.appendChild(modal);
            
            // Handle form submission
            const form = document.getElementById('lokalise-config-form') as HTMLFormElement;
            const cancelBtn = document.getElementById('cancel-btn') as HTMLButtonElement;
            
            const cleanup = () => {
              if (modal.parentNode) {
                modal.parentNode.removeChild(modal);
              }
            };
            
            form.addEventListener('submit', (e) => {
              e.preventDefault();
              const backendUrl = (document.getElementById('backend-url') as HTMLInputElement).value;
              const apiToken = (document.getElementById('api-token') as HTMLInputElement).value;
              const projectId = (document.getElementById('project-id') as HTMLInputElement).value;
              
              // ============================================================
              // DUAL STORAGE PERSISTENCE STRATEGY
              // ============================================================
              // Save configuration - try multiple approaches to ensure persistence
              // Why dual storage? 
              // - Builder.io settings sometimes don't persist immediately
              // - localStorage ensures settings survive page refreshes
              // - Both are checked during initialization for maximum reliability
              
              // 1. Save to main settings (where apiToken/projectId are stored)
              settings.set('backendUrl', backendUrl);
              settings.set('apiToken', apiToken);
              settings.set('projectId', projectId);
              
              // 2. Save to organization plugin settings  
              const pluginSettings = appState.user.organization?.value?.settings?.plugins?.get(pkg.name);
              if (pluginSettings) {
                pluginSettings.set('backendUrl', backendUrl);
                pluginSettings.set('apiToken', apiToken);
                pluginSettings.set('projectId', projectId);
              }
              
              // 3. Try to force persistence by calling save/commit if available
              if (typeof settings.commit === 'function') {
                settings.commit();
              }
              if (pluginSettings && typeof pluginSettings.commit === 'function') {
                pluginSettings.commit();
              }
              
              // 4. Also save to localStorage as backup
              try {
                localStorage.setItem(`lokalise-plugin-${pkg.name}`, JSON.stringify({
                  backendUrl,
                  apiToken,
                  projectId,
                  timestamp: Date.now()
                }));
              } catch (e) {
                console.warn('Could not save to localStorage:', e);
              }
              
              console.log('✅ Configuration saved to both locations:', { backendUrl, apiToken, projectId });
              
              // Debug: Check what was actually saved
              console.log('🔍 Verifying saved settings:');
              console.log('  - Main settings:', {
                backendUrl: settings.get('backendUrl'),
                apiToken: !!settings.get('apiToken'),
                projectId: settings.get('projectId')
              });
              console.log('  - Plugin settings:', {
                backendUrl: pluginSettings?.get('backendUrl'),
                apiToken: !!pluginSettings?.get('apiToken'),
                projectId: pluginSettings?.get('projectId')
              });
              
              // Show success message
              appState.snackBar.show('Lokalise configuration saved successfully!', 3000);
              
              // Reinitialize the API instances instead of reloading the page
              setTimeout(() => {
                console.log('🔄 Reinitializing Lokalise API...');
                api.init().then(() => {
                  console.log('✅ API reinitialized with new settings');
                });
                // Note: LokaliseTranslationWorkflow doesn't have an init method
                console.log('✅ Configuration update complete');
              }, 500);
              cleanup();
            });
            
            cancelBtn.addEventListener('click', cleanup);
            modal.addEventListener('click', (e) => {
              if (e.target === modal) cleanup();
            });
          });
        }, 2000); // Show after 2 seconds to let the interface load
      }
      
      const workflow = new LokaliseTranslationWorkflow();
      console.log('✅ LokaliseTranslationWorkflow created');

    // ========================================================================
    // TRANSLATION JOB PUBLISHING SYSTEM
    // ========================================================================
    // Handle translation job publishing - wait for model to be created
    // This system:
    // - Monitors when translation jobs are published in Builder.io
    // - Automatically sends job data to Lokalise via LokaliseTranslationWorkflow
    // - Uses polling fallback if contentPublished event is unavailable
    // - Validates job has actual content before sending to Lokalise
    const setupPublishHandler = (retryCount = 0) => {
      const translationModel = getTranslationModel();
      console.log(`🔍 Translation model check (attempt ${retryCount + 1}):`, translationModel);
      console.log('🔍 Translation model name we are looking for:', translationModelName);
      console.log('🔍 Available models:', appState.models.result.map(m => m.name));
      
      // ================================================================
      // TRANSLATION MODEL FOUND - SETUP EVENT HANDLERS
      // ================================================================
      if (translationModel) {
        console.log('📝 Setting up translation job publish handler for model:', translationModel.name);
        console.log('🔍 Translation model ID:', translationModel.id);
        console.log('🔍 Available appState.globalState properties:');
        console.log(Object.keys(appState.globalState));
        
        // ============================================================
        // EVENT SYSTEM: Try different approaches for job publishing
        // ============================================================
        // Primary: Use contentPublished event if available
        // Fallback: Polling-based detection of published state changes
        // Try different event approaches
        if (appState.globalState.contentPublished) {
          console.log('✅ Found contentPublished event');
          appState.globalState.contentPublished.subscribe(action((content: any) => {
            console.log('📢 Content published event triggered!');
            console.log('📋 Event content:', content);
            console.log('🔍 Event content modelId:', content.modelId);
            console.log('🔍 Expected modelId:', translationModel.id);
            console.log('🔍 ModelIds match:', content.modelId === translationModel.id);
            
            if (content.modelId === translationModel.id) {
              console.log('🚀 Translation job published - sending to Lokalise');
              workflow.sendJobToLokalise(content).catch(error => {
                console.error('💥 Error sending job to Lokalise:', error);
                appState.snackBar.show(`Error sending to Lokalise: ${error.message}`);
              });
            } else {
              console.log('❌ Model ID mismatch - ignoring publish event');
            }
          }));
        } else {
          console.log('❌ contentPublished event not found');
          console.log('🔍 Trying alternative approach...');
          
          // ========================================================
          // FALLBACK: POLLING-BASED PUBLISH DETECTION
          // ========================================================
          // Alternative: Watch for changes in editing content model
          // This monitors the editingContentModel for publish state changes
          // Only active when user is working on translation jobs
          let lastPublishedState = null;
          const checkPublishState = () => {
            const current = appState.designerState.editingContentModel;
            
            // Only poll when we're actually on a translation job
            if (current && current.modelId === translationModel.id) {
              // Initialize lastPublishedState if it's null
              if (lastPublishedState === null) {
                lastPublishedState = current.published;
                console.log('🔄 Initialized state tracking for:', current.id, 'state:', current.published);
                return;
              }
              
              if (current.published === 'published' && lastPublishedState !== 'published') {
                // Validate that we have actual content entries before sending
                const jobData = current.data?.toJSON ? current.data.toJSON() : current.data;
                const entries = jobData?.entries || [];
                
                if (entries.length === 0) {
                  console.log('❌ Skipping empty translation job (no entries)');
                  lastPublishedState = current.published;
                  return;
                }
                
                // Check if entries have actual content references
                const validEntries = entries.filter(entry => entry.content && entry.content.id);
                if (validEntries.length === 0) {
                  console.log('❌ Skipping translation job with no valid content references');
                  lastPublishedState = current.published;
                  return;
                }
                
                console.log('🚀 Translation job published (via state change) - sending to Lokalise');
                console.log('📋 Current job data before sending:', {
                  id: current.id,
                  data: current.data,
                  dataJSON: current.data ? current.data.toJSON() : 'no data method',
                  rawData: current.toJSON().data,
                  validEntriesCount: validEntries.length,
                });
                workflow.sendJobToLokalise(current).catch(error => {
                  console.error('💥 Error sending job to Lokalise:', error);
                  appState.snackBar.show(`Error sending to Lokalise: ${error.message}`);
                });
              }
              lastPublishedState = current.published;
            }
          };
          
          // Simpler polling approach - just check when we're on translation jobs
          console.log('⏰ Setting up polling for translation jobs every 3 seconds');
          setInterval(() => {
            const current = appState.designerState.editingContentModel;
            if (current && current.modelId === translationModel.id) {
              checkPublishState();
            }
          }, 3000);
        }
      } else if (retryCount < 10) {
        // Retry up to 10 times with exponential backoff
        const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
        console.log(`⏳ Translation model not found, retrying in ${delay}ms (attempt ${retryCount + 1}/10)`);
        setTimeout(() => setupPublishHandler(retryCount + 1), delay);
      } else {
        console.error('❌ Failed to find translation model after 10 attempts');
      }
    };
    
    // Start trying to set up the publish handler
    setupPublishHandler();

    // ========================================================================
    // EDITOR LIFECYCLE HOOKS
    // ========================================================================
    // Register hooks that run when the Builder.io editor loads
    // These handle:
    // - Dynamic publish button text updates
    // - Translation status monitoring
    // - Outdated content detection and notifications
    registerEditorOnLoad(({ safeReaction }) => {
      safeReaction(
        () => {
          return String(appState.designerState.editingContentModel?.lastUpdated || '');
        },
        async shouldCheck => {
          if (!shouldCheck) {
            return;
          }

          updatePublishCTA(appState.designerState.editingContentModel, getTranslationModel());

          const translationStatus = appState.designerState.editingContentModel.meta.get(
            'translationStatus'
          );
          const translationRequested = appState.designerState.editingContentModel.meta.get(
            'translationRequested'
          );

          // check if there's pending translation
          const isFresh =
            appState.designerState.editingContentModel.lastUpdated > new Date(translationRequested);
          if (!isFresh) {
            return;
          }
          const content = fastClone(appState.designerState.editingContentModel);
          const isPending = translationStatus === 'pending';
          const projectId = content.meta?.translationBatch?.projectId;
          if (isPending && projectId && content.published === 'published') {
            const lastPublishedContent = await fetch(
              `https://cdn.builder.io/api/v3/content/${appState.designerState.editingModel.name}/${content.id}?apiKey=${appState.user.apiKey}&cachebust=true`
            ).then(res => res.json());
            const res = await api.getProject(projectId);
            const sourceLocale = res.project?.base_language_iso;
            const translatableFields = getTranslateableFields(
              lastPublishedContent,
              sourceLocale,
              ''
            );
            const currentRevision = hash(stringify(translatableFields), {
              encoding: 'base64',
            });
            appState.designerState.editingContentModel.meta.set(
              'translationRevisionLatest',
              currentRevision
            );
            if (currentRevision !== content.meta.translationRevision) {
              showOutdatedNotifications(async () => {
                appState.globalState.showGlobalBlockingLoading('Contacting Lokalise ....');
                // Extract content and update in Lokalise
                const { keys, jsonData } = await api.extractContentForTranslation(lastPublishedContent);
                await api.uploadFile({
                  data: JSON.stringify(jsonData),
                  filename: `${lastPublishedContent.id}.json`,
                  lang_iso: sourceLocale,
                });
                appState.globalState.hideGlobalBlockingLoading();
              });
            }
          }
        },
        {
          fireImmediately: true,
        }
      );
    });

    // ========================================================================
    // LOCALE SYNCHRONIZATION
    // ========================================================================
    // assign locales to custom targeting attributes
    // This syncs available locales from all Lokalise projects to Builder.io
    // enabling users to use Lokalise languages in Builder.io targeting
    Builder.nextTick(async () => {
      try {
        const projectResponse = await api.getAllProjects();
        const allProjects = projectResponse.projects || [];
        
        const lokaliseLocales = uniq(
          allProjects
            .filter(project => project.languages && Array.isArray(project.languages))
            .map(project =>
              project.languages
                .map(lang => lang.lang_iso)
            )
            .reduce((acc, val) => acc.concat(val), [])
        );
        
        const currentLocales = appState.user.organization.value.customTargetingAttributes
          ?.get('locale')
          ?.toJSON();

        let combinedLocales = [...new Set([...lokaliseLocales, ...currentLocales?.enum || []])];

        if (copyLokaliseLocales) {
          // merge builder locales with lokalise locales (all unique locales)
          if (!isEqual(currentLocales?.enum, combinedLocales)) {
            appState.user.organization.value.customTargetingAttributes?.get('locale').set('enum', combinedLocales);
          }
        }
      } catch (error) {
        console.warn('Could not sync locales from Lokalise:', error);
        // Continue plugin loading even if locale sync fails
      }
    });
    // ========================================================================
    // CONTENT ACTIONS REGISTRATION
    // ========================================================================
    // Register various actions that appear in Builder.io content lists and editors
    // These actions allow users to manage translation workflows directly from content
    
    // ========================================================================
    // BULK ACTION: "Translate" - Add multiple content items to translation jobs
    // ========================================================================
    // create a new action on content to add to job
    registerBulkAction({
      label: 'Translate',
      showIf(selectedContentIds, content, model) {
        console.log('🔍 Bulk action Translate - checking showIf:', {selectedContentIds, model: model?.name});
        const translationModel = getTranslationModel();
        if (!model || model.name === translationModel.name) {
          return false;
        }

        const hasDraftOrTranslationPending = selectedContentIds.find(id => {
          const fullContent = content.find(entry => entry.id === id);
          return (
            fullContent.published !== 'published' ||
            enabledTranslationStatuses.includes(fullContent.meta?.get('translationStatus'))
          );
        });
        return appState.user.can('publish') && !hasDraftOrTranslationPending;
      },
      async onClick(actions, selectedContentIds, contentEntries) {
        let translationJobId = await pickTranslationJob();
        const selectedContent = selectedContentIds.map(id =>
          contentEntries.find(entry => entry.id === id)
        );
        if (translationJobId === null) {
          const name = await appState.dialogs.prompt({
            placeholderText: 'Enter a name for your new job',
          });
          if (name) {
            const localJob = await api.createLocalJob(name, selectedContent);
            translationJobId = localJob.id;
          }
        } else if (translationJobId) {
          // adding content to an already created job
          await api.updateLocalJob(translationJobId, selectedContent);
        }
        await Promise.all(
          selectedContent.map(entry =>
            appState.updateLatestDraft({
              id: entry.id,
              modelId: entry.modelId,
              meta: {
                ...fastClone(entry.meta),
                translationStatus: 'local',
                translationJobId,
              },
            })
          )
        );
        actions.refreshList();
        showJobNotification(translationJobId);
      },
    });
    // ========================================================================
    // CONTEXT MENU ACTIONS: Element-level translation control
    // ========================================================================
    // These actions appear when right-clicking on elements in the visual editor
    // Allow granular control over what gets translated at the element level
    
    const transcludedMetaKey = 'excludeFromTranslation';
    registerContextMenuAction({
      label: 'Exclude from future translations',
      showIf(selectedElements) {
        if (selectedElements.length !== 1) {
          // todo maybe apply for multiple
          return false;
        }
        const element = selectedElements[0];
        const isExcluded = element.meta?.get(transcludedMetaKey);
        return element.component?.name === 'Text' && !isExcluded;
      },
      onClick(elements) {
        elements.forEach(el => el.meta.set('excludeFromTranslation', true));
      },
    });

    registerContextMenuAction({
      label: 'Include in future translations',
      showIf(selectedElements) {
        if (selectedElements.length !== 1) {
          // todo maybe apply for multiple
          return false;
        }
        const element = selectedElements[0];
        const isExcluded = element.meta?.get(transcludedMetaKey);
        return element.component?.name === 'Text' && isExcluded;
      },
      onClick(elements) {
        elements.forEach(el => el.meta.set('excludeFromTranslation', false));
      },
    });

    registerContentAction({
      label: 'Add to translation job',
      showIf(content, model) {
        console.log('🔍 Content action Add to translation job - checking showIf:', {contentId: content?.id, model: model?.name});
        const translationModel = getTranslationModel();
        return (
          content.published === 'published' &&
          model.name !== translationModel.name &&
          !enabledTranslationStatuses.includes(content.meta?.get('translationStatus'))
        );
      },
      async onClick(content) {
        console.log('🎯 Add to translation job - onClick triggered for:', content.id);
        let translationJobId = await pickTranslationJob();
        if (translationJobId === null) {
          const name = await appState.dialogs.prompt({
            placeholderText: 'Enter a name for your new job',
          });
          if (name) {
            const localJob = await api.createLocalJob(name, [content]);
            translationJobId = localJob.id;
          }
        } else if (translationJobId) {
          // adding content to an already created job
          await api.updateLocalJob(translationJobId, [content]);
        }

        await appState.updateLatestDraft({
          id: content.id,
          modelId: content.modelId,
          meta: {
            ...fastClone(content.meta),
            translationStatus: 'local',
            translationJobId,
            translationBy: pkg.name,
          },
        });
        showJobNotification(translationJobId);
      },
      isDisabled() {
        return appState.designerState.hasUnsavedChanges();
      },
      disabledTooltip: 'Please publish your changes to add to translation job',
    });
    registerContentAction({
      label: 'Request an updated translation',
      showIf(content, model) {
        const translationModel = getTranslationModel();
        return (
          content.published === 'published' &&
          model.name !== translationModel.name &&
          content.meta?.get('translationStatus') === 'pending' &&
          content.meta.get('translationRevisionLatest') &&
          content.meta.get('translationRevision') !== content.meta.get('translationRevisionLatest')
        );
      },
      async onClick(content) {
        appState.globalState.showGlobalBlockingLoading('Contacting Lokalise ....');
        const lastPublishedContent = await fetch(
          `https://cdn.builder.io/api/v3/content/${appState.designerState.editingModel.name}/${content.id}?apiKey=${appState.user.apiKey}&cachebust=true`
        ).then(res => res.json());
        // Extract content and update in Lokalise
        const { keys, jsonData } = await api.extractContentForTranslation(lastPublishedContent);
        const projectResponse = await api.getProject();
        const sourceLocale = projectResponse.project?.base_language_iso;
        await api.uploadFile({
          data: JSON.stringify(jsonData),
          filename: `${lastPublishedContent.id}.json`,
          lang_iso: sourceLocale,
        });
        appState.globalState.hideGlobalBlockingLoading();
      },
    });
    registerContentAction({
      label: 'Apply Translation',
      showIf(content, model) {
        const translationModel = getTranslationModel();
        return content.published === 'published' && model.name === translationModel.name;
      },
      async onClick(localTranslationJob) {
        try {
          await workflow.applyTranslationsFromLokalise(localTranslationJob);
        } catch (error) {
          console.error('Error applying translations:', error);
        }
      },
    });

    registerContentAction({
      label: 'View pending translation job',
      showIf(content, model) {
        const translationModel = getTranslationModel();
        return (
          content.published === 'published' &&
          model.name !== translationModel.name &&
          enabledTranslationStatuses.includes(content.meta?.get('translationStatus'))
        );
      },
      async onClick(content) {
        appState.location.go(`/content/${content.meta.get(`translationJobId`)}`);
      },
    });

    registerContentAction({
      label: 'View translation project in Lokalise',
      showIf(content, model) {
        const translationModel = getTranslationModel();
        return (
          content.published === 'published' &&
          model.name !== translationModel.name &&
          content.meta?.get('translationStatus') === 'pending'
        );
      },
      async onClick(content) {
        const translationBatch = fastClone(content.meta).translationBatch;
        // https://app.lokalise.com/project/{projectId}
        const lokaliseProject = `https://app.lokalise.com/project/${translationBatch.projectId || api.projectId}`;
        window.open(lokaliseProject, '_blank', 'noreferrer,noopener');
      },
    });

    registerContentAction({
      label: 'Remove from translation job',
      showIf(content, model) {
        const translationModel = getTranslationModel();
        return (
          model.name !== translationModel.name && Boolean(content.meta.get('translationJobId'))
        );
      },
      async onClick(content) {
        appState.globalState.showGlobalBlockingLoading();

        await api.removeContentFromTranslationJob({
          contentId: content.id,
          contentModel: appState.designerState.editingModel.name,
          translationJobId: content.meta.get('translationJobId'),
          translationModel: translationModelName,
        });

        appState.globalState.hideGlobalBlockingLoading();
        appState.snackBar.show('Removed from translation job.');
      },
    });

    Builder.registerEditor({
      name: 'LokaliseConfiguration',
      component: (props: CustomReactEditorProps) => (
        <LokaliseConfigurationEditor {...props} api={api} />
      ),
    });

    console.log('🎯 Plugin setup complete - returning integration object');
    return {
      project: {
        findById(id: string) {
          console.log('🔍 Project findById called with:', id);
          return api.getProject(id).then(res => {
            console.log('📦 getProject response:', res);
            console.log('🔍 Response keys:', Object.keys(res));
            return transformProject(res.project || res);
          });
        },
        search(q = '') {
          console.log('🔍 Project search called with query:', q);
          console.log('🔍 API instance ready:', !!api);
          
          return api.getAllProjects().then(res => {
            console.log('✅ Projects API response:', res);
            console.log('📊 Response structure:', Object.keys(res));
            
            if (!res.projects || res.projects.length === 0) {
              console.warn('⚠️ No projects found in response');
              appState.snackBar.show('No Lokalise projects found. Please check your API token and permissions.');
              return [];
            }

            const filteredProjects = res.projects
              .filter(proj => proj.name.toLowerCase().includes(q.toLowerCase()))
              .map(transformProject);
            
            console.log('🎯 Filtered projects for Builder:', filteredProjects);
            return filteredProjects;
          }).catch(err => {
            console.error('💥 Error fetching Lokalise projects:', err);
            appState.snackBar.show('Error fetching Lokalise projects. Please check your configuration.');
            return [];
          });
        },
        getRequestObject(id) {
          // todo update types, commerce-plugin-tools actually accepts strings, just needs an interface update
          return id as any;
        },
      },
    };
    } catch (error) {
      console.error('💥 Plugin initialization error:', error);
      throw error;
    }
  }
);

function pickTranslationJob() {
  const translationModel = getTranslationModel();
  console.log('🔍 pickTranslationJob - translation model:', translationModel);
  console.log('🔍 Looking for jobs with modelId:', translationModel?.id);
  
  return appState.globalState.showContentPickerDialog({
    message: 'Lokalise Translation Jobs',
    modelId: translationModel.id,
    createNewMessage: 'Create',
    query: [
      {
        '@type': '@builder.io/core:Query',
        property: 'query.published', 
        operator: 'in',
        value: ['draft', 'published'],
      },
    ],
  });
}

const transformProject = (project: any): Resource => {
  console.log('🔄 transformProject called with:', project);
  console.log('🔍 Project keys:', Object.keys(project));
  
  // Handle both project list and project detail responses
  const projectId = project.project_id || project.id;
  const projectName = project.name || project.title;
  
  console.log('📋 Extracted - ID:', projectId, 'Name:', projectName);
  
  return {
    id: projectId,
    title: projectName,
  };
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
