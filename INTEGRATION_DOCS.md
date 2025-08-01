# Lokalise Integration for Builder.io

The Lokalise integration enables seamless content localization workflows by connecting your Builder.io content with Lokalise's powerful translation management platform.

## Overview

Lokalise is a translation management system that helps teams collaborate on localization projects. The Builder.io integration allows you to:

- **Extract translatable content** from your Builder pages automatically
- **Send content to Lokalise** for professional translation
- **Manage translation projects** directly from Builder's interface
- **Apply completed translations** to create localized versions of your content
- **Prevent duplicate translations** when adding new content to existing projects

## Prerequisites

Before setting up the integration, you'll need:

1. **A Lokalise account** - [Sign up here](https://lokalise.com) if you don't have one
2. **Admin access to your Builder.io space** to configure the integration
3. **A Lokalise project** set up for your content (can be created during setup)

## Getting Started

### Step 1: Obtain Your Lokalise API Token

1. Log into your [Lokalise account](https://app.lokalise.com)
2. Go to your **Profile** (click your avatar in the top right)
3. Navigate to **API tokens** in the left sidebar
4. Click **Create new token**
5. Give your token a descriptive name (e.g., "Builder.io Integration")
6. Select the appropriate permissions:
   - **Read** access to projects, keys, translations, and contributors
   - **Write** access to projects, keys, translations, and files
7. Click **Create token** and copy the generated token

> ⚠️ **Important**: Store your API token securely - you won't be able to see it again after creation.

### Step 2: Get Your Project ID

1. In Lokalise, navigate to your translation project
2. The **Project ID** is displayed in the project settings or visible in the URL: `https://app.lokalise.com/project/[PROJECT_ID]`
3. Copy this ID - you'll need it for the Builder configuration

### Step 3: Configure the Integration in Builder

1. In your Builder.io space, go to **Integrations**
2. Find and click on the **Lokalise** integration card
3. Click **Connect** or **Configure**
4. Enter your configuration details:
   - **API Token**: Paste the token from Step 1
   - **Project ID**: Enter the project ID from Step 2
5. Click **Save** to complete the setup

## Translation Workflow

### Creating a Translation Job

1. **Select Content**: Navigate to your content in Builder and select the pages you want to translate
2. **Add to Translation Job**: 
   - For single pages: Click the three-dot menu → **Add to translation job**
   - For multiple pages: Select pages → **Actions** → **Translate**
3. **Choose or Create Job**: 
   - Select an existing translation job to add content
   - Or create a new job by entering a descriptive name
4. **Configure Translation Settings**:
   - **Lokalise Project**: Select your target project
   - **Target Languages**: Choose which languages to translate into
   - **Description**: Add context for translators (optional)

### Sending Content to Lokalise

1. **Navigate to Translation Jobs**: Go to the translation jobs section in Builder
2. **Open Your Job**: Click on the job you want to send
3. **Review Content**: Verify all pages and settings are correct
4. **Send to Lokalise**: Click **Send to Lokalise** button
5. **Confirmation**: You'll see a success message and task details

The integration will:
- Extract all translatable text from your content
- Create human-readable translation keys (e.g., `homepage.text_1_welcome_message`)
- Upload content to your Lokalise project
- Create translation tasks for your team or translators

### Managing Translations in Lokalise

1. **Access Your Project**: Log into Lokalise and open your project
2. **Review Translation Keys**: All Builder content appears as structured keys
3. **Assign Translators**: Use Lokalise's task management to assign work
4. **Track Progress**: Monitor translation completion in Lokalise dashboard
5. **Quality Assurance**: Use Lokalise's review and approval workflows

### Applying Completed Translations

1. **Check Translation Status**: Ensure translations are completed in Lokalise
2. **Return to Builder**: Navigate to your translation job
3. **Apply Translations**: Click **Apply Translation** button
4. **Automatic Creation**: Builder creates new localized versions of your content
5. **Review Results**: Check the generated pages and publish when ready

## Advanced Features

### Adding Content to Existing Jobs

You can add new content to translation jobs that have already been sent to Lokalise:

1. **Add Content**: Use "Add to translation job" and select an existing job
2. **Duplicate Detection**: The system automatically prevents duplicate translation keys
3. **Incremental Updates**: Only new content is sent to Lokalise, preserving existing translations

### Content Exclusions

Mark specific text elements to exclude from translation:

1. **Select Text Element**: In the Builder editor, select a text block
2. **Context Menu**: Right-click and choose **Exclude from future translations**
3. **Reversal**: Use **Include in future translations** to re-enable translation

### Translation Job Management

- **View Pending Jobs**: See all content currently in translation
- **Remove Content**: Remove pages from translation jobs before sending
- **Job Status Tracking**: Monitor progress from Builder's interface
- **Project Links**: Quick access to view jobs in Lokalise

## Best Practices

### Content Preparation

- **Finalize Content**: Complete all content editing before sending to translation
- **Use Descriptive Names**: Give your pages and jobs meaningful names for translators
- **Add Context**: Include descriptions and instructions for translators
- **Review Structure**: Ensure content is properly structured before translation

### Translation Management

- **Consistent Terminology**: Use Lokalise's glossary and translation memory features
- **Quality Control**: Implement review workflows in Lokalise
- **Regular Updates**: Don't let translations sit idle - maintain momentum
- **Version Control**: Keep track of content changes and re-translation needs

### Workflow Optimization

- **Batch Similar Content**: Group related pages in the same translation job
- **Plan Release Cycles**: Coordinate translation schedules with content releases
- **Monitor Progress**: Regular check-ins on translation status
- **Test Thoroughly**: Always review applied translations before publishing

## Troubleshooting

### Common Issues

#### "No translatable content found"
- **Cause**: Selected content contains no text elements or only system text
- **Solution**: Ensure pages have user-generated text content, not just system elements

#### "API token invalid"
- **Cause**: Incorrect or expired API token
- **Solution**: Generate a new token in Lokalise and update the integration settings

#### "Project not found"
- **Cause**: Incorrect project ID or insufficient permissions
- **Solution**: Verify the project ID and ensure your API token has access to the project

#### "Translation job already sent"
- **Cause**: Attempting to modify a job that's already been processed
- **Solution**: Create a new job or add content to an existing draft job

### Getting Help

#### Lokalise Resources
- [Lokalise Help Center](https://docs.lokalise.com/)
- [API Documentation](https://developers.lokalise.com/)
- [Community Forum](https://forum.lokalise.com/)

#### Builder.io Support
- [Builder Documentation](https://www.builder.io/c/docs)
- [Community Forum](https://forum.builder.io/)
- [Support Portal](https://builder.io/support)

#### Integration-Specific Issues
For issues specific to the Lokalise integration:
1. Check the browser console for error messages
2. Verify your API token and project permissions in Lokalise  
3. Ensure your content is published and accessible in Builder
4. Contact Builder support with specific error messages and steps to reproduce

## Security and Permissions

### API Token Security
- **Secure Storage**: API tokens are encrypted and stored securely by Builder
- **Limited Scope**: Use tokens with minimal required permissions
- **Regular Rotation**: Consider rotating API tokens periodically
- **Team Access**: Limit integration configuration to admin users

### Content Access
- **Project Isolation**: Content from different Builder spaces remains isolated
- **User Permissions**: Respects both Builder and Lokalise user permissions
- **Audit Trail**: Both platforms maintain logs of integration activities

## Pricing and Limits

### Lokalise Pricing
Translation costs are managed through your Lokalise subscription. The Builder integration doesn't add additional fees, but consider:
- **Character Limits**: Based on your Lokalise plan
- **User Limits**: Translator and reviewer seats in Lokalise
- **Project Limits**: Number of projects in your Lokalise account

### API Rate Limits
The integration respects Lokalise's API rate limits:
- **Requests per minute**: Automatically managed by the integration
- **Bulk Operations**: Large translation jobs are processed in batches
- **Retry Logic**: Automatic retry for temporary API issues

## Migration and Data

### Migrating from Other Translation Services
If you're switching from another translation service:
1. **Export Existing Translations**: Download completed translations from your current service
2. **Import to Lokalise**: Use Lokalise's import features to preserve translation memory
3. **Update Integration**: Configure the Builder-Lokalise integration
4. **Test Workflow**: Run a small test translation to verify everything works

### Data Export
Your translation data can be exported from Lokalise at any time:
- **Translation Memory**: Export TM for use in other tools
- **Completed Translations**: Download in various formats
- **Project Data**: Full project exports available

## Updates and Maintenance

### Plugin Updates
The Lokalise integration is automatically updated with new features and improvements. Updates include:
- **New Features**: Enhanced workflow capabilities
- **Bug Fixes**: Resolved issues and improved stability  
- **API Changes**: Compatibility with Lokalise API updates

### Maintenance Windows
Scheduled maintenance is rare but may occasionally affect the integration:
- **Advance Notice**: Updates communicated through Builder's status page
- **Minimal Downtime**: Updates typically require no downtime
- **Rollback Capability**: Quick rollback if issues occur

---

*Last updated: January 2025*

*For the most current information, visit the Builder.io documentation or contact support.*