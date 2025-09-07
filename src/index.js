#!/usr/bin/env node

/**
 * Entry point untuk Facebook Mobile Bot
 */

const path = require('path');
const fs = require('fs').promises;

// Ensure required directories exist
async function ensureDirectories() {
  const dirs = ['logs', 'screenshots', 'user-data'];
  
  for (const dir of dirs) {
    try {
      await fs.access(dir);
    } catch {
      await fs.mkdir(dir, { recursive: true });
    }
  }
}

// Main entry point
async function main() {
  try {
    // Ensure directories exist
    await ensureDirectories();
    
    // Load and run CLI
    require('./cli');
    
  } catch (error) {
    console.error('Failed to start application:', error);
    process.exit(1);
  }
}

// Export for programmatic use
module.exports = {
  FacebookBot: require('./core/facebook-bot'),
  BrowserManager: require('./core/browser'),
  devices: require('./config/devices'),
  logger: require('./utils/logger')
};

// Run if called directly
if (require.main === module) {
  main();
}