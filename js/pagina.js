'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)'), vert = matchMedia('(max-aspect-ratio: 1/1)');
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mezcla = (a, b, t) => a + (b - a) * t;
let MOV = !quieto.matches, vw = 0, vh = 0, gl = null, agAbierta = false;

/* ---------- colores: tres tonos del esmalte + si el texto va claro ---------- */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const PAL = Object.fromEntries(Object.entries({
  sala: ['#c58f84', '#dcab9d', '#f6dccf', 0, 1], titulo: ['#cf948d', '#e3b2a8', '#fbe3d8', 0, .55],
  unas: ['#d3878f', '#e9aeb0', '#fde2dc', 0, .12], tradicional: ['#22060d', '#4d0f1f', '#a5384c', 1, .12], pestanas: ['#2c170d', '#5d351f', '#c08a5c', 1, .12],
  maquillaje: ['#c98f72', '#e2b394', '#fce5d0', 0, .15], cambios: ['#7f95a8', '#a9bccb', '#edf4f8', 0, .12],
  dias: ['#cc808a', '#e0a1a6', '#fbdcd8', 0, .15], dias42: ['#8b93b0', '#b3b6cd', '#eeeaf4', 0, .12],
  flores: ['#d3878f', '#e9aeb0', '#fde2dc', 0, 0], 'azul-noche': ['#070c2c', '#152263', '#5b74d6', 1, 0], francesa: ['#c39f92', '#dcc0b4', '#f8ece4', 0, .1], vino: ['#22060d', '#4d0f1f', '#a5384c', 1, 0],
  cielo: ['#6ba3c6', '#9cc7e0', '#eaf6fb', 0, 0], mandarina: ['#e07a1c', '#f3a045', '#ffdba6', 0, 0], negro: ['#0d0609', '#2c101c', '#7c3650', 1, 0], rojo: ['#4a0407', '#8e0d15', '#e4483f', 1, 0], plata: ['#8b959e', '#b1b9c0', '#f0f3f5', 0, 0],
  agenda: ['#2b0a13', '#551727', '#b0586a', 1, .42], salome: ['#241310', '#4a2720', '#a9735b', 1, 0],
}).map(([k, v]) => [k, { c: v.slice(0, 3).map(hex), claro: !!v[3], sala: v[4] }]));
let pal = 'sala';

/* ---------- la película ---------- */
const CUADROS = 49, FPS = 24, FIN = 143 / FPS;
let blob, cuadros;
const pedirVideo = () => blob ||= fetch('cine/gota.mp4').then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b));
function pedirCuadros() {
  if (cuadros) return cuadros;
  cuadros = { im: [], av: new Set() };
  const orden = []; for (const p of [16, 8, 4, 2, 1]) for (let i = 0; i < CUADROS; i += p) if (!orden.includes(i)) orden.push(i);
  let k = 0;
  const sig = () => { if (k >= orden.length) return; const i = orden[k++], im = new Image(); im.src = `cine/v/${String(i).padStart(2, '0')}.webp`;
    im.decode().then(() => { cuadros.im[i] = im; cuadros.av.forEach(f => f()); }).catch(() => {}).finally(sig); };
  for (let j = 0; j < 4; j++) sig();
  return cuadros;
}
class Film {
  constructor(sec, mapa) { this.sec = sec; this.mapa = mapa; this.caja = $('.film', sec); this.t = this.meta = mapa(0); this.p = 0; this.modo = ''; }
  preparar() {
    const m = vert.matches ? 'c' : 'v'; if (this.modo === m) return; this.modo = m;
    this.caja.classList.remove('lista'); this.el?.remove(); this.ultimo = -1;
    if (m === 'v') {
      const v = this.el = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1;
      v.addEventListener('seeked', () => { if (this.el === v) this.caja.classList.add('lista'); });
      pedirVideo().then(u => { v.src = u; v.addEventListener('loadedmetadata', () => { v.currentTime = Math.max(.001, this.t); }, { once: true }); }).catch(() => {});
    } else { this.el = document.createElement('canvas'); this.cx = this.el.getContext('2d'); this.medir(); pedirCuadros().av.add(() => { this.ultimo = -1; this.pintar(); }); }
    this.caja.append(this.el);
  }
  medir() { if (this.modo === 'c') { const d = Math.min(devicePixelRatio || 1, 2); this.el.width = this.caja.clientWidth * d; this.el.height = this.caja.clientHeight * d; this.ultimo = -1; } }
  paso(dt) {
    const r = this.sec.getBoundingClientRect(); this.ve = r.bottom > 0 && r.top < vh; if (r.bottom < -vh * .5 || r.top > vh * 1.5) return;
    this.p = lim(-r.top / Math.max(1, r.height - vh)); this.meta = this.mapa(this.p);
    this.t += (this.meta - this.t) * (1 - Math.exp(-dt * 9)); if (Math.abs(this.meta - this.t) < .002) this.t = this.meta;
    this.pintar();
  }
  pintar() {
    if (this.modo === 'v') {
      const v = this.el; if (v.readyState < 1 || v.seeking) return;
      const t = lim(this.t, .001, FIN - .01); if (Math.abs(v.currentTime - t) > .012) v.currentTime = t; else if (v.readyState > 1) this.caja.classList.add('lista');
    } else {
      const x = lim(this.t / FIN) * (CUADROS - 1), im = cuadros.im; let i = Math.round(x);
      for (let d = 0; d < CUADROS; d++) { if (im[i - d]) { i -= d; break; } if (im[i + d]) { i += d; break; } }
      if (!im[i] || i === this.ultimo) return; this.ultimo = i;
      const c = this.el, q = im[i], s = Math.max(c.width / q.width, c.height / q.height);
      this.cx.drawImage(q, (c.width - q.width * s) / 2, (c.height - q.height * s) / 2, q.width * s, q.height * s); this.caja.classList.add('lista');
    }
  }
}
const hero = new Film($('.hero'), p => lim(p / .82) * FIN), cierre = new Film($('.cierre'), p => (1 - lim(p * 1.05)) * FIN);

/* ---------- portada ---------- */
const portada = $('.portada'), f1 = $('.f1'), f2 = $('.f2'), w1 = $$('.w', f1), w2 = $$('.w', f2), logo = $('.marca svg'), hueco = $('.hueco'), cab = $('.cab');
let vuelo = null;
function medirLogo() {
  portada.style.transform = ''; logo.style.transform = 'none';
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
function vuelaLogo() {
  if (!vuelo) return; const k = MOV && !agAbierta ? suave(0, vh * .62, scrollY) : 1, y = Math.min(scrollY, vh * .2) * (1 - k);
  logo.style.transform = k === 1 ? 'none' : `translate3d(${vuelo.x * (1 - k)}px,${vuelo.y * (1 - k) - y * .3}px,0) scale(${mezcla(vuelo.s, 1, k)})`;
}

/* ---------- letras ---------- */
$$('.acto h2,.acto h3').forEach(h => { let i = 0; const t = h.textContent; h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map(w => `<span class="nb" aria-hidden="true">${[...w].map(c => `<span class="l1" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' '); h.setAttribute('role', 'heading'); h.setAttribute('aria-level', h.tagName[1]); });

/* ---------- la gota que se abre: servicios, días y agenda comparten el mismo líquido ---------- */
const est = { cx: 0, cy: 0, rx: 0, ry: 0, dx: 0, dy: 0, dr: 0, tear: 0, ix: 0, iy: 0, g: 0, vis: 0, a: null, b: null, fa: .5, fb: .5, c: PAL.sala.c.map(x => [...x]), sala_: 1, t: 0, y: 0, grosor: 1, sala: null };
const fotos = new Map();
function foto(n) { if (!n) return null; let i = fotos.get(n); if (!i) { i = new Image(); i.decoding = 'async'; i.src = `imagenes/${n}.webp`; fotos.set(n, i); i.decode?.().then(() => { sucio = true; }).catch(() => {}); } return i; }
const tam = () => vw < 700 ? '-560' : '-1100';
const nomFoto = k => k === 'pestanas' ? 'e-pestanas-572' : 'e-' + k + tam();
function lugarGota() { return vert.matches ? { cx: vw * .5, cy: vh * (vw > 600 ? .33 : .355), rx: Math.min(vw * .43, vh * .27), ry: Math.min(vw * .5, vh * (vw > 600 ? .215 : .25)) } : { cx: vw * .735, cy: vh * .5, rx: Math.min(vw * .225, vh * .47), ry: Math.min(vh * .41, vw * .27) }; }
/* k: escena actual, u: avance 0..1 hacia la siguiente, T: imágenes, abre: tamaño general */
function gota(T, k, u, abre, off, G, desde0) {
  const cae = lim(u / .4), ab = lim((u - .36) / .64), s = desde0 && k === 0 ? suave(0, 1, ab) * (1 + .12 * Math.sin(ab * Math.PI)) : 1;
  est.vis = 1; est.cx = G.cx; est.cy = G.cy + off; est.rx = G.rx * s * abre; est.ry = G.ry * s * abre;
  est.ix = G.cx + G.rx * .12; est.iy = est.cy - G.ry * .3; est.a = T[k]; est.b = T[k + 1] || T[k];
  if (desde0 && k === 0) { est.a = est.b = T[1]; est.g = 1; const R = Math.min(G.rx, G.ry) * .3; est.dx = G.cx; est.dy = est.cy + Math.sin(est.t * .9) * 8; est.dr = R * (1 - suave(.1, .8, ab)) * abre; est.tear = .9 * (1 - ab); return; }
  est.g = u > .36 ? Math.max(.001, ab * ab * (3 - 2 * ab)) : 0; est.dx = est.ix; est.dy = mezcla(-90, est.iy, cae * cae); est.dr = u > 0 && u < .62 ? 30 * est.grosor * (1 - suave(.38, .62, u)) * (vert.matches ? .85 : 1.15) : 0; est.tear = 1.1 * (1 - cae * .7);
}
const serv = $('.servicios'), actos = $$('.acto'), KS = actos.slice(1).map(a => a.dataset.k); let aAct = -1;
function pasoServicios() {
  const r = serv.getBoundingClientRect(); if (r.top > vh || r.bottom < 0) return false;
  const N = actos.length, x = lim(-r.top / (r.height - vh)) * (N - .35), k = Math.min(N - 1, Math.floor(x)), u = k === N - 1 ? 0 : suave(.42, 1, x - k), fin = suave(N - .72, N - .35, x);
  const act = r.top > vh * .5 ? -1 : fin > .5 ? N : u > .5 ? k + 1 : k;
  if (act !== aAct) { aAct = act; actos.forEach((a, i) => { a.classList.toggle('act', i === act); a.classList.toggle('pas', i < act); }); }
  gota([null, ...KS.map(n => foto(nomFoto(n)))], k, u, suave(vh * .9, 0, r.top) * (1 - fin), Math.max(0, r.top) * .4 + Math.min(0, r.bottom - vh), lugarGota(), true);
  pal = act <= 0 ? 'titulo' : act >= N ? 'dias' : KS[act - 1]; return true;
}
const dias = $('.dias'), dia = $$('.dia'), rue = $$('[data-r]'), vids = dia.map(d => $('video', d)); let dAct = -1;
const jugar = (v, si) => { if (si) { if (!v.src) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); };
function pasoDias() {
  const r = dias.getBoundingClientRect(), ve = r.top < vh * .7 && r.bottom > 0;
  if (!ve) { if (dAct !== -1) { dAct = -1; vids.forEach(v => jugar(v, false)); dia.forEach(d => d.classList.remove('act')); rue.forEach(s => { s.style.transform = ''; }); } return false; }
  const x = lim(-r.top / (r.height - vh)) * 2.75, k = Math.min(2, Math.floor(x)), u = k === 2 ? 0 : suave(.42, 1, x - k), a = u > .5 ? k + 1 : k;
  if (a !== dAct) { dAct = a; dia.forEach((d, i) => d.classList.toggle('act', i === a)); rue.forEach(s => { s.style.transform = `translateY(${-s.dataset.r.split(',')[a]}em)`; }); }
  vids.forEach((v, i) => jugar(v, i === k || (i === k + 1 && x - k > .3)));
  const G = lugarGota(); if (vert.matches) { G.cy = vh * .42; G.rx = Math.min(vw * .37, vh * .21); G.ry = vh * .185; } else { G.cx = vw * .53; G.rx = Math.min(vw * .165, vh * .36); }
  gota(vids.map(v => v.readyState > 1 ? v : foto(v.poster.match(/dia-\d+/)[0])), k, u, suave(vh * .7, 0, r.top) * suave(0, vh * .7, r.bottom), Math.max(0, r.top) * .5 + Math.min(0, r.bottom - vh), G);
  pal = a === 2 ? 'dias42' : 'dias'; return true;
}

/* ---------- río de trabajos ---------- */
const trab = $('.trab'), piezas = $$('.pieza'), fotosP = piezas.map(p => $('.foto', p));
function pasoTrabajos() {
  const r = trab.getBoundingClientRect(); if (r.top > vh * .5 || r.bottom < vh * .4) return false;
  let mejor = 1e9, m = null; piezas.forEach((p, i) => { const b = p.getBoundingClientRect(), q = (b.top + b.height * .45 - vh * .5) / vh; if (Math.abs(q) < mejor) { mejor = Math.abs(q); m = p; } if (Math.abs(q) < 1.2) fotosP[i].style.transform = `translate3d(${(i % 2 ? 1 : -1) * q * 2.2}vw,${q * -5}vh,0) rotate(${q * (i % 2 ? 2.4 : -2.4)}deg)`; });
  pal = r.top > 0 && mejor > .9 ? 'flores' : m.dataset.k; return true;
}

/* ---------- Salomé ---------- */
const salo = $('.salo'), nom = $('.nombre'), ret = $('.retrato');
function pasoSalome() { const r = salo.getBoundingClientRect(); if (r.top > vh * .55 || r.bottom < vh * .35) { if (r.top < vh && r.bottom > 0) nombre(); return false; } nombre(); pal = 'salome'; return true; }
function nombre() { const q = ret.getBoundingClientRect().top / vh; nom.style.transform = `translate3d(0,${q * 34}vh,0) scale(${1 + Math.abs(q) * .1})`; }

/* ---------- la agenda ---------- */
const lugar = $('.lugar'), ag = $('.agenda'), form = $('form', ag), pasos = $$('.paso', ag), seguir = $('#seguir'), atras = $('.atras'), barra = $('.avance i'), cal = $('.cal'), cajaD = $('.diseno'), msj = $('.mensaje');
let paso = 0, diseno = null, volverA = null, uAg = 1, fotoAg = 'e-unas', fotoAnt = 'e-unas';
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
function cambiaFoto(n) { if (!n || n === fotoAg) return; fotoAnt = fotoAg; fotoAg = n; uAg = 0; mover(); }
const nomAg = n => n.startsWith('t-') ? n + (vw < 700 ? '-420' : '-900') : nomFoto(n.slice(2));
function refresca() {
  const { s, d } = datos(), falta = paso === 0 ? !s.length : paso === 1 ? !d : false;
  seguir.classList.toggle('falta', falta); seguir.setAttribute('aria-disabled', falta);
  seguir.textContent = paso === 2 ? 'Enviar por WhatsApp' : paso === 3 ? 'Volver a la página' : 'Seguir';
  seguir.href = 'https://wa.me/573166265773?text=' + encodeURIComponent(mensaje()); if (paso === 2) { seguir.target = '_blank'; seguir.rel = 'noopener'; } else seguir.removeAttribute('target');
  msj.textContent = paso === 2 ? 'Le llega así: ' + mensaje() : ''; atras.classList.toggle('si', paso > 0 && paso < 3); barra.style.transform = `translateX(${-[67, 34, 8, 0][paso]}%)`;
  const D = diseno && hayUnas(s); cajaD.hidden = !D; if (D) { $('span', cajaD).textContent = $(`.pieza[data-k="${diseno}"] h3`).textContent; $('img', cajaD).src = `imagenes/t-${diseno}-420.webp`; }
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
form.addEventListener('change', e => { if (e.target.name === 's') { const s = datos().s; if (e.target.checked) cambiaFoto(diseno && /uñas/.test(e.target.value) ? 't-' + diseno : fotoDe(e.target.value)); else if (s.length) cambiaFoto(fotoDe(s.at(-1))); } });
$('button', cajaD).addEventListener('click', () => { diseno = null; cambiaFoto('e-unas'); refresca(); });
const resto = () => [...$$('main>*').filter(x => x !== lugar), $('footer'), $('.flota'), $('.abre'), $('.guia'), cab];
function abrir(s, d) {
  if (s) { $$('[name=s]', form).forEach(i => { if (i.value === s) i.checked = true; }); }
  if (d) diseno = d; if (paso === 3) irPaso(0); refresca();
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
  const r = lugar.getBoundingClientRect(), ve = agAbierta || (r.top < vh * .55 && r.bottom > vh * .45), asoma = agAbierta || (r.top < vh && r.bottom > 0); if (!asoma) return false;
  if (uAg < 1) uAg = Math.min(1, uAg + dt / 1.5);
  const G = lugarGota(); if (vert.matches) { G.cx = vw * .79; G.cy = vh * .775; G.rx = vw * .15; G.ry = vw * .165; } else { G.cx = vw * .8; G.rx = Math.min(vw * .165, vh * .36); G.ry = Math.min(vh * .36, vw * .22); }
  const abre = vert.matches && vh < 770 ? 0 : agAbierta ? 1 : suave(vh * .8, vh * .1, r.top) * suave(vh * .1, vh * .8, r.bottom), off = agAbierta ? 0 : r.top;
  gota([foto(nomAg(fotoAnt)), foto(nomAg(fotoAg))], uAg < 1 ? 0 : 1, uAg < 1 ? uAg : 0, abre, off, G); if (ve) pal = 'agenda'; return true;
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
  else if (e.matches('.pieza')) y -= vw < 600 ? Math.max(0, (vh - r.height) / 2) : Math.min((vh - r.height) / 2, vh - r.height - 96);
  else if (i > 0) y -= 44;
  else if (e === cierre.sec) y += r.height - vh;
  scrollTo({ top: y + 1, behavior: 'instant' }); const o = MOV && i > 0 ? serv : e; o.tabIndex = -1; o.focus({ preventScroll: true });
}
guia.addEventListener('wheel', e => { if (guia.scrollHeight <= guia.clientHeight) e.preventDefault(); }, { passive: false });
abreG.addEventListener('click', () => guiaAb ? cierraGuia() : abreGuia());
irA.forEach(b => b.addEventListener('click', () => { destino = b.dataset.ir; cierraGuia(); }));
const io = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.ent,.pieza').forEach(e => io.observe(e));

/* ---------- motor ---------- */
let antes = 0, vivo = 0, sucio = true, lentos = 0, calidad = 1, vel = 0, yM = 0, n = 0;
function cuadro(t) {
  vivo = requestAnimationFrame(cuadro); const real = t - antes, dt = Math.min(.1, real / 1000 || .016); antes = t; n++;
  hero.paso(dt); cierre.paso(dt); const y = scrollY; vel += ((y - yM) / Math.max(dt, .008) - vel) * (1 - Math.exp(-dt * 5)); const quietoY = y === yM; yM = y;
  if (sucio) { frases(hero.p); vuelaLogo(); flotar(); }
  sucio = false;
  est.t += dt * (1 + Math.min(3, Math.abs(vel) / 900)); est.y = y / vh * .42; est.vis = 0; pal = 'sala';
  if (guiaAb) pal = 'agenda'; else if (agAbierta) pasoAgenda(dt); else { pasoServicios(); pasoDias(); pasoTrabajos(); pasoAgenda(dt); pasoSalome(); if (cierre.sec.getBoundingClientRect().top < vh * .4) pal = 'sala'; }
  const P = PAL[pal], q = 1 - Math.exp(-dt * 3.4); est.c.forEach((c, i) => c.forEach((_, j) => { c[j] += (P.c[i][j] - c[j]) * q; })); est.sala_ += (P.sala - est.sala_) * q; raiz.classList.toggle('claro', P.claro);
  const tapado = !agAbierta && !guiaAb && ((hero.ve && hero.p < .87 && y < hero.sec.offsetHeight - vh * 1.02) || (cierre.sec.getBoundingClientRect().top <= 0 && cierre.sec.getBoundingClientRect().bottom >= vh));
  if (gl && !tapado && !(vw < 700 && quietoY && n % 2)) { gl.pinta(est); if (real > 26 && real < 200) { if (++lentos > 45 && calidad > .45) { lentos = 0; calidad *= .75; medirGl(); } } else lentos = Math.max(0, lentos - 1); }
}
function mover() { sucio = true; if (!MOV) { flotar(); return; } if (!vivo && !document.hidden) { antes = performance.now(); vivo = requestAnimationFrame(cuadro); } }
function parar() { cancelAnimationFrame(vivo); vivo = 0; }
const cv = $('#liquido');
function medirGl() { gl?.medir(vw, cv.clientHeight || vh, Math.min(devicePixelRatio || 1, 1.5) * calidad); }
let vhFijo = 0;
function medir() {
  const w = raiz.clientWidth, h = innerHeight;
  if (w === vw && vert.matches && Math.abs(h - vhFijo) < 130) { mover(); return; }
  vw = w; vh = $('.hero .escena').clientHeight || h; vhFijo = h; est.grosor = vw < 700 ? .72 : lim(vw / 1440, .9, 1.4);
  if (MOV) { hero.preparar(); cierre.preparar(); hero.medir(); cierre.medir(); medirLogo(); est.sala = foto(vert.matches ? 'sala-v' : 'sala-h'); medirGl(); }
  mover();
}
function modo() {
  MOV = !quieto.matches; if (MOV && !gl) { gl = window.Liquido?.crear(cv); if (!gl) MOV = false; }
  raiz.classList.toggle('mov', MOV); vw = 0;
  if (!MOV) { parar(); raiz.classList.remove('claro', 'entra'); vids.forEach(v => v.pause()); [portada, f1, f2, logo, nom, hero.caja, ...w1, ...w2, ...fotosP].forEach(e => e.removeAttribute('style')); hero.caja.classList.remove('lista'); cierre.caja.classList.remove('lista'); }
  medir();
}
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
