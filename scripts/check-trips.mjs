#!/usr/bin/env node
// 用几条熟悉的路线核对「算过路费」：public/router.js + route.txt + toll.json
//   node scripts/check-trips.mjs
// 收费改了以后，这里的数字也要跟着改。
import fs from 'node:fs';
import '../public/router.js';

const pub = new URL('../public/', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, pub), 'utf8');
const N = Trip.load(read('route.txt'), JSON.parse(read('toll.json')));
const place = (n) => { const p = N.places.find((p) => p.name === n); if (!p) throw new Error('找不到地点 ' + n); return p; };

// [从, 到, 总价, 依次付钱的收费站]
const CASES = [
  ['Kuala Lumpur', 'George Town (Penang)', 41.25, 'plus:38>plus:10 E36:0'],
  ['George Town (Penang)', 'Kuala Lumpur', 35.51, 'plus:10>plus:38'], // 离开槟岛不收桥费
  ['Kuala Lumpur', 'Johor Bahru', 34.93, 'plus:54>plus:80 E2:0'],
  ['Kuala Lumpur', 'Melaka (Malacca)', 12.87, 'plus:54>plus:67'],
  ['Changlun', 'Alor Setar', 1.63, 'plus:0 plus:1>plus:2'], // Jitra 另外付一次
  ['Johor Bahru', 'Singapore (Second Link, Tuas)', 8.02, 'E3:1 E3:2'],
  ['Senai', 'Desaru', 13.5, 'sde:0>sde:3'],
  ['Sitiawan', 'Taiping', 11.44, 'wcep:4>wcep:8'],
  ['Kuching', 'Miri', 0, ''],
];
const bad = [];
for (const [a, b, rm, want] of CASES) {
  const r = Trip.find(N, place(a), place(b));
  const got = r.err || r.items.map((t) => t.from.k + (t.from.net ? '>' + t.to?.k : '')).join(' ');
  const ok = !r.err && !r.miss && Math.abs(r.rm - rm) < 0.005 && got === want;
  console.log(`${ok ? 'ok ' : 'BAD'} ${a} → ${b}: RM${r.rm?.toFixed(2)} ${got}`);
  if (!ok) bad.push(a + ' → ' + b);
}
if (Trip.find(N, place('Kuala Lumpur'), place('Kuching')).err !== 'apart') bad.push('西马到东马应该没有路');
console.log(`check-trips: ${CASES.length + 1} 条，${bad.length} 条不对`);
process.exit(bad.length ? 1 : 0);
