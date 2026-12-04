/**
 * Browser Test Helper Module
 * Provides centralized Playwright browser setup with global SSL/TLS certificate handling
 * configured from project.json
 */

const { chromium, firefox, webkit } = require('playwright');
const fs = require('fs');
const path = require('path');

class BrowserTestHelper {
  constructor(projectRoot = '.') {
    this.projectRoot = projectRoot;
    this.projectConfig = this.loadProjectConfig();
    this.browser = null;
    this.context = null;
    this.page = null;
  }

  loadProjectConfig() {
    const configPath = path.join(this.projectRoot, 'config', 'project.json');
    if (!fs.existsSync(configPath)) {
      console.warn('No project.json found, using defaults');
      return { playwright: { browser: 'chromium', mode: 'headless' } };
    }
    return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  }

  getPlaywrightConfig() {
    const defaults = {
      browser: 'chromium',
      mode: 'headless',
      persistent: false,
      ignoreHTTPSErrors: true,
      launchArgs: ['--ignore-certificate-errors']
    };
    
    return {
      ...defaults,
      ...this.projectConfig.playwright
    };
  }

  async launchBrowser() {
    const config = this.getPlaywrightConfig();
    
    // Select browser based on configuration
    let BrowserType;
    switch (config.browser) {
      case 'firefox':
        BrowserType = firefox;
        break;
      case 'webkit':
        BrowserType = webkit;
        break;
      case 'chromium':
      default:
        BrowserType = chromium;
        break;
    }

    // Build launch options
    const launchOptions = {
      headless: config.mode === 'headless',
      ignoreHTTPSErrors: config.ignoreHTTPSErrors,
      args: config.launchArgs || []
    };

    this.browser = await BrowserType.launch(launchOptions);
    return this.browser;
  }

  async createContext(options = {}) {
    if (!this.browser) {
      await this.launchBrowser();
    }

    const config = this.getPlaywrightConfig();
    const contextOptions = {
      ignoreHTTPSErrors: config.ignoreHTTPSErrors,
      ...options
    };

    this.context = await this.browser.newContext(contextOptions);
    return this.context;
  }

  async createPage() {
    if (!this.context) {
      await this.createContext();
    }

    this.page = await this.context.newPage();
    return this.page;
  }

  async initialize() {
    if (!this.page) {
      await this.createPage();
    }
    return this.page;
  }

  async close() {
    if (this.page) {
      await this.page.close();
    }
    if (this.context) {
      await this.context.close();
    }
    if (this.browser) {
      await this.browser.close();
    }
  }

  getPage() {
    return this.page;
  }

  getBrowser() {
    return this.browser;
  }

  getContext() {
    return this.context;
  }

  getConfig() {
    return this.getPlaywrightConfig();
  }
}

module.exports = BrowserTestHelper;
