'use strict';
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)'), vert = matchMedia('(max-aspect-ratio: 1/1)'), manoV = matchMedia('(max-aspect-ratio: 12/10)');
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TINTA = '#2a0712', MENU = '#86123a';
let MOV = !quieto.matches, vh = innerHeight, vw = innerWidth, agAbierta = false, guiaAb = false;
const velo = $('.velo'), lee = window.Perla?.lee, pv = window.Perla?.crear(velo);

/* un resorte: lo que se mueve en la página sale de aquí, así se puede interrumpir y devolver sin saltos */
class Resorte { constructor(x = 0, k = 44, c = 13.4) { Object.assign(this, { x, v: 0, meta: x, k, c }); }
  paso(dt) { for (let q = 0; q < 4; q++) { this.v += (this.k * (this.meta - this.x) - this.c * this.v) * dt / 4; this.x += this.v * dt / 4; } if (Math.abs(this.v) < .003 && Math.abs(this.meta - this.x) < .0008) { this.x = this.meta; this.v = 0; return false; } return true; } }

/* ---------- el velo: la misma luz cubre la pantalla para ir a otra parte ---------- */
const LUZ = { [TINTA]: '#c8607f', [MENU]: '#ff7d9c', '#d2c3dd': '#ffffff' }; let rafV = 0;
function luz(color, de, a, dura, fin) {
  cancelAnimationFrame(rafV); pv.medir(); pv.m = [.62, .45]; const c = lee([color, LUZ[color] || '#ffffff']), t0 = performance.now();
  const f = t => { const x = lim((t - t0) / dura), e = x < .5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); pv.pinta(c, c, de + (a - de) * e, t / 1000, { vela: true }); if (x < 1) rafV = requestAnimationFrame(f); else fin(); }; f(t0);
}
function cubre(color, listo, l) {
  if (!MOV || !pv) { listo(); return; } if (l) LUZ[color] = l;
  velo.style.cssText = 'display:block;opacity:1'; luz(color, 0, 1, 820, () => { listo(); velo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => { velo.style.cssText = ''; }; });
}
function destapa(color, listo) { if (!MOV || !pv) { listo?.(); return; } velo.style.cssText = 'display:block'; luz(color, 1, 0, 760, () => { velo.style.cssText = ''; listo?.(); }); }

/* ---------- la mano: cinco uñas que se repintan solas o al tocarlas ---------- */
const ancho = t => { const c = t < .17 ? Math.sqrt(1 - Math.pow(1 - t / .17, 2.3)) : 1; return (.5 * (1 + .04 * Math.sin(Math.PI * lim(t / .5))) - .17 * Math.pow(lim((t - .38) / .62), 1.35)) * c; };
class Mano {
  constructor(caja, otra) { this.caja = caja; this.otra = otra; this.u = [0, 0, 0, 0, 0]; this.m = [0, 0, 0, 0, 0]; this.cv = document.createElement('canvas'); this.cx = this.cv.getContext('2d'); }
  medir() {
    const w = this.caja.clientWidth, h = this.caja.clientHeight, d = Math.min(devicePixelRatio || 1, 2), k = manoV.matches ? 'v' : 'h'; if (this.k === k && this.w === w && this.h === h) return; if (!this.cv.parentNode) $('.fondo', this.caja).after(this.cv);
    if (this.k !== k) { this.im = new Image(); this.im.onload = () => this.pinta(); this.im.src = `cine/${this.otra}-${k}.webp`; }
    Object.assign(this, { k, w, h, d }); this.cv.width = w * d; this.cv.height = h * d;
    this.N = (window.LUGARES[k] || []).map(L => { const [b, p, i, r] = L.map(([x, y]) => [x * w * d, y * h * d]), lar = Math.hypot(p[0] - b[0], p[1] - b[1]), an = Math.hypot(r[0] - i[0], r[1] - i[1]) * 1.09; return { b, e: [(p[0] - b[0]) / lar, (p[1] - b[1]) / lar], lar, an }; }); this.pinta();
  }
  ve(i, meta, espera = 0) { setTimeout(() => { this.m[i] = meta; if (!this.raf) { this.t = performance.now(); this.raf = requestAnimationFrame(t => this.paso(t)); } }, espera); }
  paso(t) {
    const dt = Math.min(50, t - this.t) / 900; this.t = t; let vivo = false; this.u = this.u.map((u, i) => { const m = this.m[i], n = m > u ? Math.min(m, u + dt) : Math.max(m, u - dt); if (n !== m) vivo = true; return n; });
    this.pinta(); this.raf = vivo ? requestAnimationFrame(q => this.paso(q)) : 0;
  }
  pinta() {
    this.alPintar?.(this.u); const c = this.cx; c.clearRect(0, 0, this.cv.width, this.cv.height); if (!this.im?.complete || !this.im.naturalWidth) return;
    this.N.forEach((n, i) => {
      const u = this.u[i]; if (!u) return; const q0 = u * u * (3 - 2 * u), pt = (q, t) => { const y = t * n.lar, x = q * n.an; return [n.b[0] + n.e[0] * y - n.e[1] * x, n.b[1] + n.e[1] * y + n.e[0] * x]; };
      const fr = q => -.02 + q0 * 1.14 - .1 * q * q * 4 * .28 - .012 * Math.sin(q * 9 + i) * (1 - q0), P = new Path2D(), F = new Path2D();
      for (let s = 0; s <= 60; s++) P.lineTo(...pt(-ancho(s / 60), s / 60 * 1.035 - .015)); for (let s = 60; s >= 0; s--) P.lineTo(...pt(ancho(s / 60), s / 60 * 1.035 - .015)); P.closePath();
      const B = new Path2D(); for (let s = 0; s <= 24; s++) { const q = s / 24 * 1.3 - .65, p = pt(q, fr(q)); F.lineTo(...p); B.lineTo(...p); } F.lineTo(...pt(.7, -.1)); F.lineTo(...pt(-.7, -.1)); F.closePath();
      c.save(); c.clip(P); c.save(); c.clip(F); c.drawImage(this.im, 0, 0, this.cv.width, this.cv.height); c.restore();
      if (u < 1) { const g = n.an; c.lineJoin = 'round'; const raya = (k, a, w) => { c.strokeStyle = `rgba(${k},${a})`; c.lineWidth = g * w; c.stroke(B); }; [.26, .19, .13, .08, .04].forEach(w => raya('20,0,8', .085, w)); c.translate(-n.e[0] * g * .075, -n.e[1] * g * .075); [.09, .06, .035, .015].forEach(w => raya('255,255,255', .17, w)); }
      c.restore();
    });
  }
}
const hero = $('.hero'), cierre = $('.cierre'), M1 = new Mano($('.mano', hero), 'otra'), M2 = new Mano($('.mano', cierre), 'tuyas'), unas = $$('.una');
/* al repintarse de azul cielo o menta, el nombre pasa a tinta para que se lea */
M1.alPintar = u => [1, 4].forEach(i => unas[i].classList.toggle('clara', u[i] > (M1.k === 'v' ? .72 : .3)));
let film = null, listo = false, encima = false;
function finFilm() { if (listo) return; listo = true; raiz.classList.remove('entra'); if (film) { film.style.opacity = 0; const f = film; setTimeout(() => f.remove(), 700); film = null; } }
function empieza() {
  if (!MOV || !raiz.classList.contains('entra')) { finFilm(); return; }
  const k = manoV.matches ? 'v' : 'h', v = film = document.createElement('video'); v.muted = v.playsInline = true; v.setAttribute('muted', ''); v.preload = 'auto'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.poster = `cine/inicio-${k}.webp`; v.src = `cine/aurea-${k}.mp4`;
  $('.fondo', hero).after(v); v.addEventListener('ended', finFilm); v.addEventListener('error', finFilm); v.play().then(() => { setTimeout(() => $('.lema', hero).classList.add('ya'), 1500); }, finFilm);
  v.addEventListener('timeupdate', () => { if (v.currentTime > 2.6) raiz.classList.remove('entra'); }); setTimeout(() => { if (film && film.currentTime < .1) finFilm(); }, 5000);
}
unas.forEach((a, i) => { a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { encima = true; M1.ve(i, M1.m[i] ? 0 : 1); } }); a.addEventListener('pointerleave', () => { encima = false; }); });
setInterval(() => { if (!MOV || !listo || encima || document.hidden || agAbierta || guiaAb || scrollY > vh * .6) return; const i = Math.random() * 5 | 0; M1.ve(i, M1.m[i] ? 0 : 1); }, 2400);

/* ---------- servicios: un solo movimiento continuo. El scroll dice cuál sigue y el resorte lleva todo hasta allá ---------- */
const serv = $('.servicios'), fija = $('.fija', serv), actos = $$('.acto'), ind = $$('.indice a'), NS = actos.length, colS = actos.map(a => lee?.([a.dataset.c, a.dataset.l]));
const pS = window.Perla?.crear(fija), S = new Resorte(0), dedo = { x: .5, y: .5, mx: .5, my: .5 }; let visS = false, visT = false, marcaS = -1, cajaF = [0, 0, 1, 1];
const partes = actos.map(a => ({ a, f: $('.foto', a), im: $('.foto img', a), l: $$('h2 i', a), r: [$('.gancho', a), $('.det', a), $('.boton', a)] }));
const pasoS = () => (serv.offsetHeight - fija.offsetHeight) / 4.6, altoS = i => serv.offsetTop + pasoS() * (i ? i + .12 : 0);
const suave = x => { x = lim(x); return x * x * (3 - 2 * x); };
function marca(i) { if (i === marcaS) return; marcaS = i; ind.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
function dibujaS(t) {
  const x = lim(S.x, 0, NS - 1), i = Math.min(NS - 2, Math.floor(x)), q = x - i, quieta = q < .002 || q > .998; let tex = false;
  if (pS && !pS.muerto) { const H = vert.matches; pS.m = [(H ? .62 : .70) + (dedo.x - .5) * .34, (H ? .40 : .58) + (dedo.y - .5) * .3 + Math.sin(t * .31) * .035]; tex = pS.pinta(colS[i], colS[i + 1], q < .002 ? 0 : q > .998 ? 1 : q, t, { fotos: quieta ? null : [i, i + 1], F: cajaF }); } else fija.style.background = actos[Math.round(x)].dataset.c;
  partes.forEach((P, k) => {
    const d = k - x, l = Math.abs(d), si = l < .999; P.a.classList.toggle('ver', si); P.a.style.zIndex = l < .5 ? 2 : 1; if (!si) return;
    P.f.style.opacity = quieta ? (l < .5 ? 1 : 0) : tex ? 0 : 1 - suave(l); const n = P.l.length;
    P.l.forEach((e, j) => { const a = j / n * .28, y = d > 0 ? suave((d - .30 + .28 - a) / .55) : -suave((-d - a * .6) / .5); e.style.transform = `translate3d(0,${(y * 118).toFixed(2)}%,0)`; });
    P.r.forEach((e, j) => { const y = d > 0 ? suave((d - .06 + j * .05) / .42) : -suave((-d - .02) / .34); e.style.transform = `translate3d(0,${(y * 46).toFixed(2)}px,0)`; e.style.opacity = (1 - Math.abs(y)).toFixed(3); });
  });
}
/* un solo reloj para lo que está en pantalla; si no se ve nada de esto, se apaga */
let reloj = 0, tR = 0;
function tic(t) {
  const real = t - tR, dt = Math.min(.05, real / 1000 || .016); tR = t; if (!visS && !visT || !MOV || document.hidden || raiz.classList.contains('agendando')) { reloj = 0; return; }
  dedo.x += (dedo.mx - dedo.x) * Math.min(1, dt * 2.6); dedo.y += (dedo.my - dedo.y) * Math.min(1, dt * 2.6);
  if (visS) { S.paso(dt); pS?.cuida(real); dibujaS(t / 1000); } if (visT) { if (!tira) A.paso(dt); pT?.cuida(real); dibujaT(t / 1000); } reloj = requestAnimationFrame(tic);
}
const anda = () => { if (!reloj && MOV) { tR = performance.now(); reloj = requestAnimationFrame(tic); } };
addEventListener('pointermove', e => { dedo.mx = e.clientX / vw; dedo.my = e.clientY / vh; }, { passive: true });

/* ---------- diseños: las fotos se deslizan y las nueve uñas están siempre a la vista ---------- */
const trab = $('.trab'), piezas = $$('.pieza'), NP = piezas.length, caja9 = $('.abanico'), muestras = $$('.abanico button'), colT = piezas.map(a => lee?.([a.dataset.c, a.dataset.l]));
const pT = window.Perla?.crear(trab), A = new Resorte(0, 70, 16.5), fT = piezas.map(p => ({ p, f: $('.foto', p), n: $('.nom', p) })); let tira = null, movio = false, toca9 = null, geo = null;
function medirT() { const f = fT[0].f, h = f.offsetHeight, w = f.offsetWidth, W = trab.clientWidth, e = vert.matches ? .86 : .8; geo = { z: [-W, f.offsetTop + h * .1, W * 3, h * .8], w, W, e, s: w * (1 + e) / 2 + Math.max(14, W * .022), r: w * e + Math.max(14, W * .022) }; }
function dibujaT(t) {
  const x = lim(A.x, 0, NP - 1), i = Math.min(NP - 2, Math.floor(x)), q = x - i; if (!geo) medirT();
  if (pT && !pT.muerto) { pT.m = [.5 + (dedo.x - .5) * .3, .42 + (dedo.y - .5) * .25 + Math.sin(t * .29) * .04]; const mez = k => colT[i][k].map((c, j) => c + (colT[i + 1][k][j] - c) * suave(q)); const c = [mez(0), mez(1)]; pT.pinta(c, c, 0, t, { Z: geo.z }); } else trab.style.background = piezas[Math.round(x)].dataset.c;
  fT.forEach((P, k) => { const d = k - A.x, l = Math.abs(d), c = Math.min(1, l), X = Math.sign(d) * (c * geo.s + Math.max(0, l - 1) * geo.r); if (Math.abs(X) > geo.W * .5 + geo.w) { P.f.style.visibility = 'hidden'; } else { P.f.style.visibility = 'visible'; P.f.style.transform = `translate3d(calc(-50% + ${X.toFixed(2)}px),0,0) scale(${(1 - (1 - geo.e) * suave(c)).toFixed(4)})`; } const o = 1 - suave(l * 2.4); P.n.style.opacity = o.toFixed(3); P.n.style.visibility = o > .02 ? 'visible' : 'hidden'; P.n.style.transform = `translate3d(${(d * 60).toFixed(1)}px,0,0)`; });
  muestras.forEach((b, k) => { b.firstChild.style.transform = `translate3d(0,${(-(1 - suave(Math.abs(k - A.x))) * 20).toFixed(2)}%,0)`; });
}
function escoge(i) { i = lim(i, 0, NP - 1); A.meta = i; muestras.forEach((b, k) => { b.setAttribute('aria-pressed', k === i); }); piezas.forEach((p, k) => { $('.boton', p).tabIndex = !MOV || k === i ? 0 : -1; }); anda(); }
/* la uña que está justo debajo del dedo o del cursor, midiendo cada una */
const cual9 = x => { let m = 0, d = 1e9; muestras.forEach((b, i) => { const r = b.getBoundingClientRect(), e = Math.abs(x - (r.left + r.right) / 2); if (e < d) { d = e; m = i; } }); return m; };
muestras.forEach((b, i) => b.addEventListener('click', e => { if (!e.detail || !MOV) escoge(i); }));
caja9.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; toca9 = e.pointerId; escoge(cual9(e.clientX)); });
trab.addEventListener('pointerdown', e => { if (!MOV || e.target.closest('.boton,.carta') || (e.pointerType === 'mouse' && e.button)) return; movio = false; tira = { x: e.clientX, a: A.x, id: e.pointerId, h: [], en: e.target.closest('.pieza') }; });
trab.addEventListener('dragstart', e => e.preventDefault());
addEventListener('pointermove', e => {
  if (toca9 === e.pointerId) { const k = cual9(e.clientX); if (k !== A.meta) escoge(k); return; } if (!tira || e.pointerId !== tira.id) return; const d = e.clientX - tira.x; if (!movio && Math.abs(d) < 6) return;
  movio = true; let a = tira.a - d / geo.s; if (a < 0) a *= .3; if (a > NP - 1) a = NP - 1 + (a - NP + 1) * .3; A.x = a; A.v = 0; tira.h.push([e.timeStamp, a]); if (tira.h.length > 5) tira.h.shift(); const k = lim(Math.round(a), 0, NP - 1); if (k !== A.meta) escoge(k);
}, { passive: true });
const suelta = e => { if (toca9 === e.pointerId) { toca9 = null; return; } if (!tira) return; const T = tira; tira = null; if (!movio) { const k = piezas.indexOf(T.en); if (e.type === 'pointerup' && k >= 0) escoge(k); return; } const a = T.h[0], b = T.h.at(-1), v = T.h.length > 1 ? (b[1] - a[1]) / Math.max(8, b[0] - a[0]) * 1000 : 0; A.v = lim(v, -8, 8); escoge(Math.round(A.x + lim(v * .22, -2.4, 2.4))); };
addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);

/* ---------- días: los números del título son los botones ---------- */
const dias = $('.dias'), dia = $$('.dia'), nums = $$('.elige button'); let dAct = -1, relojD = 0, viendoD = false, escogio = false;
function para() { clearTimeout(relojD); $$('video', dias).forEach(v => v.pause()); }
function clienta(k, suyo) {
  para(); if (suyo) escogio = true; const d = dia[k], v = $('video', d), an = dia[dAct]; if (!v.src) v.src = v.dataset.src; v.play().catch(() => {});
  if (k !== dAct) { dia.forEach(x => { x.classList.toggle('antes', x === an); x.classList.remove('act'); }); d.offsetWidth; d.classList.add('act'); dAct = k; }
  nums.forEach((b, i) => { b.setAttribute('aria-pressed', i === k); b.classList.remove('corre'); if (i === k) { b.offsetWidth; b.classList.toggle('corre', !escogio); } });
  if (!escogio) relojD = setTimeout(() => clienta((k + 1) % 3), 5200);
}
nums.forEach((b, k) => b.addEventListener('click', () => { if (MOV) clienta(k, true); else dia[k].scrollIntoView({ block: 'center' }); }));
{ let x0 = null; const c = $('.clientas'); c.addEventListener('pointerdown', e => { x0 = e.clientX; }); c.addEventListener('pointerup', e => { if (x0 !== null && MOV && Math.abs(e.clientX - x0) > 34) clienta((dAct + (e.clientX < x0 ? 1 : 2)) % 3, true); x0 = null; }); c.addEventListener('pointercancel', () => { x0 = null; }); }

/* ---------- agenda ---------- */
const ag = $('.agenda'), form = $('form', ag), pasos = $$('.paso', ag), seguir = $('#seguir'), segT = $('span', seguir), atras = $('.atras'), cal = $('.cal'), cajaD = $('.diseno'), msj = $('.mensaje'); let paso = 0, diseno = null, volverA = null;
{ const hoy = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Bogota' })), f = (d, o) => d.toLocaleDateString('es-CO', o).replace('.', '');
  cal.innerHTML = Array.from({ length: 14 }, (_, i) => { const d = new Date(hoy); d.setDate(hoy.getDate() + i + 1); const v = f(d, { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''); return `<label class="op"><input type="radio" name="d" value="el ${v}" aria-label="${v}">${i < 7 ? `<small>${f(d, { weekday: 'short' })}</small>` : ''}<i></i><b>${d.getDate()}</b></label>`; }).join(''); }
const datos = () => { const F = new FormData(form); return { s: F.getAll('s'), d: F.get('d'), j: F.get('j'), b: (F.get('b') || '').trim(), n: (F.get('n') || '').trim() }; };
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a.at(-1), hayUnas = s => s.some(x => /uñas/.test(x)), nomD = () => diseno && $(`.pieza[data-k="${diseno}"] h3`).textContent;
function mensaje() { const { s, d, j, b, n } = datos(); return `Hola, Salomé.${n ? ` Soy ${n}.` : ''} Quiero agendar ${lista(s) || 'una cita'}${diseno && hayUnas(s) ? `, con el diseño “${nomD()}”` : ''}${d ? `, para ${d}` : ''}${j ? ` ${j}` : ''}${b ? `, en ${b}` : ''}. ¿Tienes espacio?`; }
function refresca() {
  const { s, d } = datos(), falta = paso === 0 ? !s.length : paso === 1 ? !d : false; seguir.classList.toggle('falta', falta); seguir.setAttribute('aria-disabled', falta);
  segT.textContent = paso === 2 ? 'Enviar por WhatsApp' : paso === 3 ? 'Volver a la página' : 'Seguir'; seguir.href = 'https://wa.me/573166265773?text=' + encodeURIComponent(mensaje()); if (paso === 2) { seguir.target = '_blank'; seguir.rel = 'noopener'; } else seguir.removeAttribute('target');
  msj.textContent = paso === 2 ? 'Le llega así: ' + mensaje() : ''; atras.classList.toggle('si', paso > 0 && paso < 3); const D = diseno && hayUnas(s); cajaD.hidden = !D; if (D) { $('span', cajaD).textContent = nomD(); $('img', cajaD).src = `imagenes/una-${diseno}-120.webp`; }
}
function irPaso(n) { paso = n; pasos.forEach((p, i) => { p.classList.toggle('act', i === n); p.tabIndex = -1; }); if (n === 3) $('#retoque').hidden = !hayUnas(datos().s); refresca(); ag.scrollTop = 0; if (agAbierta) (n === 2 && matchMedia('(hover:hover)').matches ? $('input', pasos[n]) : pasos[n]).focus({ preventScroll: true }); }
seguir.addEventListener('click', e => {
  if (paso === 2) { setTimeout(() => irPaso(3), 500); return; } e.preventDefault();
  if (seguir.classList.contains('falta')) { $('.ops,.cal', pasos[paso]).animate([{ transform: 'none' }, { transform: 'translateY(-10px)' }, { transform: 'none' }], { duration: 500, easing: 'ease-out' }); return; }
  if (paso === 3) { cerrar(); irPaso(0); return; } irPaso(paso + 1);
});
atras.addEventListener('click', () => irPaso(paso - 1)); form.addEventListener('submit', e => { e.preventDefault(); seguir.click(); }); form.addEventListener('input', refresca);
form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.name === 'b') { e.preventDefault(); $('[name=n]', form).focus(); } });
$('button', cajaD).addEventListener('click', () => { diseno = null; refresca(); });
const resto = () => [$('main'), $('footer'), $('.flota'), $('.cab'), $('.guia')], tapa = si => raiz.classList.toggle('tapada', si);
function abrir(s, d) {
  if (agAbierta) return; if (s) $$('[name=s]', form).forEach(i => { if (i.value === s) i.checked = true; }); if (d) diseno = d; if (paso === 3) irPaso(0); agAbierta = true; volverA = document.activeElement; tapa(true); refresca();
  cubre(TINTA, () => { raiz.classList.remove('guiando'); guiaAb = false; abreG.setAttribute('aria-expanded', 'false'); $('.abre span').textContent = 'Menú'; ag.hidden = false; raiz.classList.add('agendando'); resto().forEach(x => { x.inert = true; }); if (!history.state?.capa) history.pushState({ capa: 1 }, ''); irPaso(paso); tono(); });
}
function cerrar(deHist) { if (!agAbierta || ag.hidden) return; agAbierta = false; ag.hidden = true; raiz.classList.remove('agendando'); resto().forEach(x => { x.inert = false; }); if (!deHist && history.state?.capa) history.back(); volverA?.focus({ preventScroll: true }); destapa(TINTA, () => tapa(false)); tono(); anda(); }
$('.cerrar').addEventListener('click', () => cerrar());
$$('[data-agenda]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); abrir(a.dataset.agenda, a.dataset.d); }));
$('#retoque').addEventListener('click', e => {
  const i = $$('[name=d]', form).findIndex(x => x.checked), d = new Date(); d.setDate(d.getDate() + (i < 0 ? 1 : i + 1) + 21); const z = x => String(x).padStart(2, '0'), F = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}`;
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aurea Studio//ES', 'BEGIN:VEVENT', `UID:retoque-${Date.now()}@aurea`, `DTSTAMP:${F}T090000`, `DTSTART:${F}T100000`, `DTEND:${F}T103000`, 'SUMMARY:Retoque de uñas con Salomé', 'DESCRIPTION:Escríbele para apartar tu día: https://wa.me/573166265773', 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Retoque de uñas', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })); a.download = 'retoque-aurea.ics'; a.click(); e.currentTarget.textContent = 'Guardado para tu calendario';
});

/* ---------- menú ---------- */
const abreG = $('.abre'), guia = $('.guia'); abreG.hidden = false; if (history.state) history.replaceState(null, '');
function abreGuia() { if (guiaAb || agAbierta) return; guiaAb = true; tapa(true); cubre(MENU, () => { raiz.classList.add('guiando'); [$('main'), $('footer')].forEach(x => { x.inert = true; }); abreG.setAttribute('aria-expanded', 'true'); $('span', abreG).textContent = 'Cerrar'; history.pushState({ capa: 1 }, ''); tono(); }); }
function cierraGuia(deHist, sinAnim) { if (!guiaAb || !raiz.classList.contains('guiando')) return; guiaAb = false; raiz.classList.remove('guiando'); [$('main'), $('footer')].forEach(x => { x.inert = false; }); abreG.setAttribute('aria-expanded', 'false'); $('span', abreG).textContent = 'Menú'; if (!deHist && history.state?.capa) history.back(); if (sinAnim) tapa(false); else destapa(MENU, () => tapa(false)); tono(); }
abreG.addEventListener('click', () => guiaAb ? cierraGuia() : abreGuia());
addEventListener('popstate', () => { cerrar(true); cierraGuia(true); }); addEventListener('keydown', e => { if (e.key === 'Escape') { cerrar(); cierraGuia(); } });
history.scrollRestoration = 'auto';
/* ir a una parte: cae el color de ese lugar y debajo ya está lo que buscaba */
function ir(id) {
  const e = $(id), i = actos.indexOf(e), y = () => i >= 0 && MOV ? altoS(i) : id === '#inicio' ? 0 : e.getBoundingClientRect().top + scrollY;
  const salta = () => { scrollTo({ top: y() + (i > 0 ? 2 : 0), behavior: 'instant' }); if (i >= 0 && MOV) { S.x = S.meta = i; S.v = 0; } const o = i >= 0 && MOV ? serv : e; o.tabIndex = -1; o.focus({ preventScroll: true }); mira(); };
  if (i >= 0) cubre(actos[i].dataset.c, salta, actos[i].dataset.l); else if (guiaAb || Math.abs(y() - scrollY) > vh * 1.6) cubre(id === '#salome' ? TINTA : id === '#trabajos' ? piezas[A.meta].dataset.c : '#d2c3dd', salta); else { scrollTo({ top: y(), behavior: MOV ? 'smooth' : 'instant' }); }
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const h = a.getAttribute('href'); if (a.classList.contains('saltar')) { const m = $(h); m.tabIndex = -1; m.focus(); return; }
  if (a.closest('.indice')) { scrollTo({ top: altoS(ind.indexOf(a)) + 2, behavior: 'instant' }); return; }
  if (guiaAb) { const h0 = h; raiz.classList.remove('guiando'); guiaAb = false; [$('main'), $('footer')].forEach(x => { x.inert = false; }); abreG.setAttribute('aria-expanded', 'false'); $('span', abreG).textContent = 'Menú'; velo.style.cssText = `display:block;background:${MENU}`; history.replaceState(null, ''); guiaAb = true; ir(h0); guiaAb = false; tapa(false); return; } ir(h); }));

/* ---------- qué se está viendo ---------- */
const flota = $('.flota'), nom = $('.nombre'), ret = $('.retrato'), cab = $('.cab'); let pend = false;
const en = (e, y) => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom > y; };
function escribe() {
  const m = vh / 2, a = en(serv, m) ? actos[MOV ? S.meta : Math.max(0, actos.findIndex(x => en(x, m)))] : null, s = a && $('[data-agenda]', a).dataset.agenda; let t = 'Vi tu página y quiero agendar una cita.';
  if (s) t = `Quiero agendar ${s}. ¿Tienes espacio?`; else if (en(trab, m)) t = `Quiero unas uñas como las de “${$('h3', piezas[MOV ? A.meta : 0]).textContent}”. ¿Tienes espacio?`; else if (en(dias, m)) t = 'Vi cuánto duran tus uñas y quiero agendar las mías.';
  flota.href = 'https://wa.me/573166265773?text=' + encodeURIComponent('Hola, Salomé. ' + t);
}
['pointerenter', 'pointerdown', 'focus', 'click'].forEach(n => flota.addEventListener(n, escribe));
function tono() { const y = 38, c = guiaAb && raiz.classList.contains('guiando') ? true : en(serv, y) || en(trab, y) && MOV || en($('.salo'), y); raiz.style.setProperty('--t', c ? 'var(--luz)' : 'var(--tinta)'); cab.classList.toggle('foto-atras', en(ret, y)); document.body.classList.toggle('en-mano', !guiaAb && (en(hero, y) || en(cierre, y))); }
function mira() {
  pend = false; vh = innerHeight; tono(); if (!MOV) return;
  const r = serv.getBoundingClientRect(); visS = r.top < vh && r.bottom > 0; if (visS) { S.meta = lim(Math.floor(-r.top / pasoS() + .02), 0, 4); marca(S.meta); }
  const q = trab.getBoundingClientRect(); visT = q.top < vh && q.bottom > 0; if (visS || visT) anda();
  const s = ret.getBoundingClientRect(); if (s.top < vh && s.bottom > 0) nom.style.transform = `translate3d(0,${(s.top / vh * 30).toFixed(2)}vh,0)`;
}
addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(mira); } }, { passive: true });
new IntersectionObserver(L => { viendoD = L[0].isIntersecting; if (!MOV) return; if (viendoD && !agAbierta) clienta(dAct < 0 ? 0 : dAct); else para(); }, { threshold: .25 }).observe(dias);
new IntersectionObserver((L, o) => { if (L[0].isIntersecting) { cierre.classList.add('vista'); if (MOV) [0, 1, 2, 3, 4].forEach(i => M2.ve(i, 1, 350 + i * 260)); o.disconnect(); } }, { threshold: .45 }).observe(cierre);
const io = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' }); $$('.voz>*').forEach(e => { e.classList.add('ent'); io.observe(e); });

/* las fotos de cada parte se abren antes de llegar, una por una, para que nada se trabe al pasar */
const ab = new IntersectionObserver(L => L.forEach(async e => { if (!e.isIntersecting) return; ab.unobserve(e.target); for (const m of $$('img', e.target)) { m.loading = 'eager'; try { await m.decode(); } catch (_) {} const k = partes.findIndex(P => P.im === m); if (k >= 0 && pS) pS.sube(k, m); } }), { rootMargin: '140% 0px' }); [serv, trab, $('.salo'), cierre].forEach(e => ab.observe(e));

let wA = 0;
function medir() { vh = innerHeight; const w = raiz.clientWidth; if (w === wA && Math.abs(innerHeight - (medir.h || 0)) < 130) return; wA = w; medir.h = innerHeight; vw = w; M1.medir(); M2.medir(); if (MOV) { pS?.medir(); pT?.medir(); const a = fija.getBoundingClientRect(), b = partes[0].f.getBoundingClientRect(); cajaF = [b.left - a.left, b.top - a.top, b.width, b.height]; medirT(); dibujaS(0); dibujaT(0); } mira(); }
function modo() {
  MOV = !quieto.matches; raiz.classList.toggle('mov', MOV); wA = 0;
  if (!MOV) { finFilm(); para(); $$('.acto,.foto,.nom,.acto h2 i,.acto .dice>*,.abanico img').forEach(x => x.removeAttribute(x.classList.contains('acto') ? 'data-x' : 'style')); trab.style.background = fija.style.background = ''; actos.forEach(a => { a.style.zIndex = ''; }); dia.forEach(d => { const v = $('video', d); v.controls = true; if (!v.src) v.src = v.dataset.src; }); M2.im && (M2.u = M2.m = [1, 1, 1, 1, 1]); } else { $$('video', dias).forEach(v => { v.controls = false; }); escoge(A.meta); }
  medir(); if (!MOV) { M2.u = [1, 1, 1, 1, 1]; M2.pinta(); }
}
addEventListener('resize', medir); quieto.addEventListener('change', modo); addEventListener('load', medir);
document.addEventListener('visibilitychange', () => { raiz.classList.toggle('quieto', document.hidden); if (document.hidden) para(); else { anda(); if (viendoD && MOV) clienta(Math.max(0, dAct)); } });
modo(); irPaso(0); empieza();
if (location.hash.length > 1) addEventListener('load', () => { const e = document.getElementById(location.hash.slice(1)); if (!e || !e.closest('main')) return; const i = actos.indexOf(e); scrollTo({ top: i >= 0 && MOV ? altoS(i) + 2 : e.getBoundingClientRect().top + scrollY, behavior: 'instant' }); if (i >= 0 && MOV) S.x = S.meta = i; });
/* enlaces para las historias destacadas: ?cita=pestañas abre la agenda con eso marcado */
const pide = new URLSearchParams(location.search).get('cita');
if (pide !== null) { const nn = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), o = $$('[name=s]', form).find(i => nn(i.value) === nn(pide) || nn($('span', i.parentNode).textContent) === nn(pide)); abrir(o ? o.value : ''); }
window.__aurea = { S, A, M1, M2, pS, pT, escoge, clienta, abrir, cerrar, ir };
})();
