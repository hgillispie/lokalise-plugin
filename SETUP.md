# Lokalise Plugin Setup Guide

## Prerequisites

1. **Lokalise Account**: Sign up at [lokalise.com](https://lokalise.com)
2. **Lokalise Project**: Create a localization project with your desired languages
3. **Builder.io Account**: With admin access to install plugins

## Installation Steps

### 1. Get Lokalise Credentials

1. **API Token**:
   - Go to [Lokalise Profile > API Tokens](https://app.lokalise.com/profile#apitokens)
   - Click "Generate new token"
   - Select "Read/Write" permissions
   - Copy the generated token

2. **Project ID**:
   - Open your Lokalise project
   - Find the Project ID in the URL: `https://app.lokalise.com/project/{PROJECT_ID}`
   - Or go to Project Settings > General to find the ID

### 2. Install Plugin in Builder.io

1. **Via Plugin Marketplace** (Recommended):
   - Go to Builder.io Space Settings > Integrations
   - Search for "Lokalise" 
   - Click Install

2. **Manual Installation** (Development):
   - Build the plugin: `npm run build`
   - Upload to Builder.io as custom plugin

### 3. Configure Plugin

1. In Builder.io, go to Space Settings > Integrations
2. Find the Lokalise plugin and click Configure
3. Enter your credentials:
   - **API Token**: Your Lokalise API token from step 1
   - **Project ID**: Your Lokalise project ID from step 1
4. Configure optional settings:
   - **Auto-create Lokalise Tasks**: Enable to automatically create translation tasks
   - **Copy Locales from Lokalise to Builder**: Sync available languages

### 4. Test the Integration

1. **Test API Connection**:
   ```bash
   # Update test script with your credentials
   node test-lokalise-integration.js
   ```

2. **Create a Translation Job**:
   - Go to any Builder content
   - Click the three-dot menu > "Add to translation job"
   - Create a new job or add to existing
   - Configure target languages
   - Publish the job to send to Lokalise

## Usage Workflow

### Creating Translation Jobs

1. **Bulk Translation**:
   - Go to Content list
   - Select multiple published content items
   - Click "Translate" in bulk actions
   - Configure job settings and target languages

2. **Single Content Translation**:
   - Open any published content
   - Click three-dot menu > "Add to translation job"
   - Choose existing job or create new one

### Managing Translations

1. **Send to Lokalise**:
   - Open translation job in Builder
   - Configure project and target languages
   - Click "Send to Lokalise"
   - Content will be uploaded and tasks created (if enabled)

2. **Translate in Lokalise**:
   - Open your Lokalise project
   - Find the uploaded content/tasks
   - Translate manually or assign to translators

3. **Apply Translations**:
   - Return to Builder translation job
   - Click "Apply Translation"
   - Translations will be downloaded and applied to content

## Advanced Configuration

### Webhook Setup (Optional)

For automatic translation updates:

1. **In Lokalise**:
   - Go to Project Settings > Webhooks
   - Add webhook URL: `https://builder.io/api/v1/lokalise/webhook`
   - Subscribe to events:
     - `project.translation.updated`
     - `project.task.completed`

2. **In Builder**:
   - Webhooks are automatically handled by the plugin
   - Check Space Settings > Webhooks for status

### Content Exclusions

Exclude specific text elements from translation:

1. In Builder Visual Editor
2. Right-click any text element
3. Select "Exclude from future translations"
4. Element will be skipped in translation jobs

## Troubleshooting

### Common Issues

1. **"No Lokalise projects found"**:
   - Check API token has correct permissions
   - Verify project ID is correct
   - Ensure project exists and is accessible

2. **"Failed to send to Lokalise"**:
   - Check API token hasn't expired
   - Verify project supports the selected file format
   - Check Lokalise project language settings

3. **Translations not applying**:
   - Ensure translations are completed in Lokalise
   - Check target languages match between Builder and Lokalise
   - Verify download permissions on API token

### Debug Steps

1. **Check Plugin Logs**:
   - Open Browser Developer Tools > Console
   - Look for Lokalise-related errors

2. **Test API Connection**:
   ```bash
   # Use the provided test script
   node test-lokalise-integration.js
   ```

3. **Verify Configuration**:
   - Space Settings > Integrations > Lokalise
   - Check all required fields are filled
   - Test connection button (if available)

## Development

### Local Development

1. **Clone Repository**:
   ```bash
   git clone <repository-url>
   cd plugins/lokalise
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Development Build**:
   ```bash
   npm run start  # Builds and serves locally
   ```

4. **Production Build**:
   ```bash
   npm run build
   ```

### Testing

1. **API Testing**:
   ```bash
   node test-lokalise-integration.js
   ```

2. **Plugin Testing**:
   - Use local development server
   - Test in Builder sandbox environment
   - Verify all workflow steps

## Support

For issues and questions:

1. Check this documentation
2. Review console logs for errors
3. Test API connection independently
4. Contact Builder.io support with detailed error information

## API Reference

### Lokalise API Endpoints Used

- `GET /projects` - List projects
- `GET /projects/{id}` - Get project details  
- `POST /projects/{id}/keys` - Create translation keys
- `POST /projects/{id}/files/upload` - Upload content files
- `POST /projects/{id}/files/download` - Download translations
- `POST /projects/{id}/tasks` - Create translation tasks

### Required Permissions

- Read projects and project details
- Create and update translation keys
- Upload and download files
- Create translation tasks (if auto-creation enabled)