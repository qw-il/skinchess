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
    if (p.sway) p.x += Math.cos(p.age * (p.swayF || 3) + (p.phase || 0)) * p.sway * dt;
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

    // Filled polygon (flat [x0,y0,x1,y1,...] in size units) that can tumble (flip) — gems, gold leaf, splinters.
    poly(ctx, p, r, t) {
      const s = p.size * r.sq;
      ctx.globalAlpha = (p.alpha == null ? 1 : p.alpha) * (t < 0.75 ? 1 : (1 - t) / 0.25);
      ctx.translate(r.x + p.x * r.sq, r.y + p.y * r.sq);
      ctx.rotate(p.rot);
      const f = p.flip ? Math.cos(p.age * p.flip + (p.phase || 0)) : 1;
      ctx.scale(Math.abs(f) < 0.08 ? 0.08 : f, 1);
      ctx.beginPath();
      for (let i = 0; i < p.pts.length; i += 2) ctx.lineTo(p.pts[i] * s, p.pts[i + 1] * s);
      ctx.closePath();
      // The face catches the light as it tumbles.
      ctx.fillStyle = p.shine && f < 0 ? p.shine : p.color;
      ctx.fill();
      if (p.edge) {
        ctx.strokeStyle = p.edge;
        ctx.lineWidth = Math.max(0.6, s * 0.06);
        ctx.stroke();
        if (p.facet) {
          ctx.beginPath();
          for (let i = 0; i < p.pts.length; i += 2) {
            ctx.moveTo(0, 0);
            ctx.lineTo(p.pts[i] * s, p.pts[i + 1] * s);
          }
          ctx.globalAlpha *= 0.55;
          ctx.stroke();
        }
      }
    },
    petal(ctx, p, r, t) {
      const s = p.size * r.sq;
      ctx.globalAlpha = t < 0.8 ? 1 : (1 - t) / 0.2;
      ctx.translate(r.x + p.x * r.sq, r.y + p.y * r.sq);
      ctx.rotate(p.rot);
      ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(p.age * (p.flip || 2) + (p.phase || 0))), 1);
      const g = ctx.createLinearGradient(0, s * 0.6, 0, -s * 0.6);
      g.addColorStop(0, p.color2 || p.color);
      g.addColorStop(1, p.color);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.6);
      ctx.bezierCurveTo(s * 0.7, s * 0.2, s * 0.6, -s * 0.7, s * 0.12, -s * 0.6);
      ctx.quadraticCurveTo(0, -s * 0.42, -s * 0.12, -s * 0.6);
      ctx.bezierCurveTo(-s * 0.6, -s * 0.7, -s * 0.7, s * 0.2, 0, s * 0.6);
      ctx.fill();
    },
    // Jagged crack drawn progressively along p.pts ([[x,y],...] in board squares) — kintsugi seams.
    crack(ctx, p, r, t) {
      const grow = Math.min(1, t / (p.grow || 0.3));
      const segs = p.pts.length - 1;
      const upto = grow * segs;
      ctx.globalAlpha = t < 0.65 ? 1 : (1 - t) / 0.35;
      ctx.strokeStyle = p.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = p.color;
      ctx.shadowBlur = r.sq * 0.18;
      ctx.lineWidth = Math.max(1, p.size * r.sq);
      ctx.beginPath();
      ctx.moveTo(r.x + p.pts[0][0] * r.sq, r.y + p.pts[0][1] * r.sq);
      for (let i = 1; i <= segs; i++) {
        const [ax, ay] = p.pts[i - 1];
        const [bx, by] = p.pts[i];
        const f = Math.min(1, upto - (i - 1));
        if (f <= 0) break;
        ctx.lineTo(r.x + (ax + (bx - ax) * f) * r.sq, r.y + (ay + (by - ay) * f) * r.sq);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = p.core || '#fff6d8';
      ctx.lineWidth = Math.max(0.5, p.size * r.sq * 0.35);
      ctx.stroke();
    },
    diamond(ctx, p, r, t) {
      const rad = (p.r0 + (p.r1 - p.r0) * easeOut(t)) * r.sq;
      ctx.globalAlpha = (p.alpha == null ? 1 : p.alpha) * (1 - t);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(0.5, p.size * r.sq * (1 - t * 0.6));
      ctx.translate(r.x + p.x * r.sq, r.y + p.y * r.sq);
      ctx.rotate(p.rot || 0);
      ctx.beginPath();
      ctx.moveTo(0, -rad);
      ctx.lineTo(rad, 0);
      ctx.lineTo(0, rad);
      ctx.lineTo(-rad, 0);
      ctx.closePath();
      ctx.stroke();
    },
    // Fading line between two moving points (p.a, p.b have x/y) — constellations.
    line(ctx, p, r, t) {
      ctx.globalAlpha = (p.alpha == null ? 1 : p.alpha) * Math.sin(Math.PI * t);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(0.5, p.size * r.sq);
      ctx.beginPath();
      ctx.moveTo(r.x + p.a.x * r.sq, r.y + p.a.y * r.sq);
      ctx.lineTo(r.x + p.b.x * r.sq, r.y + p.b.y * r.sq);
      ctx.stroke();
    },
    // Tapered ray from (x, y) at angle p.a, growing from r0 to r1 — sunbursts.
    ray(ctx, p, r, t) {
      const out = (p.r0 + (p.r1 - p.r0) * easeOut(t)) * r.sq;
      const inn = p.r0 * r.sq;
      const w = p.size * r.sq * (1 - t * 0.5);
      ctx.globalAlpha = (p.alpha == null ? 1 : p.alpha) * (1 - t);
      ctx.translate(r.x + p.x * r.sq, r.y + p.y * r.sq);
      ctx.rotate(p.a);
      const g = ctx.createLinearGradient(inn, 0, out, 0);
      g.addColorStop(0, p.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(inn, -w);
      ctx.lineTo(out, 0);
      ctx.lineTo(inn, w);
      ctx.closePath();
      ctx.fill();
    },
    bubble(ctx, p, r, t) {
      const x = r.x + p.x * r.sq;
      const y = r.y + p.y * r.sq;
      const s = p.size * r.sq;
      ctx.globalAlpha = (t < 0.8 ? 0.9 : (0.9 * (1 - t)) / 0.2);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(0.6, s * 0.18);
      ctx.beginPath();
      ctx.arc(x, y, s, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x - s * 0.35, y - s * 0.35, s * 0.22, 0, TAU);
      ctx.fill();
    },
  };


  // ---- Effects --------------------------------------------------------------
  // ctx: { board, to:{x,y,col,row}, from, color, accent, capturedColor, capturedAccent, intensity, palette }
  // `palette` comes from SC.themePalette(theme) so every effect is drawn in the board's own stone + metal colours.
  const n = (base, k) => Math.max(1, Math.round(base * k));
  const pal = (c) => c.palette || SC.themePalette('slate');
  const still = () => {};
  const jit = (pts, j) => pts.map((v) => v + rand(-j, j));
  const GEM = [0, -0.6, 0.45, -0.12, 0.28, 0.55, -0.28, 0.55, -0.45, -0.12];
  const LEAF = [-0.5, -0.4, 0.5, -0.5, 0.45, 0.45, -0.45, 0.5];
  const SPLINTER = [-0.9, -0.08, 0.9, -0.03, 0.75, 0.08, -0.85, 0.1];
  const burst = (s0, s1) => {
    const a = rand(0, TAU);
    const s = rand(s0, s1);
    return { vx: Math.cos(a) * s, vy: Math.sin(a) * s };
  };

  function sparks(E, c, count, o) {
    const P = pal(c);
    for (let i = 0; i < count; i++)
      E.add(particle(c.board, Object.assign({ draw: D.spark, x: c.to.x, y: c.to.y, drag: 2.5, g: 2, size: rand(0.025, 0.045), len: 0.22, color: pick(P.spark), life: rand(0.4, 0.8), additive: true }, burst(1.5, 4.5), o)));
  }
  function glints(E, c, count, colors, o) {
    for (let i = 0; i < count; i++)
      E.add(particle(c.board, Object.assign({ draw: D.star, x: c.to.x, y: c.to.y, drag: 3, size: rand(0.07, 0.12), color: pick(colors), life: rand(0.45, 0.7), phase: rand(0, TAU), additive: true }, burst(0.8, 2), o)));
  }

  const MOVE_FX = {
    ripple(E, c) {
      for (let i = 0; i < 3; i++)
        E.add(particle(c.board, { draw: D.ring, update: still, x: c.to.x, y: c.to.y, r0: 0.15, r1: 0.75 + i * 0.12, size: 0.07, color: i === 1 ? pal(c).metal : c.accent, life: 0.6, delay: i * 0.09, alpha: 0.9 }));
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: c.accent, alpha: 0.35, life: 0.45 }));
    },
    sparkle(E, c) {
      const P = pal(c);
      const count = n(14, c.intensity);
      for (let i = 0; i < count; i++) {
        E.add(particle(c.board, Object.assign({ draw: D.star, x: c.to.x, y: c.to.y, drag: 3.5, size: rand(0.06, 0.13), color: i % 3 ? c.accent : P.metalHi, life: rand(0.5, 0.9), vr: rand(-4, 4), phase: rand(0, TAU), additive: true }, burst(0.6, 2.2))));
      }
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 0.6, color: c.accent, life: 0.4, alpha: 0.6, additive: true }));
    },
    comet(E, c) {
      if (c.from) E.add(particle(c.board, { draw: D.comet, update: still, ax: c.from.x, ay: c.from.y, bx: c.to.x, by: c.to.y, size: 0.16, color: c.accent, life: 0.55, additive: true }));
      sparks(E, c, n(10, c.intensity), { g: 0, drag: 4, size: 0.035, len: 0.2, life: 0.45, delay: 0.2 });
    },
    dust(E, c) {
      const P = pal(c);
      const count = n(12, c.intensity);
      for (let i = 0; i < count; i++) {
        const side = i % 2 ? 1 : -1;
        E.add(particle(c.board, { draw: D.dot, x: c.to.x + side * rand(0.05, 0.25), y: c.to.y + 0.38, vx: side * rand(0.4, 1.4), vy: rand(-0.6, -0.1), drag: 3, size: rand(0.04, 0.09), color: i % 3 ? P.dust : P.metal, alpha: 0.8, life: rand(0.4, 0.7) }));
      }
    },
    // Cut-stone glint: a diamond outline opens out with glints at its points.
    facet(E, c) {
      const P = pal(c);
      E.add(particle(c.board, { draw: D.diamond, update: still, x: c.to.x, y: c.to.y, r0: 0.2, r1: 0.78, size: 0.06, color: P.metal, life: 0.55, alpha: 0.95 }));
      E.add(particle(c.board, { draw: D.diamond, update: still, x: c.to.x, y: c.to.y, r0: 0.1, r1: 0.55, size: 0.04, color: c.accent, life: 0.5, delay: 0.08 }));
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: c.accent, alpha: 0.3, life: 0.4 }));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU - Math.PI / 2;
        E.add(particle(c.board, { draw: D.star, update: still, x: c.to.x + Math.cos(a) * 0.62, y: c.to.y + Math.sin(a) * 0.62, size: 0.11, color: P.metalHi, phase: i, life: 0.5, delay: 0.12, additive: true }));
      }
    },
    // A small constellation pricks out around the square.
    stardust(E, c) {
      const P = pal(c);
      const count = n(5, c.intensity);
      const pts = [];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + rand(-0.4, 0.4);
        const rr = rand(0.35, 0.7);
        const pt = { x: c.to.x + Math.cos(a) * rr, y: c.to.y + Math.sin(a) * rr };
        pts.push(pt);
        E.add(particle(c.board, { draw: D.star, update: still, x: pt.x, y: pt.y, size: rand(0.11, 0.16), color: pick(P.stars), phase: rand(0, TAU), life: 0.9, delay: i * 0.05, additive: true }));
      }
      for (let i = 0; i < pts.length; i++)
        E.add(particle(c.board, { draw: D.line, update: still, a: pts[i], b: pts[(i + 1) % pts.length], size: 0.025, color: P.metalHi, alpha: 0.9, life: 0.85, delay: 0.1 + i * 0.05 }));
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 0.5, color: c.accent, life: 0.5, alpha: 0.5, additive: true }));
    },
    // Flakes of gold leaf lift off the square and settle.
    goldleaf(E, c) {
      const P = pal(c);
      const count = n(8, c.intensity);
      for (let i = 0; i < count; i++)
        E.add(particle(c.board, { draw: D.poly, pts: jit(LEAF, 0.12), x: c.to.x + rand(-0.3, 0.3), y: c.to.y + rand(-0.2, 0.2), vx: rand(-0.8, 0.8), vy: rand(-1.6, -0.8), g: 2.2, drag: 2, sway: 0.5, swayF: 6, phase: rand(0, TAU), vr: rand(-3, 3), rot: rand(0, TAU), flip: rand(5, 9), size: rand(0.13, 0.19), color: P.metal, shine: P.metalHi, edge: P.metalDeep === P.metal ? null : 'rgba(0,0,0,0.25)', life: rand(0.8, 1.1) }));
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: P.metal, alpha: 0.3, life: 0.4 }));
    },
    // A few petals spin out from the square.
    petal(E, c) {
      const P = pal(c);
      const count = n(6, c.intensity);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + rand(-0.3, 0.3);
        E.add(particle(c.board, { draw: D.petal, x: c.to.x, y: c.to.y, vx: Math.cos(a) * 1.4, vy: Math.sin(a) * 1.4, drag: 3, g: 0.6, rot: a + Math.PI / 2, vr: rand(-2, 2), flip: rand(3, 6), size: rand(0.12, 0.17), color: pick(P.petals), color2: P.metal, life: rand(0.8, 1.1) }));
      }
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 0.55, color: P.accent.b, life: 0.45, alpha: 0.45, additive: true }));
    },
    // Art-deco rays fan out from the square.
    rays(E, c) {
      const P = pal(c);
      for (let i = 0; i < 12; i++)
        E.add(particle(c.board, { draw: D.ray, update: still, x: c.to.x, y: c.to.y, a: (i / 12) * TAU, r0: 0.18, r1: i % 2 ? 0.6 : 0.85, size: 0.05, color: i % 2 ? c.accent : P.metal, life: 0.55, alpha: 0.9 }));
      E.add(particle(c.board, { draw: D.diamond, update: still, x: c.to.x, y: c.to.y, r0: 0.05, r1: 0.3, size: 0.05, color: P.metalHi, life: 0.5 }));
    },
  };

  const CAPTURE_FX = {
    explosion(E, c) {
      const P = pal(c);
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: P.metalHi, alpha: 0.8, life: 0.35 }));
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 0.9, grow: 0.6, color: P.metal, life: 0.5, additive: true }));
      E.add(particle(c.board, { draw: D.ring, update: still, x: c.to.x, y: c.to.y, r0: 0.1, r1: 1.4, size: 0.12, color: P.metalHi, life: 0.5 }));
      sparks(E, c, n(34, c.intensity), { drag: 2.5, g: 3, len: 0.25 });
      const embers = n(14, c.intensity);
      for (let i = 0; i < embers; i++) {
        const v = burst(0.3, 1.5);
        E.add(particle(c.board, { draw: D.dot, x: c.to.x, y: c.to.y, vx: v.vx, vy: v.vy - 0.8, drag: 1.2, g: -0.4, size: rand(0.05, 0.12), color: P.smoke, life: rand(0.8, 1.3), shrink: false }));
      }
    },
    shatter(E, c) {
      const P = pal(c);
      const fill = c.capturedColor === 'w' ? [P.light, SC.mixColor(P.light, P.stone[0], 0.25), '#ffffff'] : [P.stone[0], P.stone[1], SC.mixColor(P.stone[1], '#000000', 0.35)];
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: P.metalHi, alpha: 0.6, life: 0.25 }));
      const count = n(22, c.intensity);
      for (let i = 0; i < count; i++) {
        const v = burst(1, 3.6);
        const pts = [rand(-0.5, 0.5), rand(-0.5, 0), rand(0, 0.6), rand(0, 0.6), rand(-0.6, 0), rand(0, 0.5)];
        E.add(particle(c.board, { draw: D.shard, x: c.to.x + rand(-0.2, 0.2), y: c.to.y + rand(-0.2, 0.2), vx: v.vx, vy: v.vy - 1.5, g: 9, drag: 0.6, vr: rand(-10, 10), rot: rand(0, TAU), size: rand(0.12, 0.26), pts, color: pick(fill), edge: P.metal, life: rand(0.7, 1.1) }));
      }
      glints(E, c, n(10, c.intensity), [P.metalHi, c.capturedAccent || c.accent], { size: 0.09, life: 0.5 });
    },
    lightning(E, c) {
      const P = pal(c);
      const from = c.from || { x: c.to.x, y: c.to.y - 2.5 };
      for (let i = 0; i < 3; i++)
        E.add(particle(c.board, { draw: D.bolt, update: still, ax: from.x, ay: from.y, bx: c.to.x, by: c.to.y, size: 0.06, color: i === 1 ? P.metal : c.accent, life: 0.45, delay: i * 0.06, additive: true }));
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: c.accent, alpha: 0.7, life: 0.5, delay: 0.05 }));
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 1.1, color: c.accent, life: 0.6, additive: true }));
      const count = n(20, c.intensity);
      for (let i = 0; i < count; i++)
        E.add(particle(c.board, Object.assign({ draw: D.spark, x: c.to.x, y: c.to.y, drag: 3, size: 0.03, len: 0.3, color: i % 2 ? P.metalHi : c.accent, life: rand(0.3, 0.6), delay: 0.1, additive: true }, burst(1.5, 4.5))));
    },
    vortex(E, c) {
      const P = pal(c);
      const count = n(40, c.intensity);
      const col = c.capturedAccent || c.accent;
      for (let i = 0; i < count; i++) {
        const a0 = rand(0, TAU);
        const r0 = rand(0.5, 1.4);
        const spin = rand(5, 9);
        E.add(particle(c.board, {
          draw: D.dot,
          size: rand(0.03, 0.07),
          color: i % 4 ? col : P.metal,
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
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 0.5, grow: 1.2, color: col, life: 0.4, delay: 0.55, additive: true }));
      E.add(particle(c.board, { draw: D.ring, update: still, x: c.to.x, y: c.to.y, r0: 0.05, r1: 0.9, size: 0.08, color: P.metalHi, life: 0.4, delay: 0.6 }));
    },
    // Faceted Stone: the square splits into stone chips with metal sparks and a cut-diamond ring.
    stoneshatter(E, c) {
      const P = pal(c);
      CAPTURE_FX.shatter(E, c);
      E.add(particle(c.board, { draw: D.diamond, update: still, x: c.to.x, y: c.to.y, r0: 0.15, r1: 1.1, size: 0.08, color: P.metal, life: 0.55 }));
      sparks(E, c, n(16, c.intensity), { drag: 3, g: 2.5, len: 0.2 });
    },
    // Malachite: green faceted gems burst out, edged in gold.
    gemburst(E, c) {
      const P = pal(c);
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: P.accent.b, alpha: 0.55, life: 0.35 }));
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 1, grow: 0.5, color: P.accent.b, life: 0.5, alpha: 0.8, additive: true }));
      E.add(particle(c.board, { draw: D.diamond, update: still, x: c.to.x, y: c.to.y, r0: 0.1, r1: 1.2, size: 0.07, color: P.metal, life: 0.55 }));
      const count = n(16, c.intensity);
      for (let i = 0; i < count; i++) {
        const v = burst(1.2, 3.6);
        E.add(particle(c.board, { draw: D.poly, pts: jit(GEM, 0.08), facet: true, x: c.to.x, y: c.to.y, vx: v.vx, vy: v.vy - 1.5, g: 8, drag: 0.8, vr: rand(-8, 8), rot: rand(0, TAU), size: rand(0.14, 0.24), color: pick(P.gems), edge: P.metal, life: rand(0.8, 1.1) }));
      }
      glints(E, c, n(12, c.intensity), [P.metalHi, P.metal], { size: 0.1 });
    },
    // Lapis: a star bursts into a constellation.
    supernova(E, c) {
      const P = pal(c);
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: P.metalHi, alpha: 0.6, life: 0.3 }));
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 1.2, grow: 0.4, color: P.accent.b, life: 0.7, alpha: 0.8, additive: true }));
      E.add(particle(c.board, { draw: D.ring, update: still, x: c.to.x, y: c.to.y, r0: 0.1, r1: 1.3, size: 0.07, color: P.metal, life: 0.6 }));
      E.add(particle(c.board, { draw: D.ring, update: still, x: c.to.x, y: c.to.y, r0: 0.1, r1: 0.9, size: 0.05, color: P.accent.b, life: 0.6, delay: 0.08 }));
      const count = n(7, c.intensity);
      const stars = [];
      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + rand(-0.25, 0.25);
        const R = rand(0.7, 1.25);
        const s = particle(c.board, {
          draw: D.star, size: rand(0.1, 0.15), color: pick(P.stars), phase: rand(0, TAU), life: 1.3, additive: true,
          update(p, dt, t) {
            const e = easeOut(Math.min(1, t / 0.35));
            p.x = c.to.x + Math.cos(a) * R * e;
            p.y = c.to.y + Math.sin(a) * R * e;
          },
        });
        s.x = c.to.x;
        s.y = c.to.y;
        stars.push(s);
        E.add(s);
      }
      for (let i = 0; i < stars.length; i++)
        E.add(particle(c.board, { draw: D.line, update: still, a: stars[i], b: stars[(i + 2) % stars.length], size: 0.018, color: P.metalHi, alpha: 0.75, life: 0.9, delay: 0.35 }));
      sparks(E, c, n(14, c.intensity), { g: 0, drag: 3, size: 0.025, len: 0.18 });
    },
    // Black Lacquer: gold-filled cracks run out from the square (kintsugi).
    kintsugi(E, c) {
      const P = pal(c);
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: P.stone[1], alpha: 0.55, life: 0.35 }));
      const count = n(6, Math.min(1.5, c.intensity));
      for (let i = 0; i < count; i++) {
        let a = (i / count) * TAU + rand(-0.3, 0.3);
        let x = c.to.x;
        let y = c.to.y;
        const pts = [[x, y]];
        const steps = 4 + ((Math.random() * 3) | 0);
        for (let k = 0; k < steps; k++) {
          a += rand(-0.6, 0.6);
          const L = rand(0.12, 0.26);
          x += Math.cos(a) * L;
          y += Math.sin(a) * L;
          pts.push([x, y]);
        }
        E.add(particle(c.board, { draw: D.crack, update: still, pts, size: rand(0.03, 0.045), color: P.metal, core: P.metalHi, grow: 0.35, life: 1.2, delay: rand(0, 0.08) }));
        E.add(particle(c.board, { draw: D.star, update: still, x, y, size: 0.09, color: P.metalHi, phase: rand(0, TAU), life: 0.7, delay: 0.4, additive: true }));
      }
      for (let i = 0; i < n(14, c.intensity); i++)
        E.add(particle(c.board, Object.assign({ draw: D.dot, x: c.to.x, y: c.to.y, drag: 2.5, g: 1, size: rand(0.02, 0.04), color: pick([P.metal, P.metalHi]), life: rand(0.6, 1), additive: true }, burst(0.6, 2))));
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 0.7, color: P.metal, life: 0.6, alpha: 0.6, additive: true }));
    },
    // Burl: wood splinters and brass sparks.
    splinter(E, c) {
      const P = pal(c);
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: P.metalHi, alpha: 0.45, life: 0.3 }));
      const count = n(18, c.intensity);
      for (let i = 0; i < count; i++) {
        const v = burst(1.5, 4);
        E.add(particle(c.board, { draw: D.poly, pts: jit(SPLINTER, 0.05), x: c.to.x + rand(-0.15, 0.15), y: c.to.y + rand(-0.15, 0.15), vx: v.vx, vy: v.vy - 1.5, g: 9, drag: 0.7, vr: rand(-12, 12), rot: Math.atan2(v.vy, v.vx), size: rand(0.14, 0.26), color: pick(P.wood), edge: 'rgba(40,18,8,0.5)', life: rand(0.7, 1.05) }));
      }
      sparks(E, c, n(18, c.intensity), { g: 3, len: 0.2 });
      for (let i = 0; i < n(8, c.intensity); i++) {
        const v = burst(0.2, 0.9);
        E.add(particle(c.board, { draw: D.dot, x: c.to.x, y: c.to.y, vx: v.vx, vy: v.vy - 0.5, drag: 1.5, g: -0.3, size: rand(0.06, 0.12), color: P.dust, alpha: 0.5, life: rand(0.7, 1.1), shrink: false }));
      }
    },
    // Blush: a burst of rose petals that drift down.
    petals(E, c) {
      const P = pal(c);
      E.add(particle(c.board, { draw: D.glow, update: still, x: c.to.x, y: c.to.y, size: 1, grow: 0.4, color: P.accent.b, life: 0.55, alpha: 0.7, additive: true }));
      E.add(particle(c.board, { draw: D.ring, update: still, x: c.to.x, y: c.to.y, r0: 0.1, r1: 1, size: 0.05, color: P.metal, life: 0.5 }));
      const count = n(22, c.intensity);
      for (let i = 0; i < count; i++) {
        const v = burst(1.2, 3.2);
        E.add(particle(c.board, { draw: D.petal, x: c.to.x, y: c.to.y, vx: v.vx, vy: v.vy - 0.6, drag: 2.6, g: 1.2, sway: 0.8, swayF: rand(3, 5), phase: rand(0, TAU), rot: rand(0, TAU), vr: rand(-3, 3), flip: rand(3, 7), size: rand(0.12, 0.2), color: pick(P.petals), color2: P.metal, life: rand(1, 1.4) }));
      }
      glints(E, c, n(6, c.intensity), [P.metalHi], { size: 0.08 });
    },
    // Art Deco: a champagne-gold sunburst with a stepped diamond.
    sunburst(E, c) {
      const P = pal(c);
      E.add(particle(c.board, { draw: D.flash, update: still, col: c.to.col, row: c.to.row, color: P.metalHi, alpha: 0.6, life: 0.3 }));
      for (let i = 0; i < 16; i++)
        E.add(particle(c.board, { draw: D.ray, update: still, x: c.to.x, y: c.to.y, a: (i / 16) * TAU, r0: 0.15, r1: i % 2 ? 0.9 : 1.5, size: i % 2 ? 0.05 : 0.08, color: i % 2 ? P.accent.w : P.metal, life: 0.7, additive: true }));
      for (let i = 0; i < 3; i++)
        E.add(particle(c.board, { draw: D.diamond, update: still, x: c.to.x, y: c.to.y, r0: 0.08, r1: 0.55 + i * 0.3, size: 0.05, color: i === 1 ? P.accent.w : P.metal, life: 0.6, delay: i * 0.07 }));
      glints(E, c, n(8, c.intensity), [P.metalHi, P.accent.w], { size: 0.1, drag: 2 });
    },
  };

  const END_FX = {
    confetti(E, c) {
      const P = pal(c);
      const count = n(160, c.intensity);
      for (let i = 0; i < count; i++)
        E.add(particle(c.board, { draw: D.confetti, x: rand(0, 8), y: rand(-1.5, 0), vx: rand(-1.2, 1.2), vy: rand(1, 4), g: 2.2, drag: 0.9, vr: rand(-6, 6), rot: rand(0, TAU), flip: rand(4, 12), size: rand(0.14, 0.24), color: pick(P.confetti), life: rand(2.6, 3.6), delay: rand(0, 0.8) }));
    },
    fireworks(E, c) {
      const P = pal(c);
      const bursts = n(6, c.intensity);
      for (let b = 0; b < bursts; b++) {
        const x = rand(1, 7);
        const y = rand(1, 4.5);
        const delay = b * 0.35 + rand(0, 0.2);
        const color = P.fireworks[b % P.fireworks.length];
        E.add(particle(c.board, { draw: D.spark, x, y: 8.5, vx: 0, vy: -(8.5 - y) / 0.45, size: 0.07, len: 0.8, color: P.metalHi, life: 0.45, delay, additive: true, update(p, dt) { p.y += p.vy * dt; } }));
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * TAU + rand(-0.05, 0.05);
          const s = rand(3, 4.4);
          E.add(particle(c.board, { draw: D.spark, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, drag: 1.4, g: 1.6, size: 0.06, len: 0.45, color: i % 5 ? color : P.metalHi, life: rand(1, 1.4), delay: delay + 0.45, additive: true }));
        }
        for (let i = 0; i < 18; i++) {
          const v = burst(0.8, 2.8);
          E.add(particle(c.board, { draw: D.star, x, y, vx: v.vx, vy: v.vy, drag: 1.2, g: 1.2, size: rand(0.07, 0.12), color: P.metalHi, phase: rand(0, TAU), life: rand(1.1, 1.7), delay: delay + 0.5, additive: true }));
        }
        E.add(particle(c.board, { draw: D.glow, update: still, x, y, size: 1.8, color, life: 0.6, alpha: 0.9, delay: delay + 0.45, additive: true }));
      }
    },
    // Faceted gems tumble down the board.
    gemrain(E, c) {
      const P = pal(c);
      const count = n(70, c.intensity);
      for (let i = 0; i < count; i++)
        E.add(particle(c.board, { draw: D.poly, pts: jit(GEM, 0.06), facet: true, x: rand(0, 8), y: rand(-1.5, -0.2), vx: rand(-0.4, 0.4), vy: rand(2, 4), g: 3, drag: 0.6, vr: rand(-4, 4), rot: rand(0, TAU), flip: rand(2, 5), size: rand(0.16, 0.28), color: pick(P.gems), shine: P.metalHi, edge: P.metal, life: rand(2.4, 3.2), delay: rand(0, 1.2) }));
      for (let i = 0; i < n(30, c.intensity); i++)
        E.add(particle(c.board, { draw: D.star, update: still, x: rand(0.3, 7.7), y: rand(0.3, 7.7), size: rand(0.08, 0.14), color: pick([P.metalHi, P.metal]), phase: rand(0, TAU), life: rand(0.6, 1), delay: rand(0.3, 2.4), additive: true }));
    },
    // Shooting stars streak across a twinkling sky.
    shootingstars(E, c) {
      const P = pal(c);
      const count = n(9, c.intensity);
      for (let i = 0; i < count; i++) {
        const ax = rand(-1, 6);
        const ay = rand(-1, 3);
        const L = rand(3, 5);
        E.add(particle(c.board, { draw: D.comet, update: still, ax, ay, bx: ax + L, by: ay + L * 0.75, size: rand(0.07, 0.12), color: pick(P.stars), life: 0.9, delay: i * 0.28 + rand(0, 0.15), additive: true }));
      }
      for (let i = 0; i < n(50, c.intensity); i++)
        E.add(particle(c.board, { draw: D.star, update: still, x: rand(0.2, 7.8), y: rand(0.2, 7.8), size: rand(0.06, 0.13), color: pick(P.stars), phase: rand(0, TAU), life: rand(1, 1.6), delay: rand(0, 2.4), additive: true }));
    },
    // Gold leaf flutters down with glitter.
    goldrain(E, c) {
      const P = pal(c);
      const count = n(90, c.intensity);
      for (let i = 0; i < count; i++)
        E.add(particle(c.board, { draw: D.poly, pts: jit(LEAF, 0.14), x: rand(0, 8), y: rand(-1.5, 0), vx: rand(-0.3, 0.3), vy: rand(0.6, 1.6), g: 0.9, drag: 0.8, sway: 1, swayF: rand(2, 4), phase: rand(0, TAU), vr: rand(-3, 3), rot: rand(0, TAU), flip: rand(3, 8), size: rand(0.14, 0.24), color: i % 4 ? P.metal : P.accent.w, shine: P.metalHi, life: rand(3, 3.8), delay: rand(0, 1) }));
      for (let i = 0; i < n(30, c.intensity); i++)
        E.add(particle(c.board, { draw: D.star, update: still, x: rand(0.3, 7.7), y: rand(0.3, 7.7), size: rand(0.07, 0.12), color: P.metalHi, phase: rand(0, TAU), life: rand(0.6, 1), delay: rand(0.3, 3), additive: true }));
    },
    // Rose petals drift down from above.
    petalshower(E, c) {
      const P = pal(c);
      const count = n(110, c.intensity);
      for (let i = 0; i < count; i++)
        E.add(particle(c.board, { draw: D.petal, x: rand(-0.5, 8.5), y: rand(-1.5, 0), vx: rand(-0.2, 0.5), vy: rand(0.7, 1.6), g: 0.5, drag: 0.6, sway: 1.2, swayF: rand(1.8, 3.2), phase: rand(0, TAU), rot: rand(0, TAU), vr: rand(-2, 2), flip: rand(2, 5), size: rand(0.16, 0.26), color: pick(P.petals), color2: P.metal, life: rand(3.2, 4), delay: rand(0, 1.2) }));
    },
    // Champagne: bubbles rise past a slow gold sunburst.
    champagne(E, c) {
      const P = pal(c);
      for (let i = 0; i < 20; i++)
        E.add(particle(c.board, { draw: D.ray, update: still, x: 4, y: 4, a: (i / 20) * TAU, r0: 0.6, r1: i % 2 ? 3.5 : 5.2, size: i % 2 ? 0.12 : 0.2, color: i % 2 ? P.accent.w : P.metal, alpha: 0.45, life: 1.6, additive: true }));
      const count = n(90, c.intensity);
      for (let i = 0; i < count; i++)
        E.add(particle(c.board, { draw: D.bubble, x: rand(0.2, 7.8), y: rand(8, 9), vx: 0, vy: rand(-3.2, -1.6), sway: 0.6, swayF: rand(4, 8), phase: rand(0, TAU), size: rand(0.04, 0.1), color: pick([P.metalHi, P.accent.w, P.metal]), life: rand(2.2, 3), delay: rand(0, 1.4) }));
      for (let i = 0; i < n(26, c.intensity); i++)
        E.add(particle(c.board, { draw: D.star, update: still, x: rand(0.3, 7.7), y: rand(0.3, 7.7), size: rand(0.07, 0.12), color: P.metalHi, phase: rand(0, TAU), life: rand(0.6, 1), delay: rand(0.2, 2.6), additive: true }));
    },
  };

  SC.EffectsEngine = Engine;
  SC.MOVE_FX = MOVE_FX;
  SC.CAPTURE_FX = CAPTURE_FX;
  SC.END_FX = END_FX;
})(typeof window !== 'undefined' ? window : globalThis);
