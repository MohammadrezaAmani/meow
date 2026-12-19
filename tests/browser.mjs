import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { basename, join } from 'node:path';
import { chromium } from 'playwright';

async function servePages() {
  const routes = new Map([
    ['/meow/', ['index.html', 'text/html; charset=utf-8']],
    ...['the-empty-bell', 'a-light-in-the-rigging', 'where-the-moss-remembers'].map(name =>
      ['/meow/demos/' + name + '.koma.zip', ['demos/' + name + '.koma.zip', 'application/zip']])
  ]);
  const server = createServer(async (req, res) => {
    const route = routes.get(new URL(req.url, 'http://localhost').pathname);
    if (!route) { res.writeHead(404).end(); return }
    try {
      const body = await readFile(new URL('../' + route[0], import.meta.url));
      res.writeHead(200, { 'Content-Type': route[1], 'Content-Length': body.length }).end(body);
    } catch (error) { res.writeHead(500).end(error.message) }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}
const output = process.env.KOMA_ARTIFACTS || 'artifacts';
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  channel: process.env.KOMA_BROWSER || 'chrome',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader']
});
const server = process.env.KOMA_URL ? null : await servePages();
const url = process.env.KOMA_URL || 'http://127.0.0.1:' + server.address().port + '/meow/';
const errors = [];
let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log('PASS', name);
}
async function boot(page) {
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.KomaCel?.sessionStatus().ready);
}
async function menu(page, id) {
  if (!await page.locator('#kMenu22').isVisible()) await page.locator('#kMenuToggle22').click();
  await page.locator(id).click();
}
async function loaded(page, name) {
  await page.waitForFunction(name => KomaCel.project.name === name &&
    document.querySelector('#kRestoreGate21').hidden && !KomaCel.sessionStatus().pending, name);
}
async function download(page, click, filename) {
  const wait = page.waitForEvent('download', { timeout: 90000 });
  await click();
  const result = await wait;
  assert.equal(await result.failure(), null);
  const path = join(output, filename || result.suggestedFilename());
  await result.saveAs(path);
  return path;
}
function storedZip(bytes) {
  const files = new Map();
  for (let at = 0; bytes.readUInt32LE(at) === 0x04034b50;) {
    assert.equal(bytes.readUInt16LE(at + 8), 0);
    const length = bytes.readUInt32LE(at + 18);
    const nameLength = bytes.readUInt16LE(at + 26);
    const name = bytes.toString('utf8', at + 30, at + 30 + nameLength);
    const start = at + 30 + nameLength + bytes.readUInt16LE(at + 28);
    files.set(name, bytes.subarray(start, start + length));
    at = start + length;
  }
  return files;
}
async function renderDialog(page) {
  if (await page.locator('#kExport').isVisible()) await page.locator('#kExport').click();
  else await menu(page, '[data-command22="kExport"]');
}
const demos = [
  ['The Empty Bell', 'the-empty-bell.koma.zip'],
  ['A Light in the Rigging', 'a-light-in-the-rigging.koma.zip'],
  ['Where the Moss Remembers', 'where-the-moss-remembers.koma.zip']
];

try {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  await boot(page);
  await test('Create and rename a clean production; reload restores it', async () => {
    await page.evaluate(() => { KomaCel.time = 4 });
    await menu(page, '#kNew');
    await page.locator('#kNewEmpty').click();
    await loaded(page, 'Untitled');
    assert.deepEqual(await page.evaluate(() => [KomaCel.time, KomaCel.project.assets.length, Koma2D.model.name]), [0, 0, 'Untitled']);
    await page.locator('#kProject').fill('Browser integration');
    await page.locator('#kProject').press('Enter');
    await page.locator('#kProject').press('Tab');
    await page.waitForFunction(() => KomaCel.project.name === 'Browser integration' && !KomaCel.sessionStatus().pending && KomaCel.sessionStatus().saved === KomaCel.sessionStatus().revision);
    await page.reload();
    await loaded(page, 'Browser integration');
  });

  await test('Concurrent autosave retains the displaced browser save', async () => {
    const other = await context.newPage();
    try {
      await boot(other);
      await loaded(other, 'Browser integration');
      await page.locator('#kProject').fill('Edited in first tab');
      await page.locator('#kProject').press('Tab');
      await page.waitForFunction(() => KomaCel.project.name === 'Edited in first tab' &&
        KomaCel.sessionStatus().saved === KomaCel.sessionStatus().revision);
      await other.locator('#kProject').fill('Edited in second tab');
      await other.locator('#kProject').press('Tab');
      await other.waitForFunction(() => KomaCel.project.name === 'Edited in second tab' &&
        KomaCel.sessionStatus().saved === KomaCel.sessionStatus().revision);
      await menu(other, '#kLibrary');
      await other.locator('#kCheckpointList option').filter({ hasText: 'Edited in first tab' }).waitFor({ state: 'attached' });
      await other.locator('#kLibraryClose').click();
    } finally { await other.close() }
  });

  await test('Import both legacy archives through the file input', async () => {
    for (const [file, name, count] of [
      ['Naruto-The-Silent-Relay-v17.koma.zip', 'The Silent Relay — V16', 36],
      ['Red-Clover-Episode-01-v23-reframed.koma.zip', 'شبدر سرخ — قسمت ۱ · V18', 75]
    ]) {
      await page.locator('#kFile').setInputFiles('scenarios/' + file);
      await loaded(page, name);
      assert.equal(await page.evaluate(() => KomaCel.project.shots.length), count);
    }
  });

  await test('Open all three demo archives from relative deployment URLs', async () => {
    for (const [name, file] of demos) {
      await menu(page, '#kLibrary');
      assert.equal(await page.getByRole('link', { name: 'Download ' + name + ' ZIP' }).getAttribute('href'), './demos/' + file);
      await page.getByRole('button', { name, exact: true }).click();
      await loaded(page, name);
      await page.locator('#kLibraryDialog').waitFor({ state: 'hidden' });
      const metadata = await page.evaluate(() => KomaCel.project.shots.map(s =>
        [s.actors.length, s.actors.filter(a => a.dialogue.some(d => d.audio && d.envelope?.length)).length,
          s.cameras[0].keys.length, s.plates.foreground.keys.length, s.audioTracks.length]));
      assert.deepEqual(metadata, Array.from({ length: 3 }, () => [2, 1, 2, 2, 1]));
      await page.screenshot({ path: join(output, file.replace('.koma.zip', '-desktop.png')) });
    }
  });

  await test('Plate import, keyframe, validation, undo and redo', async () => {
    await menu(page, '#kPlates');
    const pixel = await page.evaluate(() => {
      const c = Object.assign(document.createElement('canvas'), { width: 128, height: 72 });
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#db1654'; ctx.fillRect(0, 0, 128, 72);
      return c.toDataURL().split(',')[1];
    });
    await page.locator('#kPlateFile').setInputFiles({ name: 'test-plate.png', mimeType: 'image/png', buffer: Buffer.from(pixel, 'base64') });
    await page.waitForFunction(() => KomaCel.project.shots[0].plates.background.name === 'test-plate.png');
    await page.locator('#kPlateForm [name=opacity]').fill('.5');
    await page.locator('#kPlateKey').click();
    assert.equal(await page.evaluate(() => KomaCel.project.shots[0].plates.background.keys[0].values.opacity), .5);
    await page.locator('#kPlateClose').click();
    await page.locator('#kUndo').click();
    assert.equal(await page.evaluate(() => KomaCel.project.shots[0].plates.background.keys.length), 0);
    await page.locator('#kRedo').click();
    assert.equal(await page.evaluate(() => KomaCel.project.shots[0].plates.background.keys.length), 1);
    assert.equal(await page.evaluate(() => {
      const bad = structuredClone(KomaCel.project);
      bad.shots[0].plates.background.keys[0].values.opacity = 3;
      return KomaCel.validate(bad).ok;
    }), false);
  });

  await test('Deterministic authored output and transparent render', async () => {
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      const engine = KomaCel;
      const c = engine.renderFrameAt(0, 320, 180, false);
      engine.enterOrbit17();
      const d = engine.renderFrameAt(0, 320, 180, false);
      const alpha = engine.renderFrameAt(0, 320, 180, true);
      const q = alpha.getContext('2d').getImageData(160, 10, 1, 1).data;
      const pixels = c.getContext('2d').getImageData(160, 10, 1, 1).data;
      return { equal: c.toDataURL() === d.toDataURL(), alpha: q[3], red: pixels[0], green: pixels[1] };
    });
    assert.equal(result.equal, true);
    assert.equal(result.alpha, 0);
    assert.ok(result.red > result.green);
  });

  await test('Authored camera roll changes the output and is undoable', async () => {
    const result = await page.evaluate(() => {
      const studio = KomaCel, camera = studio.project.shots[0].cameras[0];
      studio.action('camera:' + camera.id);
      studio.time = 0;
      const before = studio.renderFrameAt(0, 320, 180).toDataURL();
      studio.change('c.roll', 27);
      const after = studio.renderFrameAt(0, 320, 180).toDataURL();
      const committed = studio.project.shots[0].cameras[0].roll;
      studio.undo();
      return { changed: before !== after, committed, restored: before === studio.renderFrameAt(0, 320, 180).toDataURL() };
    });
    assert.deepEqual(result, { changed: true, committed: 27, restored: true });
  });

  await test('Import soundtrack, assign a role, and edit pan and fades', async () => {
    const bytes = await page.evaluate(async () => {
      const ac = new OfflineAudioContext(1, 12000, 24000);
      const b = ac.createBuffer(1, 12000, 24000), pcm = b.getChannelData(0);
      for (let i = 0; i < pcm.length; i++) pcm[i] = Math.sin(i / 12) * .35;
      return [...new Uint8Array(await KomaCel.pcmWav(b).arrayBuffer())];
    });
    await menu(page, '#kAudio');
    await page.locator('#kAudioFile').setInputFiles({ name: 'Tone.wav', mimeType: 'audio/wav', buffer: Buffer.from(bytes) });
    await page.getByText('Tone.wav', { exact: true }).waitFor();
    await page.locator('[data-audio-edit]').last().click();
    const form = page.locator('#kSoundtrackForm');
    await form.locator('[name=role]').selectOption('ambience');
    await form.locator('[name=pan]').fill('-1');
    await form.locator('[name=fadeIn]').fill('0.12');
    await form.locator('[name=fadeOut]').fill('0.12');
    await form.getByRole('button', { name: 'Apply clip settings' }).click();
    const updated = await page.evaluate(() => {
      const { role, pan, fadeIn, fadeOut } = KomaCel.project.shots[0].audioTracks.at(-1);
      return { role, pan, fadeIn, fadeOut };
    });
    assert.deepEqual(updated, { role: 'ambience', pan: -1, fadeIn: .12, fadeOut: .12 });
    await page.locator('#kCloseAudio').click();
  });

  await test('Checkpoint, save ZIP, and equivalent fresh-session import', async () => {
    await menu(page, '#kLibrary');
    const list = page.locator('#kCheckpointList option');
    await list.first().waitFor();
    const before = await list.count();
    await page.locator('#kCheckpointSave').click();
    await page.waitForFunction(count => document.querySelector('#kCheckpointList').length === count + 1, before);
    await page.locator('#kCheckpointList').selectOption({ index: 0 });
    await download(page, () => page.locator('#kCheckpointDownload').click(), 'checkpoint.koma.zip');
    await page.locator('#kLibraryClose').click();
    const saved = await download(page, () => page.locator('#kSave').click(), 'roundtrip.koma.zip');
    const expected = await page.evaluate(() => { const p = KomaCel.packProduction(); delete p.savedAt; return p });
    const isolated = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    try {
      const other = await isolated.newPage();
      await boot(other);
      await other.locator('#kFile').setInputFiles(saved);
      await loaded(other, 'Where the Moss Remembers');
      const actual = await other.evaluate(() => { const p = KomaCel.packProduction(); delete p.savedAt; return p });
      // Effective editor camera policy is applied on import. Compare production payloads and authored settings.
      assert.deepEqual(actual.threed, expected.threed);
      assert.deepEqual(actual.twod, expected.twod);
      assert.deepEqual(actual.media, expected.media);
      assert.equal(actual.settings.fps, expected.settings.fps);
    } finally { await isolated.close() }
  });

  await test('Render real PNG, exact frame batch, WAV master, stems and WebM files', async () => {
    const answers = [];
    const dialog = async d => {
      if (d.type() === 'prompt' && answers.length) await d.accept(answers.shift());
      else if (d.type() === 'confirm') await d.accept();
      else await d.dismiss();
    };
    page.on('dialog', dialog);
    try {
      await renderDialog(page);
      answers.push('320');
      const png = await download(page, () => page.locator('#kPngAlpha').click(), 'transparent.png');
      const p = await readFile(png);
      assert.equal(p.readUInt32BE(16), 320);
      assert.equal(p.readUInt32BE(20), 180);
      await renderDialog(page);
      answers.push('0', '3', '320');
      const zip = await download(page, () => page.locator('#kFilmBatch').click(), 'frames.zip');
      const sequence = storedZip(await readFile(zip));
      assert.equal(sequence.size, 4);
      assert.equal(JSON.parse(sequence.get('manifest.json')).frames, 3);
      await renderDialog(page);
      const wav = await download(page, () => page.locator('#kFilmAudio').click(), 'master.wav');
      assert.equal((await readFile(wav)).toString('ascii', 0, 4), 'RIFF');
      await renderDialog(page);
      const stems = await download(page, () => page.locator('#kFilmStems').click(), 'stems.zip');
      const channels = storedZip(await readFile(stems));
      assert.deepEqual([...channels.keys()], ['ambience.wav', 'music.wav', 'voice.wav']);
      const ambience = channels.get('ambience.wav');
      assert.equal(ambience.readUInt32LE(24), 48000);
      let left = 0, right = 0, fade = 0;
      for (let i = 0; i < 12000; i++) {
        const sample = Math.abs(ambience.readInt16LE(44 + i * 4));
        if (i < 960) fade += sample;
        if (i >= 9600 && i < 10560) left += sample;
        right += Math.abs(ambience.readInt16LE(46 + i * 4));
      }
      assert.ok(left > fade * 4 && right === 0);

      await renderDialog(page);
      answers.push('640');
      const webm = await download(page, () => page.locator('#kWebM').click(), 'preview.webm');
      assert.equal((await readFile(webm)).readUInt32BE(0), 0x1a45dfa3);
    } finally { page.off('dialog', dialog) }
  });

  await test('Chrome playback, shot reorder, and eight requested viewport sizes', async () => {
    const before = await page.evaluate(() => KomaCel.project.shots.map(s => s.id));
    await page.locator('#kShots button[data-ka="shot:0"]').dragTo(page.locator('#kShots button[data-ka="shot:2"]'));
    const after = await page.evaluate(() => KomaCel.project.shots.map(s => s.id));
    assert.notDeepEqual(after, before);
    assert.deepEqual([...after].sort(), [...before].sort());
    await page.locator('#kPlayFilm').click();
    await page.waitForFunction(() => KomaCel.isPlaying());
    await page.waitForFunction(() => KomaCel.time > .2);
    await page.locator('#kPlayFilm').click();
    await page.keyboard.press('Escape');
    await page.evaluate(() => { document.activeElement?.blur(); KomaCel.setPreviewCamera17('director') });
    await page.waitForFunction(() => !document.querySelector('#kToast').classList.contains('show'));
    for (const [width, height] of [[320,568],[390,844],[430,932],[768,1024],[1024,768],[1366,768],[1920,1080],[2560,1440]]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(w => document.documentElement.scrollWidth <= w, width);
      await page.screenshot({ path: join(output, 'studio-' + width + 'x' + height + '.png'), animations: 'disabled' });
      if (width <= 1050) assert.equal(await page.locator('#kRight').isVisible(), false);
    }
  });

  await test('Touch navigation and compositor on a 390px phone', async () => {
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const phone = await mobile.newPage();
      await boot(phone);
      await phone.locator('[data-nav22="assets"]').tap();
      assert.equal(await phone.locator('#studio3d').evaluate(el => el.classList.contains('showLeft')), true);
      await phone.locator('[data-nav22="stage"]').tap();
      await phone.locator('[data-nav22="tools"]').tap();
      await phone.locator('#kPlates').tap();
      const bounds = await phone.locator('#kPlateDialog').boundingBox();
      assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 390 && bounds.y + bounds.height <= 844);
      const ground = phone.getByLabel('Show 3D ground in camera view');
      const target = phone.locator('label').filter({ has: ground });
      assert.ok((await target.boundingBox()).height >= 44 && (await ground.boundingBox()).width < 30);
      await target.tap();
      assert.equal(await ground.isChecked(), false);
      await phone.screenshot({ path: join(output, 'touch-compositor.png'), animations: 'disabled' });
      await phone.locator('#kPlateClose').tap();
      await phone.locator('[data-nav22="tools"]').tap();
      await phone.locator('#kLegacy').tap();
      assert.equal(await phone.locator('#kWorkspace2D').isVisible(), true);
      assert.equal(await phone.locator('#studio3d').isVisible(), false);
      await phone.locator('#kReturn').tap();
      assert.equal(await phone.locator('#studio3d').isVisible(), true);
    } finally { await mobile.close() }
  });

  await test('Reported render timing and no uncaught browser errors', async () => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const timing = await page.evaluate(() => {
      const engine = KomaCel;
      const samples = [];
      engine.renderFrameAt(0, 640, 360, false);
      for (let i = 0; i < 12; i++) {
        const start = performance.now();
        engine.renderFrameAt(i / 12, 640, 360, false);
        samples.push(performance.now() - start);
      }
      samples.sort((a, b) => a - b);
      return { engine: engine.engine(), count: samples.length, medianFrameMs: samples[6], p95FrameMs: samples[11] };
    });
    await page.evaluate(() => { KomaCel.seekFilm(0); KomaCel.setPreviewCamera17('director') });
    await page.locator('#kPlayFilm').click();
    const preview = await page.evaluate(async () => {
      const stat = document.querySelector('#kMo');
      const samples = [];
      const observer = new MutationObserver(() => {
        const sample = stat.textContent.match(/(\d+) fps/);
        if (sample && Number(sample[1]) > 0) samples.push(Number(sample[1]));
      });
      observer.observe(stat, { childList: true });
      await new Promise(resolve => setTimeout(resolve, 3200));
      observer.disconnect();
      samples.sort((a, b) => a - b);
      return { samples: samples.length, medianFps: samples[Math.floor(samples.length / 2)] ?? null };
    });
    await page.evaluate(() => KomaCel.pause());
    console.log(JSON.stringify({ chrome: browser.version(), ...timing, preview }));
    await context.close();
    assert.deepEqual(errors, []);
  });
} finally {
  await browser.close();
  server?.close();
}
console.log(passed + ' browser checks passed. Artifacts in ' + basename(output));
