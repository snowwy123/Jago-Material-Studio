// SPDX-License-Identifier: MIT
// The page around the artwork: tasks, layers, sliders, Undo, Find and window sizes.
const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  path = require('node:path');

(async () => {
  const browser = await chromium.launch({ channel: 'msedge' }),
    checks = [];
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
      errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto('file:///' + path.resolve(__dirname, '../../index.html').replaceAll('\\', '/'));
    await p.waitForFunction(() => window.appReady && window.materialShellReady);
    await p.waitForTimeout(1500);

    const tiny = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.outerHTML.slice(0, 80)));
    assert.deepEqual(tiny, []);
    checks.push('No text on the first screen is under 12 px');

    const tab = (name) => p.locator(`#tasks [data-bench-tab=${name}]`).click();
    const saved = () => p.evaluate(() => JSON.stringify(project));
    await tab('source');
    const start = await saved();
    const row = p.locator('#inspector .slide:visible').first();
    const box = await row.boundingBox();
    await p.mouse.move(box.x + 30, box.y + box.height / 2);
    await p.mouse.down();
    await p.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, { steps: 6 });
    await p.mouse.up();
    assert.notEqual(await saved(), start);
    await p.locator('#undo').click();
    assert.equal(await saved(), start);
    await p.locator('#redo').click();
    assert.notEqual(await saved(), start);
    checks.push('One slider drag is one Undo step');

    await tab('treatments');
    await p.locator('#addEffect').selectOption('grain');
    assert.equal(await p.evaluate(() => current().effects.length), 1);
    await p.locator('#surprise').click();
    await p.locator('#dialog[open]').waitFor();
    await p.evaluate(() => closeDialog());
    await tab('motion');
    assert.ok(await p.locator('#timeStrip').isVisible());
    await tab('arrange');
    assert.ok(!(await p.locator('#timeStrip').isVisible()));
    checks.push('Finish, Place and Motion each open their own settings');

    await p.locator('#railAdd').click();
    const before = await p.evaluate(() => project.layers.length);
    await p.locator('#library [data-library=materials]').click();
    await p.locator('#libraryCards [data-preset="2"]').click();
    await p.waitForTimeout(300);
    await p.evaluate(() => [...document.querySelectorAll('#dialog[open] button')].find((b) => /add/i.test(b.textContent))?.click());
    await p.waitForFunction((n) => project.layers.length === n + 1, before);
    await p.waitForFunction((n) => document.querySelectorAll('#railChips .chip').length === n + 1, before);
    await p.locator('#railLayers').click();
    assert.equal(await p.locator('#layers .layer').count(), before + 1);
    checks.push('A material adds a layer that appears in the rail and layer list');

    await p.keyboard.press('Control+k');
    await p.locator('#finderQuery').fill('honey oak');
    assert.ok((await p.locator('#finder button').count()) > 0);
    await p.keyboard.press('Escape');
    for (const theme of ['charcoal', 'paper', 'plum', 'candy', 'forest', 'blueprint', 'sketchbook']) {
      await p.evaluate((t) => JagoLook.choose(document.getElementById('studioTheme'), t), theme);
      assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), theme);
    }
    checks.push('Find and seven appearances work');

    for (const [width, height] of [[1440, 900], [1180, 760], [1024, 700], [800, 600], [390, 844]]) {
      await p.setViewportSize({ width, height });
      for (const name of ['source', 'treatments', 'arrange', 'motion']) {
        await tab(name);
        const wide = await p.evaluate(() => [...document.querySelectorAll('#panel *,#bar *')].filter((e) => { if (!e.checkVisibility()) return false; const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map((e) => e.id || e.className).slice(0, 5));
        assert.deepEqual(wide, [], width + ' ' + name);
      }
      assert.ok(await p.evaluate(() => document.getElementById('preview').getBoundingClientRect().width > 100), 'artwork visible at ' + width);
    }
    checks.push('Every task fits from 1440 to 390 pixels wide');
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.locator('[data-bench-tab=treatments]').click();
    const had = await p.evaluate(() => current().effects.length);
    await p.locator('[data-finish-pick=goldleaf]').click();
    assert.deepEqual(await p.evaluate(() => [current().effects.length, current().effects.at(-1).kind]), [had + 1, 'goldleaf']);
    await p.locator('[data-bench-tab=arrange]').click();
    assert.equal(await p.locator('#panel .icon-row .sq').count(), 5);
    checks.push('A pictured finish adds itself, and lining up takes one row');
    assert.deepEqual(errors, []);
    for (const c of checks) console.log('ok  ' + c);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
