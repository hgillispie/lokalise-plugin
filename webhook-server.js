const http = require('http');
const url = require('url');

// In-memory storage for our translation workflows
const workflows = new Map();

const server = http.createServer((req, res) => {
  console.log(`📡 Incoming ${req.method} request to ${req.url}`);
  console.log('📋 Headers:', req.headers);
  
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    console.log('✅ Handling OPTIONS preflight');
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = url.parse(req.url, true);
  
  if (req.method === 'POST' && parsedUrl.pathname === '/webhook') {
    console.log('📥 Webhook received');
    
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        console.log('📋 Webhook data:', data);
        
        // Store the translation job data
        const jobId = data.id;
        workflows.set(jobId, data);
        
        // Trigger the Lokalise workflow
        console.log('🚀 Triggering Lokalise workflow for job:', jobId);
        
        // Send response
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, jobId }));
        
        // Simulate the Lokalise workflow
        console.log('📋 Job data received:', {
          id: data.id,
          name: data.name,
          jobDetails: data.data?.jobDetails,
          entries: data.data?.entries?.length || 0
        });
        
        // Here we would call the actual Lokalise API
        console.log('✅ Job queued for Lokalise processing');
        console.log('🎯 Next: This would create tasks in Lokalise project:', data.data?.jobDetails?.project);
        
      } catch (error) {
        console.error('💥 Webhook error:', error);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
      }
    });
  } else if (req.method === 'GET' && parsedUrl.pathname === '/test') {
    console.log('🧪 Test endpoint called');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'Webhook server is running', timestamp: new Date().toISOString() }));
  } else {
    console.log('❌ Unknown endpoint:', parsedUrl.pathname);
    res.writeHead(404);
    res.end('Not found');
  }
});

const PORT = 1269; // Different port from rollup server
server.listen(PORT, () => {
  console.log(`🎣 Webhook server listening on http://localhost:${PORT}`);
});