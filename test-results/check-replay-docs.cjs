const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(pathToFileURL(path.resolve('docs/app-workflow.html')).href);
  if (!await page.getByText('Add signature match replay', { exact: false }).count()) throw new Error('Missing change entry');
  await page.locator('nav.index a').first().click();
  if (!await page.locator('details[open]').count()) throw new Error('Navigation failed');
  await page.locator('#search').fill('Expo trip match replay');
  if (!await page.locator('#descriptions details:not(.hidden)').count()) throw new Error('Search failed');
  await page.screenshot({ path: 'test-results/replay-workflow-search.png', fullPage: false });
  await page.locator('#search').fill('');
  await page.evaluate(() => window.scrollTo(0,0));
  await page.screenshot({ path: 'test-results/replay-workflow-changes.png' });
  await browser.close();
  console.log('Workflow change panel, navigation and search passed.');
})().catch(e => { console.error(e); process.exitCode = 1; });
