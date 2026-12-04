#!/usr/bin/env node

/**
 * CCAT Login Page Inspector
 * Diagnoses the login form structure
 */

const { chromium } = require('playwright');
require('dotenv').config();

const run = async () => {
  const browser = await chromium.launch({
    headless: false,
    ignoreHTTPSErrors: true,
    args: ['--ignore-certificate-errors']
  });

  const page = await browser.newPage();

  try {
    const ccatUrl = 'https://ccat-helm-ccat.apps.ocp-test.internal.eg.vodafone.com/ccat/login';
    console.log(`Navigating to: ${ccatUrl}`);
    await page.goto(ccatUrl, { waitUntil: 'networkidle' });
    await page.waitForTimeout(3000);

    // Get page structure
    const structure = await page.evaluate(() => {
      const inputs = Array.from(document.querySelectorAll('input')).map((el, i) => ({
        index: i,
        type: el.type,
        name: el.name,
        id: el.id,
        placeholder: el.placeholder,
        disabled: el.disabled,
        readonly: el.readOnly,
        visible: el.offsetParent !== null,
        classList: Array.from(el.classList)
      }));

      const buttons = Array.from(document.querySelectorAll('button')).map((el, i) => ({
        index: i,
        text: el.textContent.trim(),
        type: el.type,
        disabled: el.disabled,
        visible: el.offsetParent !== null,
        classList: Array.from(el.classList)
      }));

      const forms = Array.from(document.querySelectorAll('form')).map((el, i) => ({
        index: i,
        id: el.id,
        name: el.name,
        method: el.method,
        action: el.action
      }));

      return { inputs, buttons, forms };
    });

    console.log('\n===== PAGE STRUCTURE =====');
    console.log(JSON.stringify(structure, null, 2));

    // Try to interact
    if (structure.inputs.length > 0) {
      console.log('\n===== ATTEMPTING INTERACTION =====');
      
      // Try first input
      const firstInput = structure.inputs[0];
      console.log(`\nTrying to fill first input (index 0): ${JSON.stringify(firstInput)}`);
      
      try {
        const selector = firstInput.id ? `#${firstInput.id}` : 
                        firstInput.name ? `input[name="${firstInput.name}"]` :
                        'input';
        
        console.log(`Using selector: ${selector}`);
        await page.click(selector);
        await page.waitForTimeout(500);
        await page.fill(selector, 'TEST_USER');
        console.log('✅ Successfully filled first input');
      } catch (e) {
        console.log(`❌ Failed to fill: ${e.message}`);
      }
    }

    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'ccat-diagnostic.png' });
    console.log('\n📸 Screenshot saved: ccat-diagnostic.png');

  } catch (error) {
    console.error(`❌ ERROR: ${error.message}`);
  } finally {
    await browser.close();
  }
};

run();
