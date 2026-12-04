const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/screenshots';
const LOGS_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/logs';

// Ensure directories exist
[SCREENSHOT_DIR, LOGS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

async function runScenario1() {
  let browser, context, page;
  const logs = [];
  
  try {
    // Launch browser with HTTPS error handling
    browser = await chromium.launch({
      headless: false,
      ignoreHTTPSErrors: true,
      args: ['--ignore-certificate-errors', '--ignore-certificate-errors-spki-list']
    });
    
    context = await browser.newContext();
    page = await context.newPage();
    
    // Log listener
    page.on('console', msg => logs.push(`[CONSOLE] ${msg.type()}: ${msg.text()}`));
    page.on('request', req => logs.push(`[REQUEST] ${req.method()} ${req.url()}`));
    page.on('response', res => {
      if (!res.ok()) logs.push(`[RESPONSE] ${res.status()} ${res.url()}`);
    });
    
    // Scenario 1: Navigate to USSD Open Code Tool
    console.log('Scenario 1: Navigate to USSD Open Code Tool');
    logs.push('Starting Scenario 1: Navigate to USSD Open Code Tool');
    
    const url = 'https://172.21.36.115/occontrolpanel/index.php?w=user/login';
    console.log(`Navigating to: ${url}`);
    logs.push(`Navigating to: ${url}`);
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => {
      logs.push(`Navigation warning: ${e.message}`);
    });
    
    // Wait a moment for page to stabilize
    await page.waitForTimeout(3000);
    
    // Check for SSL warning page and handle if present
    try {
      const advancedButton = await page.$('button:has-text("Advanced"), text="Advanced"');
      if (advancedButton) {
        console.log('SSL warning page detected. Clicking Advanced...');
        logs.push('SSL warning page detected. Clicking Advanced button...');
        await advancedButton.click();
        await page.waitForTimeout(2000);
        
        // Look for Proceed button
        const proceedButtons = await page.locator('button, a, [role="button"]').all();
        for (let btn of proceedButtons) {
          const text = await btn.textContent();
          if (text && text.includes('172.21.36.115')) {
            console.log('Found Proceed button, clicking...');
            logs.push('Found Proceed button, clicking...');
            await btn.click();
            await page.waitForTimeout(3000);
            break;
          }
        }
      }
    } catch (e) {
      logs.push(`SSL handling attempt: ${e.message}`);
    }
    
    // Take screenshot
    const screenshot1 = path.join(SCREENSHOT_DIR, 'scenario1-navigate.png');
    await page.screenshot({ path: screenshot1, fullPage: true });
    console.log(`Screenshot saved: ${screenshot1}`);
    logs.push(`Screenshot saved: ${screenshot1}`);
    
    // Verify login page is displayed
    const pageTitle = await page.title();
    const loginPageElements = [
      page.$('input[type="text"]'),
      page.$('input[type="password"]'),
      page.$('button:has-text("Sign"), button[type="submit"]')
    ];
    
    let elementsFound = 0;
    for (const elem of loginPageElements) {
      if (await elem) elementsFound++;
    }
    
    const success = elementsFound >= 2;
    console.log(`\n=== SCENARIO 1 RESULT ===`);
    console.log(`Status: ${success ? 'PASS' : 'FAIL'}`);
    console.log(`Page Title: ${pageTitle}`);
    console.log(`Elements found: ${elementsFound}/3`);
    console.log(`URL: ${page.url()}`);
    
    logs.push(`=== SCENARIO 1 RESULT ===`);
    logs.push(`Status: ${success ? 'PASS' : 'FAIL'}`);
    logs.push(`Page Title: ${pageTitle}`);
    logs.push(`Elements found: ${elementsFound}/3`);
    logs.push(`URL: ${page.url()}`);
    
    // Save logs
    fs.writeFileSync(path.join(LOGS_DIR, 'scenario1.log'), logs.join('\n'));
    
    await browser.close();
    
    return { success, logs, screenshot: screenshot1 };
  } catch (error) {
    logs.push(`ERROR: ${error.message}`);
    console.error('Scenario 1 Error:', error);
    if (browser) await browser.close();
    return { success: false, logs, error: error.message };
  }
}

runScenario1().then(result => {
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.success ? 0 : 1);
});
