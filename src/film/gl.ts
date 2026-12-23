import type { Rect } from "./layout.ts";

/** Tekstur beserta rasio, titik fokus, dan kotak pintunya (koordinat 0..1 pada foto). */
export type Img = { tex: WebGLTexture; a: number; fx: number; fy: number; d?: [number, number, number, number]; big: boolean };

export type Frame = {
  mode: number;
  t: number;
  bg: [number, number, number];
  pan: [number, number];
  rect: Rect;
  cols: number;
  rows: number;
  gap: [number, number];
  radius: number;
  active: number;
  dim: number;
  over: number;
  tiles: (Img | null)[];
  A: Img | null;
  B: Img | null;
  az: number;
  bz: number;
  kind: number;
  hinge: number;
  anchor: [number, number];
};

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform int uMode;
uniform float uT;
uniform vec3 uBg;
uniform vec2 uPan;
uniform vec4 uRect;
uniform vec2 uGrid;
uniform vec2 uGap;
uniform float uRadius;
uniform float uActive;
uniform float uDim;
uniform float uOver;
uniform sampler2D uT0;
uniform sampler2D uT1;
uniform sampler2D uT2;
uniform sampler2D uT3;
uniform sampler2D uT4;
uniform sampler2D uT5;
uniform vec3 uI0;
uniform vec3 uI1;
uniform vec3 uI2;
uniform vec3 uI3;
uniform vec3 uI4;
uniform vec3 uI5;
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec3 uAi;
uniform vec3 uBi;
uniform float uAz;
uniform float uBz;
uniform vec4 uDoor;
uniform float uKind;
uniform float uHinge;
uniform vec2 uAnchor;

const float PI = 3.14159265;

float ease(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }

// Bagian foto yang terlihat saat foto menutup penuh sebuah bidang.
vec2 vis(float ai, float av) { return av > ai ? vec2(1.0, ai / av) : vec2(av / ai, 1.0); }

vec2 cover(vec2 uv, float ai, float av, vec2 f, float z, vec2 pan) {
  vec2 s = vis(ai, av) / z;
  vec2 c = clamp(f + pan * s, s * 0.5, 1.0 - s * 0.5);
  return c + (uv - 0.5) * s;
}

vec3 tileInfo(float id) {
  if (id < 0.5) return uI0;
  if (id < 1.5) return uI1;
  if (id < 2.5) return uI2;
  if (id < 3.5) return uI3;
  if (id < 4.5) return uI4;
  return uI5;
}

vec3 tileTex(float id, vec2 uv) {
  if (id < 0.5) return texture2D(uT0, uv).rgb;
  if (id < 1.5) return texture2D(uT1, uv).rgb;
  if (id < 2.5) return texture2D(uT2, uv).rgb;
  if (id < 3.5) return texture2D(uT3, uv).rgb;
  if (id < 4.5) return texture2D(uT4, uv).rgb;
  return texture2D(uT5, uv).rgb;
}

vec3 grid(vec2 px) {
  vec2 g = (px - uRect.xy) / uRect.zw;
  if (g.x < 0.0 || g.y < 0.0 || g.x > 1.0 || g.y > 1.0) return uBg;
  vec2 cell = (1.0 - uGap * (uGrid - 1.0)) / uGrid;
  vec2 pitch = cell + uGap;
  vec2 idx = min(floor(g / pitch), uGrid - 1.0);
  vec2 local = (g - idx * pitch) / cell;
  if (local.x > 1.0 || local.y > 1.0) return uBg;
  vec2 size = cell * uRect.zw;
  vec2 q = abs(local - 0.5) * size - (size * 0.5 - uRadius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float alpha = 1.0 - smoothstep(-0.8, 0.8, d);
  float id = idx.y * uGrid.x + idx.x;
  float av = size.x / size.y;
  vec3 info = tileInfo(id);
  bool isActive = abs(id - uActive) < 0.5;
  vec3 c = tileTex(id, cover(local, info.x, av, info.yz, isActive ? uAz : 1.05, uPan));
  if (isActive) {
    if (uOver > 0.001) c = mix(c, texture2D(uB, cover(local, uBi.x, av, uBi.yz, uBz, uPan)).rgb, uOver);
  } else {
    c = mix(c, uBg, uDim);
  }
  return mix(uBg, c, alpha);
}

vec3 door(vec2 uv, float av) {
  float e = ease(uT);
  vec2 s0 = vis(uAi.x, av);
  vec2 dc = (uDoor.xy + uDoor.zw) * 0.5;
  vec2 ds = uDoor.zw - uDoor.xy;
  float zEnd = max(s0.x / ds.x, s0.y / ds.y) * 1.05;
  float z = uAz * pow(zEnd / uAz, e);
  vec2 s = s0 / z;
  vec2 rest = uAi.yz + uPan * s * (1.0 - e);
  vec2 c = clamp(mix(rest, dc, ease(uT / 0.72)), s * 0.5, 1.0 - s * 0.5);
  vec2 ua = c + (uv - 0.5) * s;
  vec3 colA = texture2D(uA, ua).rgb;
  vec2 dl = (ua - uDoor.xy) / ds;

  // Ruang dalam, dilihat lewat bukaan pintu. Di akhir gerak, ue sama dengan uv.
  vec2 sEnd = s0 / zEnd;
  vec2 ue = 0.5 + (ua - dc) / sEnd;
  float m = mix(1.55, 1.0, e);
  vec3 inner = texture2D(uB, cover(0.5 + (ue - 0.5) / m, uBi.x, av, uBi.yz, uBz, uPan * e)).rgb;
  float edge = min(min(dl.x, 1.0 - dl.x), min(dl.y, 1.0 - dl.y));

  if (dl.x < 0.0 || dl.x > 1.0 || dl.y < 0.0 || dl.y > 1.0) {
    vec3 outside = colA * mix(1.0, 0.8, e);
    if (uKind > 1.5) {
      // Cahaya dari dalam tumpah ke sekitar kusen.
      float spill = exp(-max(-edge, 0.0) * 5.0) * sin(PI * ease((uT - 0.05) / 0.85)) * 0.4;
      outside += vec3(1.0, 0.86, 0.66) * spill;
    }
    return outside;
  }

  if (uKind < 0.5) {
    // Daun pintu berayun ke dalam pada engselnya.
    float th = ease((uT - 0.05) / 0.55) * 1.46;
    float wl = cos(th);
    float q = uHinge > 0.5 ? 1.0 - dl.x : dl.x;
    float light = mix(0.3, 1.0, ease((uT - 0.08) / 0.62));
    vec3 room = inner * light * mix(0.55 + 0.45 * smoothstep(0.0, 0.16, edge), 1.0, e);
    if (q < wl) {
      float lu = q / wl;
      float sc = 1.0 + lu * sin(th) * 0.6;
      float lv = 0.44 + (dl.y - 0.44) * sc;
      if (lv >= 0.0 && lv <= 1.0) {
        float lx = uHinge > 0.5 ? 1.0 - lu : lu;
        vec3 leaf = texture2D(uA, uDoor.xy + vec2(lx, lv) * ds).rgb;
        return leaf * (1.0 - 0.55 * sin(th)) * mix(1.0, 0.8, e);
      }
    }
    // Bayangan daun pintu di lantai dan dinding dalam.
    float shade = smoothstep(wl + 0.22, wl, q) * 0.35 * sin(th);
    return room * (1.0 - shade);
  }

  if (uKind < 1.5) {
    // Panel kaca bergeser ke samping.
    float o = ease((uT - 0.04) / 0.5);
    float light = mix(0.45, 1.0, ease((uT - 0.05) / 0.55));
    vec3 room = inner * light * mix(0.6 + 0.4 * smoothstep(0.0, 0.14, edge), 1.0, e);
    if (dl.x < 1.0 - o) {
      vec3 panel = texture2D(uA, uDoor.xy + vec2(dl.x + o, dl.y) * ds).rgb * mix(1.0, 0.8, e);
      float frame = smoothstep(0.03, 0.0, abs(dl.x - (1.0 - o))) * step(0.002, o);
      vec3 glass = mix(room * 0.85, panel, mix(1.0, 0.42, ease(o / 0.35)));
      return mix(glass, vec3(0.06, 0.06, 0.07), frame * 0.85);
    }
    return room;
  }

  // Pintu yang sudah terbuka: berjalan masuk ke arah cahaya.
  float g = ease((uT - 0.1) / 0.5);
  float bloom = sin(PI * ease((uT - 0.05) / 0.85));
  vec3 col = mix(colA * mix(1.0, 0.8, e), inner, g);
  return col + vec3(1.0, 0.86, 0.66) * bloom * 0.42;
}

vec3 slide(vec2 uv, float av, bool vertical) {
  float e = ease(uT);
  float K = 0.7;
  float arc = sin(PI * e);
  float wall = 0.03 * arc;
  float pos = vertical ? uv.y : uv.x;
  float b = vertical ? e : 1.0 - e;
  bool first = vertical ? pos > b : pos < b;
  vec3 col;
  if (first) {
    vec2 u = vertical ? vec2(uv.x, uv.y - e * K) : vec2(uv.x + e * K, uv.y);
    col = texture2D(uA, cover(u, uAi.x, av, uAi.yz, uAz, uPan)).rgb;
  } else {
    vec2 u = vertical ? vec2(uv.x, uv.y + (1.0 - e) * K) : vec2(uv.x - (1.0 - e) * K, uv.y);
    col = texture2D(uB, cover(u, uBi.x, av, uBi.yz, uBz, uPan)).rgb;
  }
  float dist = abs(pos - b);
  col *= 1.0 - 0.5 * arc * smoothstep(0.16, 0.0, dist);
  float band = 1.0 - smoothstep(wall * 0.5, wall * 0.5 + 0.0015, dist);
  vec3 wallCol = vec3(0.09, 0.085, 0.08) * (1.0 + 0.5 * (1.0 - dist / max(wall * 0.5, 0.0001)));
  return mix(col, wallCol, band * step(0.001, wall));
}

vec3 dolly(vec2 uv, float av) {
  float e = ease(uT);
  vec2 s = vis(uAi.x, av) / (uAz * pow(2.5, e));
  vec2 c = clamp(mix(uAi.yz + uPan * s, uAnchor, ease(uT / 0.8)), s * 0.5, 1.0 - s * 0.5);
  vec3 colA = texture2D(uA, c + (uv - 0.5) * s).rgb;
  vec3 colB = texture2D(uB, cover(uv, uBi.x, av, uBi.yz, uBz * mix(1.32, 1.0, e), uPan)).rgb;
  return mix(colA, colB, ease((uT - 0.3) / 0.45));
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = px / uRes;
  float av = uRes.x / uRes.y;
  vec3 col;
  if (uMode == 0) col = grid(px);
  else if (uMode == 1) col = texture2D(uA, cover(uv, uAi.x, av, uAi.yz, uAz, uPan)).rgb;
  else if (uMode == 2) col = door(uv, av);
  else if (uMode == 3) col = slide(uv, av, false);
  else if (uMode == 4) col = slide(uv, av, true);
  else col = dolly(uv, av);
  gl_FragColor = vec4(col, 1.0);
}
`;

const UNIFORMS = [
  "uRes", "uMode", "uT", "uBg", "uPan", "uRect", "uGrid", "uGap", "uRadius", "uActive", "uDim", "uOver",
  "uT0", "uT1", "uT2", "uT3", "uT4", "uT5", "uI0", "uI1", "uI2", "uI3", "uI4", "uI5",
  "uA", "uB", "uAi", "uBi", "uAz", "uBz", "uDoor", "uKind", "uHinge", "uAnchor",
] as const;

type Loc = Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

export class Stage {
  private gl: WebGLRenderingContext;
  private loc: Loc;
  private blank: WebGLTexture;
  private mipmaps: boolean;
  width = 1;
  height = 1;
  dpr = 1;
  lost = false;

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const options: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: false };
    const gl2 = canvas.getContext("webgl2", options) as WebGL2RenderingContext | null;
    const gl = (gl2 ?? canvas.getContext("webgl", options)) as WebGLRenderingContext | null;
    if (!gl) throw new Error("WebGL tidak tersedia");
    this.gl = gl;
    this.mipmaps = Boolean(gl2);

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "shader");
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "program");
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    this.loc = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Loc;
    ["uT0", "uT1", "uT2", "uT3", "uT4", "uT5", "uA", "uB"].forEach((name, unit) => gl.uniform1i(this.loc[name as keyof Loc], unit));

    this.blank = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([232, 226, 214, 255]));

    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.lost = true;
    });
  }

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    const w = Math.max(1, Math.round(width * dpr));
    const h = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
  }

  texture(image: TexImageSource): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (this.mipmaps) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    return tex;
  }

  release(tex: WebGLTexture) {
    this.gl.deleteTexture(tex);
  }

  draw(frame: Frame) {
    const gl = this.gl;
    const u = this.loc;
    const k = this.dpr;
    gl.uniform2f(u.uRes, this.width * k, this.height * k);
    gl.uniform1i(u.uMode, frame.mode);
    gl.uniform1f(u.uT, frame.t);
    gl.uniform3f(u.uBg, frame.bg[0], frame.bg[1], frame.bg[2]);
    gl.uniform2f(u.uPan, frame.pan[0], frame.pan[1]);
    gl.uniform4f(u.uRect, frame.rect.x * k, frame.rect.y * k, Math.max(1, frame.rect.w * k), Math.max(1, frame.rect.h * k));
    gl.uniform2f(u.uGrid, frame.cols, frame.rows);
    gl.uniform2f(u.uGap, frame.gap[0], frame.gap[1]);
    gl.uniform1f(u.uRadius, frame.radius * k);
    gl.uniform1f(u.uActive, frame.active);
    gl.uniform1f(u.uDim, frame.dim);
    gl.uniform1f(u.uOver, frame.over);
    const infos = [u.uI0, u.uI1, u.uI2, u.uI3, u.uI4, u.uI5];
    for (let i = 0; i < 6; i++) {
      const tile = frame.tiles[i] ?? null;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tile ? tile.tex : this.blank);
      gl.uniform3f(infos[i], tile ? tile.a : 1, tile ? tile.fx : 0.5, tile ? tile.fy : 0.5);
    }
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D, frame.A ? frame.A.tex : this.blank);
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, frame.B ? frame.B.tex : this.blank);
    gl.uniform3f(u.uAi, frame.A ? frame.A.a : 1, frame.A ? frame.A.fx : 0.5, frame.A ? frame.A.fy : 0.5);
    gl.uniform3f(u.uBi, frame.B ? frame.B.a : 1, frame.B ? frame.B.fx : 0.5, frame.B ? frame.B.fy : 0.5);
    gl.uniform1f(u.uAz, frame.az);
    gl.uniform1f(u.uBz, frame.bz);
    const d = frame.A?.d ?? [0.4, 0.3, 0.6, 0.7];
    gl.uniform4f(u.uDoor, d[0], d[1], d[2], d[3]);
    gl.uniform1f(u.uKind, frame.kind);
    gl.uniform1f(u.uHinge, frame.hinge);
    gl.uniform2f(u.uAnchor, frame.anchor[0], frame.anchor[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
