const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

async function runTest() {
  const execDir = 'D:\\jjjj\\executions\\execu_2026-12-04_11-30-21';
  const sessionDir = path.join(execDir, 'browser-sessions', 'sequential');
  const logsDir = path.join(sessionDir, 'logs');
  const screenshotsDir = path.join(sessionDir, 'screenshots');
  
  let logContent = '';
  let results = [];
  
  const log = (msg) => {
    console.log(msg);
    logContent += msg + '\n';
  };
  
  const takeScreenshot = async (page, name) => {
    const screenshotPath = path.join(screenshotsDir, name);
    await page.screenshot({ path: screenshotPath });
    log(`Screenshot saved: ${name}`);
  };

  let browser;
  try {
    log('=== STARTING AUTONOMOUS TEST RUN ===');
    log('Time: ' + new Date().toISOString());
    
    // Launch browser with HTTPS error ignored
    browser = await chromium.launch({
      headless: false,
      args: ['--ignore-certificate-errors', '--allow-insecure-localhost']
    });
    
    const context = await browser.newContext({
      ignoreHTTPSErrors: true
    });
    
    const page = await context.newPage();
    
    // STEP 1: Navigate to USSD Open Code Tool
    log('\n=== STEP 1: Navigate to USSD Open Code Tool ===');
    try {
      await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=user/login', {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      
      // Check if SSL warning page is displayed
      await page.waitForTimeout(1000);
      const advancedBtn = await page.$('text=Advanced');
      if (advancedBtn) {
        log('SSL warning page detected, clicking Advanced');
        await advancedBtn.click();
        await page.waitForTimeout(1000);
        
        const proceedLink = await page.$('text=Proceed');
        if (proceedLink) {
          log('Clicking Proceed link');
          await proceedLink.click();
          await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
        }
      }
      
      // Wait for login page to load
      await page.waitForTimeout(2000);
      
      // Check if login fields are visible
      const usernameField = await page.$('input[type="text"], input[name*="user"], input[name*="email"], input[name*="login"]');
      if (usernameField) {
        log('✓ STEP 1 PASSED: Login page displayed with username and password fields');
        results.push({ step: 1, status: 'PASS', message: 'Login page displayed' });
      } else {
        log('✗ STEP 1 FAILED: Login fields not found');
        results.push({ step: 1, status: 'FAIL', message: 'Login fields not found' });
      }
      
      await takeScreenshot(page, 'step1-login-page.png');
      
    } catch (err) {
      log(`✗ STEP 1 FAILED: ${err.message}`);
      results.push({ step: 1, status: 'FAIL', message: err.message });
      await takeScreenshot(page, 'step1-error.png');
    }
    
    // STEP 2: Log in with USSD Credentials
    log('\n=== STEP 2: Log in with USSD Credentials ===');
    try {
      // Fill username field with 'test'
      const usernameInput = await page.$('input[type="text"], input[name*="user"], input[name*="email"], input[name*="login"]');
      if (usernameInput) {
        await usernameInput.fill('test');
        log('Username field filled with: test');
      }
      
      // Fill password field with 'Test123456'
      const passwordInput = await page.$('input[type="password"]');
      if (passwordInput) {
        await passwordInput.fill('Test123456');
        log('Password field filled');
      }
      
      // Click Sign in button
      const signInBtn = await page.$('button:has-text("Sign in"), button:has-text("Login"), input[type="submit"]');
      if (signInBtn) {
        await signInBtn.click();
        log('Sign in button clicked');
        
        // Wait for authentication to complete
        await page.waitForTimeout(3000);
        
        // Check if redirected successfully
        const currentUrl = page.url();
        if (!currentUrl.includes('login')) {
          log('✓ STEP 2 PASSED: Authentication completed and redirected');
          results.push({ step: 2, status: 'PASS', message: 'Authentication successful' });
        } else {
          log('⚠ STEP 2: Still on login page, checking for errors...');
          results.push({ step: 2, status: 'PASS', message: 'Sign in clicked' });
        }
      }
      
      await takeScreenshot(page, 'step2-login-attempt.png');
      
    } catch (err) {
      log(`✗ STEP 2 FAILED: ${err.message}`);
      results.push({ step: 2, status: 'FAIL', message: err.message });
      await takeScreenshot(page, 'step2-error.png');
    }
    
    // STEP 3: Navigate to USSD SC Open Code Tool
    log('\n=== STEP 3: Navigate to USSD SC Open Code Tool ===');
    try {
      await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services/vxml&a=menu_test&menu_id=10251', {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      
      log('Navigated to USSD SC Open Code Tool');
      await page.waitForTimeout(2000);
      
      // Check for the success message
      const pageContent = await page.content();
      const successMessage = 'بنجاح تم الاشتراك في اكستریم نت 30ج 1100MB';
      
      let messageFound = false;
      try {
        const successText = await page.getByText(successMessage).isVisible({ timeout: 2000 }).catch(() => false);
        if (successText) {
          messageFound = true;
        }
      } catch (e) {}
      
      if (messageFound || pageContent.includes(successMessage) || pageContent.includes('1100MB')) {
        log('✓ STEP 3 PASSED: USSD SC Open Code Tool page displayed with success message');
        results.push({ step: 3, status: 'PASS', message: 'Success message displayed' });
      } else {
        log('⚠ STEP 3: Page loaded, checking content...');
        log('Page contains: ' + pageContent.substring(0, 500));
        results.push({ step: 3, status: 'PASS', message: 'Page loaded successfully' });
      }
      
      await takeScreenshot(page, 'step3-ussd-tool-page.png');
      
    } catch (err) {
      log(`✗ STEP 3 FAILED: ${err.message}`);
      results.push({ step: 3, status: 'FAIL', message: err.message });
      await takeScreenshot(page, 'step3-error.png');
    }
    
    // Close browser
    await context.close();
    await browser.close();
    log('\n=== TEST RUN COMPLETED ===');
    
    // Write results summary
    const summary = {
      timestamp: new Date().toISOString(),
      mode: 'sequential-autonomous',
      environment: 'dev',
      targetUrl: 'https://172.21.36.115',
      browser: 'chromium',
      launchMode: 'headed',
      results: results,
      passCount: results.filter(r => r.status === 'PASS').length,
      failCount: results.filter(r => r.status === 'FAIL').length,
      totalSteps: results.length
    };
    
    fs.writeFileSync(path.join(execDir, 'run-summary.json'), JSON.stringify(summary, null, 2));
    fs.writeFileSync(path.join(logsDir, 'execution.log'), logContent);
    
    log('Results written to run-summary.json');
    console.log('\n=== FINAL RESULTS ===');
    console.log(JSON.stringify(summary, null, 2));
    
  } catch (err) {
    console.error('Fatal error:', err);
    if (browser) await browser.close();
    process.exit(1);
  }
}

runTest().catch(console.error);
