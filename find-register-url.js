/**
 * Script khusus untuk mencari URL register Facebook
 */

const { FacebookBot, logger } = require('./src/index');

async function findRegisterURL() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: true, // Headless untuk speed
    slowMo: 0,
    retries: 2,
    timeout: 30000
  });

  try {
    logger.info('🔍 Searching for Facebook register URL...');
    
    await bot.initialize();
    const page = bot.getPage();
    
    // Collect all requests that might contain register info
    const registerRequests = [];
    
    page.on('request', request => {
      const url = request.url();
      if (url.includes('register') || 
          url.includes('signup') || 
          url.includes('create') ||
          url.includes('reg') ||
          url.includes('r.php')) {
        registerRequests.push({
          method: request.method(),
          url: url,
          headers: request.headers(),
          postData: request.postData()
        });
        logger.info(`🎯 REGISTER REQUEST: ${request.method()} ${url}`);
      }
    });

    // Navigate to main page
    logger.info('📱 Navigating to Facebook mobile...');
    await bot.navigateToPage('/');
    await page.waitForTimeout(3000);

    // Extract all links and analyze
    const pageAnalysis = await page.evaluate(() => {
      const results = {
        allLinks: [],
        registerLinks: [],
        forms: [],
        pageText: document.body.innerText,
        title: document.title,
        url: window.location.href
      };

      // Get all links
      document.querySelectorAll('a').forEach(link => {
        const href = link.href;
        const text = link.textContent.trim();
        
        results.allLinks.push({ href, text });
        
        // Check for register-related links
        if (href && (
          href.includes('register') ||
          href.includes('signup') ||
          href.includes('create') ||
          href.includes('r.php') ||
          text.toLowerCase().includes('daftar') ||
          text.toLowerCase().includes('create') ||
          text.toLowerCase().includes('sign up') ||
          text.toLowerCase().includes('register')
        )) {
          results.registerLinks.push({ href, text });
        }
      });

      // Get all forms
      document.querySelectorAll('form').forEach(form => {
        results.forms.push({
          action: form.action,
          method: form.method,
          inputs: Array.from(form.querySelectorAll('input')).map(input => ({
            name: input.name,
            type: input.type,
            placeholder: input.placeholder
          }))
        });
      });

      return results;
    });

    logger.info('📊 Page Analysis Results:');
    logger.info(`- Total links: ${pageAnalysis.allLinks.length}`);
    logger.info(`- Register links: ${pageAnalysis.registerLinks.length}`);
    logger.info(`- Forms: ${pageAnalysis.forms.length}`);

    // Log register links found
    if (pageAnalysis.registerLinks.length > 0) {
      logger.info('🎯 REGISTER LINKS FOUND:');
      pageAnalysis.registerLinks.forEach(link => {
        logger.info(`  "${link.text}" -> ${link.href}`);
      });
    }

    // Try common Facebook register paths
    const commonPaths = [
      '/r.php',
      '/reg/',
      '/register/',
      '/signup/',
      '/mobile/register/',
      '/registration/',
      '/create/',
      '/join/'
    ];

    logger.info('🔍 Testing common register paths...');
    
    for (const path of commonPaths) {
      try {
        logger.info(`Testing: ${path}`);
        
        const response = await bot.navigateToPage(path);
        const currentURL = page.url();
        const title = await page.title();
        
        logger.info(`${path} -> ${currentURL} (${response.status()}) "${title}"`);
        
        // Check if this looks like a register page
        const isRegisterPage = await page.evaluate(() => {
          const text = document.body.innerText.toLowerCase();
          const hasRegisterKeywords = 
            text.includes('first name') ||
            text.includes('last name') ||
            text.includes('nama depan') ||
            text.includes('nama belakang') ||
            text.includes('create account') ||
            text.includes('sign up') ||
            text.includes('daftar') ||
            text.includes('buat akun');
          
          const hasPasswordField = document.querySelector('input[type="password"]') !== null;
          const hasEmailField = document.querySelector('input[type="email"]') !== null;
          
          return {
            hasRegisterKeywords,
            hasPasswordField,
            hasEmailField,
            title: document.title,
            url: window.location.href
          };
        });
        
        if (isRegisterPage.hasRegisterKeywords) {
          logger.info(`🎯 POTENTIAL REGISTER PAGE: ${currentURL}`);
          logger.info(`   Keywords: ${isRegisterPage.hasRegisterKeywords}`);
          logger.info(`   Password field: ${isRegisterPage.hasPasswordField}`);
          logger.info(`   Email field: ${isRegisterPage.hasEmailField}`);
          
          // Take screenshot
          await bot.takeScreenshot(`register-found-${Date.now()}.png`);
        }
        
        await page.waitForTimeout(1000);
        
      } catch (error) {
        logger.warn(`❌ Failed to access ${path}: ${error.message}`);
      }
    }

    // Try to find register link by looking at page source
    logger.info('🔍 Analyzing page source for register patterns...');
    
    const pageSource = await page.content();
    const registerPatterns = [
      /href="([^"]*register[^"]*)"/gi,
      /href="([^"]*signup[^"]*)"/gi,
      /href="([^"]*r\.php[^"]*)"/gi,
      /action="([^"]*register[^"]*)"/gi,
      /action="([^"]*signup[^"]*)"/gi
    ];

    const foundPatterns = [];
    registerPatterns.forEach(pattern => {
      let match;
      while ((match = pattern.exec(pageSource)) !== null) {
        foundPatterns.push(match[1]);
      }
    });

    if (foundPatterns.length > 0) {
      logger.info('🎯 REGISTER PATTERNS FOUND IN SOURCE:');
      [...new Set(foundPatterns)].forEach(url => {
        logger.info(`  ${url}`);
      });
    }

    // Final summary
    logger.info('\n📊 FINAL RESULTS:');
    logger.info('==================');
    logger.info(`Network requests captured: ${registerRequests.length}`);
    logger.info(`Register links in page: ${pageAnalysis.registerLinks.length}`);
    logger.info(`Patterns in source: ${foundPatterns.length}`);
    
    if (registerRequests.length > 0) {
      logger.info('\n🌐 NETWORK REQUESTS:');
      registerRequests.forEach(req => {
        logger.info(`  ${req.method} ${req.url}`);
      });
    }

    if (pageAnalysis.registerLinks.length > 0) {
      logger.info('\n🔗 PAGE LINKS:');
      pageAnalysis.registerLinks.forEach(link => {
        logger.info(`  "${link.text}" -> ${link.href}`);
      });
    }

    if (foundPatterns.length > 0) {
      logger.info('\n📝 SOURCE PATTERNS:');
      [...new Set(foundPatterns)].forEach(url => {
        logger.info(`  ${url}`);
      });
    }

  } catch (error) {
    logger.error('❌ Search failed:', error);
  } finally {
    await bot.close();
  }
}

// Run search
findRegisterURL();