/**
 * Analisis mendalam form registrasi Facebook di /r.php
 */

const { FacebookBot, logger } = require('./src/index');

async function analyzeRegisterForm() {
  const bot = new FacebookBot({
    device: 'iPhone12',
    headless: false, // Visible untuk debugging
    slowMo: 300,
    retries: 2,
    timeout: 30000
  });

  try {
    logger.info('🔍 Analyzing Facebook Register Form at /r.php...');
    
    await bot.initialize();
    const page = bot.getPage();
    
    // Navigate to register page
    logger.info('📱 Navigating to register page...');
    await bot.navigateToPage('https://mbasic.facebook.com/r.php');
    await page.waitForTimeout(5000);
    
    const currentURL = page.url();
    const title = await page.title();
    
    logger.info(`📄 Current URL: ${currentURL}`);
    logger.info(`📝 Page Title: ${title}`);
    
    // Take initial screenshot
    await bot.takeScreenshot('register-form-initial.png');
    
    // Comprehensive form analysis
    const formAnalysis = await page.evaluate(() => {
      const analysis = {
        pageInfo: {
          title: document.title,
          url: window.location.href,
          hasRegisterKeywords: false,
          pageText: document.body.innerText
        },
        forms: [],
        allInputs: [],
        buttons: [],
        links: [],
        scripts: [],
        hiddenFields: [],
        validationRules: {},
        csrfTokens: [],
        formStructure: {}
      };
      
      // Check for register keywords in page text
      const text = document.body.innerText.toLowerCase();
      analysis.pageInfo.hasRegisterKeywords = 
        text.includes('first name') ||
        text.includes('last name') ||
        text.includes('nama depan') ||
        text.includes('nama belakang') ||
        text.includes('create account') ||
        text.includes('sign up') ||
        text.includes('daftar') ||
        text.includes('bergabung') ||
        text.includes('birthday') ||
        text.includes('tanggal lahir');
      
      // Analyze all forms
      document.querySelectorAll('form').forEach((form, formIndex) => {
        const formData = {
          index: formIndex,
          action: form.action,
          method: form.method,
          id: form.id,
          className: form.className,
          enctype: form.enctype,
          inputs: [],
          selects: [],
          textareas: [],
          buttons: [],
          hiddenInputs: []
        };
        
        // Analyze all inputs in this form
        form.querySelectorAll('input').forEach((input, inputIndex) => {
          const inputData = {
            index: inputIndex,
            name: input.name,
            type: input.type,
            id: input.id,
            className: input.className,
            placeholder: input.placeholder,
            value: input.value,
            required: input.required,
            disabled: input.disabled,
            readonly: input.readOnly,
            maxLength: input.maxLength,
            minLength: input.minLength,
            pattern: input.pattern,
            autocomplete: input.autocomplete,
            tabIndex: input.tabIndex,
            outerHTML: input.outerHTML
          };
          
          if (input.type === 'hidden') {
            formData.hiddenInputs.push(inputData);
            if (input.name && (input.name.includes('token') || input.name.includes('csrf'))) {
              analysis.csrfTokens.push({
                name: input.name,
                value: input.value,
                form: formIndex
              });
            }
          } else {
            formData.inputs.push(inputData);
          }
          
          analysis.allInputs.push(inputData);
        });
        
        // Analyze select elements
        form.querySelectorAll('select').forEach((select, selectIndex) => {
          const selectData = {
            index: selectIndex,
            name: select.name,
            id: select.id,
            className: select.className,
            required: select.required,
            disabled: select.disabled,
            multiple: select.multiple,
            size: select.size,
            options: Array.from(select.options).map(option => ({
              value: option.value,
              text: option.text,
              selected: option.selected
            }))
          };
          formData.selects.push(selectData);
        });
        
        // Analyze textareas
        form.querySelectorAll('textarea').forEach((textarea, textareaIndex) => {
          const textareaData = {
            index: textareaIndex,
            name: textarea.name,
            id: textarea.id,
            className: textarea.className,
            placeholder: textarea.placeholder,
            value: textarea.value,
            required: textarea.required,
            disabled: textarea.disabled,
            readonly: textarea.readOnly,
            rows: textarea.rows,
            cols: textarea.cols,
            maxLength: textarea.maxLength
          };
          formData.textareas.push(textareaData);
        });
        
        // Analyze buttons in form
        form.querySelectorAll('button, input[type="submit"], input[type="button"]').forEach((button, buttonIndex) => {
          const buttonData = {
            index: buttonIndex,
            type: button.type,
            name: button.name,
            id: button.id,
            className: button.className,
            value: button.value,
            text: button.textContent || button.value,
            disabled: button.disabled,
            formAction: button.formAction,
            formMethod: button.formMethod
          };
          formData.buttons.push(buttonData);
        });
        
        analysis.forms.push(formData);
      });
      
      // Analyze all buttons on page (not just in forms)
      document.querySelectorAll('button, input[type="submit"], input[type="button"]').forEach((button, index) => {
        analysis.buttons.push({
          index: index,
          type: button.type,
          name: button.name,
          id: button.id,
          className: button.className,
          value: button.value,
          text: button.textContent || button.value,
          disabled: button.disabled,
          onclick: button.onclick ? button.onclick.toString() : null
        });
      });
      
      // Analyze all links
      document.querySelectorAll('a').forEach((link, index) => {
        if (link.href && link.textContent.trim()) {
          analysis.links.push({
            index: index,
            href: link.href,
            text: link.textContent.trim(),
            id: link.id,
            className: link.className,
            target: link.target
          });
        }
      });
      
      // Look for validation scripts
      document.querySelectorAll('script').forEach((script, index) => {
        if (script.textContent && (
          script.textContent.includes('validation') ||
          script.textContent.includes('validate') ||
          script.textContent.includes('required') ||
          script.textContent.includes('error')
        )) {
          analysis.scripts.push({
            index: index,
            content: script.textContent.substring(0, 500) + '...',
            src: script.src
          });
        }
      });
      
      return analysis;
    });
    
    // Log comprehensive analysis
    logger.info('\n🔍 COMPREHENSIVE FORM ANALYSIS');
    logger.info('================================');
    
    logger.info(`📄 Page Info:`);
    logger.info(`  Title: ${formAnalysis.pageInfo.title}`);
    logger.info(`  URL: ${formAnalysis.pageInfo.url}`);
    logger.info(`  Has Register Keywords: ${formAnalysis.pageInfo.hasRegisterKeywords}`);
    
    logger.info(`\n📝 Forms Found: ${formAnalysis.forms.length}`);
    
    formAnalysis.forms.forEach((form, index) => {
      logger.info(`\n📋 Form ${index + 1}:`);
      logger.info(`  Action: ${form.action}`);
      logger.info(`  Method: ${form.method}`);
      logger.info(`  ID: ${form.id}`);
      logger.info(`  Class: ${form.className}`);
      logger.info(`  Enctype: ${form.enctype}`);
      logger.info(`  Inputs: ${form.inputs.length}`);
      logger.info(`  Selects: ${form.selects.length}`);
      logger.info(`  Hidden Inputs: ${form.hiddenInputs.length}`);
      logger.info(`  Buttons: ${form.buttons.length}`);
      
      if (form.inputs.length > 0) {
        logger.info(`\n  📝 Input Fields:`);
        form.inputs.forEach((input, inputIndex) => {
          logger.info(`    ${inputIndex + 1}. ${input.name || input.id || 'unnamed'} (${input.type})`);
          logger.info(`       Placeholder: "${input.placeholder}"`);
          logger.info(`       Required: ${input.required}`);
          logger.info(`       Class: ${input.className}`);
          if (input.pattern) logger.info(`       Pattern: ${input.pattern}`);
          if (input.maxLength) logger.info(`       MaxLength: ${input.maxLength}`);
        });
      }
      
      if (form.selects.length > 0) {
        logger.info(`\n  📋 Select Fields:`);
        form.selects.forEach((select, selectIndex) => {
          logger.info(`    ${selectIndex + 1}. ${select.name || select.id || 'unnamed'}`);
          logger.info(`       Options: ${select.options.length}`);
          logger.info(`       Required: ${select.required}`);
          if (select.options.length > 0) {
            logger.info(`       Sample options: ${select.options.slice(0, 3).map(opt => opt.text).join(', ')}`);
          }
        });
      }
      
      if (form.hiddenInputs.length > 0) {
        logger.info(`\n  🔒 Hidden Fields:`);
        form.hiddenInputs.forEach((hidden, hiddenIndex) => {
          logger.info(`    ${hiddenIndex + 1}. ${hidden.name}: ${hidden.value ? hidden.value.substring(0, 50) + '...' : 'empty'}`);
        });
      }
      
      if (form.buttons.length > 0) {
        logger.info(`\n  🔘 Buttons:`);
        form.buttons.forEach((button, buttonIndex) => {
          logger.info(`    ${buttonIndex + 1}. "${button.text}" (${button.type})`);
          logger.info(`       Name: ${button.name}`);
          logger.info(`       Disabled: ${button.disabled}`);
        });
      }
    });
    
    if (formAnalysis.csrfTokens.length > 0) {
      logger.info(`\n🔐 CSRF Tokens Found: ${formAnalysis.csrfTokens.length}`);
      formAnalysis.csrfTokens.forEach((token, index) => {
        logger.info(`  ${index + 1}. ${token.name}: ${token.value.substring(0, 20)}...`);
      });
    }
    
    logger.info(`\n🔗 Links Found: ${formAnalysis.links.length}`);
    const importantLinks = formAnalysis.links.filter(link => 
      link.text.toLowerCase().includes('login') ||
      link.text.toLowerCase().includes('masuk') ||
      link.text.toLowerCase().includes('help') ||
      link.text.toLowerCase().includes('bantuan') ||
      link.text.toLowerCase().includes('terms') ||
      link.text.toLowerCase().includes('privacy')
    );
    
    if (importantLinks.length > 0) {
      logger.info(`📎 Important Links:`);
      importantLinks.forEach((link, index) => {
        logger.info(`  ${index + 1}. "${link.text}" -> ${link.href}`);
      });
    }
    
    // Analyze specific register form fields
    logger.info('\n🎯 REGISTER FORM FIELD ANALYSIS');
    logger.info('===============================');
    
    const registerForm = formAnalysis.forms.find(form => 
      form.action && (
        form.action.includes('register') ||
        form.action.includes('r.php') ||
        form.inputs.some(input => 
          input.name && (
            input.name.includes('firstname') ||
            input.name.includes('lastname') ||
            input.name.includes('email') ||
            input.name.includes('birthday')
          )
        )
      )
    );
    
    if (registerForm) {
      logger.info('✅ Register form identified!');
      logger.info(`📋 Form Action: ${registerForm.action}`);
      logger.info(`📋 Form Method: ${registerForm.method}`);
      
      // Categorize fields
      const fieldCategories = {
        name: [],
        contact: [],
        password: [],
        birthday: [],
        gender: [],
        other: []
      };
      
      registerForm.inputs.forEach(input => {
        const name = (input.name || '').toLowerCase();
        const placeholder = (input.placeholder || '').toLowerCase();
        
        if (name.includes('firstname') || name.includes('first') || placeholder.includes('first') || placeholder.includes('nama depan')) {
          fieldCategories.name.push({...input, category: 'First Name'});
        } else if (name.includes('lastname') || name.includes('last') || placeholder.includes('last') || placeholder.includes('nama belakang')) {
          fieldCategories.name.push({...input, category: 'Last Name'});
        } else if (name.includes('email') || name.includes('phone') || placeholder.includes('email') || placeholder.includes('phone')) {
          fieldCategories.contact.push({...input, category: 'Email/Phone'});
        } else if (input.type === 'password' || name.includes('password') || placeholder.includes('password')) {
          fieldCategories.password.push({...input, category: 'Password'});
        } else if (name.includes('birthday') || name.includes('birth') || placeholder.includes('birthday')) {
          fieldCategories.birthday.push({...input, category: 'Birthday'});
        } else {
          fieldCategories.other.push({...input, category: 'Other'});
        }
      });
      
      registerForm.selects.forEach(select => {
        const name = (select.name || '').toLowerCase();
        if (name.includes('birthday') || name.includes('birth') || name.includes('day') || name.includes('month') || name.includes('year')) {
          fieldCategories.birthday.push({...select, category: 'Birthday Select', type: 'select'});
        } else if (name.includes('gender') || name.includes('sex')) {
          fieldCategories.gender.push({...select, category: 'Gender', type: 'select'});
        } else {
          fieldCategories.other.push({...select, category: 'Other Select', type: 'select'});
        }
      });
      
      // Display categorized fields
      Object.entries(fieldCategories).forEach(([category, fields]) => {
        if (fields.length > 0) {
          logger.info(`\n📝 ${category.toUpperCase()} FIELDS (${fields.length}):`);
          fields.forEach((field, index) => {
            logger.info(`  ${index + 1}. ${field.category}: ${field.name || field.id || 'unnamed'}`);
            if (field.type === 'select') {
              logger.info(`     Type: Select with ${field.options ? field.options.length : 0} options`);
              if (field.options && field.options.length > 0) {
                logger.info(`     Options: ${field.options.slice(0, 5).map(opt => opt.text).join(', ')}${field.options.length > 5 ? '...' : ''}`);
              }
            } else {
              logger.info(`     Type: ${field.type}`);
              logger.info(`     Placeholder: "${field.placeholder}"`);
              logger.info(`     Required: ${field.required}`);
            }
          });
        }
      });
      
    } else {
      logger.warn('⚠️ No register form clearly identified');
    }
    
    // Take final screenshot
    await bot.takeScreenshot('register-form-analyzed.png');
    
    // Save analysis to file
    const fs = require('fs').promises;
    await fs.writeFile('register-form-analysis.json', JSON.stringify(formAnalysis, null, 2));
    logger.info('\n💾 Full analysis saved to register-form-analysis.json');
    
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
    logger.error('❌ Analysis failed:', error);
  } finally {
    await bot.close();
  }
}

// Run analysis
analyzeRegisterForm();