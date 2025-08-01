// ============================================================================
// LOKALISE API CLIENT AND TYPE DEFINITIONS
// ============================================================================
// This file contains:
// - TypeScript interfaces for Lokalise API responses
// - LokaliseApi class: Main API client with Builder.io integration
// - URL path conversion logic for backend API routing
// - Content extraction using backend API
// - localStorage fallback system for configuration persistence
// ============================================================================

import pkg from '../package.json';
import appState from '@builder.io/app-context';
import { getTranslationModel } from './model-template';
import { action } from 'mobx';
import { ConfigurationDialog } from './configuration-dialog';
import React from 'react';
import ReactDOM from 'react-dom';

// ============================================================================
// LOKALISE API TYPE DEFINITIONS
// ============================================================================
// These types match the Lokalise API v2 response formats
// Used for type safety and IntelliSense throughout the plugin

// Project type: Represents a Lokalise translation project
export type Project = {
  project_id: string;
  project_type: string;
  name: string;
  description: string;
  created_at: string;
  created_by: number;
  team_id: number;
  base_language_id: number;
  base_language_iso: string;
  settings: {
    per_platform_key_names: boolean;
    reviewing: boolean;
    upvoting: boolean;
  };
  statistics: {
    progress_total: number;
    keys_total: number;
    team: number;
    base_words: number;
    qa_issues_total: number;
  };
  languages: Array<{
    lang_id: number;
    lang_iso: string;
    lang_name: string;
    is_rtl: boolean;
    plural_forms: string[];
  }>;
};

// Key type: Represents a translation key in Lokalise
export type Key = {
  key_id: number;
  created_at: string;
  created_by: number;
  created_by_email: string;
  key_name: {
    ios: string;
    android: string;
    web: string;
    other: string;
  } | string;
  description: string;
  platforms: string[];
  tags: string[];
  comments: any[];
  screenshots: any[];
  translations: Array<{
    translation_id: number;
    key_id: number;
    language_iso: string;
    translation: string;
    modified_at: string;
    modified_by: number;
    modified_by_email: string;
    is_reviewed: boolean;
    reviewed_by: number;
    words: number;
    custom_translation_statuses: any[];
    task_id: number;
  }>;
};

// Translation response type: Represents translations grouped by language
export type TranslationsResponse = {
  [languageIso: string]: {
    [keyName: string]: string;
  };
};

// ============================================================================
// LOKALISE API CLIENT CLASS
// ============================================================================
// Main API client that handles all communication with Lokalise
// Features backend proxy integration, localStorage fallback, and Builder.io integration
export class LokaliseApi {
  private loaded: Promise<void>;
  private resolveLoaded: (() => void) | null = null;
  private backendUrl: string | null = null;
  private apiToken: string | null = null;
  private projectId: string | null = null;

  constructor() {
    // Initialize configuration loading on instantiation
    this.loaded = new Promise((resolve) => {
      this.resolveLoaded = resolve;
    });
    
    this.loadConfiguration();
  }

  // ==========================================================================
  // CONFIGURATION LOADING
  // ==========================================================================
  // Load Lokalise configuration from Builder.io plugin settings with localStorage fallback
  // This ensures the plugin works even if settings aren't immediately available
  private async loadConfiguration() {
    // Attempt to load from Builder.io plugin settings first
    const organizationSettings = appState.user.organization?.value?.settings;
    const pluginSettings = organizationSettings?.plugins?.get('@builder.io/plugin-lokalise');
    
    if (pluginSettings) {
      console.log('🔗 Loading Lokalise configuration from Builder.io settings');
      
      // Extract settings using MobX .get() method for observables
      // Also try direct property access as backup
      this.backendUrl = pluginSettings.get('backendUrl') || pluginSettings.backendUrl || null;
      this.apiToken = pluginSettings.get('apiToken') || pluginSettings.apiToken || null;
      this.projectId = pluginSettings.get('projectId') || pluginSettings.projectId || null;
      
      console.log('📋 Configuration loaded:', {
        hasBackendUrl: !!this.backendUrl,
        hasApiToken: !!this.apiToken,
        hasProjectId: !!this.projectId
      });
      
      // Save to localStorage for fallback
      if (this.backendUrl) localStorage.setItem('lokalise_backend_url', this.backendUrl);
      if (this.apiToken) localStorage.setItem('lokalise_api_token', this.apiToken);
      if (this.projectId) localStorage.setItem('lokalise_project_id', this.projectId);
      
      if (this.backendUrl && this.apiToken) {
        console.log('✅ Lokalise API client configured successfully');
        this.resolveLoaded!();
      } else {
        console.log('⚠️ Missing Lokalise configuration:', {
          hasBackendUrl: !!this.backendUrl,
          hasApiToken: !!this.apiToken,
          hasProjectId: !!this.projectId
        });
        
        // TODO: Fix React dialog rendering issue
        // this.showConfigurationDialog();
        console.log('⚠️ Configuration dialog disabled due to React rendering error');
        console.log('💡 Please configure via Builder.io plugin settings or use window.resetLokalisePlugin() in console');
        this.resolveLoaded!();
      }
    } else {
      console.log('⚠️ No Lokalise plugin settings found');
      
      // Try loading from localStorage as fallback (check multiple key patterns)
      this.backendUrl = localStorage.getItem('lokalise_backend_url') || 
                       localStorage.getItem(`lokalise-plugin-${pkg.name}`)?.split('|')[0];
      this.apiToken = localStorage.getItem('lokalise_api_token') ||
                     localStorage.getItem(`lokalise-plugin-${pkg.name}`)?.split('|')[1];
      this.projectId = localStorage.getItem('lokalise_project_id') ||
                      localStorage.getItem(`lokalise-plugin-${pkg.name}`)?.split('|')[2];
      
      if (this.backendUrl && this.apiToken) {
        console.log('✅ Loaded configuration from localStorage');
        this.resolveLoaded!();
      } else {
        console.log('⚠️ No configuration found');
        console.log('💡 Please configure via Builder.io plugin settings or use window.resetLokalisePlugin() in console');
        this.resolveLoaded!();
      }
    }
    
    // Check for force configuration flag (from resetLokalisePlugin)
    if (localStorage.getItem('force-lokalise-config') === 'true') {
      console.log('🔧 Force configuration flag detected');
      localStorage.removeItem('force-lokalise-config');
      console.log('💡 Configuration dialog disabled due to React rendering error');
      console.log('💡 Please configure via Builder.io plugin settings');
    }
  }

  // ==========================================================================
  // CONFIGURATION DIALOG
  // ==========================================================================
  // Show the configuration dialog when settings are missing or invalid
  private showConfigurationDialog() {
    try {
      // Create a dialog container
      const dialogContainer = document.createElement('div');
      document.body.appendChild(dialogContainer);
      
      const currentConfig = {
        backendUrl: this.backendUrl || 'https://talented-delight-production.up.railway.app',
        apiToken: this.apiToken || '',
        projectId: this.projectId || ''
      };
      
      const handleSave = (config: { backendUrl: string; apiToken: string; projectId: string }) => {
        // Save to plugin settings if available
        const organizationSettings = appState.user.organization?.value?.settings;
        const pluginSettings = organizationSettings?.plugins?.get('@builder.io/plugin-lokalise');
        
        if (pluginSettings) {
          pluginSettings.set('backendUrl', config.backendUrl);
          pluginSettings.set('apiToken', config.apiToken);
          pluginSettings.set('projectId', config.projectId);
        }
        
        // Save to localStorage as backup
        localStorage.setItem('lokalise_backend_url', config.backendUrl);
        localStorage.setItem('lokalise_api_token', config.apiToken);
        localStorage.setItem('lokalise_project_id', config.projectId);
        
        // Update instance variables
        this.backendUrl = config.backendUrl;
        this.apiToken = config.apiToken;
        this.projectId = config.projectId;
        
        console.log('✅ Configuration saved successfully');
        appState.snackBar.show('Lokalise configuration saved!');
        
        // Clean up dialog
        ReactDOM.unmountComponentAtNode(dialogContainer);
        document.body.removeChild(dialogContainer);
      };
      
      const handleClose = () => {
        ReactDOM.unmountComponentAtNode(dialogContainer);
        document.body.removeChild(dialogContainer);
      };
      
      // Render the configuration dialog
      ReactDOM.render(
        React.createElement(ConfigurationDialog, {
          open: true,
          onClose: handleClose,
          onSave: handleSave,
          currentConfig
        }),
        dialogContainer
      );
    } catch (error) {
      console.error('💥 Error loading configuration dialog:', error);
      appState.snackBar.show('Error loading configuration dialog. Please check the console.');
    }
  }

  // ==========================================================================
  // HTTP REQUEST HANDLER
  // ==========================================================================
  // Handles all HTTP requests to the Lokalise backend API
  // Features:
  // - Automatic Bearer token authentication
  // - URL path conversion (Lokalise API paths → backend API paths)
  // - Error handling with detailed logging
  // - Response unwrapping (success/data format)
  async request(path: string, config?: RequestInit) {
    await this.loaded;

    if (!this.backendUrl || !this.apiToken) {
      throw new Error('Lokalise backend not configured. Please configure backend URL and API token.');
    }

    // Convert Lokalise API paths to backend API paths
    const backendPath = this.convertPathToBackendAPI(path);
    const url = `${this.backendUrl}${backendPath}`;
    
    const headers = {
      'Authorization': `Bearer ${this.apiToken}`,
      'Content-Type': 'application/json',
      ...config?.headers,
    };

    console.log(`🔗 Backend API call: ${config?.method || 'GET'} ${url}`);

    const response = await fetch(url, {
      ...config,
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('💥 Backend API Error:', {
        status: response.status,
        statusText: response.statusText,
        url,
        errorData
      });
      throw new Error(`Backend API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    // Check for success/error format from backend
    if (data.success === false) {
      console.error('💥 Backend operation failed:', data.error);
      throw new Error(data.error || 'Backend operation failed');
    }
    
    // Return the data payload (unwrap success wrapper if present)
    return data.data || data;
  }

  // ==========================================================================
  // URL PATH CONVERSION
  // ==========================================================================
  // Convert Lokalise API v2 paths to backend API paths
  // This allows the frontend to use Lokalise-style paths while the backend
  // handles the actual API communication and authentication
  private convertPathToBackendAPI(lokalisePath: string): string {
    // Remove '/api2' prefix if present and convert to backend paths
    const cleanPath = lokalisePath.replace(/^\/api2/, '');
    
    // Map common Lokalise API endpoints to backend endpoints
    const pathMappings: { [key: string]: string } = {
      '/projects': '/api/projects',
      '/keys': '/api/keys',
      '/files/upload': '/api/files/upload',
      '/tasks': '/api/tasks',
      '/contributors': '/api/contributors'
    };
    
    // Check for direct mappings first
    for (const [lokalisePattern, backendPath] of Object.entries(pathMappings)) {
      if (cleanPath.includes(lokalisePattern)) {
        return cleanPath.replace(lokalisePattern, backendPath);
      }
    }
    
    // Handle parameterized paths (e.g., /projects/{id}/keys)
    const segments = cleanPath.split('/').filter(Boolean);
    if (segments.length >= 2) {
      const [resource, id, ...rest] = segments;
      
      if (resource === 'projects' && id && rest.length > 0) {
        const subResource = rest.join('/');
        return `/api/${subResource}/${id}`;
      }
    }
    
    // Default: prepend /api if not already present
    return cleanPath.startsWith('/api') ? cleanPath : `/api${cleanPath}`;
  }

  // ==========================================================================
  // PROJECT MANAGEMENT
  // ==========================================================================
  // Get list of all accessible Lokalise projects
  async getAllProjects(): Promise<{ projects: Project[] }> {
    return await this.request('/projects?limit=5000');
  }
  
  // Get detailed information about a specific project
  async getProject(projectId: string): Promise<{ project: Project }> {
    return await this.request(`/projects/${projectId}`);
  }
  
  // Get project contributors (users who can work on translations)
  async getProjectContributors(projectId: string): Promise<{ contributors: any[] }> {
    return await this.request(`/projects/${projectId}/contributors`);
  }

  // ==========================================================================
  // KEY MANAGEMENT
  // ==========================================================================
  // Get all translation keys from a project
  async getKeys(projectId: string): Promise<{ keys: Key[] }> {
    return await this.request(`/keys/${projectId}`);
  }
  
  // Create new translation keys in bulk
  async createKeys(keys: Array<{ key_name: string; description?: string; platforms?: string[] }>, projectId: string): Promise<any> {
    return await this.request(`/keys/${projectId}`, {
      method: 'POST',
      body: JSON.stringify({ keys })
    });
  }
  
  // Get translations for specific keys and languages
  async getTranslationsFromKeys(projectId: string, targetLocales: string[]): Promise<TranslationsResponse> {
    const localesParam = targetLocales.join(',');
    return await this.request(`/keys/${projectId}/with-translations?locales=${localesParam}`);
  }

  // ==========================================================================
  // FILE MANAGEMENT
  // ==========================================================================
  // Upload a translation file to Lokalise
  async uploadFile(uploadData: {
    data: string;
    filename: string;
    lang_iso: string;
    convert_placeholders?: boolean;
    detect_icu_plurals?: boolean;
  }, projectId: string): Promise<any> {
    // Encode the data as base64 for upload
    const base64Data = btoa(unescape(encodeURIComponent(uploadData.data)));
    
    console.log('📤 Uploading with base64 encoded data:', {
      ...uploadData,
      data: base64Data.substring(0, 100) + '...'
    });
    
    return await this.request(`/files/${projectId}/upload`, {
      method: 'POST',
      body: JSON.stringify({
        ...uploadData,
        data: base64Data
      })
    });
  }

  // ==========================================================================
  // TASK MANAGEMENT
  // ==========================================================================
  // Create a new translation task
  async createTask(taskData: {
    title: string;
    description: string;
    keys: number[];
    languages: Array<{ language_iso: string; users: number[] }>;
    task_type: string;
  }, projectId: string): Promise<any> {
    return await this.request(`/tasks/${projectId}`, {
      method: 'POST',
      body: JSON.stringify(taskData)
    });
  }

  // ==========================================================================
  // FRONTEND CONTENT EXTRACTION
  // ==========================================================================
  // Extract translatable content from Builder.io components using custom logic
  // This method uses Builder.io's internal content structure knowledge to
  // extract translatable text from components. It handles:
  // - Text components with HTML content
  // - Image alt text and captions
  // - Button text and labels
  // - Custom component text fields
  async extractContentForTranslation(content: any, entryName?: string): Promise<{
    keys: Array<{ key_name: string; description?: string; platforms?: string[] }>;
    jsonData: object;
  }> {
    const keys: Array<{ key_name: string; description?: string; platforms?: string[] }> = [];
    const jsonData: { [key: string]: string } = {};
    let keyIndex = 0;

    console.log(`🔄 Starting custom extraction for "${entryName}":`, {
      hasData: !!content.data,
      dataType: typeof content.data,
      hasBlocks: !!(content.data?.blocks),
      blocksCount: content.data?.blocks?.length || 0
    });

    // Convert MobX observables to plain objects for processing
    const plainContent = {
      ...content,
      data: content.data?.toJSON ? content.data.toJSON() : content.data
    };

    // ========================================================================
    // NESTED CONTENT TRAVERSAL
    // ========================================================================
    // Recursively traverse the content tree to find all translatable text
    // This handles complex nested structures like accordions, tabs, etc.
    const traverseContent = (obj: any, path: string[] = [], depth = 0) => {
      // Prevent infinite recursion
      if (depth > 10) {
        console.warn('⚠️ Max depth reached, stopping traversal');
        return;
      }

      if (!obj || typeof obj !== 'object') return;

      // Handle arrays (like blocks)
      if (Array.isArray(obj)) {
        obj.forEach((item, index) => {
          traverseContent(item, [...path, index.toString()], depth + 1);
        });
        return;
      }

      // ======================================================================
      // COMPONENT-SPECIFIC EXTRACTION
      // ======================================================================
      // Handle Builder.io component structure
      if (obj.component && obj.component.name) {
        const componentName = obj.component.name;
        const options = obj.component.options || {};
        
        console.log(`🔍 Processing component: ${componentName}`, {
          hasOptions: !!options,
          optionKeys: Object.keys(options),
          blockId: obj.id
        });

        // TEXT COMPONENTS
        if (componentName === 'Text' && options.text) {
          const textContent = options.text;
          if (typeof textContent === 'string' && textContent.trim().length > 0) {
            const keyName = this.generateTranslationKey(entryName || 'content', textContent, keyIndex++);
            keys.push({
              key_name: keyName,
              description: `Text component from ${entryName}`,
              platforms: ['web']
            });
            jsonData[keyName] = textContent.trim();
            console.log(`✅ Added text key: ${keyName}`);
          }
        }
        
        // IMAGE COMPONENTS
        else if (componentName === 'Image' && options.altText) {
          const altText = options.altText;
          if (typeof altText === 'string' && altText.trim().length > 0) {
            const keyName = this.generateTranslationKey(entryName || 'content', altText, keyIndex++);
            keys.push({
              key_name: keyName,
              description: `Image alt text from ${entryName}`,
              platforms: ['web']
            });
            jsonData[keyName] = altText.trim();
            console.log(`✅ Added image alt key: ${keyName}`);
          }
        }
        
        // BUTTON COMPONENTS
        else if (componentName === 'Button' && options.text) {
          const buttonText = options.text;
          if (typeof buttonText === 'string' && buttonText.trim().length > 0) {
            const keyName = this.generateTranslationKey(entryName || 'content', buttonText, keyIndex++);
            keys.push({
              key_name: keyName,
              description: `Button text from ${entryName}`,
              platforms: ['web']
            });
            jsonData[keyName] = buttonText.trim();
            console.log(`✅ Added button key: ${keyName}`);
          }
        }
        
        // COLUMNS COMPONENT HANDLING
        else if (componentName === 'Columns' && options.columns) {
          console.log(`🏛️ Processing Columns component with ${options.columns?.length || 0} columns`);
          // The columns content will be processed recursively through the blocks
        }
      }

      // ======================================================================
      // RECURSIVE TRAVERSAL
      // ======================================================================
      // Continue traversing child objects and arrays
      Object.entries(obj).forEach(([key, value]) => {
        if (value && typeof value === 'object') {
          traverseContent(value, [...path, key], depth + 1);
        }
      });
    };

    // Start traversal from the content data
    if (plainContent.data) {
      traverseContent(plainContent.data);
    }

    console.log(`🏁 Custom extraction complete: ${keys.length} keys extracted`);
    console.log('📋 Keys summary:', {
      keyNames: keys.slice(0, 5).map(k => k.key_name),
      totalKeys: keys.length
    });

    return { keys, jsonData };
  }

  // ==========================================================================
  // KEY NAME GENERATION UTILITY
  // ==========================================================================
  // Generate meaningful key names based on text content preview
  // This creates human-readable key names that help translators understand context
  private generateTranslationKey(entryName: string, textContent: string, index: number): string {
    if (!textContent || typeof textContent !== 'string') return `${entryName}_${index}`;
    
    // Strip HTML tags and get plain text
    const plainText = textContent.replace(/<[^>]*>/g, '').trim();
    
    // Create a slug from the first few words
    const words = plainText
      .toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove special characters
      .split(/\s+/)
      .filter(word => word.length > 0)
      .slice(0, 4); // Take first 4 words
    
    if (words.length === 0) {
      return `${entryName}_text_${index}`;
    }
    
    const slug = words.join('_');
    const prefix = entryName ? entryName.toLowerCase().replace(/[^\w]/g, '_') : 'content';
    
    return `${prefix}_${slug}`;
  }
}

// ============================================================================
// BUILDER.IO INTEGRATION
// ============================================================================
// Global API instance for use throughout the plugin
export const api = new LokaliseApi();

// Register the translation model with Builder.io
// This creates the UI for managing translation jobs within Builder.io
// Wait for appState to be ready before registering
if (appState.models && typeof appState.models.register === 'function') {
  const model = getTranslationModel();
  if (model) {
    appState.models.register(model);
    console.log('✅ Translation model registered successfully');
  } else {
    console.log('⚠️ Translation model not found, skipping registration');
  }
} else {
  console.log('⚠️ appState.models.register not available, deferring model registration');
  
  // Try to register after a delay when appState is fully loaded
  setTimeout(() => {
    if (appState.models && typeof appState.models.register === 'function') {
      const model = getTranslationModel();
      if (model) {
        appState.models.register(model);
        console.log('✅ Translation model registered successfully (deferred)');
      }
    }
  }, 1000);
}

// Action to handle translation job state changes
// This is called when a translation job is published or updated in Builder.io
export const onTranslationJobChange = action((job: any) => {
  console.log('🚀 Translation job published (via state change) - sending to Lokalise');
  
  // Import and execute translation workflow
  import('./translation-workflow').then(({ LokaliseTranslationWorkflow }) => {
    const workflow = new LokaliseTranslationWorkflow();
    workflow.sendJobToLokalise(job);
  });
});

// Register the state change listener
appState.models.translationJob?.onSnapshot?.(onTranslationJobChange);

console.log('🎯 Lokalise plugin loaded successfully', { version: pkg.version });