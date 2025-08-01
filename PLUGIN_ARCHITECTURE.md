# LOKALISE TRANSLATION PLUGIN - COMPREHENSIVE ARCHITECTURE GUIDE

## 🚀 QUICK START FOR NEW DEVELOPERS

This plugin integrates Builder.io with Lokalise (translation management service). If this IDE crashes or a new developer needs to continue work, this document provides complete context.

## 📁 PROJECT STRUCTURE

```
/Users/hunter/builder/plugins/
├── lokalise/                     # Frontend Plugin (Builder.io)
│   ├── src/
│   │   ├── plugin.tsx            # Main plugin registration & initialization
│   │   ├── lokalise.ts           # API client & backend communication
│   │   ├── lokalise-configuration-editor.tsx  # Project/language picker UI  
│   │   ├── translation-workflow.ts  # Translation job processing
│   │   ├── snackbar-utils.tsx    # User notifications
│   │   ├── model-template.ts     # Translation job content model
│   │   └── plugin-helpers.ts     # Utility functions
│   ├── rollup.config.ts          # Build configuration
│   └── package.json             # Dependencies & scripts
└── lokalise-backend/             # Backend API (Railway deployment)
    ├── src/
    │   ├── routes/               # API endpoints (/api/projects, /api/keys, etc.)
    │   ├── lokalise-client.ts    # Lokalise API wrapper
    │   └── middleware/           # Authentication & validation
    └── Dockerfile               # Railway deployment config
```

## 🏗️ SYSTEM ARCHITECTURE

### Data Flow
```
Builder.io → Frontend Plugin → Backend API → Lokalise API
    ↑                                              ↓
Content Management ← Translation Results ← Translation Process
```

### Component Responsibilities

1. **Frontend Plugin (`plugin.tsx`)**
   - Registers with Builder.io's commerce plugin system
   - Manages configuration UI and localStorage fallback
   - Handles translation job publishing events
   - Provides content actions (translate, apply, view, etc.)

2. **API Client (`lokalise.ts`)**
   - Communicates with backend API (not directly with Lokalise)
   - Handles URL path conversion and authentication
   - Manages configuration loading with dual storage strategy
   - Provides content extraction and workflow methods

3. **Configuration Editor (`lokalise-configuration-editor.tsx`)**
   - Renders project selection dropdown
   - Provides target language multi-select
   - Integrates with MobX for reactive updates

4. **Translation Workflow (`translation-workflow.ts`)**
   - Processes published translation jobs
   - Extracts translatable content from Builder.io components
   - Creates translation keys and uploads content to Lokalise

5. **Backend API (`lokalise-backend/`)**
   - Deployed on Railway at: `https://talented-delight-production.up.railway.app`
   - Proxies requests between frontend and Lokalise API
   - Handles authentication and rate limiting
   - Provides content parsing and key generation

## ⚙️ CONFIGURATION SYSTEM

### Dual Storage Strategy
The plugin uses a sophisticated configuration system to ensure settings persist:

1. **Primary Storage**: Builder.io organization plugin settings
2. **Fallback Storage**: localStorage with timestamp validation

### Required Settings
- `backendUrl`: Rails API server URL (default: Railway deployment)
- `apiToken`: Lokalise API token (from Profile > API tokens)
- `projectId`: Lokalise project ID

### Configuration Flow
```
1. User opens plugin → Check Builder.io settings
2. If incomplete → Check localStorage fallback  
3. If still incomplete → Show configuration dialog
4. User saves → Write to both storage locations
5. Reinitialize API clients without page reload
```

## 🔄 TRANSLATION WORKFLOW

### Job Creation Process
1. User selects content items and clicks "Translate"
2. System creates translation job entry in Builder.io
3. User configures Lokalise project and target languages
4. User publishes job → triggers `sendJobToLokalise()`

### Content Processing Pipeline
```
Published Job → Validate Entries → Extract Content → Create Keys → Upload Files → Update Metadata
```

### Key Components
- **Job Validation**: Ensures valid content references and configuration
- **Content Extraction**: Parses Builder.io components for translatable strings
- **Key Generation**: Creates unique translation keys with context
- **File Upload**: Sends source content to Lokalise in JSON format

## 🛠️ TECHNICAL DETAILS

### API Communication
- Frontend uses custom URL path conversion for backend routing
- Example: `projects/123` → `/api/projects/123`
- All requests include Bearer token authentication
- Response format: `{ success: true, data: {...}, timestamp: "..." }`

### Event Handling
The plugin monitors translation job publishing using two approaches:
1. **Primary**: Builder.io's `contentPublished` event subscription
2. **Fallback**: Polling-based state change detection (every 3 seconds)

### Error Handling
- Comprehensive logging with emoji prefixes for easy debugging
- Graceful fallbacks for configuration and API failures
- User-friendly error messages via snackbar notifications

## 🐛 DEBUGGING TIPS

### Common Issues & Solutions

1. **Configuration Not Persisting**
   - Check localStorage: `localStorage.getItem('lokalise-plugin-@builder.io/plugin-lokalise')`
   - Verify Builder.io settings: Look for `backendUrl`, `apiToken`, `projectId`

2. **Project Selection Fails**
   - Verify backend API is responding: Test `/api/projects` endpoint
   - Check API token permissions in Lokalise dashboard

3. **Languages Not Loading**
   - Backend includes languages in project response (no separate endpoint needed)
   - Check response structure: `data.project.languages` array

4. **Translation Jobs Not Publishing**
   - Check translation model exists: `getTranslationModel()`
   - Verify job has valid content entries and configuration
   - Monitor console for polling/event handler logs

### Console Commands
```javascript
// Test workflow manually
window.testLokaliseWorkflow()

// Check current configuration
localStorage.getItem('lokalise-plugin-@builder.io/plugin-lokalise')

// View available models
appState.models.result.map(m => m.name)
```

## 🚀 DEPLOYMENT INFORMATION

### Frontend Plugin
- Build: `npm run build` (creates `dist/plugin.system.js`)
- Dev Server: `npm start` (serves on `localhost:1268`)
- Auto-deploys when used in Builder.io interface

### Backend API
- Platform: Railway
- URL: `https://talented-delight-production.up.railway.app`
- Deploy: Push to connected git repository
- Environment: Requires `LOKALISE_API_TOKEN` (optional fallback)

## 📝 RECENT CHANGES & FIXES

### Configuration System
- ✅ Added localStorage fallback for settings persistence  
- ✅ Fixed dual storage strategy with both Builder.io settings and localStorage
- ✅ Created HTML modal configuration dialog (avoids React dependency issues)

### API Communication  
- ✅ Fixed backend project response structure (removed nested `.project` extraction)
- ✅ Fixed frontend URL path conversion logic (`path.split('/').length === 2`)
- ✅ Eliminated unnecessary `/languages` API call (data already in project response)

### UI & UX
- ✅ Project selection dropdown now shows correct names instead of "undefined"
- ✅ Target language picker populates with available project languages
- ✅ Responsive design for mobile devices in notifications

## 🔮 FUTURE DEVELOPMENT

### Planned Features
- Translation status tracking and progress indicators
- Bulk translation management interface
- Advanced content filtering and selection
- Translation memory integration
- Automated translation application workflow

### Security Considerations
- Move API token storage from localStorage to more secure method
- Implement token refresh mechanism
- Add request signing for enhanced security

---

**For Emergency Assistance**: This plugin integrates Builder.io with Lokalise through a Railway-deployed backend. All configuration is stored in both Builder.io settings and localStorage. The main workflow centers around `sendJobToLokalise()` in `translation-workflow.ts`.