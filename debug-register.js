/**
 * Debug script untuk mencari URL register Facebook
 */

const { FacebookBot, logger } = require('./src/index');

async function debugRegisterURL() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: false, // Visible untuk debugging
    slowMo: 500,
    retries: 3,
    timeout: 45000
  });

  try {
    logger.info('🔍 Starting Facebook register URL debugging...');
    
    await bot.initialize();
    const page = bot.getPage();
    
    // Collect all network requests
    const requests = [];
    const responses = [];
    
    page.on('request', request => {
      requests.push({
        url: request.url(),
        method: request.method(),
        headers: request.headers(),
        postData: request.postData(),
        resourceType: request.resourceType()
      });
      
      if (request.url().includes('register') || 
          request.url().includes('signup') || 
          request.url().includes('create') ||
          request.url().includes('reg')) {
        logger.info(`🎯 POTENTIAL REGISTER URL: ${request.method()} ${request.url()}`);
      }
    });

    page.on('response', response => {
      responses.push({
        url: response.url(),
        status: response.status(),
        headers: response.headers()
      });
    });

    // Navigate to Facebook mobile
    logger.info('📱 Navigating to mbasic.facebook.com...');
    await bot.navigateToPage('/');
    await page.waitForTimeout(3000);

    // Look for register/signup links in page content
    logger.info('🔍 Analyzing page content for register links...');
    
    const registerLinks = await page.evaluate(() => {
      const links = [];
      
      // Find all links containing register/signup keywords
      const allLinks = document.querySelectorAll('a[href*="register"], a[href*="signup"], a[href*="create"], a[href*="reg"]');
      allLinks.forEach(link => {
        links.push({
          href: link.href,
          text: link.textContent.trim(),
          innerHTML: link.innerHTML
        });
      });
      
      // Also check for any text mentioning register
      const allText = document.body.innerText;
      const registerMatches = allText.match(/(register|signup|create account|daftar|buat akun)/gi) || [];
      
      return {
        links,
        textMatches: registerMatches,
        currentURL: window.location.href,
        title: document.title
      };
    });

    logger.info('📋 Register links found:', registerLinks);

    // Look for register button or link
    const registerSelectors = [
      'a[href*="register"]',
      'a[href*="signup"]', 
      'a[href*="create"]',
      'a[href*="reg"]',
      'a:contains("Daftar")',
      'a:contains("Create")',
      'a:contains("Sign Up")',
      'a:contains("Register")',
      '[data-testid*="register"]',
      '[data-testid*="signup"]'
    ];

    let registerURL = null;
    
    for (const selector of registerSelectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          const href = await page.evaluate(el => el.href, element);
          const text = await page.evaluate(el => el.textContent, element);
          logger.info(`✅ Found register element: "${text}" -> ${href}`);
          
          if (!registerURL) {
            registerURL = href;
          }
        }
      } catch (e) {
        // Continue to next selector
      }
    }

    // Try to find register link by looking at all links
    const allLinks = await page.evaluate(() => {
      const links = [];
      document.querySelectorAll('a').forEach(link => {
        if (link.href && (
          link.href.includes('register') ||
          link.href.includes('signup') ||
          link.href.includes('create') ||
          link.textContent.toLowerCase().includes('daftar') ||
          link.textContent.toLowerCase().includes('create') ||
          link.textContent.toLowerCase().includes('sign up')
        )) {
          links.push({
            href: link.href,
            text: link.textContent.trim(),
            id: link.id,
            className: link.className
          });
        }
      });
      return links;
    });

    logger.info('🔗 All potential register links:', allLinks);

    // Check form actions
    const forms = await page.evaluate(() => {
      const formData = [];
      document.querySelectorAll('form').forEach(form => {
        formData.push({
          action: form.action,
          method: form.method,
          inputs: Array.from(form.querySelectorAll('input')).map(input => ({
            name: input.name,
            type: input.type,
            value: input.value
          }))
        });
      });
      return formData;
    });

    logger.info('📝 Forms found:', forms);

    // Try different approaches to find register
    const searchApproaches = [
      '/',
      '/r.php',
      '/reg/',
      '/register/',
      '/signup/',
      '/create/',
      '/mobile/register/',
      '/m/register/'
    ];

    for (const path of searchApproaches) {
      try {
        logger.info(`🔍 Trying path: ${path}`);
        await bot.navigateToPage(path);
        await page.waitForTimeout(2000);
        
        const currentURL = page.url();
        const title = await page.title();
        
        logger.info(`📄 ${path} -> ${currentURL} (${title})`);
        
        // Check if this looks like a register page
        const pageContent = await page.evaluate(() => {
          const text = document.body.innerText.toLowerCase();
          return {
            hasRegister: text.includes('register') || text.includes('daftar') || text.includes('create account'),
            hasSignUp: text.includes('sign up') || text.includes('signup'),
            hasFirstName: text.includes('first name') || text.includes('nama depan'),
            hasLastName: text.includes('last name') || text.includes('nama belakang'),
            hasEmail: text.includes('email') || text.includes('mobile number'),
            hasPassword: text.includes('password') || text.includes('kata sandi'),
            title: document.title,
            url: window.location.href
          };
        });
        
        if (pageContent.hasRegister || pageContent.hasSignUp) {
          logger.info(`🎯 POTENTIAL REGISTER PAGE FOUND: ${currentURL}`);
          logger.info('📋 Page analysis:', pageContent);
          
          // Take screenshot
          await bot.takeScreenshot(`register-page-${Date.now()}.png`);
        }
        
      } catch (error) {
        logger.warn(`❌ Failed to access ${path}:`, error.message);
      }
    }

    // Analyze all collected requests for register patterns
    logger.info('🔍 Analyzing collected network requests...');
    
    const registerRequests = requests.filter(req => 
      req.url.includes('register') ||
      req.url.includes('signup') ||
      req.url.includes('create') ||
      req.url.includes('reg') ||
      req.url.includes('daftar')
    );

    if (registerRequests.length > 0) {
      logger.info('🎯 REGISTER-RELATED REQUESTS FOUND:');
      registerRequests.forEach(req => {
        logger.info(`  ${req.method} ${req.url}`);
        if (req.postData) {
          logger.info(`    POST Data: ${req.postData}`);
        }
      });
    }

    // Final summary
    logger.info('\n📊 DEBUGGING SUMMARY:');
    logger.info('====================');
    logger.info(`Total requests captured: ${requests.length}`);
    logger.info(`Register-related requests: ${registerRequests.length}`);
    logger.info(`Register links found: ${allLinks.length}`);
    
    if (registerURL) {
      logger.info(`🎯 PRIMARY REGISTER URL: ${registerURL}`);
    } else {
      logger.warn('❌ No direct register URL found');
    }

    // Keep browser open for manual inspection
    logger.info('\n🔍 Browser kept open for manual inspection...');
    logger.info('Press Ctrl+C to exit when done.');
    
    // Keep alive
    await new Promise(resolve => {
      process.on('SIGINT', () => {
        logger.info('Shutting down...');
        resolve();
      });
    });

  } catch (error) {
    logger.error('❌ Debug failed:', error);
  } finally {
    await bot.close();
  }
}

// Run debug
debugRegisterURL();