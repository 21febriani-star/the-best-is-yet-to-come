/* ============================================================
   WHISPERS OF A NEW YEAR — 2027
   Procedural night world: flowing aurora curtains, twinkling
   starfield, enchanted lake reflections, fireflies, magical
   motes, wish shooting star and grand fireworks choreography.
   ============================================================ */
(function () {
  'use strict';

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  class WhisperScene {
    constructor() {
      this.auroraCanvas = document.getElementById('auroraCanvas');
      this.starCanvas = document.getElementById('starCanvas');
      this.fxCanvas = document.getElementById('fxCanvas');
      this.lakeCanvas = document.getElementById('lakeCanvas');
      this.fireworksCanvas = document.getElementById('fireworksCanvas');

      const getCtx = (canvas) => {
        try {
          return canvas ? canvas.getContext('2d', { alpha: true }) : null;
        } catch (e) {
          return null;
        }
      };
      this.actx = getCtx(this.auroraCanvas);
      this.sctx = getCtx(this.starCanvas);
      this.fctx = getCtx(this.fxCanvas);
      this.lctx = getCtx(this.lakeCanvas);
      this.wctx = getCtx(this.fireworksCanvas);

      this.w = 0; this.h = 0;
      this.horizon = 0;
      this.lakeTop = 0;
      this.time = 0;
      this.last = 0;
      this.running = false;

      // Animated atmospheric levels
      this.aurora = 0;
      this.targetAurora = 0;
      this.starReveal = 0;
      this.targetStarReveal = 0;
      this.celebrate = 0;
      this.targetCelebrate = 0;
      this.moonLight = 0;

      this.stars = [];
      this.motes = [];
      this.fireflies = [];
      this.bursts = [];
      this.rings = [];
      this.shootingStars = [];
      this.wishStar = null;
      this.nextShooting = 5;
      this.fireworks = new window.GrandFireworks();
      this.moonX = 0.76;
      this.moonY = 0.2;

      this.buildTextures();
      this.resize();
      window.addEventListener('resize', () => this.resize(), { passive: true });
      window.addEventListener('orientationchange', () => this.resize(), { passive: true });
    }

    /* ---------------- SETUP ---------------- */

    buildTextures() {
      // Pre-render vertical gradient curtains once; columns are cheap drawImage calls.
      const palettes = [
        [[0, '#06b862', 0], [0.28, '#14d876', 0.18], [0.65, '#2af08c', 0.62], [0.88, '#5cffa0', 0.88], [1, '#2af08c', 0]],
        [[0, '#05ada8', 0], [0.28, '#12d0c6', 0.16], [0.66, '#28e8dc', 0.56], [0.88, '#68f7ed', 0.82], [1, '#28e8dc', 0]],
        [[0, '#5b28c4', 0], [0.3, '#743cdb', 0.14], [0.68, '#9a5af5', 0.48], [0.88, '#bc86ff', 0.72], [1, '#9a5af5', 0]],
        [[0, '#9440cc', 0], [0.3, '#ad5cde', 0.12], [0.68, '#ca84f5', 0.44], [0.88, '#e0aeff', 0.68], [1, '#ca84f5', 0]],
        [[0, '#cf428e', 0], [0.32, '#ec5faa', 0.12], [0.7, '#ff82c0', 0.44], [0.88, '#ffacd5', 0.68], [1, '#ff82c0', 0]],
        [[0, '#10c580', 0], [0.28, '#28cbb4', 0.16], [0.66, '#5892e4', 0.42], [0.88, '#9a7cee', 0.66], [1, '#28cbb4', 0]]
      ];
      this.textures = palettes.map((stops) => {
        const c = document.createElement('canvas');
        c.width = 8; c.height = 256;
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        stops.forEach(([pos, color]) => g.addColorStop(pos, color));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 8, 256);
        return c;
      }).filter(Boolean);

      // Ribbon definitions: each flows with its own natural rhythm
      this.ribbons = [
        { tex: 0, base: 0.78, height: 0.48, alpha: 0.52, lobes: 1.5, lobeP: 0.2, f1: 0.0042, f2: 0.0091, f3: 0.0021, a1: 0.055, a2: 0.024, a3: 0.038, s1: 0.19, s2: 0.12, p: 0.4, fold: 0.085 },
        { tex: 1, base: 0.86, height: 0.42, alpha: 0.44, lobes: 1.9, lobeP: 2.0, f1: 0.0055, f2: 0.011, f3: 0.0018, a1: 0.048, a2: 0.02, a3: 0.042, s1: 0.15, s2: 0.18, p: 2.1, fold: 0.11 },
        { tex: 2, base: 0.68, height: 0.5, alpha: 0.24, lobes: 1.3, lobeP: 3.5, f1: 0.0035, f2: 0.0078, f3: 0.0026, a1: 0.06, a2: 0.028, a3: 0.03, s1: 0.13, s2: 0.1, p: 3.7, fold: 0.075 },
        { tex: 3, base: 0.92, height: 0.38, alpha: 0.25, lobes: 1.6, lobeP: 4.9, f1: 0.0062, f2: 0.013, f3: 0.0022, a1: 0.042, a2: 0.022, a3: 0.034, s1: 0.21, s2: 0.14, p: 5.2, fold: 0.095 },
        { tex: 4, base: 0.62, height: 0.36, alpha: 0.24, lobes: 2.2, lobeP: 1.2, f1: 0.0048, f2: 0.0102, f3: 0.003, a1: 0.05, a2: 0.018, a3: 0.028, s1: 0.17, s2: 0.11, p: 1.3, fold: 0.105 },
        { tex: 5, base: 0.98, height: 0.46, alpha: 0.28, lobes: 1.4, lobeP: 5.6, f1: 0.0039, f2: 0.0086, f3: 0.0015, a1: 0.056, a2: 0.026, a3: 0.04, s1: 0.12, s2: 0.16, p: 4.6, fold: 0.082 }
      ];
    }

    resize() {
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.horizon = Math.round(this.h * 0.7);
      this.lakeTop = Math.round(this.h * 0.69);
      const moonEl = document.getElementById('moon');
      if (moonEl) {
        const r = moonEl.getBoundingClientRect();
        if (r.width) {
          this.moonX = (r.left + r.width / 2) / this.w;
          this.moonY = (r.top + r.height / 2) / this.h;
        }
      }

      // Aurora is intentionally low-res and softly scaled up for silky, cheap motion.
      const aScale = Math.min(0.55, 720 / Math.max(this.w, 1));
      this.aw = Math.max(160, Math.round(this.w * aScale));
      this.ah = Math.max(120, Math.round(this.h * aScale));
      this.auroraCanvas.width = this.aw;
      this.auroraCanvas.height = this.ah;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const size = (canvas, ctx) => {
        if (!canvas || !ctx) return;
        canvas.width = Math.round(this.w * dpr);
        canvas.height = Math.round(this.h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      size(this.starCanvas, this.sctx);
      size(this.fxCanvas, this.fctx);
      size(this.lakeCanvas, this.lctx);
      size(this.fireworksCanvas, this.wctx);
      this.fireworks.resize(this.w, this.h, this.horizon, this.lakeTop);

      this.populate();
    }

    populate() {
      const isSmall = this.w < 700;
      const rm = reduced();
      const starCount = rm ? 260 : (isSmall ? 480 : 900);
      const starColors = ['#ffffff', '#e6f2ff', '#cce6ff', '#fff3d6', '#e5d6ff', '#b8f5e6'];
      this.stars = [];
      for (let i = 0; i < starCount; i++) {
        const bright = Math.random() < 0.045;
        this.stars.push({
          x: Math.random() * this.w,
          y: Math.random() * this.horizon * 0.99,
          r: bright ? rand(1.1, 1.9) : rand(0.35, 1.15),
          a: bright ? rand(0.65, 1) : rand(0.25, 0.85),
          speed: rand(0.5, 2.3),
          phase: rand(0, Math.PI * 2),
          delay: Math.random() * 0.75,
          color: starColors[Math.floor(Math.random() * starColors.length)],
          bright: bright
        });
      }

      this.motes = [];
      const moteCount = rm ? 22 : (isSmall ? 38 : 70);
      for (let i = 0; i < moteCount; i++) {
        this.motes.push({
          x: Math.random() * this.w,
          y: rand(this.h * 0.16, this.h * 0.96),
          r: rand(0.7, 2.3),
          vx: rand(-7, 7),
          vy: rand(-11, -2),
          phase: rand(0, Math.PI * 2),
          speed: rand(0.6, 1.8),
          color: ['#9ffbe1', '#ffe6b0', '#d9c2ff', '#c9f0ff'][Math.floor(Math.random() * 4)]
        });
      }

      this.fireflies = [];
      const ffCount = rm ? 8 : (isSmall ? 14 : 22);
      for (let i = 0; i < ffCount; i++) {
        this.fireflies.push({
          x: Math.random() * this.w,
          y: rand(this.h * 0.78, this.h * 0.98),
          r: rand(1.2, 2.6),
          phase: rand(0, Math.PI * 2),
          drift: rand(0.3, 0.8),
          range: rand(18, 55),
          baseX: 0
        });
        this.fireflies[i].baseX = this.fireflies[i].x;
      }
    }

    /* ---------------- PUBLIC CONTROLS ---------------- */

    start() {
      if (this.running) return;
      this.running = true;
      this.last = performance.now();
      const tick = (now) => {
        if (!this.running) return;
        requestAnimationFrame(tick);
        const dt = Math.min((now - this.last) / 1000, 0.05);
        this.last = now;
        if (document.hidden) return;
        this.time += dt;
        try {
          this.update(dt, now);
          this.render();
        } catch (e) {
          // Stop the canvas loop on a persistent rendering error rather than
          // spamming failures; the CSS night sky and all interactions remain.
          this.running = false;
          if (window.console && console.warn) console.warn('Animation stopped gracefully.', e);
        }
      };
      requestAnimationFrame(tick);
    }

    setAtmosphere(opts) {
      if ('aurora' in opts) {
        this.targetAurora = opts.aurora;
        document.documentElement.style.setProperty('--aurora-glow', String(clamp(opts.aurora / 1.2, 0, 1)));
      }
      if ('stars' in opts) this.targetStarReveal = opts.stars;
      if ('celebrate' in opts) {
        this.targetCelebrate = opts.celebrate;
        document.documentElement.style.setProperty('--celebrate', String(clamp(opts.celebrate, 0, 1)));
      }
      if ('moon' in opts) {
        this.moonLight = opts.moon;
        document.documentElement.style.setProperty('--moon-light', String(opts.moon));
      }
    }

    startCelebration() {
      this.fireworks.start();
    }

    stopCelebration() {
      this.fireworks.stop();
    }

    burstAt(x, y, color) {
      this.rings.push({ x, y, r: 6, max: clamp(this.w * 0.14, 70, 160), life: 1.1, maxLife: 1.1, color: color || '#8cfbd3' });
      const count = reduced() ? 16 : 68;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rand(-0.15, 0.15);
        const sp = rand(35, 220);
        this.bursts.push({
          x, y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          r: rand(0.8, 2.6),
          life: rand(0.7, 1.55),
          maxLife: 1.55,
          color: Math.random() < 0.35 ? '#ffffff' : (color || '#8cfbd3')
        });
      }
    }

    launchWish(onDone) {
      if (this.wishStar) return;
      const startX = this.w * 0.5;
      const startY = this.h * 0.56;
      const endX = clamp(this.w * (this.moonX + 0.12), this.w * 0.58, this.w * 0.94);
      const endY = this.h * 0.06;
      this.wishStar = {
        t: 0,
        dur: reduced() ? 1.2 : 3.0,
        sx: startX, sy: startY,
        cx: lerp(startX, endX, 0.42) - this.w * 0.12,
        cy: lerp(startY, endY, 0.35) - this.h * 0.14,
        ex: endX, ey: endY,
        trail: [],
        done: false,
        onDone: onDone || null
      };
    }

    /* ---------------- UPDATE ---------------- */

    update(dt, now) {
      const rm = reduced();
      const k = rm ? 0.18 : 1;
      this.aurora = lerp(this.aurora, this.targetAurora, Math.min(1, dt * 1.1));
      this.starReveal = lerp(this.starReveal, this.targetStarReveal, Math.min(1, dt * 0.85));
      this.celebrate = lerp(this.celebrate, this.targetCelebrate, Math.min(1, dt * 0.9));

      // Ambient motes
      for (const m of this.motes) {
        m.x += m.vx * dt * k;
        m.y += m.vy * dt * k;
        if (m.y < this.h * 0.08) { m.y = this.h * 0.98; m.x = Math.random() * this.w; }
        if (m.x < -20) m.x = this.w + 20;
        if (m.x > this.w + 20) m.x = -20;
      }

      // Fireflies wander gently
      for (const f of this.fireflies) {
        f.x = f.baseX + Math.sin(this.time * f.drift + f.phase) * f.range;
        f.y += Math.cos(this.time * f.drift * 0.8 + f.phase) * 3.5 * dt * k;
        if (f.y < this.h * 0.75) f.y = this.h * 0.75;
        if (f.y > this.h * 0.99) f.y = this.h * 0.99;
      }

      // Orb burst particles
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const p = this.bursts[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.28, dt);
        p.vy *= Math.pow(0.28, dt);
        p.vy += 18 * dt;
        p.life -= dt;
        if (p.life <= 0) this.bursts.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        r.r = lerp(r.max, 6, r.life / r.maxLife);
        if (r.life <= 0) this.rings.splice(i, 1);
      }

      // Occasional natural shooting stars
      if (!rm && this.starReveal > 0.7) {
        this.nextShooting -= dt;
        if (this.nextShooting <= 0) {
          this.nextShooting = rand(6, 13);
          const fromLeft = Math.random() < 0.5;
          this.shootingStars.push({
            x: fromLeft ? rand(0, this.w * 0.55) : rand(this.w * 0.45, this.w),
            y: rand(this.h * 0.04, this.h * 0.26),
            vx: (fromLeft ? 1 : -1) * rand(260, 430),
            vy: rand(90, 170),
            life: 0,
            dur: rand(0.85, 1.35)
          });
        }
      }
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const s = this.shootingStars[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.life >= s.dur) this.shootingStars.splice(i, 1);
      }

      // User's wish star
      if (this.wishStar) {
        const w = this.wishStar;
        w.t += dt / w.dur;
        const p = clamp(w.t, 0, 1);
        const e = p * p * (3 - 2 * p);
        const inv = 1 - e;
        const x = inv * inv * w.sx + 2 * inv * e * w.cx + e * e * w.ex;
        const y = inv * inv * w.sy + 2 * inv * e * w.cy + e * e * w.ey;
        w.trail.push({ x, y });
        if (w.trail.length > 52) w.trail.shift();
        if (p >= 1) {
          this.burstAt(w.ex, w.ey, '#ffe8b8');
          const cb = w.onDone;
          this.wishStar = null;
          if (cb) cb();
        }
      }

      this.fireworks.update(dt, now);
    }

    /* ---------------- RENDER ---------------- */

    render() {
      this.renderAurora();
      this.renderStars();
      this.renderLake();
      this.renderFx();
      this.renderFireworks();
    }

    renderAurora() {
      const ctx = this.actx;
      if (!ctx) return;
      const w = this.aw, h = this.ah;
      const horizon = h * 0.7;
      ctx.clearRect(0, 0, w, h);
      if (this.aurora < 0.005) return;

      const t = this.time * (reduced() ? 0.18 : 1);
      const intensity = this.aurora * (1 + this.celebrate * 0.45 + this.fireworks.glow * 0.4);
      ctx.globalCompositeOperation = 'lighter';

      // Broad diffuse light behind the curtains
      const cols = ['rgba(60,245,175,', 'rgba(150,110,255,', 'rgba(90,225,235,', 'rgba(255,130,195,'];
      for (let i = 0; i < cols.length; i++) {
        const cx = w * (0.16 + i * 0.23 + Math.sin(t * 0.14 + i * 2) * 0.07);
        const cy = horizon * (0.36 + Math.cos(t * 0.11 + i) * 0.08);
        const rx = w * (0.3 + (i % 2) * 0.04);
        const ry = horizon * 0.4;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        const peak = i === 3 ? 0.042 : 0.055;
        g.addColorStop(0, cols[i] + (peak * intensity).toFixed(3) + ')');
        g.addColorStop(0.55, cols[i] + (peak * 0.32 * intensity).toFixed(3) + ')');
        g.addColorStop(1, cols[i] + '0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const colStep = Math.max(3, Math.round(w / (this.w < 700 ? 95 : 150)));
      for (const r of this.ribbons) {
        const tex = this.textures[r.tex];
        if (!tex) continue;
        for (let x = 0; x < w + colStep; x += colStep) {
          const nx = x / w;
          const wave =
            Math.sin(x * r.f1 + t * r.s1 + r.p) * r.a1 +
            Math.sin(x * r.f2 - t * r.s2 + r.p * 1.7) * r.a2 +
            Math.sin(x * r.f3 + t * 0.1 + r.p * 0.5) * r.a3;
          const baseY = horizon * r.base + wave * h;
          const curH = h * r.height * (0.82 + 0.2 * Math.sin(x * 0.006 + t * 0.26 + r.p));
          const edge = Math.pow(Math.sin(Math.PI * clamp(nx, 0, 1)), 0.55);
          const lobe = 0.14 + 0.86 * Math.pow(0.5 + 0.5 * Math.sin(nx * Math.PI * r.lobes + r.lobeP + t * 0.045), 1.8);
          const envelope = edge * lobe * (0.62 + 0.38 * Math.sin(x * 0.0075 + t * 0.22 + r.p));
          const fold = 0.62 + 0.38 * Math.sin(x * r.fold + t * 0.9 + Math.sin(x * 0.014 + t * 0.35) * 2.2);
          const alpha = clamp(envelope * fold * r.alpha * intensity * 1.32, 0, 0.58);
          if (alpha < 0.008) continue;
          ctx.globalAlpha = alpha;
          ctx.drawImage(tex, 0, 0, 8, 256, x - colStep * 0.35, baseY - curH, colStep * 1.7, curH);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    renderStars() {
      const ctx = this.sctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, this.w, this.h);
      const t = this.time;
      ctx.globalCompositeOperation = 'lighter';
      for (const s of this.stars) {
        const reveal = clamp((this.starReveal - s.delay) / (1 - s.delay), 0, 1);
        if (reveal <= 0.01) continue;
        const twinkle = 0.62 + 0.38 * Math.sin(t * s.speed + s.phase);
        const a = s.a * twinkle * reveal;
        ctx.globalAlpha = a;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.bright && a > 0.45) {
          ctx.globalAlpha = a * 0.35;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 0.6;
          ctx.globalAlpha = a * 0.5;
          const len = s.r * 5;
          ctx.beginPath();
          ctx.moveTo(s.x - len, s.y); ctx.lineTo(s.x + len, s.y);
          ctx.moveTo(s.x, s.y - len); ctx.lineTo(s.x, s.y + len);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // Natural shooting stars
      for (const s of this.shootingStars) {
        const p = s.life / s.dur;
        const a = Math.sin(Math.PI * p);
        const len = 95;
        const mag = Math.hypot(s.vx, s.vy) || 1;
        const tx = s.x - (s.vx / mag) * len;
        const ty = s.y - (s.vy / mag) * len;
        const g = ctx.createLinearGradient(s.x, s.y, tx, ty);
        g.addColorStop(0, 'rgba(255,252,235,' + (0.9 * a).toFixed(3) + ')');
        g.addColorStop(0.35, 'rgba(160,240,235,' + (0.4 * a).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(160,240,235,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,245,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(s.x, s.y, 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    renderLake() {
      const ctx = this.lctx;
      if (!ctx) return;
      const w = this.w, h = this.h - this.lakeTop;
      ctx.clearRect(0, 0, this.w, this.h);
      if (this.aurora < 0.005 && this.fireworks.mode === 'off') return;
      ctx.globalCompositeOperation = 'lighter';

      // Rippled, vertically squashed reflection of the live aurora
      const bands = 46;
      const bandH = h / bands;
      const srcBandH = (this.ah * 0.48) / bands;
      for (let i = 0; i < bands; i++) {
        const sy = Math.max(0, this.ah * 0.68 - i * srcBandH);
        const offset = Math.sin(i * 0.52 + this.time * 1.25 + Math.sin(i * 0.19 + this.time * 0.5) * 1.6) * (2 + i * 0.42);
        ctx.globalAlpha = (0.6 - i / bands * 0.48) * clamp(this.aurora, 0, 1.3);
        ctx.drawImage(this.auroraCanvas, 0, sy, this.aw, srcBandH, offset - 12, this.lakeTop + i * bandH, this.w + 24, bandH + 1.2);
      }

      // Moonlit water ripples
      const mx = this.moonX * this.w;
      ctx.globalAlpha = 1;
      for (let i = 0; i < 22; i++) {
        const y = this.lakeTop + 4 + i * (h / 22);
        const spread = 14 + i * 5.2 + Math.sin(this.time * 1.4 + i) * 6;
        const shift = Math.sin(this.time * 0.9 + i * 0.7) * 14;
        const a = (0.14 - i * 0.0045) * this.moonLight;
        if (a <= 0) continue;
        ctx.fillStyle = 'rgba(255,244,218,' + Math.max(0, a).toFixed(3) + ')';
        ctx.fillRect(mx - spread / 2 + shift, y, spread, 1 + (i % 3 === 0 ? 0.8 : 0));
      }

      // Grand firework reflections shimmering on the water
      this.fireworks.renderLake(ctx, this.time);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    renderFx() {
      const ctx = this.fctx;
      if (!ctx) return;
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.globalCompositeOperation = 'lighter';

      // Floating magical particles
      for (const m of this.motes) {
        const a = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(this.time * m.speed + m.phase));
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 4);
        g.addColorStop(0, this.hexToRgba(m.color, a));
        g.addColorStop(0.35, this.hexToRgba(m.color, a * 0.35));
        g.addColorStop(1, this.hexToRgba(m.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 4, 0, Math.PI * 2); ctx.fill();
      }

      // Warm fireflies near the shore
      for (const f of this.fireflies) {
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(this.time * 2.1 + f.phase), 2);
        const a = 0.18 + pulse * 0.7;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 7);
        g.addColorStop(0, 'rgba(255,248,200,' + a.toFixed(3) + ')');
        g.addColorStop(0.25, 'rgba(255,210,120,' + (a * 0.42).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,252,225,' + a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.65, 0, Math.PI * 2); ctx.fill();
      }

      // Expanding luminous rings from clicked orbs
      for (const r of this.rings) {
        const a = clamp(r.life / r.maxLife, 0, 1);
        ctx.strokeStyle = this.hexToRgba(r.color, 0.6 * a);
        ctx.lineWidth = 2 * a + 0.4;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = this.hexToRgba('#ffffff', 0.25 * a);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r * 0.68, 0, Math.PI * 2); ctx.stroke();
      }

      // Orb burst particles
      for (const p of this.bursts) {
        const a = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.4 + a * 0.6), 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a * 0.25;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // The visitor's wish becoming a shooting star
      if (this.wishStar) {
        const w = this.wishStar;
        const tr = w.trail;
        if (tr.length > 1) {
          for (let i = 1; i < tr.length; i++) {
            const p = i / tr.length;
            ctx.strokeStyle = 'rgba(255,236,190,' + (p * 0.75).toFixed(3) + ')';
            ctx.lineWidth = 0.6 + p * 3.2;
            ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
            ctx.strokeStyle = 'rgba(130,245,220,' + (p * 0.4).toFixed(3) + ')';
            ctx.lineWidth = 0.4 + p * 6;
            ctx.stroke();
          }
          // Sparkles trailing behind
          for (let i = 0; i < tr.length; i += 3) {
            const pt = tr[i];
            const p = i / tr.length;
            const sx = pt.x + Math.sin(this.time * 9 + i) * 5;
            const sy = pt.y + Math.cos(this.time * 8 + i) * 5;
            ctx.fillStyle = 'rgba(255,250,230,' + (p * 0.65).toFixed(3) + ')';
            ctx.beginPath(); ctx.arc(sx, sy, 0.7 + p * 1.4, 0, Math.PI * 2); ctx.fill();
          }
        }
        const head = tr[tr.length - 1] || { x: w.sx, y: w.sy };
        const g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 26);
        g.addColorStop(0, 'rgba(255,255,245,1)');
        g.addColorStop(0.22, 'rgba(255,235,180,0.75)');
        g.addColorStop(0.55, 'rgba(120,245,220,0.28)');
        g.addColorStop(1, 'rgba(120,245,220,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(head.x, head.y, 26, 0, Math.PI * 2); ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
    }

    renderFireworks() {
      if (this.wctx) this.fireworks.renderSky(this.wctx, this.time);
    }

    hexToRgba(hex, a) {
      if (!hex || hex[0] !== '#') return 'rgba(255,255,255,' + a + ')';
      const n = parseInt(hex.slice(1), 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + clamp(a, 0, 1).toFixed(3) + ')';
    }
  }

  window.WhisperScene = WhisperScene;
})();
