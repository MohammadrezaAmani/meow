import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const productions = [
  {
    file: 'the-empty-bell', name: 'The Empty Bell', palette: ['#222f4d', '#e3a589', '#927681', '#463c57'],
    style: 'anime', ground: '#90776d', cast: ['Nami', 'Jun'], clothing: ['#bf673f', '#3d6380'],
    shots: ['Before the first strike', 'Listen to the yard', 'The answer'],
    lines: ['If I miss the bell again, will you send me home?', 'Close your eyes. Listen for the space after the echo.', 'There. I can hear where the sound ends.'],
    motion: 'bow', notes: [174, 220, 261, 349], place: 'academy'
  },
  {
    file: 'a-light-in-the-rigging', name: 'A Light in the Rigging', palette: ['#278692', '#f9dfaa', '#517f86', '#1d5866'],
    style: 'paper', ground: '#887764', cast: ['Tavi', 'Inez'], clothing: ['#de9d38', '#406e69'],
    shots: ['Last ferry', 'The wrong lantern', 'Signal home'],
    lines: ['I found the harbor lantern. Then it grew legs.', 'That was a crab. Look up. The light is in the rigging.', 'Three flashes. Tell them we are still here.'],
    motion: 'wave', notes: [196, 293, 392, 440], place: 'harbor'
  },
  {
    file: 'where-the-moss-remembers', name: 'Where the Moss Remembers', palette: ['#133e43', '#e2ce99', '#608476', '#36584f'],
    style: 'gouache', ground: '#687957', cast: ['Edda', 'Sol'], clothing: ['#895872', '#a18c3d'],
    shots: ['The flooded road', 'A name under leaves', 'Leave a stone'],
    lines: ['The map ends at the river. We can turn back.', 'Wait. This stone has my sister’s name.', 'Then we will leave a stone for her and keep walking.'],
    motion: 'point', notes: [147, 220, 247, 293], place: 'ruins'
  }
];

const scratch = mkdtempSync(join(tmpdir(), 'koma-demos-'));
function speak(text, speaker) {
  const path = join(scratch, 'line.wav');
  execFileSync('espeak-ng', ['-v', speaker ? 'en-us+m3' : 'en-us+f3', '-s', '151', '-w', path, text]);
  return readFileSync(path).toString('base64');
}

const browser = await chromium.launch({
  channel: process.env.KOMA_BROWSER || 'chrome',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader']
});
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  await page.goto(process.env.KOMA_URL || 'http://127.0.0.1:8765/');
  await page.evaluate(() => KomaCel.ready);
  for (const spec of productions) {
    const speech = spec.lines.map((line, i) => speak(line, i % 2));
    const result = await page.evaluate(async ({ spec, speech }) => {
      const studio = KomaCel;
      const project = studio.defaultProject();
      const names = ['left', 'right'];
      const stage = project.shots[0];
      const width = 1280, height = 720;
      const duration = 4;
      const rand = i => ((Math.sin(i * 175.86 + 59.31) * 43758.5453) % 1 + 1) % 1;
      function paint(foreground, index) {
        const canvas = Object.assign(document.createElement('canvas'), { width, height });
        const c = canvas.getContext('2d');
        const [top, horizon, distant, near] = spec.palette;
        function polygon(points, color) {
          c.beginPath(); c.moveTo(...points[0]); points.slice(1).forEach(p => c.lineTo(...p)); c.closePath();
          c.fillStyle = color; c.fill();
        }
        function line(points, color, size) {
          c.beginPath(); c.moveTo(...points[0]); points.slice(1).forEach(p => c.lineTo(...p));
          c.strokeStyle = color; c.lineWidth = size; c.lineCap = 'round'; c.stroke();
        }
        if (foreground) {
          for (let side of [0, 1]) for (let i = 0; i < 13; i++) {
            const x = side ? width + 35 : -35, y = 55 + i * 31, dir = side ? -1 : 1;
            const tx = x + dir * (40 + 140 * rand(i + side * 22)), ty = y + 100 * rand(i + 45);
            line([[x, y], [(x + tx) / 2, ty + 10], [tx, ty]], near, 3.5);
            for (let stem = 1; stem < 7; stem++) {
              const u = stem / 7, ax = x + (tx - x) * u, ay = y + (ty - y + 10) * u;
              if (ax < 0 || ax > width) continue;
              const leaf = 8 + rand(stem + i * 7) * 27;
              polygon([[ax, ay], [ax + dir * 12, ay - leaf], [ax + dir * leaf, ay - leaf / 3], [ax + dir * 8, ay + 4]], i % 3 ? near : distant);
            }
          }
        } else {
          const gradient = c.createLinearGradient(0, 0, 0, height * .78);
          gradient.addColorStop(0, top); gradient.addColorStop(.74, horizon); gradient.addColorStop(1, distant);
          c.fillStyle = gradient; c.fillRect(0, 0, width, height);
          const sx = 310 + index * 75, sy = 185 - index * 20;
          const glow = c.createRadialGradient(sx, sy, 19, sx, sy, 175);
          glow.addColorStop(0, '#fff0c8cc'); glow.addColorStop(1, '#fff0c800');
          c.fillStyle = glow; c.fillRect(0, 0, width, height);
          c.fillStyle = '#fff2c9'; c.beginPath(); c.arc(sx, sy, 27, 0, Math.PI * 2); c.fill();
          for (let i = 0; i < 50; i++) {
            const x = width * rand(i + 900), y = 18 + 210 * rand(i + 440);
            c.globalAlpha = .05 + rand(i + 42) * .17;
            line([[x, y], [x + 25, y - 3], [x + 90 * rand(i), y - 6]], '#fff2d6', 1 + rand(i + 9) * 4);
          }
          c.globalAlpha = 1;
          for (let layer = 0; layer < 4; layer++) {
            const ridge = Array.from({ length: 83 }, (_, j) => {
              const x = (j - 1) * 16, k = x / width * 15 + layer * 2.8 + index;
              return [x, 346 + 34 * layer + Math.sin(k) * 44 + Math.cos(k * 1.77) * 21 - rand(j + layer * 90) * 13];
            });
            c.globalAlpha = .46 + layer * .15;
            polygon([...ridge, [width, height], [0, height]], layer < 2 ? distant : near);
          }
          c.globalAlpha = 1;
          if (spec.place === 'harbor') {
            c.fillStyle = '#387d87'; c.fillRect(0, 448, width, 272);
            for (let i = 0; i < 180; i++) {
              const x = rand(i + 442) * width, y = 450 + rand(i + 774) * 270;
              c.globalAlpha = .08 + rand(i + 100) * .46;
              line([[x, y], [x + 12 + rand(i) * 81, y]], i % 3 ? '#a7d7c7' : '#f6daad', 1 + (y - 450) / 105);
            }
            c.globalAlpha = 1;
            polygon([[142, 448], [478, 438], [437, 475], [199, 470]], '#253d43');
            line([[310, 451], [310, 272]], '#344d50', 9);
            polygon([[303, 283], [302, 425], [222, 425]], '#ecdbc3');
            polygon([[320, 291], [405, 412], [320, 424]], '#c7a773');
            line([[310, 280], [174, 444], [450, 441], [310, 280]], '#536761', 1.7);
          } else {
            for (let i = 0; i < 47; i++) {
              const x = rand(i + 203) * width, y = 439 + rand(i + 51) * 67, size = 14 + rand(i) * 48;
              c.globalAlpha = .24 + rand(i + 22) * .46;
              polygon([[x - size, y], [x - size * .5, y - size], [x, y - size * 2.3], [x + size * .65, y - size], [x + size, y]], top);
            }
            c.globalAlpha = 1;
            if (spec.place === 'academy') {
              for (let i = 0; i < 8; i++) {
                const x = i * 110 + 35, y = 428 + 30 * rand(i), h = 47 + 48 * rand(i + 5);
                c.fillStyle = i % 2 ? '#c0977d' : '#a9897f'; c.fillRect(x, y - h, 75, h);
                polygon([[x - 14, y - h + 8], [x + 13, y - h - 25], [x + 64, y - h - 26], [x + 88, y - h + 7]], near);
                for (let j = 0; j < 3; j++) { c.fillStyle = '#e2bc8c'; c.fillRect(x + 11 + j * 20, y - h + 16, 8, 15) }
              }
            } else {
              const x = 995 - index * 100;
              c.fillStyle = '#86917e'; c.fillRect(x - 145, 375, 287, 72);
              for (let i = 0; i < 4; i++) {
                c.fillStyle = '#3a5350'; c.fillRect(x - 121 + 63 * i, 401, 27, 46);
                c.beginPath(); c.arc(x - 108 + 63 * i, 401, 13.5, Math.PI, 0); c.fill();
                for (let j = 0; j < 4; j++) line([[x - 145, 381 + j * 17], [x + 142, 381 + j * 17]], '#a2a083', 1);
              }
            }
          }
          // A painted floor anchors the 3D feet to the same perspective as the backdrop.
          const floor = c.createLinearGradient(0, 478, 0, height);
          floor.addColorStop(0, spec.place === 'harbor' ? '#b49a7b' : spec.ground);
          floor.addColorStop(1, near);
          polygon([[0, 524], [width, 477], [width, height], [0, height]], floor);
          for (let i = 0; i < 360; i++) {
            const x = rand(i + 701) * width, y = 486 + rand(i + 1049) * 234;
            if (y < 524 - 47 * x / width) continue;
            const size = 2 + (y - 480) * .08;
            c.globalAlpha = .12 + rand(i + 15) * .24;
            line([[x, y], [x + size * (1 + rand(i)), y - size * .15]], i % 2 ? horizon : top, .75 + size * .07);
          }
          if (spec.place === 'harbor') {
            c.globalAlpha = .38;
            for (let i = 0; i < 10; i++) line([[513 + 28 * i, 505], [-150 + 190 * i, 720]], top, 2.5);
          }
          c.globalAlpha = 1;
          for (let i = 0; i < 5600; i++) {
            const x = rand(i + 2131) * width, y = rand(i + 99) * height;
            c.globalAlpha = .015 + rand(i + 9901) * .055;
            c.fillStyle = i % 2 ? '#fff1cb' : near;
            c.fillRect(x, y, 1 + rand(i + 495) * 8, 1 + rand(i + 300) * 2);
          }
        }
        return canvas.toDataURL('image/webp', .92);
      }
      const ac = new OfflineAudioContext(1, 1, 22050);
      async function voice(data) {
        const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
        const audio = await ac.decodeAudioData(bytes.buffer);
        const pcm = audio.getChannelData(0), bins = Math.ceil(audio.duration * 48);
        const envelope = Array.from({ length: bins }, (_, i) => {
          const lo = Math.floor(i * pcm.length / bins), hi = Math.floor((i + 1) * pcm.length / bins);
          let power = 0;
          for (let j = lo; j < hi; j++) power += pcm[j] ** 2;
          return Math.min(1, Math.sqrt(power / Math.max(1, hi - lo)) * 4);
        });
        return { audio: 'data:audio/wav;base64,' + data, audioDuration: audio.duration, envelope };
      }
      const score = ac.createBuffer(1, 22050 * duration, 22050);
      const samples = score.getChannelData(0);
      for (let k = 0; k < samples.length; k++) {
        const t = k / 22050;
        for (const [j, note] of spec.notes.entries()) {
          const u = t - j * .39;
          if (u > 0) samples[k] += Math.min(1, u * 31) * Math.exp(-u * 1.9) * Math.sin(2 * Math.PI * note * u) * .15;
        }
        samples[k] += (rand(k + 998) - .5) * .034 * (.5 + .5 * Math.sin(t * 3));
        samples[k] *= Math.min(1, t * 5, (duration - t) * 2);
      }
      const scoreData = await studio.pcmWav(score).arrayBuffer();
      const scoreURL = 'data:audio/wav;base64,' + btoa(Array.from(new Uint8Array(scoreData), c => String.fromCharCode(c)).join(''));
      project.name = spec.name;
      project.look = 'cel';
      project.aspect = 16 / 9;
      project.renderStyle = studio.artLayer(spec.style);
      for (const [i, asset] of project.assets.entries()) {
        asset.id = names[i];
        asset.name = spec.cast[i]; asset.shirt = spec.clothing[i];
        asset.hair = i ? '#5d4344' : '#293c4b';
        asset.iris = i ? '#886646' : '#406d72';
      }
      const plate = (name, src, keys = []) => ({ name, src, values: { x: 0, y: 0, scale: 1, opacity: 1 }, keys });
      const cams = [
        { pos: [2, 2.25, 6.7], target: [0, 1.2, 0], focal: 41 },
        { pos: [1.22, 1.55, 3.55], target: [.7, 1.34, 0], focal: 59 },
        { pos: [-1.25, 1.67, 3.9], target: [-.66, 1.35, 0], focal: 55 }
      ];
      project.shots = await Promise.all(spec.shots.map(async (name, i) => {
        const s = structuredClone(stage), cam = { ...s.cameras[0], ...cams[i], id: 'camera-' + i };
        const actor = i % 2;
        const spoken = await voice(speech[i]);
        const start = .24;
        const art = studio.artLayer(spec.style);
        s.id = 'shot-' + i;
        s.name = name;
        s.duration = Math.max(duration, Math.ceil((spoken.audioDuration + start + .4) * 24) / 24);
        s.ground = spec.ground;
        s.terrain = s.grass = s.groundVisible = false;
        s.objects = [];
        s.cameras = [cam];
        cam.name = ['Establishing', 'Reverse', 'Reaction'][i];
        cam.keys = [0, s.duration].map((t, end) => ({ t, smooth: true, values: {
          px: cam.pos[0] - end * .32, py: cam.pos[1], pz: cam.pos[2] - end * .23,
          tx: cam.target[0], ty: cam.target[1], tz: cam.target[2], focal: cam.focal, ortho: 0
        } }));
        s.sky = spec.palette[0];
        s.environmentStyle = art;
        s.characterStyle = studio.artLayer('anime');
        s.cards = [];
        s.plates = {
          background: plate(spec.place + ' painting ' + (i + 1), paint(false, i)),
          foreground: plate('Foreground branches', paint(true, 0), [
            { t: 0, values: { x: -.008, y: 0, scale: 1.03, opacity: .8 }, smooth: true },
            { t: s.duration, values: { x: .013, y: -.012, scale: 1.03, opacity: .94 } }
          ])
        };
        s.audioTracks = [{ id: 'score-' + i, role: 'music', start: 0, duration: Math.min(duration, s.duration), audio: scoreURL, gain: .22, name: 'Original four-note motif and wind' }];
        s.actors.forEach((a, j) => {
          a.id = 'actor-' + names[j]; a.asset = names[j]; a.name = spec.cast[j];
          a.x = j ? .72 : -.72; a.z = j ? -.13 : .05; a.yaw = j ? -23 : 21;
          a.emotion = j === actor ? 'determined' : 'happy';
          a.clips = i === 0 && j === 0 ? [{ id: 'arrival', type: 'walk', start: 0, duration: 1.3, dx: .5, dz: .07, speed: 1, emotion: 'neutral' }]
            : i > 0 && j === actor ? [{ id: 'gesture', type: spec.motion, start: .65, duration: 1.65, dx: 0, dz: 0, speed: 1, emotion: i === 2 ? 'happy' : 'neutral' }] : [];
          a.dialogue = j === actor ? [{ id: 'dialogue-' + i, text: spec.lines[i], start, duration: spoken.audioDuration, emotion: i === 2 ? 'happy' : 'neutral', intensity: .72, tone: 'normal', language: 'en', gain: .86, ...spoken }] : [];
        });
        return s;
      }));
      studio.importProduction({ format: 'koma-studio-v10', version: 10, threed: project, twod: Koma2D.empty(spec.name) });
      return [...new Uint8Array(await studio.makeProjectZip(studio.packProduction()).arrayBuffer())];
    }, { spec, speech });
    writeFileSync(new URL('../demos/' + spec.file + '.koma.zip', import.meta.url), Buffer.from(result));
    console.log(spec.name, result.length, 'bytes');
  }
} finally {
  await browser.close();
  rmSync(scratch, { recursive: true, force: true });
}
