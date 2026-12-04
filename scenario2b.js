const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/screenshots';
const LOGS_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/logs';

async function runScenario2b() {
  let browser, context, page;
  const logs = [];
  
  try {
    const ussdUser = 'test';
    const ussdPassword = 'Test123456';
    
    logs.push('Starting Scenario 2b: Submit login form properly');
    console.log('Scenario 2b: Submit login form properly');
    
    browser = await chromium.launch({
      headless: false,
      ignoreHTTPSErrors: true,
      args: ['--ignore-certificate-errors', '--ignore-certificate-errors-spki-list']
    });
    
    context = await browser.newContext();
    page = await context.newPage();
    
    page.on('console', msg => logs.push(`[CONSOLE] ${msg.type()}: ${msg.text()}`));
    page.on('request', req => logs.push(`[REQUEST] ${req.method()} ${req.url()}`));
    
    // Navigate to login
    const url = 'https://172.21.36.115/occontrolpanel/index.php?w=user/login';
    console.log(`Navigating to: ${url}`);
    logs.push(`Navigating to: ${url}`);
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => {
      logs.push(`Navigation: ${e.message}`);
    });
    
    await page.waitForTimeout(2000);
    
    // Fill form
    console.log('Filling credentials...');
    logs.push('Filling username and password');
    
    await page.fill('input[type="text"]', ussdUser);
    await page.fill('input[type="password"]', ussdPassword);
    
    await page.waitForTimeout(1000);
    
    // Log HTML to understand button structure
    const bodyHTML = await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button')).map(b => ({
        text: b.textContent,
        type: b.type,
        name: b.name,
        id: b.id,
        class: b.className
      }));
      return JSON.stringify(buttons, null, 2);
    });
    
    logs.push('Button HTML:');
    logs.push(bodyHTML);
    console.log('Found buttons:', bodyHTML);
    
    // Try clicking button by evaluating
    console.log('Attempting to submit form...');
    logs.push('Attempting form submission');
    
    await page.evaluate(() => {
      const buttons = document.querySelectorAll('button');
      for (let btn of buttons) {
        if (btn.textContent.toLowerCase().includes('sign') || btn.type === 'submit') {
          btn.click();
          console.log('Button clicked:', btn.textContent);
          return;
        }
      }
      // Try form submit as backup
      const form = document.querySelector('form');
      if (form) {
        form.submit();
        console.log('Form submitted');
      }
    });
    
    // Wait for navigation
    console.log('Waiting for navigation...');
    await page.waitForTimeout(5000);
    
    // Take screenshot
    const screenshot = path.join(SCREENSHOT_DIR, 'scenario2b-after-login.png');
    await page.screenshot({ path: screenshot, fullPage: true });
    logs.push(`Screenshot saved: ${screenshot}`);
    console.log(`Screenshot saved: ${screenshot}`);
    
    // Check result
    const pageTitle = await page.title();
    const url_after = page.url();
    const hasMenu = await page.$('.navbar, .menu, [role="menu"]').catch(() => null);
    
    const success = !url_after.includes('w=user/login');
    
    console.log(`\n=== SCENARIO 2b RESULT ===`);
    console.log(`Status: ${success ? 'PASS' : 'CONDITIONAL'}`);
    console.log(`URL: ${url_after}`);
    console.log(`Page Title: ${pageTitle}`);
    
    logs.push(`=== SCENARIO 2b RESULT ===`);
    logs.push(`Status: ${success ? 'PASS' : 'CONDITIONAL'}`);
    logs.push(`URL: ${url_after}`);
    
    fs.writeFileSync(path.join(LOGS_DIR, 'scenario2b.log'), logs.join('\n'));
    
    // Save storage state
    const storageState = await context.storageState();
    fs.writeFileSync(path.join(LOGS_DIR, 'storage-state.json'), JSON.stringify(storageState, null, 2));
    
    await browser.close();
    
    return { success, logs, url: url_after, pageTitle, screenshot };
  } catch (error) {
    logs.push(`ERROR: ${error.message}`);
    console.error('Error:', error);
    if (browser) await browser.close();
    return { success: false, logs, error: error.message };
  }
}

runScenario2b().then(result => {
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.success ? 0 : 1);
});
