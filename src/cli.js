/**
 * CLI interface untuk Facebook Bot dengan berbagai opsi
 */

const { Command } = require('commander');
const chalk = require('chalk');
const FacebookBot = require('./core/facebook-bot');
const logger = require('./utils/logger');
const devices = require('./config/devices');

const program = new Command();

program
  .name('facebook-bot')
  .description('Bot Puppeteer untuk emulasi perangkat mobile di Facebook')
  .version('1.0.0');

program
  .option('--headless [value]', 'Run browser in headless mode', 'true')
  .option('--device <device>', `Device to emulate (${Object.keys(devices).join(', ')})`, 'iPhone12')
  .option('--baseUrl <url>', 'Base URL untuk Facebook', 'https://mbasic.facebook.com')
  .option('--slowMo <ms>', 'Slow down operations by specified milliseconds', '0')
  .option('--retries <count>', 'Number of retries for failed operations', '3')
  .option('--timeout <ms>', 'Timeout for operations in milliseconds', '30000')
  .option('--userDataDir <path>', 'Path to user data directory for persistent sessions', './user-data')
  .option('--email <email>', 'Email for login (optional)')
  .option('--password <password>', 'Password for login (optional)')
  .option('--screenshot', 'Take screenshot after operations')
  .option('--verbose', 'Enable verbose logging')
  .option('--demo', 'Run demo mode with predefined actions');

program.parse();

const options = program.opts();

// Setup logging level
if (options.verbose) {
  process.env.LOG_LEVEL = 'debug';
}

// Parse headless option
options.headless = options.headless === 'true' || options.headless === true;
options.slowMo = parseInt(options.slowMo) || 0;
options.retries = parseInt(options.retries) || 3;
options.timeout = parseInt(options.timeout) || 30000;

async function main() {
  let bot = null;
  
  try {
    // Display startup info
    console.log(chalk.blue.bold('\n🤖 Facebook Mobile Bot'));
    console.log(chalk.gray('====================================='));
    console.log(chalk.cyan(`Device: ${options.device}`));
    console.log(chalk.cyan(`Base URL: ${options.baseUrl}`));
    console.log(chalk.cyan(`Headless: ${options.headless}`));
    console.log(chalk.cyan(`Slow Motion: ${options.slowMo}ms`));
    console.log(chalk.cyan(`Retries: ${options.retries}`));
    console.log(chalk.gray('=====================================\n'));

    // Validate device
    if (!devices[options.device]) {
      logger.error(`Device '${options.device}' tidak tersedia. Available devices: ${Object.keys(devices).join(', ')}`);
      process.exit(1);
    }

    // Initialize bot
    bot = new FacebookBot(options);
    await bot.initialize();

    // Get page info
    const pageInfo = await bot.getPageInfo();
    logger.info('Current page info:', {
      title: pageInfo.title,
      url: pageInfo.url,
      viewport: pageInfo.viewport,
      userAgent: pageInfo.userAgent.substring(0, 100) + '...'
    });

    // Login if credentials provided
    if (options.email && options.password) {
      logger.info('Attempting login with provided credentials...');
      const loginSuccess = await bot.login(options.email, options.password);
      
      if (loginSuccess) {
        logger.info(chalk.green('✅ Login successful!'));
      } else {
        logger.error(chalk.red('❌ Login failed!'));
      }
    }

    // Demo mode
    if (options.demo) {
      await runDemo(bot);
    }

    // Take screenshot if requested
    if (options.screenshot) {
      const screenshotPath = await bot.takeScreenshot();
      logger.info(chalk.green(`📸 Screenshot saved: ${screenshotPath}`));
    }

    // Keep browser open for manual testing if not headless
    if (!options.headless) {
      logger.info(chalk.yellow('Browser is running in visible mode. Press Ctrl+C to exit.'));
      
      // Keep process alive
      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.on('data', process.exit.bind(process, 0));
    }

  } catch (error) {
    logger.error('Fatal error:', error);
    process.exit(1);
  } finally {
    // Cleanup on exit
    process.on('SIGINT', async () => {
      logger.info('\nShutting down...');
      if (bot) {
        await bot.close();
      }
      process.exit(0);
    });
  }
}

async function runDemo(bot) {
  logger.info(chalk.yellow('🎬 Running demo mode...'));
  
  try {
    // Navigate to home page
    await bot.navigateToPage('/');
    await bot.getPage().waitForTimeout(2000);
    
    // Take screenshot of home page
    await bot.takeScreenshot('demo-home.png');
    
    // Try to navigate to profile (if logged in)
    if (bot.isAuthenticated()) {
      logger.info('Navigating to profile...');
      await bot.navigateToPage('/profile.php');
      await bot.getPage().waitForTimeout(2000);
      await bot.takeScreenshot('demo-profile.png');
    }
    
    // Navigate to search page
    logger.info('Navigating to search...');
    await bot.navigateToPage('/search/');
    await bot.getPage().waitForTimeout(2000);
    await bot.takeScreenshot('demo-search.png');
    
    logger.info(chalk.green('✅ Demo completed successfully!'));
    
  } catch (error) {
    logger.error('Demo failed:', error);
  }
}

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the main function
if (require.main === module) {
  main();
}

module.exports = { main, options };