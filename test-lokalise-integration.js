// Test script for Lokalise API integration
// Run this with: node test-lokalise-integration.js

const API_TOKEN = 'YOUR_LOKALISE_API_TOKEN'; // Replace with your actual token
const PROJECT_ID = 'YOUR_PROJECT_ID'; // Replace with your actual project ID
const BASE_URL = 'https://api.lokalise.com/api2';

async function testLokaliseAPI() {
  const headers = {
    'X-Api-Token': API_TOKEN,
    'Content-Type': 'application/json',
  };

  try {
    console.log('🔍 Testing Lokalise API connection...\n');

    // Test 1: Get all projects
    console.log('1. Fetching all projects...');
    const projectsResponse = await fetch(`${BASE_URL}/projects`, { headers });
    const projectsData = await projectsResponse.json();
    
    if (projectsResponse.ok) {
      console.log(`✅ Found ${projectsData.projects?.length || 0} projects`);
      if (projectsData.projects?.length > 0) {
        console.log(`   First project: ${projectsData.projects[0].name} (${projectsData.projects[0].project_id})`);
      }
    } else {
      console.log('❌ Failed to fetch projects:', projectsData);
      return;
    }

    // Test 2: Get specific project details
    if (PROJECT_ID) {
      console.log(`\n2. Fetching project details for ${PROJECT_ID}...`);
      const projectResponse = await fetch(`${BASE_URL}/projects/${PROJECT_ID}`, { headers });
      const projectData = await projectResponse.json();
      
      if (projectResponse.ok) {
        const project = projectData.project;
        console.log(`✅ Project: ${project.name}`);
        console.log(`   Base language: ${project.base_language_iso}`);
        console.log(`   Languages: ${project.languages?.map(l => l.lang_iso).join(', ')}`);
        console.log(`   Total keys: ${project.statistics?.keys_total || 0}`);
      } else {
        console.log('❌ Failed to fetch project details:', projectData);
        return;
      }

      // Test 3: Get project keys
      console.log(`\n3. Fetching keys for project ${PROJECT_ID}...`);
      const keysResponse = await fetch(`${BASE_URL}/projects/${PROJECT_ID}/keys`, { headers });
      const keysData = await keysResponse.json();
      
      if (keysResponse.ok) {
        console.log(`✅ Found ${keysData.keys?.length || 0} keys`);
        if (keysData.keys?.length > 0) {
          const firstKey = keysData.keys[0];
          console.log(`   First key: ${JSON.stringify(firstKey.key_name)} (ID: ${firstKey.key_id})`);
        }
      } else {
        console.log('❌ Failed to fetch keys:', keysData);
      }

      // Test 4: Create a test key (optional - uncomment to test)
      /*
      console.log(`\n4. Creating a test key...`);
      const createKeyResponse = await fetch(`${BASE_URL}/projects/${PROJECT_ID}/keys`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          keys: [{
            key_name: 'test.builder.integration',
            description: 'Test key from Builder.io integration',
            platforms: ['web'],
            tags: ['builder-test']
          }]
        })
      });
      const createKeyData = await createKeyResponse.json();
      
      if (createKeyResponse.ok) {
        console.log(`✅ Created test key with ID: ${createKeyData.keys[0].key_id}`);
      } else {
        console.log('❌ Failed to create test key:', createKeyData);
      }
      */

      console.log('\n🎉 All tests completed successfully!');
      console.log('\nNext steps:');
      console.log('1. Copy your API token and project ID to the Builder.io plugin configuration');
      console.log('2. Install the plugin in Builder.io');
      console.log('3. Test creating a translation job with sample content');

    } else {
      console.log('\n⚠️  PROJECT_ID not set. Update the script with your project ID to run full tests.');
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Sample content structure for testing Builder integration
const sampleBuilderContent = {
  id: 'test-content-123',
  modelName: 'page',
  data: {
    title: 'Welcome to our website',
    description: 'This is a sample page for testing translation',
    blocks: [
      {
        '@type': '@builder.io/sdk:Element',
        component: {
          name: 'Text',
          options: {
            text: 'Hello, world! This text should be translated.'
          }
        }
      },
      {
        '@type': '@builder.io/sdk:Element',
        component: {
          name: 'Text',
          options: {
            text: 'Another piece of text for translation testing.'
          }
        }
      }
    ]
  }
};

function testContentExtraction() {
  console.log('\n📝 Testing content extraction...');
  
  // Simulate the content extraction logic
  const extractTranslatableFields = (content) => {
    const fields = [];
    
    const traverse = (obj, path = '') => {
      if (typeof obj === 'string' && obj.trim().length > 0) {
        fields.push({ path: path || 'text', value: obj });
      } else if (typeof obj === 'object' && obj !== null) {
        Object.keys(obj).forEach(key => {
          if (key === 'text' || key === 'title' || key === 'description') {
            const newPath = path ? `${path}.${key}` : key;
            traverse(obj[key], newPath);
          } else if (typeof obj[key] === 'object') {
            traverse(obj[key], path);
          }
        });
      }
    };

    traverse(content.data);
    return fields;
  };

  const fields = extractTranslatableFields(sampleBuilderContent);
  console.log(`✅ Extracted ${fields.length} translatable fields:`);
  fields.forEach((field, index) => {
    console.log(`   ${index + 1}. ${field.path}: "${field.value}"`);
  });

  // Generate Lokalise keys
  const keys = fields.map((field, index) => ({
    key_name: `${sampleBuilderContent.id}.${field.path}`,
    description: `${sampleBuilderContent.modelName} - ${field.path}`,
    platforms: ['web']
  }));

  console.log(`\n📤 Generated ${keys.length} Lokalise keys:`);
  keys.forEach((key, index) => {
    console.log(`   ${index + 1}. ${key.key_name}`);
  });

  return { fields, keys };
}

// Run tests
console.log('🚀 Starting Lokalise integration tests...\n');

if (!API_TOKEN || API_TOKEN === 'YOUR_LOKALISE_API_TOKEN') {
  console.log('⚠️  Please set your API_TOKEN in the script before running tests.');
  console.log('   Get your token from: https://app.lokalise.com/profile#apitokens');
} else {
  testLokaliseAPI();
}

testContentExtraction();