#!/usr/bin/env node

/**
 * Diagnostic script to understand Step 6 page structure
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
    args: ['--ignore-certificate-errors'],
    headless: false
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

    // Now diagnose the page structure
    console.log('\n=== DIAGNOSING PAGE STRUCTURE ===\n');

    const pageStructure = await page.evaluate(() => {
      const tables = document.querySelectorAll('table');
      console.log('Found', tables.length, 'tables');

      let result = {
        tableCount: tables.length,
        tables: []
      };

      tables.forEach((table, tableIdx) => {
        const rows = Array.from(table.querySelectorAll('tbody tr'));
        const headers = Array.from(table.querySelectorAll('thead th')).map(h => h.textContent.trim());

        console.log(`\nTable ${tableIdx}: ${rows.length} rows`);
        console.log('Headers:', headers);

        let tableData = {
          index: tableIdx,
          rowCount: rows.length,
          headers: headers,
          rows: []
        };

        rows.forEach((row, rowIdx) => {
          const cells = Array.from(row.querySelectorAll('td'));
          const cellTexts = cells.map(c => c.textContent.trim().substring(0, 100));
          const links = Array.from(row.querySelectorAll('a')).map(a => ({
            text: a.textContent.trim(),
            href: a.href
          }));

          console.log(`  Row ${rowIdx}:`);
          cellTexts.forEach((text, cellIdx) => {
            console.log(`    Cell ${cellIdx}: ${text}`);
          });
          if (links.length > 0) {
            console.log(`    Links: ${links.map(l => l.text).join(' | ')}`);
          }

          // Check if this row contains 4058
          const has4058 = cellTexts.some(text => text.includes('4058'));
          if (has4058) {
            console.log(`    *** THIS ROW CONTAINS 4058 ***`);
          }

          tableData.rows.push({
            index: rowIdx,
            cellTexts: cellTexts,
            links: links,
            has4058: has4058
          });
        });

        result.tables.push(tableData);
      });

      return result;
    });

    console.log('\n=== STRUCTURE DETAILS ===');
    console.log(JSON.stringify(pageStructure, null, 2));

    // Try to find 4058 specifically
    const shortcodeLocation = await page.evaluate(() => {
      const allTds = document.querySelectorAll('table tbody td');
      let found = [];

      allTds.forEach((td, idx) => {
        if (td.textContent.includes('4058')) {
          const row = td.closest('tr');
          const rowIdx = Array.from(row.parentNode.children).indexOf(row);
          const cellIdx = Array.from(td.parentNode.children).indexOf(td);

          const links = Array.from(row.querySelectorAll('a')).map(a => a.textContent.trim());

          found.push({
            tdIndex: idx,
            rowIndex: rowIdx,
            cellIndex: cellIdx,
            cellText: td.textContent.trim(),
            tdClass: td.className,
            linksInRow: links
          });
        }
      });

      return found;
    });

    console.log('\n=== CELLS CONTAINING "4058" ===');
    console.log(JSON.stringify(shortcodeLocation, null, 2));

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    // Keep browser open for inspection
    console.log('\n✓ Diagnosis complete. Browser remains open for inspection.');
    console.log('Press Ctrl+C to close.');
    
    // Wait indefinitely so user can inspect the page
    await new Promise(() => {});
  }
}

diagnose().catch(console.error);
