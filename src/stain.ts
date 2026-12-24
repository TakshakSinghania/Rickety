// Coffee stains. One hidden WebGL canvas paints them all, then hands each one over as a picture.
// Colour is what the paper lets through, so thin liquid is golden and pooled liquid is nearly black, as it is in life.
export type Circle = [x: number, y: number, r: number];
export type RGB = [number, number, number];
export type Spill = { circles: Circle[]; ink: RGB; strength?: number; seed: number; ring?: [x: number, y: number, r: number, width: number, from: number, to: number] };

export const UNIT = 320; // every stain and drawing is laid out on a 320 by 320 sheet
export const COFFEE: RGB = [0.42, 0.86, 1.55], MAX = 28, MELT = 16;

/** Distance to the edge of the spill: negative inside. The shader does the same sum. */
export function edge(circles: Circle[], x: number, y: number) {
  let d = 1e3;
  for (const [cx, cy, r] of circles) {
    const e = Math.hypot(x - cx, y - cy) - r, k = Math.min(MELT, r * 1.1), h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
}

const FRAG = /* glsl */ `precision highp float;
uniform vec3 C[${MAX}]; uniform int N; uniform vec3 ink; uniform float seed, grow, strength, scale, high; uniform vec4 ring; uniform vec2 arc;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n2(p); p = mat2(1.6,1.2,-1.2,1.6) * p + 7.3; a *= .5; } return s; }
void main(){
  vec2 p = vec2(gl_FragCoord.x, high - gl_FragCoord.y) * scale, o = p + seed * 91.7;
  // The front never moves evenly: paper pulls it along
  vec2 q = p + (vec2(fbm(o*.021), fbm(o*.021 + 40.)) - .5) * 17.;
  float d = 1e3;
  if (ring.z > 0.) {
    vec2 v = q - ring.xy; float a = atan(v.x, -v.y), w = ring.w * (.35 + 1.3 * fbm(o*.03 + 3.));
    a = a < 0. ? a + 6.2832 : a; d = abs(length(v) - ring.z) - w;
    float gap = arc.x < arc.y ? min(a - arc.x, arc.y - a) : -1.; /* arc is the missing part */ d = max(d, gap * ring.z);
  }
  for (int i = 0; i < ${MAX}; i++) { if (i >= N) break;
    float e = length(q - C[i].xy) - C[i].z, k = min(${MELT}., C[i].z * 1.1), h = max(k - abs(d - e), 0.) / k; d = min(d, e) - h*h*k*.25; }
  d += (fbm(o*.07) - .5) * 3.6 + (n2(o*.42) - .5) * .9 + (n2(o*1.3) - .5) * .45;
  d += (1. - grow) * (34. + 60. * fbm(o*.03 + 11.));
  float inside = smoothstep(.55, -.55, d), e = max(-d, 0.);
  // Drying carries the colour outwards and leaves it at the rim
  float rimA = .35 + 1.15 * smoothstep(.25, .75, fbm(o*.022 + 5.));
  float rim = exp(-e/.85) * 1.15 * rimA + exp(-e/4.2) * .34 * rimA;
  float wash = .06 + .62 * smoothstep(.2, .8, fbm(o*.013 + 20.)) + .18 * fbm(o*.05 + 31.);
  // Older shorelines, where it stopped for a while and went on
  float tide = 0.;
  for (int i = 0; i < 3; i++) { float f = float(i), at = 7. + 15.*f + 26. * (fbm(o*.02 + 13.*f + 50.) - .3), g = e - at;
    float on = smoothstep(.42, .62, fbm(o*.017 + 9.*f + 70.));
    tide += on * (exp(-abs(g)/.75) * .34 + (g > 0. ? exp(-g/9.) * .16 : 0.)); }
  float settled = smoothstep(.7, 1., grow), grain = (n2(o*1.9) * .6 + n2(o*3.7) * .4 - .5) * .3;
  float body = wash + tide * settled + rim * mix(.35, 1., settled);
  body *= 1. + grain; body += smoothstep(.82, .9, n2(o*.8)) * .08 * settled;
  // Written as see-through colour, so it stains whatever it lies on
  vec3 through = exp(-ink * body * strength * inside * 1.28); float least = min(through.r, min(through.g, through.b));
  gl_FragColor = vec4(through - least, 1. - least);
}`;

let gl: WebGLRenderingContext | null = null, sheet: HTMLCanvasElement | null = null;
const at: Record<string, WebGLUniformLocation | null> = {};
function open() {
  if (sheet) return gl;
  sheet = document.createElement('canvas'); sheet.width = sheet.height = 1200;
  gl = sheet.getContext('webgl', { antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
  const g = gl, prog = g.createProgram()!;
  for (const [type, src] of [[g.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'], [g.FRAGMENT_SHADER, FRAG]] as const) {
    const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(s)); g.attachShader(prog, s);
  }
  g.linkProgram(prog); if (!g.getProgramParameter(prog, g.LINK_STATUS)) return (gl = null);
  g.useProgram(prog); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(prog, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(prog, 'a'), 2, g.FLOAT, false, 0, 0);
  for (const n of ['C', 'N', 'ink', 'seed', 'grow', 'strength', 'scale', 'high', 'ring', 'arc']) at[n] = g.getUniformLocation(prog, n);
  return g;
}

/** Paints a spill over the whole of a canvas. grow 0..1 is how far it has spread. */
export function paint(canvas: HTMLCanvasElement, s: Spill, grow = 1, unit = UNIT) {
  const g = open(), x = canvas.getContext('2d')!, w = canvas.width, h = canvas.height;
  x.clearRect(0, 0, w, h); if (grow <= 0) return;
  if (!g) { // no WebGL: a plain brown puddle, still the right shape
    x.fillStyle = `rgb(${s.ink.map((v) => 255 * Math.exp(-v * 0.62 * (s.strength ?? 1))).join(',')})`; x.scale(w / unit, w / unit);
    for (const [cx, cy, r] of s.circles) { x.beginPath(); x.arc(cx, cy, r * grow, 0, 7); x.fill(); }
    if (s.ring) { x.lineWidth = s.ring[3] * 2; x.strokeStyle = x.fillStyle; x.beginPath(); x.arc(s.ring[0], s.ring[1], s.ring[2], 0, 7); x.stroke(); }
    x.setTransform(1, 0, 0, 1, 0, 0); return;
  }
  if (w > sheet!.width || h > sheet!.height) { sheet!.width = Math.max(w, sheet!.width); sheet!.height = Math.max(h, sheet!.height); }
  const flat = new Float32Array(MAX * 3); s.circles.slice(0, MAX).forEach((c, i) => flat.set(c, i * 3));
  g.viewport(0, 0, w, h); g.uniform3fv(at.C, flat); g.uniform1i(at.N, Math.min(MAX, s.circles.length)); g.uniform3fv(at.ink, s.ink);
  g.uniform1f(at.seed, s.seed % 50); g.uniform1f(at.grow, grow); g.uniform1f(at.strength, s.strength ?? 1); g.uniform1f(at.scale, unit / w); g.uniform1f(at.high, h);
  g.uniform4f(at.ring, ...((s.ring?.slice(0, 4) ?? [0, 0, 0, 0]) as [number, number, number, number])); g.uniform2f(at.arc, s.ring?.[4] ?? 0, s.ring?.[5] ?? 0);
  g.drawArrays(g.TRIANGLES, 0, 3); x.drawImage(sheet!, 0, sheet!.height - h, w, h, 0, 0, w, h);
}
