/**
 * Test script untuk Facebook Mobile Bot
 */

const { FacebookBot, devices, logger } = require('../src/index');

async function runTests() {
  logger.info('🧪 Starting Facebook Bot Tests...');
  
  const testResults = {
    passed: 0,
    failed: 0,
    tests: []
  };

  // Test 1: Device Configuration
  await testDeviceConfiguration(testResults);
  
  // Test 2: Browser Initialization
  await testBrowserInitialization(testResults);
  
  // Test 3: Mobile Emulation
  await testMobileEmulation(testResults);
  
  // Test 4: Navigation
  await testNavigation(testResults);
  
  // Test 5: Screenshot Functionality
  await testScreenshot(testResults);
  
  // Print results
  printTestResults(testResults);
}

async function testDeviceConfiguration(results) {
  const testName = 'Device Configuration';
  logger.info(`🔧 Testing: ${testName}`);
  
  try {
    // Test semua device configurations
    const deviceNames = Object.keys(devices);
    
    for (const deviceName of deviceNames) {
      const device = devices[deviceName];
      
      // Validate required properties
      if (!device.name || !device.userAgent || !device.viewport) {
        throw new Error(`Device ${deviceName} missing required properties`);
      }
      
      // Validate viewport properties
      const viewport = device.viewport;
      if (!viewport.width || !viewport.height || !viewport.deviceScaleFactor) {
        throw new Error(`Device ${deviceName} has invalid viewport configuration`);
      }
    }
    
    addTestResult(results, testName, true, `All ${deviceNames.length} devices configured correctly`);
    
  } catch (error) {
    addTestResult(results, testName, false, error.message);
  }
}

async function testBrowserInitialization(results) {
  const testName = 'Browser Initialization';
  logger.info(`🌐 Testing: ${testName}`);
  
  let bot = null;
  
  try {
    bot = new FacebookBot({
      device: 'iPhone12',
      headless: true,
      timeout: 15000
    });
    
    await bot.initialize();
    
    const page = bot.getPage();
    if (!page) {
      throw new Error('Page not initialized');
    }
    
    const browser = bot.getBrowser();
    if (!browser) {
      throw new Error('Browser not initialized');
    }
    
    addTestResult(results, testName, true, 'Browser initialized successfully');
    
  } catch (error) {
    addTestResult(results, testName, false, error.message);
  } finally {
    if (bot) {
      await bot.close();
    }
  }
}

async function testMobileEmulation(results) {
  const testName = 'Mobile Emulation';
  logger.info(`📱 Testing: ${testName}`);
  
  let bot = null;
  
  try {
    bot = new FacebookBot({
      device: 'iPhone12',
      headless: true,
      timeout: 15000
    });
    
    await bot.initialize();
    
    // Navigate to a test page
    await bot.navigateToPage('https://mbasic.facebook.com');
    
    const page = bot.getPage();
    
    // Test mobile detection
    const mobileInfo = await page.evaluate(() => {
      return {
        isMobile: /Mobi|Android/i.test(navigator.userAgent),
        hasTouch: 'ontouchstart' in window,
        maxTouchPoints: navigator.maxTouchPoints,
        userAgent: navigator.userAgent,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight
        },
        devicePixelRatio: window.devicePixelRatio
      };
    });
    
    // Validate mobile emulation
    if (!mobileInfo.isMobile) {
      throw new Error('Mobile user agent not detected');
    }
    
    if (!mobileInfo.hasTouch) {
      throw new Error('Touch support not detected');
    }
    
    if (mobileInfo.maxTouchPoints < 1) {
      throw new Error('Touch points not configured');
    }
    
    addTestResult(results, testName, true, `Mobile emulation working: ${mobileInfo.viewport.width}x${mobileInfo.viewport.height}, DPR: ${mobileInfo.devicePixelRatio}`);
    
  } catch (error) {
    addTestResult(results, testName, false, error.message);
  } finally {
    if (bot) {
      await bot.close();
    }
  }
}

async function testNavigation(results) {
  const testName = 'Navigation';
  logger.info(`🧭 Testing: ${testName}`);
  
  let bot = null;
  
  try {
    bot = new FacebookBot({
      device: 'iPhone12',
      headless: true,
      timeout: 20000,
      retries: 2
    });
    
    await bot.initialize();
    
    // Test navigation to Facebook mobile
    const startTime = Date.now();
    const response = await bot.navigateToPage('https://mbasic.facebook.com');
    const navigationTime = Date.now() - startTime;
    
    if (!response || !response.ok()) {
      throw new Error(`Navigation failed with status: ${response?.status()}`);
    }
    
    // Test page content
    const page = bot.getPage();
    const title = await page.title();
    
    if (!title) {
      throw new Error('Page title not found');
    }
    
    addTestResult(results, testName, true, `Navigation successful in ${navigationTime}ms, title: "${title}"`);
    
  } catch (error) {
    addTestResult(results, testName, false, error.message);
  } finally {
    if (bot) {
      await bot.close();
    }
  }
}

async function testScreenshot(results) {
  const testName = 'Screenshot Functionality';
  logger.info(`📸 Testing: ${testName}`);
  
  let bot = null;
  
  try {
    bot = new FacebookBot({
      device: 'iPhone12',
      headless: true,
      timeout: 15000
    });
    
    await bot.initialize();
    await bot.navigateToPage('https://mbasic.facebook.com');
    
    const screenshotPath = await bot.takeScreenshot('test-screenshot.png');
    
    if (!screenshotPath) {
      throw new Error('Screenshot path not returned');
    }
    
    // Verify screenshot file exists
    const fs = require('fs').promises;
    try {
      await fs.access(screenshotPath);
    } catch {
      throw new Error('Screenshot file not created');
    }
    
    addTestResult(results, testName, true, `Screenshot saved: ${screenshotPath}`);
    
  } catch (error) {
    addTestResult(results, testName, false, error.message);
  } finally {
    if (bot) {
      await bot.close();
    }
  }
}

function addTestResult(results, testName, passed, message) {
  results.tests.push({
    name: testName,
    passed,
    message
  });
  
  if (passed) {
    results.passed++;
    logger.info(`✅ ${testName}: ${message}`);
  } else {
    results.failed++;
    logger.error(`❌ ${testName}: ${message}`);
  }
}

function printTestResults(results) {
  const total = results.passed + results.failed;
  
  logger.info('\n📊 Test Results Summary:');
  logger.info('========================');
  logger.info(`Total Tests: ${total}`);
  logger.info(`Passed: ${results.passed}`);
  logger.info(`Failed: ${results.failed}`);
  logger.info(`Success Rate: ${((results.passed / total) * 100).toFixed(1)}%`);
  
  if (results.failed > 0) {
    logger.info('\n❌ Failed Tests:');
    results.tests
      .filter(test => !test.passed)
      .forEach(test => {
        logger.error(`  - ${test.name}: ${test.message}`);
      });
  }
  
  logger.info('\n' + (results.failed === 0 ? '🎉 All tests passed!' : '⚠️ Some tests failed'));
}

// Run tests
if (require.main === module) {
  runTests().catch(error => {
    logger.error('Test runner failed:', error);
    process.exit(1);
  });
}

module.exports = { runTests };