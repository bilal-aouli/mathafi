#!/usr/bin/env node
/* تحويل صورة قطعة → GLB عبر Meshy (Image-to-3D REST API).
   الاستعمال:  MESHY_API_KEY=msy_xxx node tools/meshy-generate.mjs a2 assets/piece-of-day.jpg
   كيحفظ models/<id>.glb وكيزيدو فـ js/models.js. (Node 18+). الـ key ما كيتحطش أبدا فـ الموقع.
   راجع الوثائق ديال Meshy إلا تبدلات الحقول: https://docs.meshy.ai */
import fs from 'node:fs/promises';
import path from 'node:path';

const [id, img] = process.argv.slice(2), KEY = process.env.MESHY_API_KEY;
if (!id || !img || !KEY) { console.error('Usage: MESHY_API_KEY=... node tools/meshy-generate.mjs <pieceId> <imagePath>'); process.exit(1); }
const API = 'https://api.meshy.ai/openapi/v1/image-to-3d', H = { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[path.extname(img).toLowerCase()];
if (!mime) throw new Error('Image must be png/jpg/webp');

const dataUri = `data:${mime};base64,${(await fs.readFile(img)).toString('base64')}`;
let r = await fetch(API, { method: 'POST', headers: H, body: JSON.stringify({ image_url: dataUri, should_texture: true, enable_pbr: true }) });
if (!r.ok) throw new Error(`Create failed ${r.status}: ${await r.text()}`);
const taskId = (await r.json()).result; console.log('Task:', taskId);

let t;
for (;;) {
  await new Promise(res => setTimeout(res, 5000));
  r = await fetch(`${API}/${taskId}`, { headers: H }); if (!r.ok) throw new Error(`Poll failed ${r.status}`);
  t = await r.json(); process.stdout.write(`\r${t.status} ${t.progress ?? 0}%   `);
  if (t.status === 'SUCCEEDED') break;
  if (t.status === 'FAILED' || t.status === 'CANCELED') throw new Error(`\nTask ${t.status}: ${t.task_error?.message || ''}`);
}
const glb = t.model_urls?.glb; if (!glb) throw new Error('No GLB in response');
await fs.mkdir('models', { recursive: true });
await fs.writeFile(`models/${id}.glb`, Buffer.from(await (await fetch(glb)).arrayBuffer()));

const f = 'js/models.js', src = await fs.readFile(f, 'utf8'), map = JSON.parse(src.match(/=\s*(\{[\s\S]*?\})\s*;/)[1] || '{}');
map[id] = `models/${id}.glb`;
await fs.writeFile(f, `/* artifact id → ملف GLB (كيتعمر أوتوماتيكيا من tools/meshy-generate.mjs) */\nwindow.MATHAFI_MODELS = ${JSON.stringify(map, null, 2)};\n`);
console.log(`\n✔ models/${id}.glb  →  object-viewer.html?piece=${id}`);
