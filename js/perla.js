'use strict';
/* Esmalte ojo de gato: laca con polvo de luz. Una franja brillante se mueve con el dedo o el cursor, y al cambiar de color
   una luz recorre la pantalla y deja puesto lo siguiente. Sin ciclos dentro del shader: en Windows congelan la página al compilar. */
window.Perla = (() => {
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const FS = `#version 300 es
precision highp float;uniform vec2 R,m;uniform float q,t,foto,vela,px;uniform vec3 a0,a1,b0,b1;uniform vec4 F,Z;uniform sampler2D fa,fb;out vec4 o;
float ha(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
float calma=0.;
/* donde hay texto la luz tiene techo, para que el blanco siempre se lea; junto a las fotos brilla completa */
vec3 techo(vec3 c){float Y=dot(pow(clamp(c,0.,1.),vec3(2.2)),vec3(.2126,.7152,.0722)),M=.135;return c*mix(1.,pow(M*(1.-exp(-Y/M))/max(Y,1e-4),.4545),calma);}
vec3 laca(vec2 p,vec3 c0,vec3 c1,float brillo){
float w=.085*sin(p.x*2.3+t*.23)+.05*sin(p.x*4.1-p.y*2.2+t*.17+1.3),s=dot(p-m,vec2(-.40,.917))+w,s2=dot(p-m,vec2(.55,.835))-w*1.4-.55;
float b=exp(-s*s*13.),h=exp(-s*s*95.),b2=exp(-s2*s2*16.);
vec3 c=mix(c0*.62,c0,exp(-s*s*1.3));c=mix(c,c1,b*.46+b2*.13);c+=c1*h*.16;return techo(c)+c1*brillo*(1.-.6*calma)*(.03+b*.36+b2*.12);}
void main(){vec2 P=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float U=sqrt(R.x*R.y);vec2 p=P/U,T=R/U;
if(vela<.5){vec2 D=max(max(Z.xy-P,P-Z.xy-Z.zw),0.);calma=smoothstep(0.,.05*U,length(D));}
float z=ha(floor(P/px)),br=smoothstep(.80,1.,z)*(.55+.45*sin(t*1.3+z*220.));
float f=1.-(p.y+.34*p.x+.05*sin(p.x*3.6+t*.5+1.)+.028*sin(p.x*7.7-p.y*3.+t*.7))/(T.y+.34*T.x);
float e=q*1.36-.18,k=q<=0.?0.:q>=1.?1.:smoothstep(e+.10,e-.10,f),filo=exp(-pow((f-e)/.085,2.))*sin(3.14159*q);
if(vela>.5){vec3 c=laca(p,b0,b1,br)+b1*filo*(.45+br);float al=k;o=vec4(clamp(c,0.,1.)*al,al);return;}
vec3 c=mix(laca(p,a0,a1,br),laca(p,b0,b1,br),k)+b1*filo*(.36+br*.7);
if(foto>.5){vec2 v=(P-F.xy)/F.zw;vec2 d=min(P-F.xy,F.xy+F.zw-P);float al=clamp(min(d.x,d.y)+.5,0.,1.);
float kf=q<=0.?0.:q>=1.?1.:smoothstep(e+.035,e-.035,f);vec3 g=mix(texture(fa,v).rgb,texture(fb,v).rgb,kf);g+=mix(b1,vec3(1.),.35)*filo*(.42+br*.5);c=mix(c,g,al);}
o=vec4(clamp(c,0.,1.),1.);}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lee = p => p.map(rgb);
class Perla {
  constructor(en) {
    const cv = this.cv = document.createElement('canvas'); cv.className = 'perla'; cv.setAttribute('aria-hidden', 'true');
    const g = this.g = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!g) throw 0;
    const P = g.createProgram(); [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(([t, s]) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); g.attachShader(P, x); });
    g.bindAttribLocation(P, 0, 'a'); g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['R', 'm', 'q', 't', 'foto', 'vela', 'px', 'a0', 'a1', 'b0', 'b1', 'F', 'Z', 'fa', 'fb'].map(n => [n, g.getUniformLocation(P, n)])); g.uniform1i(this.u.fa, 0); g.uniform1i(this.u.fb, 1);
    this.tex = []; this.cal = 1; this.lentos = 0; this.m = [.6, .5]; en.prepend(cv); cv.addEventListener('webglcontextlost', () => { this.muerto = true; });
  }
  medir() { const w = this.cv.clientWidth, h = this.cv.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5) * this.cal, W = Math.max(1, Math.round(w * d)), H = Math.max(1, Math.round(h * d)); this.d = d; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.g.viewport(0, 0, W, H); } }
  /* si el equipo no alcanza, baja la resolución del fondo antes que la fluidez */
  cuida(dt) { if (dt > 24 && dt < 200) { if (++this.lentos > 14 && this.cal > .55) { this.lentos = 0; this.cal *= .8; this.medir(); } } else if (this.lentos) this.lentos -= .25; }
  sube(i, img) { if (this.tex[i] || !img.naturalWidth) return; const g = this.g, x = this.tex[i] = g.createTexture(); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, x); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
  pinta(a, b, q, t, { fotos, F, Z = F, vela = false } = {}) {
    const g = this.g, u = this.u, si = fotos && this.tex[fotos[0]] && this.tex[fotos[1]]; g.uniform2f(u.R, this.cv.width, this.cv.height); g.uniform1f(u.q, q); g.uniform1f(u.t, t % 3600); g.uniform1f(u.px, Math.max(1, Math.floor(this.d + .4))); g.uniform1f(u.vela, vela ? 1 : 0); g.uniform1f(u.foto, si ? 1 : 0);
    const U = Math.sqrt(this.cv.width * this.cv.height); g.uniform2f(u.m, this.m[0] * this.cv.width / U, this.m[1] * this.cv.height / U);
    g.uniform3fv(u.a0, a[0]); g.uniform3fv(u.a1, a[1]); g.uniform3fv(u.b0, b[0]); g.uniform3fv(u.b1, b[1]);
    this.Z = Z || this.Z; if (Z) g.uniform4f(u.Z, ...Z.map(x => x * this.d));
    if (si) { g.uniform4f(u.F, ...F.map(x => x * this.d)); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tex[fotos[0]]); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tex[fotos[1]]); }
    g.drawArrays(g.TRIANGLES, 0, 3); return !!si;
  }
}
return { crear(en) { try { return new Perla(en); } catch (e) { if (e) console.warn(e); return null; } }, lee };
})();
