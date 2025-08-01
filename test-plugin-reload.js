// Quick test to verify plugin is loading with timestamps
const fetch = require('node-fetch');

async function testPlugin() {
  const timestamp = Date.now();
  const url = `http://localhost:1268/plugin.system.js?v=${timestamp}`;
  
  console.log(`🔍 Testing plugin URL: ${url}`);
  
  try {
    const response = await fetch(url);
    const headers = response.headers;
    
    console.log('📊 Response status:', response.status);
    console.log('🔧 Cache-Control:', headers.get('cache-control'));
    console.log('📅 Last-Modified:', headers.get('last-modified'));
    console.log('🆔 ETag:', headers.get('etag'));
    
    if (response.ok) {
      console.log('✅ Plugin accessible with cache-busting');
    } else {
      console.log('❌ Plugin request failed');
    }
  } catch (error) {
    console.error('💥 Error:', error.message);
  }
}

testPlugin();