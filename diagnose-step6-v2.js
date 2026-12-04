#!/usr/bin/env node

/**
 * Better diagnostic to find exactly where 4058 is and what row it belongs to
 */

const { chromium } = require('playwright');
require('dotenv').config();

const BASE_URL = process.env.USSD_BASE_URL || 'https://172.21.36.115/occontrolpanel/index.php?w=user/login';
const USERNAME = process.env.USSD_USER || 'test';
const PASSWORD = process.env.USSD_PASSWORD || 'test';
const SHORTCODE = process.env.USSD_SHORTCODE || '4058';

async function diagnose() {
  const browser = await chromium.launch({
    ignoreHTTPSErrors: true,
    args: ['--ignore-certificate-errors']
  });

  const page = await browser.newPage();

  try {
    // Login
    console.log('1. Navigating to login page...');
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1000);

    console.log('2. Logging in...');
    await page.fill('#UserLogin_username', USERNAME);
    await page.fill('#UserLogin_password', PASSWORD);
    await Promise.all([
      page.waitForNavigation({ timeout: 10000, waitUntil: 'domcontentloaded' }).catch(() => {}),
      page.click('input[type="submit"].btn.btn-primary')
    ]);
    await page.waitForTimeout(2000);

    // Navigate to Network Browser
    console.log('3. Navigating to Network Browser...');
    const networkBrowserLink = await page.locator('text=Network Browser').first();
    await networkBrowserLink.click();
    await page.waitForTimeout(2000);

    // Search for shortcode
    console.log('4. Searching for shortcode 4058...');
    await page.fill('#s-filter-all', '');
    await page.type('#s-filter-all', SHORTCODE, { delay: 50 });
    await page.press('#s-filter-all', 'Enter');
    await page.waitForTimeout(2000);

    // Now diagnose the page structure for the row containing 4058
    console.log('\n=== FINDING ROW WITH 4058 ===\n');

    const rowInfo = await page.evaluate(() => {
      const rows = document.querySelectorAll('table tbody tr');
      
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowText = row.textContent;
        
        // Check if this row contains 4058
        if (rowText.includes('4058')) {
          const cells = Array.from(row.querySelectorAll('td'));
          const links = Array.from(row.querySelectorAll('a'));
          
          console.log('Found row at index:', i);
          console.log('Row text preview:', rowText.substring(0, 200));
          
          return {
            rowIndex: i,
            cellCount: cells.length,
            linkCount: links.length,
            cells: cells.map((cell, idx) => ({
              index: idx,
              text: cell.textContent.trim().substring(0, 100),
              className: cell.className,
              contains4058: cell.textContent.includes('4058')
            })),
            links: links.map((link, idx) => ({
              index: idx,
              text: link.textContent.trim(),
              href: link.href
            }))
          };
        }
      }
      
      return null;
    });

    if (rowInfo) {
      console.log('\n=== ROW DETAILS ===');
      console.log(JSON.stringify(rowInfo, null, 2));
      
      // Now try to click the Test link
      const testLinkInfo = await page.evaluate(() => {
        const rows = document.querySelectorAll('table tbody tr');
        
        for (let i = 0; i < rows.length; i++) {
          if (rows[i].textContent.includes('4058')) {
            const links = Array.from(rows[i].querySelectorAll('a'));
            const testLink = links.find(link => link.textContent.trim().toLowerCase() === 'test');
            
            if (testLink) {
              return {
                found: true,
                linkText: testLink.textContent,
                href: testLink.href,
                html: testLink.outerHTML
              };
            } else {
              return {
                found: false,
                availableLinks: links.map(l => l.textContent.trim())
              };
            }
          }
        }
        
        return { found: false, error: 'Row with 4058 not found' };
      });
      
      console.log('\n=== TEST LINK INFO ===');
      console.log(JSON.stringify(testLinkInfo, null, 2));
    } else {
      console.log('No row containing 4058 found!');
    }

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await browser.close();
  }
}

diagnose().catch(console.error);
