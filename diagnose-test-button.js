const { chromium } = require('playwright');
require('dotenv').config();

async function diagnose() {
  const browser = await chromium.launch({
    headless: false,
    args: ['--ignore-certificate-errors']
  });
  
  const page = await browser.newPage({ ignoreHTTPSErrors: true });
  
  try {
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=user/login', {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
    
    // Log in
    console.log('Logging in...');
    await page.fill('#UserLogin_username', process.env.USSD_USER || 'test');
    await page.fill('#UserLogin_password', process.env.USSD_PASSWORD || 'Test123456');
    await page.click('input[type="submit"].btn.btn-primary');
    
    // Wait for dashboard
    await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
    
    // Navigate to Network Browser
    console.log('Navigating to Network Browser...');
    await page.goto('https://172.21.36.115/occontrolpanel/index.php?w=ocbrowser/services', {
      waitUntil: 'domcontentloaded',
      timeout: 10000
    });
    
    // Filter for 4058
    console.log('Filtering for 4058...');
    const filterSelector = '#s-filter-all';
    await page.waitForSelector(filterSelector, { timeout: 5000 });
    await page.click(filterSelector);
    await page.evaluate(sel => document.querySelector(sel).value = '', filterSelector);
    await page.type(filterSelector, '4058', { delay: 50 });
    await page.press(filterSelector, 'Enter');
    await page.waitForTimeout(1500);
    
    console.log('✓ Filtered');
    
    // Get the HTML structure of the row containing 4058
    const rowStructure = await page.evaluate(() => {
      const cells = Array.from(document.querySelectorAll('td'));
      let result = [];
      
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (cell.textContent.includes('4058')) {
          console.log(`Found 4058 at cell index ${i}`);
          const row = cell.closest('tr');
          if (row) {
            console.log('Full row HTML:', row.outerHTML.substring(0, 2000));
            
            // Get all links in this row
            const links = row.querySelectorAll('a');
            result.push({
              totalLinks: links.length,
              links: Array.from(links).map((link, idx) => ({
                index: idx,
                text: link.textContent.trim(),
                href: link.href,
                className: link.className
              }))
            });
          }
        }
      }
      return result;
    });
    
    console.log('\nRow structure:');
    console.log(JSON.stringify(rowStructure, null, 2));
    
    // Also look for all links with specific patterns
    const allLinks = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('a[href*="cServiceId=1353"]')).map(link => ({
        text: link.textContent.trim(),
        href: link.href,
        className: link.className,
        innerHTML: link.innerHTML
      }));
    });
    
    console.log('\nAll links containing cServiceId=1353:');
    console.log(JSON.stringify(allLinks, null, 2));
    
    const fs = require('fs');
    fs.writeFileSync('service-4058-row.html', await page.content());
    console.log('\n✓ Full page source saved to service-4058-row.html');
    
  } finally {
    await browser.close();
  }
}

diagnose().catch(console.error);
