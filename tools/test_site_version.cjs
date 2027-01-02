// Run with Node and Playwright. All Pages and GitHub traffic is mocked.
'use strict';
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {chromium} = require('playwright');
const root = join(__dirname, '..');
const script = readFileSync(join(root, 'js/site-version.js'), 'utf8');
const raw = readFileSync(join(root, 'build.json'), 'utf8');
const origin = 'https://train.test';
const repo = 'https://github.com/stwater20/train';
const footer = label => `<footer><a href="${repo}/tags" data-site-version>${label}</a></footer>`;
const sha = 'a'.repeat(40), newer = 'b'.repeat(40);
const tag = (name, sha) => ({name, commit:{sha}});
(async () => {
  assert.equal(JSON.parse(raw.split('---')[2].replace(/{{\s*site.github.build_revision\s*\|\s*jsonify\s*}}/, JSON.stringify(sha))).sha,sha);
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:390,height:740}, serviceWorkers:'block'});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    let builds = 0, requests = 0, build = JSON.stringify({sha});
    let tags = [tag('v9.0.0',newer),tag('v3.8.1<script>',sha),tag('v3.8.1',sha)];
    let markup = '<div id="ovCard"></div>';
    await page.route('**/*', route => {
      const req = route.request(), url = new URL(req.url());
      if (url.href === origin + '/build.json') {
        ++builds;
        return route.fulfill({contentType:'application/json',body:build});
      }
      if (url.href === 'https://api.github.com/repos/stwater20/train/tags?per_page=100') {
        ++requests;
        if (req.headers().referer) errors.push('Referrer sent to GitHub');
        return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},status:tags ? 200 : 403,json:tags || {}});
      }
      if (url.href === origin + '/js/site-version.js')
        return route.fulfill({contentType:'application/javascript',body:script});
      if (url.origin !== origin || !req.isNavigationRequest()) return route.abort();
      return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><script defer src="/js/site-version.js"></script>'+markup});
    });
    const visit = () => page.goto(origin + '/');
    const link = page.locator('[data-site-version]').first();
    const expectTag = async name => {
      await page.waitForFunction(name => document.querySelector('[data-site-version]')?.textContent === name, name);
      assert.equal(await link.getAttribute('href'),repo+'/tree/'+name);
    };
    const fallback = async () => {
      await page.waitForTimeout(150);
      assert.equal(await link.textContent(),'Versions');
      assert.equal(await link.getAttribute('href'),repo+'/tags');
    };
    await visit();
    const lobby = page.locator('#ovCard');
    await lobby.evaluate((el, html)=>{el.innerHTML='<div style="height:1800px"></div>'+html},footer('版本紀錄'));
    await page.waitForTimeout(150);
    assert.deepEqual([builds,requests],[0,0]);
    await link.scrollIntoViewIfNeeded();
    await expectTag('v3.8.1');
    await lobby.evaluate((el, html)=>{el.innerHTML=html},footer('更新履歴'));
    await expectTag('v3.8.1');
    assert.deepEqual([builds,requests],[1,1]);
    markup=footer('Versions');
    await visit();
    await expectTag('v3.8.1');
    assert.deepEqual([builds,requests],[2,1]);
    build=JSON.stringify({sha:newer});
    await visit();
    await expectTag('v9.0.0');
    assert.deepEqual([builds,requests],[3,2]);
    build=raw;
    await visit();
    await fallback();
    assert.deepEqual([builds,requests],[4,2]);
    build=JSON.stringify({sha:'c'.repeat(40)});
    await visit();
    await fallback();
    await visit();
    await fallback();
    assert.deepEqual([builds,requests],[6,3]);
    build=JSON.stringify({sha:'d'.repeat(40)});
    tags=null;
    await visit();
    await fallback();
    assert.deepEqual([builds,requests],[7,4]);
    assert.deepEqual(errors,[]);
    console.log('OK: lazy footer, exact SHA, lobby remount, memoization, deployment changes and static fallback');
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
