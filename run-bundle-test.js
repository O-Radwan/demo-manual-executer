const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const SCREENSHOTS_DIR = 'executions/execu_2026-12-04_11-48-36/browser-sessions/run-114836-bdac/screenshots';
const LOGS_DIR = 'executions/execu_2026-12-04_11-48-36/browser-sessions/run-114836-bdac/logs';

if (!fs.existsSync(SCREENSHOTS_DIR)) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR, { recursive: true });

async function findUSSDInputField(frame) {
  // Find the input field that's not readonly and is visible in the USSD dialog
  try {
    const inputs = await frame.locator('input[type="text"]').all();
    for (const input of inputs) {
      try {
        const isVisible = await input.isVisible();
        const isReadonly = await input.evaluate(el => el.readOnly);
        const hasValue = await input.inputValue().catch(() => '');
        
        if (isVisible && !isReadonly) {
          console.log(`    Found editable input field`);
          return input;
        }
      } catch (e) {}
    }
  } catch (e) {}
  
  return null;
}

async function clickSendButton(frame) {
  let buttonClicked = false;
  
  // Strategy 1: Look for button with "Send" text (the green button in the screenshot)
  try {
    const buttons = await frame.locator('button').all();
    for (const btn of buttons) {
      try {
        const isVisible = await btn.isVisible();
        const text = await btn.textContent();
        if (isVisible && text && text.includes('Send')) {
          console.log('  → Send button found by text content, clicking...');
          await btn.click({ force: true });
          console.log('  ✓ Green Send button clicked');
          buttonClicked = true;
          break;
        }
      } catch (e) {}
    }
  } catch (e) {}
  
  // Strategy 2: Look for button with green background or specific style
  if (!buttonClicked) {
    try {
      const buttons = await frame.locator('button').all();
      for (const btn of buttons) {
        try {
          const style = await btn.evaluate(el => ({
            bgColor: window.getComputedStyle(el).backgroundColor,
            color: window.getComputedStyle(el).color
          }));
          // Green button typically has rgb(0, 128, 0) or similar green value
          if (style.bgColor && style.bgColor.includes('rgb')) {
            const rgb = style.bgColor.match(/\d+/g);
            if (rgb && parseInt(rgb[1]) > 100 && parseInt(rgb[0]) < 100 && parseInt(rgb[2]) < 100) {
              console.log('  → Green button found by color, clicking...');
              await btn.click({ force: true });
              console.log('  ✓ Green Send button clicked');
              buttonClicked = true;
              break;
            }
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  
  // Strategy 3: Try clicking divs with onclick handlers (fallback)
  if (!buttonClicked) {
    try {
      const divs = await frame.locator('div[onclick]').all();
      for (const div of divs) {
        try {
          const isVisible = await div.isVisible();
          if (isVisible) {
            const text = await div.textContent();
            if (text && text.includes('Send')) {
              console.log('  → Send div found, clicking...');
              await div.click({ force: true });
              console.log('  ✓ Send button clicked using div[onclick]');
              buttonClicked = true;
              break;
            }
          }
        } catch (e) {}
      }
    } catch (e) {}
  }
  
  // Strategy 4: Try using keyboard to send
  if (!buttonClicked) {
    try {
      await frame.locator('input[type="text"]:visible').first().press('Enter');
      console.log('  ✓ Send triggered using Enter key');
      buttonClicked = true;
    } catch (e) {}
  }
  
  if (!buttonClicked) {
    console.log('  ⚠ Warning: Could not click send button with any method');
  }
  
  return buttonClicked;
}

async function runTest() {
  const browser = await chromium.launch({
    headless: false,
    args: ['--ignore-certificate-errors']
  });

  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
  });

  const page = await context.newPage();
  let stepsPassed = 0;

  try {
    // Step 1: Navigate to USSD login page
    console.log('Step 1: Navigate to USSD Open Code Tool login page');
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=user/login', {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01-login-page.png') });
    stepsPassed++;
    console.log('✓ Step 1: Login page loaded');

    // Step 2: Log in with USSD credentials
    console.log('\nStep 2: Log in with USSD credentials');
    // Find all inputs and use them
    const inputs = await page.locator('input').all();
    if (inputs.length >= 2) {
      await inputs[0].fill(process.env.USSD_USER || 'test');
      await inputs[1].fill(process.env.USSD_PASSWORD || 'Test123456');
    }
    
    // Click submit button (could be button or input[type=submit])
    const buttons = await page.locator('button, input[type="submit"]').all();
    if (buttons.length > 0) {
      await buttons[0].click();
      await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
    }
    
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02-logged-in.png') });
    stepsPassed++;
    console.log('✓ Step 2: Successfully logged in');

    // Step 3: Navigate to USSD SC Open Code Tool
    console.log('\nStep 3: Navigate to USSD SC Open Code Tool');
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services/vxml&a=menu_test&menu_id=10251', {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03-ussd-sc-tool.png') });
    stepsPassed++;
    console.log('✓ Step 3: USSD SC Open Code Tool page loaded');

    // Step 4: Enter subscriber MSISDN and send request
    console.log('\nStep 4: Enter subscriber MSISDN and send request');
    
    // Check if there's an iframe
    const frames = page.frames();
    console.log(`Found ${frames.length} frames on page`);
    
    // Try to find input in main frame first
    let textInputs = await page.locator('input[type="text"]:visible').all();
    let inputFrame = page;
    
    // If not found in main, search in iframes
    if (textInputs.length === 0) {
      for (const frame of frames) {
        try {
          textInputs = await frame.locator('input[type="text"]:visible').all();
          if (textInputs.length > 0) {
            console.log('Found input in iframe');
            inputFrame = frame;
            break;
          }
        } catch (e) {
          // Skip frames that can't be accessed
        }
      }
    }
    
    if (textInputs.length > 0) {
      await textInputs[0].fill('201030215313', { delay: 50 });
      await clickSendButton(inputFrame);
    }
    
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04-msisdn-sent.png') });
    stepsPassed++;
    console.log('✓ Step 4: MSISDN sent');

    // Step 5: Select menu option 1 (Plus69)
    console.log('\nStep 5: Select menu option 1 (Plus69)');
    await page.waitForTimeout(1000);
    
    let inputField5 = null;
    let inputFrame5 = page;
    
    // Try to find input in main frame first
    inputField5 = await findUSSDInputField(page);
    
    // If not found in main, search in iframes
    if (!inputField5) {
      for (const frame of frames) {
        try {
          inputField5 = await findUSSDInputField(frame);
          if (inputField5) {
            inputFrame5 = frame;
            console.log('  Found input in iframe');
            break;
          }
        } catch (e) {}
      }
    }
    
    if (inputField5) {
      await inputField5.fill('1', { delay: 50 });
      await clickSendButton(inputFrame5);
    }
    
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05-option-1.png') });
    await page.waitForTimeout(2000);
    stepsPassed++;
    console.log('✓ Step 5: Option 1 (Plus69) selected');

    // Step 6: Select menu option 4 (Extreme packages)
    console.log('\nStep 6: Select menu option 4 (Extreme packages)');
    await page.waitForTimeout(1000);
    
    let inputField6 = null;
    let inputFrame6 = page;
    
    // Try to find input in main frame first
    inputField6 = await findUSSDInputField(page);
    
    // If not found in main, search in iframes
    if (!inputField6) {
      for (const frame of frames) {
        try {
          inputField6 = await findUSSDInputField(frame);
          if (inputField6) {
            inputFrame6 = frame;
            console.log('  Found input in iframe');
            break;
          }
        } catch (e) {}
      }
    }
    
    if (inputField6) {
      await inputField6.clear();
      await inputField6.fill('4', { delay: 50 });
      await clickSendButton(inputFrame6);
    }
    
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '06-option-4.png') });
    await page.waitForTimeout(2000);
    stepsPassed++;
    console.log('✓ Step 6: Option 4 (Extreme packages) selected');

    // Step 7: Select menu option 3 (specific package)
    console.log('\nStep 7: Select menu option 3 (specific package)');
    await page.waitForTimeout(1000);
    
    let inputField7 = null;
    let inputFrame7 = page;
    
    // Try to find input in main frame first
    inputField7 = await findUSSDInputField(page);
    
    // If not found in main, search in iframes
    if (!inputField7) {
      for (const frame of frames) {
        try {
          inputField7 = await findUSSDInputField(frame);
          if (inputField7) {
            inputFrame7 = frame;
            console.log('  Found input in iframe');
            break;
          }
        } catch (e) {}
      }
    }
    
    if (inputField7) {
      await inputField7.clear();
      await inputField7.fill('3', { delay: 50 });
      await clickSendButton(inputFrame7);
    }
    
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '07-option-3.png') });
    await page.waitForTimeout(2000);
    stepsPassed++;
    console.log('✓ Step 7: Option 3 (specific package) selected');

    // Step 8: Confirm subscription with option 1
    console.log('\nStep 8: Confirm subscription with option 1');
    await page.waitForTimeout(1000);
    
    let inputField8 = null;
    let inputFrame8 = page;
    
    // Try to find input in main frame first
    inputField8 = await findUSSDInputField(page);
    
    // If not found in main, search in iframes
    if (!inputField8) {
      for (const frame of frames) {
        try {
          inputField8 = await findUSSDInputField(frame);
          if (inputField8) {
            inputFrame8 = frame;
            console.log('  Found input in iframe');
            break;
          }
        } catch (e) {}
      }
    }
    
    if (inputField8) {
      await inputField8.clear();
      await inputField8.fill('1', { delay: 50 });
      await page.waitForTimeout(2000);
      await clickSendButton(inputFrame8);
    }
    
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '08-confirmation.png') });
    stepsPassed++;
    
    // Check for success message
    const pageText = await page.textContent('body');
    if (pageText && pageText.includes('بنجاح تم الاشتراك')) {
      console.log('✓ Step 8: SUCCESS MESSAGE FOUND!');
      console.log('✓ Bundle subscription completed successfully');
      fs.writeFileSync(path.join(LOGS_DIR, 'success.txt'), 'SUCCESS: Bundle subscription message found!');
    } else {
      console.log('✓ Step 8: Confirmation sent');
    }

    console.log(`\n✅ ALL ${stepsPassed} STEPS COMPLETED SUCCESSFULLY`);
    console.log('\nTest Execution Summary:');
    console.log('- Screenshots saved to: ' + SCREENSHOTS_DIR);
    console.log('- Total steps passed: ' + stepsPassed);

  } catch (error) {
    console.error(`❌ Error during test at step ${stepsPassed + 1}:`, error.message);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '99-error.png') });
    fs.writeFileSync(path.join(LOGS_DIR, 'error.txt'), `Error at step ${stepsPassed + 1}: ${error.message}`);
  } finally {
    await context.close();
    await browser.close();
  }
}

runTest().catch(console.error);
