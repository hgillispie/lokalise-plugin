// ============================================================================
// LOKALISE TRANSLATION WORKFLOW MANAGER
// ============================================================================
// Handles the complete translation workflow between Builder.io and Lokalise:
// 1. Job Publishing: Send translation jobs from Builder.io to Lokalise
// 2. Content Extraction: Parse Builder.io content for translatable strings
// 3. Key Management: Create/update translation keys in Lokalise
// 4. File Upload: Send source content to Lokalise for translation
// 5. Translation Application: Apply completed translations back to Builder.io
// ============================================================================

import { LokaliseApi } from './lokalise';
import appState from '@builder.io/app-context';
// Note: Previously used { getTranslateableFields } from '@builder.io/utils'\n// Now using custom frontend extraction in LokaliseApi class for better control\n// import { getTranslateableFields } from '@builder.io/utils';

// ============================================================================
// TRANSLATION WORKFLOW CLASS
// ============================================================================
// Orchestrates the complete translation process between Builder.io and Lokalise
export class LokaliseTranslationWorkflow {
  private api: LokaliseApi;

  constructor() {
    // Initialize Lokalise API client for backend communication
    this.api = new LokaliseApi();
  }

  // ==========================================================================
  // MAIN WORKFLOW: SEND TRANSLATION JOB TO LOKALISE
  // ==========================================================================
  // This is the primary method called when a translation job is published
  // in Builder.io. It handles the complete workflow:
  // 1. Validate job data and content entries
  // 2. Extract translatable content from Builder.io components
  // 3. Create translation keys in Lokalise
  // 4. Upload source content files
  // 5. Update job metadata for tracking
  async sendJobToLokalise(translationJob: any): Promise<void> {
    console.log('🚀 sendJobToLokalise called with:', translationJob);
    console.log('📋 Translation job data structure:', {
      hasData: !!translationJob.data,
      dataKeys: translationJob.data ? Object.keys(translationJob.data) : 'no data',
      jobDetails: translationJob.data?.jobDetails,
      entries: translationJob.data?.entries,
    });

    // ========================================================================
    // JOB VALIDATION PHASE
    // ========================================================================
    // Early validation to prevent processing empty/invalid jobs
    // This catches common issues like empty jobs or malformed data structures
    if (!translationJob.data) {
      console.log('❌ Skipping job with no data');
      return;
    }

    // ========================================================================
    // DATA EXTRACTION AND NORMALIZATION
    // ========================================================================
    // Handle both MobX observable and plain object formats
    // Builder.io can return data in different formats depending on context
    const jobDetails = translationJob.data?.get ? translationJob.data.get('jobDetails') : translationJob.data?.jobDetails;
    const entries = translationJob.data?.get ? translationJob.data.get('entries') : translationJob.data?.entries || [];
    
    if (!entries || entries.length === 0) {
      console.log('❌ Skipping job with no entries');
      return;
    }

    // ========================================================================
    // CONTENT REFERENCE VALIDATION
    // ========================================================================
    // Check for valid content references
    // Each entry must have a valid content reference with an ID
    const validEntries = entries.filter(entry => {
      const contentRef = entry.get ? entry.get('content') : entry.content;
      return contentRef && contentRef.id;
    });

    if (validEntries.length === 0) {
      console.log('❌ Skipping job with no valid content references');
      return;
    }

    console.log('✅ Job validation passed:', {
      entriesCount: entries.length,
      validEntriesCount: validEntries.length
    });
    
    try {
      appState.globalState.showGlobalBlockingLoading('Sending content to Lokalise...');

      // jobDetails itself might also be an MSTMap, so use .get() on it too
      const projectId = jobDetails?.get ? jobDetails.get('project') : jobDetails?.project;
      const targetLocales = jobDetails?.get ? jobDetails.get('targetLocales') : jobDetails?.targetLocales || [];
      
      console.log('🔍 Extracted values:', {
        projectId,
        targetLocales,
        entriesCount: entries.length,
        jobDetails,
        dataType: typeof translationJob.data,
        hasGetMethod: !!(translationJob.data?.get),
      });

      if (!projectId) {
        throw new Error('No Lokalise project selected');
      }

      if (targetLocales.length === 0) {
        throw new Error('No target languages selected');
      }

      // Check if this job already has a Lokalise task (adding to existing vs new)
      const existingTaskId = translationJob.data?.translationTaskId;
      const isAddingToExisting = !!existingTaskId;
      
      console.log('🔍 Task mode:', {
        existingTaskId,
        isAddingToExisting
      });

      // Get project details to determine base language
      const projectResponse = await this.api.getProject(projectId);
      const baseLanguage = projectResponse.project.base_language_iso;

      // Get existing keys from Lokalise to avoid duplicates when adding to existing jobs
      let existingKeyNames: Set<string> = new Set();
      if (isAddingToExisting) {
        console.log('🔍 Fetching existing keys to avoid duplicates...');
        try {
          const existingKeysResponse = await this.api.getKeys(projectId);
          existingKeyNames = new Set(
            existingKeysResponse.keys.map((key: any) => {
              const keyName = typeof key.key_name === 'object' 
                ? Object.values(key.key_name)[0] as string
                : key.key_name;
              return keyName;
            })
          );
          console.log('📝 Found existing keys:', {
            count: existingKeyNames.size,
            keyPreview: Array.from(existingKeyNames).slice(0, 5)
          });
        } catch (error) {
          console.error('💥 Error fetching existing keys:', error);
          // Continue anyway - better to have potential duplicates than fail
        }
      }

      // Process each content entry
      const allKeys: any[] = [];
      const sourceContent: { [key: string]: any } = {};
      let newEntriesProcessed = 0;
      let skippedDuplicates = 0;

      for (const [entryIndex, entry] of entries.entries()) {
        console.log('🔍 Processing entry:', entry);
        console.log('🔍 Entry keys:', Object.keys(entry));
        console.log('🔍 Entry has .get method:', !!(entry.get));
        
        // entry might also be an MSTMap, so use .get() for content access
        const contentRef = entry.get ? entry.get('content') : entry.content;
        console.log('🔍 Content reference:', contentRef);
        
        const contentId = contentRef?.id;
        const contentModel = contentRef?.model;
        console.log('🔍 Extracted contentId:', contentId, 'contentModel:', contentModel);
        
        if (!contentId || !contentModel) {
          console.warn('⚠️ Skipping entry with missing content reference:', entry);
          continue;
        }

        // Fetch the actual content from Builder API (published version)
        const builderContent = await this.fetchBuilderContent(contentModel, contentId);
        if (!builderContent) continue;

        console.log('🔍 Fetched Builder content structure:', {
          id: builderContent.id,
          name: builderContent.name,
          modelName: builderContent.modelName,
          hasData: !!builderContent.data,
          dataType: typeof builderContent.data,
          dataConstructor: builderContent.data?.constructor?.name,
          dataKeys: builderContent.data ? Object.keys(builderContent.data) : 'no data'
        });

        // Convert MobX observables to plain objects if needed
        const plainContent = {
          ...builderContent,
          data: builderContent.data?.toJSON ? builderContent.data.toJSON() : builderContent.data
        };

        console.log('🔄 Content after MobX conversion:', {
          dataType: typeof plainContent.data,
          hasBlocks: !!plainContent.data?.blocks,
          blocksLength: plainContent.data?.blocks?.length || 0,
          dataKeys: plainContent.data ? Object.keys(plainContent.data) : 'no data'
        });

        // Create a meaningful entry name for key generation
        const entryName = plainContent.name || 
                         plainContent.data?.title || 
                         `${contentModel}_entry_${entryIndex + 1}`;
        
        console.log('🏷️ Using entry name for keys:', entryName);

        // ====================================================================
        // FRONTEND CONTENT EXTRACTION
        // ====================================================================
        // Extract translatable content using frontend utilities instead of backend API
        // This approach is more reliable because:
        // 1. Direct access to Builder.io's native content parsing utilities
        // 2. No network overhead for content analysis
        // 3. Better understanding of Builder.io component structure
        // 4. Uses the same extraction logic Builder.io uses internally
        const { keys, jsonData } = await this.api.extractContentForTranslation(plainContent, entryName);
        
        // Filter out duplicate keys when adding to existing job
        let keysToAdd = keys;
        let contentToAdd = jsonData;
        
        if (isAddingToExisting && existingKeyNames.size > 0) {
          // Filter out keys that already exist
          const newKeys = keys.filter(key => !existingKeyNames.has(key.key_name));
          const duplicateKeys = keys.filter(key => existingKeyNames.has(key.key_name));
          
          console.log(`🔍 Entry ${entryIndex + 1} key analysis:`, {
            totalKeys: keys.length,
            newKeys: newKeys.length,
            duplicates: duplicateKeys.length,
            duplicateKeyNames: duplicateKeys.map(k => k.key_name)
          });
          
          if (duplicateKeys.length > 0) {
            console.log(`⚠️ Skipping ${duplicateKeys.length} duplicate keys for entry: ${entryName}`);
            skippedDuplicates += duplicateKeys.length;
          }
          
          if (newKeys.length === 0) {
            console.log(`🔄 Entry "${entryName}" has no new keys - already exists in Lokalise`);
            continue; // Skip this entry entirely if all keys already exist
          }
          
          keysToAdd = newKeys;
          // Filter content to only include new keys
          contentToAdd = {};
          newKeys.forEach(key => {
            if (jsonData[key.key_name]) {
              contentToAdd[key.key_name] = jsonData[key.key_name];
            }
          });
        }
        
        allKeys.push(...keysToAdd);
        Object.assign(sourceContent, contentToAdd);
        newEntriesProcessed++;
      }

      console.log('📊 Processing summary:', {
        totalEntriesProcessed: entries.length,
        newEntriesProcessed,
        skippedDuplicates,
        totalNewKeys: allKeys.length,
        isAddingToExisting
      });

      if (allKeys.length === 0) {
        if (isAddingToExisting && skippedDuplicates > 0) {
          appState.snackBar.show(`All content already exists in Lokalise. ${skippedDuplicates} duplicate keys were skipped.`);
          return; // Don't throw error, just return since this is expected behavior
        } else {
          throw new Error('No translatable content found in the selected entries');
        }
      }

      // Create or update keys in Lokalise
      await this.api.createKeys(allKeys, projectId);

      // Upload source content as JSON file
      if (Object.keys(sourceContent).length > 0) {
        const uploadData = {
          data: JSON.stringify(sourceContent, null, 2),
          filename: `${translationJob.id}_source.json`,
          lang_iso: baseLanguage,
          convert_placeholders: true,
          detect_icu_plurals: true,
        };
        console.log('📤 Uploading file data to Lokalise:', uploadData);
        console.log('📋 Source content structure:', sourceContent);
        await this.api.uploadFile(uploadData, projectId);
      }

      // Handle task creation/updating
      const pluginSettings = appState.user.organization?.value?.settings?.plugins?.get('@builder.io/plugin-lokalise');
      const enableJobAutoAuthorization = pluginSettings?.get('enableJobAutoAuthorization');
      
      console.log('🔍 Task creation check:', {
        pluginSettings: pluginSettings?.toJSON(),
        enableJobAutoAuthorization,
        shouldCreateTask: enableJobAutoAuthorization !== false,
        isAddingToExisting
      });

      if (enableJobAutoAuthorization !== false) {
        if (isAddingToExisting) {
          console.log('🔄 Adding keys to existing Lokalise task...');
          console.log('⚠️ Note: Keys created in Lokalise but need manual addition to existing task');
          console.log('🔗 Task URL: https://app.lokalise.com/project/' + projectId + '/task/' + existingTaskId);
        } else {
          console.log('🎯 Creating new Lokalise translation task...');
          await this.createTranslationTask(
            translationJob,
            projectId,
            targetLocales,
            allKeys.map(k => k.key_name)
          );
        }
      } else {
        console.log('❌ Task auto-creation is disabled');
      }

      // Update job metadata
      await this.updateJobMetadata(translationJob, {
        translationStatus: 'pending',
        translationBatch: {
          projectId,
          sentAt: new Date().toISOString(),
          targetLocales,
          keyCount: allKeys.length,
        },
      });

      appState.globalState.hideGlobalBlockingLoading();
      
      // Generate more informative success messages
      if (isAddingToExisting && existingTaskId) {
        const duplicateMessage = skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicates skipped)` : '';
        if (allKeys.length > 0) {
          appState.snackBar.show(`Successfully added ${allKeys.length} new keys to Lokalise${duplicateMessage}! Please manually add them to task ${existingTaskId} in the Lokalise UI.`);
        } else {
          appState.snackBar.show(`No new content to add - all selected content already exists in Lokalise.`);
        }
      } else {
        appState.snackBar.show(`Successfully sent ${allKeys.length} translation keys to Lokalise!`);
      }

    } catch (error) {
      appState.globalState.hideGlobalBlockingLoading();
      console.error('Error sending job to Lokalise:', error);
      appState.snackBar.show(`Error sending to Lokalise: ${error.message}`);
      throw error;
    }
  }

  async applyTranslationsFromLokalise(translationJob: any): Promise<void> {
    try {
      appState.globalState.showGlobalBlockingLoading('Applying translations from Lokalise...');

      // Access MobX State Tree data using .get() method
      const jobDetails = translationJob.data?.get ? translationJob.data.get('jobDetails') : translationJob.data?.jobDetails;
      const entries = translationJob.data?.get ? translationJob.data.get('entries') : translationJob.data?.entries || [];
      
      // jobDetails itself might also be an MSTMap, so use .get() on it too
      const projectId = jobDetails?.get ? jobDetails.get('project') : jobDetails?.project;
      const targetLocales = jobDetails?.get ? jobDetails.get('targetLocales') : jobDetails?.targetLocales || [];

      if (!projectId) {
        throw new Error('No Lokalise project found in job');
      }

      // Get all translations using backend API (much more efficient!)
      const translationsByLocale = await this.api.getTranslationsFromKeys(projectId, targetLocales);
      
      if (Object.keys(translationsByLocale).length === 0) {
        console.warn('⚠️ No translations found, creating copies with original content');
        appState.snackBar.show('No translations found in Lokalise. Creating page copies with original content.');
      }
      
      // Apply translations for each target locale
      for (const locale of targetLocales) {
        const localeTranslations = translationsByLocale[locale] || {};
        console.log(`🔄 Applying ${Object.keys(localeTranslations).length} translations for locale: ${locale}`);
        
        // Apply translations to Builder content
        await this.applyTranslationsToContent(entries, localeTranslations, locale);
      }

      // Update job status
      await this.updateJobMetadata(translationJob, {
        translationStatus: 'completed',
        appliedAt: new Date().toISOString(),
      });

      appState.globalState.hideGlobalBlockingLoading();
      appState.snackBar.show('Translations applied successfully!');

    } catch (error) {
      appState.globalState.hideGlobalBlockingLoading();
      console.error('Error applying translations:', error);
      appState.snackBar.show(`Error applying translations: ${error.message}`);
      throw error;
    }
  }

  private async fetchBuilderContent(modelName: string, contentId: string): Promise<any> {
    try {
      const response = await fetch(
        `https://cdn.builder.io/api/v3/content/${modelName}/${contentId}?apiKey=${appState.user.apiKey}&cachebust=true`
      );
      const content = await response.json();
      
      // Ensure modelName is preserved in the returned content
      if (content) {
        content.modelName = modelName;
      }
      
      return content;
    } catch (error) {
      console.error(`Error fetching content ${contentId}:`, error);
      return null;
    }
  }

  private async createTranslationTask(
    translationJob: any,
    projectId: string,
    targetLocales: string[],
    keyNames: string[]
  ): Promise<void> {
    console.log('🎯 createTranslationTask called with:', {
      projectId,
      targetLocales,
      keyNamesCount: keyNames.length,
      keyNames: keyNames.slice(0, 5) // Show first 5 keys
    });
    
    try {
      // Get keys to create task for
      const keysResponse = await this.api.getKeys(projectId);
      const relevantKeys = keysResponse.keys.filter(key => {
        const keyName = typeof key.key_name === 'object' 
          ? Object.values(key.key_name)[0] 
          : key.key_name;
        return keyNames.includes(keyName);
      });

      if (relevantKeys.length === 0) {
        console.log('❌ No relevant keys found for task creation');
        return;
      }

      // Get project contributors to assign to languages
      const contributorsResponse = await this.api.getProjectContributors(projectId);
      console.log('👥 Project contributors:', contributorsResponse);

      if (!contributorsResponse.contributors || contributorsResponse.contributors.length === 0) {
        console.log('❌ No contributors found - cannot create task without user assignments');
        return;
      }

      // Find contributors who can translate the target locales
      const languageAssignments = targetLocales.map(locale => {
        // Find contributors who have access to this language
        const availableUsers = contributorsResponse.contributors
          .filter(contributor => 
            contributor.languages.some(lang => 
              lang.lang_iso === locale && lang.is_writable
            )
          )
          .map(contributor => contributor.user_id);

        // If no specific users found for this language, assign all contributors
        if (availableUsers.length === 0) {
          console.log(`⚠️ No specific contributors found for ${locale}, assigning all contributors`);
          return {
            language_iso: locale,
            users: contributorsResponse.contributors.map(c => c.user_id)
          };
        }

        return {
          language_iso: locale,
          users: availableUsers
        };
      });

      console.log('📋 Language assignments:', languageAssignments);

      // Create translation task
      const jobDescription = translationJob.data?.get ? translationJob.data.get('description') : translationJob.data?.description;
      
      const taskPayload = {
        title: `Translation: ${translationJob.name || translationJob.id}`,
        description: jobDescription || 'Translation job created from Builder.io',
        keys: relevantKeys.map(k => k.key_id),
        languages: languageAssignments,
        task_type: 'translation',
        auto_close_languages: true,
        auto_close_task: false
      };
      
      console.log('📋 Task payload being sent:', taskPayload);
      const task = await this.api.createTask(taskPayload, projectId);

      console.log(`✅ Created Lokalise task: ${task.task.task_id}`);
      console.log('📋 Task details:', task.task);

      // Update job with task reference
      await this.updateJobMetadata(translationJob, {
        translationTaskId: task.task.task_id,
      });

    } catch (error) {
      console.error('💥 Error creating translation task:', error);
      console.error('💥 Error details:', error.message);
      
      // Log more specific error information
      if (error.message.includes('Invalid `languages` parameter')) {
        console.error('💥 Languages parameter validation failed - this suggests user assignment issues');
        console.error('💥 Target locales:', targetLocales);
      }
      
      // Don't throw - task creation is optional
    }
  }


  private async applyTranslationsToContent(
    entries: any[],
    translations: any,
    locale: string
  ): Promise<void> {
    console.log('🔄 Applying translations to content:', {
      entriesCount: entries.length,
      translationsKeys: Object.keys(translations),
      locale
    });
    
    for (const entry of entries) {
      console.log('🔍 Processing entry:', entry);
      console.log('🔍 Entry structure:', {
        hasGet: !!(entry.get),
        directKeys: Object.keys(entry),
        entryType: typeof entry
      });
      
      // Handle MobX observable entries
      const contentRef = entry.get ? entry.get('content') : entry.content;
      console.log('🔍 Content reference:', contentRef);
      
      if (!contentRef || !contentRef.id) {
        console.warn('⚠️ Skipping entry with missing content reference:', entry);
        continue;
      }
      
      const contentId = contentRef.id;
      const contentModel = contentRef.model;

      try {
        console.log('📦 Fetching content for translation:', { contentId, contentModel });
        
        // Get current content
        const content = await this.fetchBuilderContent(contentModel, contentId);
        if (!content) {
          console.warn('⚠️ Could not fetch content:', contentId);
          continue;
        }

        console.log('📋 Fetched content structure:', {
          id: content.id,
          name: content.name,
          hasData: !!content.data
        });

        // Apply translations to content
        console.log('🔄 Merging translations into content:', {
          contentId,
          locale,
          availableTranslations: Object.keys(translations).length,
          translationKeys: Object.keys(translations).slice(0, 5) // Show first 5 keys
        });
        
        // Debug: Show the actual content structure to understand what we're working with
        console.log('🔍 Content data structure for debugging:', {
          hasData: !!content.data,
          dataKeys: content.data ? Object.keys(content.data) : 'no data',
          hasBlocks: !!(content.data && content.data.blocks),
          blocksCount: content.data && content.data.blocks ? content.data.blocks.length : 0,
          firstBlockPreview: content.data && content.data.blocks && content.data.blocks[0] ? {
            component: content.data.blocks[0].component,
            hasOptions: !!content.data.blocks[0].component?.options,
            optionsKeys: content.data.blocks[0].component?.options ? Object.keys(content.data.blocks[0].component.options) : 'no options'
          } : 'no blocks'
        });
        
        const translatedContent = this.mergeTranslationsIntoContent(
          content,
          translations,
          contentId,
          locale
        );

        console.log('🌍 Created translated content for locale:', locale);

        // Save the translated content
        await this.saveTranslatedContent(translatedContent, locale);
        
        console.log('✅ Successfully applied translations to:', contentId);

      } catch (error) {
        console.error(`💥 Error applying translations to ${contentId}:`, error);
        console.error('💥 Error details:', {
          message: error.message,
          stack: error.stack,
          contentId,
          contentModel,
          locale
        });
      }
    }
  }

  private async mergeTranslationsIntoContent(
    content: any,
    translations: any,
    contentId: string,
    locale: string
  ): Promise<any> {
    const translatedContent = JSON.parse(JSON.stringify(content));
    let translationsApplied = 0;

    // NEW APPROACH: Use the same getTranslateableFields method for consistent field paths
    try {
      // Import the same utility we use for extraction (ES6 import style for browser)
      const { getTranslateableFields } = await import('@builder.io/utils');
      
      // Get the field paths using the same method as extraction
      const extractedFields = getTranslateableFields(translatedContent, 'en', '');
      console.log(`🔍 Found ${Object.keys(extractedFields).length} fields for translation application`);
      
      // Create a mapping of original field paths to their current values
      const fieldPathMap: { [path: string]: any } = {};
      Object.entries(extractedFields).forEach(([fieldPath, fieldObject]: [string, any]) => {
        if (fieldObject && typeof fieldObject === 'object' && fieldObject.value) {
          fieldPathMap[fieldPath] = fieldObject.value;
        }
      });
      
      console.log(`📋 Field path mapping created with ${Object.keys(fieldPathMap).length} paths`);
      
      // Apply translations using the field path mapping
      Object.entries(translations).forEach(([translationKey, translationText]) => {
        if (!translationText || translationText.trim() === '') {
          return;
        }
        
        // Find the field path that matches this translation key
        // Translation keys are generated from field paths, so we need to reverse-engineer the mapping
        const matchingFieldPath = this.findMatchingFieldPath(translationKey, fieldPathMap, content.name);
        
        if (matchingFieldPath && fieldPathMap[matchingFieldPath]) {
          // Apply the translation directly to the field path
          const success = this.applyTranslationToFieldPath(translatedContent, matchingFieldPath, translationText);
          if (success) {
            translationsApplied++;
            console.log(`✅ Applied translation via field path: ${matchingFieldPath} → "${translationText.substring(0, 50)}..."`);
          }
        }
      });
      
    } catch (error) {
      console.warn('⚠️ New field path method failed, falling back to old method:', error.message);
      
      // FALLBACK: Use the old method if the new approach fails
      Object.entries(translations).forEach(([key, translationText]) => {
        if (!translationText || translationText.trim() === '') {
          return;
        }

        const replaced = this.findAndReplaceInContent(translatedContent.data, translationText, key);
        if (replaced) {
          translationsApplied++;
        }
      });
    }

    console.log(`🌍 Applied ${translationsApplied}/${Object.keys(translations).length} translations (${locale})`);

    translatedContent.locale = locale;
    translatedContent.meta = {
      ...translatedContent.meta,
      translatedFrom: content.id,
      translationLocale: locale,
      translatedAt: new Date().toISOString(),
      translationsApplied
    };

    return translatedContent;
  }

  // Find the Builder.io field path that corresponds to a translation key
  private findMatchingFieldPath(translationKey: string, fieldPathMap: { [path: string]: any }, contentName: string): string | null {
    // Translation keys are generated like: "final_11_how_can_i_cancel"
    // Field paths are like: "blocks.builder-76b6dcf2cad24c9f902479743d1f10d2#text"
    
    // Extract the content part from the translation key (remove prefix like "final_11_")
    const keyParts = translationKey.split('_');
    if (keyParts.length < 3) return null;
    
    // Remove the content name prefix (e.g., "final_11")
    const contentKeyWords = keyParts.slice(2); // Skip "final" and "11"
    const searchText = contentKeyWords.join(' ').replace(/_/g, ' ');
    
    console.log(`🔍 Looking for field path matching key "${translationKey}" (search: "${searchText}")`);
    
    // Find field path by matching the actual text content
    for (const [fieldPath, fieldValue] of Object.entries(fieldPathMap)) {
      if (typeof fieldValue === 'string') {
        // Remove HTML tags and normalize for comparison
        const normalizedFieldValue = fieldValue.replace(/<[^>]*>/g, '').toLowerCase().trim();
        const normalizedSearchText = searchText.toLowerCase().trim();
        
        // Check if the field value contains our search text
        if (normalizedFieldValue.includes(normalizedSearchText) || 
            normalizedSearchText.includes(normalizedFieldValue)) {
          console.log(`✅ Found matching field path: ${fieldPath} for key: ${translationKey}`);
          return fieldPath;
        }
      }
    }
    
    console.log(`❌ No matching field path found for key: ${translationKey}`);
    return null;
  }
  
  // Apply a translation to a specific Builder.io field path
  private applyTranslationToFieldPath(content: any, fieldPath: string, translationText: string): boolean {
    try {
      // Field paths look like: "blocks.builder-xxx#text"
      // But content structure is: content.data.blocks
      // So we need to adjust the path navigation
      
      const pathParts = fieldPath.split('.');
      let current = content;
      
      // If the first path part is "blocks", we need to look in content.data.blocks
      if (pathParts[0] === 'blocks' && content.data && content.data.blocks) {
        current = content.data;
      }
      
      // Navigate to the parent object
      for (let i = 0; i < pathParts.length - 1; i++) {
        const part = pathParts[i];
        if (current[part] === undefined) {
          console.log(`❌ Path part "${part}" not found in content structure`);
          console.log(`🔍 Available properties at this level:`, Object.keys(current));
          return false;
        }
        current = current[part];
      }
      
      // Handle the final part which might have a # (like "builder-xxx#text")
      const finalPart = pathParts[pathParts.length - 1];
      if (finalPart.includes('#')) {
        const [blockId, property] = finalPart.split('#');
        
        // Find the block with this ID
        if (Array.isArray(current)) {
          const block = current.find(b => b.id === `builder-${blockId}` || b.id === blockId);
          if (block && block.component && block.component.options) {
            // Apply translation to the text property
            if (property === 'text' && block.component.options.text !== undefined) {
              block.component.options.text = translationText;
              return true;
            }
          }
        }
      } else {
        // Direct property assignment
        if (current[finalPart] !== undefined) {
          current[finalPart] = translationText;
          return true;
        }
      }
      
      return false;
    } catch (error) {
      console.error(`❌ Error applying translation to field path ${fieldPath}:`, error);
      return false;
    }
  }

  private findAndReplaceInContent(obj: any, translationText: string, translationKey: string, path: string = ''): boolean {
    if (!obj || typeof obj !== 'object') {
      return false;
    }

    const skipFields = ['id', 'modelName', 'title', 'url', 'name', 'query', 'published', 'meta', 'createdBy', 'lastUpdated', 'folder', 'ownerId', 'createdDate', 'rev', 'variations', 'testRatio', 'screenshot', 'priority'];
    
    for (const [key, value] of Object.entries(obj)) {
      const currentPath = path ? `${path}.${key}` : key;
      
      if (path === '' && skipFields.includes(key)) {
        continue;
      }
      
      if (typeof value === 'string' && value.trim().length > 0) {
        if (this.isUserContent(value, key, currentPath)) {
          if (this.shouldReplaceText(value, translationText, translationKey)) {
            obj[key] = translationText;
            console.log(`✅ Applied translation: "${value}" → "${translationText}"`);
            return true;
          }
        }
      } else if (typeof value === 'object' && value !== null) {
        if (value.value && typeof value.value === 'string') {
          if (this.isUserContent(value.value, 'value', `${currentPath}.value`)) {
            if (this.shouldReplaceText(value.value, translationText, translationKey)) {
              const oldValue = value.value;
              value.value = translationText;
              console.log(`✅ Applied translation: "${oldValue}" → "${translationText}"`);
              return true;
            }
          }
        }
        
        if (this.findAndReplaceInContent(value, translationText, translationKey, currentPath)) {
          return true;
        }
      }
    }
    
    return false;
  }
  
  private isUserContent(text: string, fieldName: string, path: string): boolean {
    const systemValues = ['@builder.io/sdk:Element', 'Text', 'Image', 'flex', 'column', 'relative', 'border-box', 'normal', 'auto', 'inline-block', 'hidden', 'none', 'true', 'false'];
    const systemPatterns = [/^builder-[a-f0-9]+/, /^https?:\/\//, /^\d+px$/, /^#[a-f0-9]+$/i, /^rgba?\(/, /^[0-9]+$/];
    
    if (systemValues.includes(text) || systemPatterns.some(pattern => pattern.test(text))) {
      return false;
    }
    
    if (text.length < 3 || !/[a-zA-Z]/.test(text)) {
      return false;
    }
    
    const isInBlocks = path.includes('blocks') || path.includes('children');
    const isTextField = fieldName === 'text' || fieldName === 'value';
    const isOptionsText = path.includes('options') && (fieldName === 'text' || fieldName === 'value');
    
    return isInBlocks || isTextField || isOptionsText;
  }
  
  private shouldReplaceText(originalText: string, translationText: string, translationKey: string): boolean {
    const keyParts = translationKey.split('.');
    if (keyParts.length < 2) return false;
    
    const textPart = keyParts[keyParts.length - 1];
    const contentWords = textPart.split('_').filter(w => w.length > 2 && !['text', 'plugin'].includes(w));
    
    if (contentWords.length === 0) {
      const lengthMatch = Math.abs(originalText.length - translationText.length) < Math.max(originalText.length, translationText.length) * 0.5;
      return lengthMatch;
    }
    
    const originalLower = originalText.toLowerCase().replace(/[^a-z\s]/g, '');
    const hasKeyWords = contentWords.some(keyWord => originalLower.includes(keyWord));
    
    return hasKeyWords;
  }

  private async saveTranslatedContent(content: any, locale: string): Promise<void> {
    try {
      const translatedPayload = {
        ...content,
        id: undefined,
        name: `${content.name} (${locale})`,
        published: 'draft',
        locale: locale,
        meta: {
          ...content.meta,
          translatedFrom: content.id,
          translationLocale: locale,
          translatedAt: new Date().toISOString(),
        }
      };
      
      const result = await appState.createContent(content.modelName, translatedPayload);
      
      console.log(`✅ Created translated page: "${result.name || translatedPayload.name}"`);
      appState.snackBar.show(`Created translated content: ${result.name || translatedPayload.name}`);
      
      return;
      
    } catch (error) {
      console.error(`💥 Error creating translated content (${locale}):`, error.message);
      throw error;
    }
  }

  private async updateJobMetadata(translationJob: any, metadata: any): Promise<void> {
    try {
      // Extract plain data from MobX observables to avoid circular references
      const currentData = translationJob.data?.toJSON ? translationJob.data.toJSON() : translationJob.data;
      
      const updatedJob = {
        id: translationJob.id,
        modelId: translationJob.modelId,
        data: {
          ...currentData,
          ...metadata,
        },
      };
      
      console.log('📝 Updating job metadata:', metadata);
      await appState.updateLatestDraft(updatedJob);
    } catch (error) {
      console.error('💥 Error updating job metadata:', error);
      // Don't fail the whole workflow if metadata update fails
    }
  }
}