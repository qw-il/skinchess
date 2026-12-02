/* SkinChess — canvas particle engine + move / capture / game-over effects.
 * Particle coordinates are in "square units" relative to the board's top-left
 * corner, so effects follow the board when the page scrolls or resizes. */
(function (root) {
  'use strict';
  const SC = (root.SkinChess = root.SkinChess || {});

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  class Engine {
    constructor(doc) {
      this.doc = doc || document;
      this.particles = [];
      this.canvas = null;
      this.ctx = null;
      this.running = false;
      this.last = 0;
      this._tick = this._tick.bind(this);
    }

    _ensureCanvas() {
      if (this.canvas && this.canvas.isConnected) return;
      const c = this.doc.createElement('canvas');
      c.className = 'skinchess-fx';
      c.setAttribute('aria-hidden', 'true');
      Object.assign(c.style, {
        position: 'fixed',
        left: '0',
        top: '0',
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: '2147483000',
      });
      (this.doc.body || this.doc.documentElement).appendChild(c);
      this.canvas = c;
      this.ctx = c.getContext('2d');
    }

    _resize() {
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      const w = root.innerWidth;
      const h = root.innerHeight;
      if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
        this.canvas.width = Math.round(w * dpr);
        this.canvas.height = Math.round(h * dpr);
      }
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    add(p) {
      this.particles.push(p);
      if (!this.running) {
        this._ensureCanvas();
        this.running = true;
        this.last = performance.now();
        root.requestAnimationFrame(this._tick);
      }
    }

    clear() {
      this.particles.length = 0;
    }

    _tick(now) {
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this._resize();
      const ctx = this.ctx;
      ctx.clearRect(0, 0, root.innerWidth, root.innerHeight);
      const rects = new Map();
      const alive = [];
      for (const p of this.particles) {
        p.age += dt;
        if (p.age < 0) {
          alive.push(p);
          continue;
        }
        if (p.age >= p.life || !p.board.isConnected) continue;
        let r = rects.get(p.board);
        if (!r) {
          const br = p.board.getBoundingClientRect();
          r = { x: br.left, y: br.top, sq: br.width / 8 };
          rects.set(p.board, r);
        }
        const t = p.age / p.life;
        if (p.update) p.update(p, dt, t);
        else integrate(p, dt);
        ctx.save();
        ctx.globalCompositeOperation = p.additive ? 'lighter' : 'source-over';
        p.draw(ctx, p, r, t);
        ctx.restore();
        alive.push(p);
      }
      this.particles = alive;
      if (alive.length) root.requestAnimationFrame(this._tick);
      else {
        this.running = false;
        ctx.clearRect(0, 0, root.innerWidth, root.innerHeight);
      }
    }
  }

  function integrate(p, dt) {
    if (p.drag) {
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vy *= k;
    }
    p.vy += (p.g || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += (p.vr || 0) * dt;
  }

  function particle(board, o) {
    return Object.assign({ board, age: 0, life: 1, x: 0, y: 0, vx: 0, vy: 0, rot: 0, vr: 0, size: 0.1, color: '#fff', additive: false }, o, {
      age: -(o.delay || 0),
    });
  }

  // ---- Draw primitives (r = {x, y, sq}) -------------------------------------
  const D = {
    dot(ctx, p, r, t) {
      ctx.globalAlpha = (p.alpha == null ? 1 : p.alpha) * (1 - t);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(r.x + p.x * r.sq, r.y + p.y * r.sq, Math.max(0.1, p.size * r.sq * (p.shrink === false ? 1 : 1 - t * 0.7)), 0, TAU);
      ctx.fill();
    },
    glow(ctx, p, r, t) {
      const cx = r.x + p.x * r.sq;
      const cy = r.y + p.y * r.sq;
      const rad = Math.max(0.5, p.size * r.sq * (1 + t * (p.grow || 0)));
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, p.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = (p.alpha == null ? 1 : p.alpha) * (1 - t);
      ctx.fillStyle = g;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    },
    spark(ctx, p, r, t) {
      const sp = Math.hypot(p.vx, p.vy) || 1;
      const len = (p.len || 0.12) * Math.min(1, sp / 3);
      const x = r.x + p.x * r.sq;
      const y = r.y + p.y * r.sq;
      ctx.globalAlpha = 1 - t;
      ctx.strokeStyle = p.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1, p.size * r.sq * (1 - t));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (p.vx / sp) * len * r.sq, y - (p.vy / sp) * len * r.sq);
      ctx.stroke();
    },
    ring(ctx, p, r, t) {
      const e = easeOut(t);
      const rad = (p.r0 + (p.r1 - p.r0) * e) * r.sq;
      ctx.globalAlpha = (p.alpha == null ? 1 : p.alpha) * (1 - t);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(0.5, p.size * r.sq * (1 - t));
      ctx.beginPath();
      ctx.arc(r.x + p.x * r.sq, r.y + p.y * r.sq, rad, 0, TAU);
      ctx.stroke();
    },
    star(ctx, p, r, t) {
      const x = r.x + p.x * r.sq;
      const y = r.y + p.y * r.sq;
      const s = p.size * r.sq * (0.6 + 0.4 * Math.sin(t * Math.PI * 4 + p.phase));
      ctx.globalAlpha = 1 - t * t;
      ctx.fillStyle = p.color;
      ctx.translate(x, y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const rr = i % 2 === 0 ? s : s * 0.28;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
    },
    shard(ctx, p, r, t) {
      const x = r.x + p.x * r.sq;
      const y = r.y + p.y * r.sq;
      const s = p.size * r.sq;
      ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      ctx.translate(x, y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.edge || 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.pts[0] * s, p.pts[1] * s);
      ctx.lineTo(p.pts[2] * s, p.pts[3] * s);
      ctx.lineTo(p.pts[4] * s, p.pts[5] * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    flash(ctx, p, r, t) {
      ctx.globalAlpha = (p.alpha || 0.6) * (1 - t) * (1 - t);
      ctx.fillStyle = p.color;
      ctx.fillRect(r.x + p.col * r.sq, r.y + p.row * r.sq, r.sq * (p.w || 1), r.sq * (p.h || 1));
    },
    confetti(ctx, p, r, t) {
      const x = r.x + p.x * r.sq;
      const y = r.y + p.y * r.sq;
      ctx.globalAlpha = t > 0.85 ? (1 - t) / 0.15 : 1;
      ctx.translate(x, y);
      ctx.rotate(p.rot);
      ctx.scale(Math.cos(p.age * p.flip), 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * r.sq * 0.5, -p.size * r.sq * 0.25, p.size * r.sq, p.size * r.sq * 0.5);
    },
    bolt(ctx, p, r, t) {
      // Re-jitter a jagged line every frame for a flickering electric look.
      const ax = r.x + p.ax * r.sq;
      const ay = r.y + p.ay * r.sq;
      const bx = r.x + p.bx * r.sq;
      const by = r.y + p.by * r.sq;
      const dx = bx - ax;
      const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const segs = Math.max(6, Math.round(len / (r.sq * 0.25)));
      ctx.globalAlpha = Math.random() < 0.15 ? 0.2 : 1 - t;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, p.size * r.sq);
      ctx.lineJoin = 'round';
      ctx.shadowColor = p.color;
      ctx.shadowBlur = r.sq * 0.25;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      for (let i = 1; i < segs; i++) {
        const f = i / segs;
        const off = (Math.random() - 0.5) * r.sq * 0.45 * Math.sin(f * Math.PI);
        ctx.lineTo(ax + dx * f + nx * off, ay + dy * f + ny * off);
      }
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.lineWidth = Math.max(0.5, p.size * r.sq * 0.35);
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    },
    comet(ctx, p, r, t) {
      const headT = easeOut(Math.min(1, t / 0.55));
      const tailT = easeOut(Math.min(1, Math.max(0, (t - 0.1) / 0.75)));
      const hx = r.x + (p.ax + (p.bx - p.ax) * headT) * r.sq;
      const hy = r.y + (p.ay + (p.by - p.ay) * headT) * r.sq;
      const tx = r.x + (p.ax + (p.bx - p.ax) * tailT) * r.sq;
      const ty = r.y + (p.ay + (p.by - p.ay) * tailT) * r.sq;
      const g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, p.color);
      ctx.globalAlpha = 1 - Math.max(0, (t - 0.6) / 0.4);
      ctx.strokeStyle = g;
      ctx.lineCap = 'round';
      ctx.lineWidth = p.size * r.sq;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(hx, hy, p.size * r.sq * 0.45, 0, TAU);
      ctx.fill();
    },
  };

  // ---- Effects --------------------------------------------------------------
  // ctx: { board, to:{x,y,col,row}, from, color, accent, capturedColor, capturedAccent, intensity }
  const n = (base, k) => Math.max(1, Math.round(base * k));

  const MOVE_FX = {
    ripple(E, c) {
      for (let i = 0; i < 3; i++)
        E.add(particle(c.board, { draw: D.ring, update: () => {}, x: c.to.x, y: c.to.y, r0: 0.15, r1: 0.75 + i * 0.12, size: 0.07, color: c.accent, life: 0.6, delay: i * 0.09, alpha: 0.9 }));
      E.add(particle(c.board, { draw: D.flash, update: () => {}, col: c.to.col, row: c.to.row, color: c.accent, alpha: 0.35, life: 0.45 }));
    },
    sparkle(E, c) {
      const count = n(14, c.intensity);
      for (let i = 0; i < count; i++) {
        const a = rand(0, TAU);
        const s = rand(0.6, 2.2);
        E.add(particle(c.board, { draw: D.star, x: c.to.x, y: c.to.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 3.5, size: rand(0.06, 0.13), color: i % 3 ? c.accent : '#ffffff', life: rand(0.5, 0.9), vr: rand(-4, 4), phase: rand(0, TAU), additive: true }));
      }
      E.add(particle(c.board, { draw: D.glow, update: () => {}, x: c.to.x, y: c.to.y, size: 0.6, color: c.accent, life: 0.4, alpha: 0.6, additive: true }));
    },
    comet(E, c) {
      if (c.from) E.add(particle(c.board, { draw: D.comet, update: () => {}, ax: c.from.x, ay: c.from.y, bx: c.to.x, by: c.to.y, size: 0.16, color: c.accent, life: 0.55, additive: true }));
      const count = n(10, c.intensity);
      for (let i = 0; i < count; i++) {
        const a = rand(0, TAU);
        const s = rand(1, 2.6);
        E.add(particle(c.board, { draw: D.spark, x: c.to.x, y: c.to.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 4, size: 0.035, len: 0.2, color: c.accent, life: 0.45, delay: 0.2, additive: true }));
      }
    },
    dust(E, c) {
      const count = n(12, c.intensity);
      for (let i = 0; i < count; i++) {
        const side = i % 2 ? 1 : -1;
        E.add(particle(c.board, { draw: D.dot, x: c.to.x + side * rand(0.05, 0.25), y: c.to.y + 0.38, vx: side * rand(0.4, 1.4), vy: rand(-0.6, -0.1), drag: 3, size: rand(0.04, 0.09), color: 'rgba(235,225,205,0.8)', life: rand(0.4, 0.7) }));
      }
    },
  };

  const FIRE = ['#fff6c2', '#ffd23f', '#ff8c1a', '#ff4a1a'];

  const CAPTURE_FX = {
    explosion(E, c) {
      E.add(particle(c.board, { draw: D.flash, update: () => {}, col: c.to.col, row: c.to.row, color: '#fff3c0', alpha: 0.8, life: 0.35 }));
      E.add(particle(c.board, { draw: D.glow, update: () => {}, x: c.to.x, y: c.to.y, size: 0.9, grow: 0.6, color: '#ffb347', life: 0.5, additive: true }));
      E.add(particle(c.board, { draw: D.ring, update: () => {}, x: c.to.x, y: c.to.y, r0: 0.1, r1: 1.4, size: 0.12, color: '#fff2c4', life: 0.5 }));
      const count = n(34, c.intensity);
      for (let i = 0; i < count; i++) {
        const a = rand(0, TAU);
        const s = rand(1.5, 5);
        E.add(particle(c.board, { draw: D.spark, x: c.to.x, y: c.to.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 2.5, g: 3, size: rand(0.025, 0.05), len: 0.25, color: pick(FIRE), life: rand(0.4, 0.9), additive: true }));
      }
      const embers = n(14, c.intensity);
      for (let i = 0; i < embers; i++) {
        const a = rand(0, TAU);
        const s = rand(0.3, 1.5);
        E.add(particle(c.board, { draw: D.dot, x: c.to.x, y: c.to.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.8, drag: 1.2, g: -0.4, size: rand(0.05, 0.12), color: 'rgba(90,80,75,0.55)', life: rand(0.8, 1.3), shrink: false }));
      }
    },
    shatter(E, c) {
      const fill = c.capturedColor === 'w' ? ['#f7f2e6', '#e6dcc8', '#ffffff'] : ['#2a2724', '#46403a', '#151311'];
      E.add(particle(c.board, { draw: D.flash, update: () => {}, col: c.to.col, row: c.to.row, color: '#ffffff', alpha: 0.6, life: 0.25 }));
      const count = n(22, c.intensity);
      for (let i = 0; i < count; i++) {
        const a = rand(0, TAU);
        const s = rand(1, 3.6);
        const pts = [rand(-0.5, 0.5), rand(-0.5, 0), rand(0, 0.6), rand(0, 0.6), rand(-0.6, 0), rand(0, 0.5)];
        E.add(particle(c.board, { draw: D.shard, x: c.to.x + rand(-0.2, 0.2), y: c.to.y + rand(-0.2, 0.2), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, g: 9, drag: 0.6, vr: rand(-10, 10), rot: rand(0, TAU), size: rand(0.12, 0.26), pts, color: pick(fill), edge: c.capturedAccent, life: rand(0.7, 1.1) }));
      }
      const glints = n(10, c.intensity);
      for (let i = 0; i < glints; i++) {
        const a = rand(0, TAU);
        E.add(particle(c.board, { draw: D.star, x: c.to.x, y: c.to.y, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, drag: 3, size: 0.09, color: '#ffffff', life: 0.5, phase: rand(0, TAU), additive: true }));
      }
    },
    lightning(E, c) {
      const from = c.from || { x: c.to.x, y: c.to.y - 2.5 };
      for (let i = 0; i < 3; i++)
        E.add(particle(c.board, { draw: D.bolt, update: () => {}, ax: from.x, ay: from.y, bx: c.to.x, by: c.to.y, size: 0.06, color: c.accent, life: 0.45, delay: i * 0.06, additive: true }));
      E.add(particle(c.board, { draw: D.flash, update: () => {}, col: c.to.col, row: c.to.row, color: c.accent, alpha: 0.7, life: 0.5, delay: 0.05 }));
      E.add(particle(c.board, { draw: D.glow, update: () => {}, x: c.to.x, y: c.to.y, size: 1.1, color: c.accent, life: 0.6, additive: true }));
      const count = n(20, c.intensity);
      for (let i = 0; i < count; i++) {
        const a = rand(0, TAU);
        const s = rand(1.5, 4.5);
        E.add(particle(c.board, { draw: D.spark, x: c.to.x, y: c.to.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 3, size: 0.03, len: 0.3, color: i % 2 ? '#ffffff' : c.accent, life: rand(0.3, 0.6), delay: 0.1, additive: true }));
      }
    },
    vortex(E, c) {
      const count = n(40, c.intensity);
      const col = c.capturedAccent || c.accent;
      for (let i = 0; i < count; i++) {
        const a0 = rand(0, TAU);
        const r0 = rand(0.5, 1.4);
        const spin = rand(5, 9);
        E.add(particle(c.board, {
          draw: D.dot,
          size: rand(0.03, 0.07),
          color: i % 4 ? col : '#ffffff',
          life: rand(0.6, 0.9),
          additive: true,
          shrink: false,
          update(p, dt, t) {
            const rr = r0 * (1 - easeOut(t));
            const a = a0 + spin * t;
            p.x = c.to.x + Math.cos(a) * rr;
            p.y = c.to.y + Math.sin(a) * rr;
          },
        }));
      }
      E.add(particle(c.board, { draw: D.glow, update: () => {}, x: c.to.x, y: c.to.y, size: 0.5, grow: 1.2, color: col, life: 0.4, delay: 0.55, additive: true }));
      E.add(particle(c.board, { draw: D.ring, update: () => {}, x: c.to.x, y: c.to.y, r0: 0.05, r1: 0.9, size: 0.08, color: '#ffffff', life: 0.4, delay: 0.6 }));
    },
  };

  const RAINBOW = ['#ff4d6d', '#ffd23f', '#3ddc97', '#3fa7ff', '#b06cff', '#ff8c42', '#ffffff'];

  const END_FX = {
    confetti(E, c) {
      const count = n(160, c.intensity);
      for (let i = 0; i < count; i++) {
        E.add(particle(c.board, { draw: D.confetti, x: rand(0, 8), y: rand(-1.5, 0), vx: rand(-1.2, 1.2), vy: rand(1, 4), g: 2.2, drag: 0.9, vr: rand(-6, 6), rot: rand(0, TAU), flip: rand(4, 12), size: rand(0.14, 0.24), color: pick(RAINBOW), life: rand(2.6, 3.6), delay: rand(0, 0.8) }));
      }
    },
    fireworks(E, c) {
      const bursts = n(6, c.intensity);
      for (let b = 0; b < bursts; b++) {
        const x = rand(1, 7);
        const y = rand(1, 4.5);
        const delay = b * 0.35 + rand(0, 0.2);
        const color = pick(RAINBOW);
        E.add(particle(c.board, { draw: D.spark, x, y: 8.5, vx: 0, vy: -(8.5 - y) / 0.45, size: 0.07, len: 0.8, color: '#fff7d6', life: 0.45, delay, additive: true, update(p, dt) { p.y += p.vy * dt; } }));
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * TAU + rand(-0.05, 0.05);
          const s = rand(3, 4.4);
          E.add(particle(c.board, { draw: D.spark, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 1.4, g: 1.6, size: 0.06, len: 0.45, color: i % 5 ? color : '#ffffff', life: rand(1, 1.4), delay: delay + 0.45, additive: true }));
        }
        for (let i = 0; i < 18; i++) {
          const a = rand(0, TAU);
          const s = rand(0.8, 2.8);
          E.add(particle(c.board, { draw: D.star, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 1.2, g: 1.2, size: rand(0.07, 0.12), color: '#ffffff', phase: rand(0, TAU), life: rand(1.1, 1.7), delay: delay + 0.5, additive: true }));
        }
        E.add(particle(c.board, { draw: D.glow, update: () => {}, x, y, size: 1.8, color, life: 0.6, alpha: 0.9, delay: delay + 0.45, additive: true }));
      }
    },
  };

  SC.EffectsEngine = Engine;
  SC.MOVE_FX = MOVE_FX;
  SC.CAPTURE_FX = CAPTURE_FX;
  SC.END_FX = END_FX;
})(typeof window !== 'undefined' ? window : globalThis);
