const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
 
async function runTest() {
  const browserSessionDir = 'executions/execu_2026-12-03_15-04-48/browser-sessions/run-150448-2cf0';
  const screenshotDir = path.join(browserSessionDir, 'screenshots');
 
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }
 
  // Launch browser with certificate validation disabled
  const browser = await chromium.launch({
    headless: false,
    args: ['--ignore-certificate-errors'],
    ignoreHTTPSErrors: true
  });
 
  const context = await browser.newContext({
    ignoreHTTPSErrors: true
  });
  const page = await context.newPage();
 
  try {
    // Step 1: Navigate to login page
    console.log('Step 1: Navigating to USSD Open Code Tool login page...');
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=user/login', {
      waitUntil: 'domcontentloaded',
      timeout: 15000
    }).catch(async (err) => {
      console.log('Navigation warning:', err.message);
      // Try to handle privacy error page
      const privacyError = await page.$('a[id="proceed-button"]') ||
                           await page.$('a:has-text("Proceed to")') ||
                           await page.$('[role="button"]:has-text("Advanced")');
      if (privacyError) {
        console.log('Privacy error page detected');
      }
    });
 
    await page.waitForTimeout(2000);
   
    // Take screenshot
    await page.screenshot({ path: path.join(screenshotDir, 'step1-login-page.png') });
    console.log('Screenshot 1 saved');
 
    // Check if we're on a privacy error page
    const title = await page.title();
    console.log('Page title:', title);
    const url = page.url();
    console.log('Page URL:', url);
 
    // Look for Advanced button on privacy error
    const advancedBtn = await page.$('a[id="proceed-button"]') ||
                        await page.$('button:has-text("Advanced")') ||
                        await page.$('a:has-text("Proceed to 172.21.36.115")');
   
    if (advancedBtn) {
      console.log('Found proceed button, clicking it...');
      await advancedBtn.click();
      await page.waitForTimeout(2000);
      await page.screenshot({ path: path.join(screenshotDir, 'step1b-after-proceed.png') });
    }
 
    // Step 2: Wait for and log in
    console.log('Step 2: Logging in...');
   
    // Wait for username field
    try {
      await page.waitForSelector('input[name="username"], input[name="user"], input[placeholder*="user"]', {
        timeout: 10000
      });
    } catch (e) {
      console.log('Username field not found, waiting more...');
      await page.waitForTimeout(3000);
    }
 
    // Fill username
    const usernameField = await page.$('input[name="username"]') ||
                          await page.$('input[name="user"]') ||
                          await page.$('input[type="text"]');
   
    if (usernameField) {
      await usernameField.fill('test');
      console.log('Username filled');
    }
 
    // Fill password
    const passwordField = await page.$('input[name="password"], input[type="password"]');
    if (passwordField) {
      await passwordField.fill('Test123456');
      console.log('Password filled');
    }
 
    // Click sign in
    const signInBtn = await page.$('button:has-text("Sign in"), input[value="Sign in"]');
    if (signInBtn) {
      await signInBtn.click();
      await page.waitForTimeout(3000);
      await page.screenshot({ path: path.join(screenshotDir, 'step2-after-login.png') });
      console.log('Logged in');
    }
 
  } catch (error) {
    console.error('Error during test:', error.message);
    await page.screenshot({ path: path.join(screenshotDir, 'error.png') });
  } finally {
    await browser.close();
  }
}
 
runTest().catch(console.error);
 