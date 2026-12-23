'use strict';
/* Motor líquido: un solo lienzo detrás de toda la página.
   Paso 1 (pequeño): los pliegues del esmalte. Paso 2: color, espacio de uñas y el espejo de tocador en 3D (la foto va plana y completa, nunca se deforma). */
window.Liquido = (() => {
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const F1 = `#version 300 es
precision highp float;uniform vec2 R;uniform float t,y;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float H(vec2 p){vec2 w=vec2(n(p*.8+vec2(t*.05,-t*.03)),n(p*.8+vec2(7.3-t*.04,2.1+t*.02)));float f=n(p*vec2(.55,.75)+w*1.9);
 return .55*(.5+.5*sin(f*10.5+w.y*3.6))+.45*(.5+.5*sin(f*5.+w.x*4.+1.7));}
void main(){vec2 p=(gl_FragCoord.xy/R.y)*1.75;p.y-=y;float e=.03,c=H(p);vec2 g=vec2(H(p+vec2(e,0))-c,H(p+vec2(0,e))-c)/e;
 vec3 N=normalize(vec3(-g*.42,1.));float s=pow(max(dot(N,normalize(vec3(-.35,.55,.8))),0.),26.);o=vec4(N.xy*.5+.5,c,s);}`;
const F2 = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 R,C,Q;uniform float aR,aA,aB,rm,vis,W,ang,rol,L;uniform vec3 c1,c2,c3;uniform sampler2D S,E,A,B;
vec2 cub(vec2 u,float as,float box){vec2 s=as>box?vec2(box/as,1.):vec2(1.,as/box);return (u-.5)*s+.5;}
vec3 oro(vec3 N,vec2 k){float e=N.y*.55-N.x*.3+N.z*.18+k.x*.35;float a=smoothstep(-.75,.1,e),b=smoothstep(.12,.55,e),c=smoothstep(.6,.86,e);
 float r=smoothstep(.12,.0,abs(e+.28+k.y*.2));vec3 q=mix(vec3(.23,.11,.03),vec3(.72,.42,.13),a);q=mix(q,vec3(.98,.78,.42),b);q=mix(q,vec3(1.,.97,.86),c);return q+r*vec3(.42,.25,.08);}
float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float G,T;
/* hacia dónde queda el borde más cercano */
vec2 gr2(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r,g=min(q.x,q.y)>0.?normalize(q):(q.x>q.y?vec2(1.,0.):vec2(0.,1.));return g*vec2(p.x<0.?-1.:1.,p.y<0.?-1.:1.);}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),u=gl_FragCoord.xy/R;vec4 s=texture(S,u);vec2 k=s.xy*2.-1.;
 vec3 col=mix(c1,c2,smoothstep(.05,.75,s.z));col=mix(col,c3,smoothstep(.55,1.,s.z)*.62);col+=c3*s.w*.3;
 vec2 eu=cub(vec2(u.x,1.-u.y)+k*vec2(.035,-.035),aR,R.x/R.y);vec3 ro=texture(E,eu).rgb;
 vec3 tin=mix(ro*ro*c3*1.25,ro*(.35+c2),.45);col=mix(col,tin+c3*s.w*.1,rm);
 if(vis>.001){
  G=Q.x*.1;T=max(Q.y*.016,2.2*W);
  vec2 q=p-C;float cr=cos(rol),sr=sin(rol);q.y+=L;q=vec2(cr*q.x+sr*q.y,-sr*q.x+cr*q.y);q.y-=L;q.y=-q.y;
  float ca=cos(ang),sa=sin(ang),F=Q.y*8.;
  col*=1.-.34*exp(-max(rr(q+vec2(0.,30.*W),vec2(max(Q.x*abs(ca),T),Q.y),G*abs(ca)),0.)/(36.*W))*vis;
  /* el hilo del que cuelga */
  float hw=1.7*W+.6;if(abs(q.x)<hw+1.&&q.y>Q.y){float x=clamp(q.x/hw,-1.,1.);vec3 N=vec3(x,.25*sin(q.y*.02),sqrt(1.-x*x));col=mix(col,oro(N,k),smoothstep(hw+.7,hw-.7,abs(q.x))*vis);}
  vec2 nu=q-vec2(0.,Q.y+T*1.5);float nr=T*1.25;if(length(nu)<nr+1.){vec2 n=nu/nr;col=mix(col,oro(vec3(n,sqrt(max(0.,1.-dot(n,n)))),k),smoothstep(nr+.7,nr-.7,length(nu))*vis);}
  if(abs(q.x)<Q.x*1.3+T*2.&&abs(q.y)<Q.y*1.3+T*2.){
   vec3 oo=vec3(0.,0.,F),dd=normalize(vec3(q,-F));
   vec3 ol=vec3(ca*oo.x-sa*oo.z,oo.y,sa*oo.x+ca*oo.z),dl=vec3(ca*dd.x-sa*dd.z,dd.y,sa*dd.x+ca*dd.z);
   /* sin ciclos a propósito: con un ciclo aquí, Windows tarda minutos en compilar */
   if(abs(dl.z)<.004)dl.z=dl.z<0.?-.004:.004;
   vec3 v=ol-dl*(ol.z/dl.z);float d=rr(v.xy,Q,G),f=dl.z>0.?-1.:1.,co=abs(dl.z);vec3 r=col;float cu=0.;
   if(d<1.){
     vec2 b=vec2(.5+.5*v.x*f/Q.x,.5-.5*v.y/Q.y);
     r=f>0.?textureLod(A,cub(b,aA,Q.x/Q.y),0.).rgb:textureLod(B,cub(b,aB,Q.x/Q.y),0.).rgb;
     /* reflejo del estudio: solo mientras gira; de frente la foto queda limpia */
     float am=smoothstep(.985,.35,co);vec3 Nw=vec3(-sa*f,0.,ca*f),rf=reflect(dd,Nw);
     vec3 re=textureLod(E,vec2(.5+rf.x*.45,.5-rf.y*.8-.1),0.).rgb;r=mix(r,re*1.08,am*.72);
     float gi=fract(ang/3.14159265),ba=v.x*f/Q.x*.55+v.y/Q.y*.5+mix(-1.7,1.7,gi);r+=smoothstep(.34,.0,abs(ba))*am*.4+smoothstep(.05,.0,abs(ba-.46))*am*.3;
     r+=smoothstep(-T-5.*W,-T,d)*.10;r*=1.-.28*smoothstep(-T-2.2*W,-T*.6,d);cu=1.;
   }
   /* aro: distancia real del rayo al borde, así conserva su grosor aunque el espejo quede de canto */
   vec2 g=gr2(v.xy,Q,G);vec3 ta=vec3(-g.y,g.x,0.),pe=normalize(cross(dl,ta));float ds=dot(vec3(g*d,0.),pe),x=clamp(ds/T,-1.,1.);
   float aro=clamp(T-abs(ds)+.6,0.,1.)*step(abs(d),Q.x*2.);
   if(aro>0.){
     vec3 fr=normalize(cross(pe,ta));if(dot(fr,dl)>0.)fr=-fr;vec3 N=pe*x+fr*sqrt(max(0.,1.-x*x));
     N=vec3(ca*N.x+sa*N.z,N.y,-sa*N.x+ca*N.z);vec3 rf=reflect(dd,N),re=textureLod(E,vec2(.5+rf.x*.42,.5-rf.y*.42),0.).rgb;
     float lu=dot(re,vec3(.3,.5,.2));lu=mix(.28,1.1,smoothstep(.35,.95,lu))*(.62+.5*smoothstep(-.7,.8,N.y*.7-N.x*.4))+.35*pow(max(0.,dot(N,normalize(vec3(-.45,.6,.66)))),18.);
     r=mix(r,mix(oro(N,k*.5),lu*vec3(1.04,.83,.52),.66),cu>0.?aro:1.);cu=max(cu,aro);
   }
   col=mix(col,r,cu*vis);
  }}
 float gr=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o=vec4(col+(gr-.5)*.018,1.);}`;
function crear(cv) {
  const g = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!g) return null;
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; };
  const prog = f => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, VS)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p);
    const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = g.getUniformLocation(p, a.name); } return { p, u }; };
  let P1, P2; try { P1 = prog(F1); P2 = prog(F2); } catch (e) { console.warn('Fondo líquido no disponible', e.message); return null; }
  const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const tx = () => { const x = g.createTexture(); g.bindTexture(g.TEXTURE_2D, x); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.MIRRORED_REPEAT], [g.TEXTURE_WRAP_T, g.MIRRORED_REPEAT]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([214, 170, 150, 255])); return x; };
  const seda = tx(), fb = g.createFramebuffer(), cache = new Map(), nada = { x: tx(), as: 1 };
  let w = 0, h = 0, sw = 0, sh_ = 0, esc = 1, impar = false;
  function medir(cw, ch, dpr) { esc = dpr; w = cv.width = Math.round(cw * dpr); h = cv.height = Math.round(ch * dpr); sh_ = 300; sw = Math.max(140, Math.round(300 * cw / ch)); if (sw > 480) { sh_ = Math.round(480 * ch / cw); sw = 480; }
    g.bindTexture(g.TEXTURE_2D, seda); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, sw, sh_, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, seda, 0); }
  function sube(o, el) { g.bindTexture(g.TEXTURE_2D, o.x); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, el); }
  function textura(el) {
    if (!el) return nada; let o = cache.get(el); if (!o) { o = { x: tx(), as: 1, ok: false, tm: -1 }; cache.set(el, o); }
    if (el.tagName === 'VIDEO') { if (!o.oye && el.requestVideoFrameCallback) { o.oye = true; const f = () => { o.nuevo = true; el.requestVideoFrameCallback(f); }; f(); }
      /* solo cuando el video trae un cuadro nuevo */
      if (el.readyState > 1 && el.currentTime !== o.tm && (!o.oye || o.nuevo || Math.abs(el.currentTime - o.tm) > .12)) { o.nuevo = false; o.tm = el.currentTime; o.as = el.videoWidth / el.videoHeight; sube(o, el); o.ok = true; } }
    else if (!o.ok && el.complete && el.naturalWidth) { o.as = el.naturalWidth / el.naturalHeight; sube(o, el); o.ok = true; }
    return o;
  }
  function pinta(e) {
    if (!(impar = !impar) || e.todo) { g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, sw, sh_); g.useProgram(P1.p); g.uniform2f(P1.u.R, sw, sh_); g.uniform1f(P1.u.t, e.t); g.uniform1f(P1.u.y, e.y); g.drawArrays(g.TRIANGLES, 0, 3); }
    const T = [[seda], [textura(e.sala)], [textura(e.a)], [textura(e.b)]], u = P2.u; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.useProgram(P2.p);
    [seda, T[1][0].x, T[2][0].x, T[3][0].x].forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); }); g.activeTexture(g.TEXTURE0);
    g.uniform1i(u.S, 0); g.uniform1i(u.E, 1); g.uniform1i(u.A, 2); g.uniform1i(u.B, 3); const s = esc;
    g.uniform2f(u.R, w, h); g.uniform2f(u.C, e.cx * s, e.cy * s); g.uniform2f(u.Q, Math.max(1, e.rx * s), Math.max(1, e.ry * s));
    g.uniform1f(u.ang, e.ang); g.uniform1f(u.rol, e.rol); g.uniform1f(u.L, e.largo * s); g.uniform1f(u.rm, e.sala_); g.uniform1f(u.vis, e.vis); g.uniform1f(u.W, s * e.grosor);
    g.uniform1f(u.aR, T[1][0].as); g.uniform1f(u.aA, T[2][0].as); g.uniform1f(u.aB, T[3][0].as); g.uniform3fv(u.c1, e.c[0]); g.uniform3fv(u.c2, e.c[1]); g.uniform3fv(u.c3, e.c[2]); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  return { medir, pinta, textura };
}
return { crear };
})();
