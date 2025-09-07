/**
 * Facebook Bot dengan emulasi mobile dan session management
 */

const BrowserManager = require('./browser');
const logger = require('../utils/logger');

class FacebookBot {
  constructor(options = {}) {
    this.options = {
      baseUrl: options.baseUrl || 'https://mbasic.facebook.com',
      retries: options.retries || 3,
      waitTime: options.waitTime || 2000,
      ...options
    };
    
    this.browserManager = new BrowserManager(options);
    this.page = null;
    this.isLoggedIn = false;
  }

  async initialize() {
    try {
      logger.info('Initializing Facebook Bot...');
      this.page = await this.browserManager.initialize();
      
      // Check if already logged in from previous session
      await this.checkLoginStatus();
      
      logger.info('Facebook Bot initialized successfully');
      return this;
    } catch (error) {
      logger.error('Failed to initialize Facebook Bot:', error);
      throw error;
    }
  }

  async checkLoginStatus() {
    try {
      logger.info('Checking login status...');
      
      await this.browserManager.navigateWithRetry(this.options.baseUrl, this.options.retries);
      
      // Wait for page to load
      await this.page.waitForTimeout(3000);
      
      // Check if we're on login page or already logged in
      const isLoginPage = await this.page.$('input[name="email"]') !== null;
      
      if (!isLoginPage) {
        // Try to find elements that indicate we're logged in
        const loggedInIndicators = [
          'a[href*="/home.php"]',
          'a[href*="/profile.php"]',
          '[data-sigil="MTopBlueBarHeader"]',
          'div[id="mJewelNav"]'
        ];
        
        for (const selector of loggedInIndicators) {
          const element = await this.page.$(selector);
          if (element) {
            this.isLoggedIn = true;
            logger.info('Already logged in from previous session');
            return true;
          }
        }
      }
      
      logger.info('Not logged in, login required');
      this.isLoggedIn = false;
      return false;
      
    } catch (error) {
      logger.warn('Error checking login status:', error.message);
      this.isLoggedIn = false;
      return false;
    }
  }

  async login(email, password) {
    try {
      if (this.isLoggedIn) {
        logger.info('Already logged in, skipping login process');
        return true;
      }
      
      logger.info('Starting login process...');
      
      // Navigate to login page
      await this.browserManager.navigateWithRetry(this.options.baseUrl, this.options.retries);
      
      // Wait for login form
      await this.page.waitForSelector('input[name="email"]', { timeout: 10000 });
      
      // Fill email
      await this.page.type('input[name="email"]', email, { delay: 100 });
      logger.info('Email entered');
      
      // Fill password
      await this.page.type('input[name="pass"]', password, { delay: 100 });
      logger.info('Password entered');
      
      // Submit form
      await Promise.all([
        this.page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 30000 }),
        this.page.click('input[name="login"]')
      ]);
      
      // Wait a bit for page to settle
      await this.page.waitForTimeout(3000);
      
      // Check if login was successful
      const loginSuccess = await this.checkLoginStatus();
      
      if (loginSuccess) {
        logger.info('Login successful!');
        this.isLoggedIn = true;
        return true;
      } else {
        // Check for error messages
        const errorSelectors = [
          'div[id="login_error"]',
          'div.login_error_box',
          '[data-sigil="m-login-notice"]'
        ];
        
        let errorMessage = 'Login failed';
        for (const selector of errorSelectors) {
          const errorElement = await this.page.$(selector);
          if (errorElement) {
            errorMessage = await this.page.evaluate(el => el.textContent.trim(), errorElement);
            break;
          }
        }
        
        logger.error('Login failed:', errorMessage);
        return false;
      }
      
    } catch (error) {
      logger.error('Login process failed:', error);
      return false;
    }
  }

  async navigateToPage(path = '') {
    try {
      const url = path.startsWith('http') ? path : `${this.options.baseUrl}${path}`;
      logger.info(`Navigating to: ${url}`);
      
      const response = await this.browserManager.navigateWithRetry(url, this.options.retries);
      
      // Wait for page to be ready
      await this.page.waitForTimeout(this.options.waitTime);
      
      return response;
    } catch (error) {
      logger.error(`Failed to navigate to ${path}:`, error);
      throw error;
    }
  }

  async takeScreenshot(filename = null) {
    try {
      if (!filename) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        filename = `screenshot-${timestamp}.png`;
      }
      
      const screenshotPath = `screenshots/${filename}`;
      await this.page.screenshot({ 
        path: screenshotPath,
        fullPage: true 
      });
      
      logger.info(`Screenshot saved: ${screenshotPath}`);
      return screenshotPath;
    } catch (error) {
      logger.error('Failed to take screenshot:', error);
      throw error;
    }
  }

  async getPageInfo() {
    try {
      const info = await this.page.evaluate(() => {
        return {
          title: document.title,
          url: window.location.href,
          userAgent: navigator.userAgent,
          viewport: {
            width: window.innerWidth,
            height: window.innerHeight
          },
          devicePixelRatio: window.devicePixelRatio,
          platform: navigator.platform,
          language: navigator.language,
          cookieEnabled: navigator.cookieEnabled,
          onLine: navigator.onLine
        };
      });
      
      logger.info('Page info retrieved:', info);
      return info;
    } catch (error) {
      logger.error('Failed to get page info:', error);
      throw error;
    }
  }

  async waitForElement(selector, timeout = 10000) {
    try {
      logger.debug(`Waiting for element: ${selector}`);
      await this.page.waitForSelector(selector, { timeout });
      logger.debug(`Element found: ${selector}`);
      return true;
    } catch (error) {
      logger.warn(`Element not found: ${selector}`, error.message);
      return false;
    }
  }

  async clickElement(selector, options = {}) {
    try {
      await this.waitForElement(selector);
      
      // Scroll element into view
      await this.page.evaluate((sel) => {
        const element = document.querySelector(sel);
        if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, selector);
      
      await this.page.waitForTimeout(500);
      await this.page.click(selector, options);
      
      logger.info(`Clicked element: ${selector}`);
      return true;
    } catch (error) {
      logger.error(`Failed to click element ${selector}:`, error);
      return false;
    }
  }

  async typeText(selector, text, options = {}) {
    try {
      await this.waitForElement(selector);
      
      // Clear existing text if needed
      if (options.clear !== false) {
        await this.page.click(selector, { clickCount: 3 });
      }
      
      await this.page.type(selector, text, { delay: options.delay || 100 });
      
      logger.info(`Text entered in ${selector}: ${text.substring(0, 50)}...`);
      return true;
    } catch (error) {
      logger.error(`Failed to type in element ${selector}:`, error);
      return false;
    }
  }

  async close() {
    try {
      await this.browserManager.close();
      logger.info('Facebook Bot closed');
    } catch (error) {
      logger.error('Error closing Facebook Bot:', error);
    }
  }

  // Getter methods
  getPage() {
    return this.page;
  }

  getBrowser() {
    return this.browserManager.getBrowser();
  }

  isAuthenticated() {
    return this.isLoggedIn;
  }
}

module.exports = FacebookBot;