'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)'), vert = matchMedia('(max-aspect-ratio: 1/1)');
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mezcla = (a, b, t) => a + (b - a) * t;
/* resorte sin rebote: arranca y frena suave, como algo espeso. Convierte el paso a saltitos del dedo en un movimiento continuo */
class Resorte {
  constructor(x, w, salto) { this.x = x; this.v = 0; this.w = w; this.salto = salto; }
  pon(m) { this.x = m; this.v = 0; return m; }
  a(m, dt) {
    if (Math.abs(m - this.x) > this.salto) return this.pon(m);
    const w = this.w; for (let q = Math.ceil(dt / .008), h = dt / q; q > 0; q--) { this.v += (w * w * (m - this.x) - 2 * w * this.v) * h; this.x += this.v * h; }
    if (Math.abs(m - this.x) < 1e-4 && Math.abs(this.v) < 1e-3) this.pon(m); return this.x;
  }
}
/* dónde está cada sección: se mide una vez y se guarda; medir en cada cuadro frena al celular */
const geo = new Map(); let Y = 0;
function caja(e) {
  let g = geo.get(e); if (!g) { let y = 0; for (let o = e; o; o = o.offsetParent) y += o.offsetTop; g = { y, h: e.offsetHeight }; geo.set(e, g); }
  return { top: g.y - Y, bottom: g.y + g.h - Y, height: g.h };
}
let MOV = !quieto.matches, vw = 0, vh = 0, gl = null, agAbierta = false;

/* ---------- colores: tres tonos del esmalte + si el texto va claro ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const PAL = Object.fromEntries(Object.entries({
  sala: ['#c58f84', '#dcab9d', '#f6dccf', 0, 1], titulo: ['#e2aea5', '#f0cabf', '#fdece3', 0, .1],
  unas: ['#d3878f', '#e9aeb0', '#fde2dc', 0, .12], tradicional: ['#22060d', '#4d0f1f', '#a5384c', 1, .12], pestanas: ['#2c170d', '#5d351f', '#925f3a', 1, .12],
  maquillaje: ['#c98f72', '#e2b394', '#fce5d0', 0, .15], cambios: ['#7f95a8', '#a9bccb', '#edf4f8', 0, .12],
  dias: ['#cc808a', '#e0a1a6', '#fbdcd8', 0, .15], dias42: ['#8b93b0', '#b3b6cd', '#eeeaf4', 0, .12],
  flores: ['#d3878f', '#e9aeb0', '#fde2dc', 0, 0], 'azul-noche': ['#070c2c', '#152263', '#435ab8', 1, 0], francesa: ['#c39f92', '#dcc0b4', '#f8ece4', 0, .1], vino: ['#22060d', '#4d0f1f', '#a5384c', 1, 0],
  cielo: ['#6ba3c6', '#9cc7e0', '#eaf6fb', 0, 0], mandarina: ['#e07a1c', '#f3a045', '#ffdba6', 0, 0], negro: ['#0d0609', '#2c101c', '#7c3650', 1, 0], rojo: ['#4a0407', '#8e0d15', '#c42c2b', 1, 0], plata: ['#8b959e', '#b1b9c0', '#f0f3f5', 0, 0],
  agenda: ['#2b0a13', '#551727', '#96475a', 1, .42], salome: ['#241310', '#4a2720', '#a9735b', 1, 0],
}).map(([k, v]) => [k, { c: v.slice(0, 3).map(hex), claro: !!v[3], sala: v[4] }]));
let pal = 'sala', tinte = null;

/* ---------- la película ---------- */
const CUADROS = 287, FIN = 286 / 48;
let blob;
const pedirVideo = () => blob ||= fetch('cine/gota.mp4').then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b));
/* celular: los cuadros llegan comprimidos en 4 tandas (de salteados a todos) y solo se abren los cercanos a lo que se ve.
   Tenerlos todos abiertos llenaba la memoria y congelaba la gota. */
const rollo = {
  z: [], im: new Map(), yendo: new Set(), pedido: false, x: 0, dir: 1,
  async pedir() {
    if (this.pedido) return; this.pedido = true;
    for (let t = 0; t < 4; t++) {
      if (t === 3 && navigator.connection?.saveData) return;
      try {
        const r = await fetch(`cine/v/${t}.bin`); if (!r.ok) throw 0; const b = await r.arrayBuffer(), d = new DataView(b), n = d.getUint32(0, true); let o = 4 + n * 8;
        for (let k = 0; k < n; k++) { const i = d.getUint32(4 + k * 8, true), l = d.getUint32(8 + k * 8, true); this.z[i] = new Blob([new Uint8Array(b, o, l)], { type: 'image/webp' }); o += l; }
        this.abrir();
      } catch { if (!t) { this.pedido = false; return; } }
    }
  },
  /* unos pocos salteados quedan siempre abiertos, para cuando se baja muy rápido */
  fijo: i => i % 24 === 0 || i === CUADROS - 1,
  en(x) { if (Math.abs(x - this.x) > .01) this.dir = x > this.x ? 1 : -1; this.x = x; this.abrir(); },
  abrir() {
    const c = Math.round(this.x); let q = 3 - this.yendo.size; if (q <= 0) return;
    const va = i => { if (q > 0 && this.z[i] && !this.im.has(i) && !this.yendo.has(i)) { q--; this.abre(i); } };
    va(c); for (let d = 1; d <= 10 && q > 0; d++) { va(c + d * this.dir); if (d <= 6) va(c - d * this.dir); }
    for (let i = 0; i < CUADROS && q > 0; i += 24) va(i); va(CUADROS - 1);
  },
  abre(i) {
    this.yendo.add(i); const z = this.z[i];
    const p = window.createImageBitmap ? createImageBitmap(z) : new Promise((si, no) => { const m = new Image(); m.onload = () => si(m); m.onerror = no; m.src = URL.createObjectURL(z); });
    p.then(m => { this.im.set(i, m); this.limpia(); }, () => { delete this.z[i]; }).finally(() => { this.yendo.delete(i); if (this.cerca) this.abrir(); });
  },
  limpia() { for (const [i, m] of this.im) if (!this.cerca || (!this.fijo(i) && Math.abs(i - this.x) > 13)) { m.close?.(); this.im.delete(i); } },
  suelta() { if (this.im.size) this.limpia(); }, cerca: true
};
class Film {
  constructor(sec, mapa) { this.sec = sec; this.mapa = mapa; this.caja = $('.film', sec); this.r = new Resorte(0, 9, .4); this.t = mapa(0); this.p = 0; this.modo = ''; }
  preparar() {
    const m = vert.matches ? 'c' : 'v'; if (this.modo === m) return; this.modo = m;
    this.caja.classList.remove('lista'); this.el?.remove(); this.ultimo = -1;
    if (m === 'v') {
      const v = this.el = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1;
      v.addEventListener('seeked', () => { if (this.el === v) this.caja.classList.add('lista'); });
      pedirVideo().then(u => { v.src = u; v.addEventListener('loadedmetadata', () => { v.currentTime = Math.max(.001, this.t); }, { once: true }); }).catch(() => {});
    } else { this.el = document.createElement('canvas'); this.cx = this.el.getContext('2d', { alpha: false }); this.medir(); rollo.pedir(); }
    this.caja.append(this.el);
  }
  medir() { if (this.modo === 'c') { const d = Math.min(devicePixelRatio || 1, 2); this.el.width = this.caja.clientWidth * d; this.el.height = this.caja.clientHeight * d; this.ultimo = -1; } }
  paso(dt) {
    const r = caja(this.sec), m = lim(-r.top / Math.max(1, r.height - vh)); this.ve = r.bottom > 0 && r.top < vh; this.cerca = r.bottom > -vh * .5 && r.top < vh * 1.5;
    this.p = this.cerca ? this.r.a(m, dt) : this.r.pon(m); this.t = this.mapa(this.p); if (this.cerca) this.pintar();
  }
  pintar() {
    if (this.modo === 'v') {
      const v = this.el; if (v.readyState < 1 || v.seeking) return;
      const t = lim(this.t, .001, FIN - .01); if (Math.abs(v.currentTime - t) > .009) v.currentTime = t; else if (v.readyState > 1) this.caja.classList.add('lista');
    } else {
      /* 287 cuadros reales; entre dos vecinos se funde, así no hay saltos aunque se baje muy lento */
      const x = lim(this.t / FIN) * (CUADROS - 1), im = rollo.im; rollo.en(x);
      let a = Math.floor(x), b = Math.ceil(x); while (a >= 0 && !im.has(a)) a--; while (b < CUADROS && !im.has(b)) b++;
      const A = a >= 0, B = b < CUADROS; if (!A && !B) return; let f = 0;
      if (A && B && b > a && b - a < 4) f = Math.round((x - a) / (b - a) * 32) / 32; else if (!A || (B && b - x < x - a)) a = b;
      if (f === 1) { a = b; f = 0; } const id = a + '/' + (f ? b : 0) + '/' + f; if (id === this.ultimo) return; this.ultimo = id;
      const c = this.el, q = im.get(a), s = Math.max(c.width / q.width, c.height / q.height), D = [(c.width - q.width * s) / 2, (c.height - q.height * s) / 2, q.width * s, q.height * s];
      this.cx.globalAlpha = 1; this.cx.drawImage(q, ...D); if (f) { this.cx.globalAlpha = f; this.cx.drawImage(im.get(b), ...D); } this.caja.classList.add('lista');
    }
  }
}
const hero = new Film($('.hero'), p => lim(p / .82) * FIN), cierre = new Film($('.cierre'), p => (1 - lim(p * 1.05)) * FIN);

/* ---------- portada ---------- */
const portada = $('.portada'), f1 = $('.f1'), f2 = $('.f2'), w1 = $$('.w', f1), w2 = $$('.w', f2), logo = $('.marca svg'), hueco = $('.hueco'), cab = $('.cab');
let vuelo = null;
/* detrás del logo, un velo del color de la pared: solo se nota donde pasa el hilo de oro, y ahí separa las letras */
const halo = document.createElementNS('http://www.w3.org/2000/svg', 'g'); halo.classList.add('halo'); $$('.l', logo).forEach(e => { if (!e.parentNode.closest('.l')) halo.append(e.cloneNode(true)); }); logo.prepend(halo);
function medirLogo() {
  portada.style.transform = ''; logo.style.transform = 'none'; logo.style.width = '';
  const a = logo.getBoundingClientRect(), c = cab.getBoundingClientRect(), e = $('.hero .escena').getBoundingClientRect(), b = hueco.getBoundingClientRect();
  vuelo = { x: b.left - a.left, y: b.top - e.top - (a.top - c.top), s: b.width / a.width };
}
function frases(p) {
  const sale = suave(.07, .17, p);
  portada.style.opacity = 1 - sale; portada.style.transform = `translate3d(0,${-sale * 60}px,0)`; portada.style.visibility = sale === 1 ? 'hidden' : '';
  const e1 = lim((p - .2) / .13), x1 = suave(.48, .55, p);
  f1.style.visibility = e1 > 0 && x1 < 1 ? 'visible' : 'hidden'; f1.style.opacity = 1 - x1; f1.style.transform = `translate3d(0,${-x1 * 40}px,0)`;
  w1.forEach((w, i) => { const k = lim(e1 * 1.9 - i * .18); w.style.transform = `translate3d(0,${(1 - k * k) * -46}vh,0) scaleY(${1 + (1 - k * k) * .5})`; w.style.opacity = lim(k * 3); });
  const e2 = lim((p - .58) / .14), x2 = suave(.9, .98, p);
  f2.style.visibility = e2 > 0 && x2 < 1 ? 'visible' : 'hidden'; f2.style.opacity = 1 - x2;
  w2.forEach((w, i) => { const k = suave(0, 1, lim(e2 * 1.8 - (vert.matches ? i : w2.length - i) * .12)); w.style.transform = vert.matches ? `translate3d(0,${(1 - k) * 70}px,0) scale(${.7 + .3 * k})` : `translate3d(${(1 - k) * 190}px,0,0) scale(${.72 + .28 * k})`; w.style.opacity = k; });
  hero.caja.style.opacity = 1 - suave(.88, 1, p);
}
const fin = $('.fin'); let finA = -1;
function pasoFin() { const k = vert.matches ? suave(.42, .78, cierre.p) : 1; if (k === finA) return; finA = k; fin.style.opacity = k; fin.style.transform = k === 1 ? '' : `translate3d(0,${(1 - k) * 60}px,0)`; fin.style.visibility = k ? '' : 'hidden'; }
function vuelaLogo() {
  if (!vuelo) return; const ye = hero.p * (caja(hero.sec).height - vh), k = MOV && !agAbierta && !guiaAb ? suave(0, vh * .62, ye) : 1, y = Math.min(ye, vh * .2) * (1 - k);
  /* el logo se dibuja a su tamaño real en cada momento, nunca estirado: así no se pixela */
  const e = mezcla(vuelo.s, 1, k), x = vuelo.x * (1 - k), yy = vuelo.y * (1 - k) - y * .3; halo.style.opacity = vert.matches ? lim(1 - k * 2.5) * .8 : 0;
  logo.style.width = e * 100 + '%'; logo.style.transform = k === 1 ? 'none' : `translate(${x}px,${yy}px)`;
}

/* ---------- letras ---------- */
$$('.acto h2,.acto h3').forEach(h => { let i = 0; const t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map(w => `<span class="nb" aria-hidden="true">${[...w].map(c => `<span class="l1" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' '); h.setAttribute('role', 'heading'); h.setAttribute('aria-level', h.tagName[1]); });

/* ---------- el espejo de tocador: cuelga de un hilo de oro y gira para mostrar la foto siguiente ---------- */
const est = { cx: 0, cy: 0, rx: 0, ry: 0, ang: 0, rol: 0, largo: 900, vis: 0, a: null, b: null, c: PAL.sala.c.map(x => [...x]), sala_: 1, t: 0, y: 0, grosor: 1, sala: null };
let vRol = 0, giroAntes = 0, ojoX = 0, ojo = 0;
if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { ojoX = e.clientX / innerWidth - .5; }, { passive: true });
const fotos = new Map(), porSubir = [];
function foto(n) { if (!n) return null; let i = fotos.get(n); if (!i) { i = new Image(); i.decoding = 'async'; i.src = `imagenes/${n}.webp`; fotos.set(n, i); i.decode?.().then(() => { if (/^[te]-/.test(n)) porSubir.push(i); sucio = true; }).catch(() => {}); } return i; }
const tam = () => vw < 700 ? '-480' : '-960', FT = { unas: 't-flores', tradicional: 't-vino', cambios: 't-plata' };
const nomFoto = k => k === 'pestanas' ? 'e-pestanas' + (vw < 700 ? '-480' : '-812') : (FT[k] || 'e-' + k) + tam();
function lugarEspejo() { const v = vert.matches, ry = v ? Math.min(vw * .52, vh * (vh < 700 ? .185 : .2)) : Math.min(vh * .36, vw * .235); return { cx: vw * (v ? .5 : .685), cy: v ? Math.max(78 + ry, vh * .3) : vh * .515, ry, rx: ry * .75 }; }
/* T: fotos, k: la actual, u: avance 0..1 hacia la siguiente, sube: 1 = recogido arriba, fuera de la pantalla */
function espejo(T, k, u, sube, off, G, dt) {
  const s = sube * sube * (3 - 2 * sube), giro = k + u;
  vRol += ((-est.rol * 26 - vRol * 2.6) + (giro - giroAntes) / Math.max(dt, .008) * .05) * dt; est.rol = lim(est.rol + vRol * dt, -.06, .06); giroAntes = giro;
  est.vis = s < .995 ? 1 : 0; est.cx = G.cx; est.cy = G.cy + off - s * (G.cy + G.ry * 1.3); est.rx = G.rx; est.ry = G.ry; est.largo = vh * 1.5;
  est.ang = u * Math.PI - s * Math.PI * 1.5 + Math.sin(est.t * .6) * .022 + ojo * .16; est.a = T[k]; est.b = T[k + 1] || T[k];
}
const serv = $('.servicios'), actos = $$('.acto'), KS = actos.slice(1).map(a => a.dataset.k); let aAct = -1, aVe = ''; const rS = new Resorte(0, 8, 1.7);
[...actos.slice(1), ...$$('.pieza')].forEach(a => a.classList.add(PAL[a.dataset.k].claro ? 'osc' : 'cla'));
function pasoServicios(dt) {
  const r = caja(serv), N = actos.length, m = lim(-r.top / (r.height - vh)) * (N - .35); if (r.top > vh || r.bottom < 0) { rS.pon(m); return false; }
  const x = rS.a(m, dt), k = Math.min(N - 1, Math.floor(x)), u = k === N - 1 ? 0 : suave(.36, 1, x - k), fin = suave(N - .72, N - .35, x);
  const act = r.top > vh * .5 ? -1 : fin > .5 ? N : u > .5 ? k + 1 : k, medio = u > .36 && u < .6, ve = act + (medio ? 'm' : '');
  aAct = act;
  /* a mitad del giro no hay texto: el que sale termina de irse antes de que llegue el otro */
  if (ve !== aVe) { aVe = ve; actos.forEach((a, i) => { a.classList.toggle('act', i === act && !medio); a.classList.toggle('pas', i < act || (medio && i === act && act === k)); }); }
  const F = KS.map(n => foto(nomFoto(n))), e = Math.max(0, k - 1);
  espejo(F, e, k ? u : 0, Math.max(k ? 0 : 1 - u, fin), Math.min(0, r.bottom - vh), lugarEspejo(), dt);
  pal = act <= 0 ? 'titulo' : act >= N ? 'dias' : KS[act - 1];
  /* el esmalte se mezcla al mismo paso que gira el espejo */
  if (act >= 0 && act < N && k < N - 1) { const de = n => n ? KS[n - 1] : 'titulo'; tinte = [de(k), de(k + 1), suave(.2, .8, u)]; } return true;
}
const dias = $('.dias'), dia = $$('.dia'), rue = $$('[data-r]'), vids = dia.map(d => $('video', d)); let dAct = -1; const rD = new Resorte(0, 8, 1.4);
const jugar = (v, si) => { if (si) { if (!v.src) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); };
function pasoDias(dt) {
  const r = caja(dias), m = lim(-r.top / (r.height - vh)) * 2.75, ve = r.top < vh * .7 && r.bottom > 0;
  if (!ve) { rD.pon(m); if (dAct !== -1) { dAct = -1; vids.forEach(v => jugar(v, false)); dia.forEach(d => d.classList.remove('act')); rue.forEach(s => { s.style.transform = ''; }); } return false; }
  const x = rD.a(m, dt), k = Math.min(2, Math.floor(x)), u = k === 2 ? 0 : suave(.42, 1, x - k), a = u > .5 ? k + 1 : k;
  if (a !== dAct) { dAct = a; dia.forEach((d, i) => d.classList.toggle('act', i === a)); rue.forEach(s => { s.style.transform = `translateY(${-s.dataset.r.split(',')[a]}em)`; }); }
  vids.forEach((v, i) => jugar(v, i === k || (i === k + 1 && x - k > .3)));
  const G = lugarEspejo(); if (vert.matches) { G.cx = vw * .7; G.ry = Math.min(vh * .17, vw * .37); G.cy = vh * .425; } else { G.cx = vw * .56; G.ry = Math.min(vh * .37, vw * .22); } G.rx = G.ry * .75;
  espejo(vids.map(v => v.readyState > 1 ? v : foto(v.poster.match(/dia-\d+/)[0])), k, u, Math.max(suave(0, vh * .7, r.top), 1 - suave(vh * .15, vh, r.bottom)), 0, G, dt);
  pal = a === 2 ? 'dias42' : 'dias'; return true;
}

/* ---------- trabajos: la carta de colores. Las fotos giran completas y sin taparse; las uñas de muestra escogen ---------- */
const trab = $('.trab'), piezas = $$('.pieza'), fotosP = piezas.map(p => $('.foto', p)), unas = $$('.muestras button'), NP = piezas.length; let pAct = -1, giroP = 0, vP = 0, anchoP = 0;
const altoP = i => { const r = trab.getBoundingClientRect(); return r.top + scrollY + (r.height - vh) * (i + .28) / (NP - .3); };
function irPieza(i) { scrollTo({ top: altoP(lim(i, 0, NP - 1)), behavior: 'instant' }); }
function pasoTrabajos(dt) {
  const r = caja(trab); if (r.top > vh || r.bottom < 0) { if (pAct >= 0 && r.top > vh) { giroP = 0; vP = 0; } return false; }
  const x = lim(-r.top / (r.height - vh)) * (NP - .3), k = Math.min(NP - 1, Math.floor(x)), meta = k === NP - 1 ? k : k + suave(.5, 1, x - k), a = Math.round(meta);
  for (let q = Math.ceil(dt / .008), h = dt / q; q > 0; q--) { vP += (64 * (meta - giroP) - 16 * vP) * h; giroP += vP * h; }
  if (a !== pAct) { pAct = a; piezas.forEach((p, i) => { p.classList.toggle('act', i === a); }); unas.forEach((b, i) => { if (i === a) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); }
  const v = vert.matches, w = anchoP ||= fotosP[0].offsetWidth, R = v ? vw * 2.5 : vh * 1.75, paso = v ? w * .87 + vw * .08 : w * .98;
  fotosP.forEach((f, i) => {
    const d = i - giroP, l = Math.abs(d); if (l > 2.6) { f.style.visibility = 'hidden'; return; }
    const g = d * paso / R, c = 1 - lim(l) * (v ? .3 : .34); f.style.visibility = 'visible'; f.style.zIndex = 20 - Math.round(l * 4);
    f.style.transform = `translate3d(${Math.sin(g) * R}px,${(1 - Math.cos(g)) * R}px,0) rotate(${g}rad) scale(${c})`; f.style.opacity = v ? 1 - lim(l - 1.2) : d < 0 ? 1 - lim((l - 1) * 1.7) : 1 - lim(l - 1.5);
  });
  if (r.top < vh * .5 && r.bottom > vh * .4) { pal = piezas[a].dataset.k; const g = lim(giroP, 0, NP - 1), i = Math.floor(g); tinte = [piezas[i].dataset.k, piezas[Math.min(NP - 1, i + 1)].dataset.k, suave(.2, .8, g - i)]; } return true;
}
unas.forEach((b, i) => b.addEventListener('click', () => irPieza(i)));
fotosP.forEach((f, i) => f.addEventListener('click', () => { if (MOV && i !== pAct) irPieza(i); }));
{ let x0 = null, y0 = 0; const c = $('.fija', trab); c.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; }); c.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('pointerup', e => { if (x0 === null) return; const d = e.clientX - x0, q = e.clientY - y0; x0 = null; if (MOV && Math.abs(d) > 40 && Math.abs(d) > Math.abs(q) * 1.4) irPieza(pAct + (d < 0 ? 1 : -1)); }); addEventListener('pointercancel', () => { x0 = null; }); }

/* ---------- Salomé ---------- */
const salo = $('.salo'), nom = $('.nombre'), ret = $('.retrato');
function pasoSalome() { const r = caja(salo); if (r.top > vh * .55 || r.bottom < vh * .35) { if (r.top < vh && r.bottom > 0) nombre(); return false; } nombre(); pal = 'salome'; return true; }
function nombre() { const q = caja(ret).top / vh; nom.style.transform = `translate3d(0,${q * 34}vh,0) scale(${1 + Math.abs(q) * .1})`; }

/* ---------- la agenda ---------- */
const lugar = $('.lugar'), ag = $('.agenda'), form = $('form', ag), pasos = $$('.paso', ag), seguir = $('#seguir'), atras = $('.atras'), barra = $('.avance i'), cal = $('.cal'), cajaD = $('.diseno'), msj = $('.mensaje');
let paso = 0, diseno = null, volverA = null, uAg = 1, fotoAg = 'e-unas', fotoAnt = 'e-unas', giroAg = 0;
{ const hoy = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Bogota' })), f = (d, o) => d.toLocaleDateString('es-CO', o).replace('.', '');
  cal.innerHTML = Array.from({ length: 14 }, (_, i) => { const d = new Date(hoy); d.setDate(hoy.getDate() + i + 1); const v = f(d, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''); return `<label class="op"><input type="radio" name="d" value="el ${v}" aria-label="${v}"><span><small>${f(d, { weekday: 'short' })}</small>${d.getDate()}</span></label>`; }).join(''); }
const datos = () => { const F = new FormData(form); return { s: F.getAll('s'), d: F.get('d'), j: F.get('j'), b: (F.get('b') || '').trim(), n: (F.get('n') || '').trim() }; };
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a.at(-1);
const hayUnas = s => s.some(x => /uñas/.test(x));
function mensaje() {
  const { s, d, j, b, n } = datos(), nomD = diseno && $(`.pieza[data-k="${diseno}"] h3`).textContent;
  return `Hola, Salomé.${n ? ` Soy ${n}.` : ''} Quiero agendar ${lista(s) || 'una cita'}${nomD && hayUnas(s) ? `, con el diseño “${nomD}”` : ''}${d ? ` para ${d}` : ''}${j ? ` ${j}` : ''}${b ? `, en ${b}` : ''}. ¿Tienes espacio?`;
}
function fotoDe(v) { return { 'uñas': 'e-unas', 'uñas tradicionales': 'e-tradicional', 'retoque de uñas': 'e-cambios', 'pestañas': 'e-pestanas', cejas: 'e-pestanas', maquillaje: 'e-maquillaje', peinado: 'e-maquillaje' }[v]; }
function cambiaFoto(n) { if (!n || n === fotoAg) return; fotoAnt = fotoAg; fotoAg = n; uAg = 0; giroAg++; mover(); }
const nomAg = n => n.startsWith('t-') ? n + tam() : nomFoto(n.slice(2));
/* el botón de la agenda es la herramienta de lo último que escogió */
const HERR = { maquillaje: 'labial', 'pestañas': 'pestanina', cejas: 'pestanina', peinado: 'secador' };
function herramienta(v) {
  const o = HERR[v] || 'frasco'; if (seguir.dataset.o === o) return; const antes = seguir.dataset.o; seguir.dataset.o = o;
  if (antes && MOV) { const op = { duration: 900, easing: 'cubic-bezier(.19,.8,.22,1)' }; seguir.animate([{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...op, pseudoElement: '::before' }); seguir.animate([{ opacity: .15 }, { opacity: 1 }], { ...op, pseudoElement: '::after' }); }
}
function refresca() {
  const { s, d } = datos(), falta = paso === 0 ? !s.length : paso === 1 ? !d : false;
  seguir.classList.toggle('falta', falta); seguir.setAttribute('aria-disabled', falta);
  seguir.textContent = paso === 2 ? 'Enviar por WhatsApp' : paso === 3 ? 'Volver a la página' : 'Seguir';
  seguir.href = 'https://wa.me/573166265773?text=' + encodeURIComponent(mensaje()); if (paso === 2) { seguir.target = '_blank'; seguir.rel = 'noopener'; } else seguir.removeAttribute('target');
  msj.textContent = paso === 2 ? 'Le llega así: ' + mensaje() : ''; atras.classList.toggle('si', paso > 0 && paso < 3); barra.style.transform = `translateX(${-[67, 34, 8, 0][paso]}%)`;
  const D = diseno && hayUnas(s); cajaD.hidden = !D; if (D) { $('span', cajaD).textContent = $(`.pieza[data-k="${diseno}"] h3`).textContent; $('img', cajaD).src = `imagenes/una-${diseno}.webp`; }
}
function irPaso(n) { const at = n < paso; paso = n; pasos.forEach((p, i) => { p.classList.toggle('act', i === n); p.classList.toggle('atras-a', at); }); if (n === 3) $('#retoque').hidden = !hayUnas(datos().s); refresca(); if (agAbierta) ag.scrollTop = 0; (n === 2 && matchMedia('(hover:hover)').matches ? $('input', pasos[n]) : pasos[n]).focus({ preventScroll: true }); }
seguir.addEventListener('click', e => {
  if (paso === 2) { setTimeout(() => irPaso(3), 500); return; }
  e.preventDefault(); if (seguir.classList.contains('falta')) { const c = pasos[paso].querySelector('.ops,.cal'); c.animate?.([{ transform: 'none' }, { transform: 'translateY(-10px)' }, { transform: 'none' }], { duration: 500, easing: 'ease-out' }); return; }
  if (paso === 3) { cerrar(); irPaso(0); return; } irPaso(paso + 1);
});
atras.addEventListener('click', () => irPaso(paso - 1));
form.addEventListener('submit', e => { e.preventDefault(); seguir.click(); });
form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.name === 'b') { e.preventDefault(); $('[name=n]', form).focus(); } });
form.addEventListener('input', refresca);
form.addEventListener('change', e => { if (e.target.name === 's') { const s = datos().s; herramienta(e.target.checked ? e.target.value : s.at(-1)); if (e.target.checked) cambiaFoto(diseno && /uñas/.test(e.target.value) ? 't-' + diseno : fotoDe(e.target.value)); else if (s.length) cambiaFoto(fotoDe(s.at(-1))); } });
$('button', cajaD).addEventListener('click', () => { diseno = null; cambiaFoto('e-unas'); refresca(); });
const resto = () => [...$$('main>*').filter(x => x !== lugar), $('footer'), $('.flota'), $('.abre'), $('.guia'), cab];
function abrir(s, d) {
  if (s) { $$('[name=s]', form).forEach(i => { if (i.value === s) i.checked = true; }); }
  if (d) diseno = d; herramienta(s || datos().s.at(-1)); if (paso === 3) irPaso(0); refresca();
  if (!agAbierta) {
    volverA = document.activeElement; agAbierta = true; lugar.style.height = lugar.offsetHeight + 'px'; ag.classList.add('abierta'); ag.setAttribute('role', 'dialog'); ag.setAttribute('aria-modal', 'true');
    raiz.classList.add('agendando'); resto().forEach(x => { x.inert = true; }); if (!history.state?.ag) history.pushState({ ag: 1 }, '');
  }
  cambiaFoto(diseno && (!s || /uñas/.test(s)) ? 't-' + diseno : fotoDe(s)); irPaso(s ? (paso === 0 ? 0 : paso) : paso); mover();
}
function cerrar(deHist) {
  if (!agAbierta) return; agAbierta = false; ag.classList.remove('abierta'); ag.removeAttribute('role'); ag.removeAttribute('aria-modal'); lugar.style.height = ''; raiz.classList.remove('agendando'); resto().forEach(x => { x.inert = false; });
  if (!deHist && history.state?.ag) history.back(); volverA?.focus({ preventScroll: true }); mover();
}
addEventListener('popstate', () => { cerrar(true); cierraGuia(true); });
$('.cerrar').addEventListener('click', () => cerrar()); addEventListener('keydown', e => { if (e.key === 'Escape') { cerrar(); cierraGuia(); } });
$$('[data-agenda]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (guiaAb) { cierraGuia(true); history.replaceState({ ag: 1 }, ''); abreG.focus({ preventScroll: true }); } abrir(a.dataset.agenda, a.dataset.d); }));
$('#retoque').addEventListener('click', e => {
  const v = $('[name=d]:checked', form), i = $$('[name=d]', form).indexOf(v), d = new Date(); d.setDate(d.getDate() + (i < 0 ? 1 : i + 1) + 21);
  const z = x => String(x).padStart(2, '0'), F = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`;
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aurea Studio//ES', 'BEGIN:VEVENT', `UID:retoque-${Date.now()}@aurea`, `DTSTAMP:${F}T090000`, `DTSTART:${F}T100000`, `DTEND:${F}T103000`, 'SUMMARY:Retoque de uñas con Salomé', 'DESCRIPTION:Escríbele para apartar tu día: https://wa.me/573166265773', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Retoque de uñas', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })); a.download = 'retoque-aurea.ics'; a.click(); e.currentTarget.textContent = 'Guardado para tu calendario';
});
function pasoAgenda(dt) {
  const r = caja(lugar), ve = agAbierta || (r.top < vh * .55 && r.bottom > vh * .45), asoma = agAbierta || (r.top < vh && r.bottom > 0); if (!asoma) return false;
  if (uAg < 1) uAg = Math.min(1, uAg + dt / 1.7);
  /* en el celular cada opción ya trae su espejito; el grande es para pantallas anchas */
  if (!vert.matches && vh > 520) {
    const G = lugarEspejo(); G.cx = vw * .83; G.ry = Math.min(vh * .34, vw * .175); G.rx = G.ry * .75;
    const u = uAg < 1 ? suave(0, 1, uAg) : 0; espejo([foto(nomAg(fotoAnt)), foto(nomAg(fotoAg))], uAg < 1 ? 0 : 1, u, agAbierta ? 0 : Math.max(suave(vh * .1, vh * .9, r.top), 1 - suave(vh * .1, vh * .9, r.bottom)), 0, G, dt);
  }
  if (ve) pal = 'agenda'; return true;
}

/* ---------- navegación ---------- */
function ir(e) { const r = e.getBoundingClientRect(); scrollTo({ top: r.top + scrollY, behavior: MOV && Math.abs(r.top) < vh * 3 ? 'smooth' : 'instant' }); }
$$('a[href^="#"]:not([data-agenda])').forEach(a => a.addEventListener('click', e => { const o = $(a.getAttribute('href')); if (!o) return; e.preventDefault(); ir(a.hash === '#inicio' ? document.body : o); if (a.classList.contains('saltar')) { o.tabIndex = -1; o.focus({ preventScroll: true }); } }));
let yAntes = 0;
function flotar() { const y = scrollY; if (Math.abs(y - yAntes) > 6) { cab.classList.toggle('arriba', y > yAntes && y > hero.sec.offsetHeight && !agAbierta && !guiaAb); yAntes = y; } }

/* ---------- la guía: todo a un toque, sin bajar la página entera ---------- */
const guia = $('.guia'), abreG = $('.abre'), flota = $('.flota'), irA = $$('[data-ir]', guia); let guiaAb = false, destino = null;
if (history.state) history.replaceState(null, '');
abreG.hidden = false;
/* qué está viendo: sirve para marcar el menú y para el mensaje de la burbuja */
function viendo() {
  const m = innerHeight / 2, en = e => { const r = e.getBoundingClientRect(); return r.top <= m && r.bottom > m; };
  if (MOV && en(trab)) return piezas[Math.max(0, pAct)];
  if (en(serv)) return MOV ? actos[lim(aAct, 0, actos.length - 1)] : actos.find(en) || actos[0];
  return piezas.find(en) || [dias, salo, cierre.sec].find(en) || null;
}
function escribe() {
  const v = guiaAb ? null : viendo(), b = v && $('[data-agenda]', v), s = b?.dataset.agenda; let q = 'Escríbele a Salomé', t = 'Vi tu página y quiero agendar una cita.';
  if (v?.matches('.pieza')) { const n = $('h3', v).textContent; q = `Quiero “${n}”`; t = `Quiero unas uñas como las de “${n}”. ¿Tienes espacio?`; }
  else if (v?.matches('.acto') && s) { q = `Quiero ${s}`; t = `Quiero agendar ${s}. ¿Tienes espacio?`; }
  else if (v === dias) { t = 'Vi cuánto duran tus uñas y quiero agendar las mías.'; }
  flota.href = 'https://wa.me/573166265773?text=' + encodeURIComponent('Hola, Salomé. ' + t); $('span', flota).textContent = q;
}
['pointerenter', 'pointerdown', 'focus', 'click'].forEach(n => flota.addEventListener(n, escribe));
function abreGuia() {
  if (guiaAb || agAbierta) return; const v = viendo(); guiaAb = true;
  irA.forEach(b => { const e = v && v.matches(b.dataset.ir); b.toggleAttribute('aria-current', !!e); if (e) b.setAttribute('aria-current', 'true'); }); $$('img[data-src]', guia).forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
  raiz.classList.add('guiando'); [$('main'), $('footer'), cab].forEach(x => { x.inert = true; }); abreG.setAttribute('aria-expanded', 'true'); abreG.setAttribute('aria-label', 'Cerrar el menú'); guia.scrollTop = 0;
  history.scrollRestoration = 'manual'; history.pushState({ guia: 1 }, ''); $('h2', guia).focus({ preventScroll: true }); mover();
}
function cierraGuia(deHist) {
  if (!guiaAb) return; if (!deHist && history.state?.guia) { history.back(); return; }
  guiaAb = false; raiz.classList.remove('guiando'); [$('main'), $('footer'), cab].forEach(x => { x.inert = false; }); abreG.setAttribute('aria-expanded', 'false'); abreG.setAttribute('aria-label', 'Abrir el menú');
  const d = destino; destino = null; if (d) llega(d); else abreG.focus({ preventScroll: true });
  setTimeout(() => { history.scrollRestoration = 'auto'; }, 300); mover();
}
function llega(sel) {
  const e = $(sel), r = e.getBoundingClientRect(), i = actos.indexOf(e); let y = r.top + scrollY;
  if (MOV && i > 0) { const s = serv.getBoundingClientRect(); y = s.top + scrollY + (s.height - vh) * (i + .2) / (actos.length - .35); }
  else if (MOV && e.matches('.pieza')) y = altoP(piezas.indexOf(e));
  else if (e.matches('.pieza')) y -= vw < 600 ? Math.max(0, (vh - r.height) / 2) : Math.min((vh - r.height) / 2, vh - r.height - 96);
  else if (i > 0) y -= 44;
  else if (e === cierre.sec) y += r.height - vh;
  scrollTo({ top: y + 1, behavior: 'instant' }); const o = MOV && i > 0 ? serv : MOV && e.matches('.pieza') ? trab : e; o.tabIndex = -1; o.focus({ preventScroll: true });
}
guia.addEventListener('wheel', e => { if (guia.scrollHeight <= guia.clientHeight) e.preventDefault(); }, { passive: false });
abreG.addEventListener('click', () => guiaAb ? cierraGuia() : abreGuia());
irA.forEach(b => b.addEventListener('click', () => { destino = b.dataset.ir; cierraGuia(); }));
const io = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.ent').forEach(e => io.observe(e));

/* ---------- motor ---------- */
let antes = 0, vivo = 0, sucio = true, lentos = 0, calidad = 1, reposo = 0, baja = false, vel = 0, yM = 0, n = 0;
function cuadro(t) {
  vivo = requestAnimationFrame(cuadro); const real = t - antes, dt = lim(real / 1000 || .016, .001, .1); antes = t; n++;
  const y = Y = scrollY, cel = vw < 700; if (baja) { baja = false; calidad *= .85; medirGl(); }
  hero.paso(dt); cierre.paso(dt); pasoFin(); rollo.cerca = hero.cerca || cierre.cerca; if (!rollo.cerca) rollo.suelta();
  vel += ((y - yM) / Math.max(dt, .008) - vel) * (1 - Math.exp(-dt * 5)); reposo = y === yM ? reposo + dt : 0; yM = y;
  if (sucio || hero.r.v) { frases(hero.p); vuelaLogo(); } if (sucio) flotar();
  sucio = false;
  est.t += dt * (1 + Math.min(3, Math.abs(vel) / 900)); est.y = y / vh * .42; est.vis = 0; ojo += (ojoX - ojo) * (1 - Math.exp(-dt * 3)); pal = 'sala'; tinte = null;
  if (guiaAb) pal = 'agenda'; else if (agAbierta) pasoAgenda(dt); else { pasoServicios(dt); pasoDias(dt); pasoTrabajos(dt); pasoAgenda(dt); pasoSalome(); if (caja(cierre.sec).top < vh * .4) { pal = 'sala'; tinte = null; } }
  const P = PAL[pal], [A, B, m] = tinte ? [PAL[tinte[0]], PAL[tinte[1]], tinte[2]] : [P, P, 0], q = 1 - Math.exp(-dt * (tinte ? 6 : 3.4)); est.c.forEach((c, i) => c.forEach((_, j) => { c[j] += (mezcla(A.c[i][j], B.c[i][j], m) - c[j]) * q; })); est.sala_ += (mezcla(A.sala, B.sala, m) - est.sala_) * q; raiz.classList.toggle('claro', P.claro);
  const tapado = !agAbierta && !guiaAb && ((hero.ve && hero.p < .87 && y < hero.sec.offsetHeight - vh * 1.02) || (caja(cierre.sec).top <= 0 && caja(cierre.sec).bottom >= vh));
  if (gl && porSubir.length) gl.textura(porSubir.shift()); /* las fotos suben a la gráfica de a una, antes de que se necesiten */
  est.todo = cel;
  if (gl && !tapado && !(cel && reposo > 1.5 && n % 2)) { gl.pinta(est); if (real > 26 && real < 200) { if (++lentos > 45 && calidad > .7) { lentos = 0; baja = true; } } else lentos = Math.max(0, lentos - 1); }
}
function mover() { sucio = true; if (!MOV) { flotar(); return; } if (!vivo && !document.hidden) { antes = performance.now(); vivo = requestAnimationFrame(cuadro); } }
function parar() { cancelAnimationFrame(vivo); vivo = 0; }
const cv = $('#liquido');
function medirGl() { gl?.medir(vw, cv.clientHeight || vh, Math.min(devicePixelRatio || 1, 1.5) * calidad); }
let vhFijo = 0;
function medir() {
  const w = raiz.clientWidth, h = innerHeight;
  if (w === vw && vert.matches && Math.abs(h - vhFijo) < 130) { mover(); return; }
  geo.clear(); anchoP = 0; vw = w; vh = $('.hero .escena').clientHeight || h; vhFijo = h; est.grosor = vw < 700 ? .72 : lim(vw / 1440, .9, 1.4);
  if (MOV) { hero.preparar(); cierre.preparar(); hero.medir(); cierre.medir(); medirLogo(); est.sala = foto(vert.matches ? 'sala-v' : 'sala-h'); medirGl(); }
  mover();
}
function modo() {
  MOV = !quieto.matches; if (MOV && !gl) { gl = window.Liquido?.crear(cv); if (!gl) MOV = false; }
  raiz.classList.toggle('mov', MOV); vw = 0;
  if (!MOV) { parar(); raiz.classList.remove('claro', 'entra'); vids.forEach(v => v.pause()); finA = -1; [portada, fin, f1, f2, logo, nom, hero.caja, ...w1, ...w2, ...fotosP].forEach(e => e.removeAttribute('style')); hero.caja.classList.remove('lista'); cierre.caja.classList.remove('lista'); }
  medir();
}
new ResizeObserver(() => { geo.clear(); anchoP = 0; mover(); }).observe(document.body);
addEventListener('load', () => setTimeout(() => { if (MOV) KS.forEach(k => foto(nomFoto(k))); ['frasco-vino', 'tapa-vino', 'frasco-rosa', 'tapa-rosa', 'labial-vino', 'labial-punta-vino', 'pestanina-rosa', 'pestanina-punta-rosa'].forEach(foto); }, 1200));
addEventListener('scroll', mover, { passive: true }); addEventListener('resize', medir); quieto.addEventListener('change', modo);
document.addEventListener('visibilitychange', () => { raiz.classList.toggle('quieto', document.hidden); if (document.hidden) parar(); else mover(); });
document.fonts?.ready.then(() => { if (MOV) { medirLogo(); mover(); } });
setTimeout(() => raiz.classList.remove('entra'), 2600);
pasos.forEach(p => { p.tabIndex = -1; }); modo(); refresca();
/* enlaces para las historias destacadas: ?cita=pestañas abre la agenda con eso marcado */
const pide = new URLSearchParams(location.search).get('cita');
if (pide !== null) { const nn = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), o = $$('[name=s]', form).find(i => nn(i.value) === nn(pide) || nn(i.nextElementSibling.textContent) === nn(pide)); abrir(o ? o.value : ''); }
window.__aurea = { hero, cierre, est, abrir, cerrar };
})();
