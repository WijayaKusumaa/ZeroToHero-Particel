/**
 * Zero to Hero From Je
 * Karya: Wijaya Kusuma
 *
 * Engine simulasi partikel WebGL2 (Transform Feedback) untuk merender potret tokoh
 * dan mengubahnya secara dinamis menjadi teks kisah perjuangan mereka.
 */
(() => {
  'use strict';

  const AUTHOR_SIGNATURE = Object.freeze({
    project: 'Zero to Hero From Je',
    author: 'Wijaya Kusuma',
    year: 2026,
    fingerprint: '5a65726f2d746f2d4865726f2d46726f6d2d4a653a3a57696a6179612d4b7573756d61',
  });

  function verifyAuthorIntegrity() {
    const meta = document.querySelector('meta[name="author"]');
    if (!meta || meta.content !== AUTHOR_SIGNATURE.author) {
      throw new Error(`[${AUTHOR_SIGNATURE.project}] Integritas identitas pembuat tidak valid.`);
    }
    if (!document.title.includes(AUTHOR_SIGNATURE.project)) {
      throw new Error(`[${AUTHOR_SIGNATURE.project}] Identitas proyek tidak valid.`);
    }
  }

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = (v, n) => ((v % n) + n) % n;

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`[ZeroToHero] Gagal memuat gambar: ${src}`));
      img.src = src;
    });
  }

  function sampleCanvas(canvas, count, size, order, threshold = 0.05, gamma = 0.7) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const { data } = ctx.getImageData(0, 0, size, size);

    const lum = new Float32Array(size * size);
    const sum = new Float64Array(size * size);
    let total = 0;

    for (let i = 0; i < lum.length; i++) {
      lum[i] = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255;
      total += Math.max(0, lum[i] - threshold) ** gamma;
      sum[i] = total;
    }

    const picked = [];
    for (let n = 0; n < count; n++) {
      const pick = Math.random() * total;
      let lo = 0;
      let hi = sum.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sum[mid] < pick) lo = mid + 1;
        else hi = mid;
      }
      picked.push([
        ((lo % size) + Math.random()) / size * 2 - 1,
        1 - (Math.floor(lo / size) + Math.random()) / size * 2,
        lum[lo],
      ]);
    }

    const row = Math.ceil(Math.sqrt(count));
    picked.sort((a, b) => b[1] - a[1]);
    const points = new Float32Array(count * 3);
    for (let start = 0; start < count; start += row) {
      picked
        .slice(start, start + row)
        .sort((a, b) => a[0] - b[0])
        .forEach((pt, i) => points.set(pt, order[start + i] * 3));
    }
    return points;
  }

  function sampleImage(img, count, size, order) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    return sampleCanvas(canvas, count, size, order, 0.05, 0.7);
  }

  function sampleText(text, count, size, order) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);

    const maxWidth = size * 0.58;
    const maxHeight = size * 0.58;
    const words = text.trim().split(/\s+/);

    let fontSize = Math.round(size * 0.085);
    let lines = [];
    let lineHeight = 0;

    while (fontSize >= Math.round(size * 0.032)) {
      ctx.font = `600 ${fontSize}px "Inter", system-ui, sans-serif`;
      lineHeight = fontSize * 1.38;
      lines = [];
      let current = '';

      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          if (current) lines.push(current);
          current = word;
        }
      }
      if (current) lines.push(current);

      if (lines.length * lineHeight <= maxHeight) break;
      fontSize -= 2;
    }

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const totalHeight = lines.length * lineHeight;
    const startY = (size - totalHeight) / 2 + lineHeight / 2;

    lines.forEach((line, i) => {
      ctx.fillText(line, size / 2, startY + i * lineHeight);
    });

    return sampleCanvas(canvas, count, size, order, 0.1, 1.0);
  }

  function splitChars(line) {
    const text = line.textContent.trim();
    const sr = document.createElement('span');
    sr.className = 'zth-sr-label';
    sr.textContent = text;
    line.replaceChildren(sr);

    const chars = [];
    text.split(' ').forEach(word => {
      const mask = document.createElement('span');
      mask.className = 'zth-word';
      mask.setAttribute('aria-hidden', 'true');
      [...word].forEach(letter => {
        const ch = document.createElement('span');
        ch.className = 'zth-char';
        ch.textContent = letter;
        mask.append(ch);
        chars.push(ch);
      });
      line.append(mask, ' ');
    });
    return chars;
  }

  function createTextReveal(item) {
    const lines = [];
    item.querySelectorAll('.zth-name, .zth-role').forEach(line => lines.push(splitChars(line)));
    const chars = lines.flat();
    gsap.set(chars, { yPercent: 110 });

    return {
      show(instant) {
        gsap.killTweensOf(chars);
        gsap.set(item, { autoAlpha: 1 });
        if (instant) return gsap.set(chars, { yPercent: 0 });
        lines.forEach((line, i) => gsap.fromTo(line, { yPercent: 110 }, {
          yPercent: 0,
          duration: 0.9,
          ease: 'power4.out',
          stagger: { amount: 0.45 },
          delay: i * 0.18,
        }));
      },
      hide(instant) {
        gsap.killTweensOf(chars);
        if (instant) return gsap.set(item, { autoAlpha: 0 });
        gsap.to(chars, {
          yPercent: -110,
          duration: 0.35,
          ease: 'power2.in',
          stagger: { amount: 0.12 },
          onComplete: () => gsap.set(item, { autoAlpha: 0 }),
        });
      },
    };
  }

  const POS = 0, VEL = 1, FROM = 2, TO = 3, SEED = 4, STORY = 5;
  const STRIDE = 7 * 4;

  const VERT_UPDATE = `#version 300 es
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec3 aVel;
layout(location = 2) in vec3 aFrom;
layout(location = 3) in vec3 aTo;
layout(location = 4) in vec4 aSeed;
layout(location = 5) in vec3 aStory;
uniform float uT;
uniform float uStory;
uniform float uTime;
uniform float uStep;
uniform float uSnap;
uniform vec3 uPointer;
uniform vec2 uPointerVel;
uniform vec3 uBurst;
uniform float uDrift;
out vec4 vPos;
out vec3 vVel;

vec3 flow(vec3 p) {
  return vec3(sin(p.z) + cos(p.y), sin(p.x) + cos(p.z), sin(p.y) + cos(p.x)) * .5;
}

void main() {
  float delay = (.5 - aFrom.y * .5) * .55 + aSeed.x * .25;
  vec3 face = uT > delay ? aTo : aFrom;
  float storyDelay = (.5 - aFrom.y * .5) * .35 + aSeed.x * .15;
  if (uStory > .001) {
    face = uStory > storyDelay ? aStory : face;
  }

  vec3 target = vec3(face.xy, 0.);
  float beat = uTime * (.5 + aSeed.x * .7) + aSeed.w * 6.2832;
  target.xy += vec2(sin(beat), cos(beat * .83 + aSeed.y * 6.2832)) * uDrift * (.4 + aSeed.z * .6);

  vec3 pos = aPos.xyz;
  vec3 toTarget = target - pos;
  float dist = length(toTarget);

  vec3 speed = toTarget / max(dist, 1e-5) * min(dist, 1.) * .038 * (.6 + aSeed.y * .35);
  vec3 carry = aVel * (.6 + aSeed.z * .05) * flow(pos * 1.7) * 1.2;
  vec3 push = carry + speed;

  vec3 wiggle = flow(pos * 2.3 + uTime * .9 + aSeed.w * 6.) * .55 * smoothstep(0., .06, dist);
  vec3 vel = normalize(normalize(push + 1e-6) + wiggle) * length(push);

  vec2 away = pos.xy - uPointer.xy;
  float near = smoothstep(.16, 0., length(away)) * uPointer.z;
  vel.xy += (normalize(away + 1e-5) * .0009 + uPointerVel * .06) * near;

  vec2 out2 = pos.xy - uBurst.xy;
  float blast = uBurst.z * exp(-dot(out2, out2) * 2.5) * (.3 + aSeed.y * 1.2);
  vel += vec3(normalize(out2 + 1e-5), aSeed.z - .5) * blast;

  vPos = vec4(pos + vel * uStep, mix(aPos.w, face.z, min(1., .08 * uStep)));
  vVel = vel;

  if (uSnap > .5) {
    vPos = vec4(target, face.z);
    vVel = vec3(0.);
  }
}`;

  const FRAG_NONE = `#version 300 es
precision mediump float;
void main() {}`;

  const VERT_PARTICLES = `#version 300 es
layout(location = 0) in vec4 aPos;
layout(location = 1) in vec3 aVel;
layout(location = 4) in vec4 aSeed;
uniform float uSize;
uniform float uAlpha;
uniform vec2 uScale;
out vec3 vColor;

const vec3 REST = vec3(1., .96, .92);
const vec3 RGB[3] = vec3[3](vec3(1., .12, .18), vec3(0.0, 0.66, 1.0), vec3(1.0, 0.98, 0.0));

void main() {
  float persp = 1. / (1. - aPos.z * .4);
  gl_Position = vec4(aPos.xy * persp * uScale + vec2(0., .1), 0., 1.);

  float speed = clamp(length(aVel) * 170., 0., 1.);
  speed *= speed;
  float lum = aPos.w;
  gl_PointSize = uSize * (.55 + aSeed.x * .9) * persp * (1. + speed * aSeed.w * 1.2);
  vec3 color = mix(REST, RGB[int(aSeed.z * 2.999)], speed);
  vColor = color * (.06 + .94 * lum * lum) * uAlpha * (1. + speed * .5);
}`;

  const FRAG_PARTICLES = `#version 300 es
precision mediump float;
in vec3 vColor;
out vec4 color;
void main() {
  float d = length(gl_PointCoord - .5);
  color = vec4(vColor * smoothstep(.5, .32, d), 1.);
}`;

  const VERT_SCREEN = `#version 300 es
out vec2 vUv;
void main() {
  vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(vUv * 2. - 1., 0., 1.);
}`;

  const FRAG_FINAL = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform float uShift;
uniform float uWarp;
uniform float uTime;
uniform float uAspect;
uniform vec3 uGround;
uniform vec3 uPointer;
uniform vec2 uPointerVel;
uniform float uGrain;
uniform float uGrainColor;
out vec4 color;

vec3 hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}

vec3 split(vec2 uv, vec2 offset) {
  return vec3(texture(uScene, uv + offset).r, texture(uScene, uv).g, texture(uScene, uv - offset).b);
}

void main() {
  vec2 d = vUv - .5;
  vec3 c = uGround * (1.8 - .8 * smoothstep(0., .75, length(d)));

  vec2 uv = vUv;
  uv.x += sin(vUv.y * 26. + uTime * 5.) * sin(vUv.y * 7. - uTime * 3.) * .006 * uWarp;

  float a = uTime * .25;
  vec2 offset = vec2(cos(a), sin(a)) * uShift * (.6 + dot(d, d) * 5.);

  vec2 fromPointer = (vUv - uPointer.xy) * vec2(uAspect, 1.);
  offset += uPointerVel * uPointer.z * exp(-dot(fromPointer, fromPointer) * 40.);

  c += split(uv, offset);

  vec3 n = hash(vec3(gl_FragCoord.xy, mod(floor(uTime * 24.), 997.))) - .5;
  c += mix(vec3(n.x), n, uGrainColor) * uGrain;
  color = vec4(c, 1.);
}`;

  function createProgram(gl, vert, frag, varyings) {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]].forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    });
    if (varyings) gl.transformFeedbackVaryings(program, varyings, gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

    program.u = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(program, i);
      program.u[name] = gl.getUniformLocation(program, name);
    }
    return program;
  }

  function initMusicPlayer(root) {
    const START_TIME = 16.5; // Langsung masuk di bagian "Sudah di kepala dua"
    const audio = root.querySelector('#zth-audio');
    const btn = root.querySelector('.zth-music-btn');
    const label = btn ? btn.querySelector('.zth-music-btn__label') : null;
    if (!audio || !btn) return;

    const syncUI = playing => {
      btn.setAttribute('aria-pressed', String(playing));
      if (label) label.textContent = playing ? 'Pause Musik' : 'Play Musik';
    };

    audio.addEventListener('loadedmetadata', () => {
      if (audio.currentTime < START_TIME) audio.currentTime = START_TIME;
    });

    audio.addEventListener('ended', () => {
      audio.currentTime = START_TIME;
      audio.play().catch(console.warn);
    });

    btn.addEventListener('click', () => {
      if (audio.paused) {
        if (audio.currentTime < START_TIME) audio.currentTime = START_TIME;
        audio.play().then(() => syncUI(true)).catch(console.warn);
      } else {
        audio.pause();
        syncUI(false);
      }
    });
  }

  function startSimulation({
    root, items, count,
    distortion = 1, speed = 4, hover = 1, burst: burstForce = 1, size = 1, grain = 1, grainColor = 1, drift = 1, background,
  }) {
    const canvas = root.querySelector('.zth-canvas');
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('[ZeroToHero] WebGL2 tidak tersedia di browser ini.');

    if (background) root.style.setProperty('--zth-bg', background);
    const pixel = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    pixel.fillStyle = getComputedStyle(root).backgroundColor;
    pixel.fillRect(0, 0, 1, 1);
    const ground = [...pixel.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255);

    const update = createProgram(gl, VERT_UPDATE, FRAG_NONE, ['vPos', 'vVel']);
    const particles = createProgram(gl, VERT_PARTICLES, FRAG_PARTICLES);
    const final = createProgram(gl, VERT_SCREEN, FRAG_FINAL);

    const buffer = (data, usage = gl.STATIC_DRAW) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      return b;
    };
    const attribute = (location, vecSize, stride = 0, offset = 0) => {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, vecSize, gl.FLOAT, false, stride, offset);
    };

    const start = new Float32Array(count * 7);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.2 + Math.random() * 1.6;
      start.set([Math.cos(a) * r, Math.sin(a) * r, Math.random() - 0.5, 0.5], i * 7);
    }

    const seeds = buffer(Float32Array.from({ length: count * 4 }, Math.random));
    const targets = items.map(item => buffer(item.points));
    const storyBuffers = new Array(items.length).fill(null);

    const states = [0, 1].map(() => {
      const state = { buffer: buffer(start, gl.DYNAMIC_COPY), update: gl.createVertexArray(), draw: gl.createVertexArray() };
      [state.update, state.draw].forEach(vao => {
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, state.buffer);
        attribute(POS, 4, STRIDE, 0);
        attribute(VEL, 3, STRIDE, 16);
        gl.bindBuffer(gl.ARRAY_BUFFER, seeds);
        attribute(SEED, 4);
      });
      gl.bindVertexArray(state.update);
      gl.bindBuffer(gl.ARRAY_BUFFER, targets[0]);
      attribute(STORY, 3);
      return state;
    });

    const screen = gl.createVertexArray();
    let read = 0;

    let pair = -1;
    const bindPair = from => {
      if (from === pair) return;
      pair = from;
      states.forEach(state => {
        gl.bindVertexArray(state.update);
        [from, (from + 1) % items.length].forEach((idx, i) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, targets[idx]);
          attribute(FROM + i, 3);
        });
      });
    };

    let boundStory = -1;
    const bindStory = index => {
      if (index < 0 || index === boundStory) return;
      boundStory = index;
      if (!storyBuffers[index]) {
        storyBuffers[index] = buffer(items[index].getStoryPoints());
      }
      states.forEach(state => {
        gl.bindVertexArray(state.update);
        gl.bindBuffer(gl.ARRAY_BUFFER, storyBuffers[index]);
        attribute(STORY, 3);
      });
    };

    const scene = { fbo: gl.createFramebuffer(), tex: gl.createTexture() };
    gl.bindTexture(gl.TEXTURE_2D, scene.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene.tex, 0);

    let side = 0;
    let drawn = count;
    let dirty = true;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(root.clientWidth * dpr);
      canvas.height = Math.round(root.clientHeight * dpr);
      gl.bindTexture(gl.TEXTURE_2D, scene.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const isMobile = root.clientWidth < 768;
      side = isMobile
        ? Math.min(canvas.width * 1.38, canvas.height * 1.05)
        : Math.min(canvas.width * 1.5, canvas.height * 1.2);
      drawn = Math.round(count * (isMobile ? 0.6 : 1));
      dirty = true;
    };

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let settled = 0, offset = 0, p = 0;
    let locked = false, timer = 0, touchY = 0;
    let active = -1;

    let storyMode = false;
    let storyP = 0;
    const storyBtn = root.querySelector('.zth-story-btn');
    const storyLabel = storyBtn ? storyBtn.querySelector('.zth-story-btn__label') : null;

    const updateStoryButton = () => {
      if (!storyBtn || !storyLabel) return;
      const isIntro = active === 0 || (active < 0 && wrap(Math.round(p), items.length) === 0);
      if (isIntro) {
        storyBtn.setAttribute('aria-pressed', 'false');
        storyLabel.textContent = 'Mulai Perjalanan';
      } else {
        storyBtn.setAttribute('aria-pressed', String(storyMode));
        storyLabel.textContent = storyMode ? 'Kembali ke Wajah' : 'Kisah Tokoh';
      }
    };

    const setStoryMode = next => {
      if (storyMode === next) return;
      storyMode = next;
      if (storyMode && active >= 0) {
        bindStory(active);
      }
      updateStoryButton();
      dirty = true;
    };

    if (storyBtn) {
      storyBtn.addEventListener('click', () => {
        root.classList.add('zth-stage--moved');
        if (active === 0 || (active < 0 && wrap(Math.round(p), items.length) === 0)) {
          step(1);
          return;
        }
        if (active < 0) return;
        setStoryMode(!storyMode);
      });
    }

    const step = dir => {
      if (storyMode) setStoryMode(false);
      settled += dir;
    };

    const release = () => {
      if (Math.abs(offset) > 0.15) step(Math.sign(offset));
      offset = 0;
    };

    const move = delta => {
      root.classList.add('zth-stage--moved');
      if (storyMode) setStoryMode(false);
      if (locked) return;
      offset = clamp(offset + delta, -1, 1);
      if (reduce.matches && Math.abs(offset) > 0.15) {
        release();
        locked = true;
      }
    };

    const end = () => {
      release();
      locked = false;
    };

    root.addEventListener('wheel', e => {
      e.preventDefault();
      move(e.deltaY * (e.deltaMode ? 16 : 1) / 500);
      clearTimeout(timer);
      timer = setTimeout(end, 140);
    }, { passive: false });

    root.addEventListener('touchstart', e => { touchY = e.touches[0].clientY; }, { passive: true });
    root.addEventListener('touchmove', e => {
      const y = e.touches[0].clientY;
      move((touchY - y) / (root.clientHeight * 0.35));
      touchY = y;
    }, { passive: true });
    root.addEventListener('touchend', end);
    root.addEventListener('touchcancel', end);

    window.addEventListener('keydown', e => {
      const dir = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      root.classList.add('zth-stage--moved');
      step(dir);
    });

    const pointer = { x: 0, y: 0, vx: 0, vy: 0, force: 0, over: false };
    const burst = { x: 0, y: 0, force: 0 };
    let down = null;

    const locate = e => {
      const box = root.getBoundingClientRect();
      return [(e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2];
    };

    root.addEventListener('pointermove', e => {
      const [x, y] = locate(e);
      if (pointer.over) {
        pointer.vx += x - pointer.x;
        pointer.vy += y - pointer.y;
      }
      Object.assign(pointer, { x, y, over: true });
    });

    root.addEventListener('pointerdown', e => {
      const [x, y] = locate(e);
      Object.assign(pointer, { x, y, over: true });
      down = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    });

    root.addEventListener('pointerup', e => {
      if (e.pointerType === 'touch') pointer.over = false;
      const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 && e.timeStamp - down.time < 500;
      down = null;
      if (!tap || !burstForce || reduce.matches || e.target.closest('.zth-controls')) return;
      root.classList.add('zth-stage--moved');
      Object.assign(burst, { x: pointer.x, y: pointer.y, force: 1 });
    });

    ['pointerleave', 'pointercancel'].forEach(type => root.addEventListener(type, () => { pointer.over = false; }));

    const draw = (time, dt) => {
      const from = Math.floor(p);
      const t = p - from;
      const still = reduce.matches;
      const w = canvas.width;
      const h = canvas.height;
      const scaleX = side / w;
      const scaleY = side / h;

      const isIntroActive = wrap(Math.round(p), items.length) === 0 && Math.abs(p - Math.round(p)) < 0.25;
      const textStability = Math.max(storyP, isIntroActive ? 1 : 0);

      const write = 1 - read;
      bindPair(wrap(from, items.length));
      gl.useProgram(update);
      gl.bindVertexArray(states[read].update);
      gl.uniform1f(update.u.uT, t);
      gl.uniform1f(update.u.uStory, storyP);
      gl.uniform1f(update.u.uTime, time);
      gl.uniform1f(update.u.uStep, Math.min(dt * 60, 2));
      gl.uniform1f(update.u.uSnap, still ? 1 : 0);
      gl.uniform3f(update.u.uPointer, pointer.x / scaleX, (pointer.y - 0.1) / scaleY, pointer.force * hover);
      gl.uniform2f(update.u.uPointerVel, pointer.vx / scaleX, pointer.vy / scaleY);
      gl.uniform3f(update.u.uBurst, burst.x / scaleX, (burst.y - 0.1) / scaleY, burst.force * 0.03 * burstForce);
      gl.uniform1f(update.u.uDrift, still ? 0 : drift * (1 - textStability * 0.8) * 0.004);
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, states[write].buffer);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, drawn);
      gl.endTransformFeedback();
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      read = write;

      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fbo);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(particles);
      gl.bindVertexArray(states[read].draw);
      gl.uniform1f(particles.u.uSize, side / 520 * size);
      gl.uniform1f(particles.u.uAlpha, 0.5 * 100000 / drawn / (size * size));
      gl.uniform2f(particles.u.uScale, scaleX, scaleY);
      gl.drawArrays(gl.POINTS, 0, drawn);
      gl.disable(gl.BLEND);

      const storyWarp = Math.sin(storyP * Math.PI) * 0.8;
      const warp = still ? 0 : Math.max(Math.sin(t * Math.PI), burst.force, storyWarp);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(final);
      gl.bindVertexArray(screen);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene.tex);
      gl.uniform1i(final.u.uScene, 0);
      gl.uniform1f(final.u.uShift, distortion * (0.0004 + warp * 0.009));
      gl.uniform1f(final.u.uWarp, distortion * warp);
      gl.uniform1f(final.u.uTime, time);
      gl.uniform1f(final.u.uAspect, w / h);
      gl.uniform3f(final.u.uGround, ...ground);
      gl.uniform3f(final.u.uPointer, pointer.x * 0.5 + 0.5, pointer.y * 0.5 + 0.5, pointer.force * hover);
      gl.uniform2f(final.u.uPointerVel, pointer.vx * distortion * 0.12, pointer.vy * distortion * 0.12);
      gl.uniform1f(final.u.uGrain, grain * 0.1);
      gl.uniform1f(final.u.uGrainColor, grainColor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const reveals = items.map(item => createTextReveal(item.el));

    let then = 0, age = 0;
    const frame = now => {
      requestAnimationFrame(frame);
      const dt = Math.min((now - then) / 1000, 0.1);
      then = now;
      age += dt;

      const goal = settled + offset;
      const before = p;
      const beforeStory = storyP;
      const still = reduce.matches;
      const storyGoal = storyMode ? 1 : 0;

      if (still) {
        p = settled;
        storyP = storyGoal;
      } else {
        p += (goal - p) * (1 - Math.exp(-dt * speed));
        if (Math.abs(goal - p) < 0.0005) p = goal;
        storyP += (storyGoal - storyP) * (1 - Math.exp(-dt * 3.5));
        if (Math.abs(storyGoal - storyP) < 0.0005) storyP = storyGoal;
      }

      pointer.force += ((pointer.over && !still ? 1 : 0) - pointer.force) * (1 - Math.exp(-dt * 6));
      pointer.vx *= Math.exp(-dt * 9);
      pointer.vy *= Math.exp(-dt * 9);
      burst.force *= Math.exp(-dt * 9);

      const closest = Math.round(p);
      const next = (still || age > 1.8) && Math.abs(p - closest) < 0.08 ? wrap(closest, items.length) : -1;
      if (next !== active) {
        reveals[active]?.hide(still);
        reveals[next]?.show(still);
        active = next;
        items.forEach((item, i) => item.el.classList.toggle('is-active', i === active));
        updateStoryButton();
      }

      if (still) {
        if (dirty || p !== before || storyP !== beforeStory) draw(0, 0);
      } else {
        draw(now / 1000, dt);
      }
      dirty = false;
    };

    new ResizeObserver(resize).observe(root);
    resize();
    requestAnimationFrame(frame);
  }

  async function init(options = {}) {
    verifyAuthorIntegrity();
    const {
      imgDir = 'img/',
      particleCount = 100000,
      sampleSize = 400,
      ...simOptions
    } = options;

    const root = document.querySelector('.zth-stage');
    if (!root) throw new Error('[ZeroToHero] Elemen .zth-stage tidak ditemukan.');

    initMusicPlayer(root);

    const itemNodes = [...root.querySelectorAll('.zth-item')];
    const order = Uint32Array.from({ length: particleCount }, (_, i) => i);
    for (let i = particleCount - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    const items = await Promise.all(itemNodes.map(async node => {
      const isIntro = node.dataset.type === 'intro';
      const story = node.dataset.story || '';
      const points = isIntro
        ? sampleText(story, particleCount, 640, order)
        : sampleImage(await loadImage(imgDir + node.dataset.img), particleCount, sampleSize, order);

      return {
        el: node,
        points,
        story,
        getStoryPoints: () => sampleText(story, particleCount, 640, order),
      };
    }));

    startSimulation({ root, items, count: particleCount, ...simOptions });
  }

  window.ZeroToHero = { init };
})();
