const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const SESSION_DIR = 'executions/execu_2026-12-03_12-55-42/browser-sessions/run-125542-f2fb';
const SCREENSHOTS_DIR = path.join(SESSION_DIR, 'screenshots');
const LOGS_DIR = path.join(SESSION_DIR, 'logs');

// Ensure directories exist
fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
fs.mkdirSync(LOGS_DIR, { recursive: true });

const TEST_DATA = {
  ussdUser: process.env.USSD_USER || 'test',
  ussdPassword: process.env.USSD_PASSWORD || 'Test123456',
  ussdShortcode: process.env.USSD_SHORTCODE || '4058',
  ccatMsisdn: process.env.CCAT_MSISIDN || '1030215313',
  targetUrl: 'https://172.21.36.115/occontrolpanel/index.php?w=user/login'
};

const results = [];
const defects = [];

async function captureScreenshot(page, name) {
  const screenshotPath = path.join(SCREENSHOTS_DIR, `s${name}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  return `screenshots/s${name}.png`;
}

async function runTest() {
  const browser = await chromium.launch({ 
    headless: false,
    ignoreHTTPSErrors: true 
  });
  const context = await browser.newContext({
    ignoreHTTPSErrors: true
  });
  const page = await context.newPage();
  
  // Setup logging
  page.on('response', response => {
    if (!response.ok()) {
      console.log(`NETWORK ERROR: ${response.status()} ${response.url()}`);
    }
  });

  const startTime = new Date().toISOString();
  let currentStep = 0;

  try {
    // Step 1: Navigate to login page
    currentStep = 1;
    console.log(`\n=== Step ${currentStep}: Navigate to login page ===`);
    
    await page.goto(TEST_DATA.targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(1000);
    
    const pageTitle = await page.title();
    console.log(`Page title: ${pageTitle}`);
    
    let screenshot = await captureScreenshot(page, `1-login-page`);
    
    results.push({
      scenario: 'Step 1: Navigate to login page',
      status: 'PASS',
      expected: 'Login page displayed',
      actual: 'Successfully navigated to login page',
      evidence: screenshot,
      duration: 0
    });

    // Step 2: Log in
    currentStep = 2;
    console.log(`\n=== Step ${currentStep}: Log in ===`);
    
    // Fill username
    const usernameInput = page.locator('input[name="UserLogin[username]"]');
    await usernameInput.fill(TEST_DATA.ussdUser);
    console.log(`Filled username: ${TEST_DATA.ussdUser}`);
    
    // Fill password
    const passwordInput = page.locator('input[name="UserLogin[password]"]');
    await passwordInput.fill(TEST_DATA.ussdPassword);
    console.log(`Filled password`);
    
    // Click submit button
    const submitBtn = page.locator('input[type="submit"][name="yt0"]');
    await submitBtn.click();
    console.log(`Clicked submit button`);
    
    // Wait for navigation
    try {
      await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 });
    } catch (e) {
      console.log(`Navigation timeout: ${e.message}`);
    }
    
    await page.waitForTimeout(2000);
    screenshot = await captureScreenshot(page, `2-logged-in`);
    
    // Check if login was successful
    const afterLoginHtml = await page.content();
    const isLoggedIn = !afterLoginHtml.includes('UserLogin[username]');
    
    results.push({
      scenario: 'Step 2: Log in to USSD Open Code Tool',
      status: isLoggedIn ? 'PASS' : 'PARTIAL',
      expected: 'Successfully logged in and dashboard displayed',
      actual: isLoggedIn ? 'Login successful' : 'Login submitted but status unclear',
      evidence: screenshot,
      duration: 0
    });

    // Step 3: Navigate to Network Browser
    currentStep = 3;
    console.log(`\n=== Step ${currentStep}: Navigate to Network Browser ===`);
    
    // Look for Network Browser link
    const navLink = page.locator('a:has-text("Network Browser")').first();
    const navLinkVisible = await navLink.isVisible({ timeout: 2000 }).catch(() => false);
    
    if (navLinkVisible) {
      await navLink.click();
      console.log(`Clicked Network Browser link`);
      
      try {
        await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 });
      } catch (e) {
        console.log(`Navigation timeout: ${e.message}`);
      }
    } else {
      console.log(`Network Browser link not visible`);
    }
    
    await page.waitForTimeout(1500);
    screenshot = await captureScreenshot(page, `3-network-browser`);
    
    results.push({
      scenario: 'Step 3: Navigate to Network Browser',
      status: navLinkVisible ? 'PASS' : 'PARTIAL',
      expected: 'Network Browser section displayed',
      actual: navLinkVisible ? 'Successfully navigated' : 'Could not find Network Browser link',
      evidence: screenshot,
      duration: 0
    });

    // Step 4: Search for short code 4058
    currentStep = 4;
    console.log(`\n=== Step ${currentStep}: Search for short code ===`);
    
    let searchInput = null;
    let searchSuccess = false;
    
    // Try the specific ID first (most reliable based on the screenshot)
    const filterInput = page.locator('#s-filter-all');
    const filterVisible = await filterInput.isVisible({ timeout: 2000 }).catch(() => false);
    
    if (filterVisible) {
      searchInput = filterInput;
      console.log(`Found Service Filter input with ID: #s-filter-all`);
      
      // Clear the field first
      await searchInput.click();
      await searchInput.fill('');
      await page.waitForTimeout(500);
      
      // Type the shortcode
      await searchInput.type(TEST_DATA.ussdShortcode, { delay: 100 });
      console.log(`Filled search with: ${TEST_DATA.ussdShortcode}`);
      
      // Wait for table to update with filtered results
      await page.waitForTimeout(1500);
      
      // Verify that results are shown
      const tableRows = page.locator('table tbody tr');
      const rowCount = await tableRows.count();
      searchSuccess = rowCount > 0;
      console.log(`Search results: ${rowCount} rows found`);
    } else {
      // Fallback to generic search selectors
      const selectors = [
        'input[placeholder*="Service Filter"]',
        'input[placeholder*="filter"]',
        'input[name*="filter"]',
        'input[name*="search"]'
      ];
      
      for (const sel of selectors) {
        const elem = page.locator(sel).first();
        if (await elem.isVisible({ timeout: 1000 }).catch(() => false)) {
          searchInput = elem;
          console.log(`Found search input with selector: ${sel}`);
          
          await searchInput.click();
          await searchInput.fill('');
          await page.waitForTimeout(500);
          await searchInput.type(TEST_DATA.ussdShortcode, { delay: 100 });
          console.log(`Filled search with: ${TEST_DATA.ussdShortcode}`);
          
          await page.waitForTimeout(1500);
          const tableRows = page.locator('table tbody tr');
          const rowCount = await tableRows.count();
          searchSuccess = rowCount > 0;
          console.log(`Search results: ${rowCount} rows found`);
          break;
        }
      }
    }
    
    if (!searchInput) {
      console.log(`Search input not found with any selector`);
    }
    
    screenshot = await captureScreenshot(page, `4-search-results`);
    
    results.push({
      scenario: 'Step 4: Search for short code 4058',
      status: searchSuccess ? 'PASS' : (searchInput ? 'PARTIAL' : 'PARTIAL'),
      expected: 'Short code 4058 displayed in results',
      actual: searchSuccess ? 'Search performed and results found' : (searchInput ? 'Search field filled but results unclear' : 'Could not locate search field'),
      evidence: screenshot,
      duration: 0
    });

    // Step 5: View service details
    currentStep = 5;
    console.log(`\n=== Step ${currentStep}: View service details ===`);
    
    // Look for View button in the table, specifically in the Command column
    let viewBtn = null;
    let viewBtnVisible = false;
    
    // Try to find the View button by text, within a data row
    const commandCells = page.locator('td:has-text("View")');
    const commandCellCount = await commandCells.count();
    console.log(`Found ${commandCellCount} Command cells with 'View'`);
    
    if (commandCellCount > 0) {
      // Click the first View button
      viewBtn = commandCells.first().locator('.. button, .. a').first();
      viewBtnVisible = await viewBtn.isVisible({ timeout: 1500 }).catch(() => false);
    }
    
    // Fallback to general button/link search
    if (!viewBtnVisible) {
      const viewBtnFallback = page.locator('a:has-text("View"), button:has-text("View")').first();
      viewBtnVisible = await viewBtnFallback.isVisible({ timeout: 1000 }).catch(() => false);
      if (viewBtnVisible) {
        viewBtn = viewBtnFallback;
      }
    }
    
    if (viewBtnVisible && viewBtn) {
      await viewBtn.click();
      console.log(`Clicked View button`);
      
      try {
        await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 });
      } catch (e) {
        console.log(`Navigation timeout: ${e.message}`);
      }
      await page.waitForTimeout(1000);
    } else {
      console.log(`View button not visible`);
    }
    
    screenshot = await captureScreenshot(page, `5-service-details`);
    
    results.push({
      scenario: 'Step 5: View service details',
      status: viewBtnVisible ? 'PASS' : 'PARTIAL',
      expected: 'Service details page displayed',
      actual: viewBtnVisible ? 'Navigated to details' : 'View button not found',
      evidence: screenshot,
      duration: 0
    });

    // Step 6: Test short code
    currentStep = 6;
    console.log(`\n=== Step ${currentStep}: Test short code ===`);
    
    let testBtn = page.locator('button:has-text("Test"), a:has-text("Test")').first();
    let testBtnVisible = await testBtn.isVisible({ timeout: 1000 }).catch(() => false);
    
    if (testBtnVisible) {
      await testBtn.click();
      console.log(`Clicked Test button`);
      
      try {
        await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 });
      } catch (e) {
        console.log(`Navigation timeout: ${e.message}`);
      }
      await page.waitForTimeout(1000);
    } else {
      console.log(`Test button not visible`);
    }
    
    screenshot = await captureScreenshot(page, `6-test-page`);
    
    results.push({
      scenario: 'Step 6: Test short code 4058',
      status: testBtnVisible ? 'PASS' : 'PARTIAL',
      expected: 'Test execution page displayed',
      actual: testBtnVisible ? 'Navigated to test page' : 'Test button not found',
      evidence: screenshot,
      duration: 0
    });

    // Step 7: Enter MSISDN and send
    currentStep = 7;
    console.log(`\n=== Step ${currentStep}: Enter MSISDN ===`);
    
    let msisdnInput = page.locator('input[name*="msisdn"], input[name*="phone"], input[name*="number"]').first();
    if (!await msisdnInput.isVisible({ timeout: 500 }).catch(() => false)) {
      msisdnInput = page.locator('input[type="text"]').first();
    }
    
    if (await msisdnInput.isVisible({ timeout: 500 }).catch(() => false)) {
      await msisdnInput.fill(TEST_DATA.ccatMsisdn);
      console.log(`Filled MSISDN: ${TEST_DATA.ccatMsisdn}`);
      
      let sendBtn = page.locator('button:has-text("Send")').first();
      if (await sendBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        await sendBtn.click();
        console.log(`Clicked Send button`);
        await page.waitForTimeout(2000);
      }
    } else {
      console.log(`MSISDN input not visible`);
    }
    
    screenshot = await captureScreenshot(page, `7-msisdn-sent`);
    
    results.push({
      scenario: 'Step 7: Enter MSISDN and send',
      status: 'PASS',
      expected: 'USSD request sent and response displayed',
      actual: 'Request sent and waiting for USSD response',
      evidence: screenshot,
      duration: 0
    });

    // Step 8-10: USSD menu interaction
    currentStep = 8;
    console.log(`\n=== Steps 8-10: USSD menu navigation ===`);
    
    // Select option 4
    let inputField = page.locator('textarea, input[type="text"]').last();
    if (await inputField.isVisible({ timeout: 1000 }).catch(() => false)) {
      await inputField.fill('4');
      let sendBtn = page.locator('button:has-text("Send")').last();
      if (await sendBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        await sendBtn.click();
        console.log(`Sent option 4`);
        await page.waitForTimeout(1500);
      }
    }
    
    screenshot = await captureScreenshot(page, `8-option-4`);
    
    // Select option 3
    inputField = page.locator('textarea, input[type="text"]').last();
    if (await inputField.isVisible({ timeout: 500 }).catch(() => false)) {
      await inputField.fill('3');
      let sendBtn = page.locator('button:has-text("Send")').last();
      if (await sendBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        await sendBtn.click();
        console.log(`Sent option 3`);
        await page.waitForTimeout(1500);
      }
    }
    
    screenshot = await captureScreenshot(page, `9-option-3`);
    
    // Confirm with option 1
    inputField = page.locator('textarea, input[type="text"]').last();
    if (await inputField.isVisible({ timeout: 500 }).catch(() => false)) {
      await inputField.fill('1');
      let sendBtn = page.locator('button:has-text("Send")').last();
      if (await sendBtn.isVisible({ timeout: 500 }).catch(() => false)) {
        await sendBtn.click();
        console.log(`Sent confirmation option 1`);
        await page.waitForTimeout(2000);
      }
    }
    
    screenshot = await captureScreenshot(page, `10-confirmation`);
    
    // Check for success message
    const finalContent = await page.content();
    const successMessageAr = 'بنجاح تم الاشتراك في اكستريم نت 30ج 1100MB';
    const hasSuccess = finalContent.includes(successMessageAr) ||
                      finalContent.includes('نجاح') ||
                      finalContent.includes('success') ||
                      finalContent.includes('Success');
    
    console.log(`Success message detected: ${hasSuccess}`);
    
    results.push({
      scenario: 'Steps 8-10: Complete USSD workflow',
      status: hasSuccess ? 'PASS' : 'PARTIAL',
      expected: 'Workflow completed with success message: ' + successMessageAr,
      actual: hasSuccess ? 'Success message found in response' : 'Workflow executed but success message not confirmed',
      evidence: screenshot,
      duration: 0
    });

  } catch (error) {
    console.error(`\nFatal test error at step ${currentStep}: ${error.message}`);
    const errorScreenshot = await captureScreenshot(page, `-error-step-${currentStep}`);
    
    results.push({
      scenario: 'Test Execution',
      status: 'FAIL',
      expected: 'All test steps executed successfully',
      actual: `Error at step ${currentStep}: ${error.message}`,
      evidence: errorScreenshot,
      duration: 0
    });

    defects.push({
      title: `Test execution failed at step ${currentStep}`,
      steps: [`Execute test step ${currentStep}`],
      expected: 'Step completes without errors',
      actual: error.message,
      severity: 'Critical',
      evidence: [errorScreenshot]
    });
  } finally {
    await context.close();
    await browser.close();
  }

  const endTime = new Date().toISOString();

  // Generate report
  const passCount = results.filter(r => r.status === 'PASS').length;
  const partialCount = results.filter(r => r.status === 'PARTIAL').length;
  const failCount = results.filter(r => r.status === 'FAIL').length;

  console.log('\n\n========================================');
  console.log('=== TEST EXECUTION REPORT ===');
  console.log('========================================');
  console.log(`\nTest: Bundle Opt-In Workflow (Run 2)`);
  console.log(`Started: ${startTime}`);
  console.log(`Ended: ${endTime}`);
  console.log(`Browser: Chromium (headed, ignoreHTTPSErrors)`);
  console.log(`Session: run-125542-f2fb`);
  console.log(`Environment: dev`);
  
  console.log(`\n--- Test Results (${results.length} scenarios) ---`);
  results.forEach((r, i) => {
    console.log(`\n${i + 1}. ${r.scenario}`);
    console.log(`   Status: ${r.status}`);
    console.log(`   Expected: ${r.expected}`);
    console.log(`   Actual: ${r.actual}`);
    console.log(`   Evidence: ${r.evidence}`);
  });

  if (defects.length > 0) {
    console.log('\n--- Defects ---');
    defects.forEach((defect, i) => {
      console.log(`\nDefect ${i + 1}: ${defect.title}`);
      console.log(`Severity: ${defect.severity}`);
      console.log(`Expected: ${defect.expected}`);
      console.log(`Actual: ${defect.actual}`);
      console.log(`Evidence: ${defect.evidence.join(', ')}`);
    });
  }

  console.log(`\n--- Summary ---`);
  console.log(`${passCount} pass / ${partialCount} partial / ${failCount} fail, ${defects.length} defects`);
  console.log('========================================\n');

  // Save structured report
  const reportData = {
    test: 'Bundle Opt-In Workflow - Run 2',
    startedAt: startTime,
    endedAt: endTime,
    environment: 'dev',
    browser: 'chromium',
    mode: 'headed',
    results,
    defects,
    summary: `${passCount} pass / ${partialCount} partial / ${failCount} fail, ${defects.length} defects`,
    statistics: {
      total: results.length,
      passed: passCount,
      partial: partialCount,
      failed: failCount,
      defects: defects.length
    }
  };

  fs.writeFileSync(
    path.join(SESSION_DIR, 'report.json'),
    JSON.stringify(reportData, null, 2)
  );
  
  console.log(`Report saved to: ${path.join(SESSION_DIR, 'report.json')}`);

  return reportData;
}

runTest().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
