import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = id => document.getElementById(id);
const isTouch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
if (isTouch) document.body.classList.add('touch');
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

/* ---------- retro audio ---------- */

const sound = new Audio('sound.mp3');
sound.play();


/* ---------- renderer / adaptive resolution ---------- */
const canvas = $('c');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x78c8f0);
scene.fog = new THREE.FogExp2(0x78c8f0, 0.00115);
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 2600);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.BasicShadowMap;

let pixelMode = true;
let pixelScale = isTouch ? 3 : 2.25;
function resize() {
    const w = innerWidth, h = innerHeight, s = pixelMode ? pixelScale : Math.max(1, 1 / Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
    renderer.setSize(Math.max(280, Math.floor(w / s)), Math.max(200, Math.floor(h / s)), false);
    canvas.classList.toggle('hd', !pixelMode);
    camera.aspect = w / h; camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.minDistance = 24; controls.maxDistance = 980; controls.maxPolarAngle = Math.PI / 2.06;
controls.enabled = false;

/* ---------- lights ---------- */
const hemi = new THREE.HemisphereLight(0xc4eeff, 0x6b471e, 1.65); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe6a3, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
const SH = 120; Object.assign(sun.shadow.camera, { near: 50, far: 900, left: -SH, right: SH, top: SH, bottom: -SH });
sun.shadow.bias = -0.0008;
scene.add(sun, sun.target);
const SUN_OFF = new THREE.Vector3(-240, 380, 190);
const rim = new THREE.DirectionalLight(0x52e5ff, .9); rim.position.set(260, 160, -240); scene.add(rim);
const body = new THREE.Mesh(new THREE.BoxGeometry(28, 28, 28), new THREE.MeshBasicMaterial({ color: 0xfff2a6, fog: false }));
body.position.set(-360, 460, 260); scene.add(body);

const starGeo = new THREE.BufferGeometry(), sp = new Float32Array(900 * 3);
for (let i = 0; i < 900; i++) {
    const th = Math.random() * 6.283, ph = Math.random() * 1.45;
    sp[i * 3] = Math.cos(th) * Math.sin(ph) * 1150; sp[i * 3 + 1] = Math.cos(ph) * 1150 + 40; sp[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * 1150;
}
starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 5, transparent: true, opacity: 0, fog: false });
scene.add(new THREE.Points(starGeo, starMat));

/* ---------- pixel textures / materials ---------- */
function pixTex(base, pal, grid = 32, brick = false) {
    const c = document.createElement('canvas'); c.width = c.height = grid;
    const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, grid, grid);
    if (brick) {
        x.fillStyle = pal[0];
        for (let y = 0; y < grid; y += 8) { x.fillRect(0, y, grid, 1); for (let u = (y / 8) % 2 ? 8 : 0; u < grid; u += 16) x.fillRect(u, y, 1, 8); }
    }
    for (let i = 0; i < (brick ? 60 : 200); i++) { x.fillStyle = pal[i % pal.length]; const s = 1 + (Math.random() * 2 | 0); x.fillRect(Math.random() * grid | 0, Math.random() * grid | 0, brick ? 2 : s, brick ? 1 : s); }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
}
const tGold = pixTex('#e0a324', ['#b37412', '#ffe36e', '#ffcf40', '#965d08'], 32, true);
const tOre = pixTex('#c98b1e', ['#ffdf5e', '#f5b427', '#8c5611', '#fff099']);
const tDia = pixTex('#28d7eb', ['#a6ffff', '#0d88c9', '#6cf3ff', '#fff']);
const tStone = pixTex('#525d6e', ['#374152', '#738094', '#262e3d', '#8e9bad'], 32, true);
const tWood = pixTex('#6e4423', ['#4a2b13', '#8c5a32', '#381f0c'], 16);
const mk = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? .82, metalness: o.m ?? .05, flatShading: true, map: o.map || null, emissive: o.e ?? 0, emissiveIntensity: o.ei ?? 0 });
const M = {
    gold: mk(0xf7bd28, { r: .35, m: .45, map: tGold }), goldB: mk(0xffe46b, { r: .25, m: .5, e: 0x593a00, ei: .3 }),
    goldD: mk(0x9e6314, { r: .55, m: .3, map: tGold }), ore: mk(0xd49622, { r: .45, m: .35, map: tOre }),
    dia: mk(0x2be3f7, { r: .15, m: .25, map: tDia, e: 0x0a6a8c, ei: .6 }), diaL: mk(0xb8ffff, { r: .1, m: .2, e: 0x2cb4d8, ei: .7 }),
    diaD: mk(0x0973b5, { r: .25, m: .3 }), ame: mk(0x9b66f5, { r: .2, m: .2, e: 0x4b1f9a, ei: .6 }),
    stone: mk(0x586375, { r: .85, map: tStone }), dark: mk(0x273142, { r: .9 }), wood: mk(0x6e4423, { r: .85, map: tWood }),
    leaf: mk(0x3a8c3d, { r: .8 }), lime: mk(0x6eb846, { r: .75 }), red: mk(0xc92a3e, { r: .7 }), fire: mk(0xff7b1c, { r: .3, e: 0xff5500, ei: 1.2 })
};
const dummy = new THREE.Object3D();
function box(x, y, z, w, h, d, mat, parent = scene, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
const rndCircle = (cx, cz, r) => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r; return { x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d }; };

/* ---------- terrain (analytic + cached height grid for speed) ---------- */
const islandR = (x, z) => Math.hypot(x / 235, z / 210) + Math.sin(x * .032) * .028 + Math.cos(z * .038) * .028 + Math.sin((x - z) * .024) * .022;
const pk = (x, z, cx, cz, r, h, p = 1.65) => Math.pow(Math.max(0, 1 - Math.hypot(x - cx, z - cz) / r), p) * h;
function terrainH(x, z) {
    const r = islandR(x, z); if (r > 1.06) return -6;
    const hills = Math.sin(x * .042) * 4.5 + Math.cos(z * .048) * 4.5 + Math.sin((x + z) * .03) * 5.5;
    const f = Math.max(0, 1 - Math.hypot(x + 24, z - 8) / 52) * .82;
    const raw = 6.5 + (1 - r) * 16 + hills + pk(x, z, -102, -62, 102, 74, 1.55) + pk(x, z, -142, -25, 65, 46, 1.6) + pk(x, z, 108, -95, 96, 88, 1.5) + pk(x, z, 142, -45, 68, 48, 1.6) + pk(x, z, 12, 85, 92, 34, 1.7);
    return raw * (1 - f) + 21.5 * f;
}
const GN = 260, GS = 520, grid = new Float32Array((GN + 1) * (GN + 1));
for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) grid[j * (GN + 1) + i] = terrainH(i / GN * GS - GS / 2, j / GN * GS - GS / 2);
function H(x, z) {
    const u = clamp((x + GS / 2) / GS * GN, 0, GN - .001), v = clamp((z + GS / 2) / GS * GN, 0, GN - .001);
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, W = GN + 1, a = grid[j * W + i], b = grid[j * W + i + 1], c = grid[(j + 1) * W + i], d = grid[(j + 1) * W + i + 1];
    return lerp(lerp(a, b, fu), lerp(c, d, fu), fv);
}

{
    const g = new THREE.PlaneGeometry(GS, GS, 180, 180); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
    const cG = new THREE.Color(0x418c38), cL = new THREE.Color(0x74bd48), cS = new THREE.Color(0xedd079), cR = new THREE.Color(0x6d7785), cGo = new THREE.Color(0xebae2d), cD = new THREE.Color(0x44bed1), cP = new THREE.Color(0xd9a738);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = terrainH(x, z), r = islandR(x, z); p.setY(i, y);
        c.copy(cG); if (y < 3.2 || r > .89) c.copy(cS); else if (y > 21) c.copy(cL); if (y > 35) c.copy(cR);
        if (Math.hypot(x + 108, z + 55) < 105 && y > 18) c.copy(cGo);
        if (Math.hypot(x - 112, z + 85) < 98 && y > 20) c.copy(cD);
        if (Math.hypot(x + 24, z - 8) < 38) c.copy(cP);
        c.multiplyScalar(.92 + ((Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 43758.5453) % 1) * .15);
        cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    const t = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9 }));
    t.receiveShadow = true; t.castShadow = true; scene.add(t);
}

/* ---------- ocean ---------- */
const ocean = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshStandardMaterial({ color: 0x1388c7, roughness: .22, metalness: .18, flatShading: true }));
ocean.rotation.x = -Math.PI / 2; ocean.position.y = -3.8; ocean.receiveShadow = true; scene.add(ocean);
const foamG = new THREE.RingGeometry(222, 232, 72); foamG.rotateX(-Math.PI / 2);
const foam = new THREE.Mesh(foamG, new THREE.MeshBasicMaterial({ color: 0xa6f2ff, transparent: true, opacity: .55, side: THREE.DoubleSide }));
foam.position.y = -3.55; scene.add(foam);
const WAVES = 160, waveMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(4, .18, 1.2), new THREE.MeshBasicMaterial({ color: 0x6ce0ff }), WAVES);
const waves = Array.from({ length: WAVES }, () => { const a = Math.random() * 6.283, d = 245 + Math.random() * 600; return { x: Math.cos(a) * d, z: Math.sin(a) * d, s: .6 + Math.random() * 1.6, ph: Math.random() * 6.283 }; });
waveMesh.frustumCulled = false; scene.add(waveMesh);

/* ---------- Sheru Bhai ---------- */
const sheru = new THREE.Group(), parts = new THREE.Group(); sheru.add(parts);
const fur = mk(0xf3eee0, { r: .95 }), mane = mk(0xfff7df, { r: 1 }), muz = mk(0xc99a65, { r: .9 }), suit = mk(0xf1f2ee, { r: .85 }), blk = mk(0x171b25, { r: .35 }), chain = mk(0xffc928, { m: .75, r: .25, e: 0x5a3500, ei: .15 });
box(0, 3.25, 0, 3.15, 3.5, 1.8, suit, parts); box(-1.95, 3.2, 0, .9, 3, 1.05, suit, parts); box(1.95, 3.2, 0, .9, 3, 1.05, suit, parts);
const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-.82, 1.65, 0); legR.position.set(.82, 1.65, 0); parts.add(legL, legR);
box(0, -.65, 0, .95, 2, 1.05, suit, legL); box(0, -.65, 0, .95, 2, 1.05, suit, legR);
box(-.82, .35, -.28, 1.05, .55, 1.65, blk, parts); box(.82, .35, -.28, 1.05, .55, 1.65, blk, parts);
box(0, 7.25, 0, 4.65, 4.5, 3.7, mane, parts); box(0, 7.45, -.58, 3.25, 3.25, 2.75, fur, parts);
box(-1.75, 9.35, -.2, 1, 1.15, 1, mane, parts); box(1.75, 9.35, -.2, 1, 1.15, 1, mane, parts);
box(0, 6.45, -1.95, 1.55, 1, .8, muz, parts); box(0, 6.95, -2.28, .55, .35, .25, blk, parts);
box(-.78, 8, -1.99, 1.15, .58, .28, blk, parts); box(.78, 8, -1.99, 1.15, .58, .28, blk, parts); box(0, 8, -2.05, .45, .2, .3, chain, parts);
box(0, 4.75, -.98, 2.2, .22, .22, chain, parts); box(0, 4.42, -1, .55, .65, .25, chain, parts);
scene.add(sheru);

const P = { active: true, yaw: 0, pitch: .32, dist: 19, vx: 0, vz: 0, vy: 0, grounded: true, phase: 0, keys: {}, joy: { x: 0, y: 0 }, runBtn: false, jumpQueued: false };
sheru.position.set(-24, H(-24, 58), 58);
camera.position.set(-24, sheru.position.y + 12, 80);

/* ---------- landmarks ---------- */
const palace = new THREE.Group(), PX = -24, PZ = 8; palace.position.set(PX, H(PX, PZ), PZ); scene.add(palace);
box(0, 1.5, 0, 68, 3, 58, M.stone, palace); box(0, 4, 0, 62, 2, 52, M.goldD, palace); box(0, 5.5, 0, 56, 1.5, 46, M.goldB, palace);
for (let s = 0; s < 6; s++) { box(0, .6 + s * .9, 31 - s * 1.4, 16, 1.1, 2.2, M.gold, palace); box(0, 1.2 + s * .9, 31 - s * 1.4, 8, .25, 2.3, M.red, palace); }
box(0, 17, 0, 38, 22, 30, M.gold, palace); box(0, 29, 0, 42, 2.5, 34, M.goldB, palace);
for (const px of [-16, -8, 8, 16]) { box(px, 17, 16.5, 2.2, 21, 2.2, M.goldB, palace); box(px, 17, -16.5, 2.2, 21, 2.2, M.goldB, palace); }
box(0, 13, 15.5, 12, 15, 3, M.goldD, palace); box(0, 12, 16.2, 7, 12, 1.5, M.dark, palace);
for (const wx of [-13, -6.5, 6.5, 13]) box(wx, 18, 15.2, 2.4, 6.5, .6, M.diaL, palace);
for (const [tx, tz] of [[-22, -17], [22, -17], [-22, 17], [22, 17]]) {
    box(tx, 21, tz, 9.5, 32, 9.5, M.gold, palace); box(tx, 38, tz, 11.5, 2, 11.5, M.goldB, palace); box(tx, 42, tz, 6, 6, 6, M.goldD, palace);
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(3.2, 0), M.diaL); sp.position.set(tx, 47.5, tz); sp.scale.y = 1.6; palace.add(sp);
}
box(0, 39, 0, 15, 18, 15, M.goldD, palace); box(0, 49, 0, 18, 2.5, 18, M.goldB, palace); box(0, 57, 0, 8, 14, 8, M.gold, palace);
const crown = new THREE.Group(); crown.position.y = 72; palace.add(crown);
const crownCore = new THREE.Mesh(new THREE.OctahedronGeometry(4.5, 0), M.goldB); crown.add(crownCore);
const halo = new THREE.Mesh(new THREE.TorusGeometry(7.5, .6, 6, 16), M.diaL); halo.rotation.x = Math.PI / 2; crown.add(halo);
const flames = [];
for (const [bx, bz] of [[-9, 22], [9, 22], [-9, 31], [9, 31]]) {
    box(bx, 7.2, bz, 2.2, 2.5, 2.2, M.dark, palace);
    const f = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), M.fire); f.position.set(bx, 9.3, bz); palace.add(f); flames.push(f);
}
const glow = new THREE.PointLight(0xffb833, 40, 90); glow.position.set(PX, H(PX, PZ) + 14, PZ + 24); scene.add(glow);

// river + bridge
const rp = [[-102, -55], [-76, -22], [-56, 18], [-22, 52], [24, 82], [75, 130]].map(([x, z]) => new THREE.Vector3(x, H(x, z) + .6, z));
const river = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 70, 3.2, 6, false), new THREE.MeshStandardMaterial({ color: 0xffc629, emissive: 0xb86b07, emissiveIntensity: .55, metalness: .55, roughness: .2, flatShading: true }));
river.scale.y = .35; scene.add(river);
const bridge = new THREE.Group(); bridge.position.set(-22, H(-22, 52) + 1.5, 52); bridge.rotation.y = .65;
box(0, 1.2, 0, 14, 1.2, 8, M.goldB, bridge); box(0, 2.6, 3.6, 14, 1.4, .8, M.goldD, bridge); box(0, 2.6, -3.6, 14, 1.4, .8, M.goldD, bridge); scene.add(bridge);

const fallDrops = [];
function waterfall(x, z) {
    const top = H(x, z) + 4, h = top + 3.5, g = new THREE.Group(); g.position.set(x, -3.5, z);
    box(0, h / 2, 0, 5.5, h, 2.2, M.goldB, g, false);
    for (let i = 0; i < 20; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 1.1), M.goldB); d.position.set((Math.random() - .5) * 5.2, Math.random() * h, 1.4); g.add(d); fallDrops.push({ m: d, h, v: 14 + Math.random() * 10 }); }
    scene.add(g);
}
waterfall(-135, 5); waterfall(125, -162);

// mine
const mine = new THREE.Group(); mine.position.set(-78, H(-78, -42), -42); mine.rotation.y = .6;
box(-4.5, 4, 0, 1.6, 8, 8, M.wood, mine); box(4.5, 4, 0, 1.6, 8, 8, M.wood, mine); box(0, 8.2, 0, 11.5, 1.6, 8.5, M.wood, mine); box(0, 4, -1.5, 7.5, 7.5, 3, M.dark, mine);
box(-1.4, .3, 5, .4, .4, 14, M.stone, mine); box(1.4, .3, 5, .4, .4, 14, M.stone, mine); box(0, 1.8, 6, 3.4, 2.2, 4.5, M.goldD, mine); box(0, 3, 6, 2.8, 1.2, 3.8, M.goldB, mine); scene.add(mine);

function instanced(geo, mat, n, place, shadow = true) {
    const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = shadow; m.receiveShadow = true;
    for (let i = 0; i < n; i++) { place(i); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
    m.frustumCulled = false; scene.add(m); return m;
}
instanced(new THREE.DodecahedronGeometry(1, 0), M.ore, 240, i => {
    const p = rndCircle(-106, -55, 92), s = 1.4 + Math.random() * 4.5; dummy.position.set(p.x, H(p.x, p.z) + s * .25, p.z);
    dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); dummy.scale.set(s, s * (.7 + Math.random() * .6), s);
});

// diamond land
function heroCrystal(x, z, s, mat) {
    const g = new THREE.Group(); g.position.set(x, H(x, z), z);
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), mat); c.scale.set(.72, 1.85, .72); c.position.y = s * 1.45; c.castShadow = true; g.add(c);
    box(0, s * .3, 0, s * 1.15, s * .65, s * 1.15, M.diaD, g); scene.add(g);
}
heroCrystal(108, -95, 25, M.diaL); heroCrystal(84, -86, 15, M.dia); heroCrystal(132, -106, 18, M.diaL); heroCrystal(118, -62, 14, M.ame); heroCrystal(144, -44, 16, M.dia);
const shards = [], spireTop = H(108, -95) + 46;
for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), i % 2 ? M.ame : M.diaL); s.scale.set(.6, 1.9, .6); scene.add(s); shards.push({ m: s, a: i / 8 * 6.283, r: 24 + (i % 2) * 6, h: (i % 3) * 5 }); }
const crysGeo = new THREE.OctahedronGeometry(1, 0); crysGeo.scale(.65, 1.8, .65);
instanced(crysGeo, M.dia, 260, i => {
    let p; do { p = rndCircle(112, -82, 88); } while (islandR(p.x, p.z) > .88);
    const s = 1.5 + Math.random() * 5.2; dummy.position.set(p.x, H(p.x, p.z) + s * .9, p.z);
    dummy.rotation.set((Math.random() - .5) * .35, Math.random() * 3.14, (Math.random() - .5) * .35); dummy.scale.setScalar(s);
});

// caves (emissive crystals, no extra lights)
function cave(cx, cz, ry) {
    const g = new THREE.Group(); g.position.set(cx, H(cx, cz), cz); g.rotation.y = ry;
    box(-9, 6, 0, 6, 13, 10, M.stone, g); box(9, 6, 0, 6, 13, 10, M.stone, g); box(0, 13.5, 0, 24, 4.5, 11, M.dark, g);
    box(0, 6, -3.2, 13, 11, 2, new THREE.MeshBasicMaterial({ color: 0x030c1a }), g, false);
    for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.1 + Math.random() * 1.6, 0), i % 3 ? M.diaL : M.ame); c.scale.set(.65, 2.1, .65); c.position.set((Math.random() - .5) * 18, 1.5 + Math.random() * 9, 2 + Math.random() * 4); g.add(c); }
    scene.add(g);
}
cave(148, -24, -.5); cave(-162, 32, .9); cave(22, -168, .1);

// forests
const trees = [];
for (let i = 0; i < 220; i++) { const p = rndCircle(0, 0, 200), y = H(p.x, p.z); if (islandR(p.x, p.z) > .84 || y < 5 || Math.hypot(p.x + 24, p.z - 8) < 42) continue; trees.push({ ...p, y, s: .8 + Math.random() * .7 }); }
const n = trees.length;
const trunk = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 5.5, 1.6), M.wood, n), can = new THREE.InstancedMesh(new THREE.BoxGeometry(5.5, 4.5, 5.5), M.leaf, n), top = new THREE.InstancedMesh(new THREE.BoxGeometry(3.5, 3, 3.5), M.lime, n);
const tG = new THREE.Color(0xffcf40), tC = new THREE.Color(0x4be8ff), tN = new THREE.Color(0xffffff);
trees.forEach((t, i) => {
    dummy.rotation.set(0, i * 1.7 % 3.14, 0); dummy.scale.setScalar(t.s);
    dummy.position.set(t.x, t.y + 2.5 * t.s, t.z); dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix);
    dummy.position.y = t.y + 6.2 * t.s; dummy.updateMatrix(); can.setMatrixAt(i, dummy.matrix);
    dummy.position.y = t.y + 9 * t.s; dummy.updateMatrix(); top.setMatrixAt(i, dummy.matrix);
    const c = t.x < -45 && t.z < 10 ? tG : t.x > 55 && t.z < -20 ? tC : tN; can.setColorAt(i, c); top.setColorAt(i, c);
});
for (const m of [trunk, can, top]) { m.castShadow = true; m.frustumCulled = false; scene.add(m); }

/* ---------- coin & cash rain ---------- */
const COINS = 110, CASH = 60;
const coinM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.62, .62, .16, 8), new THREE.MeshStandardMaterial({ color: 0xffc928, metalness: .78, roughness: .22, emissive: 0x6a3b00, emissiveIntensity: .12 }), COINS);
const cashM = new THREE.InstancedMesh(new THREE.BoxGeometry(1.65, .12, .82), new THREE.MeshStandardMaterial({ color: 0x58c978, roughness: .72, side: THREE.DoubleSide }), CASH);
coinM.frustumCulled = cashM.frustumCulled = false;
function rainPt() { for (let i = 0; i < 40; i++) { const x = (Math.random() - .5) * 420, z = (Math.random() - .5) * 390; if (islandR(x, z) < .91) return { x, z }; } return { x: 0, z: 0 }; }
const mkDrop = fall => { const p = rainPt(); return { x: p.x, z: p.z, y: H(p.x, p.z) + 20 + Math.random() * 110, f: fall + Math.random() * 12, sp: Math.random() * 6.28, w: Math.random() * 6.28 }; };
const coins = Array.from({ length: COINS }, () => mkDrop(18)), cash = Array.from({ length: CASH }, () => mkDrop(15));
scene.add(coinM, cashM);

/* ---------- sky life ---------- */
const clouds = [], cMat = new THREE.MeshBasicMaterial({ color: 0xf5fcff });
for (let i = 0; i < 18; i++) {
    const g = new THREE.Group(); for (let p = 0, k = 3 + Math.random() * 3 | 0; p < k; p++) box(p * 8, Math.random() * 2.5, (Math.random() - .5) * 6, 11, 4.5, 9, cMat, g, false);
    g.position.set((Math.random() - .5) * 950, 115 + Math.random() * 90, (Math.random() - .5) * 950); scene.add(g); clouds.push({ g, s: 2 + Math.random() * 3 });
}
const birds = [];
for (let i = 0; i < 10; i++) {
    const g = new THREE.Group(); box(0, 0, 0, 1.2, .8, 3.2, M.goldB, g, false);
    const l = box(-2.2, .2, 0, 3.2, .25, 1.6, M.diaL, g, false), r = box(2.2, .2, 0, 3.2, .25, 1.6, M.diaL, g, false); scene.add(g);
    birds.push({ g, l, r, cx: (Math.random() - .5) * 140, cz: (Math.random() - .5) * 140, rad: 50 + Math.random() * 90, h: 65 + Math.random() * 55, sp: .28 + Math.random() * .22, ph: Math.random() * 6.28 });
}
{
    const mg = new THREE.BufferGeometry(), pos = new Float32Array(400 * 3), col = new Float32Array(400 * 3);
    for (let i = 0; i < 400; i++) { pos.set([(Math.random() - .5) * 440, 12 + Math.random() * 115, (Math.random() - .5) * 440], i * 3); col.set(i % 2 ? [.35, .95, 1] : [1, .86, .3], i * 3); }
    mg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); mg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    window.__motes = new THREE.Points(mg, new THREE.PointsMaterial({ size: 2.2, vertexColors: true, transparent: true, opacity: .85 })); scene.add(window.__motes);
}

/* ---------- relic chests ---------- */
const RELICS = [
    { n: 'CROWN OF SOL', i: '👑', p: [-24, 29], d: 'Forged from pure sun-gold atop the Royal Terrace of the Golden Palace.' },
    { n: 'HEART OF DIAMOND', i: '💎', p: [108, -76], d: 'An eternal prism crystal humming with celestial frost beneath the Grand Spire.' },
    { n: 'ROYAL PICKAXE', i: '⛏️', p: [-74, -34], d: 'Left behind by the ancient dwarven miners of Gold Peak.' },
    { n: 'ABYSSAL GEODE', i: '🔮', p: [148, -14], d: 'Discovered at the threshold of the Whispering Crystal Cavern.' },
    { n: 'SUNSTONE GOBLET', i: '🏆', p: [-126, 12], d: 'Filled with shimmering liquid gold near the Molten Cascade.' },
    { n: 'PRISM COMPASS', i: '🧭', p: [15, 88], d: 'Points toward hidden treasure veins across the Southern Bluff.' },
    { n: 'TIDAL PEARL', i: '🦪', p: [175, 72], d: 'Washed ashore on the eastern coral beaches of the Lost Kingdom.' }
];
const chests = [], found = new Set();
RELICS.forEach((r, id) => {
    r.id = id; const s = document.createElement('div'); s.className = 's'; s.id = 'slot' + id; s.title = r.n; s.textContent = '❓'; $('slots').appendChild(s);
    const g = new THREE.Group(); g.position.set(r.p[0], H(...r.p) + .5, r.p[1]);
    box(0, 1.2, 0, 4.2, 2.2, 3, M.wood, g); box(0, 1.2, 0, 4.4, .5, 3.2, M.goldB, g); const lid = box(0, 2.7, 0, 4.3, 1.2, 3.1, M.gold, g);
    const bc = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), M.goldB); bc.position.y = 6.2; g.add(bc);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.4, 1.6, 26, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: .28, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = 14; g.add(beam);
    g.traverse(o => { if (o.isMesh) o.userData.relic = r; });
    scene.add(g); chests.push({ g, lid, bc, beam, r });
});
let toastTimer = 0;
function discover(r) {
    const isNew = !found.has(r.id); found.add(r.id);
    const s = $('slot' + r.id); s.textContent = r.i; s.classList.add('f');
    $('rc').textContent = `${found.size} / 7`;
    if (found.size === 7) $('hint').textContent = '🎉 ALL 7 RELICS UNLOCKED! You are the Supreme Monarch of Gold & Diamond!';
    const c = chests[r.id]; c.lid.rotation.x = -.75; c.lid.position.set(0, 3.2, -.8); c.beam.visible = false;
    if (isNew) { sound.chime(); $('tt').textContent = `${r.i} ${r.n}`; $('td').textContent = r.d; $('toast').classList.add('v'); clearTimeout(toastTimer); toastTimer = setTimeout(closeToast, 4500); }
}
window.closeToast = () => $('toast').classList.remove('v');

/* ---------- input: keyboard / pointer / joystick ---------- */
addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    P.keys[k] = true; if (k === ' ') P.jumpQueued = true;
});
addEventListener('keyup', e => { P.keys[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { P.keys = {}; P.look = null; });
document.addEventListener('visibilitychange', () => { P.keys = {}; });

let down = null, lookId = null, lx = 0, ly = 0;
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
canvas.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (P.active && lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture?.(e.pointerId); }
});
canvas.addEventListener('pointermove', e => {
    if (!P.active || e.pointerId !== lookId) return;
    const k = e.pointerType === 'touch' ? .0075 : .006;
    P.yaw -= (e.clientX - lx) * k; P.pitch = clamp(P.pitch + (e.clientY - ly) * k * .8, -.1, 1.15); lx = e.clientX; ly = e.clientY;
});
const endLook = e => { if (e.pointerId === lookId) lookId = null; };
canvas.addEventListener('pointercancel', endLook);
canvas.addEventListener('pointerup', e => {
    endLook(e);
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || performance.now() - down.t > 450) return;
    ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(chests.map(c => c.g), true)[0];
    if (hit?.object.userData.relic) discover(hit.object.userData.relic);
});
canvas.addEventListener('wheel', e => { if (P.active) { P.dist = clamp(P.dist + e.deltaY * .02, 9, 48); e.preventDefault(); } }, { passive: false });
canvas.addEventListener('dblclick', () => flyTo('overview'));
canvas.addEventListener('contextmenu', e => e.preventDefault());

// virtual joystick
const joy = $('joy'), knob = $('knob'); let joyId = null;
function joyMove(e) {
    const r = joy.getBoundingClientRect(), R = r.width / 2;
    let dx = (e.clientX - (r.left + R)) / R, dy = (e.clientY - (r.top + R)) / R; const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    P.joy.x = Math.abs(dx) < .1 ? 0 : dx; P.joy.y = Math.abs(dy) < .1 ? 0 : dy;
    knob.style.transform = `translate(${dx * R * .55}px,${dy * R * .55}px)`;
}
joy.addEventListener('pointerdown', e => { e.preventDefault(); joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyMove(e); });
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; P.joy.x = P.joy.y = 0; knob.style.transform = ''; };
joy.addEventListener('pointerup', joyEnd); joy.addEventListener('pointercancel', joyEnd);
$('bj').addEventListener('pointerdown', e => { e.preventDefault(); P.jumpQueued = true; });
$('br').addEventListener('pointerdown', e => { e.preventDefault(); P.runBtn = !P.runBtn; $('br').classList.toggle('p', P.runBtn); });
document.addEventListener('gesturestart', e => e.preventDefault());

/* ---------- camera views / UI ---------- */
const VIEWS = {
    overview: ['KINGDOM OVERVIEW', [310, 240, 340], [0, 28, 0]], temple: ['GRAND GOLDEN PALACE', [-24, 92, 118], [-24, 38, 8]],
    gold: ['GOLD PEAKS & MINE', [-185, 132, 35], [-102, 46, -55]], diamond: ['DIAMOND SPIRE LAND', [215, 145, -185], [108, 48, -95]],
    cave: ['WHISPERING CRYSTAL CAVE', [212, 72, -58], [148, 22, -24]], falls: ['MOLTEN GOLD CASCADE', [-215, 88, 65], [-135, 22, 5]]
};
let flight = null, tour = false, tourIdx = 0, tourT = 0; const keys = Object.keys(VIEWS);
function setPlay(on) {
    P.active = on; controls.enabled = !on; $('b-play').textContent = on ? '🦁 PLAY: ON' : '🦁 PLAY: OFF'; $('b-play').classList.toggle('on', on);
    $('hintbar').style.display = on ? '' : 'none'; $('touch').style.display = on ? '' : 'none';
    if (on) { flight = null; P.joy.x = P.joy.y = 0; }
}
window.togglePlay = () => { setPlay(!P.active); if (P.active) { $('rname').textContent = 'EXPLORING'; document.querySelectorAll('#views button').forEach(b => b.classList.remove('on')); } };
window.flyTo = (key, fromTour) => {
    const v = VIEWS[key]; if (!v) return;
    if (P.active) setPlay(false);
    if (!fromTour && tour) { tour = false; $('b-tour').textContent = '🎬 TOUR: OFF'; $('b-tour').classList.remove('on'); }
    document.querySelectorAll('#views button').forEach(b => b.classList.remove('on')); $('v-' + key).classList.add('on');
    $('rname').textContent = v[0];
    flight = { sp: camera.position.clone(), ep: new THREE.Vector3(...v[1]), st: controls.target.clone(), et: new THREE.Vector3(...v[2]), t: 0 };
    if (isTouch) $('menu').classList.remove('open');
};
controls.addEventListener('start', () => { flight = null; });
window.toggleMenu = () => $('menu').classList.toggle('open');
window.toggleTour = () => { tour = !tour; $('b-tour').textContent = tour ? '🎬 TOUR: ON' : '🎬 TOUR: OFF'; $('b-tour').classList.toggle('on', tour); if (tour) { tourIdx = (tourIdx + 1) % keys.length; tourT = 0; flyTo(keys[tourIdx], true); } };
window.toggleAudio = () => { const on = sound.toggle(); $('b-aud').textContent = on ? '🔊 SOUND: ON' : '🔇 SOUND: OFF'; $('b-aud').classList.toggle('on', on); };
window.togglePixel = () => { pixelMode = !pixelMode; resize(); $('b-pix').textContent = pixelMode ? '👾 16-BIT: ON' : '✨ HD MODE: ON'; $('b-pix').classList.toggle('on', pixelMode); };

// smooth day / sunset / night blending
const TIMES = [
    { n: '☀ DAY', sky: 0x78c8f0, sun: 0xffe6a3, si: 3, hs: 0xc4eeff, hg: 0x6b471e, hi: 1.65, st: 0, b: 0xfff2a6 },
    { n: '🌅 SUNSET', sky: 0xe87a5d, sun: 0xff9d47, si: 3.3, hs: 0xffb38a, hg: 0x4a2511, hi: 1.35, st: .25, b: 0xff8c42 },
    { n: '🌙 NIGHT', sky: 0x071326, sun: 0x6ea8ff, si: 1.15, hs: 0x264b82, hg: 0x121926, hi: 1.1, st: .95, b: 0xd6f3ff }
];
let ti = 0; const tc = new THREE.Color();
window.cycleTime = () => { ti = (ti + 1) % 3; $('b-time').textContent = TIMES[ti].n; };
function updateTime(k) {
    const m = TIMES[ti];
    scene.background.lerp(tc.setHex(m.sky), k); scene.fog.color.copy(scene.background);
    sun.color.lerp(tc.setHex(m.sun), k); sun.intensity = lerp(sun.intensity, m.si, k);
    hemi.color.lerp(tc.setHex(m.hs), k); hemi.groundColor.lerp(tc.setHex(m.hg), k); hemi.intensity = lerp(hemi.intensity, m.hi, k);
    starMat.opacity = lerp(starMat.opacity, m.st, k); body.material.color.lerp(tc.setHex(m.b), k);
}

/* ---------- main loop ---------- */
const clock = new THREE.Clock();
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const desired = new THREE.Vector3(), look = new THREE.Vector3(), SMOOTH = (r, dt) => 1 - Math.exp(-r * dt);
let fpsAcc = 0, fpsN = 0, adaptCool = 3, frames = 0;

function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;

    // adaptive resolution: keep the game near 60 FPS on any device
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 1.5) {
        const fps = fpsN / fpsAcc; fpsAcc = fpsN = 0; adaptCool -= 1.5;
        if (pixelMode && adaptCool <= 0) {
            if (fps < 42 && pixelScale < 4.5) { pixelScale += .5; resize(); adaptCool = 3; }
            else if (fps > 58 && pixelScale > (isTouch ? 2.5 : 2)) { pixelScale -= .25; resize(); adaptCool = 8; }
        }
    }

    updateTime(SMOOTH(2.5, dt));

    if (flight) {
        flight.t = Math.min(1, flight.t + dt * .6); const e = ease(flight.t);
        camera.position.lerpVectors(flight.sp, flight.ep, e); controls.target.lerpVectors(flight.st, flight.et, e);
        if (flight.t >= 1) flight = null;
    }
    if (tour) { tourT += dt; if (tourT > 6.5) { tourT = 0; tourIdx = (tourIdx + 1) % keys.length; flyTo(keys[tourIdx], true); } }

    // world animation
    ocean.position.y = -3.8 + Math.sin(t * .9) * .16;
    foam.scale.set(1.02 + Math.sin(t * 1.4) * .012, 1, .91 + Math.sin(t * 1.4) * .012);
    if ((frames++ & 1) === 0) {
        for (let i = 0; i < WAVES; i++) { const w = waves[i]; dummy.position.set(w.x + Math.sin(t * .7 + w.ph) * 2.5, -3.55, w.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(w.s * (.8 + Math.sin(t * 2 + w.ph) * .3), 1, 1); dummy.updateMatrix(); waveMesh.setMatrixAt(i, dummy.matrix); }
        waveMesh.instanceMatrix.needsUpdate = true;
    }
    crown.position.y = 72 + Math.sin(t * 2.1) * 1.8; crownCore.rotation.y = t * 1.1; halo.rotation.z = -t * .8;
    flames.forEach((f, i) => { const k = .85 + Math.sin(t * 14 + i * 2) * .25; f.scale.set(.8 * k, 1.5 * k, .8 * k); f.rotation.y = t * 3 + i; });
    shards.forEach(s => { s.a += dt * .55; s.m.position.set(108 + Math.cos(s.a) * s.r, spireTop + s.h + Math.sin(t * 2 + s.a) * 2.5, -95 + Math.sin(s.a) * s.r); s.m.rotation.y = t * 1.8; });
    fallDrops.forEach(d => { d.m.position.y -= d.v * dt; if (d.m.position.y < 0) d.m.position.y = d.h; });
    chests.forEach((c, i) => { c.bc.rotation.y = t * 2.2 + i; c.bc.position.y = 6.2 + Math.sin(t * 3 + i) * .7; });
    clouds.forEach(c => { c.g.position.x += c.s * dt; if (c.g.position.x > 560) c.g.position.x = -560; });
    birds.forEach(b => { const a = t * b.sp + b.ph; b.g.position.set(b.cx + Math.cos(a) * b.rad, b.h + Math.sin(t * 1.8 + b.ph) * 4, b.cz + Math.sin(a) * b.rad); b.g.rotation.y = -a; const f = Math.sin(t * 9 + b.ph) * .55; b.l.rotation.z = f; b.r.rotation.z = -f; });
    window.__motes.position.y = Math.sin(t * .6) * 3; window.__motes.rotation.y = t * .01;

    // player
    if (P.active) {
        const k = P.keys;
        let fw = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0) - P.joy.y, sd = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0) + P.joy.x;
        const len = Math.hypot(fw, sd), mag = Math.min(1, len);
        if (len > 0) { fw /= len; sd /= len; }
        const run = k.shift || P.runBtn || (isTouch && mag > .92), speed = run ? 38 : 24;
        const sin = Math.sin(P.yaw), cos = Math.cos(P.yaw);
        const tvx = (-sin * fw + cos * sd) * speed * mag, tvz = (-cos * fw - sin * sd) * speed * mag;
        const acc = SMOOTH(P.grounded ? 12 : 4, dt);
        P.vx = lerp(P.vx, tvx, acc); P.vz = lerp(P.vz, tvz, acc);
        const nx = sheru.position.x + P.vx * dt, nz = sheru.position.z + P.vz * dt;
        if (islandR(nx, sheru.position.z) < .89) sheru.position.x = nx; else P.vx = 0;
        if (islandR(sheru.position.x, nz) < .89) sheru.position.z = nz; else P.vz = 0;
        const sp = Math.hypot(P.vx, P.vz);
        if (sp > 1.5) {
            const target = Math.atan2(-P.vx, -P.vz); let d = ((target - sheru.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            sheru.rotation.y += d * SMOOTH(12, dt);
            P.phase += dt * (6 + sp * .22);
            const sw = Math.sin(P.phase) * .62 * Math.min(1, sp / 20); legL.rotation.x = sw; legR.rotation.x = -sw;
        } else { legL.rotation.x *= .8; legR.rotation.x *= .8; }
        if (P.jumpQueued) { if (P.grounded) { P.vy = 16; P.grounded = false; } P.jumpQueued = false; }
        P.vy -= 34 * dt; sheru.position.y += P.vy * dt;
        const gy = H(sheru.position.x, sheru.position.z);
        if (sheru.position.y <= gy) { sheru.position.y = gy; P.vy = 0; P.grounded = true; } else if (P.grounded && P.vy < 0 && sheru.position.y - gy < .6) { sheru.position.y = gy; }
        parts.position.y = Math.sin(t * (sp > 1.5 ? 13 : 2)) * (sp > 1.5 ? .12 : .035);

        // camera follow with terrain avoidance
        const cp = Math.cos(P.pitch), d = P.dist;
        desired.set(sheru.position.x + Math.sin(P.yaw) * cp * d, sheru.position.y + 4.8 + Math.sin(P.pitch) * d, sheru.position.z + Math.cos(P.yaw) * cp * d);
        desired.y = Math.max(desired.y, H(desired.x, desired.z) + 3);
        camera.position.lerp(desired, SMOOTH(9, dt));
        look.set(sheru.position.x, sheru.position.y + 4.8, sheru.position.z); controls.target.lerp(look, SMOOTH(12, dt));
        camera.lookAt(look);

        // auto-collect chests when close
        for (const c of chests) if (!found.has(c.r.id) && Math.hypot(c.g.position.x - sheru.position.x, c.g.position.z - sheru.position.z) < 6 && Math.abs(c.g.position.y - sheru.position.y) < 8) discover(c.r);
    }

    // shadow follows focus (crisp near the player)
    const fx = controls.enabled ? controls.target : sheru.position;
    const sx = Math.round(fx.x / 4) * 4, sz = Math.round(fx.z / 4) * 4;
    sun.target.position.set(sx, 20, sz); sun.position.set(sx + SUN_OFF.x, 20 + SUN_OFF.y, sz + SUN_OFF.z);
    const wide = controls.enabled && camera.position.distanceTo(controls.target) > 150;
    const sc = wide ? 340 : SH; if (sun.shadow.camera.right !== sc) { Object.assign(sun.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc }); sun.shadow.camera.updateProjectionMatrix(); }

    // rain
    for (let i = 0; i < COINS; i++) { const d = coins[i]; d.y -= d.f * dt; d.sp += dt * 3.8; if (d.y < H(d.x, d.z) + .5) { const p = rainPt(); d.x = p.x; d.z = p.z; d.y = H(p.x, p.z) + 75 + Math.random() * 65; } dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(1.5708, Math.sin(t + d.w) * .35, d.sp); dummy.scale.setScalar(.85); dummy.updateMatrix(); coinM.setMatrixAt(i, dummy.matrix); }
    coinM.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < CASH; i++) { const d = cash[i]; d.y -= d.f * dt; d.sp += dt * 1.7; if (d.y < H(d.x, d.z) + .5) { const p = rainPt(); d.x = p.x; d.z = p.z; d.y = H(p.x, p.z) + 75 + Math.random() * 65; } dummy.position.set(d.x, d.y, d.z); dummy.rotation.set(Math.sin(t + d.w) * .45, d.sp, Math.cos(t * .8 + d.w) * .35); dummy.scale.setScalar(1); dummy.updateMatrix(); cashM.setMatrixAt(i, dummy.matrix); }
    cashM.instanceMatrix.needsUpdate = true;

    controls.update();
    renderer.render(scene, camera);
}
setPlay(true); $('rname').textContent = 'EXPLORING'; document.querySelectorAll('#views button').forEach(b => b.classList.remove('on'));
frame();
setTimeout(() => { const l = $('load'); l.style.opacity = 0; setTimeout(() => l.remove(), 500); }, 900);