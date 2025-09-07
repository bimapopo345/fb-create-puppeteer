/**
 * Analisis sederhana untuk Facebook register form
 */

const { FacebookBot, logger } = require('./src/index');

async function simpleRegisterAnalysis() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: true, // Headless untuk menghindari masalah
    slowMo: 0,
    retries: 1,
    timeout: 20000
  });

  try {
    logger.info('🔍 Simple Facebook Register Analysis...');
    
    await bot.initialize();
    const page = bot.getPage();
    
    // Navigate to register page
    logger.info('📱 Accessing /r.php...');
    await bot.navigateToPage('https://mbasic.facebook.com/r.php');
    await page.waitForTimeout(5000);
    
    const currentURL = page.url();
    const title = await page.title();
    
    logger.info(`📄 URL: ${currentURL}`);
    logger.info(`📝 Title: ${title}`);
    
    // Get page source and save it
    const pageSource = await page.content();
    const fs = require('fs').promises;
    await fs.writeFile('facebook-register-source.html', pageSource);
    logger.info('💾 Page source saved to facebook-register-source.html');
    
    // Quick analysis of page content
    const quickAnalysis = await page.evaluate(() => {
      return {
        title: document.title,
        url: window.location.href,
        bodyText: document.body.innerText,
        hasBloks: document.body.innerHTML.includes('bloks') || document.body.innerHTML.includes('Bloks'),
        hasForms: document.querySelectorAll('form').length,
        hasInputs: document.querySelectorAll('input').length,
        hasButtons: document.querySelectorAll('button').length,
        scripts: document.querySelectorAll('script').length,
        divs: document.querySelectorAll('div').length,
        // Look for specific register-related content
        hasRegisterText: document.body.innerText.toLowerCase().includes('bergabung') ||
                        document.body.innerText.toLowerCase().includes('daftar') ||
                        document.body.innerText.toLowerCase().includes('register'),
        // Check for dynamic loading indicators
        hasLoadingIndicators: document.body.innerHTML.includes('loading') ||
                             document.body.innerHTML.includes('spinner') ||
                             document.body.innerHTML.includes('wait'),
        // Check for JavaScript frameworks
        hasReact: document.body.innerHTML.includes('react') || document.body.innerHTML.includes('React'),
        hasBloksFramework: document.body.innerHTML.includes('StartFBWebBloks') ||
                          document.body.innerHTML.includes('WebBloks'),
        // Get all element IDs that might be relevant
        relevantIds: Array.from(document.querySelectorAll('[id]')).map(el => el.id).filter(id => 
          id.includes('form') || id.includes('input') || id.includes('register') || id.includes('bloks')
        ),
        // Get all classes that might be relevant
        relevantClasses: Array.from(document.querySelectorAll('[class]')).map(el => el.className).filter(cls => 
          cls.includes('form') || cls.includes('input') || cls.includes('register') || cls.includes('bloks')
        ).slice(0, 10) // Limit to first 10
      };
    });
    
    logger.info('\n📊 QUICK ANALYSIS RESULTS:');
    logger.info('==========================');
    logger.info(`Title: ${quickAnalysis.title}`);
    logger.info(`URL: ${quickAnalysis.url}`);
    logger.info(`Has Bloks Framework: ${quickAnalysis.hasBloks}`);
    logger.info(`Has WebBloks: ${quickAnalysis.hasBloksFramework}`);
    logger.info(`Forms: ${quickAnalysis.hasForms}`);
    logger.info(`Inputs: ${quickAnalysis.hasInputs}`);
    logger.info(`Buttons: ${quickAnalysis.hasButtons}`);
    logger.info(`Scripts: ${quickAnalysis.scripts}`);
    logger.info(`Divs: ${quickAnalysis.divs}`);
    logger.info(`Has Register Text: ${quickAnalysis.hasRegisterText}`);
    logger.info(`Has Loading Indicators: ${quickAnalysis.hasLoadingIndicators}`);
    logger.info(`Has React: ${quickAnalysis.hasReact}`);
    
    if (quickAnalysis.relevantIds.length > 0) {
      logger.info(`\n🆔 Relevant IDs found: ${quickAnalysis.relevantIds.slice(0, 5).join(', ')}`);
    }
    
    if (quickAnalysis.relevantClasses.length > 0) {
      logger.info(`\n🎨 Relevant Classes found: ${quickAnalysis.relevantClasses.slice(0, 3).join(', ')}`);
    }
    
    // Extract key information from page text
    const pageText = quickAnalysis.bodyText;
    logger.info(`\n📝 Page Text Preview:`);
    logger.info(`"${pageText.substring(0, 200)}..."`);
    
    // Look for specific patterns in the HTML source
    const htmlPatterns = {
      formActions: pageSource.match(/action="[^"]*"/g) || [],
      inputNames: pageSource.match(/name="[^"]*"/g) || [],
      bloksReferences: pageSource.match(/bloks[^"'\s]*/gi) || [],
      registerReferences: pageSource.match(/register[^"'\s]*/gi) || [],
      apiEndpoints: pageSource.match(/\/api\/[^"'\s]*/g) || []
    };
    
    logger.info('\n🔍 HTML PATTERN ANALYSIS:');
    logger.info('=========================');
    Object.entries(htmlPatterns).forEach(([pattern, matches]) => {
      if (matches.length > 0) {
        logger.info(`${pattern}: ${matches.slice(0, 3).join(', ')}${matches.length > 3 ? '...' : ''}`);
      }
    });
    
    // Try to find any JavaScript that might reveal the form structure
    const jsContent = await page.evaluate(() => {
      const scripts = Array.from(document.querySelectorAll('script'));
      const relevantContent = [];
      
      scripts.forEach(script => {
        const content = script.textContent || script.innerHTML;
        if (content && (
          content.includes('register') ||
          content.includes('signup') ||
          content.includes('form') ||
          content.includes('input') ||
          content.includes('bloks')
        )) {
          relevantContent.push(content.substring(0, 300) + '...');
        }
      });
      
      return relevantContent.slice(0, 3); // Limit to first 3 relevant scripts
    });
    
    if (jsContent.length > 0) {
      logger.info('\n🔍 RELEVANT JAVASCRIPT CONTENT:');
      jsContent.forEach((content, index) => {
        logger.info(`Script ${index + 1}: ${content.substring(0, 150)}...`);
      });
    }
    
    logger.info('\n✅ Analysis completed! Check facebook-register-source.html for full page source.');

  } catch (error) {
    logger.error('❌ Analysis failed:', error);
  } finally {
    await bot.close();
  }
}

// Run analysis
simpleRegisterAnalysis();