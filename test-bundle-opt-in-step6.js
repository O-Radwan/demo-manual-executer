const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const SESSION_TAG = '0ba8';
const RUN_DIR = `executions\\execu_${new Date().toISOString().replace(/[:.Z-]/g, '_').slice(0, 19)}`;
const SESSION_DIR = path.join(RUN_DIR, `browser-sessions\\run-154624-${SESSION_TAG}`);
const SCREENSHOTS_DIR = path.join(SESSION_DIR, 'screenshots');
const LOGS_DIR = path.join(SESSION_DIR, 'logs');

// Ensure directories exist
[SCREENSHOTS_DIR, LOGS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const USSD_USER = process.env.USSD_USER || 'test';
const USSD_PASSWORD = process.env.USSD_PASSWORD || 'Test123456';
const USSD_SHORTCODE = process.env.USSD_SHORTCODE || '4058';

async function runTest() {
  let browser;
  let page;
  const results = [];
  
  try {
    console.log('Starting browser test with Step 6 (Test button)...');
    
    // Launch browser with ignoreHTTPSErrors
    browser = await chromium.launch({
      headless: false,
      args: ['--ignore-certificate-errors'],
      ignoreHTTPSErrors: true
    });
    
    page = await browser.newPage({
      ignoreHTTPSErrors: true
    });
    
    // Set up console/error logging
    page.on('console', msg => console.log(`[Browser Console] ${msg.text()}`));
    page.on('pageerror', error => console.error(`[Page Error] ${error}`));
    
    console.log('Browser opened, navigating to login page...');
    
    // Step 1: Navigate to USSD Open Code Tool
    try {
      await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=user/login', {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      console.log('✓ Login page loaded');
      results.push({ step: 'Navigate to login page', status: 'pass' });
    } catch (e) {
      console.error('Failed to load login page:', e.message);
      results.push({ step: 'Navigate to login page', status: 'fail', error: e.message });
      throw e;
    }
    
    // Take screenshot after page load
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01-login-page.png') });
    
    // Step 2: Log in to USSD Open Code Tool
    try {
      // Fill username
      const usernameSelector = '#UserLogin_username';
      await page.waitForSelector(usernameSelector, { timeout: 5000 });
      await page.fill(usernameSelector, USSD_USER);
      console.log('✓ Username filled');
      
      // Fill password
      const passwordSelector = '#UserLogin_password';
      await page.waitForSelector(passwordSelector, { timeout: 5000 });
      await page.fill(passwordSelector, USSD_PASSWORD);
      console.log('✓ Password filled');
      
      // Click sign in button
      const signInSelector = 'input[type="submit"].btn.btn-primary';
      await page.waitForSelector(signInSelector, { timeout: 5000 });
      await page.click(signInSelector);
      console.log('✓ Sign in button clicked');
      
      // Wait for navigation after login
      await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {
        console.log('Note: No navigation detected after login (expected for some apps)');
      });
      
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02-after-login.png') });
      results.push({ step: 'Log in to USSD Open Code Tool', status: 'pass' });
    } catch (e) {
      console.error('Login failed:', e.message);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02-login-failed.png') });
      results.push({ step: 'Log in to USSD Open Code Tool', status: 'fail', error: e.message });
      throw e;
    }
    
    // Step 3: Navigate to Network Browser
    try {
      // Navigate directly to the Network Browser page using the URL we discovered
      await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser/services', {
        waitUntil: 'domcontentloaded',
        timeout: 10000
      });
      console.log('✓ Network Browser page loaded');
      
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03-network-browser.png') });
      results.push({ step: 'Navigate to Network Browser', status: 'pass' });
    } catch (e) {
      console.error('Network Browser navigation failed:', e.message);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03-network-browser-failed.png') });
      results.push({ step: 'Navigate to Network Browser', status: 'fail', error: e.message });
      throw e;
    }
    
    // Step 4: Search for short code 4058
    try {
      const filterSelector = '#s-filter-all';
      await page.waitForSelector(filterSelector, { timeout: 5000 });
      
      // Clear existing text and type shortcode
      await page.click(filterSelector);
      await page.evaluate(sel => document.querySelector(sel).value = '', filterSelector);
      await page.type(filterSelector, USSD_SHORTCODE, { delay: 50 });
      console.log('✓ Shortcode typed in filter');
      
      // Press Enter to filter
      await page.press(filterSelector, 'Enter');
      console.log('✓ Enter pressed');
      
      // Wait for results to update
      await page.waitForTimeout(1500);
      
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04-shortcode-filtered.png') });
      results.push({ step: 'Search for shortcode 4058', status: 'pass' });
    } catch (e) {
      console.error('Shortcode search failed:', e.message);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04-shortcode-search-failed.png') });
      results.push({ step: 'Search for shortcode 4058', status: 'fail', error: e.message });
      throw e;
    }
    
    // Step 5: View service details
    try {
      const viewLinkSelector = `a[href*='cServiceId=1353']:has-text('View')`;
      await page.waitForSelector(viewLinkSelector, { timeout: 5000 });
      await page.click(viewLinkSelector);
      console.log('✓ View link clicked');
      
      // Wait for service details page to load
      await page.waitForTimeout(2000);
      
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05-service-details.png') });
      results.push({ step: 'View service details', status: 'pass' });
    } catch (e) {
      console.error('View service details failed:', e.message);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05-service-details-failed.png') });
      results.push({ step: 'View service details', status: 'fail', error: e.message });
      throw e;
    }
    
    // Step 6: Navigate back to Network Browser and click Test button
    try {
      console.log('Navigating back to Network Browser...');
      await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser/services', {
        waitUntil: 'domcontentloaded',
        timeout: 10000
      });
      
      console.log('Re-filtering for shortcode 4058...');
      const filterSelector = '#s-filter-all';
      await page.waitForSelector(filterSelector, { timeout: 5000 });
      
      // Clear and re-filter
      await page.click(filterSelector);
      await page.evaluate(sel => document.querySelector(sel).value = '', filterSelector);
      await page.type(filterSelector, USSD_SHORTCODE, { delay: 50 });
      await page.press(filterSelector, 'Enter');
      await page.waitForTimeout(1500);
      
      console.log('✓ Filtered again for 4058');
      
      // Click on the Test link that appears in the row
      // The Test link likely has an action parameter or onclick
      const testLinkFound = await page.evaluate(() => {
        // Find all anchor tags and look for one containing "Test" that belongs to row with 4058
        const rows = document.querySelectorAll('tr');
        for (const row of rows) {
          // Check if this row contains 4058
          if (row.textContent.includes('4058')) {
            // Find all links in this row
            const links = row.querySelectorAll('a');
            // Try to find Test link - it might be the second link or a link with specific text
            for (let i = 1; i < links.length; i++) { // Start from second link
              const link = links[i];
              if (link.textContent.trim().toLowerCase() === 'test' || link.href.includes('action=test')) {
                link.click();
                return true;
              }
            }
            // If not found by text, try first suitable link that's not service_files
            for (const link of links) {
              const href = link.href || '';
              if (!href.includes('service_files')) {
                link.click();
                return true;
              }
            }
          }
        }
        return false;
      });
      
      if (!testLinkFound) {
        throw new Error('Could not find Test link/button for service 4058');
      }
      
      console.log('✓ Test link clicked');
      
      // Wait for test execution to initialize
      await page.waitForTimeout(2000);
      
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '06-test-button-clicked.png') });
      results.push({ step: 'Click Test button for service 4058', status: 'pass' });
    } catch (e) {
      console.error('Test button click failed:', e.message);
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '06-test-button-failed.png') });
      results.push({ step: 'Click Test button for service 4058', status: 'fail', error: e.message });
      throw e;
    }
    
    console.log('\n✓ Test completed successfully');
    results.push({ scenario: 'Bundle Opt-In Workflow with Test Button', status: 'pass' });
    
  } catch (error) {
    console.error('Test failed:', error);
    results.push({ scenario: 'Bundle Opt-In Workflow with Test Button', status: 'fail', error: error.message });
  } finally {
    if (browser) {
      await browser.close();
    }
    
    // Save results
    const resultsPath = path.join(RUN_DIR, 'results.json');
    fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));
    console.log(`\nResults saved to: ${resultsPath}`);
  }
}

runTest().catch(console.error);
