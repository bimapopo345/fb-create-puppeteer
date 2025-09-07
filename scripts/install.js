/**
 * Installation script untuk setup project
 */

const fs = require('fs').promises;
const path = require('path');
const { execSync } = require('child_process');

async function install() {
  console.log('🚀 Installing Facebook Mobile Bot...\n');
  
  try {
    // 1. Create required directories
    await createDirectories();
    
    // 2. Install dependencies
    await installDependencies();
    
    // 3. Setup environment
    await setupEnvironment();
    
    // 4. Run initial test
    await runInitialTest();
    
    console.log('\n✅ Installation completed successfully!');
    console.log('\n📖 Quick Start:');
    console.log('  npm start                    # Run with default settings');
    console.log('  npm run dev                  # Run in visible mode');
    console.log('  npm test                     # Run tests');
    console.log('  node src/index.js --help     # See all options');
    
  } catch (error) {
    console.error('\n❌ Installation failed:', error.message);
    process.exit(1);
  }
}

async function createDirectories() {
  console.log('📁 Creating directories...');
  
  const directories = [
    'logs',
    'screenshots', 
    'user-data',
    'examples',
    'test',
    'scripts'
  ];
  
  for (const dir of directories) {
    try {
      await fs.access(dir);
      console.log(`  ✓ ${dir}/ already exists`);
    } catch {
      await fs.mkdir(dir, { recursive: true });
      console.log(`  ✓ Created ${dir}/`);
    }
  }
}

async function installDependencies() {
  console.log('\n📦 Installing dependencies...');
  
  try {
    // Check if package.json exists
    await fs.access('package.json');
    
    // Install dependencies
    console.log('  Running npm install...');
    execSync('npm install', { stdio: 'inherit' });
    
    console.log('  ✓ Dependencies installed');
    
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('  ⚠️ package.json not found, skipping npm install');
    } else {
      throw error;
    }
  }
}

async function setupEnvironment() {
  console.log('\n⚙️ Setting up environment...');
  
  // Create .env.example file
  const envExample = `# Facebook Mobile Bot Environment Variables
# Copy this file to .env and fill in your values

# Facebook Credentials (optional)
FB_EMAIL=your@email.com
FB_PASSWORD=yourpassword

# Bot Configuration
LOG_LEVEL=info
DEFAULT_DEVICE=iPhone12
DEFAULT_HEADLESS=true
DEFAULT_TIMEOUT=30000

# Paths
USER_DATA_DIR=./user-data
SCREENSHOTS_DIR=./screenshots
LOGS_DIR=./logs
`;

  try {
    await fs.writeFile('.env.example', envExample);
    console.log('  ✓ Created .env.example');
  } catch (error) {
    console.log('  ⚠️ Could not create .env.example:', error.message);
  }
  
  // Create basic config file
  const config = {
    version: '1.0.0',
    defaultDevice: 'iPhone12',
    supportedDevices: ['iPhone12', 'iPhone13Pro', 'iPhone14', 'SamsungGalaxyS21', 'PixelXL'],
    defaultSettings: {
      headless: true,
      slowMo: 0,
      timeout: 30000,
      retries: 3
    }
  };
  
  try {
    await fs.writeFile('config.json', JSON.stringify(config, null, 2));
    console.log('  ✓ Created config.json');
  } catch (error) {
    console.log('  ⚠️ Could not create config.json:', error.message);
  }
}

async function runInitialTest() {
  console.log('\n🧪 Running initial test...');
  
  try {
    // Simple test to verify installation
    const { FacebookBot } = require('../src/index');
    
    const bot = new FacebookBot({
      device: 'iPhone12',
      headless: true,
      timeout: 10000
    });
    
    console.log('  ✓ Bot class loaded successfully');
    
    // Test device configuration
    const devices = require('../src/config/devices');
    const deviceCount = Object.keys(devices).length;
    console.log(`  ✓ ${deviceCount} devices configured`);
    
    console.log('  ✓ Initial test passed');
    
  } catch (error) {
    console.log('  ⚠️ Initial test failed:', error.message);
    console.log('  This might be normal if dependencies are not fully installed yet.');
  }
}

// Run installation
if (require.main === module) {
  install();
}

module.exports = { install };