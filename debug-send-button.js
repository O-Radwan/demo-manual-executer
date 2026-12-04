const { chromium } = require('playwright');
require('dotenv').config();

async function debugSendButton() {
  const browser = await chromium.launch({
    headless: false,
    args: ['--ignore-certificate-errors']
  });

  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
  });

  const page = await context.newPage();

  try {
    // Login and navigate
    console.log('Step 1: Logging in...');
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=user/login', {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
    await page.waitForTimeout(1500);

    const inputs = await page.locator('input').all();
    if (inputs.length >= 2) {
      await inputs[0].fill(process.env.USSD_USER || 'test');
      await inputs[1].fill(process.env.USSD_PASSWORD || 'Test123456');
    }
    
    const buttons = await page.locator('button, input[type="submit"]').all();
    if (buttons.length > 0) {
      await buttons[0].click();
      await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
    }
    
    await page.waitForTimeout(1500);

    console.log('Step 2: Navigating to USSD SC Open Code Tool...');
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services/vxml&a=menu_test&menu_id=10251', {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
    await page.waitForTimeout(2000);

    console.log('Step 3: Entering MSISDN...');
    
    const frames = page.frames();
    console.log(`Found ${frames.length} frames on page`);
    
    let textInputs = await page.locator('input[type="text"]:visible').all();
    let inputFrame = page;
    
    if (textInputs.length === 0) {
      for (const frame of frames) {
        try {
          textInputs = await frame.locator('input[type="text"]:visible').all();
          if (textInputs.length > 0) {
            console.log('Found input in iframe');
            inputFrame = frame;
            break;
          }
        } catch (e) {}
      }
    }
    
    if (textInputs.length > 0) {
      await textInputs[0].fill('201030215313', { delay: 50 });
      await page.waitForTimeout(2000);
      
      // Debug: Get the page HTML around the send button
      console.log('\n=== DEBUG: Looking for send button ===');
      
      // Try XPath directly
      try {
        const element = await inputFrame.locator('xpath=//html/body/div[1]/div[1]/div/div/div[4]/div[1]').evaluate(el => ({
          tagName: el.tagName,
          className: el.className,
          id: el.id,
          innerHTML: el.innerHTML.substring(0, 200),
          textContent: el.textContent.substring(0, 100),
          onclick: el.onclick ? 'yes' : 'no'
        }));
        console.log('XPath element found:', element);
      } catch (e) {
        console.log('XPath not found in iframe');
      }
      
      // Try XPath in main page
      try {
        const element = await page.locator('xpath=//html/body/div[1]/div[1]/div/div/div[4]/div[1]').evaluate(el => ({
          tagName: el.tagName,
          className: el.className,
          id: el.id,
          innerHTML: el.innerHTML.substring(0, 200),
          textContent: el.textContent.substring(0, 100),
          onclick: el.onclick ? 'yes' : 'no'
        }));
        console.log('XPath element found in main page:', element);
      } catch (e) {
        console.log('XPath not found in main page');
      }
      
      // List all divs with onclick
      console.log('\n=== All clickable divs ===');
      const divs = await inputFrame.locator('div[onclick]').all();
      console.log(`Found ${divs.length} divs with onclick`);
      for (let i = 0; i < divs.length && i < 5; i++) {
        try {
          const info = await divs[i].evaluate(el => ({
            className: el.className,
            id: el.id,
            textContent: el.textContent.substring(0, 50)
          }));
          console.log(`  Div ${i}:`, info);
        } catch (e) {}
      }
      
      // List all buttons
      console.log('\n=== All buttons ===');
      const btns = await inputFrame.locator('button').all();
      console.log(`Found ${btns.length} buttons`);
      for (let i = 0; i < btns.length && i < 5; i++) {
        try {
          const info = await btns[i].evaluate(el => ({
            className: el.className,
            id: el.id,
            textContent: el.textContent
          }));
          console.log(`  Button ${i}:`, info);
        } catch (e) {}
      }
      
      await page.screenshot({ path: 'debug-before-send.png' });
      console.log('\nScreenshot saved as debug-before-send.png');
    }

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await context.close();
    await browser.close();
  }
}

debugSendButton().catch(console.error);
