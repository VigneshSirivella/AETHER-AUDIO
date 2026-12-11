/**
 * AETHER 3D Studio Engine — Zero-dependency WebGL PBR-inspired 3D product renderer.
 * Supports real-time articulated headphone kinematics (gimbal swivel, sequential
 * spring-eased exploded layers, spinning internal drivers, radiating acoustic wave
 * pulses), 4 distinct 3D headphone/accessory models, and a shared offscreen
 * renderer for live 3D product cards.
 */

(function (global) {
  'use strict';

  // --- Minimal 3D Math Utilities (Column-major 4x4 matrices) ---
  const Mat4 = {
    create() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    multiply(out, a, b) {
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
      const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
      const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
      const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

      for (let i = 0; i < 4; i++) {
        const b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
        out[i * 4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
        out[i * 4 + 1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
        out[i * 4 + 2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
        out[i * 4 + 3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
      }
      return out;
    },
    perspective(out, fovy, aspect, near, far) {
      const f = 1.0 / Math.tan(fovy / 2);
      out.fill(0);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (far + near) / (near - far);
      out[11] = -1;
      out[14] = (2 * far * near) / (near - far);
      return out;
    },
    lookAt(out, eye, target, up) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;

      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len; xy /= len; xz /= len;

      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;

      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      out[15] = 1;
      return out;
    },
    translate(out, a, x, y, z) {
      const m = Mat4.create();
      m[12] = x; m[13] = y; m[14] = z;
      return Mat4.multiply(out, a, m);
    },
    rotateX(out, a, rad) {
      const s = Math.sin(rad), c = Math.cos(rad);
      const m = Mat4.create();
      m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
      return Mat4.multiply(out, a, m);
    },
    rotateY(out, a, rad) {
      const s = Math.sin(rad), c = Math.cos(rad);
      const m = Mat4.create();
      m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
      return Mat4.multiply(out, a, m);
    },
    rotateZ(out, a, rad) {
      const s = Math.sin(rad), c = Math.cos(rad);
      const m = Mat4.create();
      m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
      return Mat4.multiply(out, a, m);
    },
    scale(out, a, x, y, z) {
      const m = Mat4.create();
      m[0] = x; m[5] = y; m[10] = z;
      return Mat4.multiply(out, a, m);
    }
  };

  function clamp01(v) {
    return Math.max(0, Math.min(1, v));
  }

  function easeOutBack(x) {
    const c1 = 1.4;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  // --- Procedural Geometry Generators ---
  function computeSmoothNormals(positions, indices) {
    const normals = new Float32Array(positions.length);
    for (let i = 0; i < indices.length; i += 3) {
      const ia = indices[i] * 3;
      const ib = indices[i + 1] * 3;
      const ic = indices[i + 2] * 3;

      const ax = positions[ia], ay = positions[ia + 1], az = positions[ia + 2];
      const bx = positions[ib], by = positions[ib + 1], bz = positions[ib + 2];
      const cx = positions[ic], cy = positions[ic + 1], cz = positions[ic + 2];

      const abx = bx - ax, aby = by - ay, abz = bz - az;
      const acx = cx - ax, acy = cy - ay, acz = cz - az;

      const nx = aby * acz - abz * acy;
      const ny = abz * acx - abx * acz;
      const nz = abx * acy - aby * acx;

      normals[ia] += nx; normals[ia + 1] += ny; normals[ia + 2] += nz;
      normals[ib] += nx; normals[ib + 1] += ny; normals[ib + 2] += nz;
      normals[ic] += nx; normals[ic + 1] += ny; normals[ic + 2] += nz;
    }
    for (let i = 0; i < normals.length; i += 3) {
      const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
      normals[i] /= len;
      normals[i + 1] /= len;
      normals[i + 2] /= len;
    }
    return normals;
  }

  function createLatheX(profile, segs, scaleY = 1, scaleZ = 1) {
    const pos = [];
    const idx = [];
    const ringCount = profile.length;

    for (let i = 0; i < ringCount; i++) {
      const [x, r] = profile[i];
      for (let j = 0; j <= segs; j++) {
        const theta = (j / segs) * Math.PI * 2;
        pos.push(x, Math.cos(theta) * r * scaleY, Math.sin(theta) * r * scaleZ);
      }
    }

    const stride = segs + 1;
    for (let i = 0; i < ringCount - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, b, d, b, c, d);
      }
    }

    const positions = new Float32Array(pos);
    const indices = new Uint16Array(idx);
    const normals = computeSmoothNormals(positions, indices);
    return { positions, normals, indices };
  }

  function createLatheY(profile, segs) {
    const pos = [];
    const idx = [];
    const ringCount = profile.length;

    for (let i = 0; i < ringCount; i++) {
      const [r, y] = profile[i];
      for (let j = 0; j <= segs; j++) {
        const theta = (j / segs) * Math.PI * 2;
        pos.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
      }
    }

    const stride = segs + 1;
    for (let i = 0; i < ringCount - 1; i++) {
      for (let j = 0; j < segs; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, b, d, b, c, d);
      }
    }

    const positions = new Float32Array(pos);
    const indices = new Uint16Array(idx);
    const normals = computeSmoothNormals(positions, indices);
    return { positions, normals, indices };
  }

  function createTorusX(majorR, minorR, segsU, segsV, scaleY = 1, scaleZ = 1, scaleX = 1) {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= segsU; i++) {
      const u = (i / segsU) * Math.PI * 2;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      for (let j = 0; j <= segsV; j++) {
        const v = (j / segsV) * Math.PI * 2;
        const cv = Math.cos(v);
        const sv = Math.sin(v);
        const r = majorR + minorR * cv;
        pos.push(minorR * sv * scaleX, r * cu * scaleY, r * su * scaleZ);
      }
    }
    const stride = segsV + 1;
    for (let i = 0; i < segsU; i++) {
      for (let j = 0; j < segsV; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, b, d, b, c, d);
      }
    }
    const positions = new Float32Array(pos);
    const indices = new Uint16Array(idx);
    const normals = computeSmoothNormals(positions, indices);
    return { positions, normals, indices };
  }

  function createSweptArch(curvePoints, radiusNormal, radiusZ, segsV, taperEnds = true) {
    const pos = [];
    const idx = [];
    const nPts = curvePoints.length;

    for (let i = 0; i < nPts; i++) {
      const p = curvePoints[i];
      const prev = curvePoints[Math.max(0, i - 1)];
      const next = curvePoints[Math.min(nPts - 1, i + 1)];
      let tx = next[0] - prev[0];
      let ty = next[1] - prev[1];
      const tLen = Math.hypot(tx, ty) || 1;
      tx /= tLen; ty /= tLen;
      const nx = -ty;
      const ny = tx;

      const t = i / (nPts - 1);
      const endScale = taperEnds ? (0.72 + 0.28 * Math.sin(t * Math.PI)) : 1.0;

      for (let j = 0; j <= segsV; j++) {
        const v = (j / segsV) * Math.PI * 2;
        const cv = Math.cos(v);
        const sv = Math.sin(v);
        const sqC = Math.sign(cv) * Math.pow(Math.abs(cv), 0.78);
        const sqS = Math.sign(sv) * Math.pow(Math.abs(sv), 0.78);

        const offN = sqC * radiusNormal * endScale;
        const offZ = sqS * radiusZ * (0.85 + 0.15 * endScale);

        pos.push(p[0] + nx * offN, p[1] + ny * offN, (p[2] || 0) + offZ);
      }
    }

    const stride = segsV + 1;
    for (let i = 0; i < nPts - 1; i++) {
      for (let j = 0; j < segsV; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, d, b, b, d, c);
      }
    }

    const positions = new Float32Array(pos);
    const indices = new Uint16Array(idx);
    const normals = computeSmoothNormals(positions, indices);
    return { positions, normals, indices };
  }

  function createSphere(radius, segsU = 18, segsV = 12) {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= segsV; i++) {
      const v = (i / segsV) * Math.PI;
      const sv = Math.sin(v);
      const cv = Math.cos(v);
      for (let j = 0; j <= segsU; j++) {
        const u = (j / segsU) * Math.PI * 2;
        pos.push(radius * sv * Math.cos(u), radius * cv, radius * sv * Math.sin(u));
      }
    }
    const stride = segsU + 1;
    for (let i = 0; i < segsV; i++) {
      for (let j = 0; j < segsU; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        idx.push(a, b, d, b, c, d);
      }
    }
    const positions = new Float32Array(pos);
    const indices = new Uint16Array(idx);
    const normals = computeSmoothNormals(positions, indices);
    return { positions, normals, indices };
  }

  function createBox(w, h, d) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const faces = [
      // +Z
      [[-hw, -hh, hd], [hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd], [0, 0, 1]],
      // -Z
      [[hw, -hh, -hd], [-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd], [0, 0, -1]],
      // +Y
      [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd], [0, 1, 0]],
      // -Y
      [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd], [0, -1, 0]],
      // +X
      [[hw, -hh, hd], [hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd], [1, 0, 0]],
      // -X
      [[-hw, -hh, -hd], [-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd], [-1, 0, 0]]
    ];
    const pos = [];
    const norm = [];
    const idx = [];
    faces.forEach((f, fi) => {
      const base = fi * 4;
      for (let k = 0; k < 4; k++) {
        pos.push(...f[k]);
        norm.push(...f[4]);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    return {
      positions: new Float32Array(pos),
      normals: new Float32Array(norm),
      indices: new Uint16Array(idx)
    };
  }

  // --- GLSL Studio PBR-Inspired Shaders ---
  const VERTEX_SHADER = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;

    uniform mat4 uModel;
    uniform mat4 uViewProj;

    varying vec3 vWorldPos;
    varying vec3 vNormal;

    void main() {
      vec4 worldPos = uModel * vec4(aPosition, 1.0);
      vWorldPos = worldPos.xyz;
      vNormal = normalize(mat3(uModel) * aNormal);
      gl_Position = uViewProj * worldPos;
    }
  `;

  const FRAGMENT_SHADER = `
    precision highp float;

    varying vec3 vWorldPos;
    varying vec3 vNormal;

    uniform vec3 uCameraPos;
    uniform vec3 uBaseColor;
    uniform float uMetalness;
    uniform float uRoughness;
    uniform vec3 uEmissiveColor;
    uniform float uEmissiveStrength;
    uniform vec3 uAccentLight;
    uniform float uAlpha;

    vec3 sampleStudioEnv(vec3 dir, float rough) {
      float y = dir.y;
      vec3 sky = mix(vec3(0.03, 0.04, 0.06), vec3(0.24, 0.27, 0.36), smoothstep(-0.2, 0.9, y));
      float overhead = smoothstep(0.62 - rough * 0.28, 0.96, dot(dir, normalize(vec3(0.15, 0.95, 0.25))));
      float sideWarm = smoothstep(0.70 - rough * 0.25, 0.98, dot(dir, normalize(vec3(0.85, 0.30, 0.45))));
      float sideCool = smoothstep(0.68 - rough * 0.25, 0.97, dot(dir, normalize(vec3(-0.85, 0.25, -0.35))));

      vec3 env = sky;
      env += vec3(1.12, 1.10, 1.06) * overhead * (1.2 - rough * 0.7);
      env += vec3(0.95, 0.88, 0.80) * sideWarm * 0.65;
      env += uAccentLight * sideCool * 0.95;
      return env;
    }

    vec3 calcLight(vec3 N, vec3 V, vec3 L, vec3 lightColor, float shininess, vec3 F0, vec3 albedo, float metal) {
      vec3 H = normalize(L + V);
      float NdotL = max(dot(N, L), 0.0);
      float NdotH = max(dot(N, H), 0.0);
      float specPow = pow(NdotH, shininess) * (shininess + 8.0) / 25.1327;
      vec3 spec = F0 * specPow;
      vec3 diff = albedo * (1.0 - metal) * 0.85;
      return (diff + spec) * lightColor * NdotL;
    }

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCameraPos - vWorldPos);
      float NdotV = max(dot(N, V), 0.001);

      vec3 F0 = mix(vec3(0.045), uBaseColor, uMetalness);
      vec3 F = F0 + (1.0 - F0) * pow(1.0 - NdotV, 4.2);

      float shininess = mix(220.0, 14.0, uRoughness * uRoughness);

      vec3 L1 = normalize(vec3(2.8, 3.6, 3.2));
      vec3 L2 = normalize(vec3(-3.4, 1.4, -2.4));
      vec3 L3 = normalize(vec3(0.0, -2.5, 2.2));

      vec3 direct = vec3(0.0);
      direct += calcLight(N, V, L1, vec3(1.48, 1.45, 1.40), shininess, F0, uBaseColor, uMetalness);
      direct += calcLight(N, V, L2, uAccentLight * 1.48, shininess * 0.7, F0, uBaseColor, uMetalness);
      direct += calcLight(N, V, L3, vec3(0.24, 0.28, 0.36), shininess * 0.4, F0, uBaseColor, uMetalness);

      vec3 R = reflect(-V, N);
      vec3 envSpec = sampleStudioEnv(R, uRoughness) * F * mix(0.65, 1.35, uMetalness);
      vec3 envDiff = sampleStudioEnv(N, 0.9) * uBaseColor * (1.0 - uMetalness) * 0.28;

      float rim = pow(1.0 - NdotV, 3.5);
      vec3 rimLight = uAccentLight * rim * 0.24;

      vec3 color = direct + envSpec + envDiff + rimLight + uEmissiveColor * uEmissiveStrength;

      color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14);
      color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));

      gl_FragColor = vec4(color, uAlpha);
    }
  `;

  // --- Colorways ---
  const FINISHES = {
    obsidian: {
      name: 'Obsidian Titanium',
      shell: [0.09, 0.10, 0.12],
      metal: [0.36, 0.39, 0.44],
      cushion: [0.05, 0.055, 0.065],
      emissive: [1.0, 0.56, 0.18],
      accentLight: [0.38, 0.58, 1.0],
      uiAccent: '#ff9642'
    },
    glacier: {
      name: 'Glacier Pearl',
      shell: [0.86, 0.88, 0.91],
      metal: [0.76, 0.79, 0.83],
      cushion: [0.70, 0.73, 0.77],
      emissive: [0.32, 0.78, 1.0],
      accentLight: [0.48, 0.82, 1.0],
      uiAccent: '#58c9ff'
    },
    champagne: {
      name: 'Champagne Bronze',
      shell: [0.68, 0.56, 0.44],
      metal: [0.80, 0.66, 0.50],
      cushion: [0.22, 0.17, 0.14],
      emissive: [1.0, 0.84, 0.56],
      accentLight: [1.0, 0.78, 0.48],
      uiAccent: '#eab676'
    },
    cobalt: {
      name: 'Cobalt Pulse',
      shell: [0.10, 0.18, 0.36],
      metal: [0.36, 0.50, 0.78],
      cushion: [0.07, 0.10, 0.18],
      emissive: [0.22, 0.94, 0.88],
      accentLight: [0.26, 0.88, 0.96],
      uiAccent: '#38efe0'
    }
  };

  // --- Shared WebGL Scene Core (reused by both Main Stage and Collection Card Renderer) ---
  class CoreGLRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this._initGL();
      if (this.gl) {
        this._buildAllMeshes();
      }
    }

    _initGL() {
      const gl = this.canvas.getContext('webgl', {
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance'
      }) || this.canvas.getContext('experimental-webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true });

      if (!gl) {
        this.gl = null;
        return;
      }
      this.gl = gl;

      const compile = (type, src) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          console.error('Shader error:', gl.getShaderInfoLog(shader));
          return null;
        }
        return shader;
      };

      const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        this.gl = null;
        return;
      }

      gl.useProgram(prog);
      this.program = prog;
      this.locs = {
        aPosition: gl.getAttribLocation(prog, 'aPosition'),
        aNormal: gl.getAttribLocation(prog, 'aNormal'),
        uModel: gl.getUniformLocation(prog, 'uModel'),
        uViewProj: gl.getUniformLocation(prog, 'uViewProj'),
        uCameraPos: gl.getUniformLocation(prog, 'uCameraPos'),
        uBaseColor: gl.getUniformLocation(prog, 'uBaseColor'),
        uMetalness: gl.getUniformLocation(prog, 'uMetalness'),
        uRoughness: gl.getUniformLocation(prog, 'uRoughness'),
        uEmissiveColor: gl.getUniformLocation(prog, 'uEmissiveColor'),
        uEmissiveStrength: gl.getUniformLocation(prog, 'uEmissiveStrength'),
        uAccentLight: gl.getUniformLocation(prog, 'uAccentLight'),
        uAlpha: gl.getUniformLocation(prog, 'uAlpha')
      };

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    }

    _uploadMesh(geom) {
      const gl = this.gl;
      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geom.positions, gl.STATIC_DRAW);

      const normBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, geom.normals, gl.STATIC_DRAW);

      const idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geom.indices, gl.STATIC_DRAW);

      return { posBuf, normBuf, idxBuf, count: geom.indices.length };
    }

    _buildAllMeshes() {
      // Headband arch
      const archCurve = [];
      for (let i = 0; i <= 44; i++) {
        const t = (i / 44) * 2 - 1;
        const angle = t * 1.16;
        const r = 1.12;
        archCurve.push([Math.sin(angle) * r, Math.cos(angle) * r - 0.04, 0]);
      }
      const headbandMesh = this._uploadMesh(createSweptArch(archCurve, 0.052, 0.145, 22, true));

      // Dual wire arch (for Reference R1 open-back headphones)
      const wireCurve1 = [];
      const wireCurve2 = [];
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * 2 - 1;
        const angle = t * 1.16;
        const r = 1.17;
        wireCurve1.push([Math.sin(angle) * r, Math.cos(angle) * r - 0.02, 0.075]);
        wireCurve2.push([Math.sin(angle) * r, Math.cos(angle) * r - 0.02, -0.075]);
      }
      const wireArch1 = this._uploadMesh(createSweptArch(wireCurve1, 0.018, 0.018, 12, false));
      const wireArch2 = this._uploadMesh(createSweptArch(wireCurve2, 0.018, 0.018, 12, false));

      // Suspended leather/fabric strap (for Reference R1)
      const strapCurve = [];
      for (let i = 0; i <= 28; i++) {
        const t = (i / 28) * 2 - 1;
        const angle = t * 0.92;
        const r = 1.03;
        strapCurve.push([Math.sin(angle) * r, Math.cos(angle) * r - 0.04, 0]);
      }
      const headPadMesh = this._uploadMesh(createSweptArch(strapCurve, 0.036, 0.125, 18, true));

      // Telescoping metal arms & curved yokes
      const armCurve = [
        [0.98, 0.44, 0.0],
        [1.04, 0.30, 0.0],
        [1.09, 0.14, 0.0],
        [1.12, -0.04, -0.06],
        [1.11, -0.22, -0.14],
        [1.07, -0.36, -0.12]
      ];
      const armMesh = this._uploadMesh(createSweptArch(armCurve, 0.026, 0.034, 14, false));

      const collarMesh = this._uploadMesh(createLatheX([
        [-0.03, 0.001], [-0.03, 0.048], [0.03, 0.048], [0.03, 0.001]
      ], 20, 1, 1));

      // Closed-back earcup shell
      const shellMesh = this._uploadMesh(createLatheX([
        [0.00, 0.50], [0.04, 0.525], [0.11, 0.51], [0.18, 0.44],
        [0.23, 0.31], [0.255, 0.14], [0.26, 0.001]
      ], 44, 1.15, 0.96));

      // Open-back stepped ring shell (Reference R1)
      const openShellMesh = this._uploadMesh(createLatheX([
        [0.00, 0.51], [0.04, 0.535], [0.12, 0.52], [0.16, 0.44],
        [0.16, 0.36], [0.06, 0.36], [0.06, 0.001]
      ], 44, 1.06, 1.06));

      // Monitor M2 round studio cup
      const monitorShellMesh = this._uploadMesh(createLatheX([
        [0.00, 0.44], [0.04, 0.47], [0.14, 0.45], [0.20, 0.32], [0.21, 0.001]
      ], 40, 1.0, 1.0));

      const trimMesh = this._uploadMesh(createTorusX(0.49, 0.022, 44, 14, 1.15, 0.96, 1.0));
      const roundTrimMesh = this._uploadMesh(createTorusX(0.45, 0.020, 40, 12, 1.0, 1.0, 1.0));
      const ledRingMesh = this._uploadMesh(createTorusX(0.36, 0.012, 44, 12, 1.15, 0.96, 1.0));
      const roundLedMesh = this._uploadMesh(createTorusX(0.34, 0.014, 40, 12, 1.0, 1.0, 1.0));

      // Internal 45mm Driver (with sculptural turbine cone ridges)
      const driverMesh = this._uploadMesh(createLatheX([
        [-0.04, 0.001], [-0.04, 0.14], [0.02, 0.14], [0.03, 0.28],
        [0.08, 0.34], [0.09, 0.39], [0.05, 0.42], [0.00, 0.42], [0.00, 0.001]
      ], 36, 1.0, 1.0));

      const coilMesh = this._uploadMesh(createLatheX([
        [-0.07, 0.001], [-0.07, 0.125], [0.01, 0.125], [0.01, 0.001]
      ], 28, 1, 1));

      const baffleMesh = this._uploadMesh(createLatheX([
        [-0.015, 0.001], [-0.015, 0.45], [0.015, 0.45], [0.015, 0.001]
      ], 40, 1.13, 0.94));

      const cushionMesh = this._uploadMesh(createTorusX(0.38, 0.125, 44, 22, 1.16, 0.96, 0.92));
      const roundCushionMesh = this._uploadMesh(createTorusX(0.36, 0.115, 40, 20, 1.0, 1.0, 0.9));

      const crownMesh = this._uploadMesh(createLatheX([
        [-0.03, 0.001], [-0.03, 0.055], [0.04, 0.055], [0.045, 0.042], [0.045, 0.001]
      ], 24, 1, 1));

      // CNC Dock Stand & Base (for Dock + Cushion Kit)
      const dockBaseMesh = this._uploadMesh(createLatheY([
        [0.001, -0.05], [0.78, -0.05], [0.80, -0.01], [0.72, 0.03], [0.22, 0.05], [0.001, 0.05]
      ], 44));
      const dockStemCurve = [
        [0, -0.95, 0],
        [0, -0.35, -0.08],
        [0, 0.35, -0.12],
        [0, 0.85, -0.04]
      ];
      const dockStemMesh = this._uploadMesh(createSweptArch(dockStemCurve, 0.055, 0.065, 16, false));
      const dockCradleCurve = [];
      for (let i = 0; i <= 20; i++) {
        const t = (i / 20) * 2 - 1;
        dockCradleCurve.push([t * 0.42, 0.86 - t * t * 0.12, 0]);
      }
      const dockCradleMesh = this._uploadMesh(createSweptArch(dockCradleCurve, 0.045, 0.16, 16, true));

      // Desktop DAC / Headphone Amp, Balanced Cable & Hard Travel Case
      const ampBodyMesh = this._uploadMesh(createBox(1.55, 0.36, 1.05));
      const ampKnobMesh = this._uploadMesh(createLatheY([
        [0.001, 0], [0.16, 0], [0.16, 0.14], [0.145, 0.16], [0.001, 0.16]
      ], 32));
      const cableCoilMesh = this._uploadMesh(createTorusX(0.68, 0.055, 48, 16, 1.0, 1.0, 1.0));
      const cablePlugMesh = this._uploadMesh(createLatheX([
        [-0.22, 0.001], [-0.22, 0.04], [-0.04, 0.04], [-0.04, 0.085], [0.22, 0.085], [0.25, 0.06], [0.25, 0.001]
      ], 24, 1, 1));
      const caseShellMesh = this._uploadMesh(createLatheX([
        [-0.30, 0.001], [-0.28, 0.42], [-0.18, 0.72], [0.0, 0.78], [0.18, 0.72], [0.28, 0.42], [0.30, 0.001]
      ], 40, 1.18, 0.96));

      // Ambient Studio & Acoustic Wave Rings
      const orbitRingMesh = this._uploadMesh(createTorusX(1.78, 0.007, 72, 8, 1.0, 1.0, 1.0));
      const orbitRing2Mesh = this._uploadMesh(createTorusX(2.12, 0.005, 72, 8, 1.0, 1.0, 1.0));
      const waveRingMesh = this._uploadMesh(createTorusX(0.46, 0.009, 44, 8, 1.12, 0.96, 1.0));
      const turntableMesh = this._uploadMesh(createLatheY([
        [0.001, -0.02], [1.45, -0.02], [1.48, 0.0], [1.38, 0.012], [0.001, 0.012]
      ], 56));
      const nodeSphereMesh = this._uploadMesh(createSphere(0.052, 18, 12));

      this.meshes = {
        headbandMesh, wireArch1, wireArch2, headPadMesh,
        armMesh, collarMesh, shellMesh, openShellMesh, monitorShellMesh,
        trimMesh, roundTrimMesh, ledRingMesh, roundLedMesh,
        driverMesh, coilMesh, baffleMesh, cushionMesh, roundCushionMesh, crownMesh,
        dockBaseMesh, dockStemMesh, dockCradleMesh,
        ampBodyMesh, ampKnobMesh, cableCoilMesh, cablePlugMesh, caseShellMesh,
        orbitRingMesh, orbitRing2Mesh, waveRingMesh, turntableMesh, nodeSphereMesh
      };
    }

    drawMesh(mesh, modelMat, mat) {
      const gl = this.gl;
      const l = this.locs;

      gl.uniformMatrix4fv(l.uModel, false, modelMat);
      gl.uniform3fv(l.uBaseColor, mat.color);
      gl.uniform1f(l.uMetalness, mat.metalness);
      gl.uniform1f(l.uRoughness, mat.roughness);
      gl.uniform3fv(l.uEmissiveColor, mat.emissiveColor || [0, 0, 0]);
      gl.uniform1f(l.uEmissiveStrength, mat.emissiveStrength || 0.0);
      gl.uniform1f(l.uAlpha, mat.alpha !== undefined ? mat.alpha : 1.0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.enableVertexAttribArray(l.aPosition);
      gl.vertexAttribPointer(l.aPosition, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
      gl.enableVertexAttribArray(l.aNormal);
      gl.vertexAttribPointer(l.aNormal, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
    }

    renderModel({ modelId = 'studio', finishKey = 'obsidian', t = 0, rotX = 0.14, rotY = -0.42, explode = 0, camDist = 4.65, offsetX = 0, offsetY = 0, showStageExtras = true }) {
      const gl = this.gl;
      if (!gl) return;

      const p = FINISHES[finishKey] || FINISHES.obsidian;
      const aspect = this.canvas.width / Math.max(1, this.canvas.height);
      const proj = Mat4.create();
      Mat4.perspective(proj, 0.62, aspect, 0.1, 40.0);

      const camPos = [0, 0.08, camDist];
      const view = Mat4.create();
      Mat4.lookAt(view, camPos, [0, 0, 0], [0, 1, 0]);
      const viewProj = Mat4.create();
      Mat4.multiply(viewProj, proj, view);

      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(this.locs.uViewProj, false, viewProj);
      gl.uniform3fv(this.locs.uCameraPos, camPos);
      gl.uniform3fv(this.locs.uAccentLight, p.accentLight);

      const floatY = Math.sin(t * 1.45) * 0.045;
      const root = Mat4.create();
      Mat4.translate(root, root, offsetX, offsetY + floatY, 0);
      Mat4.rotateX(root, root, rotX);
      Mat4.rotateY(root, root, rotY);

      const m = this.meshes;

      // Sequential spring-eased explosion phases
      const eBand = easeOutBack(clamp01(explode * 1.25));
      const eCush = easeOutBack(clamp01(explode * 1.35));
      const eDriv = easeOutBack(clamp01((explode - 0.10) * 1.35));
      const eShel = easeOutBack(clamp01((explode - 0.18) * 1.35));
      const eLed = easeOutBack(clamp01((explode - 0.28) * 1.45));

      const matShell = { color: p.shell, metalness: 0.45, roughness: 0.22 };
      const matMetal = { color: p.metal, metalness: 0.92, roughness: 0.17 };
      const matCushion = { color: p.cushion, metalness: 0.05, roughness: 0.70 };
      const matDriver = { color: [0.78, 0.81, 0.86], metalness: 0.96, roughness: 0.14 };
      const matCopper = { color: [0.85, 0.48, 0.26], metalness: 0.95, roughness: 0.18 };
      const matBaffle = { color: [0.12, 0.13, 0.16], metalness: 0.30, roughness: 0.52 };
      const matLed = {
        color: p.emissive,
        metalness: 0.1,
        roughness: 0.2,
        emissiveColor: p.emissive,
        emissiveStrength: 1.25 + Math.sin(t * 2.6) * 0.25
      };

      if (modelId === 'dock') {
        // --- CNC Headphone Dock + Floating Magnetic Ear Cushions ---
        const dockRoot = Mat4.create();
        Mat4.translate(dockRoot, root, 0, -0.08, 0);

        this.drawMesh(m.dockBaseMesh, Mat4.translate(Mat4.create(), dockRoot, 0, -0.96, 0), matMetal);
        this.drawMesh(m.dockStemMesh, dockRoot, matMetal);
        this.drawMesh(m.dockCradleMesh, dockRoot, matCushion);

        const baseLed = Mat4.create();
        Mat4.translate(baseLed, dockRoot, 0, -0.92, 0);
        Mat4.rotateZ(baseLed, baseLed, Math.PI / 2);
        Mat4.scale(baseLed, baseLed, 1.0, 1.85, 1.85);
        this.drawMesh(m.roundLedMesh, baseLed, matLed);

        // Two floating magnetic spare ear cushions orbiting beside the stand
        [-1, 1].forEach((side) => {
          const padMat = Mat4.create();
          Mat4.translate(padMat, dockRoot, side * 0.72, 0.1 + Math.sin(t * 1.8 + side) * 0.07, 0.22);
          Mat4.rotateY(padMat, padMat, side * 0.35 + t * 0.4);
          this.drawMesh(m.cushionMesh, padMat, matCushion);

          const magRing = Mat4.create();
          Mat4.translate(magRing, padMat, -side * 0.08, 0, 0);
          this.drawMesh(m.trimMesh, magRing, matMetal);
        });
      } else if (modelId === 'amp') {
        // --- Balanced Desktop Headphone DAC/Amp ---
        const ampRoot = Mat4.create();
        Mat4.translate(ampRoot, root, 0, -0.05, 0);
        this.drawMesh(m.ampBodyMesh, ampRoot, matShell);

        // Large machined volume wheel on front-right
        const knobMat = Mat4.create();
        Mat4.translate(knobMat, ampRoot, 0.44, 0.02, 0.52);
        Mat4.rotateX(knobMat, knobMat, Math.PI / 2);
        Mat4.rotateY(knobMat, knobMat, t * 0.7);
        this.drawMesh(m.ampKnobMesh, knobMat, matMetal);

        // Glowing volume halo
        const kLed = Mat4.create();
        Mat4.translate(kLed, ampRoot, 0.44, 0.02, 0.54);
        Mat4.rotateY(kLed, kLed, Math.PI / 2);
        Mat4.scale(kLed, kLed, 0.52, 0.52, 0.52);
        this.drawMesh(m.roundLedMesh, kLed, matLed);

        // Balanced 4.4mm + XLR headphone jacks on front-left
        [-0.45, -0.22].forEach((jx) => {
          const jMat = Mat4.create();
          Mat4.translate(jMat, ampRoot, jx, 0.0, 0.54);
          Mat4.rotateY(jMat, jMat, Math.PI / 2);
          this.drawMesh(m.collarMesh, jMat, matCopper);
        });
      } else if (modelId === 'cable') {
        // --- Coiled Braided Balanced Headphone Cable ---
        const cRoot = Mat4.create();
        Mat4.rotateX(cRoot, root, 0.65);
        for (let c = -1; c <= 1; c++) {
          const ringM = Mat4.create();
          Mat4.translate(ringM, cRoot, c * 0.08, 0, 0);
          Mat4.rotateY(ringM, ringM, Math.PI / 2);
          this.drawMesh(m.cableCoilMesh, ringM, c === 0 ? matCopper : matShell);
        }
        [-1, 1].forEach((side) => {
          const pMat = Mat4.create();
          Mat4.translate(pMat, cRoot, side * 0.45, -0.68, 0);
          Mat4.rotateZ(pMat, pMat, side * 0.25);
          this.drawMesh(m.cablePlugMesh, pMat, matMetal);
        });
      } else if (modelId === 'case') {
        // --- Molded Hard Travel Headphone Case ---
        const csMat = Mat4.create();
        Mat4.rotateY(csMat, root, Math.PI / 2);
        this.drawMesh(m.caseShellMesh, csMat, matShell);
        this.drawMesh(m.trimMesh, Mat4.translate(Mat4.create(), csMat, 0, 0, 0), matMetal);
        const zipLed = Mat4.create();
        Mat4.scale(zipLed, csMat, 1.0, 1.38, 1.38);
        this.drawMesh(m.ledRingMesh, zipLed, matLed);
      } else {
        // --- Over-Ear Headphone Architectures (studio / reference / monitor) ---
        const isRef = modelId === 'reference';
        const isMon = modelId === 'monitor';

        // Headband assembly
        const bandMat = Mat4.create();
        Mat4.translate(bandMat, root, 0, eBand * 0.32, 0);
        if (isRef) {
          this.drawMesh(m.wireArch1, bandMat, matCopper);
          this.drawMesh(m.wireArch2, bandMat, matCopper);
          this.drawMesh(m.headPadMesh, bandMat, matCushion);
        } else {
          this.drawMesh(m.headbandMesh, bandMat, isMon ? matBaffle : matShell);
          this.drawMesh(m.headPadMesh, bandMat, matCushion);
        }

        const cupScale = isMon ? 0.90 : 1.0;

        [-1, 1].forEach((side) => {
          // Telescoping arm + subtle articulation
          const armMat = Mat4.create();
          Mat4.translate(armMat, root, side * eBand * 0.16, eBand * 0.14, 0);
          if (side === -1) Mat4.scale(armMat, armMat, -1, 1, 1);
          this.drawMesh(m.armMesh, armMat, isRef ? matCopper : matMetal);

          const collarMat = Mat4.create();
          Mat4.translate(collarMat, armMat, 1.00, 0.42, 0);
          Mat4.rotateZ(collarMat, collarMat, 1.15);
          this.drawMesh(m.collarMesh, collarMat, matMetal);

          // Live gimbal swivel on earcups
          const gimbalY = Math.sin(t * 1.15 + side * 0.5) * 0.055 * (1 - explode * 0.6);
          const cupBase = Mat4.create();
          Mat4.translate(cupBase, root, side * 0.90, -0.36, 0);
          Mat4.rotateZ(cupBase, cupBase, side * -0.13);
          Mat4.rotateY(cupBase, cupBase, gimbalY);
          Mat4.scale(cupBase, cupBase, cupScale, cupScale, cupScale);
          if (side === -1) Mat4.scale(cupBase, cupBase, -1, 1, 1);

          // 1. Ear Cushion
          const cushMat = Mat4.create();
          Mat4.translate(cushMat, cupBase, -0.09 - eCush * 0.15, 0, 0);
          this.drawMesh(isMon ? m.roundCushionMesh : m.cushionMesh, cushMat, matCushion);

          // 2. Acoustic Baffle
          const bafMat = Mat4.create();
          Mat4.translate(bafMat, cupBase, 0.01 + eCush * 0.12, 0, 0);
          this.drawMesh(m.baffleMesh, bafMat, matBaffle);

          // 3. Spinning 45mm Driver & Copper Voice Coil
          const drvMat = Mat4.create();
          Mat4.translate(drvMat, cupBase, 0.05 + eDriv * 0.46, 0, 0);
          Mat4.rotateX(drvMat, drvMat, t * (0.4 + explode * 1.4));
          this.drawMesh(m.driverMesh, drvMat, isRef ? matCopper : matDriver);
          this.drawMesh(m.coilMesh, drvMat, matCopper);

          // 4. Outer Earcup Shell + Metallic Trim + Emissive LED Ring
          const shMat = Mat4.create();
          Mat4.translate(shMat, cupBase, 0.03 + eShel * 0.88, 0, 0);

          if (isRef) {
            this.drawMesh(m.openShellMesh, shMat, matShell);
            const openCore = Mat4.create();
            Mat4.translate(openCore, shMat, 0.07, 0, 0);
            this.drawMesh(m.driverMesh, openCore, matCopper);
            this.drawMesh(m.roundTrimMesh, Mat4.translate(Mat4.create(), shMat, 0.11, 0, 0), matCopper);
          } else if (isMon) {
            this.drawMesh(m.monitorShellMesh, shMat, matShell);
            this.drawMesh(m.roundTrimMesh, Mat4.translate(Mat4.create(), shMat, 0.06, 0, 0), matMetal);
            this.drawMesh(m.roundLedMesh, Mat4.translate(Mat4.create(), shMat, 0.18 + eLed * 0.12, 0, 0), matLed);
          } else {
            this.drawMesh(m.shellMesh, shMat, matShell);
            this.drawMesh(m.trimMesh, Mat4.translate(Mat4.create(), shMat, 0.06, 0, 0), matMetal);
            this.drawMesh(m.ledRingMesh, Mat4.translate(Mat4.create(), shMat, 0.215 + eLed * 0.16, 0, 0), matLed);
          }

          // Digital Crown rotating gently on right earcup
          if (side === 1 && !isMon) {
            const crMat = Mat4.create();
            Mat4.translate(crMat, shMat, 0.14, 0.44, -0.26);
            Mat4.rotateZ(crMat, crMat, -0.5);
            Mat4.rotateY(crMat, crMat, 0.35);
            Mat4.rotateX(crMat, crMat, t * 0.8);
            this.drawMesh(m.crownMesh, crMat, isRef ? matCopper : matMetal);
          }

          // Radiating 3D Acoustic Wave Pulses (visible in main studio stage)
          if (showStageExtras) {
            for (let w = 0; w < 2; w++) {
              const phase = (t * 0.42 + w * 0.5) % 1;
              const waveAlpha = (1 - phase) * (1 - phase) * 0.32;
              const waveDist = 0.28 + eShel * 0.88 + phase * 0.72;
              const waveScale = 0.92 + phase * 0.65;
              const wMat = Mat4.create();
              Mat4.translate(wMat, cupBase, waveDist, 0, 0);
              Mat4.scale(wMat, wMat, 1, waveScale, waveScale);
              this.drawMesh(m.waveRingMesh, wMat, {
                color: p.emissive,
                metalness: 0.2,
                roughness: 0.2,
                emissiveColor: p.emissive,
                emissiveStrength: 1.0,
                alpha: waveAlpha
              });
            }
          }
        });
      }

      if (showStageExtras) {
        // Rotating Turntable Pedestal Disc underneath
        const baseMat = Mat4.create();
        Mat4.translate(baseMat, root, 0, -1.26 - floatY * 0.7, 0);
        Mat4.rotateY(baseMat, baseMat, t * 0.18);
        this.drawMesh(m.turntableMesh, baseMat, {
          color: [0.06, 0.07, 0.10],
          metalness: 0.75,
          roughness: 0.35,
          alpha: 0.55
        });

        // Orbiting Acoustic Rings & Nodes
        const ring1 = Mat4.create();
        Mat4.translate(ring1, root, 0, -0.05, 0);
        Mat4.rotateX(ring1, ring1, 1.38 + Math.sin(t * 0.5) * 0.14);
        Mat4.rotateY(ring1, ring1, t * 0.28);
        this.drawMesh(m.orbitRingMesh, ring1, {
          color: p.metal,
          metalness: 0.9,
          roughness: 0.2,
          emissiveColor: p.emissive,
          emissiveStrength: 0.2,
          alpha: 0.65
        });

        const ring2 = Mat4.create();
        Mat4.translate(ring2, root, 0, 0.02, 0);
        Mat4.rotateX(ring2, ring2, 1.12);
        Mat4.rotateZ(ring2, ring2, 0.45 + Math.cos(t * 0.4) * 0.12);
        Mat4.rotateY(ring2, ring2, -t * 0.22);
        this.drawMesh(m.orbitRing2Mesh, ring2, {
          color: p.emissive,
          metalness: 0.5,
          roughness: 0.2,
          emissiveColor: p.emissive,
          emissiveStrength: 0.44,
          alpha: 0.42
        });

        for (let i = 0; i < 3; i++) {
          const ang = t * 0.55 + (i * Math.PI * 2) / 3;
          const orbR = 1.75 + i * 0.16;
          const nodeMat = Mat4.create();
          Mat4.translate(
            nodeMat,
            root,
            Math.cos(ang) * orbR,
            Math.sin(t * 0.9 + i * 2.1) * 0.48,
            Math.sin(ang) * orbR * 0.72
          );
          this.drawMesh(m.nodeSphereMesh, nodeMat, i === 0 ? matLed : matMetal);
        }
      }
    }
  }

  // --- Main Interactive Hero & Architecture 3D Engine ---
  class Aether3DEngine {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.finishKey = options.finish || 'obsidian';
      this.modelId = options.modelId || 'studio';

      this.rotY = -0.42;
      this.rotX = 0.14;
      this.targetRotY = -0.42;
      this.targetRotX = 0.14;
      this.autoSpin = true;
      this.explodeAmount = 0;
      this.targetExplode = 0;
      this.cameraDist = 4.65;
      this.targetCameraDist = 4.65;
      this.modelOffsetX = 1.05;
      this.targetOffsetX = 1.05;
      this.modelOffsetY = -0.08;
      this.targetOffsetY = -0.08;

      this.pointerX = 0;
      this.pointerY = 0;
      this.isDragging = false;
      this.lastDragX = 0;
      this.lastDragY = 0;
      this.startTime = performance.now();
      this.running = true;

      this.core = new CoreGLRenderer(canvas);
      if (this.core.gl) {
        this._bindEvents();
        this._resize();
        this._loop();
      }
    }

    _bindEvents() {
      const canvas = this.canvas;
      const onDown = (x, y) => {
        this.isDragging = true;
        this.lastDragX = x;
        this.lastDragY = y;
        this.autoSpin = false;
      };
      const onMove = (x, y) => {
        const rect = canvas.getBoundingClientRect();
        this.pointerX = ((x - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        this.pointerY = ((y - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        if (this.isDragging) {
          const dx = x - this.lastDragX;
          const dy = y - this.lastDragY;
          this.targetRotY += dx * 0.0085;
          this.targetRotX = Math.max(-0.85, Math.min(0.85, this.targetRotX + dy * 0.007));
          this.lastDragX = x;
          this.lastDragY = y;
        }
      };
      const onUp = () => { this.isDragging = false; };

      canvas.addEventListener('mousedown', (e) => onDown(e.clientX, e.clientY));
      window.addEventListener('mousemove', (e) => onMove(e.clientX, e.clientY));
      window.addEventListener('mouseup', onUp);

      canvas.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) onDown(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      window.addEventListener('touchmove', (e) => {
        if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY);
      }, { passive: true });
      window.addEventListener('touchend', onUp);

      this._onResize = () => this._resize();
      window.addEventListener('resize', this._onResize);
    }

    _resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = this.canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
    }

    setFinish(finishKey) {
      if (FINISHES[finishKey]) this.finishKey = finishKey;
    }

    setProductModel(modelId) {
      this.modelId = modelId;
    }

    setExploded(exploded) {
      this.targetExplode = exploded ? 1 : 0;
    }

    setChoreography({ rotY, rotX, explode, dist, offsetX, offsetY, autoSpin }) {
      if (!this.isDragging) {
        if (typeof rotY === 'number') this.targetRotY = rotY;
        if (typeof rotX === 'number') this.targetRotX = rotX;
      }
      if (typeof explode === 'number') this.targetExplode = explode;
      if (typeof dist === 'number') this.targetCameraDist = dist;
      if (typeof offsetX === 'number') this.targetOffsetX = offsetX;
      if (typeof offsetY === 'number') this.targetOffsetY = offsetY;
      if (typeof autoSpin === 'boolean' && !this.isDragging) this.autoSpin = autoSpin;
    }

    resetView() {
      this.targetRotY = -0.42;
      this.targetRotX = 0.14;
      this.autoSpin = true;
    }

    _loop() {
      if (!this.running) return;
      this._resize();
      const t = (performance.now() - this.startTime) * 0.001;

      if (this.autoSpin && !this.isDragging) {
        this.targetRotY += 0.0042;
      }
      this.rotY += (this.targetRotY - this.rotY) * 0.08;
      this.rotX += (this.targetRotX - this.rotX) * 0.08;
      this.explodeAmount += (this.targetExplode - this.explodeAmount) * 0.08;
      this.cameraDist += (this.targetCameraDist - this.cameraDist) * 0.08;
      this.modelOffsetX += (this.targetOffsetX - this.modelOffsetX) * 0.08;
      this.modelOffsetY += (this.targetOffsetY - this.modelOffsetY) * 0.08;

      this.core.renderModel({
        modelId: this.modelId,
        finishKey: this.finishKey,
        t,
        rotX: this.rotX + this.pointerY * 0.055,
        rotY: this.rotY + this.pointerX * 0.085,
        explode: this.explodeAmount,
        camDist: this.cameraDist,
        offsetX: this.modelOffsetX,
        offsetY: this.modelOffsetY,
        showStageExtras: true
      });

      this._rafId = requestAnimationFrame(() => this._loop());
    }

    destroy() {
      this.running = false;
      if (this._rafId) cancelAnimationFrame(this._rafId);
      if (this._onResize) window.removeEventListener('resize', this._onResize);
    }
  }

  // --- Shared Offscreen 3D Renderer for Collection Cards ---
  class AetherCard3DRenderer {
    constructor(cardItems) {
      this.items = cardItems;
      this.offscreen = document.createElement('canvas');
      this.offscreen.width = 320;
      this.offscreen.height = 240;
      this.core = new CoreGLRenderer(this.offscreen);
      this.finishKey = 'obsidian';
      this.startTime = performance.now();
      this.running = Boolean(this.core.gl);
      if (this.running) {
        this._loop();
      }
    }

    setFinish(finishKey) {
      if (FINISHES[finishKey]) this.finishKey = finishKey;
    }

    _loop() {
      if (!this.running) return;
      const t = (performance.now() - this.startTime) * 0.001;

      this.items.forEach((entry, idx) => {
        const { canvas, modelId, finishOverride } = entry;
        const rect = canvas.getBoundingClientRect();
        // Skip hidden/filtered-out or offscreen cards
        if (rect.width === 0 || rect.bottom < -120 || rect.top > window.innerHeight + 120) return;

        const w = 320;
        const h = 240;
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }

        const speed = entry.hovered ? 1.5 : 0.55;
        entry.angle = (entry.angle || idx * 0.8) + 0.014 * speed;
        const targetTilt = entry.hovered ? (entry.pointerY || 0) * 0.25 : 0.16;
        entry.tiltX = (entry.tiltX || 0.16) + (targetTilt - (entry.tiltX || 0.16)) * 0.12;

        this.core.renderModel({
          modelId,
          finishKey: finishOverride || this.finishKey,
          t: t + idx * 0.9,
          rotX: entry.tiltX,
          rotY: entry.angle + (entry.hovered ? (entry.pointerX || 0) * 0.45 : 0),
          explode: entry.hovered && (modelId === 'studio' || modelId === 'reference' || modelId === 'monitor') ? 0.25 : 0,
          camDist: modelId === 'amp' || modelId === 'cable' || modelId === 'case' ? 3.55 : 4.25,
          offsetX: 0,
          offsetY: modelId === 'dock' ? 0.08 : -0.10,
          showStageExtras: false
        });

        const ctx2d = canvas.getContext('2d');
        if (ctx2d) {
          ctx2d.clearRect(0, 0, w, h);
          ctx2d.drawImage(this.offscreen, 0, 0, w, h);
        }
      });

      this._rafId = requestAnimationFrame(() => this._loop());
    }
  }

  global.Aether3DEngine = Aether3DEngine;
  global.AetherCard3DRenderer = AetherCard3DRenderer;
  global.AETHER_FINISHES = FINISHES;
})(window);
