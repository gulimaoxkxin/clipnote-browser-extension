'use strict';

/**
 * ClipNote 图标生成脚本（纯 Node，无第三方依赖）。
 * 用法：node generate-icons.js
 * 生成 icons/icon16.png、icon32.png、icon48.png、icon128.png。
 */

async function main() {
const fs = await import('node:fs');
const path = await import('node:path');
const zlib = await import('node:zlib');
const __dirname = path.dirname(path.resolve(process.argv[1]));

const OUT = path.join(__dirname, 'icons');
if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });

const PURPLE = [140, 120, 240];
const PURPLE_DARK = [111, 91, 214];
const WHITE = [255, 255, 255];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// 点 (px,py) 到圆角矩形的有符号距离；cx,cy 为中心，hw,hh 为半宽高，r 为圆角半径。
function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const ax = Math.max(qx, 0);
  const ay = Math.max(qy, 0);
  return Math.sqrt(ax * ax + ay * ay) + Math.min(Math.max(qx, qy), 0) - r;
}
// 点 (px,py) 到线段 (ax,ay)-(bx,by) 的距离。
function sdSegment(px, py, ax, ay, bx, by) {
  const bax = bx - ax, bay = by - ay;
  const pax = px - ax, pay = py - ay;
  const t = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * t, pay - bay * t);
}
const cov = (d) => clamp(0.5 - d, 0, 1); // 1px 抗锯齿覆盖率

// src 覆盖到 dst 上（src/dst 均为 [r,g,b,a]）。
function blend(dst, src) {
  const sa = src[3] / 255, da = dst[3] / 255;
  const oa = sa + da * (1 - sa);
  if (oa === 0) return [0, 0, 0, 0];
  return [
    (src[0] * sa + dst[0] * da * (1 - sa)) / oa,
    (src[1] * sa + dst[1] * da * (1 - sa)) / oa,
    (src[2] * sa + dst[2] * da * (1 - sa)) / oa,
    oa * 255
  ];
}

function renderIcon(size) {
  const px = new Float64Array(size * size * 4);
  const bgR = size * 0.24;
  const paper = { x: size * 0.30, y: size * 0.24, w: size * 0.40, h: size * 0.52, r: size * 0.07 };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const cx = x + 0.5, cy = y + 0.5;
      let acc = [0, 0, 0, 0];

      const bg = cov(sdRoundRect(cx, cy, size / 2, size / 2, size / 2, size / 2, bgR));
      if (bg > 0) acc = blend(acc, [PURPLE[0], PURPLE[1], PURPLE[2], bg * 255]);

      const p = cov(sdRoundRect(cx, cy, paper.x + paper.w / 2, paper.y + paper.h / 2, paper.w / 2, paper.h / 2, paper.r));
      if (p > 0) acc = blend(acc, [WHITE[0], WHITE[1], WHITE[2], p * 255]);

      const th = Math.max(0.5, size * 0.03);
      const lx1 = paper.x + paper.w * 0.18, lx2 = paper.x + paper.w * 0.82;
      const ly1 = paper.y + paper.h * 0.32, ly2 = paper.y + paper.h * 0.52;
      const d1 = sdSegment(cx, cy, lx1, ly1, lx2, ly1) - th;
      const d2 = sdSegment(cx, cy, lx1, ly2, paper.x + paper.w * 0.62, ly2) - th;
      const lc = Math.max(cov(d1), cov(d2));
      if (lc > 0) acc = blend(acc, [PURPLE_DARK[0], PURPLE_DARK[1], PURPLE_DARK[2], lc * 255]);

      const i = (y * size + x) * 4;
      px[i] = acc[0]; px[i + 1] = acc[1]; px[i + 2] = acc[2]; px[i + 3] = acc[3];
    }
  }
  return px;
}

/* ---------------- PNG 编码 ---------------- */
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // 位深
  ihdr[9] = 6;  // RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter: None
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const o = rowStart + 1 + x * 4;
      raw[o] = Math.round(clamp(rgba[i], 0, 255));
      raw[o + 1] = Math.round(clamp(rgba[i + 1], 0, 255));
      raw[o + 2] = Math.round(clamp(rgba[i + 2], 0, 255));
      raw[o + 3] = Math.round(clamp(rgba[i + 3], 0, 255));
    }
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

for (const size of [16, 32, 48, 128]) {
  const png = encodePNG(size, renderIcon(size));
  const file = path.join(OUT, `icon${size}.png`);
  fs.writeFileSync(file, png);
  console.log('生成', file, png.length + ' bytes');
}
console.log('完成：请刷新扩展以加载新图标。');

}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
