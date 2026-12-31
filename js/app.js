/* ============================================================
   WHISPERS OF A NEW YEAR — 2027
   Story orchestration and interactions
   ============================================================ */
(function () {
  'use strict';

  const WISHES = [
    {
      label: 'WISH 01 — DREAMS',
      text: "May this year bring you closer to the life you've always dreamed of.",
      color: '#8dfbd3'
    },
    {
      label: 'WISH 02 — PEACE',
      text: 'May you find peace in places where you once found uncertainty.',
      color: '#d3beff'
    },
    {
      label: 'WISH 03 — LOVE',
      text: 'May you be surrounded by people who make you feel seen, heard, and cherished.',
      color: '#ffb6d9'
    },
    {
      label: 'WISH 04 — TOMORROW',
      text: "May 2027 hold beautiful things you haven't even thought to wish for.",
      color: '#ffe7b3'
    }
  ];

  const $ = (id) => document.getElementById(id);
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const audio = window.WhisperAudio || null;

  // If the canvas scene cannot initialize, keep every story interaction working
  // (including the personal wish flow) instead of aborting the whole script.
  const noopScene = {
    wishStar: null,
    start() {},
    setAtmosphere() {},
    startCelebration() {},
    stopCelebration() {},
    burstAt() {},
    launchWish(onDone) { if (onDone) onDone(); }
  };

  function createScene() {
    let s;
    try {
      if (typeof window.WhisperScene !== 'function') return noopScene;
      s = new window.WhisperScene();
      if (!s || typeof s.start !== 'function') return noopScene;
    } catch (e) {
      if (window.console && console.warn) console.warn('Scene initialization failed; continuing without canvas animation.', e);
      return noopScene;
    }

    // Guard every animation entry point so a canvas or rendering failure can
    // never break the story, wishes, fireworks audio or audio controls.
    ['start', 'setAtmosphere', 'startCelebration', 'stopCelebration', 'burstAt', 'launchWish'].forEach((name) => {
      const fn = s[name];
      if (typeof fn !== 'function') return;
      s[name] = function () {
        const args = Array.prototype.slice.call(arguments);
        try {
          return fn.apply(s, args);
        } catch (e) {
          if (name === 'start') s.running = false;
          if (name === 'launchWish' && typeof args[0] === 'function') args[0]();
          if (window.console && console.warn) console.warn('Scene ' + name + ' failed; continuing gracefully.', e);
        }
      };
    });
    return s;
  }

  const scene = createScene();

  const stages = {
    intro: $('introStage'),
    wishes: $('wishesStage'),
    'make-wish': $('makeWishStage'),
    ready: $('readyStage'),
    finale: $('finaleStage')
  };

  const el = {
    loader: $('loader'),
    hud: $('hud'),
    brand: $('brand'),
    introLine1: $('introLine1'),
    introLine2: $('introLine2'),
    introEnter: $('introEnter'),
    enterBtn: $('enterBtn'),
    skipIntroBtn: $('skipIntroBtn'),
    orbs: Array.from(document.querySelectorAll('.orb')),
    progressDots: Array.from(document.querySelectorAll('#progressDots i')),
    progressText: $('progressText'),
    wishesNextBtn: $('wishesNextBtn'),
    wishesNextLabel: $('wishesNextLabel'),
    wishReveal: $('wishReveal'),
    revealBackdrop: $('revealBackdrop'),
    revealLabel: $('revealLabel'),
    revealMessage: $('revealMessage'),
    revealProgress: $('revealProgress'),
    revealClose: $('revealClose'),
    wishForm: $('wishForm'),
    wishInput: $('wishInput'),
    sendWishBtn: $('sendWishBtn'),
    privacyNote: $('privacyNote') || document.querySelector('.privacy-note'),
    skipWishBtn: $('skipWishBtn'),
    wishSent: $('wishSent'),
    wishSentNext: $('wishSentNext'),
    question: document.querySelector('.display-question'),
    beginBtn: $('beginBtn'),
    replayBtn: $('replayBtn'),
    shareBtn: $('shareBtn'),
    toast: $('toast'),
    musicToggle: $('musicToggle'),
    musicLabel: $('musicLabel'),
    soundToggle: $('soundToggle'),
    soundLabel: $('soundLabel'),
    volumeWrap: $('volumeWrap'),
    volume: $('volume')
  };

  let phase = 'loading';
  let timers = [];
  let discovered = new Set();
  let revealing = false;
  let lastFocused = null;
  let toastTimer = null;
  let personalWish = '';

  function schedule(fn, ms) {
    const id = window.setTimeout(() => {
      timers = timers.filter((t) => t !== id);
      fn();
    }, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
  }

  /* ---------------- AUDIO CONTROLS ---------------- */

  let pulseTimer = null;
  if (audio && audio.onFireworkPulse !== undefined) {
    audio.onFireworkPulse = (strength) => {
      if (!audio.sfxOn) return;
      el.soundToggle.classList.add('is-pulsing');
      if (pulseTimer) window.clearTimeout(pulseTimer);
      pulseTimer = window.setTimeout(() => el.soundToggle.classList.remove('is-pulsing'), 140 + strength * 160);
    };
  }

  function setupAudioUI() {
    if (!audio || !audio.supported) {
      [el.musicToggle, el.soundToggle].forEach((b) => {
        b.disabled = true;
        b.title = "Audio isn't supported in this browser";
        b.setAttribute('aria-label', "Audio isn't supported in this browser");
      });
      el.musicLabel.textContent = 'No audio';
      el.soundLabel.textContent = 'Muted';
      return;
    }
    syncAudioUI();
  }

  function syncAudioUI() {
    el.musicToggle.setAttribute('aria-pressed', String(audio.musicOn));
    el.musicToggle.setAttribute('aria-label', audio.musicOn ? 'Music on — turn atmospheric music off' : 'Music — turn atmospheric music on');
    el.musicLabel.textContent = audio.musicOn ? 'Music on' : 'Music';

    el.soundToggle.setAttribute('aria-pressed', String(audio.sfxOn));
    el.soundToggle.setAttribute('aria-label', audio.sfxOn ? 'Sound on — mute all sound' : 'Muted — turn fireworks sound on');
    el.soundLabel.textContent = audio.sfxOn ? 'Sound on' : 'Muted';

    el.volumeWrap.classList.toggle('is-visible', audio.musicOn || audio.sfxOn);
    el.brand.classList.toggle('is-lit', audio.musicOn);
  }

  el.musicToggle.addEventListener('click', () => {
    if (!audio) return;
    audio.toggleMusic();
    syncAudioUI();
  });
  el.soundToggle.addEventListener('click', () => {
    if (!audio) return;
    audio.toggleSound();
    syncAudioUI();
  });
  el.volume.addEventListener('input', (e) => {
    if (audio) audio.setVolume(Number(e.target.value) / 100);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm' && !/input|textarea/i.test(document.activeElement.tagName)) {
      if (!audio) return;
      audio.muteAll();
      syncAudioUI();
      showToast('Sound muted');
    }
  });

  /* ---------------- TOAST ---------------- */

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('is-shown');
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.toast.classList.remove('is-shown'), 3200);
  }

  /* ---------------- PHASE MANAGEMENT ---------------- */

  function setPhase(name) {
    clearTimers();
    phase = name;
    document.body.dataset.phase = name;
    Object.keys(stages).forEach((key) => {
      stages[key].classList.toggle('is-active', key === name);
    });
    el.hud.classList.toggle('is-visible', name !== 'loading' && name !== 'intro');

    if (name === 'intro') {
      scene.setAtmosphere({ aurora: 0.42, stars: 0, moon: 0, celebrate: 0 });
      runIntro();
    } else if (name === 'wishes' || name === 'make-wish' || name === 'ready') {
      scene.setAtmosphere({ aurora: 0.95, stars: 1, moon: 1, celebrate: 0 });
      if (name === 'wishes') updateProgress();
    } else if (name === 'finale') {
      scene.setAtmosphere({ aurora: 1.35, stars: 1, moon: 1.15, celebrate: 1 });
      scene.startCelebration();
      if (audio && audio.sfxOn) audio.playCelebrationChord();
      stages.finale.classList.remove('is-shown');
      schedule(() => stages.finale.classList.add('is-shown'), reduced() ? 150 : 700);
    }
  }

  /* ---------------- 1. OPENING ---------------- */

  function runIntro() {
    el.introLine1.classList.remove('is-shown', 'is-hidden');
    el.introLine2.classList.remove('is-shown', 'is-hidden');
    el.introEnter.classList.remove('is-visible');

    const rm = reduced();
    // Stars awaken first, then moonlight, then the aurora unfolds.
    schedule(() => scene.setAtmosphere({ stars: 0.55 }), rm ? 60 : 250);
    schedule(() => scene.setAtmosphere({ stars: 1, moon: 0.35 }), rm ? 150 : 950);
    schedule(() => scene.setAtmosphere({ moon: 1, aurora: 0.55 }), rm ? 250 : 2200);
    schedule(() => scene.setAtmosphere({ aurora: 0.95 }), rm ? 350 : 4200);

    schedule(() => el.introLine1.classList.add('is-shown'), rm ? 200 : 700);
    schedule(() => {
      el.introLine1.classList.add('is-hidden');
      el.introLine2.classList.add('is-shown');
    }, rm ? 1300 : 4000);
    schedule(() => el.introEnter.classList.add('is-visible'), rm ? 2100 : 6900);
  }

  function skipIntro() {
    clearTimers();
    el.introLine1.classList.remove('is-shown');
    el.introLine1.classList.add('is-hidden');
    el.introLine2.classList.remove('is-shown', 'is-hidden');
    el.introEnter.classList.add('is-visible');
    scene.setAtmosphere({ aurora: 0.95, stars: 1, moon: 1 });
  }

  el.skipIntroBtn.addEventListener('click', skipIntro);
  el.enterBtn.addEventListener('click', () => {
    if (audio && audio.sfxOn) audio.playSparkle(1.1);
    setPhase('wishes');
  });

  /* ---------------- 2. THE FOUR WISHES ---------------- */

  function updateProgress() {
    const n = discovered.size;
    el.progressText.textContent = n + ' of 4 discovered';
    el.progressDots.forEach((dot, i) => dot.classList.toggle('is-lit', i < n));
    if (n === 4) {
      el.wishesNextLabel.textContent = 'All four wishes found ✨ Continue';
      el.wishesNextBtn.classList.add('is-ready');
    } else {
      el.wishesNextLabel.textContent = "Continue when you're ready";
      el.wishesNextBtn.classList.remove('is-ready');
    }
  }

  function openReveal(index) {
    const wish = WISHES[index];
    lastFocused = document.activeElement;
    revealing = true;
    el.revealLabel.textContent = wish.label;
    el.revealMessage.textContent = wish.text;
    el.revealProgress.textContent = (index + 1) + ' of 4';
    el.wishReveal.classList.add('is-open');
    el.wishReveal.setAttribute('aria-hidden', 'false');
    schedule(() => el.revealClose.focus({ preventScroll: true }), 120);
  }

  function closeReveal() {
    if (!revealing) return;
    revealing = false;
    el.wishReveal.classList.remove('is-open');
    el.wishReveal.setAttribute('aria-hidden', 'true');
    if (lastFocused && lastFocused.focus) lastFocused.focus({ preventScroll: true });
  }

  el.orbs.forEach((orb) => {
    orb.addEventListener('click', () => {
      if (phase !== 'wishes' || revealing) return;
      const index = Number(orb.dataset.wish);
      const wish = WISHES[index];
      const rect = orb.getBoundingClientRect();
      scene.burstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, wish.color);
      if (audio && audio.sfxOn) audio.playOrbChime(index);

      orb.classList.add('is-bursting');
      discovered.add(index);
      updateProgress();

      schedule(() => {
        orb.classList.remove('is-bursting');
        orb.classList.add('is-found');
      }, reduced() ? 120 : 760);

      schedule(() => openReveal(index), reduced() ? 180 : 520);
    });
  });

  el.revealClose.addEventListener('click', closeReveal);
  el.revealBackdrop.addEventListener('click', closeReveal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && revealing) closeReveal();
  });
  el.wishesNextBtn.addEventListener('click', () => {
    if (audio && audio.sfxOn) audio.playSparkle(0.8);
    setPhase('make-wish');
  });

  /* ---------------- 3. MAKE A WISH ---------------- */

  const defaultQuestion = el.question.textContent;

  el.wishInput.addEventListener('input', () => {
    el.sendWishBtn.disabled = !el.wishInput.value.trim();
  });

  el.wishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (phase !== 'make-wish') return;
    const text = el.wishInput.value.trim();
    if (!text) return;

    personalWish = text; // kept only in this page's memory; never uploaded or persisted
    el.wishInput.value = '';
    el.sendWishBtn.disabled = true;

    if (audio && audio.sfxOn) audio.playWishLaunch();

    el.wishForm.classList.add('is-gone');
    el.privacyNote.classList.add('is-gone');
    el.skipWishBtn.classList.add('is-gone');
    el.question.textContent = '“' + personalWish + '”';
    el.question.style.transition = 'opacity 2.2s ease, transform 2.2s ease';
    el.question.style.opacity = '0.85';

    schedule(() => {
      el.question.style.opacity = '0';
      el.question.style.transform = 'translateY(-14px)';
    }, reduced() ? 300 : 800);

    scene.launchWish(() => {
      el.question.style.opacity = '';
      el.question.style.transform = '';
      el.wishSent.classList.add('is-shown');
      schedule(() => el.wishSentNext.focus({ preventScroll: true }), 100);
    });
  });

  el.skipWishBtn.addEventListener('click', () => setPhase('ready'));
  el.wishSentNext.addEventListener('click', () => {
    if (audio && audio.sfxOn) audio.playSparkle(0.9);
    setPhase('ready');
  });

  /* ---------------- 4. CELEBRATION ---------------- */

  el.beginBtn.addEventListener('click', () => {
    if (audio && audio.sfxOn) audio.playSparkle(1.3);
    setPhase('finale');
  });

  /* ---------------- 5. REPLAY & SHARE ---------------- */

  function resetExperience() {
    closeReveal();
    discovered.clear();
    personalWish = '';
    scene.stopCelebration();
    scene.wishStar = null;

    el.orbs.forEach((orb) => orb.classList.remove('is-found', 'is-bursting', 'is-dimmed'));
    el.progressDots.forEach((d) => d.classList.remove('is-lit'));
    el.progressText.textContent = '0 of 4 discovered';
    el.wishesNextLabel.textContent = "Continue when you're ready";
    el.wishesNextBtn.classList.remove('is-ready');

    el.wishForm.classList.remove('is-gone');
    el.privacyNote.classList.remove('is-gone');
    el.skipWishBtn.classList.remove('is-gone');
    el.wishSent.classList.remove('is-shown');
    el.wishInput.value = '';
    el.sendWishBtn.disabled = true;
    el.question.textContent = defaultQuestion;
    el.question.style.opacity = '';
    el.question.style.transform = '';
    el.question.style.transition = '';
    stages.finale.classList.remove('is-shown');

    setPhase('intro');
    window.scrollTo(0, 0);
  }

  el.replayBtn.addEventListener('click', () => {
    if (audio && audio.sfxOn) audio.playSparkle(1);
    resetExperience();
  });

  async function copyUrl(url) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  el.shareBtn.addEventListener('click', async () => {
    const shareData = {
      title: 'WHISPERS OF A NEW YEAR — 2027',
      text: 'A little magical journey into 2027. ✨',
      url: window.location.href
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    const copied = await copyUrl(shareData.url);
    showToast(copied ? 'Link copied to your clipboard ✨' : 'Share this page: ' + shareData.url);
  });

  /* ---------------- BOOT ---------------- */

  const MAX_LOADER_MS = 5000;
  const nowMs = () => (window.performance && performance.now) ? performance.now() : Date.now();
  const bootStartedAt = nowMs();
  let revealed = false;

  function revealSite() {
    if (revealed) return;
    revealed = true;
    try {
      el.loader.classList.add('is-done');
      setPhase('intro');
    } catch (e) {
      // Last resort: ensure the story is reachable even if atmosphere setup fails.
      document.body.dataset.phase = 'intro';
      Object.keys(stages).forEach((key) => stages[key].classList.toggle('is-active', key === 'intro'));
      if (window.console && console.warn) console.warn('Intro reveal fallback used.', e);
    }
  }

  // Hard cap scheduled before any animation or audio initialization so the
  // "Gathering starlight…" screen can never remain longer than 5 seconds.
  window.setTimeout(revealSite, MAX_LOADER_MS);

  try { setupAudioUI(); } catch (e) {
    if (window.console && console.warn) console.warn('Audio UI initialization failed.', e);
  }
  try { scene.start(); } catch (e) {
    if (window.console && console.warn) console.warn('Animation loop failed to start; continuing gracefully.', e);
  }

  const boot = () => {
    const minWait = reduced() ? 180 : 850;
    const remaining = Math.max(0, MAX_LOADER_MS - (nowMs() - bootStartedAt));
    window.setTimeout(revealSite, Math.min(minWait, remaining));
  };

  // defer scripts run once the DOM is parsed. Never gate the site on window.load:
  // a single stalled third-party or injected resource can delay it indefinitely.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
