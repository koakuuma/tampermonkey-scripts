// 只载入本地 dist。每个用例单独创建离线上下文，无真实站点、账号或下载。
const { before, after, test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { root, scripts } = require('../scripts/manifest');

let browser;
before(async () => {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    headless: true,
    args: ['--mute-audio', '--disable-audio-output', '--disable-background-networking'],
  });
});
after(async () => browser?.close());

for (const id of scripts(process.argv[2])) {
  const source = fs.readFileSync(path.join(root, 'dist', id + '.js'), 'utf8');
  const suite = path.join(__dirname, 'browser', id + '.cjs');
  function scenario(name, options, run) {
    test(`${id} · ${name}`, { timeout: 20000 }, async () => {
      const {
        html = '', url = 'https://local.invalid/', early = false, init, route,
        viewport = { width: 1152, height: 720 }, touch = false, reducedMotion = 'reduce', colorScheme = 'light',
      } = options;
      const context = await browser.newContext({
        offline: true, serviceWorkers: 'block', acceptDownloads: false, reducedMotion, colorScheme,
        hasTouch: touch, viewport, locale: 'zh-CN',
      });
      const errors = [], requests = [], logs = [];
      context.setDefaultTimeout(4000);
      context.on('page', page => {
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', msg => logs.push(msg.text()));
      });
      try {
        await context.route('**/*', async r => {
          const req = r.request();
          requests.push(req.url());
          if (req.isNavigationRequest() && req.url() === url) {
            return r.fulfill({ contentType: 'text/html', body:
              '<!doctype html><html lang="zh"><head><meta charset="utf-8"></head><body>' + html + '</body></html>' });
          }
          if (route) return route(r);
          return r.abort();
        });
        async function open(inject = true) {
          const page = await context.newPage();
          if (inject && init) await page.addInitScript(init);
          if (inject && early) await page.addInitScript({ content: source });
          await page.goto(url, { waitUntil: 'load' });
          if (inject && !early) await page.addScriptTag({ content: source });
          return page;
        }
        const page = await open();
        await run({ page, open, context, logs, requests, url, errors });
        assert.deepEqual(errors, [], '存在未捕获的页面异常');
      } finally {
        await context.close();
      }
    });
  }
  require(suite)(scenario, assert);
}
