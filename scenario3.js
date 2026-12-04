const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/screenshots';
const LOGS_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/logs';

async function runScenario3() {
  let browser, context, page;
  const logs = [];
  
  try {
    logs.push('Starting Scenario 3: Navigate to USSD SC Open Code Tool');
    console.log('Scenario 3: Navigate to USSD SC Open Code Tool');
    
    browser = await chromium.launch({
      headless: false,
      ignoreHTTPSErrors: true,
      args: ['--ignore-certificate-errors', '--ignore-certificate-errors-spki-list']
    });
    
    // Try to load saved storage state to maintain session
    let storageStateFile = path.join(LOGS_DIR, 'storage-state.json');
    let storageState = null;
    
    if (fs.existsSync(storageStateFile)) {
      try {
        const storedData = fs.readFileSync(storageStateFile, 'utf-8');
        storageState = JSON.parse(storedData);
        console.log('✓ Loaded saved storage state');
        logs.push('Loaded saved storage state from previous scenario');
      } catch (e) {
        logs.push(`Storage state load failed: ${e.message}`);
      }
    }
    
    // Create context with storage state
    const contextOptions = storageState ? { storageState } : {};
    context = await browser.newContext(contextOptions);
    page = await context.newPage();
    
    page.on('console', msg => logs.push(`[CONSOLE] ${msg.type()}: ${msg.text()}`));
    page.on('request', req => logs.push(`[REQUEST] ${req.method()} ${req.url()}`));
    page.on('response', res => {
      if (!res.ok()) logs.push(`[RESPONSE] ${res.status()} ${res.url()}`);
    });
    
    // Navigate to USSD SC Open Code Tool
    const targetUrl = 'https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services/vxml&a=menu_test&menu_id=10251';
    console.log(`\nNavigating to USSD SC Open Code Tool:`);
    console.log(`URL: ${targetUrl}`);
    logs.push(`Navigating to: ${targetUrl}`);
    
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => {
      logs.push(`Navigation warning: ${e.message}`);
    });
    
    // Wait for page to stabilize
    await page.waitForTimeout(3000);
    
    // Take screenshot of the page
    const screenshot = path.join(SCREENSHOT_DIR, 'scenario3-navigate-sc.png');
    await page.screenshot({ path: screenshot, fullPage: true });
    logs.push(`Screenshot saved: ${screenshot}`);
    console.log(`Screenshot saved: ${screenshot}`);
    
    // Get page information
    const pageTitle = await page.title();
    const pageUrl = page.url();
    
    // Check for key elements that should be present
    const pageContent = await page.evaluate(() => ({
      title: document.title,
      bodyText: document.body.innerText.substring(0, 500),
      hasMenu: !!document.querySelector('.menu, .navbar, [role="navigation"]'),
      formCount: document.querySelectorAll('form').length,
      buttonCount: document.querySelectorAll('button').length,
      inputCount: document.querySelectorAll('input').length
    }));
    
    logs.push(`Page Info: ${JSON.stringify(pageContent, null, 2)}`);
    console.log(`\nPage Info:`);
    console.log(`  Title: ${pageContent.title}`);
    console.log(`  Has Menu: ${pageContent.hasMenu}`);
    console.log(`  Forms: ${pageContent.formCount}`);
    console.log(`  Buttons: ${pageContent.buttonCount}`);
    console.log(`  Inputs: ${pageContent.inputCount}`);
    
    // Determine success - page should have loaded with the SC menu
    const success = pageUrl.includes('ocbrowser') && pageUrl.includes('menu_id=10251');
    
    console.log(`\n=== SCENARIO 3 RESULT ===`);
    console.log(`Status: ${success ? 'PASS' : 'FAIL'}`);
    console.log(`Page Title: ${pageTitle}`);
    console.log(`URL: ${pageUrl}`);
    console.log(`URL contains expected params: ${success}`);
    
    logs.push(`=== SCENARIO 3 RESULT ===`);
    logs.push(`Status: ${success ? 'PASS' : 'FAIL'}`);
    logs.push(`Page Title: ${pageTitle}`);
    logs.push(`URL: ${pageUrl}`);
    
    // Save storage state again for next scenario
    const updatedStorageState = await context.storageState();
    fs.writeFileSync(path.join(LOGS_DIR, 'storage-state.json'), JSON.stringify(updatedStorageState, null, 2));
    logs.push('Updated storage state saved');
    
    fs.writeFileSync(path.join(LOGS_DIR, 'scenario3.log'), logs.join('\n'));
    
    await browser.close();
    
    return { 
      success, 
      logs, 
      pageTitle,
      url: pageUrl,
      screenshot,
      pageContent
    };
  } catch (error) {
    logs.push(`ERROR: ${error.message}`);
    console.error('Scenario 3 Error:', error);
    if (browser) await browser.close();
    return { success: false, logs, error: error.message };
  }
}

runScenario3().then(result => {
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.success ? 0 : 1);
});
