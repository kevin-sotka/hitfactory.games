// The menus' look: cracked stone slabs and a stormy sky with the sun trying to get through. All made in code.
const TAU = Math.PI * 2, root = document.documentElement.style;
function dice(seed) { let s = seed | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const board = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const paint = (name, canvas, type) => canvas.toBlob((b) => b && root.setProperty(name, `url(${URL.createObjectURL(b)})`), type, 0.86);

// ---- stone: bumpy noise lit from the top right, where the sun is ----
function rock() {
  const N = 384, c = board(N, N), g = c.getContext('2d'), img = g.createImageData(N, N), h = new Float32Array(N * N), r = dice(3);
  for (const [n, amp] of [[4, 1], [9, 0.6], [22, 0.34], [56, 0.2], [128, 0.13]]) {
    const v = Float32Array.from({ length: n * n }, r);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N * n, w = y / N * n, i = u | 0, j = w | 0, a = u - i, b = w - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), i2 = (i + 1) % n, j2 = (j + 1) % n;
      h[y * N + x] += amp * ((v[j * n + i] * (1 - s) + v[j * n + i2] * s) * (1 - t) + (v[j2 * n + i] * (1 - s) + v[j2 * n + i2] * s) * t);
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const at = h[y * N + x], lit = at - h[((y + N - 2) % N) * N + (x + 2) % N], k = Math.max(90, Math.min(255, 196 + lit * 210 + (at - 1.1) * 46 + (r() - 0.5) * 16)), o = (y * N + x) * 4;
    img.data[o] = k; img.data[o + 1] = k * 0.985; img.data[o + 2] = k * 0.96; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); paint('--rock', c);
}
function cracks() {
  const N = 1100, c = board(N, N), g = c.getContext('2d'), r = dice(11), lines = [];
  const grow = (x, y, a, wide, left) => {
    const pts = [[x, y]];
    while (left-- > 0) { a += (r() - 0.5) * 1.5; const d = 9 + r() * 24; x += Math.cos(a) * d; y += Math.sin(a) * d; pts.push([x, y]); if (wide > 0.9 && r() < 0.2) grow(x, y, a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.7), wide * 0.6, 2 + r() * 5); }
    lines.push([pts, wide]);
  };
  for (let i = 0; i < 26; i++) grow(r() * N, r() * N, r() * TAU, 1.1 + r() * 1.5, 5 + r() * 9);
  g.lineJoin = 'miter';
  for (const [off, color] of [[1.4, 'rgba(255,244,220,.42)'], [0, 'rgba(22,20,24,.72)']]) {
    g.strokeStyle = color;
    for (const [pts, wide] of lines) for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) for (let i = 1; i < pts.length; i++) {      // thin at the ends
      g.lineWidth = wide * (0.35 + 1.1 * Math.sin(Math.PI * i / pts.length)); g.beginPath(); g.moveTo(pts[i - 1][0] + ox - off, pts[i - 1][1] + oy + off); g.lineTo(pts[i][0] + ox - off, pts[i][1] + oy + off); g.stroke();
    }
  }
  paint('--cracks', c);
}
// ---- slabs: every one gets its own broken edge ----
const SLABS = 'button, a.home, #go, #list a, #list span, #card, #license';
function edge(r, big) {
  const side = (n, f) => Array.from({ length: n }, (_, i) => f((i + 0.6 + r() * 0.8) / (n + 1) * 100, r() < 0.22 ? 4 + r() * 5 * big : r() * 2.2)), cut = () => 3 + r() * (r() < 0.35 ? 15 : 7) * big, px = (v) => `${v.toFixed(1)}px`, far = (v) => `calc(100% - ${px(v)})`, pc = (v) => `${v.toFixed(1)}%`;
  return `polygon(${[`${px(cut())} 0`, ...side(5, (a, d) => `${pc(a)} ${px(d)}`), `${far(cut())} 0`, `100% ${px(cut())}`, ...side(2, (a, d) => `${far(d)} ${pc(a)}`), `100% ${far(cut())}`, `${far(cut())} 100%`,
    ...side(5, (a, d) => `${pc(100 - a)} ${far(d)}`), `${px(cut())} 100%`, `0 ${far(cut())}`, ...side(2, (a, d) => `${px(d)} ${pc(100 - a)}`), `0 ${px(cut())}`].join()})`;
}
let made = 0;
function carve(e) {
  if (e.dataset.slab || e.closest('#touch')) return;
  let seed = 7; for (const ch of e.id || e.textContent || String(made++)) seed = Math.imul(seed, 31) + ch.charCodeAt(0) | 0;      // the same words always break the same way
  const r = dice(seed); e.dataset.slab = 1;
  e.style.setProperty('--edge', edge(r, 1)); e.style.setProperty('--face', edge(r, 0.8)); e.style.setProperty('--at', `${-r() * 1100 | 0}px ${-r() * 1100 | 0}px`);
}
const look = (n) => { if (n.nodeType !== 1) return; if (n.matches(SLABS)) carve(n); n.querySelectorAll(SLABS).forEach(carve); };
new MutationObserver((all) => all.forEach((m) => m.addedNodes.forEach(look))).observe(document.body, { childList: true, subtree: true });
look(document.body);
const cliff = document.getElementById('cliff');      // the rock wall on the home page has a jagged top
if (cliff) { const r = dice(5), n = Math.max(12, Math.min(40, innerWidth / 40 | 0)); cliff.style.setProperty('--ridge', `polygon(0 100%, ${Array.from({ length: n + 1 }, (_, i) => `${(i + (i && i < n ? (r() - 0.5) * 0.8 : 0)) / n * 100}% ${(i % 2 ? r() * 14 : 14 + r() * 26).toFixed(0)}px`).join()}, 100% 100%)`); }

// ---- the sky ----
const SKY = `precision highp float; uniform vec2 size; uniform float t;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float ridge(float x,float s){ float y=0.,a=.5; for(int i=0;i<6;i++){ y+=a*(1.-abs(2.*n(vec2(x,s))-1.)); x=x*2.1+3.7; a*=.48; } return y; }
void main(){
  vec2 uv=gl_FragCoord.xy/size; float asp=size.x/size.y; vec2 p=vec2((uv.x-.5)*max(asp,.8),uv.y);
  vec2 sun=vec2(.24*max(asp,.8),.56); vec2 d=p-sun; float r=length(d*vec2(1.,1.25));
  float up=max(uv.y-.2,.02); vec2 q=vec2(p.x/(up+.42),1.1/(up+.3))*1.7; q.x+=t*.012;
  vec2 w=vec2(fb(q+t*.01),fb(q+7.3-t*.008)); float c=fb(q*1.25+w*2.1), lump=fb(q*1.25+w*2.1+vec2(.09,-.12));
  float gap=smoothstep(.36,.02,r+(c-.5)*.5);
  vec3 col=mix(vec3(.035,.045,.07),vec3(.23,.26,.31),smoothstep(.28,.78,c)); col=mix(col,vec3(.17,.12,.17),smoothstep(.5,.2,uv.y)*.5);
  float side=clamp((c-lump)*5.+.3,0.,1.); col+=vec3(1.,.62,.28)*side*exp(-r*3.2)*.95; col+=vec3(.35,.4,.5)*side*.09;
  vec3 open=mix(vec3(1.,.93,.7),vec3(.93,.55,.24),smoothstep(0.,.3,r)); col=mix(col,open,gap*.95); col+=vec3(1.,.72,.38)*exp(-r*5.)*.35;
  float a=atan(d.x,-d.y), ray=smoothstep(.45,.85,n(vec2(a*7.+2.,t*.05))*.7+n(vec2(a*17.,3.-t*.04))*.4)*smoothstep(1.5,.5,abs(a)); col+=vec3(1.,.74,.42)*ray*exp(-r*2.3)*.42;
  float far=.2+.21*ridge(p.x*1.5+4.,2.), near=.08+.24*ridge(p.x*1.15+9.,8.);
  float f1=smoothstep(far+.003,far-.003,uv.y), f2=smoothstep(near+.003,near-.003,uv.y);
  float g=fb(vec2(p.x*16.,uv.y*30.)); col=mix(col,mix(vec3(.12,.13,.17),vec3(.5,.35,.24),exp(-r*3.)*.9)*(.7+g*.5),f1); col=mix(col,vec3(.045,.045,.058)*(.6+g),f2);
  col*=1.-.32*pow(length(uv-.5)*1.3,2.); col+=(h(gl_FragCoord.xy)-.5)*.012; gl_FragColor=vec4(pow(col,vec3(.8)),1.);
}`;
function sky(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }'], [gl.FRAGMENT_SHADER, SKY]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a'), at = (n) => gl.getUniformLocation(prog, n), size = at('size'), time = at('t'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  return { gl, draw(t) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(size, canvas.width, canvas.height); gl.uniform1f(time, t); gl.drawArrays(gl.TRIANGLES, 0, 3); } };
}
const fit = (c) => { const k = Math.min(1, 900 / Math.max(innerWidth, innerHeight, 1)); c.width = Math.max(2, innerWidth * k); c.height = Math.max(2, innerHeight * k); };
const live = document.getElementById('sky');
if (live) {      // home: a new sky every few seconds, faded in slowly. Drawing it every frame made the whole page crawl.
  const c = board(2, 2), s = sky(c), pair = [board(2, 2), board(2, 2)], calm = matchMedia('(prefers-reduced-motion: reduce)'), EVERY = 6; let n = 0, top = 0;
  if (s) {
    live.prepend(...pair);
    const next = (now) => {
      top = 1 - top; const to = pair[top]; if (now) fit(c); to.width = c.width; to.height = c.height; s.draw(40 + n++ * EVERY * 0.8); to.getContext('2d').drawImage(c, 0, 0);
      pair[1].style.transition = now ? 'none' : `opacity ${EVERY}s linear`; pair[1].style.opacity = top;      // the second one lies on top
    };
    next(true); let wide = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; next(true); } });      // not when a phone hides its address bar
    setInterval(() => { if (!calm.matches && !document.hidden && cliff.getBoundingClientRect().top > 0) next(false); }, EVERY * 1000 + 200);
  }
} else if (document.getElementById('menu')) {      // the other menus: one picture of it, so the game keeps the graphics card to itself
  const c = board(2, 2); fit(c); const s = sky(c);
  if (s) { s.draw(40); paint('--sky', c, 'image/jpeg'); setTimeout(() => s.gl.getExtension('WEBGL_lose_context')?.loseContext(), 1500); }
}
rock(); cracks();
