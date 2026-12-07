/* Fundo da hero ArtProHub: formas soltas de mesh gradient que passam devagar (WebGL2, um passe só).
   Base: hero-bg.js da página Encaixe, com a rampa trocada pelo laranja da marca Bloco sobre o carvão.
   O degradê só aparece dentro das formas; o resto fica transparente (o carvão da página).
   Sem WebGL2 ou com erro: nada é desenhado e a hero fica só no carvão com as faixas. */
(() => {
  const canvas = document.querySelector("[data-hero-bg]");
  if (!canvas) return;
  const hero = canvas.parentElement;
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LOOP_SECONDS = 48;                 // uma volta completa das formas
  const RATE = (Math.PI * 2) / LOOP_SECONDS;

  // Rampa: brasa → laranja Bloco #F27A1A → laranja claro → âmbar, na diagonal.
  const STOPS = [
    ["#5a2205", 0.0],
    ["#b8480a", 0.22],
    ["#f27a1a", 0.46],
    ["#ff9a45", 0.66],
    ["#ffc27a", 0.84],
    ["#f27a1a", 1.0],
  ];

  // Formas: posição base (uv, y para cima), raio do percurso, frequências inteiras (mantêm o loop),
  // fase, tamanho, alongamento, giro (voltas por loop, inteiro), nº de ondas no contorno e força da onda.
  // Ficam nas bordas e em volta do título; o furo em volta do texto apaga o resto.
  const BLOBS = [
    // x,    y,    rx,   ry,   fx, fy, fase, tam,  along, giro, ondas, onda
    [0.08, 0.82, 0.10, 0.07, 1, 1, 0.0, 0.27, 1.45,  1, 2, 0.08],
    [0.93, 0.86, 0.08, 0.09, 1, 2, 2.1, 0.25, 1.15, -1, 3, 0.06],
    [0.97, 0.36, 0.06, 0.12, 2, 1, 4.0, 0.24, 1.55,  1, 2, 0.07],
    [0.03, 0.30, 0.07, 0.11, 1, 1, 1.3, 0.22, 1.25,  0, 3, 0.06],
    [0.68, 1.02, 0.14, 0.05, 1, 1, 3.3, 0.20, 1.60, -1, 2, 0.05],
    [0.30, 0.50, 0.10, 0.08, 1, 2, 5.2, 0.18, 1.00,  1, 2, 0.08],
  ];

  const vs = `#version 300 es
  in vec2 aPos;
  void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;

  const fs = `#version 300 es
  precision highp float;
  out vec4 fragColor;
  #define TWO_PI 6.28318530718
  #define N ${BLOBS.length}
  #define S ${STOPS.length}
  uniform vec2  u_res;
  uniform float u_time;
  uniform vec4  u_blobA[N];   // x, y, rx, ry
  uniform vec4  u_blobB[N];   // fx, fy, fase, tamanho
  uniform vec4  u_blobC[N];   // alongamento, giro, ondas, força da onda
  uniform vec3  u_mouse;      // cursor (x em unidades de aspecto, y para cima) e intensidade 0..1
  uniform vec3  u_stopCol[S];
  uniform float u_stopPos[S];
  uniform vec4  u_hole;       // centro (x em unidades de aspecto, y) e semieixos do furo do texto

  float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
  vec3 permute(vec3 x){ return mod(((x*34.0)+1.0)*x, 289.0); }
  float snoise(vec2 v){
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy)); vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0,0.0) : vec2(0.0,1.0);
    vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1; i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0); m = m*m; m = m*m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0; vec3 h = abs(x) - 0.5; vec3 ox = floor(x + 0.5); vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g; g.x = a0.x*x0.x + h.x*x0.y; g.yz = a0.yz*x12.xz + h.yz*x12.yw;
    return 130.0 * dot(m, g);
  }
  float noise(vec2 p){ return snoise(p) * 0.5 + 0.5; }
  vec2 loopOffset(float amp){ return amp * vec2(sin(u_time), 1.0 - cos(u_time)); }

  vec3 ramp(float t){
    for (int i = 0; i < S - 1; i++){
      if (t <= u_stopPos[i+1] || i + 2 >= S){
        float u = clamp((t - u_stopPos[i]) / max(u_stopPos[i+1] - u_stopPos[i], 1e-4), 0.0, 1.0);
        return mix(u_stopCol[i], u_stopCol[i+1], smoothstep(0.0, 1.0, u));
      }
    }
    return u_stopCol[S-1];
  }
  // Rampa borrada (média de 7 amostras): as cores escorrem umas nas outras, sem faixas visíveis
  vec3 rampSoft(float t){
    vec3 c = vec3(0.0); float ws = 0.0;
    for (int k = -3; k <= 3; k++){
      float w = 4.0 - abs(float(k));
      c += w * ramp(clamp(t + float(k) * 0.045, 0.0, 1.0)); ws += w;
    }
    return c / ws;
  }

  void main(){
    vec2 uv = gl_FragCoord.xy / u_res;
    float aspect = u_res.x / u_res.y;
    vec2 p = uv; p.x *= aspect;

    // Warp do campo (fbm de 1 oitava, média 0.25 subtraída para não deslocar o campo)
    vec2 nst = p * 1.3 + 59.0;
    vec2 q = vec2(noise(nst + loopOffset(0.35)), noise(nst + vec2(5.2,1.3) - loopOffset(0.35))) * 0.5;
    vec2 warp = (q - 0.25) * 0.9;

    // Formas: cada uma mostra o degradê inteiro (mesmas cores e mesma direção em todas).
    // Contorno ondulado (blobShape 3 do prompt) com alongamento, giro e nº de ondas próprios.
    // As cores das formas se misturam pelo peso de cada uma onde elas se encontram.
    vec2 dir = normalize(vec2(1.0, 0.62));          // diagonal do print: verde embaixo-esq., âmbar em cima-dir.
    float k = clamp(aspect, 0.6, 1.0);              // formas menores em tela em pé
    float field = 0.0, peak = 0.0, accW = 0.0;
    vec3 acc = vec3(0.0);
    for (int i = 0; i < N; i++){
      vec4 a = u_blobA[i]; vec4 b = u_blobB[i]; vec4 cc = u_blobC[i];
      vec2 c = vec2(a.x * aspect, a.y)
             + vec2(a.z * sin(u_time * b.x + b.z), a.w * cos(u_time * b.y + b.z));

      // Interação leve: a forma se inclina para o cursor (mais as "da frente") e incha um pouco perto dele
      float depth = 0.45 + 0.55 * fract(b.z * 0.37 + 0.2);
      vec2 toM = u_mouse.xy - c;
      c += toM * 0.08 * depth * u_mouse.z;
      float near = exp(-dot(toM, toM) * 5.0) * u_mouse.z;
      float sz = b.w * 0.85 * k * (1.0 + 0.18 * near);

      vec2 rel = p + warp * 0.12 - c;
      float rot = cc.y * u_time + b.z;
      vec2 d = mat2(cos(rot), sin(rot), -sin(rot), cos(rot)) * rel / sz;
      d.x /= cc.x;
      float ang = atan(d.y, d.x);
      float ph = b.z + u_time;
      float wob = sin(ang * cc.z + ph) + 0.3 * sin(ang * (cc.z + 1.0) - ph);   // contorno suave, sem pontas
      float dist = length(d) / max(1.0 + cc.w * wob, 0.2);
      float w = exp(-dist * dist * 1.9);

      // Degradê longo e suave em cada forma (mesmas cores e direção em todas)
      float f = dot(rel / sz + warp * 0.1, dir) * 0.36 + 0.5;
      f = clamp(f, 0.0, 1.0);
      // A cor usa um peso mais largo que a forma: onde duas se encontram, uma escorre na outra
      float wc = exp(-dist * dist * 0.7) + 1e-4;
      field += w;
      peak = max(peak, w);
      acc += wc * rampSoft(f);
      accW += wc;
    }
    vec3 col = acc / accW;
    // metade "maior peso" e metade "soma"; borda bem esfumada
    float m = mix(peak, field, 0.5);
    float alpha = smoothstep(0.07, 1.0, m);
    alpha = mix(alpha, alpha * alpha * (3.0 - 2.0 * alpha), 0.5);   // cauda mais longa na borda

    // Furo elíptico em volta do título, do subtítulo e do botão: o texto fica sempre sobre branco
    float e = length((p - u_hole.xy) / u_hole.zw);
    alpha *= smoothstep(0.75, 1.35, e);
    // Some antes da borda de baixo do canvas (sem corte reto sobre o painel)
    alpha *= smoothstep(0.0, 0.22, uv.y);

    // Grão (aditivo, 24 qps) só dentro das formas + dither contra faixas
    float gr = hash12(gl_FragCoord.xy + 59.0 + mod(floor(u_time * 24.0 * ${LOOP_SECONDS.toFixed(1)} / TWO_PI), 4096.0) * 137.0) - 0.5;
    col += gr * 0.06;
    col += (hash12(gl_FragCoord.xy) + hash12(gl_FragCoord.xy + 41.7) - 1.0) / 255.0;
    alpha *= 0.78;
    fragColor = vec4(clamp(col, 0.0, 1.0) * alpha, alpha);
  }`;

  const compile = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  const v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs);
  if (!v || !f) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = (n) => gl.getUniformLocation(prog, n);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  gl.uniform3fv(U("u_stopCol"), STOPS.flatMap(([c]) => hex(c)));
  gl.uniform1fv(U("u_stopPos"), STOPS.map(([, p]) => p));
  gl.uniform4fv(U("u_blobA"), BLOBS.flatMap((b) => b.slice(0, 4)));
  gl.uniform4fv(U("u_blobB"), BLOBS.flatMap((b) => b.slice(4, 8)));
  gl.uniform4fv(U("u_blobC"), BLOBS.flatMap((b) => b.slice(8, 12)));
  const uRes = U("u_res"), uTime = U("u_time"), uHole = U("u_hole"), uMouse = U("u_mouse");
  gl.uniform3f(uMouse, 0, 0, 0);

  // Furo: une título, subtítulo e botão; medido em relação ao canvas
  const holeEls = hero.querySelectorAll(".hero__title, .hero__sub, .hero .links, .hero__trust");
  const measureHole = () => {
    const c = canvas.getBoundingClientRect();
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    holeEls.forEach((el) => { const x = el.getBoundingClientRect(); l = Math.min(l, x.left); t = Math.min(t, x.top); r = Math.max(r, x.right); b = Math.max(b, x.bottom); });
    if (!isFinite(l) || !c.height) return;
    const cx = ((l + r) / 2 - c.left) / c.height;           // unidades de aspecto (altura = 1)
    const cy = 1 - ((t + b) / 2 - c.top) / c.height;         // y para cima
    const hx = (r - l) / 2 / c.height + 0.06, hy = (b - t) / 2 / c.height + 0.06;
    gl.uniform4f(uHole, cx, cy, hx, hy);
  };

  // O canvas cobre a hero até a metade do painel; tamanho do buffer: CSS × min(dpr, 2), lado maior ≤ 1600
  const shot = hero.querySelector(".fan");
  const resize = () => {
    const h = shot ? shot.offsetTop + shot.offsetHeight * 0.5 : hero.offsetHeight;
    canvas.style.height = `${Math.round(h)}px`;
    const w = canvas.clientWidth;
    let scale = Math.min(window.devicePixelRatio || 1, 2);
    const long = Math.max(w, h) * scale;
    if (long > 1600) scale *= 1600 / long;
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    measureHole();
    draw();
  };

  // Cursor (só mouse; toque não mexe nas formas). Suavizado a cada quadro.
  const mouse = { x: 0, y: 0, s: 0 }, target = { x: 0, y: 0, s: 0 };
  if (!reduce) {
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = canvas.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.height;
      target.y = 1 - (e.clientY - r.top) / r.height;
      target.s = e.clientY >= r.top && e.clientY <= r.bottom ? 1 : 0;
      if (mouse.s < 0.01) { mouse.x = target.x; mouse.y = target.y; }
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => { target.s = 0; });
  }

  let time = 1.2, last = 0, raf = 0, visible = true;
  const draw = () => { gl.uniform1f(uTime, time); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const tick = (now) => {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    time = (time + dt * RATE) % (Math.PI * 2);
    const ease = 1 - Math.pow(1 - 0.05, dt * 60);
    mouse.x += (target.x - mouse.x) * ease;
    mouse.y += (target.y - mouse.y) * ease;
    mouse.s += (target.s - mouse.s) * ease;
    gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.s);
    draw();
    raf = requestAnimationFrame(tick);
  };
  const start = () => { if (!raf && !reduce && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  new ResizeObserver(resize).observe(hero);
  if (document.fonts) document.fonts.ready.then(measureHole);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? start() : stop(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  resize();
  start();
})();
