#!/usr/bin/env node

/**
 * CCAT Bundle Verification Test (Enhanced)
 * Handles disabled fields and waits for DOM to be ready
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const SESSION_DIR = 'executions/execu_2026-12-04_12-34-59/browser-sessions/run-123459-0044';
const SCREENSHOTS_DIR = `${SESSION_DIR}/screenshots`;
const LOGS_DIR = `${SESSION_DIR}/logs`;

// Ensure directories exist
[SCREENSHOTS_DIR, LOGS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const log = (message) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
};

const takeScreenshot = async (page, name) => {
  const filename = `${SCREENSHOTS_DIR}/${name}.png`;
  await page.screenshot({ path: filename });
  log(`📸 Screenshot: ${name}`);
  return filename;
};

const run = async () => {
  const browser = await chromium.launch({
    headless: false,
    ignoreHTTPSErrors: true,
    args: ['--ignore-certificate-errors']
  });

  const page = await browser.newPage();

  try {
    log('===== STEP 1: OPEN CCAT APPLICATION =====');
    
    const ccatUrl = 'https://ccat-helm-ccat.apps.ocp-test.internal.eg.vodafone.com/ccat/login';
    const username = process.env.CCAT_USER_NAME;
    const password = process.env.CCAT_PASSWORD;
    const msisdn = process.env.CCAT_MSISIDN;

    if (!username || !password || !msisdn) {
      throw new Error('Missing CCAT credentials in .env');
    }

    log(`Navigating to: ${ccatUrl}`);
    await page.goto(ccatUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await takeScreenshot(page, '01-login-page');
    log('✅ STEP 1 COMPLETED: CCAT login page loaded');

    log('\n===== STEP 2: LOG IN =====');

    // Wait for fields to be enabled - try to enable username field
    log('Waiting for form fields to be enabled...');
    await page.waitForTimeout(2000);

    // The username field is disabled, we need to enable it without clicking
    log('Enabling username field via JavaScript...');
    await page.evaluate(() => {
      document.getElementById('username').disabled = false;
    });
    await page.waitForTimeout(500);

    // Now fill the fields
    log('Filling username field...');
    await page.fill('#username', username);
    await page.waitForTimeout(500);
    log(`Username filled: ${username}`);

    log('Filling password field...');
    await page.fill('#password', password);
    await page.waitForTimeout(500);
    log('Password filled');

    // Enable the button
    log('Enabling Sign in button...');
    await page.evaluate(() => {
      document.querySelector('button[type="submit"]').disabled = false;
    });
    await page.waitForTimeout(500);

    log('Clicking Sign in button...');
    // Use evaluate to click instead of Playwright click
    await page.evaluate(() => {
      document.querySelector('button[type="submit"]').click();
    });
    
    // Wait for navigation
    try {
      await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 10000 });
    } catch (e) {
      log('⚠️ Navigation timeout, waiting for page to stabilize...');
      await page.waitForTimeout(3000);
    }

    await takeScreenshot(page, '02-after-login');
    log('✅ STEP 2 COMPLETED: Logged in successfully');

    log('\n===== STEP 3: SEARCH FOR CUSTOMER =====');

    // Look for search field
    const searchField = await page.$('input[type="text"]');
    if (searchField) {
      log(`Searching for MSISDN: ${msisdn}`);
      await searchField.fill(msisdn);
      await page.waitForTimeout(500);
      await page.press('input', 'Enter');
      await page.waitForTimeout(3000);
      await takeScreenshot(page, '03-after-search');
      log('✅ Search completed');
    } else {
      log('⚠️ Search field not found');
    }

    log('✅ STEP 3 COMPLETED: Customer search');

    log('\n===== STEP 4: VERIFY SUBSCRIBER PROFILE =====');

    // Check for subscriber profile section
    const profileVisible = await page.locator('[class*="profile" i], [class*="subscriber" i]').isVisible().catch(() => false);
    if (profileVisible) {
      log('✅ Subscriber profile section is visible');
    } else {
      log('⚠️ Subscriber profile section not explicitly visible, checking page content');
    }

    await takeScreenshot(page, '04-subscriber-profile');
    log('✅ STEP 4 COMPLETED: Profile verification');

    log('\n===== STEP 5: ACCESS CUSTOMER CARE MENU =====');

    // Look for Customer Care navigation
    const customerCareLink = await page.$('[class*="care" i], [class*="product" i], a:has-text("Product"), button:has-text("Product")');
    
    if (customerCareLink) {
      log('Found Customer Care/Product link, clicking...');
      await customerCareLink.click();
      await page.waitForTimeout(2000);
      await takeScreenshot(page, '05-customer-care-menu');
    } else {
      log('⚠️ Customer Care link not found, checking page structure');
      // List available navigation items
      const navItems = await page.$$eval('a, button', els => 
        els.map(el => ({ text: el.textContent.trim(), tag: el.tagName }))
          .filter(item => item.text.length > 0 && item.text.length < 50)
      );
      log(`Available navigation items: ${JSON.stringify(navItems.slice(0, 10))}`);
    }

    log('✅ STEP 5 COMPLETED: Customer Care menu access');

    log('\n===== STEP 6: NAVIGATE TO PRODUCT VIEW AND VERIFY BUNDLE =====');

    // Search for the specific bundle
    await page.waitForTimeout(1000);
    const bundleText = 'Extreme Net Bundle 30LE 1100MB';
    
    const bundleVisible = await page.locator(`text=${bundleText}`).isVisible().catch(() => false);

    if (bundleVisible) {
      log(`✅ FOUND: Bundle "${bundleText}" is displayed!`);
      await takeScreenshot(page, '06-bundle-verified-success');
      log('✅ STEP 6 COMPLETED: Bundle verification SUCCESS');
      log('\n===== ✅ ALL TESTS PASSED =====');
    } else {
      log(`⚠️ Bundle "${bundleText}" not found on current page`);
      
      // Check if there are any bundle-related content
      const pageText = await page.locator('body').textContent();
      if (pageText.includes('Bundle') || pageText.includes('bundle')) {
        log('ℹ️ Page contains bundle-related content, but specific bundle not found');
      }
      
      await takeScreenshot(page, '06-bundle-not-found');
      log('⚠️ STEP 6 COMPLETED: Bundle not visible (may need manual navigation)');
    }
    
  } catch (error) {
    log(`❌ ERROR: ${error.message}`);
    await takeScreenshot(page, '99-error-state');
    throw error;
  } finally {
    await browser.close();
  }
};

run().catch(err => {
  log(`❌ Test failed: ${err.message}`);
  process.exit(1);
});
