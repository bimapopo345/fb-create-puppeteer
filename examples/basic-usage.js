/**
 * Contoh penggunaan dasar Facebook Mobile Bot
 */

const { FacebookBot, logger } = require('../src/index');

async function basicExample() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: false, // Set true untuk production
    slowMo: 100,     // Delay untuk debugging
    retries: 3,
    baseUrl: 'https://mbasic.facebook.com'
  });

  try {
    logger.info('🚀 Starting basic Facebook bot example...');
    
    // Initialize bot dengan emulasi mobile
    await bot.initialize();
    
    // Ambil informasi halaman
    const pageInfo = await bot.getPageInfo();
    logger.info('📱 Device info:', {
      device: pageInfo.userAgent.includes('iPhone') ? 'iPhone' : 'Android',
      viewport: pageInfo.viewport,
      dpr: pageInfo.devicePixelRatio
    });
    
    // Navigate ke halaman utama
    await bot.navigateToPage('/');
    
    // Tunggu halaman load
    await bot.getPage().waitForTimeout(3000);
    
    // Ambil screenshot
    const screenshotPath = await bot.takeScreenshot('basic-example-home.png');
    logger.info(`📸 Screenshot saved: ${screenshotPath}`);
    
    // Check apakah ada form login
    const hasLoginForm = await bot.waitForElement('input[name="email"]', 5000);
    
    if (hasLoginForm) {
      logger.info('📋 Login form detected');
      
      // Contoh interaksi dengan form (tanpa login sebenarnya)
      await bot.getPage().evaluate(() => {
        const emailInput = document.querySelector('input[name="email"]');
        if (emailInput) {
          emailInput.focus();
          emailInput.style.border = '2px solid red';
        }
      });
      
      await bot.takeScreenshot('basic-example-login-form.png');
    }
    
    // Navigate ke halaman search
    await bot.navigateToPage('/search/');
    await bot.getPage().waitForTimeout(2000);
    await bot.takeScreenshot('basic-example-search.png');
    
    logger.info('✅ Basic example completed successfully!');
    
  } catch (error) {
    logger.error('❌ Basic example failed:', error);
  } finally {
    // Cleanup
    await bot.close();
  }
}

// Jalankan example
if (require.main === module) {
  basicExample();
}

module.exports = basicExample;