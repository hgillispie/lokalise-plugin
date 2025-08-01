# Lokalise Integration Deployment Guide

This guide walks you through deploying the complete Lokalise integration for Builder.io, including both the backend API server and frontend plugin.

## Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Builder.io    │───▶│   Backend API    │───▶│   Lokalise API  │
│  (Frontend      │    │   (Railway)      │    │                 │
│   Plugin)       │    │                  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Prerequisites

- [Railway account](https://railway.app) (free tier available)
- [GitHub account](https://github.com) for code hosting
- [Lokalise account](https://lokalise.com) with API access
- Admin access to your Builder.io space

## Step 1: Deploy Backend API Server

### Option A: One-Click Railway Deploy (Recommended)

1. **Fork Repository** (or use the provided repository)
2. **Click Deploy Button**:
   [![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/template/your-template-id)
3. **Configure Environment Variables**:
   - `LOKALISE_API_TOKEN`: Your Lokalise API token
   - `LOKALISE_PROJECT_ID`: Your default project ID (optional)
   - `PORT`: 3000 (default)
   - `ALLOWED_ORIGINS`: `https://builder.io,https://app.builder.io,http://localhost:1234`

### Option B: Manual Railway Deploy

1. **Install Railway CLI**:
   ```bash
   npm install -g @railway/cli
   railway login
   ```

2. **Clone and Deploy**:
   ```bash
   git clone https://github.com/your-username/lokalise-integration
   cd lokalise-integration/backend
   railway up
   ```

3. **Set Environment Variables**:
   ```bash
   railway variables set LOKALISE_API_TOKEN=your_token_here
   railway variables set ALLOWED_ORIGINS=https://builder.io,https://app.builder.io
   ```

### Verify Backend Deployment

1. **Check Health Endpoint**:
   ```bash
   curl https://your-app.railway.app/health
   ```
   
2. **Expected Response**:
   ```json
   {
     "status": "healthy",
     "timestamp": "2024-01-15T10:30:00Z",
     "uptime": 3600,
     "environment": "production",
     "version": "1.0.0"
   }
   ```

## Step 2: Configure Builder.io Plugin

### Install Plugin

1. **Navigate to Builder.io Integrations**:
   - Go to your Builder.io space
   - Navigate to **Integrations** page
   - Find **Lokalise** integration card

2. **Configure Plugin Settings**:
   - **Backend URL**: `https://your-app.railway.app` (your Railway URL)
   - **API Token**: Your Lokalise API token
   - **Project ID**: Your Lokalise project ID

3. **Save Configuration**:
   - Click **Save** to complete setup
   - Plugin will validate connection to backend

### Test Integration

1. **Create Translation Job**:
   - Select a published page
   - Click **Add to translation job**
   - Create new job with target languages

2. **Send to Lokalise**:
   - Open the translation job
   - Configure project and target languages
   - Click **Send to Lokalise**

3. **Verify in Lokalise**:
   - Check your Lokalise project
   - Confirm keys were created
   - Verify translation tasks if enabled

## Step 3: Customer Handover (Enterprise)

### For Enterprise Customers

When transferring ownership to an enterprise customer:

1. **Repository Transfer**:
   ```bash
   # Customer forks repository
   git clone https://github.com/customer/lokalise-integration
   cd lokalise-integration
   ```

2. **Railway Account Setup**:
   - Customer creates Railway account
   - Connects GitHub repository
   - Deploys to their Railway account

3. **Environment Configuration**:
   ```bash
   # Set customer's Lokalise credentials
   railway variables set LOKALISE_API_TOKEN=customer_token
   railway variables set ALLOWED_ORIGINS=https://customer-builder-space.com
   ```

4. **Update Builder Configuration**:
   - Update backend URL in Builder plugin settings
   - Point to customer's Railway deployment
   - Test end-to-end functionality

5. **Documentation Handover**:
   - Provide complete deployment documentation
   - Share admin credentials and access
   - Schedule handover call for knowledge transfer

## Advanced Configuration

### Custom Domain (Optional)

1. **Configure Custom Domain in Railway**:
   ```bash
   railway domain add your-lokalise-api.company.com
   ```

2. **Update DNS Records**:
   - Add CNAME record pointing to Railway
   - Configure SSL certificate (automatic)

3. **Update Builder Plugin**:
   - Change backend URL to custom domain
   - Test functionality

### Environment-Specific Deployments

#### Staging Environment
```bash
# Deploy staging version
railway environment create staging
railway up --environment staging

# Configure staging variables
railway variables set NODE_ENV=staging --environment staging
railway variables set ALLOWED_ORIGINS=https://staging-builder.company.com --environment staging
```

#### Production Environment
```bash
# Deploy production version
railway environment create production
railway up --environment production

# Configure production variables
railway variables set NODE_ENV=production --environment production
railway variables set ALLOWED_ORIGINS=https://builder.company.com --environment production
```

### Monitoring and Logging

#### Health Checks
Railway automatically monitors the `/health` endpoint. Custom monitoring:

```bash
# Check API health
curl https://your-app.railway.app/health

# Check specific endpoints
curl -H "Authorization: Bearer YOUR_TOKEN" \
     https://your-app.railway.app/api/projects
```

#### Log Monitoring
```bash
# View logs in Railway
railway logs

# Follow logs in real-time
railway logs --follow
```

### Security Configuration

#### API Rate Limiting
```bash
# Configure rate limits
railway variables set RATE_LIMIT_WINDOW_MS=900000
railway variables set RATE_LIMIT_MAX_REQUESTS=100
```

#### CORS Configuration
```bash
# Restrict origins for production
railway variables set ALLOWED_ORIGINS=https://your-builder-space.com,https://app.builder.io
```

## Troubleshooting

### Common Issues

#### Backend Not Responding
1. **Check Railway Logs**:
   ```bash
   railway logs --tail 100
   ```

2. **Verify Environment Variables**:
   ```bash
   railway variables
   ```

3. **Check Health Endpoint**:
   ```bash
   curl https://your-app.railway.app/health
   ```

#### CORS Errors
1. **Update Allowed Origins**:
   ```bash
   railway variables set ALLOWED_ORIGINS=https://builder.io,https://app.builder.io,https://your-domain.com
   ```

2. **Check Browser Console**:
   - Look for CORS error messages
   - Verify request origins match allowed origins

#### Authentication Errors
1. **Verify API Token**:
   - Test token directly with Lokalise API
   - Check token permissions in Lokalise dashboard

2. **Check Token Configuration**:
   ```bash
   # Verify token is set correctly
   railway variables | grep LOKALISE_API_TOKEN
   ```

#### Plugin Configuration Issues
1. **Verify Backend URL**:
   - Ensure URL is correct and accessible
   - Test health endpoint from browser

2. **Check Plugin Settings**:
   - Backend URL should not end with trailing slash
   - API token should be valid Lokalise token
   - Project ID should exist in Lokalise

### Support Resources

#### Documentation
- [Railway Documentation](https://docs.railway.app/)
- [Lokalise API Documentation](https://developers.lokalise.com/)
- [Builder.io Plugin Documentation](https://www.builder.io/c/docs/plugins)

#### Community Support
- [Railway Discord](https://discord.gg/railway)
- [Builder.io Forum](https://forum.builder.io/)
- [Lokalise Community](https://forum.lokalise.com/)

## Cost Estimation

### Railway Costs
- **Starter Plan**: $5/month (recommended for most use cases)
- **Pro Plan**: $20/month (for high-traffic scenarios)
- **Usage-based pricing** for additional resources

### Lokalise Costs
- Based on your Lokalise subscription plan
- Character limits and user seats apply
- API usage included in most plans

### Total Monthly Cost
- **Small Team**: ~$5-10/month (Railway + Lokalise basic)
- **Enterprise**: ~$50-100/month (Railway Pro + Lokalise enterprise)

## Maintenance

### Regular Updates
1. **Backend Updates**:
   ```bash
   git pull origin main
   railway up
   ```

2. **Plugin Updates**:
   - Update plugin code in Builder.io
   - Test functionality after updates

### Backup Strategy
1. **Configuration Backup**:
   - Document all environment variables
   - Save Railway and Builder configurations

2. **Code Backup**:
   - Regular Git commits and pushes
   - Tag stable releases

### Monitoring
1. **Set up alerts** for backend downtime
2. **Monitor API usage** and rate limits
3. **Track translation job success rates**

---

**Need Help?** Contact your Builder.io team or create an issue on GitHub for technical support.