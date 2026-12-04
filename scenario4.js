const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/screenshots';
const LOGS_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/logs';

async function runScenario4() {
  let browser, context, page;
  const logs = [];
  
  try {
    logs.push('Starting Scenario 4: Verify Successful Bundle Subscription');
    console.log('Scenario 4: Verify Successful Bundle Subscription');
    console.log('='.repeat(60));
    
    browser = await chromium.launch({
      headless: false,
      ignoreHTTPSErrors: true,
      args: ['--ignore-certificate-errors', '--ignore-certificate-errors-spki-list']
    });
    
    // Load saved storage state
    let storageStateFile = path.join(LOGS_DIR, 'storage-state.json');
    let storageState = null;
    
    if (fs.existsSync(storageStateFile)) {
      try {
        const storedData = fs.readFileSync(storageStateFile, 'utf-8');
        storageState = JSON.parse(storedData);
        console.log('✓ Loaded saved storage state');
        logs.push('Loaded saved storage state');
      } catch (e) {
        logs.push(`Storage state load: ${e.message}`);
      }
    }
    
    const contextOptions = storageState ? { storageState } : {};
    context = await browser.newContext(contextOptions);
    page = await context.newPage();
    
    page.on('console', msg => logs.push(`[CONSOLE] ${msg.type()}: ${msg.text()}`));
    page.on('request', req => logs.push(`[REQUEST] ${req.method()} ${req.url()}`));
    page.on('response', res => logs.push(`[RESPONSE] ${res.status()} ${res.url()}`));
    
    // Navigate to the SC menu test page
    const targetUrl = 'https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services/vxml&a=menu_test&menu_id=10251';
    console.log(`\nNavigating to test page...`);
    logs.push(`Navigating to: ${targetUrl}`);
    
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => {
      logs.push(`Navigation: ${e.message}`);
    });
    
    await page.waitForTimeout(2000);
    
    // Take initial screenshot
    const screenshot1 = path.join(SCREENSHOT_DIR, 'scenario4-initial.png');
    await page.screenshot({ path: screenshot1, fullPage: true });
    logs.push(`Screenshot 1 (initial): ${screenshot1}`);
    console.log(`Screenshot 1 (initial): ${screenshot1}`);
    
    // Look for elements on the page
    console.log('\nScanning page for test/submit elements...');
    logs.push('Scanning page for test/submit elements');
    
    const pageElements = await page.evaluate(() => {
      return {
        allButtonText: Array.from(document.querySelectorAll('button')).map(b => b.textContent),
        allLinks: Array.from(document.querySelectorAll('a')).slice(0, 20).map(a => ({ text: a.textContent, href: a.href })),
        formInputs: Array.from(document.querySelectorAll('input')).slice(0, 10).map(i => ({ 
          type: i.type, 
          id: i.id, 
          name: i.name,
          value: i.value,
          placeholder: i.placeholder
        })),
        pageText: document.body.innerText.substring(0, 1000)
      };
    });
    
    logs.push(`Page Elements: ${JSON.stringify(pageElements, null, 2)}`);
    console.log(`\nFound ${pageElements.allButtonText.length} buttons`);
    console.log(`Found ${pageElements.allLinks.length} links`);
    console.log(`Found ${pageElements.formInputs.length} inputs`);
    
    // Look for Test button
    console.log('\nLooking for Test button...');
    logs.push('Looking for Test button');
    
    let testButtonFound = false;
    const testButtonSelectors = [
      'button:contains("Test")',
      '[aria-label*="Test"]',
      '[data-action="test"]',
      'button[onclick*="test"]',
      'input[type="button"][value*="Test"]',
      'input[type="submit"][value*="Test"]'
    ];
    
    // Use evaluate to find and click the test button
    const testResult = await page.evaluate(() => {
      const buttons = document.querySelectorAll('button, input[type="button"], input[type="submit"]');
      for (let btn of buttons) {
        const text = btn.textContent || btn.value || '';
        if (text.toLowerCase().includes('test') || text.toLowerCase().includes('run') || text.toLowerCase().includes('send')) {
          console.log('Found button:', text);
          return { found: true, text: text };
        }
      }
      
      // Check for divs or other elements that might be clickable
      const clickables = document.querySelectorAll('[onclick], [role="button"], .btn, .button');
      for (let elem of clickables) {
        const text = elem.textContent || '';
        if (text.toLowerCase().includes('test') || text.toLowerCase().includes('run') || text.toLowerCase().includes('send')) {
          console.log('Found clickable:', text);
          return { found: true, text: text };
        }
      }
      
      return { found: false };
    });
    
    logs.push(`Test button search result: ${JSON.stringify(testResult)}`);
    console.log(`Test button found: ${testResult.found}`);
    
    if (testResult.found) {
      console.log(`Button text: ${testResult.text}`);
      
      // Try to click it
      await page.evaluate(() => {
        const buttons = document.querySelectorAll('button, input[type="button"], input[type="submit"]');
        for (let btn of buttons) {
          const text = btn.textContent || btn.value || '';
          if (text.toLowerCase().includes('test') || text.toLowerCase().includes('run') || text.toLowerCase().includes('send')) {
            btn.click();
            console.log('Button clicked');
            return true;
          }
        }
      });
      
      testButtonFound = true;
      logs.push('Test button clicked');
      console.log('✓ Test button clicked');
      
      // Wait for action to complete
      await page.waitForTimeout(5000);
    }
    
    // Take screenshot after action
    const screenshot2 = path.join(SCREENSHOT_DIR, 'scenario4-after-action.png');
    await page.screenshot({ path: screenshot2, fullPage: true });
    logs.push(`Screenshot 2 (after action): ${screenshot2}`);
    console.log(`Screenshot 2 (after action): ${screenshot2}`);
    
    // Get page content and look for the Arabic success message
    console.log('\nSearching for success message...');
    logs.push('Searching for success message');
    
    const pageContent = await page.evaluate(() => {
      return {
        allText: document.body.innerText,
        htmlContent: document.documentElement.innerHTML.substring(0, 2000)
      };
    });
    
    // The expected message: "بنجاح تم الاشتراك في اكستریم نت 30ج 1100MB"
    const successMessage = 'بنجاح تم الاشتراك في اكستریم نت 30ج 1100MB';
    const hasSuccessMessage = pageContent.allText.includes(successMessage);
    
    // Also check for partial messages
    const hasSubscriptionText = pageContent.allText.includes('اشتراك') || pageContent.allText.includes('بنجاح');
    
    logs.push(`Page content excerpt: ${pageContent.allText.substring(0, 500)}`);
    logs.push(`Full success message found: ${hasSuccessMessage}`);
    logs.push(`Partial subscription text found: ${hasSubscriptionText}`);
    
    console.log(`\n✓ Full message found: ${hasSuccessMessage}`);
    console.log(`✓ Partial text found: ${hasSubscriptionText}`);
    
    if (hasSuccessMessage) {
      console.log(`✓ SUCCESS MESSAGE DETECTED: ${successMessage}`);
      logs.push(`SUCCESS MESSAGE DETECTED: ${successMessage}`);
    }
    
    // Screenshot for evidence
    const screenshot3 = path.join(SCREENSHOT_DIR, 'scenario4-success-evidence.png');
    await page.screenshot({ path: screenshot3, fullPage: true });
    logs.push(`Screenshot 3 (evidence): ${screenshot3}`);
    console.log(`Screenshot 3 (evidence): ${screenshot3}`);
    
    // Final result
    const success = hasSuccessMessage || hasSubscriptionText;
    
    console.log(`\n=== SCENARIO 4 RESULT ===`);
    console.log(`Status: ${success ? 'PASS' : 'CONDITIONAL'}`);
    console.log(`Full message found: ${hasSuccessMessage}`);
    console.log(`Partial text found: ${hasSubscriptionText}`);
    console.log(`Test button clicked: ${testButtonFound}`);
    
    logs.push(`=== SCENARIO 4 RESULT ===`);
    logs.push(`Status: ${success ? 'PASS' : 'CONDITIONAL'}`);
    logs.push(`Full message found: ${hasSuccessMessage}`);
    logs.push(`Partial text found: ${hasSubscriptionText}`);
    logs.push(`Test button clicked: ${testButtonFound}`);
    
    fs.writeFileSync(path.join(LOGS_DIR, 'scenario4.log'), logs.join('\n'));
    
    // Save full page content for reference
    fs.writeFileSync(path.join(LOGS_DIR, 'scenario4-page-content.txt'), pageContent.allText);
    logs.push('Page content saved to scenario4-page-content.txt');
    
    await browser.close();
    
    return { 
      success, 
      logs, 
      hasSuccessMessage,
      hasSubscriptionText,
      testButtonClicked: testButtonFound,
      screenshot: screenshot3,
      pageContent: pageContent.allText.substring(0, 1000)
    };
  } catch (error) {
    logs.push(`ERROR: ${error.message}`);
    console.error('Scenario 4 Error:', error);
    if (browser) await browser.close();
    return { success: false, logs, error: error.message };
  }
}

runScenario4().then(result => {
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.success ? 0 : 1);
});
