/**
 * Extract dynamic Facebook register form setelah WebBloks loaded
 */

const { FacebookBot, logger } = require('./src/index');

async function extractDynamicForm() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: false, // Visible untuk melihat loading
    slowMo: 1000,
    retries: 2,
    timeout: 60000 // Timeout lebih lama untuk loading dinamis
  });

  try {
    logger.info('🔍 Extracting Facebook Dynamic Register Form...');
    
    await bot.initialize();
    const page = bot.getPage();
    
    // Navigate to register page
    logger.info('📱 Navigating to /r.php...');
    await bot.navigateToPage('https://mbasic.facebook.com/r.php');
    
    // Wait for initial page load
    await page.waitForTimeout(5000);
    
    // Monitor for WebBloks loading
    logger.info('⏳ Waiting for WebBloks to load dynamic content...');
    
    // Wait for the root container to be populated
    await page.waitForFunction(() => {
      const rootContainer = document.querySelector('#root_0_0_BW');
      return rootContainer && rootContainer.children.length > 0;
    }, { timeout: 30000 });
    
    logger.info('✅ WebBloks content loaded!');
    
    // Take screenshot after content loads
    await bot.takeScreenshot('dynamic-form-loaded.png');
    
    // Extract all form elements that are now dynamically created
    const formAnalysis = await page.evaluate(() => {
      const analysis = {
        timestamp: new Date().toISOString(),
        rootContainer: null,
        forms: [],
        inputs: [],
        buttons: [],
        selects: [],
        textareas: [],
        labels: [],
        fieldsets: [],
        allInteractiveElements: [],
        bloksElements: [],
        registerFields: {
          firstName: null,
          lastName: null,
          email: null,
          password: null,
          birthday: [],
          gender: null
        }
      };
      
      // Analyze root container
      const rootContainer = document.querySelector('#root_0_0_BW');
      if (rootContainer) {
        analysis.rootContainer = {
          id: rootContainer.id,
          className: rootContainer.className,
          innerHTML: rootContainer.innerHTML.substring(0, 1000) + '...',
          childrenCount: rootContainer.children.length
        };
      }
      
      // Find all forms (including dynamically created ones)
      document.querySelectorAll('form').forEach((form, index) => {
        const formData = {
          index: index,
          action: form.action,
          method: form.method,
          id: form.id,
          className: form.className,
          name: form.name,
          innerHTML: form.innerHTML.substring(0, 500) + '...',
          inputs: [],
          buttons: [],
          selects: []
        };
        
        // Analyze inputs in this form
        form.querySelectorAll('input').forEach(input => {
          const inputData = {
            name: input.name,
            type: input.type,
            id: input.id,
            className: input.className,
            placeholder: input.placeholder,
            value: input.value,
            required: input.required,
            autocomplete: input.autocomplete,
            maxLength: input.maxLength,
            pattern: input.pattern
          };
          formData.inputs.push(inputData);
          
          // Try to identify register fields
          const name = (input.name || '').toLowerCase();
          const placeholder = (input.placeholder || '').toLowerCase();
          const id = (input.id || '').toLowerCase();
          
          if (name.includes('firstname') || placeholder.includes('first') || id.includes('first')) {
            analysis.registerFields.firstName = inputData;
          } else if (name.includes('lastname') || placeholder.includes('last') || id.includes('last')) {
            analysis.registerFields.lastName = inputData;
          } else if (input.type === 'email' || name.includes('email') || placeholder.includes('email')) {
            analysis.registerFields.email = inputData;
          } else if (input.type === 'password' || name.includes('password') || placeholder.includes('password')) {
            analysis.registerFields.password = inputData;
          }
        });
        
        // Analyze buttons in this form
        form.querySelectorAll('button, input[type="submit"]').forEach(button => {
          formData.buttons.push({
            type: button.type,
            text: button.textContent || button.value,
            className: button.className,
            id: button.id,
            name: button.name
          });
        });
        
        // Analyze selects in this form
        form.querySelectorAll('select').forEach(select => {
          const selectData = {
            name: select.name,
            id: select.id,
            className: select.className,
            options: Array.from(select.options).map(opt => ({
              value: opt.value,
              text: opt.text,
              selected: opt.selected
            }))
          };
          formData.selects.push(selectData);
          
          // Check if this is birthday related
          const name = (select.name || '').toLowerCase();
          if (name.includes('birthday') || name.includes('birth') || name.includes('day') || name.includes('month') || name.includes('year')) {
            analysis.registerFields.birthday.push(selectData);
          } else if (name.includes('gender') || name.includes('sex')) {
            analysis.registerFields.gender = selectData;
          }
        });
        
        analysis.forms.push(formData);
      });
      
      // Find all inputs (even outside forms)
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
          parentElement: input.parentElement?.tagName,
          parentClass: input.parentElement?.className
        });
      });
      
      // Find all buttons
      document.querySelectorAll('button').forEach((button, index) => {
        analysis.buttons.push({
          index: index,
          text: button.textContent,
          className: button.className,
          id: button.id,
          type: button.type,
          name: button.name,
          disabled: button.disabled
        });
      });
      
      // Find all selects
      document.querySelectorAll('select').forEach((select, index) => {
        analysis.selects.push({
          index: index,
          name: select.name,
          id: select.id,
          className: select.className,
          optionsCount: select.options.length,
          firstOption: select.options[0]?.text,
          selectedValue: select.value
        });
      });
      
      // Find all textareas
      document.querySelectorAll('textarea').forEach((textarea, index) => {
        analysis.textareas.push({
          index: index,
          name: textarea.name,
          id: textarea.id,
          className: textarea.className,
          placeholder: textarea.placeholder,
          value: textarea.value
        });
      });
      
      // Find all labels
      document.querySelectorAll('label').forEach((label, index) => {
        analysis.labels.push({
          index: index,
          text: label.textContent,
          htmlFor: label.htmlFor,
          className: label.className
        });
      });
      
      // Find all interactive elements
      document.querySelectorAll('input, button, select, textarea, [role="button"], [role="textbox"]').forEach((element, index) => {
        analysis.allInteractiveElements.push({
          index: index,
          tagName: element.tagName,
          type: element.type,
          name: element.name,
          id: element.id,
          className: element.className,
          text: element.textContent?.substring(0, 50),
          placeholder: element.placeholder,
          role: element.getAttribute('role')
        });
      });
      
      // Look for Bloks-specific elements
      document.querySelectorAll('[data-bloks], [class*="bloks"], [id*="bloks"], [class*="_bloks"]').forEach((element, index) => {
        analysis.bloksElements.push({
          index: index,
          tagName: element.tagName,
          id: element.id,
          className: element.className,
          dataset: element.dataset ? Object.keys(element.dataset) : [],
          textContent: element.textContent?.substring(0, 100)
        });
      });
      
      return analysis;
    });
    
    // Log comprehensive analysis
    logger.info('\n🎯 DYNAMIC FORM ANALYSIS RESULTS');
    logger.info('================================');
    
    if (formAnalysis.rootContainer) {
      logger.info(`📦 Root Container: ${formAnalysis.rootContainer.id}`);
      logger.info(`   Children: ${formAnalysis.rootContainer.childrenCount}`);
      logger.info(`   Class: ${formAnalysis.rootContainer.className}`);
    }
    
    logger.info(`📋 Forms Found: ${formAnalysis.forms.length}`);
    logger.info(`📝 Inputs Found: ${formAnalysis.inputs.length}`);
    logger.info(`🔘 Buttons Found: ${formAnalysis.buttons.length}`);
    logger.info(`📋 Selects Found: ${formAnalysis.selects.length}`);
    logger.info(`📄 Textareas Found: ${formAnalysis.textareas.length}`);
    logger.info(`🏷️ Labels Found: ${formAnalysis.labels.length}`);
    logger.info(`🎯 Interactive Elements: ${formAnalysis.allInteractiveElements.length}`);
    logger.info(`🔧 Bloks Elements: ${formAnalysis.bloksElements.length}`);
    
    // Analyze forms in detail
    if (formAnalysis.forms.length > 0) {
      logger.info('\n📋 FORMS DETAILED ANALYSIS:');
      formAnalysis.forms.forEach((form, index) => {
        logger.info(`\n  Form ${index + 1}:`);
        logger.info(`    Action: ${form.action}`);
        logger.info(`    Method: ${form.method}`);
        logger.info(`    ID: ${form.id}`);
        logger.info(`    Name: ${form.name}`);
        logger.info(`    Class: ${form.className}`);
        logger.info(`    Inputs: ${form.inputs.length}`);
        logger.info(`    Buttons: ${form.buttons.length}`);
        logger.info(`    Selects: ${form.selects.length}`);
        
        if (form.inputs.length > 0) {
          logger.info(`    Input Details:`);
          form.inputs.forEach((input, inputIndex) => {
            logger.info(`      ${inputIndex + 1}. ${input.name || input.id || 'unnamed'} (${input.type})`);
            logger.info(`         Placeholder: "${input.placeholder}"`);
            logger.info(`         Required: ${input.required}`);
            logger.info(`         Class: ${input.className}`);
          });
        }
        
        if (form.buttons.length > 0) {
          logger.info(`    Button Details:`);
          form.buttons.forEach((button, buttonIndex) => {
            logger.info(`      ${buttonIndex + 1}. "${button.text}" (${button.type})`);
            logger.info(`         ID: ${button.id}`);
            logger.info(`         Name: ${button.name}`);
          });
        }
        
        if (form.selects.length > 0) {
          logger.info(`    Select Details:`);
          form.selects.forEach((select, selectIndex) => {
            logger.info(`      ${selectIndex + 1}. ${select.name || select.id || 'unnamed'}`);
            logger.info(`         Options: ${select.options.length}`);
            if (select.options.length > 0) {
              logger.info(`         Sample: ${select.options.slice(0, 3).map(opt => opt.text).join(', ')}`);
            }
          });
        }
      });
    }
    
    // Analyze register fields
    logger.info('\n🎯 REGISTER FIELDS IDENTIFICATION:');
    logger.info('==================================');
    
    Object.entries(formAnalysis.registerFields).forEach(([fieldType, fieldData]) => {
      if (fieldData) {
        if (Array.isArray(fieldData)) {
          if (fieldData.length > 0) {
            logger.info(`✅ ${fieldType.toUpperCase()}: ${fieldData.length} fields found`);
            fieldData.forEach((field, index) => {
              logger.info(`   ${index + 1}. ${field.name || field.id} (${field.options ? field.options.length + ' options' : 'input'})`);
            });
          }
        } else {
          logger.info(`✅ ${fieldType.toUpperCase()}: ${fieldData.name || fieldData.id} (${fieldData.type})`);
          logger.info(`   Placeholder: "${fieldData.placeholder}"`);
          logger.info(`   Required: ${fieldData.required}`);
        }
      } else {
        logger.info(`❌ ${fieldType.toUpperCase()}: Not found`);
      }
    });
    
    // Save detailed analysis
    const fs = require('fs').promises;
    await fs.writeFile('dynamic-form-analysis.json', JSON.stringify(formAnalysis, null, 2));
    logger.info('\n💾 Detailed analysis saved to dynamic-form-analysis.json');
    
    // Take final screenshot
    await bot.takeScreenshot('dynamic-form-final.png');
    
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
    logger.error('❌ Dynamic form extraction failed:', error);
  } finally {
    await bot.close();
  }
}

// Run extraction
extractDynamicForm();