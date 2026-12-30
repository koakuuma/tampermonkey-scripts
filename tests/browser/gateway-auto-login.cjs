module.exports = (test, assert) => {
  const html = '<form id="demo"><input type="text" name="DDDDD" maxlength="30" placeholder="账号">' +
    '<input type="password" name="upass" maxlength="30" placeholder="密码">' +
    '<select name="ISP_select"><option>校园网</option><option>中国联通</option></select>' +
    '<input type="button" name="0MKKey" value="登录" onclick="window.sends=(window.sends||0)+1"></form>';
  const init = () => {
    window.settings = { version:1, username:'sample', password:'sample-only', remember:true, autologin:true,
      maxRefreshAttempts:1, refreshInterval:10, typingSpeed:6 };
    window.GM_getValue = () => settings;
    window.GM_setValue = (_, data) => { window.settings = data; };
  };
  test('关闭自动登录不刷新、不提交、保留原表单', { html, init: () => {
    window.GM_getValue = () => ({ version:1, autologin:false, remember:true, username:'demo', password:'example' });
    window.GM_setValue = () => {};
  } }, async ({ page, requests }) => {
    assert.equal(await page.locator('#demo').count(), 1);
    assert.equal(await page.locator('#tm-gateway').count(), 0);
    assert.equal(await page.locator('.manual').isVisible(), false);
    await page.click('.edit');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#tm-gateway', { state:'detached' });
    assert.equal(await page.locator('#demo').count(), 1);
    assert.equal(await page.evaluate(() => window.sends || 0), 0);
    assert.equal(requests.length, 1);
  });
  test('旧密码先确认，取消保留旧值，默认保存不保留密码', { html, init: () => {
    localStorage.gatewayAutoLoginConfig = JSON.stringify({ username:'demo', password:'test-only' });
    window.GM_getValue = () => window.settings || null;
    window.GM_setValue = (_, data) => { window.settings = data; };
  } }, async ({ page }) => {
    assert.equal(await page.locator('#config-password').inputValue(), '');
    assert.equal(await page.locator('#config-remember').isChecked(), false);
    await page.click('#cancel-config');
    assert.ok(await page.evaluate(() => localStorage.gatewayAutoLoginConfig));
    await page.click('.edit');
    await page.uncheck('#config-autologin');
    await page.click('#save-config');
    assert.equal(await page.evaluate(() => localStorage.getItem('gatewayAutoLoginConfig')), null);
    assert.equal(await page.evaluate(() => settings.password), '');
    assert.equal(await page.locator('#demo').count(), 1);
  });
  test('配置损坏仍可打开设置', { html, init: () => { localStorage.gatewayAutoLoginConfig = '{oops'; } },
    async ({ page }) => { await page.waitForSelector('#tm-gateway'); });
  test('只用模拟表单验证自动填写和跨刷新重试上限', { html, init, early:true }, async ({ page }) => {
    await page.waitForFunction(() => window.sends === 1);
    assert.equal(await page.locator('select[name=ISP_select]').inputValue(), '中国联通');
    assert.equal(await page.evaluate(() => sessionStorage.getItem('gateway.login.attempts')), '1');
    await page.reload();
    await page.waitForFunction(() => window.sends === 1);
    assert.equal(await page.evaluate(() => sessionStorage.getItem('gateway.login.attempts')), '2');
    await page.reload();
    await page.waitForSelector('span:has-text("已达重试上限")');
    assert.equal(await page.evaluate(() => window.sends || 0), 0);
  });
  test('会话存储不可用时避免不受限的自动提交', { html, init:() => {
    window.GM_getValue = () => ({version:1,autologin:true,username:'demo',password:'example',remember:true,typingSpeed:6});
    window.GM_setValue = () => {};
    Object.defineProperty(window, 'sessionStorage', {get() { throw new Error('unavailable'); }});
  } }, async ({page}) => {
    await page.getByText('无法保存计数，请手动登录').waitFor();
    assert.equal(await page.evaluate(() => window.sends || 0),0);
  });
  test('最后一次提交后延迟显示成功也清除次数', { html, init, early:true }, async ({page}) => {
    await page.evaluate(() => sessionStorage.setItem('gateway.login.attempts','1'));
    await page.reload();
    await page.getByText('已达重试上限',{exact:true}).waitFor();
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend','<div name="PageTips">您已经成功登录</div>'));
    await page.waitForFunction(() => !sessionStorage.getItem('gateway.login.attempts'));
    assert.equal(await page.evaluate(() => window.sends),1);
  });
  test('用户手动接管时取消异步输入', { html, init }, async ({ page }) => {
    await page.click('.manual');
    await page.fill('[name=DDDDD]', 'manual');
    await page.waitForTimeout(1050);
    assert.equal(await page.evaluate(() => window.sends || 0), 0);
    assert.equal(await page.locator('[name=DDDDD]').inputValue(), 'manual');
  });
  test('第二种无运营商表单及登录成功', {
    html:html.replace(/<select.*?<\/select>/, ''), url:'http://192.168.255.4/', init,
  }, async ({ page }) => {
    await page.waitForFunction(() => window.sends === 1);
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div name="PageTips">您已经成功登录</div>'));
    await page.waitForFunction(() => !sessionStorage.getItem('gateway.login.attempts'));
    assert.equal(await page.locator('.manual').isVisible(), false);
  });
};
