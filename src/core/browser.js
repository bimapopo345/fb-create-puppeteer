/**
 * Browser manager dengan persistent context dan emulasi mobile
 */

const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs').promises;
const logger = require('../utils/logger');
const devices = require('../config/devices');

class BrowserManager {
  constructor(options = {}) {
    this.options = {
      headless: options.headless !== false,
      slowMo: options.slowMo || 0,
      device: options.device || 'iPhone12',
      userDataDir: options.userDataDir || path.join(process.cwd(), 'user-data'),
      timeout: options.timeout || 30000,
      ...options
    };
    
    this.browser = null;
    this.context = null;
    this.page = null;
    this.deviceConfig = devices[this.options.device];
    
    if (!this.deviceConfig) {
      throw new Error(`Device '${this.options.device}' tidak ditemukan. Available: ${Object.keys(devices).join(', ')}`);
    }
  }

  async initialize() {
    try {
      logger.info(`Initializing browser dengan device: ${this.deviceConfig.name}`);
      
      // Pastikan user data directory exists
      await this.ensureUserDataDir();
      
      // Launch browser dengan konfigurasi optimal
      this.browser = await puppeteer.launch({
        headless: this.options.headless,
        slowMo: this.options.slowMo,
        userDataDir: this.options.userDataDir,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-background-timer-throttling',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
          '--disable-features=TranslateUI',
          '--disable-ipc-flooding-protection',
          '--enable-features=NetworkService,NetworkServiceLogging',
          '--force-device-scale-factor=' + this.deviceConfig.viewport.deviceScaleFactor,
          '--user-agent=' + this.deviceConfig.userAgent
        ],
        defaultViewport: null
      });

      // Buat page baru
      this.page = await this.browser.newPage();
      
      // Setup device emulation
      await this.setupDeviceEmulation();
      
      // Setup monitoring
      await this.setupMonitoring();
      
      logger.info('Browser berhasil diinisialisasi');
      return this.page;
      
    } catch (error) {
      logger.error('Gagal menginisialisasi browser:', error);
      throw error;
    }
  }

  async ensureUserDataDir() {
    try {
      await fs.access(this.options.userDataDir);
    } catch {
      await fs.mkdir(this.options.userDataDir, { recursive: true });
      logger.info(`Created user data directory: ${this.options.userDataDir}`);
    }
  }

  async setupDeviceEmulation() {
    // Set viewport dan device metrics
    await this.page.setViewport(this.deviceConfig.viewport);
    
    // Set user agent
    await this.page.setUserAgent(this.deviceConfig.userAgent);
    
    // Emulate device metrics untuk lebih akurat
    await this.page.emulate({
      name: this.deviceConfig.name,
      userAgent: this.deviceConfig.userAgent,
      viewport: this.deviceConfig.viewport
    });

    // Set extra HTTP headers untuk mobile
    await this.page.setExtraHTTPHeaders({
      'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
      'Accept-Encoding': 'gzip, deflate, br',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Site': 'none',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-User': '?1',
      'Cache-Control': 'max-age=0'
    });

    // Override navigator properties untuk mobile detection
    await this.page.evaluateOnNewDocument(() => {
      // Override navigator.platform
      Object.defineProperty(navigator, 'platform', {
        get: () => 'iPhone'
      });
      
      // Override navigator.maxTouchPoints
      Object.defineProperty(navigator, 'maxTouchPoints', {
        get: () => 5
      });
      
      // Override screen properties
      Object.defineProperty(screen, 'orientation', {
        get: () => ({
          angle: 0,
          type: 'portrait-primary'
        })
      });
    });

    logger.info(`Device emulation setup: ${this.deviceConfig.name}`);
  }

  async setupMonitoring() {
    // Monitor console messages
    this.page.on('console', msg => {
      const type = msg.type();
      const text = msg.text();
      const location = msg.location();
      logger.console(type, text, `${location.url}:${location.lineNumber}`);
    });

    // Monitor JavaScript errors
    this.page.on('pageerror', error => {
      logger.error('JavaScript Error:', {
        message: error.message,
        stack: error.stack
      });
    });

    // Monitor failed requests
    this.page.on('requestfailed', request => {
      logger.error('Request Failed:', {
        url: request.url(),
        method: request.method(),
        failure: request.failure()?.errorText
      });
    });

    // Monitor all requests dan responses
    this.page.on('request', request => {
      logger.network(
        request.url(),
        request.resourceType(),
        'REQUEST',
        null
      );
    });

    this.page.on('response', response => {
      const request = response.request();
      logger.network(
        response.url(),
        request.resourceType(),
        response.status(),
        response.headers()['content-length']
      );
    });

    // Set default timeout
    this.page.setDefaultTimeout(this.options.timeout);
    this.page.setDefaultNavigationTimeout(this.options.timeout);

    logger.info('Monitoring setup completed');
  }

  async navigateWithRetry(url, retries = 3) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        logger.info(`Navigating to ${url} (attempt ${attempt}/${retries})`);
        
        const startTime = Date.now();
        const response = await this.page.goto(url, {
          waitUntil: 'networkidle2',
          timeout: this.options.timeout
        });
        
        const duration = Date.now() - startTime;
        logger.timing(`Navigation to ${url}`, duration);
        logger.request('GET', url, response.status(), duration);
        
        if (response.ok()) {
          return response;
        } else {
          throw new Error(`HTTP ${response.status()}: ${response.statusText()}`);
        }
        
      } catch (error) {
        logger.warn(`Navigation attempt ${attempt} failed:`, error.message);
        
        if (attempt === retries) {
          throw error;
        }
        
        // Wait sebelum retry
        await this.page.waitForTimeout(2000 * attempt);
      }
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      logger.info('Browser closed');
    }
  }

  getPage() {
    return this.page;
  }

  getBrowser() {
    return this.browser;
  }
}

module.exports = BrowserManager;