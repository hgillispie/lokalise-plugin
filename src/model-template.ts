// ============================================================================
// TRANSLATION JOB MODEL TEMPLATE
// ============================================================================
// Defines the Builder.io content model used for translation job management
// This creates a custom content type that appears in Builder.io's CMS
// Features:
// - Job configuration form (project selection, target languages)
// - Content entry management (list of pages/content to translate)
// - Workflow status tracking and metadata
// - Integration with Lokalise project data
// ============================================================================

import appState from '@builder.io/app-context';

// The name of the translation job model in Builder.io
export const translationModelName = 'translation-job';

// Helper function to find the translation job model once it's created
// Used throughout the plugin to check if the model exists and get its ID
export function getTranslationModel() {
  return appState.models.result.find((m: any) => m.name === translationModelName);
}

// ============================================================================
// MODEL TEMPLATE FACTORY
// ============================================================================
// Creates the Builder.io model configuration for translation jobs
// This defines the form fields, validation, and UI components
export const getTranslationModelTemplate = (
  privateKey: string,
  apiKey: string,
  pluginId: string
) => ({
  // Basic model configuration
  '@version': 2,
  name: translationModelName,
  kind: 'data', // This is a data model, not a page model
  subType: '',
  schema: {},
  // Custom publish button text for translation workflow
  publishText: 'Send to Lokalise',
  unPublishText: 'Cancel',
  // ========================================================================
  // FORM FIELD DEFINITIONS
  // ========================================================================
  // These fields appear in the translation job creation/edit form
  fields: [
    // Job description field - optional text for job identification
    {
      '@type': '@builder.io/core:Field',
      name: 'description',
      type: 'text',
      required: false,
      helperText: 'Lokalise job description',
    },
    // ======================================================================
    // CONTENT ENTRIES LIST
    // ======================================================================
    // This field stores the list of Builder.io content items to translate
    // Each entry contains content reference, preview URL, and instructions
    {
      '@type': '@builder.io/core:Field',
      name: 'entries',
      type: 'list',
      required: false,
      subFields: [
        // Instructions field for translators
        {
          '@type': '@builder.io/core:Field',
          name: 'instructions',
          type: 'text',
          required: false,
          subFields: [],
          helperText: '',
          autoFocus: false,
          simpleTextOnly: false,
          disallowRemove: false,
          broadcast: false,
          bubble: false,
          hideFromUI: false,
          hideFromFieldsEditor: false,
          showTemplatePicker: true,
          permissionsRequiredToEdit: '',
          advanced: false,
          copyOnAdd: false,
          onChange: '',
          showIf: '',
          mandatory: false,
          hidden: false,
          noPhotoPicker: false,
          model: '',
        },
        // Preview URL for content being translated
        {
          '@type': '@builder.io/core:Field',
          name: 'preview',
          type: 'url',
          required: false,
          subFields: [],
          helperText: '',
          autoFocus: false,
          simpleTextOnly: false,
          disallowRemove: false,
          broadcast: false,
          bubble: false,
          hideFromUI: false,
          hideFromFieldsEditor: false,
          showTemplatePicker: true,
          permissionsRequiredToEdit: '',
          advanced: false,
          copyOnAdd: false,
          onChange: '',
          showIf: '',
          mandatory: false,
          hidden: false,
          noPhotoPicker: false,
          model: '',
        },
        // Content reference - points to actual Builder.io content
        {
          '@type': '@builder.io/core:Field',
          name: 'content',
          type: 'reference',
          defaultValue: {
            '@type': '@builder.io/core:Reference',
            id: '',
            model: '',
          },
          required: true,
          subFields: [],
          helperText: 'The content to translate, must be published',
          autoFocus: false,
          simpleTextOnly: false,
          disallowRemove: false,
          broadcast: false,
          bubble: false,
          hideFromUI: false,
          hideFromFieldsEditor: false,
          showTemplatePicker: true,
          permissionsRequiredToEdit: '',
          advanced: false,
          copyOnAdd: false,
          onChange: '',
          showIf: '',
          mandatory: false,
          hidden: false,
          noPhotoPicker: false,
          model: '',
        },
      ],
      helperText: '',
      autoFocus: false,
      simpleTextOnly: false,
      disallowRemove: false,
      broadcast: false,
      bubble: false,
      hideFromUI: false,
      hideFromFieldsEditor: false,
      showTemplatePicker: true,
      permissionsRequiredToEdit: '',
      advanced: false,
      copyOnAdd: false,
      onChange: '',
      showIf: '',
      mandatory: false,
      hidden: false,
      noPhotoPicker: false,
      model: '',
    },
    // ======================================================================
    // LOKALISE PROJECT CONFIGURATION
    // ======================================================================
    // This field uses the custom LokaliseConfiguration editor component
    // It renders project selection dropdown and target language picker
    {
      '@type': '@builder.io/core:Field',
      name: 'jobDetails',
      type: 'LokaliseConfiguration', // Custom editor component
      defaultValue: {
        project: '', // Selected Lokalise project ID
        targetLocales: [], // Array of target language codes
      },
      required: true,
      subFields: [],
      helperText: '',
      autoFocus: false,
      simpleTextOnly: false,
      disallowRemove: false,
      broadcast: false,
      bubble: false,
      hideFromUI: false,
      hideFromFieldsEditor: false,
      showTemplatePicker: true,
      permissionsRequiredToEdit: '',
      advanced: false,
      copyOnAdd: true,
      onChange: '',
      showIf: '',
      mandatory: false,
      hidden: false,
      noPhotoPicker: false,
      model: '',
    },
  ],
  // ========================================================================
  // MODEL PERMISSIONS AND VISIBILITY SETTINGS
  // ========================================================================
  helperText: 'Lokalise Translation Jobs',
  // Security settings - only organization members can access
  publicWritable: false,
  publicReadable: false,
  strictPrivateRead: true,
  strictPrivateWrite: true,
  // Disable unused Builder.io features for cleaner UI
  showMetrics: false,
  showAbTests: false,
  showTargeting: false,
  showScheduling: false,
  // ========================================================================
  // MODEL VALIDATION HOOKS
  // ========================================================================
  // JavaScript validation that runs before publishing translation jobs
  // Ensures all required fields are filled and content is ready
  hooks: {
    validate: `async function run() {
      // Prevent re-publishing already sent jobs
      if (contentModel.published === 'published') {
          return {
              level: 'error',
              message: 'Job was already sent to Lokalise, please duplicate to create a new job'
          }
      }
      // Validate Lokalise project selection
      if (!contentModel.data.get('jobDetails')?.get('project')) {
        return {
            level: 'error',
            message: 'Please choose a Lokalise project for this job'
        }
      }
      // Validate target languages selection
      if (!contentModel.data.get('jobDetails')?.get('targetLocales')?.length) {
        return {
            level: 'error',
            message: 'Please choose at least one target language for this job'
        }
      }
      // Validate content entries - ensure at least one valid content reference
      const entries = contentModel.data.get('entries');
      const validEntries = entries.length > 0 && entries.every(entry => entry.get('content')?.id);

      if (!validEntries) {
          return {
              level: 'error',
              message: 'Please add content to this job'
          }
      }
  }
  return run();`,
  },
  webhooks: [],
  hideFromUI: false,
});
