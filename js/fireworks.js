/* ============================================================
   WHISPERS OF A NEW YEAR — 2027
   Grand Fireworks Spectacle
   Cinematic, staged midnight celebration: giant chrysanthemums,
   peonies, golden willows, tilted rings, multi-stage crossettes,
   glittering starbursts, giant hearts and mega finale shells.
   Optimized with pre-rendered glow sprites and particle caps.
   ============================================================ */
(function () {
  'use strict';

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PALETTES = {
    gold:      ['#ffe28a', '#ffd166', '#fff5d1', '#ffae42'],
    champagne: ['#fff9e8', '#ffe8b8', '#ffffff', '#f4d79b'],
    pink:      ['#ff5ea8', '#ff8ec9', '#ffc7e4', '#ff3d94'],
    violet:    ['#b56bff', '#d8a6ff', '#8a4dff', '#f0d4ff'],
    blue:      ['#4da8ff', '#86d4ff', '#2e7bff', '#d2eaff'],
    turquoise: ['#4ef5e2', '#8cfff2', '#1fd6c8', '#d4fffa'],
    emerald:   ['#42f59b', '#8bffbf', '#1ed97b', '#d8ffe9'],
    multi:     ['#ffd98a', '#ff6eb8', '#70e9ff', '#c69bff', '#5ef5b0']
  };
  const PALETTE_NAMES = Object.keys(PALETTES);
  const COLORFUL = ['pink', 'violet', 'blue', 'turquoise', 'emerald', 'gold'];
  const ALL_TYPES = ['chrysanthemum', 'peony', 'willow', 'ring', 'multistage', 'starburst'];

  class GrandFireworks {
    constructor() {
      this.w = window.innerWidth;
      this.h = window.innerHeight;
      this.horizon = this.h * 0.7;
      this.lakeTop = this.h * 0.69;
      this.isSmall = this.w < 700;
      this.sprites = new Map();
      this.rgbCache = new Map();

      this.rockets = [];
      this.pendingRockets = [];
      this.pendingBursts = [];
      this.particles = [];
      this.embers = [];
      this.flashes = [];

      this.mode = 'off'; // off | grand | gentle | static
      this.showTime = 0;
      this.nextVolley = 0;
      this.clock = 0;
      this.glow = 0;
      this.glowColor = [255, 220, 165];
      this.heartShown = false;
      this.megaShown = false;
      this.cssTick = 0;
      this.maxParticles = this.isSmall ? 1200 : 2600;
    }

    resize(w, h, horizon, lakeTop) {
      this.w = w;
      this.h = h;
      this.horizon = horizon;
      this.lakeTop = lakeTop;
      this.isSmall = w < 700;
      this.maxParticles = this.isSmall ? 1200 : 2600;
    }

    scale() { return clamp(Math.min(this.w, this.h) / 900, 0.55, 1.35); }

    density() { return this.isSmall ? 0.52 : 1; }

    /* ---------------- PRE-RENDERED GLOW SPRITES ---------------- */

    sprite(hex) {
      let c = this.sprites.get(hex);
      if (c) return c;
      c = document.createElement('canvas');
      c.width = c.height = 40;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(20, 20, 0, 20, 20, 20);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.18, hex);
      g.addColorStop(0.48, this.hexToRgba(hex, 0.42));
      g.addColorStop(1, this.hexToRgba(hex, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 40, 40);
      this.sprites.set(hex, c);
      return c;
    }

    /* ---------------- PUBLIC CONTROLS ---------------- */

    start() {
      this.stop();
      this.mode = reduced() ? 'static' : 'grand';
      this.showTime = 0;
      this.nextVolley = 0;
      this.heartShown = false;
      this.megaShown = false;
      if (this.mode === 'static') {
        this.setCssGlow(0.08, [255, 220, 170]);
        return;
      }
      // Opening elegant pair so the sky is never empty
      this.salvo(2, { scaleRange: [0.14, 0.18], paletteKeys: ['gold', 'champagne'], types: ['chrysanthemum', 'peony'] });
      this.nextVolley = 0.85;
    }

    stop() {
      if (window.WhisperAudio && window.WhisperAudio.stopFireworks) window.WhisperAudio.stopFireworks();
      this.mode = 'off';
      this.rockets.length = 0;
      this.pendingRockets.length = 0;
      this.pendingBursts.length = 0;
      this.particles.length = 0;
      this.embers.length = 0;
      this.flashes.length = 0;
      this.glow = 0;
      this.setCssGlow(0, [255, 220, 170]);
    }

    /* ---------------- STAGED CHOREOGRAPHY ---------------- */

    salvo(count, cfg) {
      const width = this.w;
      for (let i = 0; i < count; i++) {
        // Stratified horizontal spread across the entire horizon
        const band = (i + rand(0.15, 0.85)) / count;
        const x = clamp(width * (0.05 + band * 0.9), width * 0.04, width * 0.96);
        const opts = {
          x,
          ey: rand(cfg.heightRange ? cfg.heightRange[0] : 0.09, cfg.heightRange ? cfg.heightRange[1] : 0.44) * this.h,
          scale: rand(cfg.scaleRange[0], cfg.scaleRange[1]),
          palette: PALETTES[cfg.paletteKeys ? pick(cfg.paletteKeys) : pick(PALETTE_NAMES)],
          type: cfg.types ? pick(cfg.types) : pick(ALL_TYPES),
          mega: Boolean(cfg.mega)
        };
        const delay = i * rand(0.04, 0.14);
        if (delay < 0.02) this.launchRocket(opts);
        else this.pendingRockets.push({ delay, opts });
      }
    }

    launchRocket(opts) {
      if (this.rockets.length > 26) return;
      const sx = opts.x !== undefined ? opts.x : rand(this.w * 0.05, this.w * 0.95);
      const ex = clamp(sx + rand(-this.w * 0.055, this.w * 0.055), this.w * 0.04, this.w * 0.96);
      const ey = opts.ey !== undefined ? opts.ey : rand(this.h * 0.08, this.h * 0.44);
      const dist = this.horizon - ey;
      const rocket = {
        sx, sy: this.horizon + 14, ex, ey,
        t: 0,
        dur: clamp(0.5 + dist / 1150, 0.55, 1.05),
        trail: [],
        sparkTick: 0,
        palette: opts.palette || PALETTES.gold,
        type: opts.type || 'chrysanthemum',
        scale: opts.scale || 0.2,
        mega: Boolean(opts.mega)
      };
      this.rockets.push(rocket);

      // Synchronized ascending whoosh (with occasional pre-burst whistle)
      if (window.WhisperAudio) {
        const isLarge = rocket.scale >= 0.26 || rocket.mega || rocket.type === 'heart';
        window.WhisperAudio.playRocketLaunch({
          dur: rocket.dur,
          size: rocket.scale,
          pan: clamp((sx / this.w) * 2 - 1, -0.85, 0.85),
          whistle: rocket.mega || rocket.type === 'heart' || (isLarge && Math.random() < 0.32),
          whistlePitch: rand(1150, 1650)
        });
      }
    }

    schedule() {
      const t = this.showTime;
      if (t < 2.6) {
        // 1. Anticipation: a few elegant, generous gold shells
        this.salvo(1 + (t > 1.2 ? 1 : 0), {
          scaleRange: [0.16, 0.21],
          heightRange: [0.16, 0.36],
          paletteKeys: ['gold', 'champagne'],
          types: ['chrysanthemum', 'peony', 'willow']
        });
        this.nextVolley = this.showTime + rand(0.7, 0.85);
      } else if (t < 8.2) {
        // 2. Building: overlapping colourful salvos
        this.salvo(2 + Math.floor(rand(0, 2)), {
          scaleRange: [0.19, 0.27],
          heightRange: [0.1, 0.42],
          paletteKeys: COLORFUL,
          types: ['chrysanthemum', 'peony', 'ring', 'willow', 'starburst']
        });
        this.nextVolley = this.showTime + rand(0.62, 0.82);
      } else if (t < 15.5) {
        // 3. Climax: overlapping huge bursts across the whole sky
        this.salvo(3 + Math.floor(rand(0, 3)), {
          scaleRange: [0.24, 0.34],
          heightRange: [0.07, 0.45],
          paletteKeys: PALETTE_NAMES,
          types: ALL_TYPES.concat(['heart'])
        });
        if (!this.heartShown && t > 10.2) {
          this.launchRocket({
            x: this.w * 0.5 + rand(-this.w * 0.08, this.w * 0.08),
            ey: this.h * 0.28,
            scale: 0.24,
            palette: PALETTES.pink,
            type: 'heart'
          });
          this.heartShown = true;
        }
        this.nextVolley = this.showTime + rand(0.55, 0.78);
      } else if (t < 20.5) {
        // 4. Massive golden & multicoloured finale volley
        this.salvo(5 + Math.floor(rand(0, 3)), {
          scaleRange: [0.26, 0.38],
          heightRange: [0.06, 0.46],
          paletteKeys: PALETTE_NAMES,
          types: ALL_TYPES.concat(['mega', 'heart']),
          mega: t > 17.2
        });
        if (!this.megaShown && t > 17.4) {
          this.pendingRockets.push({
            delay: 0.45,
            opts: {
              x: this.w * 0.5,
              ey: this.h * 0.25,
              scale: 0.42,
              palette: PALETTES.gold,
              type: 'mega',
              mega: true
            }
          });
          this.megaShown = true;
        }
        this.nextVolley = this.showTime + rand(0.85, 1.12);
      } else {
        // 5. Gentle, continuous celebration in the background
        this.mode = 'gentle';
        this.salvo(1 + (Math.random() < 0.45 ? 1 : 0), {
          scaleRange: [0.17, 0.26],
          heightRange: [0.1, 0.44],
          paletteKeys: PALETTE_NAMES,
          types: ALL_TYPES.concat(['heart'])
        });
        this.nextVolley = this.showTime + rand(1.35, 1.95);
      }
    }

    /* ---------------- UPDATE ---------------- */

    update(dt, now) {
      if (this.mode === 'off') return;
      this.clock += dt;

      if (this.mode === 'static') {
        this.glow = 0.08 + 0.035 * Math.sin(this.clock * 0.45);
        this.cssTick += dt;
        if (this.cssTick > 0.25) { this.cssTick = 0; this.setCssGlow(this.glow, [255, 220, 175]); }
        return;
      }

      this.showTime += dt;
      if (this.clock >= this.nextVolley) this.schedule();

      // Keep the sky alive during the main show
      if (this.mode === 'grand' && this.rockets.length === 0 && this.flashes.length === 0 &&
          this.pendingRockets.length === 0 && this.particles.length < 220) {
        this.salvo(2, { scaleRange: [0.2, 0.3], paletteKeys: COLORFUL });
        this.nextVolley = this.showTime + 0.8;
      }

      // Delayed rocket launches
      for (let i = this.pendingRockets.length - 1; i >= 0; i--) {
        const r = this.pendingRockets[i];
        r.delay -= dt;
        if (r.delay <= 0) {
          this.launchRocket(r.opts);
          this.pendingRockets.splice(i, 1);
        }
      }

      // Ascending rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.t += dt;
        const p = clamp(r.t / r.dur, 0, 1);
        // Slight deceleration toward apex
        const e = 1 - Math.pow(1 - p, 1.65);
        r.x = lerp(r.sx, r.ex, e);
        r.y = lerp(r.sy, r.ey, e);
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 20) r.trail.shift();
        r.sparkTick += dt;
        if (r.sparkTick > 0.018) {
          r.sparkTick = 0;
          this.addEmber(r.x + rand(-3, 3), r.y + rand(-3, 3), rand(-18, 18), rand(10, 45), r.palette[0], rand(0.35, 0.75), 0.9);
        }
        if (p >= 1) {
          this.explode(r.ex, r.ey, r);
          this.rockets.splice(i, 1);
        }
      }

      // Delayed secondary bursts (multi-stage / mega)
      for (let i = this.pendingBursts.length - 1; i >= 0; i--) {
        const b = this.pendingBursts[i];
        b.delay -= dt;
        if (b.delay <= 0) {
          this.explode(b.x, b.y, b.opts);
          this.pendingBursts.splice(i, 1);
        }
      }

      // Firework particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.px = p.x; p.py = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const drag = Math.pow(p.drag, dt * 60);
        p.vx *= drag;
        p.vy *= drag;
        p.vy += p.gravity * dt * 60;
        p.life -= dt;
        if (p.glitter && p.life < p.maxLife * 0.5 && Math.random() < dt * 1.4) {
          this.addEmber(p.x, p.y, rand(-12, 12), rand(-8, 22), '#fff4cf', rand(0.4, 0.9), 1.1);
        }
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      // Slowly descending sparkling embers
      for (let i = this.embers.length - 1; i >= 0; i--) {
        const e = this.embers[i];
        e.x += (e.vx + Math.sin(this.clock * 1.6 + e.phase) * 8) * dt;
        e.y += e.vy * dt;
        e.vy += 7 * dt;
        e.vx *= Math.pow(0.45, dt);
        e.life -= dt;
        if (e.life <= 0 || e.y > this.h) this.embers.splice(i, 1);
      }

      // Explosion flashes
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const f = this.flashes[i];
        f.life -= dt;
        f.r += f.grow * dt;
        if (f.life <= 0) this.flashes.splice(i, 1);
      }

      this.updateGlow(dt);
    }

    updateGlow(dt) {
      let target = 0.08;
      let rr = 0, gg = 0, bb = 0, weight = 0;
      for (const f of this.flashes) {
        const p = clamp(f.life / f.maxLife, 0, 1);
        const w = p * p * (f.mega ? 1.1 : 0.7);
        target += w * 0.45;
        rr += f.rgb[0] * w; gg += f.rgb[1] * w; bb += f.rgb[2] * w;
        weight += w;
      }
      target = clamp(target, 0, 0.92);
      // Smooth rise/fall avoids harsh strobing while still illuminating the world
      this.glow = lerp(this.glow, target, Math.min(1, dt * (target > this.glow ? 5 : 2.6)));
      if (weight > 0) {
        const c = [rr / weight, gg / weight, bb / weight];
        this.glowColor = [
          lerp(this.glowColor[0], c[0], Math.min(1, dt * 4)),
          lerp(this.glowColor[1], c[1], Math.min(1, dt * 4)),
          lerp(this.glowColor[2], c[2], Math.min(1, dt * 4))
        ];
      }
      this.cssTick += dt;
      if (this.cssTick > 0.16) {
        this.cssTick = 0;
        this.setCssGlow(this.glow, this.glowColor);
      }
    }

    setCssGlow(level, rgb) {
      const root = document.documentElement.style;
      root.setProperty('--fw-glow', level.toFixed(3));
      root.setProperty('--fw-color', 'rgba(' + Math.round(rgb[0]) + ',' + Math.round(rgb[1]) + ',' + Math.round(rgb[2]) + ',' + (0.16 + level * 0.28).toFixed(3) + ')');
    }

    /* ---------------- PARTICLE CREATION ---------------- */

    addParticle(x, y, vx, vy, color, cfg) {
      if (this.particles.length >= this.maxParticles) return;
      this.particles.push({
        x, y, px: x, py: y,
        vx, vy,
        color,
        size: cfg.size !== undefined ? cfg.size : rand(1.1, 2.2),
        drag: cfg.drag || 0.96,
        gravity: cfg.gravity !== undefined ? cfg.gravity : 38,
        life: cfg.life || rand(1.4, 2.2),
        maxLife: cfg.life || 2.2,
        tail: cfg.tail || 6,
        twinkle: rand(0, Math.PI * 2),
        glitter: Boolean(cfg.glitter),
        glow: cfg.glow !== false,
        pgroup: cfg.pgroup || 0
      });
    }

    addEmber(x, y, vx, vy, color, life, size) {
      if (this.embers.length > (this.isSmall ? 220 : 520)) return;
      this.embers.push({
        x, y, vx, vy, color,
        life, maxLife: life,
        size: size || 1,
        phase: rand(0, Math.PI * 2)
      });
    }

    addFlash(x, y, radius, rgb, mega) {
      if (this.flashes.length >= 10) this.flashes.shift();
      this.flashes.push({
        x, y,
        r: radius * 0.12,
        grow: radius * 2.2,
        life: mega ? 0.95 : 0.62,
        maxLife: mega ? 0.95 : 0.62,
        rgb,
        mega: Boolean(mega)
      });
    }

    explode(x, y, opts) {
      const type = opts.type || 'chrysanthemum';
      const palette = opts.palette || PALETTES.gold;
      const mega = Boolean(opts.mega || type === 'mega');
      const S = this.scale();
      const D = this.density() * (opts.density || 1);
      // Screen-relative radius; mega shells span almost the entire sky
      const radius = opts.scale * this.w * S * (mega ? 1.12 : 1);
      const rgb = this.hexRgb(palette[0]);

      this.addFlash(x, y, radius, rgb, mega);
      // Exact-moment cinematic boom, scaled to shell size and show intensity
      if (window.WhisperAudio) {
        window.WhisperAudio.playFireworkBurst({
          size: opts.scale || 0.2,
          mega,
          type,
          intensity: clamp(this.mode === 'gentle' ? 0.3 : this.showTime / 20, 0, 1),
          pan: clamp((x / this.w) * 2 - 1, -0.85, 0.85)
        });
      }

      if (type === 'mega') {
        this.burstChrysanthemum(x, y, radius * 1.05, PALETTES.gold, 1.15 * D, true);
        this.burstRing(x, y, radius * 0.78, pick(PALETTE_NAMES) === 'gold' ? PALETTES.multi : PALETTES.violet, 0.9 * D, rand(-0.3, 0.3));
        this.burstWillow(x, y, radius * 0.92, PALETTES.champagne, 0.75 * D);
        for (let i = 0; i < 4; i++) {
          this.pendingBursts.push({
            delay: rand(0.45, 0.8),
            x: x + rand(-radius * 0.55, radius * 0.55),
            y: y + rand(-radius * 0.35, radius * 0.35),
            opts: { type: 'peony', scale: rand(0.09, 0.14), palette: PALETTES[pick(COLORFUL)], density: 0.35 }
          });
        }
        return;
      }

      switch (type) {
        case 'chrysanthemum': this.burstChrysanthemum(x, y, radius, palette, D, mega); break;
        case 'peony': this.burstPeony(x, y, radius, palette, D); break;
        case 'willow': this.burstWillow(x, y, radius, PALETTES.gold, D); break;
        case 'ring': this.burstRing(x, y, radius, palette, D, rand(-0.45, 0.45)); break;
        case 'multistage': this.burstMultistage(x, y, radius, palette, D); break;
        case 'starburst': this.burstStarburst(x, y, radius, palette, D); break;
        case 'heart': this.burstHeart(x, y, radius * 0.82, PALETTES.pink, D); break;
      }
    }

    // Velocity needed to reach radius R under exponential drag
    velFor(radius, drag) { return radius * (60 * (1 - drag)); }

    burstChrysanthemum(x, y, R, palette, D, mega) {
      const count = Math.round((mega ? 420 : 290) * D);
      const drag = 0.963;
      const baseV = this.velFor(R, drag);
      for (let i = 0; i < count; i++) {
        const outer = i < count * 0.72;
        const ang = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
        const v = baseV * (outer ? rand(0.82, 1.06) : rand(0.36, 0.66));
        const color = i % 7 === 0 ? '#fff7df' : palette[i % palette.length];
        this.addParticle(x, y, Math.cos(ang) * v, Math.sin(ang) * v, color, {
          size: rand(1.1, 2.4),
          drag,
          gravity: 44,
          life: rand(1.7, 2.7),
          tail: rand(13, 25),
          glitter: i % 9 === 0,
          pgroup: 1
        });
      }
      if (mega) this.burstRing(x, y, R * 0.55, PALETTES.champagne, D * 0.5, 0);
    }

    burstPeony(x, y, R, palette, D) {
      const count = Math.round(300 * D);
      const drag = 0.95;
      const baseV = this.velFor(R, drag);
      const inner = pick(palette);
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rand(-0.035, 0.035);
        const band = i % 3;
        const v = baseV * (band === 0 ? rand(0.9, 1.04) : band === 1 ? rand(0.66, 0.84) : rand(0.35, 0.55));
        const color = band === 2 ? inner : palette[i % palette.length];
        this.addParticle(x, y, Math.cos(ang) * v, Math.sin(ang) * v, color, {
          size: rand(1.3, 2.6),
          drag,
          gravity: 32,
          life: rand(1.35, 2.1),
          tail: rand(4, 9),
          glitter: i % 11 === 0,
          pgroup: 2
        });
      }
    }

    burstWillow(x, y, R, palette, D) {
      const count = Math.round(215 * D);
      const drag = 0.974;
      const baseV = this.velFor(R, drag);
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rand(-0.06, 0.06);
        const v = baseV * rand(0.55, 1.02);
        this.addParticle(x, y, Math.cos(ang) * v, Math.sin(ang) * v - rand(0, 28), palette[i % palette.length], {
          size: rand(1.0, 1.9),
          drag,
          gravity: 86,
          life: rand(2.6, 3.9),
          tail: rand(22, 38),
          glitter: true,
          pgroup: 3
        });
      }
    }

    burstRing(x, y, R, palette, D, tilt) {
      const count = Math.round(190 * D);
      const drag = 0.956;
      const baseV = this.velFor(R, drag);
      const squash = rand(0.58, 0.88);
      const cosT = Math.cos(tilt), sinT = Math.sin(tilt);
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + rand(-0.02, 0.02);
        let ux = Math.cos(ang), uy = Math.sin(ang) * squash;
        const rx = ux * cosT - uy * sinT;
        const ry = ux * sinT + uy * cosT;
        const v = baseV * rand(0.94, 1.06);
        this.addParticle(x, y, rx * v, ry * v, palette[i % palette.length], {
          size: rand(1.4, 2.5),
          drag,
          gravity: 34,
          life: rand(1.5, 2.3),
          tail: rand(7, 13),
          glitter: i % 6 === 0,
          pgroup: 4
        });
      }
      // Luminous inner core
      const core = Math.round(46 * D);
      for (let i = 0; i < core; i++) {
        const ang = rand(0, Math.PI * 2);
        const v = baseV * rand(0.08, 0.3);
        this.addParticle(x, y, Math.cos(ang) * v, Math.sin(ang) * v, '#fff8e2', {
          size: rand(1, 2), drag: 0.94, gravity: 28, life: rand(0.8, 1.5), tail: 4, glow: false
        });
      }
    }

    burstMultistage(x, y, R, palette, D) {
      const comets = Math.round((this.isSmall ? 11 : 18) * D + 6);
      const drag = 0.955;
      const baseV = this.velFor(R * 0.82, drag);
      for (let i = 0; i < comets; i++) {
        const ang = (i / comets) * Math.PI * 2 + rand(-0.07, 0.07);
        const v = baseV * rand(0.78, 1.08);
        this.addParticle(x, y, Math.cos(ang) * v, Math.sin(ang) * v, palette[i % palette.length], {
          size: rand(2.0, 3.0), drag, gravity: 40, life: rand(0.68, 0.88), tail: rand(14, 22), glow: true
        });
        const travel = v * (1 - Math.pow(drag, 42)) / (60 * (1 - drag));
        if (this.pendingBursts.length < 45) this.pendingBursts.push({
          delay: rand(0.65, 0.85),
          x: x + Math.cos(ang) * travel,
          y: y + Math.sin(ang) * travel + 12,
          opts: { type: i % 3 === 0 ? 'ring' : 'peony', scale: rand(0.055, 0.085), palette: i % 2 ? palette : PALETTES.champagne, density: 0.32 }
        });
      }
      // Initial bright heart of the shell
      for (let i = 0; i < Math.round(70 * D); i++) {
        const ang = rand(0, Math.PI * 2);
        const v = baseV * rand(0.05, 0.25);
        this.addParticle(x, y, Math.cos(ang) * v, Math.sin(ang) * v, '#fff6dc', {
          size: rand(1, 2), drag: 0.94, gravity: 30, life: rand(0.9, 1.5), tail: 5
        });
      }
    }

    burstStarburst(x, y, R, palette, D) {
      const points = Math.random() < 0.5 ? 8 : 12;
      const perRay = Math.round(30 * D);
      const drag = 0.958;
      const baseV = this.velFor(R, drag);
      for (let ray = 0; ray < points; ray++) {
        const ang = (ray / points) * Math.PI * 2 - Math.PI / 2;
        const color = palette[ray % palette.length];
        for (let i = 0; i < perRay; i++) {
          const spread = rand(-0.055, 0.055);
          const v = baseV * rand(0.28, 1.08);
          this.addParticle(x, y, Math.cos(ang + spread) * v, Math.sin(ang + spread) * v,
            i % 5 === 0 ? '#ffffff' : color, {
              size: rand(1.1, 2.4), drag, gravity: 36, life: rand(1.3, 2.2),
              tail: rand(8, 18), glitter: i % 4 === 0
            });
        }
      }
      // Crackling glow between the star rays
      for (let i = 0; i < Math.round(70 * D); i++) {
        const ang = rand(0, Math.PI * 2);
        const v = baseV * rand(0.05, 0.45);
        this.addParticle(x, y, Math.cos(ang) * v, Math.sin(ang) * v, '#fff3cf', {
          size: rand(0.9, 1.8), drag: 0.94, gravity: 28, life: rand(0.9, 1.8), tail: 4, glitter: true
        });
      }
    }

    burstHeart(x, y, R, palette, D) {
      // Parametric heart: x = 16 sin³t, y = 13cos t - 5cos2t - 2cos3t - cos4t
      const scale = R / 17;
      const outline = Math.round(220 * D);
      const drag = 0.963;
      for (let i = 0; i < outline; i++) {
        const t = (i / outline) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3) * scale;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
        // Position along the curve with a gentle outward sparkle drift
        const v = rand(8, 42);
        const ang = Math.atan2(hy, hx);
        this.addParticle(x + hx, y + hy, Math.cos(ang) * v, Math.sin(ang) * v + rand(-8, 8),
          palette[i % palette.length], {
            size: rand(1.3, 2.5), drag, gravity: 26, life: rand(1.6, 2.5),
            tail: rand(5, 12), glitter: i % 5 === 0
          });
      }
      // Soft sparkling interior
      const fill = Math.round(130 * D);
      for (let i = 0; i < fill; i++) {
        const t = rand(0, Math.PI * 2);
        const k = Math.sqrt(Math.random());
        const hx = 16 * Math.pow(Math.sin(t), 3) * scale * k;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale * k;
        this.addParticle(x + hx, y + hy, rand(-14, 14), rand(-14, 14),
          i % 3 === 0 ? '#fff4dc' : pick(['#ff7ab8', '#ffb3d9', '#ff4f9a']), {
            size: rand(1, 2), drag: 0.95, gravity: 22, life: rand(1.2, 2.2), tail: 4, glitter: true
          });
      }
      this.addFlash(x, y, R * 0.85, this.hexRgb('#ff77ba'), false);
    }

    /* ---------------- RENDER SKY ---------------- */

    renderSky(ctx, time) {
      ctx.clearRect(0, 0, this.w, this.h);
      if (this.mode === 'off') return;

      if (this.mode === 'static') {
        // Reduced motion: soft, slow luminous glows, no flashing particles
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(this.w * 0.5, this.h * 0.26, 0, this.w * 0.5, this.h * 0.26, this.w * 0.34);
        g.addColorStop(0, 'rgba(255,220,170,0.09)');
        g.addColorStop(0.5, 'rgba(255,160,210,0.04)');
        g.addColorStop(1, 'rgba(255,220,170,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.w, this.h * 0.72);
        ctx.globalCompositeOperation = 'source-over';
        return;
      }

      ctx.globalCompositeOperation = 'lighter';

      // Explosion flashes illuminating the sky
      for (const f of this.flashes) {
        const p = clamp(f.life / f.maxLife, 0, 1);
        const a = p * p * (f.mega ? 0.5 : 0.38);
        if (a < 0.008) continue;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, Math.max(f.r, 1));
        g.addColorStop(0, 'rgba(255,253,240,' + (a * 0.9).toFixed(3) + ')');
        g.addColorStop(0.18, 'rgba(' + f.rgb[0] + ',' + f.rgb[1] + ',' + f.rgb[2] + ',' + a.toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(' + f.rgb[0] + ',' + f.rgb[1] + ',' + f.rgb[2] + ',' + (a * 0.22).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + f.rgb[0] + ',' + f.rgb[1] + ',' + f.rgb[2] + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }

      // Ascending rocket trails
      for (const r of this.rockets) {
        const tr = r.trail;
        for (let i = 1; i < tr.length; i++) {
          const p = i / tr.length;
          ctx.strokeStyle = this.hexToRgba('#ffe7ad', p * 0.75);
          ctx.lineWidth = 0.7 + p * 2.6;
          ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke();
        }
        const sp = this.sprite(r.palette[0]);
        const s = 13 + Math.sin(time * 22 + r.sx) * 2;
        ctx.globalAlpha = 0.9;
        ctx.drawImage(sp, r.x - s, r.y - s, s * 2, s * 2);
        ctx.globalAlpha = 1;
      }

      // Slowly descending embers
      for (const e of this.embers) {
        const a = clamp(e.life / e.maxLife, 0, 1) * (0.55 + 0.45 * Math.sin(time * 12 + e.phase));
        if (a <= 0.02) continue;
        const sp = this.sprite(e.color);
        const s = (2.5 + e.size * 2.2);
        ctx.globalAlpha = a * 0.75;
        ctx.drawImage(sp, e.x - s, e.y - s, s * 2, s * 2);
      }
      ctx.globalAlpha = 1;

      // Hundreds of glowing particles with sparkling trails
      const stride = this.isSmall ? 3 : 1;
      for (let i = 0; i < this.particles.length; i += stride) {
        const p = this.particles[i];
        const lifeP = clamp(p.life / p.maxLife, 0, 1);
        const fade = lifeP * (0.45 + 0.55 * lifeP);
        const twinkle = 0.74 + 0.26 * Math.sin(time * 17 + p.twinkle);
        const a = clamp(fade * twinkle, 0, 1);
        if (a < 0.02) continue;

        // Long luminous streak along velocity for chrysanthemum / willow
        if (p.tail > 5) {
          if (i % 2 === 0) {
            const mag = Math.hypot(p.vx, p.vy) || 1;
            const tx = p.x - (p.vx / mag) * p.tail;
            const ty = p.y - (p.vy / mag) * p.tail;
            ctx.strokeStyle = this.rgba(p.color, a * 0.68);
            ctx.lineWidth = p.size * 1.05;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(tx, ty); ctx.stroke();
          } else {
            ctx.strokeStyle = this.rgba(p.color, a * 0.56);
            ctx.lineWidth = p.size * 0.85;
            ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
          }
        } else {
          ctx.strokeStyle = this.rgba(p.color, a * 0.62);
          ctx.lineWidth = p.size * 0.85;
          ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
        }

        if (p.glow && (p.pgroup === 3 || i % 3 === 0)) {
          const sp = this.sprite(p.color);
          const s = p.size * (p.pgroup === 3 ? 6.0 : 5.6);
          ctx.globalAlpha = a * 0.62;
          ctx.drawImage(sp, p.x - s, p.y - s, s * 2, s * 2);
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = this.rgba(a > 0.55 ? '#fffdf4' : p.color, a * 0.95);
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.82, 0, Math.PI * 2); ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
    }

    /* ---------------- RENDER LAKE REFLECTIONS ---------------- */

    renderLake(ctx, time) {
      if (this.mode === 'off') return;
      const lakeH = this.h - this.lakeTop;
      ctx.globalCompositeOperation = 'lighter';

      // Shimmering, rippling light columns from each explosion flash
      for (const f of this.flashes) {
        const p = clamp(f.life / f.maxLife, 0, 1);
        if (p < 0.02) continue;
        const reflY = this.lakeTop + clamp((this.horizon - f.y) * 0.22, 4, lakeH * 0.52);
        const bands = f.mega ? 22 : 15;
        for (let i = 0; i < bands; i++) {
          const y = reflY + i * (lakeH * 0.032);
          if (y > this.h) break;
          const wave = Math.sin(i * 0.75 + time * 2.6 + f.x * 0.01) * (5 + i * 1.1);
          const width = Math.max(18, f.r * (0.85 + i * 0.05) * (0.62 + 0.38 * Math.sin(time * 3.2 + i * 0.8)));
          const a = 0.22 * p * (1 - i / (bands + 2));
          ctx.fillStyle = 'rgba(' + f.rgb[0] + ',' + f.rgb[1] + ',' + f.rgb[2] + ',' + a.toFixed(3) + ')';
          ctx.fillRect(f.x - width / 2 + wave, y, width, 1.2 + (i % 3) * 0.6);
        }
        const rx = f.r * 0.9;
        const g = ctx.createRadialGradient(f.x, reflY + 22, 0, f.x, reflY + 22, rx);
        g.addColorStop(0, 'rgba(' + f.rgb[0] + ',' + f.rgb[1] + ',' + f.rgb[2] + ',' + (0.18 * p).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + f.rgb[0] + ',' + f.rgb[1] + ',' + f.rgb[2] + ',0)');
        ctx.save();
        ctx.translate(f.x, reflY + 22);
        ctx.scale(1, 0.26);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Sparkling mirrored firework flecks dancing on the water
      const step = this.isSmall ? 9 : 5;
      for (let i = 0; i < this.particles.length; i += step) {
        const p = this.particles[i];
        if (p.y > this.horizon) continue;
        const ry = this.lakeTop + (this.horizon - p.y) * 0.34;
        if (ry > this.h) continue;
        const a = clamp(p.life / p.maxLife, 0, 1) * 0.35;
        const wobble = Math.sin(time * 4.2 + p.x * 0.03 + ry * 0.12) * 8;
        ctx.fillStyle = this.hexToRgba(p.color, a);
        ctx.fillRect(p.x + wobble, ry, Math.max(2, p.size * 2.6), 1.1);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    /* ---------------- COLOR HELPERS ---------------- */

    rgba(hex, a) {
      let base = this.rgbCache.get(hex);
      if (!base) {
        const n = parseInt(String(hex).slice(1), 16);
        base = 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',';
        this.rgbCache.set(hex, base);
      }
      return base + clamp(a, 0, 1).toFixed(3) + ')';
    }

    hexToRgba(hex, a) { return this.rgba(hex, a); }

    hexRgb(hex) {
      const n = parseInt(String(hex).slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
  }

  window.GrandFireworks = GrandFireworks;
})();
