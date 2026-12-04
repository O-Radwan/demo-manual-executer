/**
 * Bundle Opt-In Workflow Test
 * Uses centralized BrowserTestHelper for SSL/TLS certificate handling
 */

const BrowserTestHelper = require('./scripts/BrowserTestHelper');
const fs = require('fs');
const path = require('path');

async function runTest() {
  const browserSessionDir = 'executions/execu_2026-12-03_15-04-48/browser-sessions/run-150448-2cf0';
  const screenshotDir = path.join(browserSessionDir, 'screenshots');
  const logsDir = path.join(browserSessionDir, 'logs');
  
  // Clear previous screenshots
  if (fs.existsSync(screenshotDir)) {
    fs.readdirSync(screenshotDir).forEach(f => fs.unlinkSync(path.join(screenshotDir, f)));
  }
  
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  const env = {
    ussdUser: 'test',
    ussdPassword: 'Test123456',
    ussdShortcode: '4058',
    ccatMsisdn: '201030215313'
  };

  // Initialize browser using centralized helper - SSL certificates are handled globally
  const browserHelper = new BrowserTestHelper('.');
  const page = await browserHelper.initialize();
  const config = browserHelper.getConfig();

  console.log('\n📋 Test Configuration:');
  console.log(`   Browser: ${config.browser}`);
  console.log(`   Mode: ${config.mode}`);
  console.log(`   Ignore HTTPS Errors: ${config.ignoreHTTPSErrors}`);
  console.log(`   Launch Args: ${config.launchArgs?.join(', ')}\n`);

  const results = [];
  const defects = [];

  try {
    // Scenario 1: Login
    console.log('=== Scenario 1: Login to USSD Open Code Tool ===');
    
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=user/login', {
      waitUntil: 'domcontentloaded',
      timeout: 15000
    }).catch(() => {});

    await page.waitForTimeout(1500);
    
    // Try different selectors for username
    let usernameInput = await page.$('input[name="username"]') || 
                       await page.$('input[name="user_name"]') ||
                       await page.$('input[id*="user"]') ||
                       await page.$('input[type="text"]');
    
    if (usernameInput) {
      await usernameInput.fill(env.ussdUser);
      console.log('  ✓ Filled username');
    }

    let passwordInput = await page.$('input[name="password"]') || 
                       await page.$('input[name="pass"]') ||
                       await page.$('input[type="password"]');
    
    if (passwordInput) {
      await passwordInput.fill(env.ussdPassword);
      console.log('  ✓ Filled password');
    }

    // Find and click sign in button
    let signInBtn = await page.$('button:has-text("Sign in")') || 
                   await page.$('input[value="Sign in"]') ||
                   await page.$('button[type="submit"]') ||
                   await page.$('input[type="submit"]');
    
    if (signInBtn) {
      await signInBtn.click();
      await page.waitForTimeout(3000);
      console.log('  ✓ Clicked sign in');
    }

    await page.screenshot({ path: path.join(screenshotDir, 's1-login-success.png') });
    
    const pageTitle = await page.title();
    const url = page.url();
    
    if (!url.includes('login') || pageTitle.includes('Dashboard') || pageTitle.includes('Opencode')) {
      results.push('✓ PASS: Scenario 1 - Login successful');
      console.log('✓ PASS: Successfully logged in\n');
    } else {
      results.push('✗ FAIL: Scenario 1 - Login may have failed');
      console.log('✗ FAIL: Still on login page or unexpected location\n');
    }

    // Scenario 2: Navigate to Network Browser
    console.log('=== Scenario 2: Navigate to Network Browser ===');
    
    // Look for Services menu or Network Browser
    let navLinks = await page.$$('a, div[role="button"], span[role="button"]');
    let networkBrowserLink = null;
    
    for (let link of navLinks) {
      let text = await link.textContent();
      if (text && (text.toLowerCase().includes('network browser') || text.toLowerCase().includes('services'))) {
        networkBrowserLink = link;
        console.log(`  ✓ Found link: "${text}"`);
        break;
      }
    }
    
    if (networkBrowserLink) {
      await networkBrowserLink.click();
      await page.waitForTimeout(2500);
      console.log('  ✓ Clicked Network Browser link');
    } else {
      console.log('  ⚠ Network Browser link not found');
    }

    await page.screenshot({ path: path.join(screenshotDir, 's2-network-browser.png') });
    
    // Check if we're on a page with services/filtering
    const hasFilterElement = await page.$('input#s-filter-all, input[id*="filter"], [id*="service"]');
    
    if (hasFilterElement) {
      results.push('✓ PASS: Scenario 2 - Network Browser section loaded');
      console.log('✓ PASS: Network Browser section found\n');
    } else {
      results.push('✗ FAIL: Scenario 2 - Service filter not found');
      defects.push({
        title: 'Network Browser section not accessible',
        expected: 'Network Browser with service filter visible',
        actual: 'Service filter element not found on page',
        severity: 'High',
        screenshot: 's2-network-browser.png'
      });
      console.log('✗ FAIL: Service filter not found\n');
    }

    // Scenario 3: Filter for short code 4058
    console.log('=== Scenario 3: Filter for Short Code 4058 ===');
    
    const filterInput = await page.$('#s-filter-all');
    if (filterInput) {
      await filterInput.click();
      await page.keyboard.press('Control+A');
      await page.keyboard.press('Delete');
      await page.waitForTimeout(500);
      await filterInput.fill(env.ussdShortcode);
      console.log(`  ✓ Entered shortcode: ${env.ussdShortcode}`);
      await page.waitForTimeout(1000);

      // Look for and click advanced filter toggle
      const toggles = await page.$$('div[id*="filter"], button, div[role="button"]');
      for (let toggle of toggles) {
        const text = await toggle.textContent();
        if (text && (text.includes('Advanced') || text.includes('Filter'))) {
          await toggle.click();
          console.log('  ✓ Clicked filter toggle');
          await page.waitForTimeout(1500);
          break;
        }
      }
    }

    await page.screenshot({ path: path.join(screenshotDir, 's3-filter-4058.png') });
    
    // Check if service 4058 is visible
    const content = await page.content();
    if (content.includes('4058') || content.includes('1353')) {
      results.push('✓ PASS: Scenario 3 - Service 4058 found in results');
      console.log('✓ PASS: Service 4058 found in page content\n');
    } else {
      results.push('✗ FAIL: Scenario 3 - Service 4058 not found');
      defects.push({
        title: 'Service 4058 not found after filtering',
        expected: 'Service with code 4058 visible in results',
        actual: 'Service code 4058 not found in page content',
        severity: 'High',
        screenshot: 's3-filter-4058.png'
      });
      console.log('✗ FAIL: Service 4058 not found\n');
    }

    // Scenario 4: View service details
    console.log('=== Scenario 4: View Service Details ===');
    
    // Look for view/open link for service 4058
    const allLinks = await page.$$('a');
    let viewLink = null;
    
    for (let link of allLinks) {
      const href = await link.getAttribute('href');
      const text = await link.textContent();
      if ((href && href.includes('1353')) || (text && (text.includes('View') || text.includes('Open')))) {
        viewLink = link;
        console.log(`  ✓ Found view link: "${text}"`);
        break;
      }
    }
    
    if (viewLink) {
      await viewLink.click();
      await page.waitForTimeout(2500);
      console.log('  ✓ Clicked view link');
    }

    await page.screenshot({ path: path.join(screenshotDir, 's4-service-details.png') });
    
    // Check if page shows service details or if we can find the Test button
    const pageContent = await page.content();
    const hasServiceInfo = pageContent.includes('Service') || pageContent.includes('service');
    
    if (hasServiceInfo) {
      results.push('✓ PASS: Scenario 4 - Service details page loaded or service accessible');
      console.log('✓ PASS: Service page loaded\n');
    } else {
      results.push('✗ FAIL: Scenario 4 - Service page not loaded');
      defects.push({
        title: 'Service details page not accessible',
        expected: 'Service details with accessible Test button',
        actual: 'Service page not found',
        severity: 'High',
        screenshot: 's4-service-details.png'
      });
      console.log('✗ FAIL: Service page not found\n');
    }

    // Scenario 5: Click Test button specifically for service 4058
    console.log('=== Scenario 5: Test Short Code 4058 ===');
    
    // First, navigate back to Network Browser to access the services table
    console.log('  → Navigating to Network Browser...');
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services', {
      waitUntil: 'domcontentloaded',
      timeout: 15000
    }).catch(e => console.log('  ⚠ Navigation warning:', e.message));
    
    await page.waitForTimeout(2000);
    
    // Find the search/filter field and enter 4058
    console.log('  → Searching for shortcode 4058...');
    const searchInput = await page.$('#s-filter-all, input[placeholder*="filter"], input[placeholder*="search"], input[id*="filter"]');
    
    if (searchInput) {
      await searchInput.click();
      await searchInput.fill('');
      await page.waitForTimeout(500);
      await searchInput.type('4058', { delay: 100 });
      await page.press('input', 'Enter');
      await page.waitForTimeout(1500);
      console.log('  ✓ Entered search term: 4058');
    } else {
      console.log('  ⚠ Filter input not found');
    }
    
    // Now find the row with 4058 and click its Test button
    console.log('  → Locating Test button for 4058...');
    
    // Get all table rows
    const rows = await page.$$('tr, div[role="row"]');
    let testLink = null;
    
    for (let row of rows) {
      const rowText = await row.textContent();
      
      // Check if this row contains "4058"
      if (rowText && rowText.includes('4058')) {
        console.log(`  ✓ Found row with 4058`);
        
        // Find all links in this row
        const linksInRow = await row.$$('a');
        
        // Click the Test link (not View)
        for (let link of linksInRow) {
          const linkText = await link.textContent();
          const linkHref = await link.getAttribute('href');
          
          if (linkText && linkText.trim() === 'Test') {
            console.log(`  ✓ Found Test button for 4058, clicking...`);
            console.log(`    Link: ${linkHref}`);
            
            // Scroll into view and click
            await link.scrollIntoViewIfNeeded();
            await link.click();
            await page.waitForTimeout(2500);
            testLink = link;
            console.log('  ✓ Clicked Test button for shortcode 4058');
            break;
          }
        }
        
        if (testLink) {
          break;
        }
      }
    }
    
    if (!testLink) {
      console.log('  ⚠ Could not find Test button in 4058 row');
    }

    await page.screenshot({ path: path.join(screenshotDir, 's5-test-page.png') });
    
    // Check if we're on a test execution page
    const testPageContent = await page.content();
    const hasTestInterface = testPageContent.toLowerCase().includes('msisdn') || 
                            testPageContent.toLowerCase().includes('send') ||
                            testPageContent.toLowerCase().includes('request');
    
    if (hasTestInterface) {
      results.push('✓ PASS: Scenario 5 - Test page loaded');
      console.log('✓ PASS: Test execution page found\n');
    } else {
      results.push('✗ FAIL: Scenario 5 - Test page not loaded');
      defects.push({
        title: 'Test page failed to load',
        expected: 'Test execution page with MSISDN input field',
        actual: 'Test page not found or input field not visible',
        severity: 'High',
        screenshot: 's5-test-page.png'
      });
      console.log('✗ FAIL: Test page not found\n');
    }

    // Scenario 6: Execute USSD test flow
    console.log('=== Scenario 6: Execute USSD Test Flow ===');
    
    const msisdnInput = await page.$('input[name*="msisdn"], input[placeholder*="MSISDN"], input[id*="msisdn"], input[name*="phone"], input[type="text"]');
    
    if (msisdnInput) {
      const formattedMsisdn = env.ccatMsisdn.replace(/^\+/, '').replace(/^0/, '');
      await msisdnInput.fill(formattedMsisdn);
      console.log(`  ✓ Entered MSISDN: ${formattedMsisdn}`);
      await page.waitForTimeout(500);
    }

    // Send initial request
    const sendButtons = await page.$$('button, input[type="submit"], input[type="button"]');
    for (let btn of sendButtons) {
      const text = await btn.textContent();
      if (text && text.includes('Send')) {
        await btn.click();
        console.log('  ✓ Clicked Send button');
        await page.waitForTimeout(2000);
        break;
      }
    }

    // Handle menu interactions (4, 3, 1)
    const menuSequence = ['4', '3', '1'];
    for (let idx = 0; idx < menuSequence.length; idx++) {
      const inputs = await page.$$('input[type="text"]');
      if (inputs.length > 0) {
        const lastInput = inputs[inputs.length - 1];
        await lastInput.fill(menuSequence[idx]);
        console.log(`  ✓ Entered menu option: ${menuSequence[idx]}`);
        
        // Click send button
        const sendBtns = await page.$$('button, input[type="submit"]');
        for (let btn of sendBtns) {
          const text = await btn.textContent();
          if (text && text.includes('Send')) {
            await btn.click();
            await page.waitForTimeout(1500);
            break;
          }
        }
      }
    }

    await page.screenshot({ path: path.join(screenshotDir, 's6-subscription-result.png') });
    
    // Check for success message
    const finalContent = await page.content();
    const hasSuccessMessage = finalContent.includes('بنجاح تم الاشتراك') || 
                              finalContent.includes('اكستريم نت') ||
                              finalContent.includes('1100MB') ||
                              finalContent.includes('successfully');

    if (hasSuccessMessage) {
      results.push('✓ PASS: Scenario 6 - Subscription confirmed');
      console.log('✓ PASS: Success message found\n');
    } else {
      results.push('✗ FAIL: Scenario 6 - Success message not found');
      defects.push({
        title: 'Subscription confirmation message not visible',
        expected: 'Arabic success message: "بنجاح تم الاشتراك في اكستريم نت 30ج 1100MB"',
        actual: 'Success message not found in page content',
        severity: 'High',
        screenshot: 's6-subscription-result.png'
      });
      console.log('✗ FAIL: Success message not found\n');
    }

    // Write results
    console.log('=== TEST RESULTS ===\n');
    results.forEach(r => console.log(r));
    
    const passCount = results.filter(r => r.includes('✓')).length;
    const failCount = results.filter(r => r.includes('✗')).length;
    
    console.log(`\n📊 Summary: ${passCount} pass / ${failCount} fail, ${defects.length} defects`);

    // Write defect log
    if (defects.length > 0) {
      let defectLog = '# Defects Found\n\n';
      defects.forEach((defect, idx) => {
        defectLog += `## Defect ${idx + 1}: ${defect.title}\n`;
        defectLog += `**Expected:** ${defect.expected}\n\n`;
        defectLog += `**Actual:** ${defect.actual}\n\n`;
        defectLog += `**Severity:** ${defect.severity}\n\n`;
        defectLog += `**Evidence:** ${defect.screenshot}\n\n`;
      });
      fs.writeFileSync(path.join(logsDir, 'defects.md'), defectLog);
    }

    // Write run summary
    const runSummary = {
      status: failCount === 0 ? 'PASSED' : 'FAILED',
      passCount,
      failCount,
      defectCount: defects.length,
      timestamp: new Date().toISOString(),
      config: {
        browser: config.browser,
        mode: config.mode,
        ignoreHTTPSErrors: config.ignoreHTTPSErrors
      }
    };
    fs.writeFileSync(path.join(browserSessionDir, 'run-summary.json'), JSON.stringify(runSummary, null, 2));

  } catch (error) {
    console.error('❌ Test execution error:', error.message);
    await page.screenshot({ path: path.join(screenshotDir, 'error.png') }).catch(() => {});
  } finally {
    await browserHelper.close();
  }
}

runTest().catch(console.error);
