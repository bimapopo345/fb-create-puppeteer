/**
 * Test runner script dengan berbagai opsi testing
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs').promises;

async function runTests() {
  console.log('🧪 Facebook Mobile Bot Test Suite\n');
  
  const args = process.argv.slice(2);
  const options = parseArgs(args);
  
  try {
    // Setup test environment
    await setupTestEnvironment();
    
    if (options.unit) {
      await runUnitTests();
    }
    
    if (options.integration) {
      await runIntegrationTests();
    }
    
    if (options.performance) {
      await runPerformanceTests();
    }
    
    if (options.all || (!options.unit && !options.integration && !options.performance)) {
      await runAllTests();
    }
    
    console.log('\n✅ Test suite completed!');
    
  } catch (error) {
    console.error('\n❌ Test suite failed:', error.message);
    process.exit(1);
  }
}

function parseArgs(args) {
  const options = {
    unit: false,
    integration: false,
    performance: false,
    all: false,
    verbose: false,
    headless: true
  };
  
  args.forEach(arg => {
    switch (arg) {
      case '--unit':
        options.unit = true;
        break;
      case '--integration':
        options.integration = true;
        break;
      case '--performance':
        options.performance = true;
        break;
      case '--all':
        options.all = true;
        break;
      case '--verbose':
        options.verbose = true;
        break;
      case '--visible':
        options.headless = false;
        break;
    }
  });
  
  return options;
}

async function setupTestEnvironment() {
  console.log('⚙️ Setting up test environment...');
  
  // Create test directories
  const testDirs = ['test-screenshots', 'test-logs', 'test-user-data'];
  
  for (const dir of testDirs) {
    try {
      await fs.access(dir);
    } catch {
      await fs.mkdir(dir, { recursive: true });
    }
  }
  
  console.log('  ✓ Test directories ready');
}

async function runUnitTests() {
  console.log('\n🔧 Running Unit Tests...');
  console.log('========================');
  
  // Test device configurations
  console.log('📱 Testing device configurations...');
  const devices = require('../src/config/devices');
  
  Object.entries(devices).forEach(([name, config]) => {
    try {
      validateDeviceConfig(name, config);
      console.log(`  ✓ ${name}: Valid configuration`);
    } catch (error) {
      console.log(`  ❌ ${name}: ${error.message}`);
    }
  });
  
  // Test logger
  console.log('\n📝 Testing logger...');
  try {
    const logger = require('../src/utils/logger');
    logger.info('Test log message');
    console.log('  ✓ Logger working');
  } catch (error) {
    console.log(`  ❌ Logger failed: ${error.message}`);
  }
}

async function runIntegrationTests() {
  console.log('\n🔗 Running Integration Tests...');
  console.log('===============================');
  
  try {
    // Run the main test file
    const testPath = path.join(__dirname, '../test/test-bot.js');
    execSync(`node ${testPath}`, { stdio: 'inherit' });
    
  } catch (error) {
    console.log('Integration tests failed');
    throw error;
  }
}

async function runPerformanceTests() {
  console.log('\n⚡ Running Performance Tests...');
  console.log('===============================');
  
  const { FacebookBot } = require('../src/index');
  
  // Test initialization time
  console.log('🚀 Testing initialization performance...');
  const initStart = Date.now();
  
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: true,
    timeout: 15000
  });
  
  try {
    await bot.initialize();
    const initTime = Date.now() - initStart;
    console.log(`  ✓ Initialization: ${initTime}ms`);
    
    // Test navigation performance
    console.log('🧭 Testing navigation performance...');
    const navStart = Date.now();
    await bot.navigateToPage('https://mbasic.facebook.com');
    const navTime = Date.now() - navStart;
    console.log(`  ✓ Navigation: ${navTime}ms`);
    
    // Test screenshot performance
    console.log('📸 Testing screenshot performance...');
    const screenshotStart = Date.now();
    await bot.takeScreenshot('performance-test.png');
    const screenshotTime = Date.now() - screenshotStart;
    console.log(`  ✓ Screenshot: ${screenshotTime}ms`);
    
    // Performance summary
    const totalTime = initTime + navTime + screenshotTime;
    console.log(`\n📊 Performance Summary:`);
    console.log(`  Total time: ${totalTime}ms`);
    console.log(`  Average operation: ${Math.round(totalTime / 3)}ms`);
    
  } finally {
    await bot.close();
  }
}

async function runAllTests() {
  console.log('\n🎯 Running All Tests...');
  console.log('======================');
  
  await runUnitTests();
  await runIntegrationTests();
  await runPerformanceTests();
}

function validateDeviceConfig(name, config) {
  const required = ['name', 'userAgent', 'viewport'];
  const viewportRequired = ['width', 'height', 'deviceScaleFactor', 'isMobile', 'hasTouch'];
  
  for (const field of required) {
    if (!config[field]) {
      throw new Error(`Missing required field: ${field}`);
    }
  }
  
  for (const field of viewportRequired) {
    if (config.viewport[field] === undefined) {
      throw new Error(`Missing viewport field: ${field}`);
    }
  }
  
  if (config.viewport.width < 300 || config.viewport.height < 500) {
    throw new Error('Viewport too small for mobile device');
  }
  
  if (!config.userAgent.includes('Mobile') && !config.userAgent.includes('Android')) {
    throw new Error('User agent does not appear to be mobile');
  }
}

// Show help
function showHelp() {
  console.log(`
Facebook Mobile Bot Test Runner

Usage: node scripts/run-tests.js [options]

Options:
  --unit          Run unit tests only
  --integration   Run integration tests only  
  --performance   Run performance tests only
  --all           Run all tests (default)
  --verbose       Enable verbose output
  --visible       Run tests in visible browser mode
  --help          Show this help

Examples:
  node scripts/run-tests.js                    # Run all tests
  node scripts/run-tests.js --unit             # Unit tests only
  node scripts/run-tests.js --integration      # Integration tests only
  node scripts/run-tests.js --visible          # Run with visible browser
`);
}

// Handle command line
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--help')) {
    showHelp();
  } else {
    runTests();
  }
}

module.exports = { runTests };