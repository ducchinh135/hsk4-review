// Downloads the audio clips and writing pictures of the HSK 3.0 tests listed in data-raw/dragontest/media.json
// (made by scripts/build-exam3.mjs) into public/. Files already there with the right size are skipped.
//   node scripts/fetch-exam3-media.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const media = JSON.parse(fs.readFileSync(path.join(ROOT, 'data-raw/dragontest/media.json'), 'utf8'));
const entries = Object.entries(media);
let done = 0;
let bytes = 0;
const failed = [];

async function get([url, rel]) {
  const file = path.join(ROOT, 'public', rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const type = r.headers.get('content-type') || '';
      if (!/^(audio|image)\//.test(type)) throw new Error('unexpected type ' + type);
      const buf = Buffer.from(await r.arrayBuffer());
      const want = Number(r.headers.get('content-length'));
      if (!buf.length || (want && buf.length !== want)) throw new Error(`size ${buf.length} != ${want}`);
      fs.writeFileSync(file, buf);
      bytes += buf.length;
      return;
    } catch (e) {
      if (attempt === 3) failed.push(`${rel}: ${e.message}`);
    }
  }
}

const queue = entries.filter(([, rel]) => !fs.existsSync(path.join(ROOT, 'public', rel)));
console.log(`${entries.length} files, ${entries.length - queue.length} already there, ${queue.length} to fetch`);
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (queue.length) {
      await get(queue.shift());
      if (++done % 50 === 0) console.log(done, 'done');
    }
  })
);
console.log(`fetched ${done - failed.length} files, ${(bytes / 1048576).toFixed(1)} MB; ${failed.length} failed`);
for (const f of failed) console.log('FAILED', f);
process.exit(failed.length ? 1 : 0);
