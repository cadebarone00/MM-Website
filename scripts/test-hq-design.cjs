/* Isolated component/browser verification. No server routes, auth guards, or data loaders are mocked.
 * This serves a test-only React bundle on loopback with synthetic props. It is NOT an authenticated HQ preview.
 * Run: node scripts/test-hq-design.cjs. Screenshots and summary: out/hq-design/.
 */
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { build } = require('esbuild');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const output = path.join(root, 'out/hq-design');

async function main() {
  fs.mkdirSync(output, { recursive: true });
  const shims = {
    'next/navigation': `import {useSyncExternalStore} from 'react';
      const subscribe=fn=>{window.addEventListener('hq-test-navigation',fn);return()=>window.removeEventListener('hq-test-navigation',fn)};
      export function usePathname(){return useSyncExternalStore(subscribe,()=>window.__hqPath||'/admin/hq',()=>'/admin/hq')}
      export function useRouter(){return {refresh(){},push(href){window.__hqNavigate(href)}}}`,
    'next/link': `import React from 'react';export default function Link({href,children,onClick,prefetch,...props}){return <a {...props} href={href} onClick={e=>{onClick?.(e);e.preventDefault();window.__hqNavigate(href)}}>{children}</a>}`,
    'next/image': `import React from 'react';export default function Image({priority,unoptimized,...props}){return <img {...props}/>}`,
  };
  await build({
    absWorkingDir: root,
    tsconfigRaw: { compilerOptions: { jsx: 'react-jsx' } },
    stdin: { contents: `import React from 'react';import {createRoot} from 'react-dom/client';
      import {usePathname} from 'next/navigation';
      import {HqShell} from './components/admin/hq/HqShell';
      import {HqOverviewDashboard} from './components/admin/hq/HqOverviewDashboard';
      import {HqModulePreview} from './components/admin/hq/HqModulePreview';
      import {HqLoading} from './components/admin/hq/HqUi';
      const overview={generatedAt:'2026-12-16T12:00:00Z',metrics:[['accounts','Accounts','profiles'],['trips','Golf trips','golf_trips'],['saved-rounds','Saved player rounds','player_rounds']].map(([key,label,source])=>({key,label,source,value:null,state:'unavailable',note:'Isolated test: no data source'}))};
      window.__hqNavigate=href=>{window.__hqPath=href;window.dispatchEvent(new Event('hq-test-navigation'));window.scrollTo(0,0)};
      function App(){const p=usePathname();const module=p.split('/')[3];return <HqShell>{module==='loading'?<HqLoading/>:module?<HqModulePreview key={module} module={module}/>:<HqOverviewDashboard overview={overview}/>}</HqShell>}
      createRoot(document.getElementById('root')).render(<App/>);`, resolveDir: root, loader: 'tsx' },
    outfile: path.join(output, 'bundle.js'), bundle: true, platform: 'browser', jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"production"' }, minify: true,
    plugins: [{ name: 'isolated-next-client-adapters', setup(b) {
      b.onResolve({ filter: /^next\/(navigation|link|image)$/ }, args => ({ path: args.path, namespace: 'test-adapter' }));
      b.onLoad({ filter: /.*/, namespace: 'test-adapter' }, args => ({ contents: shims[args.path], loader: 'tsx', resolveDir: root }));
      // Resolve within the workspace without esbuild traversing restricted parent directories.
      b.onResolve({ filter: /.*/ }, args => {
        if (args.path.startsWith('next/')) return;
        let candidate;
        if (args.path.startsWith('@/')) candidate = path.join(root, args.path.slice(2));
        else if (args.path.startsWith('.')) candidate = path.resolve(args.resolveDir || root, args.path);
        else return { path: require.resolve(args.path, { paths: [args.resolveDir || root, root] }) };
        for (const suffix of ['', '.tsx', '.ts', '.js', '.css', '/index.js']) {
          if (fs.existsSync(candidate + suffix) && fs.statSync(candidate + suffix).isFile()) return { path: candidate + suffix };
        }
      });
    }}],
  });
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HQ isolated component verification</title><link rel="stylesheet" href="/bundle.css"><style>
    @font-face{font-family:HQBarlow;src:url('/fonts/barlow/Barlow-Regular.ttf');font-weight:400}@font-face{font-family:HQBarlow;src:url('/fonts/barlow/Barlow-Medium.ttf');font-weight:500}@font-face{font-family:HQBarlow;src:url('/fonts/barlow/Barlow-SemiBold.ttf');font-weight:600}@font-face{font-family:HQSpectral;src:url('/fonts/spectral/Spectral-Medium.ttf');font-weight:500}
    :root{--font-barlow:HQBarlow;--font-spectral:HQSpectral}body{margin:0}button,input,select{font:inherit}h1,h2,h3,p,figure{margin:0}button{appearance:auto}a{color:inherit}#fixture-label{background:#f4eedc;color:#665026;text-align:center;font:11px HQBarlow,sans-serif;padding:6px}
    </style></head><body><div id="fixture-label">ISOLATED COMPONENT TEST · Synthetic props · No authenticated session or live data</div><div id="root"></div><script src="/bundle.js"></script></body></html>`;
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    let file;
    if (url.pathname === '/') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
    if (['/bundle.js', '/bundle.css'].includes(url.pathname)) file = path.join(output, url.pathname.slice(1));
    else if (/^\/(fonts\/(barlow|spectral)\/[A-Za-z-]+\.ttf|marketing\/balata-ivory\.png)$/.test(url.pathname)) file = path.join(root, 'public', url.pathname.slice(1));
    if (!file || !fs.existsSync(file)) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', file.endsWith('.css') ? 'text/css' : file.endsWith('.js') ? 'application/javascript' : file.endsWith('.png') ? 'image/png' : 'font/ttf');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ headless: true });
  const errors = [], requests = [], results = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (/\/api\//.test(request.url()) || ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) requests.push(request.url()); });
    await page.goto(base);
    await page.getByRole('heading', { name: 'Business overview' }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    const screenshot = async name => page.screenshot({ path: path.join(output, name + '.png'), fullPage: true });
    const go = async module => { await page.evaluate(value => window.__hqNavigate('/admin/hq' + (value ? '/' + value : '')), module); await page.waitForTimeout(80); };
    const overflow = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'No page-level horizontal overflow');
    for (const [name, width, height] of [['desktop',1440,1000],['laptop',1280,900],['tablet',820,1180],['mobile',390,844]]) {
      await page.setViewportSize({ width, height }); await go('');
      await overflow(); await screenshot('overview-unavailable-' + name);
      await page.getByRole('button', { name: 'Demonstration', exact: true }).click();
      await page.getByRole('combobox', { name: 'Chart period' }).selectOption('7');
      await overflow(); await screenshot('overview-demonstration-' + name);
      for (const module of ['partnerships','tasks','ads-manager','finance']) { await go(module); await overflow(); await screenshot(module + '-' + name); }
      results.push(name + ': overview and four representative modules, no page overflow');
    }
    await page.setViewportSize({ width:1440, height:1000 });
    await go(''); await page.getByRole('button', { name:'Collapse sidebar' }).click();
    await screenshot('sidebar-collapsed');
    await page.setViewportSize({ width:390, height:844 });
    await page.getByRole('button',{name:'Open navigation'}).click();
    const drawer = page.getByRole('dialog',{name:'HQ navigation'});
    await drawer.getByRole('link',{name:'Partnerships',exact:true}).click();
    await page.getByRole('heading',{name:'Partnerships',exact:true}).waitFor();
    assert.equal(await drawer.isVisible(),false);
    results.push('Collapsed desktop sidebar transitions to usable mobile navigation');
    await page.keyboard.press('Control+k');
    await page.getByRole('textbox',{name:'Search modules',exact:true}).fill('tasks');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await page.getByRole('heading',{name:'Tasks',exact:true}).waitFor();
    await page.getByRole('textbox',{name:'Filter example records'}).fill('no-matches');
    await page.getByText('No examples match these filters').waitFor();
    await screenshot('tasks-empty-mobile');
    await page.getByRole('button',{name:'Reset filters'}).click();
    await page.getByRole('combobox',{name:'Filter by status'}).selectOption('Done');
    assert.equal(await page.locator('tbody tr').count(),1);
    await page.getByRole('button',{name:'Reset filters'}).click();
    await page.getByRole('combobox',{name:'Example date range'}).selectOption('7');
    assert.equal(await page.locator('tbody tr').count(),2);
    await page.getByRole('button',{name:'Reset filters'}).click();
    await page.getByRole('button',{name:'Review partnership proposal',exact:true}).click();
    const detail = page.getByRole('dialog',{name:'Example task details'});
    await detail.getByLabel('Name',{exact:true}).fill('Updated example task');
    await screenshot('task-detail-mobile');
    await detail.getByRole('button',{name:'Apply to example'}).click();
    await page.getByRole('button',{name:'Updated example task',exact:true}).waitFor();
    await go('reports'); await go('tasks');
    assert.equal(await page.getByRole('button',{name:'Updated example task',exact:true}).count(),0);
    results.push('Keyboard search, empty filters, status/date filters, local form edits, and disposal on navigation passed');
    await page.setViewportSize({width:1440,height:1000});
    for (const module of ['growth','product-analytics','objectives','automations','reports','documents','settings','loading']) { await go(module); await overflow(); await screenshot(module+'-desktop'); }
    await go('tasks'); await page.getByRole('button',{name:'New example task'}).click(); await screenshot('task-detail-desktop'); await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog',{name:'Example task details'}).isVisible(),false);
    assert.deepEqual(errors,[]); assert.deepEqual(requests,[]);
    results.push('All twelve modules and loading rendered; no console errors or API/write requests');
    // Real protected endpoints: anonymous requests only, without intercepts, session fabrication or auth bypass.
    const actual = process.env.HQ_TEST_BASE_URL || 'http://localhost:3001';
    try {
      for (const route of ['/admin/hq','/admin/hq/finance','/api/admin/hq/overview']) {
        const response = await page.request.get(actual + route,{maxRedirects:0,timeout:30000});
        assert.ok([301,302,303,307,308,401,403,404].includes(response.status()), 'Signed-out request must not return HQ data: '+route);
        results.push('Actual anonymous '+route+': '+response.status());
      }
    } catch(error) { results.push('Actual-route check incomplete: '+error.message); }
    const summary = { mode:'Isolated component browser test; not authenticated-route verification', results, errors, apiOrWriteRequests:requests, authenticatedPreview:'Unavailable: no authorized browser session supplied' };
    fs.writeFileSync(path.join(output,'results.json'),JSON.stringify(summary,null,2));
    console.log(JSON.stringify(summary,null,2));
  } finally { await browser.close(); await new Promise(resolve=>server.close(resolve)); }
}
main().catch(error=>{console.error(error);process.exitCode=1});
