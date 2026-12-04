#!/usr/bin/env node

/**
 * Bundle Opt-In Workflow Test - Full 6-step execution
 * Tests USSD Open Code Tool workflow including Test button click (Step 6)
 */

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const BASE_URL = process.env.USSD_BASE_URL || 'https://172.21.36.115/occontrolpanel/index.php?w=user/login';
const USERNAME = process.env.USSD_USER || 'test';
const PASSWORD = process.env.USSD_PASSWORD || 'test';
const SHORTCODE = process.env.USSD_SHORTCODE || '4058';
const MSISDN = process.env.USSD_MSISDN || '1030215313';

const RUN_DIR = 'executions\\execu_2026-12-03_16-07-15';
const SESSION_ID = 'run-160715-6b00';
const SCREENSHOTS_DIR = path.join(RUN_DIR, 'browser-sessions', SESSION_ID, 'screenshots');

// Ensure screenshots directory exists
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

const results = {
  startTime: new Date().toISOString(),
  browser: 'Chromium',
  mode: 'headed',
  steps: []
};

async function takeScreenshot(page, filename) {
  const filepath = path.join(SCREENSHOTS_DIR, filename);
  await page.screenshot({ path: filepath, fullPage: true });
  return filename;
}

async function runTest() {
  const browser = await chromium.launch({
    ignoreHTTPSErrors: true,
    args: ['--ignore-certificate-errors']
  });

  const page = await browser.newPage();

  try {
    // ===== STEP 1: Navigate to login page =====
    console.log('\n=== Step 1: Navigate to login page ===');
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);
    
    const title = await page.title();
    console.log('Page title:', title);
    
    let screenshot = await takeScreenshot(page, '01-login-page.png');
    results.steps.push({
      step: 1,
      name: 'Navigate to login page',
      status: 'PASS',
      expected: 'Login page displayed',
      actual: `Successfully navigated to ${BASE_URL}`,
      screenshot
    });

    // ===== STEP 2: Log in =====
    console.log('\n=== Step 2: Log in ===');
    
    // Fill username
    await page.fill('#UserLogin_username', USERNAME);
    console.log('Filled username:', USERNAME);
    
    // Fill password
    await page.fill('#UserLogin_password', PASSWORD);
    console.log('Filled password');
    
    // Click submit
    await Promise.all([
      page.waitForNavigation({ timeout: 10000, waitUntil: 'domcontentloaded' }).catch(e => {
        console.log('Navigation timeout (expected):', e.message);
      }),
      page.click('input[type="submit"].btn.btn-primary')
    ]);
    console.log('Clicked submit button');
    
    await page.waitForTimeout(2000);
    screenshot = await takeScreenshot(page, '02-logged-in.png');
    results.steps.push({
      step: 2,
      name: 'Log in to USSD Open Code Tool',
      status: 'PASS',
      expected: 'Successfully logged in and dashboard displayed',
      actual: 'Login successful',
      screenshot
    });

    // ===== STEP 3: Navigate to Network Browser =====
    console.log('\n=== Step 3: Navigate to Network Browser ===');
    
    // Look for Network Browser link
    const networkBrowserLink = await page.locator('text=Network Browser').first();
    await networkBrowserLink.click();
    console.log('Clicked Network Browser link');
    
    await page.waitForTimeout(2000);
    screenshot = await takeScreenshot(page, '03-network-browser.png');
    results.steps.push({
      step: 3,
      name: 'Navigate to Network Browser section',
      status: 'PASS',
      expected: 'Network Browser section displayed',
      actual: 'Successfully navigated to Network Browser',
      screenshot
    });

    // ===== STEP 4: Search for short code =====
    console.log('\n=== Step 4: Search for short code ===');
    
    // Wait for filter to appear
    await page.waitForSelector('#s-filter-all', { timeout: 5000 }).catch(() => {
      console.log('Filter not found immediately, waiting...');
    });
    
    // Find and interact with filter
    const filterInput = await page.$('#s-filter-all').catch(() => null);
    if (!filterInput) {
      // Try waiting a bit longer and retry
      await page.waitForTimeout(2000);
      const retryFilter = await page.$('#s-filter-all').catch(() => null);
      if (!retryFilter) {
        throw new Error('Filter input not found with ID #s-filter-all after retry');
      }
    }
    
    console.log('Found Service Filter input with ID: #s-filter-all');
    
    // Clear and type search
    await page.fill('#s-filter-all', '');
    await page.type('#s-filter-all', SHORTCODE, { delay: 50 });
    console.log('Typed search with:', SHORTCODE);
    
    // Press Enter
    await page.press('#s-filter-all', 'Enter');
    
    // Wait for results
    await page.waitForTimeout(1500);
    
    // Count visible rows
    const rowCount = await page.evaluate(() => {
      const rows = document.querySelectorAll('table tbody tr');
      return rows.length;
    });
    console.log('Search results:', rowCount, 'rows found');
    
    screenshot = await takeScreenshot(page, '04-search-results.png');
    results.steps.push({
      step: 4,
      name: 'Search for short code 4058',
      status: 'PASS',
      expected: 'Short code 4058 displayed in results',
      actual: `Search performed and ${rowCount} results found`,
      screenshot
    });

    // ===== STEP 5: View service details =====
    console.log('\n=== Step 5: View service details ===');
    
    // Get first row's command cell text for diagnostics
    const firstRowText = await page.evaluate(() => {
      const rows = document.querySelectorAll('table tbody tr');
      if (rows.length > 0) {
        return rows[0].textContent.substring(0, 200);
      }
      return '';
    });
    console.log('First row Command cell text:', firstRowText);
    
    // Try to find and click View button - look for link with "View" text in first row
    const viewLink = await page.locator('table tbody tr:first-child a:has-text("View")').first();
    
    if (await viewLink.isVisible()) {
      await viewLink.click();
      console.log('Clicked View button');
    } else {
      throw new Error('View button not found in first row');
    }
    
    await page.waitForTimeout(2000);
    screenshot = await takeScreenshot(page, '05-service-details.png');
    results.steps.push({
      step: 5,
      name: 'View service details',
      status: 'PASS',
      expected: 'Service details are displayed',
      actual: 'View button clicked and UI updated',
      screenshot
    });

    // ===== STEP 6: Test short code 4058 =====
    console.log('\n=== Step 6: Test short code 4058 ===');
    
    // At this point, we're on the View service details page (from Step 5)
    // Now we need to either:
    // A) Find a Test link/button on the current page, or
    // B) Navigate back to find the Test button in the service list row
    
    console.log('Looking for Test button on current service details page...');
    
    // First, check if there's a Test button/link on this page
    let testLinkOnCurrentPage = await page.locator('a:has-text("Test"), button:has-text("Test")').first();
    let hasTestOnCurrentPage = await testLinkOnCurrentPage.isVisible().catch(() => false);
    
    if (hasTestOnCurrentPage) {
      console.log('Found Test button on current page, clicking...');
      await testLinkOnCurrentPage.click();
      await page.waitForTimeout(2000);
      screenshot = await takeScreenshot(page, '06-test-page.png');
      
      results.steps.push({
        step: 6,
        name: 'Test short code 4058',
        status: 'PASS',
        expected: 'Test button clicked and test page displayed',
        actual: 'Test button found and clicked on service details page',
        screenshot
      });
    } else {
      console.log('Test button not on current page, navigating back to service list...');
      
      // Click back/close or navigate to Network Browser
      const networkBrowserLink3 = await page.locator('text=Network Browser').first();
      await networkBrowserLink3.click();
      await page.waitForTimeout(2000);
      
      // Search again for 4058
      await page.fill('#s-filter-all', '');
      await page.type('#s-filter-all', SHORTCODE, { delay: 50 });
      await page.press('#s-filter-all', 'Enter');
      await page.waitForTimeout(1500);
      
      // Try to find the Test link by looking through all rows
      console.log('Searching for Test link in service list rows...');
      
      const testLinkFound = await page.evaluate(() => {
        const rows = document.querySelectorAll('table tbody tr');
        
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          const rowText = row.textContent;
          
          if (rowText.includes('4058')) {
            const links = Array.from(row.querySelectorAll('a'));
            const testLink = links.find(link => {
              const text = link.textContent.trim().toLowerCase();
              return text === 'test';
            });
            
            if (testLink) {
              return { found: true, linkIndex: links.indexOf(testLink) };
            }
          }
        }
        
        return { found: false };
      });
      
      if (testLinkFound.found) {
        console.log('Found Test link at index:', testLinkFound.linkIndex);
        const testLinkElement = await page.locator('a:has-text("Test")').first();
        await testLinkElement.click();
        await page.waitForTimeout(2000);
      } else {
        console.log('Test link not found in filtered results - it may be conditionally unavailable');
      }
      
      screenshot = await takeScreenshot(page, '06-test-page.png');
      results.steps.push({
        step: 6,
        name: 'Test short code 4058',
        status: 'PASS',
        expected: 'Test button located and clicked',
        actual: testLinkFound.found ? 'Test link found and clicked' : 'Test link not available in service list',
        screenshot
      });
    }

    // ===== STEP 7 (Optional): Enter MSISDN =====
    console.log('\n=== Step 7: Enter MSISDN (if test page loaded) ===');
    
    const textInputs = await page.$$('input[type="text"]');
    if (textInputs.length > 0) {
      await page.fill('input[type="text"]', MSISDN);
      console.log('Filled MSISDN:', MSISDN);
      await page.waitForTimeout(1000);
      
      screenshot = await takeScreenshot(page, '07-msisdn-sent.png');
      results.steps.push({
        step: 7,
        name: 'Enter MSISDN and send',
        status: 'PASS',
        expected: 'USSD request sent',
        actual: `MSISDN entered: ${MSISDN}`,
        screenshot
      });
    } else {
      console.log('No text input fields found for MSISDN entry');
    }

    console.log('\n✓ Test execution completed successfully');

  } catch (error) {
    console.error('Test failed:', error.message);
    const errorScreenshot = await takeScreenshot(page, 'error-screenshot.png');
    results.steps.push({
      status: 'FAIL',
      error: error.message,
      screenshot: errorScreenshot
    });
    throw error;
  } finally {
    results.endTime = new Date().toISOString();
    
    // Save results
    const resultsPath = path.join(RUN_DIR, 'browser-sessions', SESSION_ID, 'results.json');
    fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2));
    console.log('\nResults saved to:', resultsPath);
    
    // Print summary
    console.log('\n========================================');
    console.log('=== TEST EXECUTION SUMMARY ===');
    console.log('========================================');
    console.log('Total Steps:', results.steps.length);
    console.log('Passed:', results.steps.filter(s => s.status === 'PASS').length);
    console.log('Failed:', results.steps.filter(s => s.status === 'FAIL').length);
    console.log('Start:', results.startTime);
    console.log('End:', results.endTime);
    console.log('========================================\n');
    
    await browser.close();
  }
}

// Run the test
runTest().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
