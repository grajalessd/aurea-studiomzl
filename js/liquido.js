'use strict';
/* Motor líquido: un solo lienzo detrás de toda la página.
   Paso 1 (pequeño): los pliegues del esmalte. Paso 2: color, espacio de uñas, gota de oro y foto. */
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
uniform vec2 R,C,Q,D,I,aR,aA,aB;uniform float t,dr,tear,G,rm,vis,fA,fB,W;uniform vec3 c1,c2,c3;uniform sampler2D S,E,A,B;
float smn(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec2 cub(vec2 u,float as,float box,float f){vec2 s=as>box?vec2(box/as,1.):vec2(1.,as/box);u=(u-.5)*s;u.y+=(f-.5)*(1.-s.y);return u+.5;}
vec3 oro(vec3 N,vec2 k){float e=N.y*.55-N.x*.3+N.z*.18+k.x*.35;float a=smoothstep(-.75,.1,e),b=smoothstep(.12,.55,e),c=smoothstep(.6,.86,e);
 float r=smoothstep(.12,.0,abs(e+.28+k.y*.2));vec3 q=mix(vec3(.23,.11,.03),vec3(.72,.42,.13),a);q=mix(q,vec3(.98,.78,.42),b);q=mix(q,vec3(1.,.97,.86),c);return q+r*vec3(.42,.25,.08);}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),u=gl_FragCoord.xy/R;vec4 s=texture(S,u);vec2 k=s.xy*2.-1.;
 vec3 col=mix(c1,c2,smoothstep(.05,.75,s.z));col=mix(col,c3,smoothstep(.55,1.,s.z)*.62);col+=c3*s.w*.3;
 vec2 eu=cub(vec2(u.x,1.-u.y)+k*vec2(.035,-.035),aR.x,R.x/R.y,.5);vec3 ro=texture(E,eu).rgb;
 vec3 tin=mix(ro*ro*c3*1.25,ro*(.35+c2),.45);col=mix(col,tin+c3*s.w*.1,rm);
 if(vis>.001){
  vec2 q=(p-C)/max(Q,vec2(1.));float th=atan(q.y,q.x);
  float w=.062*sin(2.*th+t*.55)+.05*sin(3.*th-t*.42+1.3)+.026*sin(5.*th+t*.7);
  float m=min(Q.x,Q.y),dM=(length(q)/(1.+w)-1.)*m;if(m<2.)dM=1e4;
  vec2 g=(p-D)/max(dr,1.);if(g.y<0.){g.x*=1.+tear*pow(min(-g.y,2.6),1.35)*.75;g.y/=1.+tear*1.7;}
  float dD=(length(g)-1.)*dr;if(dr<1.)dD=1e4;
  float d=smn(dM,dD,min(46.*W,m*.5+1.));
  vec2 n=vec2(dFdx(d),-dFdy(d));n/=max(length(n),1e-3);
  col*=1.-.30*exp(-max(d-0.,0.)/(34.*W))*vis;
  float in_=smoothstep(1.,-1.,d);
  if(d<2.){
   vec2 l=(p-I);float al=atan(l.y,l.x);float fr=length(l)*(1.+.07*sin(3.*al+t)+.045*sin(5.*al-t*1.3))-G*(length(Q)*2.4);
   if(G<=0.)fr=1e4;if(G>=1.)fr=-1e4;
   vec2 b=(p-C)/(Q*2.28)+.5;float borde=smoothstep(-70.*W,0.,d);b-=n*borde*borde*.06;b+=k*.012;
   b+=normalize(l+1e-3)*sin(fr/(17.*W))*exp(-abs(fr)/(60.*W))*.016;
   float bx=Q.x/Q.y;vec3 fo=fr<0.?texture(B,cub(b,aB.x,bx,fB)).rgb:texture(A,cub(b,aA.x,bx,fA)).rgb;
   fo+=.05*smoothstep(.35,1.,s.w)+.12*borde*max(0.,dot(n,vec2(-.5,-.8)));
   float an=W*(9.+6.*max(n.y,0.)+3.*sin(th*2.+t*.6));float z=clamp(-d/an,0.,1.);
   vec3 N=vec3(n*vec2(1.,-1.)*cos(z*3.1416),sin(z*3.1416));vec3 au=oro(N,k);
   vec3 r=mix(au,fo,smoothstep(an-1.,an+1.,-d));
   float cr=W*13.;if(abs(fr)<cr){float zz=(fr+cr)/(2.*cr);vec2 ln=normalize(l+1e-3)*vec2(1.,-1.);r=mix(r,oro(vec3(ln*-cos(zz*3.1416),sin(zz*3.1416)),k),smoothstep(cr,cr-2.,abs(fr)));}
   float go=smoothstep(6.*W,-10.*W,dD-min(dM,0.)*.0)*step(dD,dM+8.*W);
   if(go>0.){float zz=sqrt(max(0.,1.-dot(g,g)));vec3 Ng=normalize(vec3(g*vec2(1.,-1.),zz+.15));r=mix(r,oro(Ng,k*.8),go);}
   col=mix(col,r,in_*vis);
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
    if (el.tagName === 'VIDEO') { if (el.readyState > 1 && el.currentTime !== o.tm) { o.tm = el.currentTime; o.as = el.videoWidth / el.videoHeight; sube(o, el); o.ok = true; } }
    else if (!o.ok && el.complete && el.naturalWidth) { o.as = el.naturalWidth / el.naturalHeight; sube(o, el); o.ok = true; }
    return o;
  }
  function pinta(e) {
    if (!(impar = !impar) || e.todo) { g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, sw, sh_); g.useProgram(P1.p); g.uniform2f(P1.u.R, sw, sh_); g.uniform1f(P1.u.t, e.t); g.uniform1f(P1.u.y, e.y); g.drawArrays(g.TRIANGLES, 0, 3); }
    const T = [[seda], [textura(e.sala)], [textura(e.a)], [textura(e.b)]], u = P2.u; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.useProgram(P2.p);
    [seda, T[1][0].x, T[2][0].x, T[3][0].x].forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); }); g.activeTexture(g.TEXTURE0);
    g.uniform1i(u.S, 0); g.uniform1i(u.E, 1); g.uniform1i(u.A, 2); g.uniform1i(u.B, 3); const s = esc;
    g.uniform2f(u.R, w, h); g.uniform2f(u.C, e.cx * s, e.cy * s); g.uniform2f(u.Q, e.rx * s, e.ry * s); g.uniform2f(u.D, e.dx * s, e.dy * s); g.uniform2f(u.I, e.ix * s, e.iy * s);
    g.uniform1f(u.dr, e.dr * s); g.uniform1f(u.tear, e.tear); g.uniform1f(u.G, e.g); g.uniform1f(u.rm, e.sala_); g.uniform1f(u.vis, e.vis); g.uniform1f(u.t, e.t); g.uniform1f(u.W, s * e.grosor); g.uniform1f(u.fA, e.fa ?? .5); g.uniform1f(u.fB, e.fb ?? .5);
    g.uniform2f(u.aR, T[1][0].as, 0); g.uniform2f(u.aA, T[2][0].as, 0); g.uniform2f(u.aB, T[3][0].as, 0); g.uniform3fv(u.c1, e.c[0]); g.uniform3fv(u.c2, e.c[1]); g.uniform3fv(u.c3, e.c[2]); g.drawArrays(g.TRIANGLES, 0, 3);
  }
  return { medir, pinta, textura };
}
return { crear };
})();
