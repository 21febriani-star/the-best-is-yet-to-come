/* ============================================================
   WHISPERS OF A NEW YEAR — 2027
   Procedural Web Audio engine: dreamy piano, ambient pads,
   celestial chimes, magical sound effects and a fully
   synthesized, synchronized fireworks soundscape.
   No external assets. Never autoplays before user interaction.
   ============================================================ */
(function () {
  'use strict';

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  class WhisperAudio {
    constructor() {
      this.supported = Boolean(AudioCtx);
      this.ctx = null;
      this.master = null;
      this.musicBus = null;
      this.sfxBus = null;
      this.fireworksBus = null;
      this.wet = null;
      this.noiseBuffer = null;
      this.musicOn = false;
      this.sfxOn = false;
      this.volume = 0.6;
      this.musicTimer = null;
      this.activeMusicNodes = [];
      this.fwNodes = new Set();
      this.fwRecent = [];
      this.bar = 0;
      this.onFireworkPulse = null;
    }

    init() {
      if (!this.supported || this.ctx) return Boolean(this.ctx);
      try {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        this.master = ctx.createGain();
        this.master.gain.value = 0;

        // Gentle bus compression + brickwall safety limiter prevent clipping
        // when many booms, crackles and music overlap during the finale.
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 20;
        comp.ratio.value = 4;
        comp.attack.value = 0.008;
        comp.release.value = 0.28;

        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -3;
        limiter.knee.value = 4;
        limiter.ratio.value = 18;
        limiter.attack.value = 0.002;
        limiter.release.value = 0.14;

        this.master.connect(comp);
        comp.connect(limiter);
        limiter.connect(ctx.destination);

        // Dreamy echo / celestial space (music & delicate SFX)
        const delay = ctx.createDelay(1.2);
        delay.delayTime.value = 0.42;
        const feedback = ctx.createGain();
        feedback.gain.value = 0.34;
        const damp = ctx.createBiquadFilter();
        damp.type = 'lowpass';
        damp.frequency.value = 2400;
        this.wet = ctx.createGain();
        this.wet.gain.value = 0.34;
        delay.connect(damp);
        damp.connect(feedback);
        feedback.connect(delay);
        damp.connect(this.wet);
        this.wet.connect(this.master);
        this.delay = delay;

        this.musicBus = ctx.createGain();
        this.musicBus.gain.value = 0.34;
        this.musicBus.connect(this.master);
        this.musicBus.connect(delay);

        this.sfxBus = ctx.createGain();
        this.sfxBus.gain.value = 0.62;
        this.sfxBus.connect(this.master);
        this.sfxBus.connect(delay);

        // Fireworks bus with its own dynamics and natural outdoor reverb
        this.fireworksBus = ctx.createGain();
        this.fireworksBus.gain.value = 0.85;
        const fwComp = ctx.createDynamicsCompressor();
        fwComp.threshold.value = -18;
        fwComp.knee.value = 16;
        fwComp.ratio.value = 5;
        fwComp.attack.value = 0.004;
        fwComp.release.value = 0.22;
        this.fireworksBus.connect(fwComp);
        fwComp.connect(this.master);

        if (ctx.createConvolver) {
          const conv = ctx.createConvolver();
          conv.buffer = this.makeImpulse(ctx, 2.6, 3.4);
          const fwWet = ctx.createGain();
          fwWet.gain.value = 0.32;
          fwComp.connect(conv);
          conv.connect(fwWet);
          fwWet.connect(this.master);
        }

        // White noise buffer for whooshes, blooms, crackles and shimmer
        const len = Math.floor(ctx.sampleRate * 3);
        this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

        this.applyVolume();
        return true;
      } catch (e) {
        this.supported = false;
        return false;
      }
    }

    // Synthesized outdoor echo impulse (no external audio files)
    makeImpulse(ctx, seconds, decay) {
      const len = Math.floor(ctx.sampleRate * seconds);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, decay);
          const n = Math.random() * 2 - 1;
          // Darken the tail so echoes sound distant across the lake/mountains
          lp = lp * 0.68 + n * 0.32;
          d[i] = lp * env;
        }
      }
      return buf;
    }

    resume() {
      if (!this.init()) return false;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
      return true;
    }

    applyVolume() {
      if (!this.master || !this.ctx) return;
      const target = this.musicOn || this.sfxOn ? this.volume * 0.85 : 0;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(target, now, 0.16);
    }

    setVolume(v) {
      this.volume = clamp(v, 0, 1);
      this.applyVolume();
    }

    /* ---------------- TOGGLES ---------------- */

    toggleMusic() {
      if (!this.resume()) return false;
      this.musicOn = !this.musicOn;
      if (this.musicOn) this.startMusic();
      else this.stopMusic();
      this.applyVolume();
      return this.musicOn;
    }

    toggleSound() {
      if (!this.resume()) return false;
      this.sfxOn = !this.sfxOn;
      this.applyVolume();
      if (this.sfxOn) this.playSparkle(0.7);
      else this.stopFireworks();
      return this.sfxOn;
    }

    muteAll() {
      this.musicOn = false;
      this.sfxOn = false;
      this.stopMusic();
      this.stopFireworks();
      this.applyVolume();
    }

    isMuted() { return !this.musicOn && !this.sfxOn; }

    /* ---------------- MUSICAL PRIMITIVES ---------------- */

    track(node) {
      this.activeMusicNodes.push(node);
      node.onended = () => {
        const i = this.activeMusicNodes.indexOf(node);
        if (i > -1) this.activeMusicNodes.splice(i, 1);
      };
    }

    pad(freqs, when, dur) {
      const ctx = this.ctx;
      const out = this.musicBus;
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (idx - 1.5) * 4;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900 + idx * 120;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(0.045 / freqs.length * 2.2, when + 1.4);
        g.gain.setValueAtTime(0.045 / freqs.length * 2.2, when + dur - 1.5);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

        osc.connect(lp); lp.connect(g); g.connect(out);
        osc.start(when);
        osc.stop(when + dur + 0.05);
        this.track(osc);
      });
    }

    piano(freq, when, dur, vel) {
      const ctx = this.ctx;
      const v = vel || 0.12;
      const partials = [
        { mult: 1, amp: 1, type: 'sine' },
        { mult: 2, amp: 0.26, type: 'sine' },
        { mult: 3, amp: 0.08, type: 'triangle' }
      ];
      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        osc.type = p.type;
        osc.frequency.value = freq * p.mult;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(v * p.amp, when + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur * (p.mult === 1 ? 1 : 0.65));
        osc.connect(g); g.connect(this.musicBus);
        osc.start(when);
        osc.stop(when + dur + 0.05);
        this.track(osc);
      });
    }

    chime(freq, when, vel, bus) {
      const ctx = this.ctx;
      const g = ctx.createGain();
      const peak = vel || 0.06;
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 2.4);
      g.connect(bus || this.musicBus);

      [1, 2.01, 3.04].forEach((mult, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq * mult;
        const pg = ctx.createGain();
        pg.gain.value = [1, 0.28, 0.1][i];
        osc.connect(pg); pg.connect(g);
        osc.start(when);
        osc.stop(when + 2.5);
        if (!bus) this.track(osc);
      });
    }

    /* ---------------- AMBIENT COMPOSITION ---------------- */
    // Dreamy, slow, celestial — D major / B minor / G major / A sus
    startMusic() {
      if (!this.ctx) return;
      const chords = [
        { pad: [146.83, 220.00, 277.18, 329.63], notes: [587.33, 659.25, 739.99, 880.00, 1108.73] }, // Dmaj9
        { pad: [123.47, 185.00, 220.00, 293.66], notes: [493.88, 587.33, 659.25, 739.99, 880.00] }, // Bm7
        { pad: [98.00, 196.00, 246.94, 293.66], notes: [587.33, 739.99, 880.00, 987.77, 1174.66] }, // Gmaj7
        { pad: [110.00, 164.81, 220.00, 293.66], notes: [554.37, 659.25, 739.99, 880.00, 1108.73] }  // A6sus
      ];
      const barDur = 5.6;

      const playBar = () => {
        if (!this.musicOn || !this.ctx) return;
        const now = this.ctx.currentTime + 0.08;
        const chord = chords[this.bar % chords.length];
        this.pad(chord.pad, now, barDur + 1.6);

        const offsets = [0.2, 1.05, 2.1, 3.25, 4.3];
        offsets.forEach((off, i) => {
          if (Math.random() < 0.18 && i > 0) return;
          const note = chord.notes[(i + this.bar) % chord.notes.length];
          this.piano(note, now + off, 2.8, 0.075 + Math.random() * 0.035);
        });

        if (this.bar % 2 === 0) {
          const top = chord.notes[chord.notes.length - 1] * 2;
          this.chime(top, now + 2.6, 0.026);
        }
        this.bar++;
      };

      playBar();
      this.musicTimer = window.setInterval(playBar, barDur * 1000);
    }

    stopMusic() {
      if (this.musicTimer) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const nodes = this.activeMusicNodes.slice();
      nodes.forEach((node) => {
        try { node.stop(now + 0.4); } catch (e) {}
      });
      this.activeMusicNodes = [];
      if (this.musicBus) {
        const oldBus = this.musicBus;
        const newBus = this.ctx.createGain();
        newBus.gain.value = 0.34;
        newBus.connect(this.master);
        newBus.connect(this.delay);
        oldBus.gain.setTargetAtTime(0.0001, now, 0.12);
        window.setTimeout(() => { try { oldBus.disconnect(); } catch (e) {} }, 900);
        this.musicBus = newBus;
      }
    }

    /* ---------------- DELICATE SFX ---------------- */

    noise(when, dur, freq, q, peak, type) {
      if (!this.sfxOn || !this.ctx || !this.noiseBuffer) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = type || 'bandpass';
      filter.frequency.setValueAtTime(freq, when);
      filter.Q.value = q || 1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(peak, when + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      src.connect(filter); filter.connect(g); g.connect(this.sfxBus);
      src.start(when, Math.random() * 0.8);
      src.stop(when + dur + 0.02);
    }

    playSparkle(vel) {
      if (!this.sfxOn || !this.resume()) return;
      const t = this.ctx.currentTime;
      this.chime(1174.66, t, 0.045 * (vel || 1), this.sfxBus);
      this.chime(1567.98, t + 0.06, 0.028 * (vel || 1), this.sfxBus);
    }

    playOrbChime(index) {
      if (!this.sfxOn || !this.resume()) return;
      const t = this.ctx.currentTime;
      const scales = [
        [587.33, 739.99, 880.00, 1174.66],
        [493.88, 659.25, 739.99, 987.77],
        [523.25, 659.25, 783.99, 1046.5],
        [587.33, 739.99, 987.77, 1318.51]
      ];
      const notes = scales[index % scales.length];
      notes.forEach((f, i) => this.chime(f, t + i * 0.085, 0.055 - i * 0.008, this.sfxBus));
      this.noise(t, 0.55, 3200, 2, 0.012);
    }

    playWishLaunch() {
      if (!this.sfxOn || !this.resume()) return;
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(1760, t + 1.25);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      osc.connect(g); g.connect(this.sfxBus);
      osc.start(t); osc.stop(t + 1.55);

      this.noise(t + 0.1, 1.1, 2600, 1.2, 0.016);
      [880, 1174.66, 1567.98, 2093].forEach((f, i) => {
        this.chime(f, t + 0.35 + i * 0.13, 0.036, this.sfxBus);
      });
    }

    playCelebrationChord() {
      if (!this.sfxOn || !this.resume()) return;
      const t = this.ctx.currentTime;
      [293.66, 369.99, 440, 554.37, 739.99, 880].forEach((f, i) => {
        this.chime(f, t + i * 0.07, 0.04, this.sfxBus);
      });
    }

    /* ============================================================
       FIREWORKS SOUND SYSTEM
       Every event is scheduled at the exact visual moment with
       layered synthesis, stereo placement, variation and reverb.
       ============================================================ */

    fwReady() {
      return Boolean(this.sfxOn && this.fireworksBus && this.noiseBuffer && this.resume());
    }

    // Route a firework source through optional stereo panning to its bus
    fwOut(node, pan) {
      if (pan !== undefined && this.ctx.createStereoPanner) {
        const p = this.ctx.createStereoPanner();
        p.pan.value = clamp(pan, -0.85, 0.85);
        node.connect(p);
        p.connect(this.fireworksBus);
      } else {
        node.connect(this.fireworksBus);
      }
    }

    trackFw(source, endTime) {
      this.fwNodes.add(source);
      source.onended = () => this.fwNodes.delete(source);
      if (endTime) {
        try { source.stop(endTime); } catch (e) {}
      }
    }

    stopFireworks() {
      this.fwNodes.forEach((n) => {
        try { n.stop(0); } catch (e) {}
        try { n.disconnect(); } catch (e) {}
      });
      this.fwNodes.clear();
      this.fwRecent = [];
    }

    // Rising "whoooosh" of a rocket ascending, tailored to its flight time
    playRocketLaunch(opts) {
      if (!this.fwReady()) return;
      const o = opts || {};
      const ctx = this.ctx;
      const t = ctx.currentTime + 0.005;
      const dur = clamp(o.dur || 0.8, 0.35, 1.3);
      const size = clamp(o.size || 0.2, 0.06, 0.45);
      const power = clamp(size / 0.24, 0.5, 1.55);
      const pan = o.pan !== undefined ? o.pan : rand(-0.6, 0.6);

      // Air-rush band sweeping upward as the shell accelerates
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = rand(0.9, 1.6);
      bp.frequency.setValueAtTime(rand(260, 380), t);
      bp.frequency.exponentialRampToValueAtTime(rand(1600, 2600), t + dur * 0.92);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.026 * power, t + dur * 0.28);
      g.gain.linearRampToValueAtTime(0.038 * power, t + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(g); this.fwOut(g, pan);
      src.start(t, Math.random() * 1.2);
      this.trackFw(src, t + dur + 0.03);

      // Subtle motor tone gives the whoosh a pitching ascent
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const f0 = rand(150, 210);
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f0 * rand(2.6, 3.8), t + dur * 0.95);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(0.011 * power, t + dur * 0.35);
      og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(og); this.fwOut(og, pan);
      osc.start(t);
      this.trackFw(osc, t + dur + 0.03);

      // Occasional high-pitched whistle just before a large shell bursts
      if (o.whistle) this.playWhistle({ dur: dur, pan: pan, pitch: o.whistlePitch });
    }

    playWhistle(opts) {
      if (!this.fwReady()) return;
      const o = opts || {};
      const ctx = this.ctx;
      const dur = clamp(o.dur || 0.8, 0.4, 1.2);
      const start = ctx.currentTime + dur * 0.34;
      const end = start + dur * 0.64;
      const pan = o.pan !== undefined ? o.pan : rand(-0.5, 0.5);
      const base = o.pitch || rand(1150, 1600);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, start);
      osc.frequency.exponentialRampToValueAtTime(base * rand(1.8, 2.4), end);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(rand(0.014, 0.024), start + dur * 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(g); this.fwOut(g, pan);
      osc.start(start);
      this.trackFw(osc, end + 0.03);
    }

    // Granular crackle tail, scheduled entirely on the audio clock
    playCrackle(t, dur, scale, pan, bright) {
      if (!this.fwReady()) return;
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = bright ? rand(4200, 6200) : rand(2600, 4200);
      hp.Q.value = rand(0.7, 1.4);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);

      const pops = Math.round(rand(16, 30) * clamp(scale, 0.5, 1.8));
      for (let i = 0; i < pops; i++) {
        const at = t + rand(0.02, dur);
        const peak = rand(0.006, 0.022) * scale;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(peak, at + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, at + rand(0.012, 0.038));
      }
      src.connect(hp); hp.connect(g); this.fwOut(g, pan);
      src.start(t, Math.random() * 1.4);
      this.trackFw(src, t + dur + 0.05);

      // Delicate glittering "tinkle" accents for willow / starburst shells
      if (bright) {
        const tinkles = 3 + Math.floor(Math.random() * 4);
        for (let i = 0; i < tinkles; i++) {
          const at = t + rand(0.08, dur * 0.8);
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = rand(1900, 4600);
          const og = ctx.createGain();
          og.gain.setValueAtTime(0.0001, at);
          og.gain.linearRampToValueAtTime(rand(0.004, 0.011) * scale, at + 0.004);
          og.gain.exponentialRampToValueAtTime(0.0001, at + rand(0.06, 0.14));
          osc.connect(og); this.fwOut(og, pan + rand(-0.2, 0.2));
          osc.start(at);
          this.trackFw(osc, at + 0.18);
        }
      }
    }

    // One deep, cinematic BOOM with body, transient, echo and crackle
    playFireworkBurst(opts) {
      if (!this.fwReady()) return;
      const o = typeof opts === 'number' ? { index: opts } : (opts || {});
      const ctx = this.ctx;
      const t = ctx.currentTime + 0.004;
      const size = clamp(o.size || 0.2, 0.05, 0.48);
      const mega = Boolean(o.mega);
      const intensity = clamp(o.intensity || 0, 0, 1);
      const power = clamp((size / 0.24) * (mega ? 1.45 : 1) * (0.88 + intensity * 0.28), 0.35, 2.1);
      const pan = o.pan !== undefined ? o.pan : rand(-0.7, 0.7);

      // Dynamic density scaling prevents clipping during overlapping salvos
      this.fwRecent = this.fwRecent.filter((x) => t - x < 0.9);
      this.fwRecent.push(t);
      const duck = 1 / Math.sqrt(1 + this.fwRecent.length * 0.42);
      const amp = power * duck;

      const boomDur = mega ? 2.2 : clamp(0.85 + size * 3.2, 0.8, 1.8);
      const bright = o.type === 'starburst' || o.type === 'willow' || o.type === 'heart' || o.type === 'multistage';

      // 1. Sub-bass chest thump — deeper & longer for massive shells
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      const subStart = mega ? rand(64, 78) : rand(78, 118) - size * 80;
      sub.frequency.setValueAtTime(Math.max(48, subStart), t);
      sub.frequency.exponentialRampToValueAtTime(mega ? 25 : rand(30, 42), t + (mega ? 0.85 : 0.42));
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, t);
      sg.gain.linearRampToValueAtTime((mega ? 0.44 : 0.28) * amp, t + 0.008);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + (mega ? 1.4 : 0.65));
      sub.connect(sg); this.fwOut(sg, pan * 0.4);
      sub.start(t);
      this.trackFw(sub, t + (mega ? 1.45 : 0.7));

      // 2. Deep explosive body — filtered noise sweeping downward
      const body = ctx.createBufferSource();
      body.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(mega ? 1500 : rand(850, 1700), t);
      lp.frequency.exponentialRampToValueAtTime(mega ? 160 : rand(180, 320), t + boomDur * 0.8);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.0001, t);
      bg.gain.linearRampToValueAtTime((mega ? 0.34 : 0.22) * amp, t + 0.006);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + boomDur);
      body.connect(lp); lp.connect(bg); this.fwOut(bg, pan);
      body.start(t, Math.random() * 1.1);
      this.trackFw(body, t + boomDur + 0.03);

      // 3. Sharp initial crack — brighter & snappier for smaller shells
      const crack = ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = mega ? rand(1300, 1900) : rand(1800, 3400);
      bp.Q.value = rand(0.5, 1.0);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.0001, t);
      cg.gain.linearRampToValueAtTime((mega ? 0.09 : 0.11) * amp, t + 0.003);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + (mega ? 0.26 : 0.14));
      crack.connect(bp); bp.connect(cg); this.fwOut(cg, pan);
      crack.start(t, Math.random() * 1.2);
      this.trackFw(crack, t + 0.3);

      // 4. Shimmering airy bloom of sparks
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = rand(3000, 4800);
      const ag = ctx.createGain();
      ag.gain.setValueAtTime(0.0001, t);
      ag.gain.linearRampToValueAtTime(0.035 * amp, t + 0.05);
      ag.gain.exponentialRampToValueAtTime(0.0001, t + boomDur * 1.15);
      air.connect(hp); hp.connect(ag); this.fwOut(ag, pan);
      air.start(t, Math.random() * 1.3);
      this.trackFw(air, t + boomDur * 1.2);

      // 5. Delayed, softer mountain echoes across the lake
      const echoCount = mega ? 3 : (size > 0.25 ? 2 : 1);
      for (let e = 1; e <= echoCount; e++) {
        const et = t + (0.28 + e * rand(0.24, 0.36));
        const eg = ctx.createGain();
        eg.gain.setValueAtTime(0.0001, et);
        eg.gain.linearRampToValueAtTime((0.075 / e) * amp, et + 0.02);
        eg.gain.exponentialRampToValueAtTime(0.0001, et + 0.65 / e + 0.25);
        const elf = ctx.createBiquadFilter();
        elf.type = 'lowpass';
        elf.frequency.value = Math.max(260, 900 / e);
        const es = ctx.createBufferSource();
        es.buffer = this.noiseBuffer;
        es.connect(elf); elf.connect(eg); this.fwOut(eg, -pan * 0.7 + rand(-0.25, 0.25));
        es.start(et, Math.random() * 1.2);
        this.trackFw(es, et + 1.1);
      }

      // 6. Secondary crackling while particles spread and fall
      this.playCrackle(t + rand(0.12, 0.28), mega ? 2.6 : clamp(1.0 + size * 3.2, 1.0, 2.0), amp, pan, bright);

      // 7. Grand finale: extra low weight and celebratory sparkle
      if (mega) {
        this.playCrackle(t + 0.35, 2.9, amp * 0.85, -pan * 0.5, true);
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
          const ct = t + 0.16 + i * 0.09;
          this.chime(f, ct, 0.022 * duck, this.fireworksBus);
        });
      }

      if (this.onFireworkPulse) this.onFireworkPulse(mega ? 1 : clamp(size / 0.34, 0.25, 0.9));
    }

    playBurst(opts) { return this.playFireworkBurst(opts); }
    playFireworkLaunch(opts) { return this.playRocketLaunch(opts); }
  }

  window.WhisperAudio = new WhisperAudio();
})();
