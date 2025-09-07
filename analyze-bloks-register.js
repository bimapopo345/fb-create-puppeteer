/**
 * Analisis khusus untuk Facebook Bloks register form
 */

const { FacebookBot, logger } = require('./src/index');

async function analyzeBloksRegister() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: false, // Visible untuk debugging
    slowMo: 500,
    retries: 2,
    timeout: 45000
  });

  try {
    logger.info('🔍 Analyzing Facebook Bloks Register Form...');
    
    await bot.initialize();
    const page = bot.getPage();
    
    // Navigate to register page
    logger.info('📱 Navigating to /r.php...');
    await bot.navigateToPage('https://mbasic.facebook.com/r.php');
    
    // Wait longer for Bloks to load
    logger.info('⏳ Waiting for Bloks framework to load...');
    await page.waitForTimeout(10000);
    
    // Take initial screenshot
    await bot.takeScreenshot('bloks-register-initial.png');
    
    // Monitor for dynamic content loading
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      attempts++;
      logger.info(`🔄 Attempt ${attempts}/${maxAttempts} - Checking for dynamic content...`);
      
      // Check for any new forms or inputs that might have loaded
      const dynamicAnalysis = await page.evaluate(() => {
        const analysis = {
          timestamp: new Date().toISOString(),
          forms: [],
          inputs: [],
          buttons: [],
          textareas: [],
          selects: [],
          divs: [],
          bloksElements: [],
          pageText: document.body.innerText,
          hasRegisterKeywords: false
        };
        
        // Check for register keywords in current page text
        const text = document.body.innerText.toLowerCase();
        analysis.hasRegisterKeywords = 
          text.includes('first name') ||
          text.includes('last name') ||
          text.includes('nama depan') ||
          text.includes('nama belakang') ||
          text.includes('email') ||
          text.includes('password') ||
          text.includes('birthday') ||
          text.includes('tanggal lahir') ||
          text.includes('gender') ||
          text.includes('jenis kelamin') ||
          text.includes('create account') ||
          text.includes('sign up') ||
          text.includes('daftar') ||
          text.includes('bergabung');
        
        // Analyze all forms (including dynamically created ones)
        document.querySelectorAll('form').forEach((form, index) => {
          const formData = {
            index: index,
            action: form.action,
            method: form.method,
            id: form.id,
            className: form.className,
            innerHTML: form.innerHTML.substring(0, 500) + '...',
            inputs: [],
            buttons: []
          };
          
          // Get all inputs in this form
          form.querySelectorAll('input').forEach(input => {
            formData.inputs.push({
              name: input.name,
              type: input.type,
              id: input.id,
              className: input.className,
              placeholder: input.placeholder,
              value: input.value,
              required: input.required
            });
          });
          
          // Get all buttons in this form
          form.querySelectorAll('button, input[type="submit"]').forEach(button => {
            formData.buttons.push({
              type: button.type,
              text: button.textContent || button.value,
              className: button.className,
              id: button.id
            });
          });
          
          analysis.forms.push(formData);
        });
        
        // Look for any input fields (even outside forms)
        document.querySelectorAll('input').forEach((input, index) => {
          analysis.inputs.push({
            index: index,
            name: input.name,
            type: input.type,
            id: input.id,
            className: input.className,
            placeholder: input.placeholder,
            value: input.value,
            required: input.required,
            parentTag: input.parentElement?.tagName,
            parentClass: input.parentElement?.className
          });
        });
        
        // Look for buttons
        document.querySelectorAll('button').forEach((button, index) => {
          analysis.buttons.push({
            index: index,
            text: button.textContent,
            className: button.className,
            id: button.id,
            type: button.type,
            onclick: button.onclick ? 'has onclick' : null
          });
        });
        
        // Look for textareas
        document.querySelectorAll('textarea').forEach((textarea, index) => {
          analysis.textareas.push({
            index: index,
            name: textarea.name,
            id: textarea.id,
            placeholder: textarea.placeholder,
            className: textarea.className
          });
        });
        
        // Look for select elements
        document.querySelectorAll('select').forEach((select, index) => {
          analysis.selects.push({
            index: index,
            name: select.name,
            id: select.id,
            className: select.className,
            options: Array.from(select.options).map(opt => ({
              value: opt.value,
              text: opt.text
            }))
          });
        });
        
        // Look for Bloks-specific elements
        document.querySelectorAll('[data-bloks], [class*="bloks"], [id*="bloks"]').forEach((element, index) => {
          analysis.bloksElements.push({
            index: index,
            tagName: element.tagName,
            id: element.id,
            className: element.className,
            dataset: element.dataset ? Object.keys(element.dataset) : [],
            textContent: element.textContent ? element.textContent.substring(0, 100) + '...' : ''
          });
        });
        
        // Look for divs that might contain form elements
        document.querySelectorAll('div').forEach((div, index) => {
          if (div.children.length > 0 && (
            div.textContent.toLowerCase().includes('name') ||
            div.textContent.toLowerCase().includes('email') ||
            div.textContent.toLowerCase().includes('password') ||
            div.textContent.toLowerCase().includes('birthday')
          )) {
            analysis.divs.push({
              index: index,
              id: div.id,
              className: div.className,
              textContent: div.textContent.substring(0, 200) + '...',
              childrenCount: div.children.length,
              hasInputs: div.querySelectorAll('input').length > 0
            });
          }
        });
        
        return analysis;
      });
      
      logger.info(`📊 Dynamic Analysis Results (Attempt ${attempts}):`);
      logger.info(`  Forms: ${dynamicAnalysis.forms.length}`);
      logger.info(`  Inputs: ${dynamicAnalysis.inputs.length}`);
      logger.info(`  Buttons: ${dynamicAnalysis.buttons.length}`);
      logger.info(`  Textareas: ${dynamicAnalysis.textareas.length}`);
      logger.info(`  Selects: ${dynamicAnalysis.selects.length}`);
      logger.info(`  Bloks Elements: ${dynamicAnalysis.bloksElements.length}`);
      logger.info(`  Relevant Divs: ${dynamicAnalysis.divs.length}`);
      logger.info(`  Has Register Keywords: ${dynamicAnalysis.hasRegisterKeywords}`);
      
      // If we found forms or inputs, analyze them
      if (dynamicAnalysis.forms.length > 0 || dynamicAnalysis.inputs.length > 0) {
        logger.info('\n🎯 FOUND DYNAMIC CONTENT!');
        
        if (dynamicAnalysis.forms.length > 0) {
          logger.info('\n📋 FORMS FOUND:');
          dynamicAnalysis.forms.forEach((form, index) => {
            logger.info(`  Form ${index + 1}:`);
            logger.info(`    Action: ${form.action}`);
            logger.info(`    Method: ${form.method}`);
            logger.info(`    ID: ${form.id}`);
            logger.info(`    Class: ${form.className}`);
            logger.info(`    Inputs: ${form.inputs.length}`);
            logger.info(`    Buttons: ${form.buttons.length}`);
            
            if (form.inputs.length > 0) {
              logger.info(`    Input Details:`);
              form.inputs.forEach((input, inputIndex) => {
                logger.info(`      ${inputIndex + 1}. ${input.name || input.id || 'unnamed'} (${input.type})`);
                logger.info(`         Placeholder: "${input.placeholder}"`);
                logger.info(`         Required: ${input.required}`);
              });
            }
          });
        }
        
        if (dynamicAnalysis.inputs.length > 0) {
          logger.info('\n📝 ALL INPUTS FOUND:');
          dynamicAnalysis.inputs.forEach((input, index) => {
            logger.info(`  ${index + 1}. ${input.name || input.id || 'unnamed'} (${input.type})`);
            logger.info(`     Placeholder: "${input.placeholder}"`);
            logger.info(`     Class: ${input.className}`);
            logger.info(`     Parent: ${input.parentTag}.${input.parentClass}`);
          });
        }
        
        if (dynamicAnalysis.buttons.length > 0) {
          logger.info('\n🔘 BUTTONS FOUND:');
          dynamicAnalysis.buttons.forEach((button, index) => {
            logger.info(`  ${index + 1}. "${button.text}" (${button.type})`);
            logger.info(`     Class: ${button.className}`);
            logger.info(`     ID: ${button.id}`);
          });
        }
        
        break; // Exit loop if we found content
      }
      
      // Try to trigger any lazy loading or interactions
      if (attempts <= 3) {
        logger.info('🖱️ Trying to trigger content loading...');
        
        // Try scrolling
        await page.evaluate(() => {
          window.scrollTo(0, document.body.scrollHeight);
        });
        await page.waitForTimeout(2000);
        
        // Try clicking on any visible elements
        const clickableElements = await page.$$('button, a, div[role="button"]');
        if (clickableElements.length > 0) {
          try {
            await clickableElements[0].click();
            await page.waitForTimeout(3000);
          } catch (e) {
            logger.debug('Click failed, continuing...');
          }
        }
      }
      
      await page.waitForTimeout(3000);
    }
    
    // Take final screenshot
    await bot.takeScreenshot('bloks-register-final.png');
    
    // Try to get page source for manual inspection
    const pageSource = await page.content();
    const fs = require('fs').promises;
    await fs.writeFile('bloks-page-source.html', pageSource);
    logger.info('💾 Page source saved to bloks-page-source.html');
    
    // Look for any JavaScript that might reveal form structure
    const jsAnalysis = await page.evaluate(() => {
      const scripts = Array.from(document.querySelectorAll('script'));
      const relevantScripts = scripts.filter(script => {
        const content = script.textContent || script.innerHTML;
        return content && (
          content.includes('register') ||
          content.includes('signup') ||
          content.includes('firstname') ||
          content.includes('lastname') ||
          content.includes('email') ||
          content.includes('password') ||
          content.includes('birthday') ||
          content.includes('bloks') ||
          content.includes('form')
        );
      });
      
      return relevantScripts.map(script => ({
        src: script.src,
        content: (script.textContent || script.innerHTML).substring(0, 1000) + '...'
      }));
    });
    
    if (jsAnalysis.length > 0) {
      logger.info('\n🔍 RELEVANT JAVASCRIPT FOUND:');
      jsAnalysis.forEach((script, index) => {
        logger.info(`  Script ${index + 1}:`);
        logger.info(`    Src: ${script.src}`);
        logger.info(`    Content preview: ${script.content.substring(0, 200)}...`);
      });
    }
    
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
    logger.error('❌ Bloks analysis failed:', error);
  } finally {
    await bot.close();
  }
}

// Run analysis
analyzeBloksRegister();