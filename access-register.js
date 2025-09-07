/**
 * Script untuk mengakses halaman register Facebook yang sebenarnya
 */

const { FacebookBot, logger } = require('./src/index');

async function accessRegisterPage() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: false, // Visible untuk melihat hasil
    slowMo: 500,
    retries: 2,
    timeout: 30000
  });

  try {
    logger.info('🎯 Accessing Facebook Register Page...');
    
    await bot.initialize();
    const page = bot.getPage();
    
    // Test URL register yang ditemukan
    const registerURLs = [
      'https://mbasic.facebook.com/create/',
      'https://mbasic.facebook.com/join/',
      'https://mbasic.facebook.com/r.php'
    ];

    for (const url of registerURLs) {
      try {
        logger.info(`🔍 Testing register URL: ${url}`);
        
        await bot.navigateToPage(url);
        await page.waitForTimeout(3000);
        
        const currentURL = page.url();
        const title = await page.title();
        
        logger.info(`📄 Result: ${currentURL}`);
        logger.info(`📝 Title: ${title}`);
        
        // Analyze page content
        const pageAnalysis = await page.evaluate(() => {
          const text = document.body.innerText.toLowerCase();
          
          return {
            hasFirstName: text.includes('first name') || text.includes('nama depan'),
            hasLastName: text.includes('last name') || text.includes('nama belakang'),
            hasEmail: text.includes('email') || text.includes('mobile'),
            hasPassword: text.includes('password') || text.includes('kata sandi'),
            hasBirthday: text.includes('birthday') || text.includes('tanggal lahir'),
            hasGender: text.includes('gender') || text.includes('jenis kelamin'),
            hasSignUp: text.includes('sign up') || text.includes('daftar'),
            hasCreateAccount: text.includes('create account') || text.includes('buat akun'),
            
            // Form analysis
            forms: Array.from(document.querySelectorAll('form')).map(form => ({
              action: form.action,
              method: form.method,
              inputs: Array.from(form.querySelectorAll('input')).map(input => ({
                name: input.name,
                type: input.type,
                placeholder: input.placeholder,
                required: input.required
              }))
            })),
            
            // Links analysis
            registerLinks: Array.from(document.querySelectorAll('a')).filter(link => {
              const href = link.href;
              const text = link.textContent.toLowerCase();
              return href && (
                href.includes('register') ||
                href.includes('signup') ||
                href.includes('create') ||
                text.includes('daftar') ||
                text.includes('sign up') ||
                text.includes('create account')
              );
            }).map(link => ({
              href: link.href,
              text: link.textContent.trim()
            }))
          };
        });
        
        logger.info('📊 Page Analysis:');
        logger.info(`  Has First Name field: ${pageAnalysis.hasFirstName}`);
        logger.info(`  Has Last Name field: ${pageAnalysis.hasLastName}`);
        logger.info(`  Has Email field: ${pageAnalysis.hasEmail}`);
        logger.info(`  Has Password field: ${pageAnalysis.hasPassword}`);
        logger.info(`  Has Birthday field: ${pageAnalysis.hasBirthday}`);
        logger.info(`  Has Gender field: ${pageAnalysis.hasGender}`);
        logger.info(`  Has Sign Up text: ${pageAnalysis.hasSignUp}`);
        logger.info(`  Has Create Account text: ${pageAnalysis.hasCreateAccount}`);
        logger.info(`  Forms found: ${pageAnalysis.forms.length}`);
        logger.info(`  Register links: ${pageAnalysis.registerLinks.length}`);
        
        if (pageAnalysis.forms.length > 0) {
          logger.info('📝 Forms Details:');
          pageAnalysis.forms.forEach((form, index) => {
            logger.info(`  Form ${index + 1}:`);
            logger.info(`    Action: ${form.action}`);
            logger.info(`    Method: ${form.method}`);
            logger.info(`    Inputs: ${form.inputs.length}`);
            form.inputs.forEach(input => {
              logger.info(`      - ${input.name} (${input.type}) ${input.required ? '[REQUIRED]' : ''}`);
            });
          });
        }
        
        if (pageAnalysis.registerLinks.length > 0) {
          logger.info('🔗 Register Links:');
          pageAnalysis.registerLinks.forEach(link => {
            logger.info(`  "${link.text}" -> ${link.href}`);
          });
        }
        
        // Take screenshot
        const screenshotName = `register-${url.split('/').pop() || 'page'}-${Date.now()}.png`;
        await bot.takeScreenshot(screenshotName);
        logger.info(`📸 Screenshot saved: ${screenshotName}`);
        
        // Check if this looks like actual register page
        const isRegisterPage = pageAnalysis.hasFirstName && pageAnalysis.hasLastName && 
                              pageAnalysis.hasEmail && pageAnalysis.hasPassword;
        
        if (isRegisterPage) {
          logger.info('🎯 THIS LOOKS LIKE A REAL REGISTER PAGE!');
        } else {
          logger.info('⚠️ This appears to be a redirect/login page');
        }
        
        console.log('\n' + '='.repeat(60) + '\n');
        
      } catch (error) {
        logger.error(`❌ Failed to access ${url}:`, error.message);
      }
    }
    
    // Keep browser open for manual inspection
    logger.info('🔍 Browser kept open for manual inspection...');
    logger.info('Press Ctrl+C to exit when done.');
    
    // Keep alive
    await new Promise(resolve => {
      process.on('SIGINT', () => {
        logger.info('Shutting down...');
        resolve();
      });
    });

  } catch (error) {
    logger.error('❌ Access failed:', error);
  } finally {
    await bot.close();
  }
}

// Run access
accessRegisterPage();