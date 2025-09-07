/**
 * Implement form filling untuk Facebook register form
 */

const { FacebookBot, logger } = require('./src/index');

class FacebookRegisterBot {
  constructor(options = {}) {
    this.bot = new FacebookBot({
      device: options.device || 'iPhone12',
      headless: options.headless !== false,
      slowMo: options.slowMo || 500,
      retries: options.retries || 3,
      timeout: options.timeout || 60000,
      ...options
    });
    
    this.page = null;
    this.formFields = {
      firstName: null,
      lastName: null,
      email: null,
      password: null,
      birthday: {
        day: null,
        month: null,
        year: null
      },
      gender: null
    };
  }

  async initialize() {
    logger.info('🚀 Initializing Facebook Register Bot...');
    await this.bot.initialize();
    this.page = this.bot.getPage();
    return this;
  }

  async navigateToRegister() {
    logger.info('📱 Navigating to Facebook register page...');
    await this.bot.navigateToPage('https://mbasic.facebook.com/r.php');
    
    // Wait for initial page load
    await this.page.waitForTimeout(3000);
    
    // Take screenshot of initial state
    await this.bot.takeScreenshot('register-initial.png');
    
    return this;
  }

  async waitForDynamicForm(maxWaitTime = 45000) {
    logger.info('⏳ Waiting for dynamic form to load...');
    
    try {
      // Wait for WebBloks to populate the root container
      await this.page.waitForFunction(() => {
        const rootContainer = document.querySelector('#root_0_0_BW');
        return rootContainer && rootContainer.children.length > 0;
      }, { timeout: maxWaitTime });
      
      logger.info('✅ Dynamic content container populated!');
      
      // Wait a bit more for form elements to render
      await this.page.waitForTimeout(5000);
      
      // Wait for actual form elements to appear
      await this.page.waitForFunction(() => {
        const inputs = document.querySelectorAll('input');
        const buttons = document.querySelectorAll('button');
        return inputs.length > 0 || buttons.length > 2;
      }, { timeout: 15000 });
      
      logger.info('✅ Form elements detected!');
      
      // Take screenshot after form loads
      await this.bot.takeScreenshot('register-form-loaded.png');
      
      return true;
      
    } catch (error) {
      logger.warn('⚠️ Dynamic form loading timeout, proceeding with current state...');
      await this.bot.takeScreenshot('register-timeout-state.png');
      return false;
    }
  }

  async detectFormFields() {
    logger.info('🔍 Detecting form fields...');
    
    const fieldDetection = await this.page.evaluate(() => {
      const fields = {
        firstName: null,
        lastName: null,
        email: null,
        password: null,
        birthday: {
          day: null,
          month: null,
          year: null
        },
        gender: null,
        submitButton: null,
        allInputs: [],
        allSelects: [],
        allButtons: []
      };
      
      // Collect all inputs
      document.querySelectorAll('input').forEach((input, index) => {
        const inputData = {
          index: index,
          name: input.name,
          type: input.type,
          id: input.id,
          className: input.className,
          placeholder: input.placeholder,
          required: input.required,
          selector: input.name ? `input[name="${input.name}"]` : 
                   input.id ? `input[id="${input.id}"]` : 
                   `input:nth-child(${index + 1})`
        };
        
        fields.allInputs.push(inputData);
        
        // Try to identify field types
        const name = (input.name || '').toLowerCase();
        const placeholder = (input.placeholder || '').toLowerCase();
        const id = (input.id || '').toLowerCase();
        
        if (name.includes('firstname') || name.includes('first_name') || 
            placeholder.includes('first') || placeholder.includes('nama depan') ||
            id.includes('first')) {
          fields.firstName = inputData;
        } else if (name.includes('lastname') || name.includes('last_name') || 
                   placeholder.includes('last') || placeholder.includes('nama belakang') ||
                   id.includes('last')) {
          fields.lastName = inputData;
        } else if (input.type === 'email' || name.includes('email') || 
                   placeholder.includes('email') || placeholder.includes('mobile') ||
                   name.includes('reg_email')) {
          fields.email = inputData;
        } else if (input.type === 'password' || name.includes('password') || 
                   placeholder.includes('password') || placeholder.includes('kata sandi')) {
          fields.password = inputData;
        }
      });
      
      // Collect all selects
      document.querySelectorAll('select').forEach((select, index) => {
        const selectData = {
          index: index,
          name: select.name,
          id: select.id,
          className: select.className,
          options: Array.from(select.options).map(opt => ({
            value: opt.value,
            text: opt.text
          })),
          selector: select.name ? `select[name="${select.name}"]` : 
                   select.id ? `select[id="${select.id}"]` : 
                   `select:nth-child(${index + 1})`
        };
        
        fields.allSelects.push(selectData);
        
        // Try to identify birthday and gender fields
        const name = (select.name || '').toLowerCase();
        const id = (select.id || '').toLowerCase();
        
        if (name.includes('birthday_day') || name.includes('birth_day') || 
            id.includes('day') || name.includes('day')) {
          fields.birthday.day = selectData;
        } else if (name.includes('birthday_month') || name.includes('birth_month') || 
                   id.includes('month') || name.includes('month')) {
          fields.birthday.month = selectData;
        } else if (name.includes('birthday_year') || name.includes('birth_year') || 
                   id.includes('year') || name.includes('year')) {
          fields.birthday.year = selectData;
        } else if (name.includes('gender') || name.includes('sex') || 
                   id.includes('gender')) {
          fields.gender = selectData;
        }
      });
      
      // Collect all buttons
      document.querySelectorAll('button, input[type="submit"]').forEach((button, index) => {
        const buttonData = {
          index: index,
          text: button.textContent || button.value,
          type: button.type,
          name: button.name,
          id: button.id,
          className: button.className,
          selector: button.name ? `button[name="${button.name}"]` : 
                   button.id ? `button[id="${button.id}"]` : 
                   `button:nth-child(${index + 1})`
        };
        
        fields.allButtons.push(buttonData);
        
        // Try to identify submit button
        const text = (button.textContent || button.value || '').toLowerCase();
        if (text.includes('sign up') || text.includes('daftar') || 
            text.includes('create') || text.includes('register') ||
            button.type === 'submit') {
          fields.submitButton = buttonData;
        }
      });
      
      return fields;
    });
    
    this.formFields = fieldDetection;
    
    // Log detected fields
    logger.info('\n📋 FORM FIELDS DETECTION RESULTS:');
    logger.info('=================================');
    
    logger.info(`📝 Total Inputs: ${fieldDetection.allInputs.length}`);
    logger.info(`📋 Total Selects: ${fieldDetection.allSelects.length}`);
    logger.info(`🔘 Total Buttons: ${fieldDetection.allButtons.length}`);
    
    // Log identified fields
    const identifiedFields = [
      { name: 'First Name', field: fieldDetection.firstName },
      { name: 'Last Name', field: fieldDetection.lastName },
      { name: 'Email', field: fieldDetection.email },
      { name: 'Password', field: fieldDetection.password },
      { name: 'Birthday Day', field: fieldDetection.birthday.day },
      { name: 'Birthday Month', field: fieldDetection.birthday.month },
      { name: 'Birthday Year', field: fieldDetection.birthday.year },
      { name: 'Gender', field: fieldDetection.gender },
      { name: 'Submit Button', field: fieldDetection.submitButton }
    ];
    
    logger.info('\n🎯 IDENTIFIED FIELDS:');
    identifiedFields.forEach(({ name, field }) => {
      if (field) {
        logger.info(`✅ ${name}: ${field.selector}`);
        if (field.placeholder) logger.info(`   Placeholder: "${field.placeholder}"`);
        if (field.options) logger.info(`   Options: ${field.options.length}`);
      } else {
        logger.info(`❌ ${name}: Not found`);
      }
    });
    
    // Log all inputs for manual inspection
    if (fieldDetection.allInputs.length > 0) {
      logger.info('\n📝 ALL INPUTS DETECTED:');
      fieldDetection.allInputs.forEach((input, index) => {
        logger.info(`  ${index + 1}. ${input.selector} (${input.type})`);
        logger.info(`     Placeholder: "${input.placeholder}"`);
        logger.info(`     Name: ${input.name}, ID: ${input.id}`);
      });
    }
    
    if (fieldDetection.allSelects.length > 0) {
      logger.info('\n📋 ALL SELECTS DETECTED:');
      fieldDetection.allSelects.forEach((select, index) => {
        logger.info(`  ${index + 1}. ${select.selector}`);
        logger.info(`     Options: ${select.options.length}`);
        logger.info(`     Name: ${select.name}, ID: ${select.id}`);
      });
    }
    
    return fieldDetection;
  }

  async fillForm(userData) {
    logger.info('📝 Starting form filling process...');
    
    const {
      firstName = 'John',
      lastName = 'Doe', 
      email = 'john.doe@example.com',
      password = 'SecurePass123!',
      birthday = { day: 15, month: 6, year: 1990 },
      gender = 'male'
    } = userData;
    
    try {
      // Fill first name
      if (this.formFields.firstName) {
        logger.info(`📝 Filling first name: ${firstName}`);
        await this.page.type(this.formFields.firstName.selector, firstName, { delay: 100 });
        await this.page.waitForTimeout(500);
      }
      
      // Fill last name
      if (this.formFields.lastName) {
        logger.info(`📝 Filling last name: ${lastName}`);
        await this.page.type(this.formFields.lastName.selector, lastName, { delay: 100 });
        await this.page.waitForTimeout(500);
      }
      
      // Fill email
      if (this.formFields.email) {
        logger.info(`📝 Filling email: ${email}`);
        await this.page.type(this.formFields.email.selector, email, { delay: 100 });
        await this.page.waitForTimeout(500);
      }
      
      // Fill password
      if (this.formFields.password) {
        logger.info(`📝 Filling password: ${'*'.repeat(password.length)}`);
        await this.page.type(this.formFields.password.selector, password, { delay: 100 });
        await this.page.waitForTimeout(500);
      }
      
      // Fill birthday
      if (this.formFields.birthday.day) {
        logger.info(`📅 Selecting birthday day: ${birthday.day}`);
        await this.page.select(this.formFields.birthday.day.selector, birthday.day.toString());
        await this.page.waitForTimeout(500);
      }
      
      if (this.formFields.birthday.month) {
        logger.info(`📅 Selecting birthday month: ${birthday.month}`);
        await this.page.select(this.formFields.birthday.month.selector, birthday.month.toString());
        await this.page.waitForTimeout(500);
      }
      
      if (this.formFields.birthday.year) {
        logger.info(`📅 Selecting birthday year: ${birthday.year}`);
        await this.page.select(this.formFields.birthday.year.selector, birthday.year.toString());
        await this.page.waitForTimeout(500);
      }
      
      // Fill gender
      if (this.formFields.gender) {
        logger.info(`👤 Selecting gender: ${gender}`);
        // Try to find appropriate gender value
        const genderOption = this.formFields.gender.options.find(opt => 
          opt.text.toLowerCase().includes(gender.toLowerCase()) ||
          opt.value.toLowerCase().includes(gender.toLowerCase())
        );
        
        if (genderOption) {
          await this.page.select(this.formFields.gender.selector, genderOption.value);
          await this.page.waitForTimeout(500);
        }
      }
      
      // Take screenshot after filling
      await this.bot.takeScreenshot('register-form-filled.png');
      
      logger.info('✅ Form filling completed!');
      return true;
      
    } catch (error) {
      logger.error('❌ Form filling failed:', error);
      await this.bot.takeScreenshot('register-form-fill-error.png');
      return false;
    }
  }

  async submitForm() {
    logger.info('🚀 Attempting to submit form...');
    
    try {
      if (this.formFields.submitButton) {
        logger.info(`🔘 Clicking submit button: ${this.formFields.submitButton.text}`);
        
        // Scroll to submit button
        await this.page.evaluate((selector) => {
          const button = document.querySelector(selector);
          if (button) button.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, this.formFields.submitButton.selector);
        
        await this.page.waitForTimeout(1000);
        
        // Click submit button
        await this.page.click(this.formFields.submitButton.selector);
        
        // Wait for response
        await this.page.waitForTimeout(5000);
        
        // Take screenshot after submit
        await this.bot.takeScreenshot('register-after-submit.png');
        
        // Check current URL and title
        const currentURL = this.page.url();
        const title = await this.page.title();
        
        logger.info(`📄 After submit - URL: ${currentURL}`);
        logger.info(`📝 After submit - Title: ${title}`);
        
        return { success: true, url: currentURL, title };
        
      } else {
        logger.warn('⚠️ No submit button found');
        return { success: false, error: 'No submit button found' };
      }
      
    } catch (error) {
      logger.error('❌ Form submission failed:', error);
      await this.bot.takeScreenshot('register-submit-error.png');
      return { success: false, error: error.message };
    }
  }

  async close() {
    await this.bot.close();
  }
}

// Main function to run complete registration flow
async function runRegistrationFlow(userData = {}) {
  const registerBot = new FacebookRegisterBot({
    device: 'iPhone12',
    headless: false, // Visible untuk debugging
    slowMo: 300
  });

  try {
    // Initialize bot
    await registerBot.initialize();
    
    // Navigate to register page
    await registerBot.navigateToRegister();
    
    // Wait for dynamic form to load
    const formLoaded = await registerBot.waitForDynamicForm();
    
    if (!formLoaded) {
      logger.warn('⚠️ Dynamic form may not have loaded completely, but proceeding...');
    }
    
    // Detect form fields
    const fields = await registerBot.detectFormFields();
    
    // Check if we have minimum required fields
    const hasRequiredFields = fields.firstName || fields.lastName || fields.email;
    
    if (!hasRequiredFields) {
      logger.error('❌ No form fields detected. Form may not have loaded properly.');
      logger.info('🔍 Browser will stay open for manual inspection...');
      
      // Keep browser open for manual inspection
      await new Promise(resolve => {
        process.on('SIGINT', () => {
          logger.info('Shutting down...');
          resolve();
        });
      });
      
      return;
    }
    
    // Fill form with provided data
    const fillSuccess = await registerBot.fillForm(userData);
    
    if (!fillSuccess) {
      logger.error('❌ Form filling failed');
      return;
    }
    
    // Ask user if they want to submit
    logger.info('\n🤔 Form has been filled. Do you want to submit?');
    logger.info('   Press ENTER to submit, or Ctrl+C to cancel and inspect manually...');
    
    // Wait for user input
    await new Promise(resolve => {
      process.stdin.once('data', () => {
        resolve();
      });
      
      process.on('SIGINT', () => {
        logger.info('Cancelled by user');
        resolve();
      });
    });
    
    // Submit form
    const submitResult = await registerBot.submitForm();
    
    if (submitResult.success) {
      logger.info('✅ Form submitted successfully!');
      logger.info(`📄 Result URL: ${submitResult.url}`);
      logger.info(`📝 Result Title: ${submitResult.title}`);
    } else {
      logger.error('❌ Form submission failed:', submitResult.error);
    }
    
    // Keep browser open for inspection
    logger.info('\n🔍 Browser kept open for result inspection...');
    logger.info('Press Ctrl+C to exit when done.');
    
    await new Promise(resolve => {
      process.on('SIGINT', () => {
        logger.info('Shutting down...');
        resolve();
      });
    });

  } catch (error) {
    logger.error('❌ Registration flow failed:', error);
  } finally {
    await registerBot.close();
  }
}

// Example usage
if (require.main === module) {
  const userData = {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe.test@example.com',
    password: 'SecurePassword123!',
    birthday: { day: 15, month: 6, year: 1990 },
    gender: 'male'
  };
  
  runRegistrationFlow(userData);
}

module.exports = { FacebookRegisterBot, runRegistrationFlow };