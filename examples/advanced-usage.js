/**
 * Contoh penggunaan advanced dengan login dan interaksi
 */

const { FacebookBot, logger } = require('../src/index');

async function advancedExample() {
  const bot = new FacebookBot({
    device: 'iPhone13Pro',
    headless: true,
    slowMo: 200,
    retries: 5,
    timeout: 45000,
    userDataDir: './user-data-advanced'
  });

  try {
    logger.info('🚀 Starting advanced Facebook bot example...');
    
    // Initialize dengan persistent session
    await bot.initialize();
    
    // Demo login (gunakan credentials asli jika diperlukan)
    const demoEmail = process.env.FB_EMAIL || 'demo@example.com';
    const demoPassword = process.env.FB_PASSWORD || 'demopassword';
    
    if (demoEmail !== 'demo@example.com') {
      logger.info('🔐 Attempting login...');
      const loginSuccess = await bot.login(demoEmail, demoPassword);
      
      if (loginSuccess) {
        logger.info('✅ Login successful!');
        
        // Navigate ke profile
        await bot.navigateToPage('/profile.php');
        await bot.takeScreenshot('advanced-profile.png');
        
        // Navigate ke home feed
        await bot.navigateToPage('/home.php');
        await bot.takeScreenshot('advanced-home-feed.png');
        
      } else {
        logger.warn('⚠️ Login failed, continuing with public pages...');
      }
    }
    
    // Advanced page interactions
    await demonstrateAdvancedFeatures(bot);
    
    logger.info('✅ Advanced example completed!');
    
  } catch (error) {
    logger.error('❌ Advanced example failed:', error);
  } finally {
    await bot.close();
  }
}

async function demonstrateAdvancedFeatures(bot) {
  try {
    // 1. Network monitoring demo
    logger.info('📡 Demonstrating network monitoring...');
    
    const page = bot.getPage();
    
    // Monitor specific requests
    const requests = [];
    page.on('request', request => {
      if (request.url().includes('facebook.com')) {
        requests.push({
          url: request.url(),
          method: request.method(),
          resourceType: request.resourceType()
        });
      }
    });
    
    // Navigate dan collect network data
    await bot.navigateToPage('/');
    await page.waitForTimeout(5000);
    
    logger.info(`📊 Captured ${requests.length} Facebook requests`);
    
    // 2. Mobile-specific interactions
    logger.info('📱 Testing mobile-specific features...');
    
    // Simulate touch events
    await page.evaluate(() => {
      // Trigger touch events untuk test mobile detection
      const touchEvent = new TouchEvent('touchstart', {
        bubbles: true,
        cancelable: true,
        touches: [{
          identifier: 0,
          target: document.body,
          clientX: 100,
          clientY: 100
        }]
      });
      document.body.dispatchEvent(touchEvent);
    });
    
    // 3. Performance monitoring
    logger.info('⚡ Measuring page performance...');
    
    const performanceMetrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0];
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstPaint: performance.getEntriesByType('paint').find(entry => entry.name === 'first-paint')?.startTime,
        firstContentfulPaint: performance.getEntriesByType('paint').find(entry => entry.name === 'first-contentful-paint')?.startTime
      };
    });
    
    logger.info('📈 Performance metrics:', performanceMetrics);
    
    // 4. Device detection verification
    logger.info('🔍 Verifying mobile device detection...');
    
    const deviceInfo = await page.evaluate(() => {
      return {
        isMobile: /Mobi|Android/i.test(navigator.userAgent),
        hasTouch: 'ontouchstart' in window,
        maxTouchPoints: navigator.maxTouchPoints,
        platform: navigator.platform,
        screenOrientation: screen.orientation?.type,
        deviceMemory: navigator.deviceMemory,
        hardwareConcurrency: navigator.hardwareConcurrency
      };
    });
    
    logger.info('📱 Device detection results:', deviceInfo);
    
    // 5. Screenshot dengan annotations
    await page.evaluate(() => {
      // Add visual indicators
      const indicator = document.createElement('div');
      indicator.innerHTML = `
        <div style="position: fixed; top: 10px; right: 10px; background: rgba(255,0,0,0.8); 
                    color: white; padding: 10px; border-radius: 5px; z-index: 9999; font-size: 12px;">
          📱 Mobile Bot Active<br>
          Device: ${navigator.platform}<br>
          Touch: ${navigator.maxTouchPoints} points<br>
          Viewport: ${window.innerWidth}x${window.innerHeight}
        </div>
      `;
      document.body.appendChild(indicator);
    });
    
    await bot.takeScreenshot('advanced-annotated.png');
    
  } catch (error) {
    logger.error('Advanced features demo failed:', error);
  }
}

// Environment variables helper
function checkEnvironment() {
  const requiredEnvVars = ['FB_EMAIL', 'FB_PASSWORD'];
  const missing = requiredEnvVars.filter(varName => !process.env[varName]);
  
  if (missing.length > 0) {
    logger.warn(`⚠️ Missing environment variables: ${missing.join(', ')}`);
    logger.info('💡 Set them with: export FB_EMAIL=your@email.com FB_PASSWORD=yourpassword');
    logger.info('🔒 Or create a .env file (not recommended for production)');
  }
}

// Jalankan example
if (require.main === module) {
  checkEnvironment();
  advancedExample();
}

module.exports = advancedExample;