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
    
    // Find the last cell (Command column) of the row with 4058
    const lastCellInfo = await page.evaluate(() => {
      const rows = document.querySelectorAll('tr');
      let foundRow = null;
      
      for (const row of rows) {
        const cells = row.querySelectorAll('td');
        for (const cell of cells) {
          if (cell.textContent.includes('4058')) {
            foundRow = row;
            break;
          }
        }
        if (foundRow) break;
      }
      
      if (!foundRow) {
        return { error: 'Row not found' };
      }
      
      // Get the last cell (Command column)
      const cells = foundRow.querySelectorAll('td');
      const lastCell = cells[cells.length - 1];
      
      if (!lastCell) {
        return { error: 'No last cell found' };
      }
      
      // Get all content in the last cell
      const links = lastCell.querySelectorAll('a, button');
      const content = Array.from(links).map(el => ({
        tag: el.tagName,
        text: el.textContent.trim(),
        href: el.href || el.getAttribute('onclick'),
        className: el.className,
        innerHTML: el.innerHTML.substring(0, 200)
      }));
      
      return {
        cellText: lastCell.textContent.substring(0, 200),
        links: content,
        innerHTML: lastCell.innerHTML.substring(0, 500)
      };
    });
    
    console.log('\nLast cell (Command column) info:');
    console.log(JSON.stringify(lastCellInfo, null, 2));
    
  } finally {
    await browser.close();
  }
}

diagnose().catch(console.error);
