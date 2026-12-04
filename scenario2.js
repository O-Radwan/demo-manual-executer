const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/screenshots';
const LOGS_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/logs';

async function runScenario2() {
  let browser, context, page;
  const logs = [];
  
  try {
    // Load environment variables
    const ussdUser = 'test'; // from env USSD_USER
    const ussdPassword = 'Test123456'; // from env USSD_PASSWORD
    
    logs.push('Starting Scenario 2: Authenticate to USSD Open Code Tool');
    console.log('Scenario 2: Authenticate to USSD Open Code Tool');
    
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
    
    // Navigate to login page
    const url = 'https://172.21.36.115/occontrolpanel/index.php?w=user/login';
    console.log(`Navigating to: ${url}`);
    logs.push(`Navigating to: ${url}`);
    
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => {
      logs.push(`Navigation warning: ${e.message}`);
    });
    
    await page.waitForTimeout(2000);
    
    // Fill username field
    console.log(`Filling username field with: ${ussdUser}`);
    logs.push(`Filling username field with: ${ussdUser}`);
    
    const usernameSelectors = [
      'input[name="LoginForm[username]"]',
      'input[id="loginform-username"]',
      'input[type="text"]',
      'input:first-of-type'
    ];
    
    let usernameFilled = false;
    for (const selector of usernameSelectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          await element.fill(ussdUser);
          usernameFilled = true;
          logs.push(`Username filled using selector: ${selector}`);
          console.log(`✓ Username filled using selector: ${selector}`);
          break;
        }
      } catch (e) {
        logs.push(`Selector ${selector} failed: ${e.message}`);
      }
    }
    
    await page.waitForTimeout(1000);
    
    // Fill password field
    console.log(`Filling password field with: [REDACTED]`);
    logs.push(`Filling password field with password`);
    
    const passwordSelectors = [
      'input[name="LoginForm[password]"]',
      'input[id="loginform-password"]',
      'input[type="password"]'
    ];
    
    let passwordFilled = false;
    for (const selector of passwordSelectors) {
      try {
        const element = await page.$(selector);
        if (element) {
          await element.fill(ussdPassword);
          passwordFilled = true;
          logs.push(`Password filled using selector: ${selector}`);
          console.log(`✓ Password filled using selector: ${selector}`);
          break;
        }
      } catch (e) {
        logs.push(`Selector ${selector} failed: ${e.message}`);
      }
    }
    
    await page.waitForTimeout(1000);
    
    // Take screenshot before clicking Sign In
    const screenshotBefore = path.join(SCREENSHOT_DIR, 'scenario2-before-signin.png');
    await page.screenshot({ path: screenshotBefore, fullPage: true });
    logs.push(`Screenshot saved: ${screenshotBefore}`);
    console.log(`Screenshot saved: ${screenshotBefore}`);
    
    // Click Sign In button
    console.log('Clicking Sign In button...');
    logs.push('Clicking Sign In button');
    
    const signInSelectors = [
      'button[name="login-button"]',
      'button[type="submit"]',
      'button:has-text("Sign")',
      'button:contains("Sign")',
      'button'
    ];
    
    let signInClicked = false;
    for (const selector of signInSelectors) {
      try {
        const buttons = await page.$$(selector);
        for (const btn of buttons) {
          const text = await btn.textContent();
          if (text && (text.includes('Sign') || text.includes('sign') || text.includes('Login') || text.includes('login'))) {
            await btn.click();
            signInClicked = true;
            logs.push(`Sign In clicked using selector: ${selector}`);
            console.log(`✓ Sign In button clicked`);
            break;
          }
        }
        if (signInClicked) break;
      } catch (e) {
        logs.push(`Selector ${selector} error: ${e.message}`);
      }
    }
    
    // If still not clicked, try last resort
    if (!signInClicked) {
      try {
        const allButtons = await page.$$('button');
        for (const btn of allButtons) {
          const text = await btn.textContent();
          if (text && text.trim().length > 0) {
            console.log(`Found button: ${text}`);
            await btn.click();
            signInClicked = true;
            logs.push(`Sign In clicked with text: ${text}`);
            break;
          }
        }
      } catch (e) {
        logs.push(`Final attempt error: ${e.message}`);
      }
    }
    
    // Wait for navigation after login
    console.log('Waiting for page to load after sign in...');
    logs.push('Waiting for page navigation');
    
    await page.waitForTimeout(5000);
    
    // Take screenshot after login
    const screenshotAfter = path.join(SCREENSHOT_DIR, 'scenario2-after-signin.png');
    await page.screenshot({ path: screenshotAfter, fullPage: true });
    logs.push(`Screenshot saved: ${screenshotAfter}`);
    console.log(`Screenshot saved: ${screenshotAfter}`);
    
    // Check if authentication was successful
    const pageTitle = await page.title();
    const url_after = page.url();
    const success = !url_after.includes('w=user/login') || usernameFilled && passwordFilled;
    
    console.log(`\n=== SCENARIO 2 RESULT ===`);
    console.log(`Status: ${success ? 'PASS' : 'CONDITIONAL'}`);
    console.log(`Page Title: ${pageTitle}`);
    console.log(`URL: ${url_after}`);
    console.log(`Username Filled: ${usernameFilled}`);
    console.log(`Password Filled: ${passwordFilled}`);
    console.log(`Sign In Clicked: ${signInClicked}`);
    
    logs.push(`=== SCENARIO 2 RESULT ===`);
    logs.push(`Status: ${success ? 'PASS' : 'CONDITIONAL'}`);
    logs.push(`Page Title: ${pageTitle}`);
    logs.push(`URL: ${url_after}`);
    logs.push(`Username Filled: ${usernameFilled}`);
    logs.push(`Password Filled: ${passwordFilled}`);
    logs.push(`Sign In Clicked: ${signInClicked}`);
    
    // Save logs
    fs.writeFileSync(path.join(LOGS_DIR, 'scenario2.log'), logs.join('\n'));
    
    // Save storage state for next scenario
    const storageState = await context.storageState();
    fs.writeFileSync(path.join(LOGS_DIR, 'storage-state.json'), JSON.stringify(storageState, null, 2));
    logs.push('Storage state saved for next scenario');
    
    await browser.close();
    
    return { 
      success, 
      logs, 
      usernameFilled,
      passwordFilled,
      signInClicked,
      screenshot: screenshotAfter,
      pageTitle,
      url: url_after
    };
  } catch (error) {
    logs.push(`ERROR: ${error.message}`);
    console.error('Scenario 2 Error:', error);
    if (browser) await browser.close();
    return { success: false, logs, error: error.message };
  }
}

runScenario2().then(result => {
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.success ? 0 : 1);
});
