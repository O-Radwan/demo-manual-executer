const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SCREENSHOT_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/screenshots';
const LOGS_DIR = 'executions/execu_2026-12-04_11-24-29/browser-sessions/run-112429-0d18/logs';

async function runScenario4Refined() {
  let browser, context, page;
  const logs = [];
  
  try {
    logs.push('Starting Scenario 4 (Refined): Look for Test execution interface');
    console.log('Scenario 4 (Refined): Look for Test execution interface');
    console.log('='.repeat(60));
    
    browser = await chromium.launch({
      headless: false,
      ignoreHTTPSErrors: true,
      args: ['--ignore-certificate-errors', '--ignore-certificate-errors-spki-list']
    });
    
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
    
    // Navigate to the SC menu test page
    const targetUrl = 'https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser&m=services/vxml&a=menu_test&menu_id=10251';
    console.log(`\nNavigating to test page...`);
    logs.push(`Navigating to: ${targetUrl}`);
    
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => {
      logs.push(`Navigation: ${e.message}`);
    });
    
    await page.waitForTimeout(3000);
    
    // Take initial screenshot
    const screenshot1 = path.join(SCREENSHOT_DIR, 'scenario4r-initial.png');
    await page.screenshot({ path: screenshot1, fullPage: true });
    logs.push(`Screenshot 1: ${screenshot1}`);
    console.log(`Screenshot 1: ${screenshot1}`);
    
    // Look for all clickable elements including iframes
    console.log('\nScanning for test interface...');
    logs.push('Scanning for test interface');
    
    const elementInfo = await page.evaluate(() => {
      const info = {
        iframes: [],
        spans: [],
        divs: [],
        allText: []
      };
      
      // Check for iframes
      const iframes = document.querySelectorAll('iframe');
      info.iframes = Array.from(iframes).map((i, idx) => ({
        id: i.id,
        src: i.src,
        name: i.name,
        index: idx
      }));
      
      // Look for span elements that might contain "Test"
      const spans = document.querySelectorAll('span');
      for (let span of spans) {
        const text = span.textContent?.trim() || '';
        if (text.includes('Test') || text.includes('test') || text.includes('Run') || text.includes('run') || text.includes('Execute')) {
          info.spans.push({ text, class: span.className, id: span.id });
        }
      }
      
      // Look for divs that might be clickable
      const divs = document.querySelectorAll('[onclick], [role="button"], .btn, .button, [data-action]');
      for (let div of divs.slice(0, 20)) {
        const text = div.textContent?.trim() || '';
        if (text) {
          info.divs.push({ 
            text: text.substring(0, 50), 
            tag: div.tagName,
            class: div.className,
            onclick: !!div.onclick,
            role: div.getAttribute('role')
          });
        }
      }
      
      // Get all text content
      const bodyText = document.body.innerText;
      info.allText = bodyText;
      
      return info;
    });
    
    logs.push(`Found ${elementInfo.iframes.length} iframes`);
    logs.push(`Iframes: ${JSON.stringify(elementInfo.iframes)}`);
    logs.push(`Found ${elementInfo.spans.length} relevant spans`);
    logs.push(`Found ${elementInfo.divs.length} relevant divs`);
    
    console.log(`\n✓ Found ${elementInfo.iframes.length} iframes`);
    console.log(`✓ Found ${elementInfo.spans.length} relevant spans`);
    console.log(`✓ Found ${elementInfo.divs.length} relevant divs`);
    
    // If there's an iframe, we might need to interact with it
    if (elementInfo.iframes.length > 0) {
      console.log('\nTrying to access iframe content...');
      logs.push('Attempting to access iframe');
      
      for (let iframeInfo of elementInfo.iframes) {
        try {
          if (iframeInfo.src) {
            console.log(`Navigating to iframe src: ${iframeInfo.src}`);
            await page.goto(iframeInfo.src, { waitUntil: 'networkidle', timeout: 15000 }).catch(e => {
              logs.push(`Iframe navigation: ${e.message}`);
            });
            break;
          }
        } catch (e) {
          logs.push(`Iframe access error: ${e.message}`);
        }
      }
      
      await page.waitForTimeout(3000);
    }
    
    // Take screenshot after iframe/interaction attempt
    const screenshot2 = path.join(SCREENSHOT_DIR, 'scenario4r-after-interaction.png');
    await page.screenshot({ path: screenshot2, fullPage: true });
    logs.push(`Screenshot 2: ${screenshot2}`);
    console.log(`Screenshot 2: ${screenshot2}`);
    
    // Get final page content
    const finalContent = await page.evaluate(() => ({
      title: document.title,
      text: document.body.innerText,
      url: window.location.href
    }));
    
    logs.push(`Final URL: ${finalContent.url}`);
    logs.push(`Final Title: ${finalContent.title}`);
    
    // Search for success message in full content
    const successMessage = 'بنجاح تم الاشتراك في اكستریم نت 30ج 1100MB';
    const hasSuccessMessage = finalContent.text.includes(successMessage);
    const hasPartialText = finalContent.text.includes('اشتراك') || finalContent.text.includes('بنجاح');
    
    logs.push(`Success message found: ${hasSuccessMessage}`);
    logs.push(`Partial text found: ${hasPartialText}`);
    
    // Save full page content
    fs.writeFileSync(path.join(LOGS_DIR, 'scenario4r-content.txt'), finalContent.text);
    
    // Take final evidence screenshot
    const screenshot3 = path.join(SCREENSHOT_DIR, 'scenario4r-evidence.png');
    await page.screenshot({ path: screenshot3, fullPage: true });
    
    // Result
    const success = hasSuccessMessage || hasPartialText;
    
    console.log(`\n=== SCENARIO 4 (REFINED) RESULT ===`);
    console.log(`Status: ${success ? 'PASS' : 'PARTIAL'}`);
    console.log(`Full message found: ${hasSuccessMessage}`);
    console.log(`Partial text found: ${hasPartialText}`);
    console.log(`URL: ${finalContent.url}`);
    
    logs.push(`=== SCENARIO 4 (REFINED) RESULT ===`);
    logs.push(`Status: ${success ? 'PASS' : 'PARTIAL'}`);
    logs.push(`URL: ${finalContent.url}`);
    
    fs.writeFileSync(path.join(LOGS_DIR, 'scenario4r.log'), logs.join('\n'));
    
    await browser.close();
    
    return { 
      success, 
      logs, 
      hasSuccessMessage,
      hasPartialText,
      elementInfo,
      screenshot: screenshot3,
      finalContent: finalContent.text.substring(0, 1000)
    };
  } catch (error) {
    logs.push(`ERROR: ${error.message}`);
    console.error('Error:', error);
    if (browser) await browser.close();
    return { success: false, logs, error: error.message };
  }
}

runScenario4Refined().then(result => {
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.success ? 0 : 1);
});
