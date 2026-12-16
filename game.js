/* ==========================================================================
   Муравей Оливии — побег со стола
   Игра без внешних библиотек: Canvas 2D, Pointer Events и немного Web Audio.
   ========================================================================== */

(() => {
  "use strict";

  // -------------------------------------------------------------------------
  //  Константы и настройки
  // -------------------------------------------------------------------------

  const TAU = Math.PI * 2;
  const STORAGE_KEY = "olivia-ant-save-v1";
  const COUNTDOWN_SECONDS = 3;
  const GO_FLASH = 0.68;
  const ESCAPE_TIME = 0.58;
  const HINT_TIME = 5.2;
  const MAX_STROKE_TIME = 0.4;
  const PEN_COOLDOWN = 0.5;
  const GNAW_TIME = 3;
  const GNAW_EXTRA_UNITS = 8;
  const WALL_HALF_UNITS = 6.7;
  const ANT_RADIUS_UNITS = 20;
  const ANT_VISUAL_SCALE = 0.9;
  const WALL_COLOR = "#1c1f1a";

  const LEVELS = [
    {
      id: 1,
      name: "Первое знакомство",
      difficulty: "Спокойный старт",
      duration: 14,
      ink: 2900,
      speed: 58,
      pulse: [3.1, 4.8],
      desc: "Усач ещё только проснулся и бегает небыстро. Обведи его чернильной линией и продержись 14 секунд.",
      hudGoal: "Обведи Усача и не выпускай за рамку",
      stepThree: "Не дай Усачу пересечь рамку — и победа твоя.",
      fact: "У муравья нет лёгких: воздух попадает в организм через крошечные отверстия на брюшке.",
      spawns: [{ x: 0.5, y: 0.54, angle: -0.6 }],
      winTitle: "Усач в ловушке!",
      winKicker: "Задание 1 из 3 пройдено",
      loseTitle: "Усач на свободе!",
      winText: (seconds, ink) => `Усач продержался на листе ${seconds} ${secondsWord(seconds)}. В запасе осталось ${ink}% чернил — отличный результат!`,
    },
    {
      id: 2,
      name: "Весёлая прогулка",
      difficulty: "Усач шустрит",
      duration: 18,
      ink: 3600,
      speed: 83,
      pulse: [2.7, 4.1],
      desc: "Усач проснулся окончательно: бегает быстрее и чаще делает рывки к краю. Не зевай — и успевай обводить его заново!",
      hudGoal: "Усач стал быстрее — не зевай",
      stepThree: "Не дай Усачу пересечь рамку — и победа твоя.",
      fact: "Муравей чует запах еды усиками и может унюхать её за несколько шагов.",
      spawns: [{ x: 0.4, y: 0.57, angle: 0.15 }],
      winTitle: "Ни одной лазейки!",
      winKicker: "Задание 2 из 3 пройдено",
      loseTitle: "Усач нашёл лазейку!",
      winText: (seconds, ink) => `Даже самый шустрый Усач не смог убежать за ${seconds} ${secondsWord(seconds)}. Запас чернил: ${ink}%.`,
    },
    {
      id: 3,
      name: "Целый муравейник",
      difficulty: "Три непоседы",
      duration: 22,
      ink: 11000,
      speed: 73,
      pulse: [3.2, 4.9],
      desc: "Целый муравейник решил погулять! Не дай ни одному из троих пересечь рамку и растяни чернила на всех.",
      hudGoal: "Удержи всех троих до конца таймера",
      stepThree: "Не дай ни одному пересечь рамку — и победа твоя.",
      fact: "Муравьи общаются запахами: оставляют пахучие следы, по которым сородичи находят дорогу.",
      spawns: [
        { x: 0.36, y: 0.4, angle: 0.15, initialAngle: 0.1 },
        { x: 0.64, y: 0.4, angle: 2.1, initialAngle: 2.02 },
        { x: 0.5, y: 0.64, angle: 3.05, initialAngle: 3.08 },
      ],
      winTitle: "Весь муравейник в сборе!",
      winKicker: "Все задания пройдены!",
      loseTitle: "Один всё-таки удрал!",
      winText: (seconds, ink) => `Три непоседы — и все остались на листе ${seconds} ${secondsWord(seconds)}! В запасе ещё ${ink}% чернил.`,
    },
  ];

  const ICONS = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8.5 5.5 10 6.5-10 6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" class="icon-stroke" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>',
    wait: '<svg viewBox="0 0 24 24" class="icon-stroke" aria-hidden="true"><path d="M6.5 4h11M6.5 20h11M8 4c0 4.2 8 5.3 8 8s-8 3.8-8 8M16 4c0 4.2-8 5.3-8 8s8 3.8 8 8"/></svg>',
    retry: '<svg viewBox="0 0 24 24" class="icon-stroke" aria-hidden="true"><path d="M19.2 9.2A8.2 8.2 0 1 0 20 15"/><path d="M19.5 4.2v5.4h-5.4"/></svg>',
    escape: '<svg viewBox="0 0 24 24" class="icon-stroke" aria-hidden="true"><path d="M4 19c2-3 3.5-2.5 5-4M5 7h.1M9 13h.1M14 4h6v6M20 4l-7 7"/></svg>',
    trophy: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 13h20v13c0 11-20 11-20 0V13Z"/><path d="M22 18H12c0 9 4 13 11 13M42 18h10c0 9-4 13-11 13M32 37v11M23 50h18"/><path d="m28 22 3 3 5-6"/></svg>',
    door: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M13 52V16h20v36M23 35h.1M33 33h20M45 24l9 9-9 9"/><path d="M17 52h24" style="stroke-width:3"/></svg>',
    pauseBig: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M24 18v28M40 18v28" style="stroke-width:7"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.1 2"/></svg>',
    drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5C9.3 7.3 5.7 10.8 5.7 14.8a6.3 6.3 0 0 0 12.6 0c0-4-3.6-7.5-6.3-11.3Z"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.7 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.7Z"/></svg>',
  };

  const ANT_TINTS = [
    { abdomen: "#d86f30", thorax: "#e88d31", head: "#f3b43f" },
    { abdomen: "#cf642b", thorax: "#e27f2d", head: "#f0aa36" },
    { abdomen: "#d6773a", thorax: "#e8923c", head: "#f5bd53" },
  ];

  // -------------------------------------------------------------------------
  //  Маленькие помощники
  // -------------------------------------------------------------------------

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rand = (min, max) => min + Math.random() * (max - min);
  const easeAngle = (from, to, amount) => {
    const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return from + diff * amount;
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function secondsWord(n) {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return "секунду";
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return "секунды";
    return "секунд";
  }

  function shortSecondsWord(n) {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return "секунда";
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return "секунды";
    return "секунд";
  }

  function formatClock(seconds) {
    const s = clamp(Math.ceil(seconds - 0.0001), 0, 99);
    return `00:${String(s).padStart(2, "0")}`;
  }

  function formatSurvival(seconds) {
    const v = Math.max(0, seconds);
    const val = v < 9.95 ? v.toFixed(1).replace(".", ",") : String(Math.floor(v + 0.0001));
    return `${val} с`;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function blobPath(ctx, cx, cy, rx, ry, seed) {
    const rng = mulberry32(seed);
    const count = 9;
    const pts = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      const k = 0.78 + rng() * 0.28;
      pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k });
    }
    const last = pts[count - 1];
    const first = pts[0];
    ctx.beginPath();
    ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % count];
      ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    ctx.closePath();
  }

  function pointInField(x, y) {
    const f = world.field;
    return x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h;
  }

  function distPointSegment2(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let t = 0;
    if (len2 > 0.000001) {
      t = ((px - ax) * dx + (py - ay) * dy) / len2;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
    }
    const cx = ax + dx * t;
    const cy = ay + dy * t;
    const ox = px - cx;
    const oy = py - cy;
    return { d2: ox * ox + oy * oy, t, cx, cy };
  }

  // -------------------------------------------------------------------------
  //  Звук: синтезируем всё сами, чтобы игре не нужны были аудиофайлы
  // -------------------------------------------------------------------------

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = false;
      this.noiseBuffer = null;
      this.scratchSource = null;
    this.scratchGain = null;
    this.scratchFilter = null;
    this.lastChewAt = 0;
    }

    ensure() {
      if (this.muted) return null;
      try {
        if (!this.ctx) {
          const AudioCtor = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtor) return null;
          this.ctx = new AudioCtor();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.52;
          this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === "suspended") {
          const p = this.ctx.resume();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
        return this.ctx;
      } catch (error) {
        return null;
      }
    }

    tone({ freq = 440, to = freq, dur = 0.12, type = "sine", gain = 0.05, delay = 0 }) {
      const ctx = this.ensure();
      if (!ctx) return;
      try {
        const t0 = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(20, freq), t0);
        if (to !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
        }
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.018, dur * 0.25));
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g);
        g.connect(this.master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
      } catch (error) {
        /* звук — не критичная часть игры */
      }
    }

    noise({ dur = 0.08, gain = 0.035, freq = 900, q = 0.8, delay = 0 }) {
      const ctx = this.ensure();
      if (!ctx) return;
      try {
        if (!this.noiseBuffer) {
          const len = Math.floor(ctx.sampleRate * 0.5);
          this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
          const data = this.noiseBuffer.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
        const t0 = ctx.currentTime + delay;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = freq;
        filter.Q.value = q;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(filter);
        filter.connect(g);
        g.connect(this.master);
        src.start(t0);
        src.stop(t0 + dur + 0.04);
      } catch (error) {
        /* тихо игнорируем */
      }
    }

    click() {
      this.tone({ freq: 470, to: 620, dur: 0.075, type: "triangle", gain: 0.045 });
    }

    countTick(number) {
      const freq = number === 3 ? 330 : number === 2 ? 392 : 494;
      this.tone({ freq, to: freq, dur: 0.11, type: "triangle", gain: 0.065 });
    }

    go() {
      this.tone({ freq: 523, to: 660, dur: 0.15, type: "triangle", gain: 0.075 });
      this.tone({ freq: 784, to: 1046, dur: 0.2, type: "triangle", gain: 0.06, delay: 0.08 });
    }

    pause() {
      this.tone({ freq: 420, to: 290, dur: 0.13, type: "sine", gain: 0.05 });
    }

    bump() {
      this.tone({ freq: 165, to: 82, dur: 0.11, type: "sine", gain: 0.085 });
      this.noise({ dur: 0.055, gain: 0.022, freq: 420, q: 0.9 });
    }

    antAlert() {
      this.tone({ freq: 760, to: 760, dur: 0.055, type: "square", gain: 0.018 });
      this.tone({ freq: 980, to: 980, dur: 0.06, type: "square", gain: 0.018, delay: 0.085 });
    }

    inkOut() {
      this.tone({ freq: 300, to: 180, dur: 0.2, type: "sawtooth", gain: 0.035 });
    }

    penRest() {
      this.tone({ freq: 520, to: 330, dur: 0.14, type: "triangle", gain: 0.045 });
    }

    penReady() {
      this.tone({ freq: 430, to: 610, dur: 0.075, type: "triangle", gain: 0.035 });
    }

    chew() {
      const now = performance.now();
      if (now - this.lastChewAt < 150) return;
      this.lastChewAt = now;
      this.noise({ dur: 0.05, gain: 0.024, freq: 520 + Math.random() * 240, q: 1.8 });
      this.tone({ freq: 135, to: 96, dur: 0.06, type: "triangle", gain: 0.026 });
    }

    crunch() {
      this.tone({ freq: 150, to: 70, dur: 0.18, type: "sine", gain: 0.085 });
      this.noise({ dur: 0.23, gain: 0.055, freq: 720, q: 0.7 });
      this.tone({ freq: 500, to: 760, dur: 0.17, type: "triangle", gain: 0.04, delay: 0.05 });
      this.tone({ freq: 760, to: 1010, dur: 0.18, type: "triangle", gain: 0.035, delay: 0.14 });
    }

    win() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        this.tone({ freq, to: freq, dur: 0.24, type: "triangle", gain: 0.075, delay: i * 0.105 });
      });
      this.tone({ freq: 1318.5, to: 1318.5, dur: 0.45, type: "sine", gain: 0.045, delay: 0.45 });
      this.noise({ dur: 0.28, gain: 0.022, freq: 3600, q: 0.4, delay: 0.38 });
    }

    lose() {
      this.tone({ freq: 400, to: 300, dur: 0.16, type: "triangle", gain: 0.07, delay: 0.1 });
      this.tone({ freq: 300, to: 210, dur: 0.17, type: "triangle", gain: 0.065, delay: 0.25 });
      this.tone({ freq: 210, to: 120, dur: 0.28, type: "sine", gain: 0.065, delay: 0.41 });
      this.noise({ dur: 0.3, gain: 0.028, freq: 850, q: 0.5, delay: 0.1 });
    }

    escapeStart() {
      this.tone({ freq: 380, to: 880, dur: 0.28, type: "sawtooth", gain: 0.035 });
      this.noise({ dur: 0.4, gain: 0.04, freq: 1600, q: 0.5 });
    }

    initScratch() {
      const ctx = this.ensure();
      if (!ctx || this.scratchSource) return;
      try {
        if (!this.noiseBuffer) {
          const len = Math.floor(ctx.sampleRate * 0.5);
          this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
          const data = this.noiseBuffer.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 1450;
        filter.Q.value = 0.7;
        const g = ctx.createGain();
        g.gain.value = 0.0001;
        src.connect(filter);
        filter.connect(g);
        g.connect(this.master);
        src.start();
        this.scratchSource = src;
        this.scratchGain = g;
        this.scratchFilter = filter;
      } catch (error) {
        this.scratchSource = null;
        this.scratchGain = null;
      }
    }

    scratchOn() {
      const ctx = this.ensure();
      if (!ctx) return;
      this.initScratch();
      if (!this.scratchGain) return;
      try {
        const now = ctx.currentTime;
        if (this.scratchFilter) this.scratchFilter.frequency.setTargetAtTime(1250 + Math.random() * 700, now, 0.04);
        this.scratchGain.gain.cancelScheduledValues(now);
        this.scratchGain.gain.setTargetAtTime(0.018, now, 0.025);
      } catch (error) {
        /* ничего */
      }
    }

    scratchOff() {
      if (!this.ctx || !this.scratchGain) return;
      try {
        const now = this.ctx.currentTime;
        this.scratchGain.gain.cancelScheduledValues(now);
        this.scratchGain.gain.setTargetAtTime(0.0001, now, 0.025);
      } catch (error) {
        /* ничего */
      }
    }
  }

  // -------------------------------------------------------------------------
  //  Ссылки на DOM
  // -------------------------------------------------------------------------

  const $ = (id) => document.getElementById(id);
  const els = {
    stage: $("gameStage"),
    canvas: $("gameCanvas"),
    nib: $("nib"),
    penMeter: $("penMeter"),
    penLabel: $("penLabel"),
    penFill: $("penFill"),
    penValue: $("penValue"),
    bubble: $("antBubble"),
    factNote: $("factNote"),
    factText: $("factText"),
    countdown: $("countdown"),
    countdownNum: $("countdownNum"),
    countdownSub: $("countdownSub"),
    toast: $("toast"),
    overlay: $("overlay"),
    confettiLayer: $("confettiLayer"),
    ovBadge: $("ovBadge"),
    ovKicker: $("ovKicker"),
    ovTitle: $("ovTitle"),
    ovText: $("ovText"),
    ovStats: $("ovStats"),
    ovPrimary: $("ovPrimary"),
    ovPrimaryIcon: $("ovPrimaryIcon"),
    ovPrimaryLabel: $("ovPrimaryLabel"),
    ovSecondary: $("ovSecondary"),
    timerWrap: document.querySelector(".timer"),
    timerValue: $("timerValue"),
    timerFill: $("timerFill"),
    hudGoal: $("hudGoal"),
    inkGauge: $("inkGauge"),
    inkValue: $("inkValue"),
    inkTrack: $("inkTrack"),
    inkFill: $("inkFill"),
    pauseHudBtn: $("pauseHudBtn"),
    primaryBtn: $("primaryBtn"),
    primaryIcon: $("primaryIcon"),
    primaryLabel: $("primaryLabel"),
    levelMeta: $("levelMeta"),
    levelDiff: $("levelDiff"),
    levelTitle: $("levelTitle"),
    levelDesc: $("levelDesc"),
    stepThreeTitle: $("stepThreeTitle"),
    stepThreeText: $("stepThreeText"),
    progressText: $("progressText"),
    levelBtns: Array.from(document.querySelectorAll(".level-btn")),
    helpBtn: $("helpBtn"),
    helpDialog: $("helpDialog"),
    helpCloseIcon: $("helpCloseIcon"),
    helpCloseBtn: $("helpCloseBtn"),
    soundBtn: $("soundBtn"),
    fullscreenBtn: $("fullscreenBtn"),
    liveStatus: $("liveStatus"),
  };

  const ctx = els.canvas.getContext("2d");
  const sound = new SoundEngine();
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

  // -------------------------------------------------------------------------
  //  Мир, состояние и сохранение
  // -------------------------------------------------------------------------

  const world = {
    w: 0,
    h: 0,
    dpr: 1,
    unit: 1,
    inset: 18,
    field: { x: 0, y: 0, w: 0, h: 0 },
    wallHalf: WALL_HALF_UNITS,
    antR: ANT_RADIUS_UNITS,
  };

  const state = {
    mode: "ready",
    levelIndex: 0,
    level: LEVELS[0],
    timeLeft: 20,
    gameTime: 0,
    inkInitial: 1,
    inkLeft: 1,
    strokes: [],
    segments: [],
    activeStroke: null,
    activePointerId: null,
    pointerPos: null,
    strokeTime: 0,
    cooldownLeft: 0,
    restHintShown: false,
    nav: null,
    navDirty: true,
    navTimer: 0,
    trapTimer: 0,
    holes: [],
    gnawHintShown: false,
    holeHintShown: false,
    ants: [],
    particles: [],
    footprints: [],
    hasDrawn: false,
    countdownLeft: 0,
    countdownShown: -1,
    goFlash: 0,
    escapeTimer: 0,
    escapeAntId: -1,
    escapeDir: { x: 0, y: 0 },
    bubbleKey: "",
    bubbleSize: { w: 0, h: 0 },
    lastBumpSoundAt: -10,
    toastTimer: 0,
    overlayMode: null,
    closeHintCooldown: -10,
  };

  const hudCache = {
    seconds: -1,
    pct: -1,
    low: null,
    inkLow: null,
    lastClock: "",
    penLabel: "",
    penValue: "",
    penCooling: null,
  };

  function loadProgress() {
    const fallback = { completed: [], bestInk: {}, muted: false };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback;
      const completed = Array.isArray(parsed.completed)
        ? parsed.completed.filter((id) => [1, 2, 3].includes(id))
        : [];
      const bestInk = {};
      if (parsed.bestInk && typeof parsed.bestInk === "object") {
        for (const key of Object.keys(parsed.bestInk)) {
          const value = Number(parsed.bestInk[key]);
          if (Number.isFinite(value)) bestInk[key] = clamp(Math.round(value), 0, 100);
        }
      }
      return { completed: Array.from(new Set(completed)), bestInk, muted: Boolean(parsed.muted) };
    } catch (error) {
      return fallback;
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (error) {
      /* приватный режим или запрет хранилища — просто играем без сохранения */
    }
  }

  let progress = loadProgress();
  let backgroundCanvas = null;
  let lastFrameTime = 0;
  let resizeQueued = false;

  // -------------------------------------------------------------------------
  //  Размеры сцены и фоновый холст
  // -------------------------------------------------------------------------

  function updateNibSize() {
    const size = clamp(world.wallHalf * 2 + 3, 16, 28);
    els.nib.style.setProperty("--nib-size", `${size.toFixed(1)}px`);
  }

  function applyWorldSize(width, height, dpr) {
    world.w = width;
    world.h = height;
    world.dpr = dpr;
    world.unit = clamp(Math.min(width, height) / 600, 0.74, 1.35);
    world.inset = clamp(Math.min(width, height) * 0.034, 10, 26);
    world.field = {
      x: world.inset,
      y: world.inset,
      w: width - world.inset * 2,
      h: height - world.inset * 2,
    };
    world.wallHalf = WALL_HALF_UNITS * world.unit;
    world.antR = ANT_RADIUS_UNITS * world.unit;

    const cw = Math.max(1, Math.round(width * dpr));
    const ch = Math.max(1, Math.round(height * dpr));
    if (els.canvas.width !== cw || els.canvas.height !== ch) {
      els.canvas.width = cw;
      els.canvas.height = ch;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }

  function scaleContent(sx, sy, su) {
    for (const stroke of state.strokes) {
      for (const p of stroke.points) {
        p.x *= sx;
        p.y *= sy;
      }
    }
    rebuildSegments();

    for (const ant of state.ants) {
      ant.x *= sx;
      ant.y *= sy;
      ant.vx *= su;
      ant.vy *= su;
      ant.radius = world.antR * (ant.size || 1);
      if (ant.target) {
        ant.target.x *= sx;
        ant.target.y *= sy;
      }
      if (ant.gnaw) {
        ant.gnaw.wallX *= sx;
        ant.gnaw.wallY *= sy;
        ant.gnaw.standX *= sx;
        ant.gnaw.standY *= sy;
      }
    }
    for (const hole of state.holes) {
      hole.x *= sx;
      hole.y *= sy;
      hole.r *= su;
    }
    for (const fp of state.footprints) {
      fp.x *= sx;
      fp.y *= sy;
    }
    for (const p of state.particles) {
      p.x *= sx;
      p.y *= sy;
      p.vx *= su;
      p.vy *= su;
    }

    if (state.level) {
      const inkRatio = state.inkInitial > 0 ? state.inkLeft / state.inkInitial : 0;
      state.inkInitial = state.level.ink * world.unit;
      state.inkLeft = clamp(inkRatio, 0, 1) * state.inkInitial;
    }
    hudCache.seconds = -1;
    hudCache.pct = -1;
    state.bubbleSize = { w: 0, h: 0 };
    state.nav = null;
    state.navDirty = true;
    state.navTimer = 0;
    state.trapTimer = 0;
  }

  function measureAndResize(initial = false) {
    const rect = els.stage.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (width === world.w && height === world.h && dpr === world.dpr) return;

    const oldW = world.w;
    const oldH = world.h;
    const oldUnit = world.unit;
    const hadWorld = oldW > 0 && oldH > 0 && state.level !== null;

    if (!initial && hadWorld) {
      const active = state.mode === "playing" || state.mode === "escaping" || state.mode === "countdown";
      if (active) endStroke(false);
      if (state.mode === "playing") {
        pauseGame({ silent: true });
      }
    }

    const sx = oldW > 0 ? width / oldW : 1;
    const sy = oldH > 0 ? height / oldH : 1;
    applyWorldSize(width, height, dpr);
    const su = oldUnit > 0 ? world.unit / oldUnit : 1;

    if (!initial && hadWorld) scaleContent(sx, sy, su);

    updateNibSize();
    buildBackground();
    refreshBubble(true);
    draw();
  }

  function scheduleResize() {
    if (resizeQueued) return;
    resizeQueued = true;
    window.requestAnimationFrame(() => {
      resizeQueued = false;
      measureAndResize(false);
    });
  }

  function buildBackground() {
    const W = world.w;
    const H = world.h;
    const dpr = world.dpr;
    const u = world.unit;
    const f = world.field;
    if (W < 20 || H < 20) return;

    backgroundCanvas = document.createElement("canvas");
    backgroundCanvas.width = Math.max(1, Math.round(W * dpr));
    backgroundCanvas.height = Math.max(1, Math.round(H * dpr));
    const bctx = backgroundCanvas.getContext("2d");
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Лесная рамка вокруг листа.
    bctx.fillStyle = "#1c4b3c";
    bctx.fillRect(0, 0, W, H);

    // Точки-огоньки по краю рамки.
    bctx.fillStyle = "rgba(243, 191, 67, 0.78)";
    const gap = 48 * u;
    for (let x = f.x + 22 * u; x < f.x + f.w - 8 * u; x += gap) {
      bctx.beginPath();
      bctx.arc(x, f.y * 0.5, 1.55 * u, 0, TAU);
      bctx.fill();
      bctx.beginPath();
      bctx.arc(x + gap * 0.5, H - f.y * 0.5, 1.55 * u, 0, TAU);
      bctx.fill();
    }
    for (let y = f.y + 22 * u; y < f.y + f.h - 8 * u; y += gap) {
      bctx.beginPath();
      bctx.arc(f.x * 0.5, y, 1.55 * u, 0, TAU);
      bctx.fill();
      bctx.beginPath();
      bctx.arc(W - f.x * 0.5, y + gap * 0.5, 1.55 * u, 0, TAU);
      bctx.fill();
    }

    // Лист, на котором бегает Усач.
    const fieldRadius = 13 * u;
    roundRectPath(bctx, f.x, f.y, f.w, f.h, fieldRadius);
    bctx.fillStyle = "#f8f1e1";
    bctx.fill();
    bctx.save();
    roundRectPath(bctx, f.x, f.y, f.w, f.h, fieldRadius);
    bctx.clip();

    // Тёплое солнечное пятно и мягкая зелень.
    blobPath(bctx, f.x + f.w * 0.86, f.y + f.h * 0.14, f.w * 0.3, f.h * 0.34, 7311);
    bctx.fillStyle = "rgba(247, 211, 112, 0.34)";
    bctx.fill();
    blobPath(bctx, f.x + f.w * 0.07, f.y + f.h * 0.96, f.w * 0.31, f.h * 0.32, 9327);
    bctx.fillStyle = "rgba(169, 198, 157, 0.36)";
    bctx.fill();
    blobPath(bctx, f.x + f.w * 0.73, f.y + f.h * 0.95, f.w * 0.2, f.h * 0.17, 12491);
    bctx.fillStyle = "rgba(191, 220, 220, 0.34)";
    bctx.fill();

    // Едва заметная клетка в точку.
    const gridStep = 29 * u;
    bctx.fillStyle = "rgba(93, 84, 64, 0.16)";
    for (let y = f.y + 16 * u; y < f.y + f.h - 5 * u; y += gridStep) {
      for (let x = f.x + 16 * u; x < f.x + f.w - 5 * u; x += gridStep) {
        bctx.beginPath();
        bctx.arc(x, y, 1.15 * u, 0, TAU);
        bctx.fill();
      }
    }

    // Пунктирная тропинка, которая вьётся по листу.
    const trailNorm = [
      [0.05, 0.83],
      [0.23, 0.66],
      [0.41, 0.78],
      [0.57, 0.59],
      [0.77, 0.57],
      [0.94, 0.27],
    ];
    const trail = trailNorm.map(([nx, ny]) => ({ x: f.x + nx * f.w, y: f.y + ny * f.h }));
    bctx.save();
    bctx.beginPath();
    bctx.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length - 1; i++) {
      const nx = (trail[i].x + trail[i + 1].x) / 2;
      const ny = (trail[i].y + trail[i + 1].y) / 2;
      bctx.quadraticCurveTo(trail[i].x, trail[i].y, nx, ny);
    }
    bctx.lineTo(trail[trail.length - 1].x, trail[trail.length - 1].y);
    bctx.lineWidth = 3.1 * u;
    bctx.lineCap = "round";
    bctx.setLineDash([0.5 * u, 11.5 * u]);
    bctx.strokeStyle = "rgba(152, 132, 95, 0.62)";
    bctx.stroke();
    bctx.restore();

    // Крошки и маленькие камешки — просто для настроения.
    const decor = mulberry32(48271);
    const crumbs = [
      [0.09, 0.14],
      [0.91, 0.59],
      [0.68, 0.9],
      [0.34, 0.12],
      [0.84, 0.84],
      [0.18, 0.48],
    ];
    for (const [nx, ny] of crumbs) {
      const cx = f.x + nx * f.w;
      const cy = f.y + ny * f.h;
      const r = (2.2 + decor() * 2) * u;
      bctx.fillStyle = "rgba(174, 132, 86, 0.34)";
      bctx.beginPath();
      bctx.ellipse(cx, cy, r * 1.25, r, decor() * 3, 0, TAU);
      bctx.fill();
      bctx.fillStyle = "rgba(255, 247, 230, 0.48)";
      bctx.beginPath();
      bctx.arc(cx - r * 0.25, cy - r * 0.3, r * 0.28, 0, TAU);
      bctx.fill();
    }

    // Несколько травинок у нижнего края.
    bctx.strokeStyle = "rgba(86, 124, 88, 0.42)";
    bctx.lineWidth = 2.2 * u;
    bctx.lineCap = "round";
    const tufts = [
      [0.055, 0.955, 1],
      [0.7, 0.07, -1],
      [0.95, 0.7, -1],
    ];
    for (const [nx, ny, dir] of tufts) {
      const bx = f.x + nx * f.w;
      const by = f.y + ny * f.h;
      for (let k = -1; k <= 1; k++) {
        bctx.beginPath();
        bctx.moveTo(bx + k * 3 * u, by);
        bctx.quadraticCurveTo(bx + (k * 4 + dir * 2) * u, by - 7 * u, bx + (k * 5 + dir * 4) * u, by - (11 + Math.abs(k) * 2) * u);
        bctx.stroke();
      }
    }

    bctx.restore();

    // Чёткая рамка листа.
    roundRectPath(bctx, f.x, f.y, f.w, f.h, fieldRadius);
    bctx.lineWidth = 3.4 * u;
    bctx.strokeStyle = "#1e231d";
    bctx.stroke();
  }

  // -------------------------------------------------------------------------
  //  Сборка уровня и переходы состояний
  // -------------------------------------------------------------------------

  function maxInk() {
    return (state.level ? state.level.ink : 1000) * world.unit;
  }

  function makeAnt(spawn, index, level) {
    const f = world.field;
    const margin = world.antR + 12 * world.unit;
    const p = {
      id: index,
      index,
      x: clamp(f.x + spawn.x * f.w, f.x + margin, f.x + f.w - margin),
      y: clamp(f.y + spawn.y * f.h, f.y + margin, f.y + f.h - margin),
      vx: 0,
      vy: 0,
      angle: spawn.angle || 0,
      initialAngle: typeof spawn.initialAngle === "number" ? spawn.initialAngle : null,
      size: 1,
      radius: world.antR,
      colors: ANT_TINTS[index % ANT_TINTS.length],
      sizeSpeed: level.spawns.length > 1 ? 0.96 + (index % 3) * 0.035 : 1,
      target: null,
      targetTtl: 0,
      steerDir: { x: Math.cos(spawn.angle || 0), y: Math.sin(spawn.angle || 0) },
      steerTimer: 0,
      pulseAt: Infinity,
      alertAt: Infinity,
      sprintUntil: -1,
      alertNotified: false,
      legPhase: index * 1.7,
      antennaPhase: index * 2.1,
      bump: 0,
      hitCooldown: -1,
      footTimer: index * 0.07,
      escaping: false,
      gnaw: null,
      gnawCooldownUntil: 0,
    };
    return p;
  }

  function rebuildSegments() {
    state.segments.length = 0;
    for (const stroke of state.strokes) {
      const pts = stroke.points;
      if (pts.length === 1) {
        const p = pts[0];
        state.segments.push({ ax: p.x, ay: p.y, bx: p.x, by: p.y });
      } else {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          state.segments.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y });
        }
      }
    }
  }

  function clearTransientHud() {
    hideToast();
    hideOverlay();
    hideCountdown();
    els.nib.classList.remove("is-visible", "is-down", "is-blocked", "is-charging", "is-cooling");
  }

  function buildLevel(index, mode = "ready") {
    endStroke(false);
    clearTransientHud();
    state.levelIndex = clamp(index, 0, LEVELS.length - 1);
    state.level = LEVELS[state.levelIndex];
    state.mode = mode;
    state.timeLeft = state.level.duration;
    state.gameTime = 0;
    state.inkInitial = maxInk();
    state.inkLeft = state.inkInitial;
    state.strokes = [];
    state.segments = [];
    state.activeStroke = null;
    state.activePointerId = null;
    state.pointerPos = null;
    state.strokeTime = 0;
    state.cooldownLeft = 0;
    state.restHintShown = false;
    state.nav = null;
    state.navDirty = true;
    state.navTimer = 0;
    state.trapTimer = 0;
    state.holes = [];
    state.gnawHintShown = false;
    state.holeHintShown = false;
    state.particles = [];
    state.footprints = [];
    state.hasDrawn = false;
    state.countdownLeft = 0;
    state.countdownShown = -1;
    state.goFlash = 0;
    state.escapeTimer = 0;
    state.escapeAntId = -1;
    state.escapeDir = { x: 0, y: 0 };
    state.bubbleKey = "";
    state.bubbleSize = { w: 0, h: 0 };
    state.lastBumpSoundAt = -10;
    state.overlayMode = null;
    hudCache.seconds = -1;
    hudCache.pct = -1;
    hudCache.low = null;
    hudCache.inkLow = null;
    hudCache.lastClock = "";
    hudCache.penLabel = "";
    hudCache.penValue = "";
    hudCache.penCooling = null;
    state.ants = state.level.spawns.map((spawn, i) => makeAnt(spawn, i, state.level));

    syncLevelTexts();
    if (mode === "countdown") {
      beginCountdown();
    } else {
      syncChrome();
      updateHud();
      refreshBubble(true);
    }
  }

  function syncLevelTexts() {
    const lv = state.level;
    const n = state.levelIndex + 1;
    els.levelMeta.textContent = `Задание ${n} из 3`;
    els.levelDiff.textContent = lv.difficulty;
    els.levelTitle.textContent = lv.name;
    els.levelDesc.textContent = lv.desc;
    els.hudGoal.textContent = lv.hudGoal;
    els.factText.textContent = lv.fact;
    els.stepThreeTitle.textContent = `Продержись ${lv.duration} ${secondsWord(lv.duration)}`;
    els.stepThreeText.textContent = lv.stepThree;

    const caught = progress.completed.length;
    els.progressText.textContent = `Пройдено ${caught} из 3`;

    for (const btn of els.levelBtns) {
      const idx = Number(btn.dataset.level);
      const active = idx === state.levelIndex;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.toggle("is-done", progress.completed.includes(LEVELS[idx].id));
      const meta = btn.querySelector(".level-btn__name").textContent.trim();
      const sub = btn.querySelector(".level-btn__sub").textContent.trim();
      btn.setAttribute("aria-label", `${meta}, ${sub}${active ? ", выбрано" : ""}`);
    }
  }

  function beginCountdown() {
    state.mode = "countdown";
    state.countdownLeft = COUNTDOWN_SECONDS;
    state.countdownShown = -1;
    state.goFlash = 0;
    hideOverlay();
    els.countdown.classList.remove("is-go");
    els.countdown.classList.add("is-visible");
    els.countdownNum.classList.remove("is-pop");
    els.countdownSub.textContent = "Усач уже разминается";
    renderCountdown(true);
    syncChrome();
    updateHud();
    window.setTimeout(keepStageInView, 90);
  }

  function keepStageInView() {
    if (state.mode !== "countdown" && state.mode !== "playing") return;
    const rect = els.stage.getBoundingClientRect();
    if (rect.top < 4 || rect.bottom > window.innerHeight - 4) {
      const behavior = reducedMotion ? "auto" : "smooth";
      els.stage.scrollIntoView({ behavior, block: "nearest" });
    }
  }

  function renderCountdown(force = false) {
    const n = clamp(Math.ceil(state.countdownLeft - 0.0001), 1, COUNTDOWN_SECONDS);
    if (!force && n === state.countdownShown) return;
    state.countdownShown = n;
    els.countdownNum.textContent = String(n);
    els.countdownNum.classList.remove("is-pop");
    // Принудительный reflow перезапускает анимацию цифры.
    void els.countdownNum.offsetWidth;
    els.countdownNum.classList.add("is-pop");
    sound.countTick(n);
    announce(`Приготовься. ${n}.`);
  }

  function startPlaying() {
    state.mode = "playing";
    state.gameTime = 0;
    state.timeLeft = state.level.duration;
    state.goFlash = GO_FLASH;
    for (const ant of state.ants) {
      ant.target = null;
      ant.targetTtl = 0;
      ant.steerTimer = 0;
      ant.sprintUntil = -1;
      ant.hitCooldown = -1;
      ant.pulseAt = rand(state.level.pulse[0], state.level.pulse[1]);
      ant.alertAt = ant.pulseAt - 0.65;
      ant.alertNotified = false;
    }
    els.countdown.classList.add("is-visible", "is-go");
    els.countdownNum.textContent = "Рисуй!";
    els.countdownNum.classList.remove("is-pop");
    void els.countdownNum.offsetWidth;
    els.countdownNum.classList.add("is-pop");
    sound.go();
    announce("Старт! Рисуй стены и не выпускай Усача за рамку.");
    syncChrome();
    updateHud();
  }

  function hideCountdown() {
    els.countdown.classList.remove("is-visible", "is-go");
  }

  function pauseGame(options = {}) {
    if (state.mode !== "playing") return;
    state.mode = "paused";
    endStroke(false);
    hideCountdown();
    if (!options.silent) sound.pause();
    showOverlay("paused", { silent: Boolean(options.silent) });
    syncChrome();
    updateHud();
    announce("Пауза. Игра остановлена.");
  }

  function resumeGame() {
    if (state.mode !== "paused") return;
    state.mode = "playing";
    state.goFlash = 0;
    hideOverlay();
    hideCountdown();
    lastFrameTime = performance.now();
    sound.click();
    syncChrome();
    updateHud();
    announce("Игра продолжается.");
  }

  function togglePause() {
    if (state.mode === "playing") pauseGame();
    else if (state.mode === "paused") resumeGame();
  }

  function runAction(action) {
    if (!action) return;
    if (action === "start" && state.mode === "ready") {
      sound.click();
      buildLevel(state.levelIndex, "countdown");
    } else if (action === "pause") {
      pauseGame();
    } else if (action === "resume") {
      resumeGame();
    } else if (action === "retry") {
      sound.click();
      buildLevel(state.levelIndex, "countdown");
    } else if (action === "next") {
      sound.click();
      buildLevel(Math.min(state.levelIndex + 1, LEVELS.length - 1), "countdown");
    } else if (action === "home") {
      sound.click();
      buildLevel(0, "ready");
    } else if (action === "ready") {
      sound.click();
      buildLevel(state.levelIndex, "ready");
    }
  }

  function beginEscape(ant) {
    if (state.mode !== "playing") return;
    state.mode = "escaping";
    state.escapeTimer = 0;
    state.escapeAntId = ant.id;
    const len = Math.hypot(ant.vx, ant.vy);
    if (len > 1) {
      state.escapeDir = { x: ant.vx / len, y: ant.vy / len };
    } else {
      state.escapeDir = { x: Math.cos(ant.angle), y: Math.sin(ant.angle) };
    }
    ant.escaping = true;
    endStroke(false);
    hideCountdown();
    sound.escapeStart();
    syncChrome();
    announce("Усач пересёк рамку и выбегает!");
  }

  function finishLoss() {
    if (state.mode === "lost" || state.mode === "won") return;
    state.mode = "lost";
    endStroke(false);
    hideCountdown();
    sound.lose();
    showOverlay("lost");
    syncChrome();
    updateHud();
    announce("Усач на свободе. Попытка не удалась, но можно попробовать ещё раз.");
  }

  function finishWin() {
    if (state.mode === "won" || state.mode === "lost") return;
    const inkPct = state.inkInitial > 0 ? Math.round(clamp(state.inkLeft / state.inkInitial, 0, 1) * 100) : 0;
    state.mode = "won";
    state.timeLeft = 0;
    state.goFlash = 0;
    endStroke(false);
    hideCountdown();
    const id = state.level.id;
    if (!progress.completed.includes(id)) progress.completed.push(id);
    progress.bestInk[id] = Math.max(Number(progress.bestInk[id]) || 0, inkPct);
    saveProgress();
    sound.win();
    syncLevelTexts();
    showOverlay("won");
    syncChrome();
    updateHud();
    announce(`Задание пройдено! ${state.level.winTitle} В запасе ${inkPct}% чернил.`);
  }

  // -------------------------------------------------------------------------
  //  Интерфейс: боковая панель, HUD, подсказки
  // -------------------------------------------------------------------------

  function primaryConfig() {
    const hasNext = state.levelIndex < LEVELS.length - 1;
    switch (state.mode) {
      case "ready":
        return { label: "Начать игру", icon: "play", action: "start", disabled: false };
      case "countdown":
        return { label: "Приготовься…", icon: "wait", action: "", disabled: true };
      case "playing":
        return { label: "Пауза", icon: "pause", action: "pause", disabled: false };
      case "paused":
        return { label: "Продолжить", icon: "play", action: "resume", disabled: false };
      case "escaping":
        return { label: "Усач убегает…", icon: "wait", action: "", disabled: true };
      case "won":
        return hasNext
          ? { label: "Следующий уровень", icon: "play", action: "next", disabled: false }
          : { label: "Ещё раз", icon: "retry", action: "retry", disabled: false };
      case "lost":
        return { label: "Попробовать снова", icon: "retry", action: "retry", disabled: false };
      default:
        return { label: "Начать игру", icon: "play", action: "start", disabled: false };
    }
  }

  function setButtonContent(iconEl, labelEl, config) {
    iconEl.innerHTML = ICONS[config.icon] || ICONS.play;
    labelEl.textContent = config.label;
  }

  function syncChrome() {
    const cfg = primaryConfig();
    setButtonContent(els.primaryIcon, els.primaryLabel, cfg);
    els.primaryBtn.disabled = cfg.disabled;
    els.primaryBtn.dataset.action = cfg.action;

    const canPause = state.mode === "playing" || state.mode === "paused";
    els.pauseHudBtn.disabled = !canPause;
    els.pauseHudBtn.classList.toggle("is-paused", state.mode === "paused");
    els.pauseHudBtn.setAttribute(
      "aria-label",
      state.mode === "paused" ? "Продолжить игру" : "Поставить игру на паузу"
    );

    const locked = !(state.mode === "ready" || state.mode === "won" || state.mode === "lost");
    for (const btn of els.levelBtns) btn.disabled = locked;

    els.factNote.hidden = state.mode !== "ready";
    els.penMeter.classList.toggle("is-visible", state.mode === "playing");

    els.pauseHudBtn.dataset.action = state.mode === "paused" ? "resume" : "pause";
    refreshBubble(true);
    updateHud();
  }

  function updateHud() {
    if (!state.level) return;
    const lv = state.level;
    const seconds = clamp(Math.ceil(state.timeLeft - 0.0001), 0, lv.duration);
    if (seconds !== hudCache.seconds) {
      hudCache.seconds = seconds;
      const clock = formatClock(state.timeLeft);
      if (clock !== hudCache.lastClock) {
        hudCache.lastClock = clock;
        els.timerValue.textContent = clock;
      }
      els.timerWrap.setAttribute("aria-label", `Осталось ${seconds} ${secondsWord(seconds)}`);
    }
    const clock = formatClock(state.timeLeft);
    if (clock !== hudCache.lastClock) {
      hudCache.lastClock = clock;
      els.timerValue.textContent = clock;
    }
    els.timerFill.style.width = `${clamp((state.timeLeft / lv.duration) * 100, 0, 100).toFixed(2)}%`;

    const timeLow = (state.mode === "playing" || state.mode === "paused") && state.timeLeft <= 5.001;
    if (timeLow !== hudCache.low) {
      hudCache.low = timeLow;
      els.timerWrap.classList.toggle("is-low", timeLow);
    }

    const pct = state.inkInitial > 0 ? clamp(state.inkLeft / state.inkInitial, 0, 1) * 100 : 0;
    const pctRounded = Math.round(pct);
    if (pctRounded !== hudCache.pct) {
      hudCache.pct = pctRounded;
      els.inkValue.textContent = `${pctRounded}%`;
      els.inkTrack.setAttribute("aria-valuenow", String(pctRounded));
    }
    els.inkFill.style.width = `${pct.toFixed(2)}%`;
    const inkLow = pct <= 25.001;
    if (inkLow !== hudCache.inkLow) {
      hudCache.inkLow = inkLow;
      els.inkGauge.classList.toggle("is-low", inkLow);
    }

    updatePenUi();
  }

  function updatePenUi() {
    const cooling = state.cooldownLeft > 0;
    let progress = 1;
    let remaining = MAX_STROKE_TIME;
    let label = "Перо";

    if (cooling) {
      progress = clamp(1 - state.cooldownLeft / PEN_COOLDOWN, 0, 1);
      remaining = state.cooldownLeft;
      label = "Отдых";
    } else if (state.activeStroke) {
      progress = clamp(1 - state.strokeTime / MAX_STROKE_TIME, 0, 1);
      remaining = Math.max(0, MAX_STROKE_TIME - state.strokeTime);
    }

    if (hudCache.penLabel !== label) {
      hudCache.penLabel = label;
      els.penLabel.textContent = label;
    }
    const rounded = Math.ceil(remaining * 10 - 0.0001) / 10;
    const valueText = `${rounded.toFixed(1).replace(".", ",")} с`;
    if (hudCache.penValue !== valueText) {
      hudCache.penValue = valueText;
      els.penValue.textContent = valueText;
    }
    els.penFill.style.width = `${(progress * 100).toFixed(1)}%`;

    if (hudCache.penCooling !== cooling) {
      hudCache.penCooling = cooling;
      els.penMeter.classList.toggle("is-cooling", cooling);
    }
    els.nib.style.setProperty("--pen-progress", progress.toFixed(3));
    els.nib.classList.toggle("is-charging", Boolean(state.activeStroke));
    els.nib.classList.toggle("is-cooling", cooling);
  }

  function announce(text) {
    if (!els.liveStatus) return;
    els.liveStatus.textContent = "";
    window.setTimeout(() => {
      els.liveStatus.textContent = text;
    }, 30);
  }

  function showToast(text, duration = 2300) {
    window.clearTimeout(state.toastTimer);
    els.toast.textContent = text;
    els.toast.classList.add("is-visible");
    state.toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, duration);
  }

  function hideToast() {
    window.clearTimeout(state.toastTimer);
    els.toast.classList.remove("is-visible");
  }

  // -------------------------------------------------------------------------
  //  Реплика Усача
  // -------------------------------------------------------------------------

  function bubbleTextForState() {
    if (state.mode === "ready") {
      return coarsePointer
        ? "Привет! Я Усач. Обведи меня пальцем — и я не убегу!"
        : "Привет! Я Усач. Обведи меня — и я не убегу!";
    }
    if (state.mode === "playing" && !state.hasDrawn && state.gameTime < HINT_TIME) {
      return coarsePointer
        ? "Зажми палец и веди вокруг меня!"
        : "Зажми кнопку мыши и веди вокруг меня!";
    }
    return null;
  }

  function refreshBubble(force = false) {
    const text = bubbleTextForState();
    const key = text ? `${state.mode}|${text}` : "";
    if (force || key !== state.bubbleKey) {
      state.bubbleKey = key;
      if (text) els.bubble.textContent = text;
      els.bubble.classList.toggle("is-visible", Boolean(text));
      state.bubbleSize = { w: 0, h: 0 };
    }
    if (!text) return;

    const ant = state.ants[0];
    if (!ant || world.w < 20) return;
    if (!state.bubbleSize.w) {
      const r = els.bubble.getBoundingClientRect();
      state.bubbleSize = { w: Math.max(1, r.width), h: Math.max(1, r.height) };
    }
    const bw = state.bubbleSize.w;
    const bh = state.bubbleSize.h;
    const gapX = 32 * world.unit;
    const gapY = 26 * world.unit;
    let left = ant.x + gapX;
    let side = "right";
    if (left + bw > world.w - 10) {
      left = ant.x - gapX - bw;
      side = "left";
    }
    let top = ant.y - gapY - bh;
    if (top + bh > world.h - 10) top = world.h - 10 - bh;
    if (top < 10) top = 10;
    left = clamp(left, 10, Math.max(10, world.w - bw - 10));
    els.bubble.style.left = `${left.toFixed(1)}px`;
    els.bubble.style.top = `${top.toFixed(1)}px`;
    if (els.bubble.dataset.side !== side) els.bubble.dataset.side = side;
  }

  // -------------------------------------------------------------------------
  //  Итоговые плашки, конфетти, пауза
  // -------------------------------------------------------------------------

  function buildOverlayContent(kind) {
    const lv = state.level;
    const hasNext = state.levelIndex < LEVELS.length - 1;
    const inkPct = state.inkInitial > 0 ? Math.round(clamp(state.inkLeft / state.inkInitial, 0, 1) * 100) : 0;

    if (kind === "paused") {
      return {
        tone: "pause",
        badge: ICONS.pauseBig,
        kicker: "Передышка",
        title: "Усач тоже присел отдохнуть",
        text: "Игра на паузе. Продолжь, когда будешь готов вернуться к погоне.",
        stats: [],
        primary: { label: "Продолжить", icon: "play", action: "resume" },
        secondary: { label: "Начать заново", action: "retry" },
        confetti: false,
      };
    }

    if (kind === "won") {
      const stats = [
        { icon: "clock", text: `${lv.duration} ${secondsWord(lv.duration)} на листе`, tone: "win" },
        { icon: "drop", text: `${inkPct}% чернил осталось`, tone: "win" },
      ];
      const allDone = progress.completed.length === LEVELS.length;
      return {
        tone: "win",
        badge: ICONS.trophy,
        kicker: lv.id === 3 && !allDone ? "Задание 3 из 3 пройдено" : lv.winKicker,
        title: lv.winTitle,
        text: lv.winText(lv.duration, inkPct),
        stats,
        primary: hasNext
          ? { label: "Следующий уровень", icon: "play", action: "next" }
          : { label: "Ещё раз", icon: "retry", action: "retry" },
        secondary: hasNext ? { label: "Ещё раз", action: "retry" } : { label: "К первому заданию", action: "home" },
        confetti: true,
      };
    }

    const survived = clamp(lv.duration - state.timeLeft, 0, lv.duration);
    return {
      tone: "lose",
      badge: ICONS.door,
      kicker: `Задание ${state.levelIndex + 1} из 3`,
      title: lv.loseTitle,
      text: "Усач пересёк рамку и вырвался на волю. В следующий раз замкни круг поплотнее — всё получится.",
      stats: [
        { icon: "clock", text: `Удержание: ${formatSurvival(survived)}`, tone: "lose" },
        { icon: "drop", text: `${inkPct}% чернил осталось`, tone: "" },
      ],
      primary: { label: "Попробовать снова", icon: "retry", action: "retry" },
      secondary: { label: "К заданиям", action: "ready" },
      confetti: false,
    };
  }

  function showOverlay(kind) {
    const content = buildOverlayContent(kind);
    state.overlayMode = kind;
    els.overlay.hidden = false;
    els.overlay.dataset.mode = kind;
    els.ovBadge.innerHTML = content.badge;
    els.ovBadge.dataset.tone = content.tone;
    els.ovKicker.textContent = content.kicker;
    els.ovTitle.textContent = content.title;
    els.ovText.textContent = content.text;
    els.ovStats.innerHTML = content.stats
      .map((s) => {
        const toneClass = s.tone ? ` data-tone="${s.tone}"` : "";
        return `<span class="stat-pill"${toneClass}>${ICONS[s.icon] || ICONS.star}<span>${s.text}</span></span>`;
      })
      .join("");
    setButtonContent(els.ovPrimaryIcon, els.ovPrimaryLabel, content.primary);
    els.ovPrimary.dataset.action = content.primary.action;
    els.ovSecondary.hidden = !content.secondary;
    if (content.secondary) {
      els.ovSecondary.textContent = content.secondary.label;
      els.ovSecondary.dataset.action = content.secondary.action;
    } else {
      els.ovSecondary.dataset.action = "";
    }

    els.overlay.classList.remove("is-visible");
    els.confettiLayer.innerHTML = "";
    void els.overlay.offsetWidth;
    window.requestAnimationFrame(() => {
      if (!els.overlay.hidden && els.overlay.dataset.mode === kind) {
        els.overlay.classList.add("is-visible");
      }
    });

    if (content.confetti) launchConfetti();

    window.setTimeout(() => {
      if (els.overlay.dataset.mode === kind && !els.overlay.hidden) {
        els.ovPrimary.focus({ preventScroll: true });
      }
    }, 90);
  }

  function hideOverlay() {
    state.overlayMode = null;
    els.overlay.classList.remove("is-visible");
    els.overlay.hidden = true;
    els.overlay.dataset.mode = "";
    els.confettiLayer.innerHTML = "";
  }

  function launchConfetti() {
    if (reducedMotion) return;
    const colors = ["#f3bf43", "#eb684a", "#bfdcdc", "#b9cdaa", "#f7d77a", "#fff7e6"];
    const shapes = ["", " confetti--round", " confetti--leaf"];
    let html = "";
    for (let i = 0; i < 34; i++) {
      const left = 4 + Math.random() * 92;
      const delay = Math.random() * 0.32;
      const dur = 1.45 + Math.random() * 0.85;
      const dx = Math.round((Math.random() - 0.5) * 170);
      const r0 = Math.round(Math.random() * 360);
      const r1 = r0 + Math.round((Math.random() - 0.5) * 900);
      const shape = shapes[Math.floor(Math.random() * shapes.length)];
      html += `<span class="confetti${shape}" style="--x:${left.toFixed(1)}%;--c:${colors[i % colors.length]};--delay:${delay.toFixed(2)}s;--d:${dur.toFixed(2)}s;--dx:${dx}px;--r0:${r0}deg;--r1:${r1}deg"></span>`;
    }
    els.confettiLayer.innerHTML = html;
  }

  // -------------------------------------------------------------------------
  //  Рисование мышкой и пальцем
  // -------------------------------------------------------------------------

  function canvasPointFromEvent(e) {
    const r = els.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function clampToField(p, padding) {
    const f = world.field;
    return {
      x: clamp(p.x, f.x + padding, f.x + f.w - padding),
      y: clamp(p.y, f.y + padding, f.y + f.h - padding),
    };
  }

  function drawingClearance(ant) {
    return ant.radius + world.wallHalf + 1.9 * world.unit;
  }

  function pointTooCloseToAnt(p) {
    for (const ant of state.ants) {
      const r = drawingClearance(ant);
      const dx = p.x - ant.x;
      const dy = p.y - ant.y;
      if (dx * dx + dy * dy < r * r) return true;
    }
    return false;
  }

  function clipSegmentToAnts(a, b) {
    const ux = b.x - a.x;
    const uy = b.y - a.y;
    const len2 = ux * ux + uy * uy;
    if (len2 < 0.0001) return { t: 1, blockedStart: false, touching: false };
    let tMin = 1;

    for (const ant of state.ants) {
      const r = drawingClearance(ant);
      const fx = a.x - ant.x;
      const fy = a.y - ant.y;
      const c = fx * fx + fy * fy - r * r;
      if (c <= 0) return { t: 0, blockedStart: true, touching: true };
      const bCoef = 2 * (fx * ux + fy * uy);
      const disc = bCoef * bCoef - 4 * len2 * c;
      if (disc < 0) continue;
      const sq = Math.sqrt(disc);
      const t1 = (-bCoef - sq) / (2 * len2);
      if (t1 > 0 && t1 < tMin) tMin = t1;
    }

    if (tMin < 1) {
      tMin = Math.max(0, tMin - 0.015);
      return { t: tMin, blockedStart: tMin <= 0.0001, touching: true };
    }
    return { t: 1, blockedStart: false, touching: false };
  }

  function inkRemainingPct() {
    return state.inkInitial > 0 ? clamp(state.inkLeft / state.inkInitial, 0, 1) * 100 : 0;
  }

  function chargeInk(amount) {
    const before = inkRemainingPct();
    state.inkLeft = Math.max(0, state.inkLeft - amount);
    const after = inkRemainingPct();
    if (before > 25 && after <= 25) {
      sound.inkOut();
      showToast("Осталось меньше четверти чернил — береги линии!", 2300);
    }
  }

  function onPointerDown(e) {
    const isMouse = e.pointerType === "mouse" || e.pointerType === "pen";
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (state.mode !== "playing") {
      if (isMouse) moveNib(e);
      return;
    }
    if (state.activePointerId !== null) return;
    if (state.inkLeft <= 0.55 * world.unit) {
      showToast("Чернила закончились. Остаётся надеяться на уже нарисованные стены!", 2600);
      return;
    }
    e.preventDefault();

    const raw = canvasPointFromEvent(e);
    const padding = world.wallHalf + 0.6 * world.unit;
    const p = clampToField(raw, padding);

    // Если перо ещё отдыхает, нажатие можно удерживать: как только передышка
    // закончится, линия начнётся сама. Проверять дистанцию до Усача будем
    // непосредственно в момент старта линии.
    if (state.cooldownLeft <= 0 && pointTooCloseToAnt(p)) {
      if (state.gameTime - state.closeHintCooldown > 1.8) {
        state.closeHintCooldown = state.gameTime;
        showToast("Начни чуть дальше от Усача — он не даёт себя зачеркнуть.", 1900);
      }
      return;
    }

    try {
      els.canvas.setPointerCapture(e.pointerId);
    } catch (error) {
      /* не во всех браузерах доступно — не страшно */
    }
    state.activePointerId = e.pointerId;
    state.pointerPos = { x: raw.x, y: raw.y };
    if (isMouse) {
      els.nib.style.left = `${raw.x}px`;
      els.nib.style.top = `${raw.y}px`;
      els.nib.classList.add("is-visible");
    }
    if (state.cooldownLeft <= 0) {
      if (!startStrokeAt(p)) releaseHeldPointer();
    }
  }

  function startStrokeAt(p) {
    if (state.activeStroke) return false;
    if (state.inkLeft <= 0.55 * world.unit) return false;
    if (pointTooCloseToAnt(p)) return false;

    const stroke = { points: [p] };
    state.strokes.push(stroke);
    state.activeStroke = stroke;
    state.segments.push({ ax: p.x, ay: p.y, bx: p.x, by: p.y });
    markNavDirty();
    state.hasDrawn = true;
    state.strokeTime = 0;
    chargeInk(1 * world.unit);

    sound.scratchOn();
    els.nib.classList.add("is-down");
    els.nib.classList.remove("is-blocked");
    spawnInkSpray(p.x, p.y, 2);
    return true;
  }

  function restStroke() {
    if (!state.activeStroke) return;
    state.activeStroke = null;
    state.strokeTime = 0;
    state.cooldownLeft = PEN_COOLDOWN;
    sound.scratchOff();
    sound.penRest();
    els.nib.classList.remove("is-down");
    if (!state.restHintShown) {
      state.restHintShown = true;
      showToast("Перо устало: передышка 0,5 секунды — и снова в бой!", 2000);
      announce("Перо устало. Передышка полсекунды.");
    }
    refreshBubble(true);
  }

  function tryResumeHeldStroke() {
    if (
      state.mode !== "playing" ||
      state.activePointerId === null ||
      state.activeStroke ||
      state.cooldownLeft > 0 ||
      !state.pointerPos
    ) {
      return;
    }
    if (state.inkLeft <= 0.55 * world.unit) return;
    const p = clampToField(state.pointerPos, world.wallHalf + 0.6 * world.unit);
    if (pointTooCloseToAnt(p)) return;
    startStrokeAt(p);
  }

  function onPointerMove(e) {
    const raw = canvasPointFromEvent(e);
    const isMouse = e.pointerType === "mouse" || e.pointerType === "pen";

    if (isMouse) {
      const inside = raw.x >= 0 && raw.y >= 0 && raw.x <= world.w && raw.y <= world.h;
      if (inside) moveNib(e, raw);
      else if (state.activePointerId === null) els.nib.classList.remove("is-visible");
    }

    if (state.activePointerId !== e.pointerId) return;
    if (state.mode !== "playing") {
      endStroke(false);
      return;
    }
    e.preventDefault();
    state.pointerPos = { x: raw.x, y: raw.y };

    if (state.activeStroke) {
      let events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [e];
      if (!events || events.length === 0) events = [e];
      for (const ev of events) {
        if (!state.activeStroke) break;
        const pt = canvasPointFromEvent(ev);
        extendStroke(clampToField(pt, world.wallHalf + 0.6 * world.unit));
      }
    } else if (state.cooldownLeft <= 0) {
      tryResumeHeldStroke();
    }
  }

  function moveNib(e, knownRaw) {
    if (e.pointerType === "touch") return;
    if (
      state.mode === "paused" ||
      state.mode === "won" ||
      state.mode === "lost" ||
      state.mode === "escaping" ||
      state.overlayMode
    ) {
      els.nib.classList.remove("is-visible", "is-down", "is-blocked", "is-charging", "is-cooling");
      return;
    }
    const raw = knownRaw || canvasPointFromEvent(e);
    els.nib.style.left = `${raw.x}px`;
    els.nib.style.top = `${raw.y}px`;
    els.nib.classList.add("is-visible");
    const blocked = state.mode !== "playing" || state.inkLeft <= 0;
    els.nib.classList.toggle("is-blocked", blocked);
    els.nib.classList.toggle("is-down", Boolean(state.activeStroke));
  }

  function extendStroke(p) {
    const stroke = state.activeStroke;
    if (!stroke) return;
    const pts = stroke.points;
    const last = pts[pts.length - 1];
    const dx = p.x - last.x;
    const dy = p.y - last.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.65 * world.unit) return;

    if (state.inkLeft <= 0.01) {
      finishInkAndStroke();
      return;
    }

    const clip = clipSegmentToAnts(last, p);
    if (clip.t <= 0.0001) {
      // Усач занял место под пером — линия останавливается.
      endStroke(false);
      return;
    }

    const allowed = dist * clip.t;
    const maxByInk = state.inkLeft;
    let t = clip.t;
    let stoppedByInk = false;

    if (allowed > maxByInk) {
      t = Math.min(t, maxByInk / dist);
      stoppedByInk = true;
    }
    if (t <= 0.0001) {
      finishInkAndStroke();
      return;
    }

    const nx = last.x + dx * t;
    const ny = last.y + dy * t;
    const stepLen = dist * t;
    if (stepLen < 0.35 * world.unit) {
      if (stoppedByInk) finishInkAndStroke();
      return;
    }

    const next = { x: nx, y: ny };
    pts.push(next);
    state.segments.push({ ax: last.x, ay: last.y, bx: next.x, by: next.y });
    markNavDirty();
    chargeInk(stepLen);

    if (Math.random() < 0.55) spawnInkSpray(next.x, next.y, 1);

    if (stoppedByInk) {
      finishInkAndStroke();
      return;
    }
    if (clip.t < 1) {
      endStroke(false);
    }
  }

  function finishInkAndStroke() {
    if (state.activePointerId !== null) endStroke(false);
    if (state.inkLeft <= 0.6 * world.unit) {
      showToast("Чернила закончились! Теперь всё зависит от уже нарисованных стен.", 2600);
    }
  }

  function releaseHeldPointer() {
    state.activeStroke = null;
    state.pointerPos = null;
    if (state.activePointerId !== null) {
      const pid = state.activePointerId;
      state.activePointerId = null;
      try {
        if (els.canvas.hasPointerCapture(pid)) els.canvas.releasePointerCapture(pid);
      } catch (error) {
        /* уже отпущено */
      }
    }
    sound.scratchOff();
    els.nib.classList.remove("is-down");
    if (state.mode !== "ready" && state.mode !== "playing") {
      els.nib.classList.remove("is-visible");
    }
  }

  function endStroke(normal = true) {
    const had = Boolean(state.activeStroke) || state.activePointerId !== null;
    releaseHeldPointer();
    if (had) refreshBubble(true);
    return had;
  }

  function onPointerUp(e) {
    if (e.pointerType === "mouse" || e.pointerType === "pen") {
      moveNib(e);
    }
    if (state.activePointerId === e.pointerId) {
      endStroke(true);
    }
  }

  function onPointerCancel(e) {
    if (state.activePointerId === e.pointerId) endStroke(false);
  }

  function onPointerLeave(e) {
    if (state.activePointerId === null) els.nib.classList.remove("is-visible");
  }

  function spawnInkSpray(x, y, count) {
    for (let i = 0; i < count; i++) {
      if (state.particles.length > 140) return;
      const life = 0.2 + Math.random() * 0.2;
      state.particles.push({
        type: "ink",
        x,
        y,
        vx: rand(-25, 25) * world.unit,
        vy: rand(-35, 8) * world.unit,
        life,
        maxLife: life,
        r: rand(1.2, 2.6) * world.unit,
        color: WALL_COLOR,
      });
    }
  }

  function spawnBumpDust(x, y, nx, ny) {
    for (let i = 0; i < 6; i++) {
      if (state.particles.length > 150) return;
      const life = 0.28 + Math.random() * 0.2;
      state.particles.push({
        type: "dust",
        x: x + nx * 2 * world.unit,
        y: y + ny * 2 * world.unit,
        vx: (nx * rand(25, 65) + rand(-22, 22)) * world.unit,
        vy: (ny * rand(25, 65) + rand(-22, 22)) * world.unit,
        life,
        maxLife: life,
        r: rand(1.6, 3.2) * world.unit,
        color: "#c8b58e",
      });
    }
  }

  // -------------------------------------------------------------------------
  //  Стены и задача «выбраться»: граф проходимости, подгрызание, дыры
  // -------------------------------------------------------------------------

  function markNavDirty() {
    state.navDirty = true;
  }

  function gnawHoleRadius(ant) {
    return ant.radius + world.wallHalf + GNAW_EXTRA_UNITS * world.unit;
  }

  function closestPointOnSegment(px, py, s) {
    const dx = s.bx - s.ax;
    const dy = s.by - s.ay;
    const len2 = dx * dx + dy * dy;
    let t = 0;
    if (len2 > 0.000001) {
      t = clamp(((px - s.ax) * dx + (py - s.ay) * dy) / len2, 0, 1);
    }
    const x = s.ax + dx * t;
    const y = s.ay + dy * t;
    return { x, y, d2: (px - x) * (px - x) + (py - y) * (py - y) };
  }

  function polylineLength(points) {
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      total += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    }
    return total;
  }

  /**
   * Вырезает круг из всех чернильных линий. Линия может распасться на несколько
   * кусков — именно они остаются стенами по краям прогрызенной дыры.
   */
  function cutWallHole(cx, cy, radius) {
    const r2 = radius * radius;
    const oldStrokes = state.strokes;
    const oldActive = state.activeStroke;
    const activeTip = oldActive ? oldActive.points[oldActive.points.length - 1] : null;
    let beforeLength = 0;
    let removedDot = false;
    const kept = [];

    const flush = (stateObj) => {
      if (stateObj.current.length) {
        kept.push({ points: stateObj.current });
        stateObj.current = [];
      }
    };

    for (const stroke of oldStrokes) {
      const pts = stroke.points;
      beforeLength += polylineLength(pts);

      if (pts.length === 1) {
        const p = pts[0];
        if ((p.x - cx) * (p.x - cx) + (p.y - cy) * (p.y - cy) < r2) removedDot = true;
        else kept.push(stroke);
        continue;
      }

      const cursor = { current: [] };
      const pushPoint = (x, y) => {
        const arr = cursor.current;
        const last = arr[arr.length - 1];
        if (!last || (last.x - x) * (last.x - x) + (last.y - y) * (last.y - y) > 1e-8) {
          arr.push({ x, y });
        }
      };

      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const ax = a.x - cx;
        const ay = a.y - cy;
        const A = dx * dx + dy * dy;
        let intervals = [];

        if (A < 1e-9) {
          if (ax * ax + ay * ay >= r2) intervals = [[0, 1]];
        } else {
          const B = 2 * (ax * dx + ay * dy);
          const C = ax * ax + ay * ay - r2;
          const disc = B * B - 4 * A * C;
          if (disc <= 0) {
            const mx = ax + dx * 0.5;
            const my = ay + dy * 0.5;
            if (mx * mx + my * my >= r2) intervals = [[0, 1]];
          } else {
            const sq = Math.sqrt(disc);
            const t1 = clamp((-B - sq) / (2 * A), 0, 1);
            const t2 = clamp((-B + sq) / (2 * A), 0, 1);
            if (t1 > 1e-5) intervals.push([0, t1]);
            if (t2 < 1 - 1e-5) intervals.push([t2, 1]);
          }
        }

        intervals = intervals.filter(([u, v]) => v - u > 1e-5);
        if (intervals.length === 0) {
          flush(cursor);
          continue;
        }

        for (const [u, v] of intervals) {
          const ux = a.x + dx * u;
          const uy = a.y + dy * u;
          if (cursor.current.length) {
            const last = cursor.current[cursor.current.length - 1];
            if ((last.x - ux) * (last.x - ux) + (last.y - uy) * (last.y - uy) > 1e-5) {
              flush(cursor);
            }
          }
          pushPoint(ux, uy);
          pushPoint(a.x + dx * v, a.y + dy * v);
          if (v < 1 - 1e-4) flush(cursor);
        }
      }
      flush(cursor);
    }

    let afterLength = 0;
    for (const st of kept) afterLength += polylineLength(st.points);
    const changed = removedDot || beforeLength - afterLength > 0.01;
    if (!changed) return false;

    state.strokes = kept;
    rebuildSegments();

    // Если игрок в этот момент ведёт линию, стараемся сохранить её продолжение
    // на том куске, где оказался кончик пера.
    if (oldActive) {
      let replacement = null;
      if (activeTip) {
        for (const st of kept) {
          const p = st.points[st.points.length - 1];
          if ((p.x - activeTip.x) * (p.x - activeTip.x) + (p.y - activeTip.y) * (p.y - activeTip.y) < 1e-4) {
            replacement = st;
            break;
          }
        }
      }
      if (replacement) state.activeStroke = replacement;
      else {
        state.activeStroke = null;
        releaseHeldPointer();
      }
    }

    markNavDirty();
    return true;
  }

  function rebuildNavigation() {
    const f = world.field;
    const u = world.unit;
    const cell = Math.max(8, 9.5 * u);
    const cols = Math.max(1, Math.ceil(f.w / cell));
    const rows = Math.max(1, Math.ceil(f.h / cell));
    const blocked = new Uint8Array(cols * rows);
    const reachable = new Uint8Array(cols * rows);

    let maxAntR = world.antR;
    for (const ant of state.ants) maxAntR = Math.max(maxAntR, ant.radius);
    const clearance = maxAntR + world.wallHalf + 0.8 * u;
    const clr2 = clearance * clearance;
    const segs = state.segments;

    for (let si = 0; si < segs.length; si++) {
      const s = segs[si];
      const minX = Math.min(s.ax, s.bx) - clearance;
      const maxX = Math.max(s.ax, s.bx) + clearance;
      const minY = Math.min(s.ay, s.by) - clearance;
      const maxY = Math.max(s.ay, s.by) + clearance;
      const i0 = Math.max(0, Math.floor((minX - f.x) / cell));
      const i1 = Math.min(cols - 1, Math.floor((maxX - f.x) / cell));
      const j0 = Math.max(0, Math.floor((minY - f.y) / cell));
      const j1 = Math.min(rows - 1, Math.floor((maxY - f.y) / cell));
      const dx = s.bx - s.ax;
      const dy = s.by - s.ay;
      const len2 = dx * dx + dy * dy;
      for (let j = j0; j <= j1; j++) {
        const py = f.y + (j + 0.5) * cell;
        for (let i = i0; i <= i1; i++) {
          const idx = j * cols + i;
          if (blocked[idx]) continue;
          const px = f.x + (i + 0.5) * cell;
          let t = 0;
          if (len2 > 0.000001) {
            t = clamp(((px - s.ax) * dx + (py - s.ay) * dy) / len2, 0, 1);
          }
          const ox = px - (s.ax + dx * t);
          const oy = py - (s.ay + dy * t);
          if (ox * ox + oy * oy < clr2) blocked[idx] = 1;
        }
      }
    }

    const queue = new Int32Array(cols * rows);
    let head = 0;
    let tail = 0;
    const seed = (idx) => {
      if (!blocked[idx] && !reachable[idx]) {
        reachable[idx] = 1;
        queue[tail++] = idx;
      }
    };
    for (let i = 0; i < cols; i++) {
      seed(i);
      seed((rows - 1) * cols + i);
    }
    for (let j = 0; j < rows; j++) {
      seed(j * cols);
      seed(j * cols + cols - 1);
    }
    while (head < tail) {
      const idx = queue[head++];
      const i = idx % cols;
      const j = (idx - i) / cols;
      if (i > 0) seed(idx - 1);
      if (i < cols - 1) seed(idx + 1);
      if (j > 0) seed(idx - cols);
      if (j < rows - 1) seed(idx + cols);
    }

    state.nav = { cols, rows, cell, originX: f.x, originY: f.y, blocked, reachable };
  }

  function antHasExit(ant) {
    const nav = state.nav;
    if (!nav) return true;
    const f = world.field;
    if (ant.x <= f.x || ant.x >= f.x + f.w || ant.y <= f.y || ant.y >= f.y + f.h) return true;

    const ci = Math.floor((ant.x - nav.originX) / nav.cell);
    const cj = Math.floor((ant.y - nav.originY) / nav.cell);
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const i = ci + di;
        const j = cj + dj;
        if (i < 0 || j < 0 || i >= nav.cols || j >= nav.rows) continue;
        const idx = j * nav.cols + i;
        if (nav.blocked[idx]) continue;
        if (nav.reachable[idx]) return true;
      }
    }
    return false;
  }

  function updateNavigation(dt) {
    if (state.navDirty) {
      state.navTimer -= dt;
      if (state.navTimer <= 0) {
        rebuildNavigation();
        state.navDirty = false;
        state.navTimer = 0.12;
        state.trapTimer = 0;
      }
    }
    state.trapTimer -= dt;
    if (state.trapTimer <= 0) {
      state.trapTimer = 0.11;
      updateAntTrappedPlans();
    }
  }

  function updateAntTrappedPlans() {
    if (!state.nav) return;
    for (const ant of state.ants) {
      if (!ant || ant.escaping) continue;
      const canExit = antHasExit(ant);
      if (ant.gnaw) {
        if (canExit) cancelGnawPlan(ant, 0.25);
        continue;
      }
      if (!canExit && state.gameTime >= ant.gnawCooldownUntil) {
        startGnawPlan(ant);
      }
    }
  }

  function startGnawPlan(ant) {
    const segs = state.segments;
    if (!segs.length) return;
    const candidates = [];
    for (let i = 0; i < segs.length; i++) {
      const cp = closestPointOnSegment(ant.x, ant.y, segs[i]);
      candidates.push({ x: cp.x, y: cp.y, d2: cp.d2 });
    }
    candidates.sort((a, b) => a.d2 - b.d2);

    const minSep = gnawHoleRadius(ant) * 2 + 4 * world.unit;
    let chosen = null;
    for (const c of candidates) {
      let tooClose = false;
      for (const other of state.ants) {
        if (other !== ant && other.gnaw) {
          if (Math.hypot(other.gnaw.wallX - c.x, other.gnaw.wallY - c.y) < minSep) {
            tooClose = true;
            break;
          }
        }
      }
      if (!tooClose) {
        chosen = c;
        break;
      }
    }
    if (!chosen) chosen = candidates[0];

    let nx = ant.x - chosen.x;
    let ny = ant.y - chosen.y;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl;
    ny /= nl;
    const standDist = ant.radius + world.wallHalf + 1.25 * world.unit;
    ant.gnaw = {
      wallX: chosen.x,
      wallY: chosen.y,
      nx,
      ny,
      standX: chosen.x + nx * standDist,
      standY: chosen.y + ny * standDist,
      chewing: false,
      progress: 0,
      startedAt: state.gameTime,
      chewStartedAt: 0,
      crumbsTimer: 0,
      chewSoundTimer: 0,
    };
    ant.target = null;
    ant.targetTtl = 0;
    ant.steerTimer = 0;
    ant.vx = 0;
    ant.vy = 0;
    ant.sprintUntil = -1;
    ant.alertAt = Infinity;
    ant.pulseAt = state.gameTime + rand(2.4, 3.6);
    ant.alertNotified = false;
  }

  function cancelGnawPlan(ant, cooldown = 0.25) {
    ant.gnaw = null;
    ant.vx = 0;
    ant.vy = 0;
    ant.target = null;
    ant.targetTtl = 0;
    ant.steerTimer = 0;
    ant.gnawCooldownUntil = Math.max(ant.gnawCooldownUntil, state.gameTime + cooldown);
  }

  function spawnGnawCrumbs(x, y, nx, ny) {
    for (let i = 0; i < 3; i++) {
      if (state.particles.length > 165) return;
      const life = 0.26 + Math.random() * 0.24;
      state.particles.push({
        type: "dust",
        x: x + rand(-5, 5) * world.unit,
        y: y + rand(-5, 5) * world.unit,
        vx: (-nx * rand(18, 52) + rand(-28, 28)) * world.unit,
        vy: (-ny * rand(18, 52) + rand(-28, 28)) * world.unit,
        life,
        maxLife: life,
        r: rand(1.4, 3.1) * world.unit,
        color: Math.random() < 0.45 ? WALL_COLOR : Math.random() < 0.5 ? "#fff9ec" : "#c8b58e",
      });
    }
  }

  function spawnHoleBurst(x, y, nx, ny) {
    for (let i = 0; i < 18; i++) {
      if (state.particles.length > 175) return;
      const life = 0.36 + Math.random() * 0.32;
      const angle = Math.atan2(-ny, -nx) + rand(-1.25, 1.25);
      const speed = rand(40, 130) * world.unit;
      state.particles.push({
        type: "dust",
        x: x + rand(-7, 7) * world.unit,
        y: y + rand(-7, 7) * world.unit,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        r: rand(1.8, 4.2) * world.unit,
        color: Math.random() < 0.5 ? WALL_COLOR : Math.random() < 0.5 ? "#fff9ec" : "#c8b58e",
      });
    }
  }

  function updateAntGnawing(ant, dt) {
    const plan = ant.gnaw;
    const u = world.unit;
    const lv = state.level;
    const t = state.gameTime;
    let dispLen = 0;

    if (!plan.chewing) {
      const dx = plan.standX - ant.x;
      const dy = plan.standY - ant.y;
      const d = Math.hypot(dx, dy);
      const nd = d || 1;
      const speed = lv.speed * u * ant.sizeSpeed * 1.08 * clamp(d / (9 * u), 0.35, 1);
      const targetVx = (dx / nd) * speed;
      const targetVy = (dy / nd) * speed;
      const smooth = 1 - Math.exp(-7.5 * dt);
      ant.vx += (targetVx - ant.vx) * smooth;
      ant.vy += (targetVy - ant.vy) * smooth;

      const oldX = ant.x;
      const oldY = ant.y;
      const moveX = ant.vx * dt;
      const moveY = ant.vy * dt;
      const steps = Math.max(1, Math.min(7, Math.ceil(Math.hypot(moveX, moveY) / (1.9 * u))));
      for (let s = 0; s < steps; s++) {
        ant.x += moveX / steps;
        ant.y += moveY / steps;
        resolveAntCollisions(ant);
      }
      const ddx = ant.x - oldX;
      const ddy = ant.y - oldY;
      dispLen = Math.hypot(ddx, ddy);
      if (dispLen > 0.02 * u) {
        ant.angle = easeAngle(ant.angle, Math.atan2(ddy, ddx), 1 - Math.exp(-15 * dt));
      }
      ant.legPhase += dt * (2.1 + (dispLen / Math.max(dt, 0.001) / u) * 0.16);
      ant.antennaPhase += dt * 3.2;
      ant.bump = Math.max(0, ant.bump - dt * 3.3);

      const standDist = Math.hypot(plan.standX - plan.wallX, plan.standY - plan.wallY);
      const wallDist = Math.hypot(ant.x - plan.wallX, ant.y - plan.wallY);
      if (wallDist <= standDist + 2.6 * u || d <= 5.5 * u) {
        ant.x += (plan.standX - ant.x) * 0.55;
        ant.y += (plan.standY - ant.y) * 0.55;
        ant.vx = 0;
        ant.vy = 0;
        ant.bump = 0;
        plan.chewing = true;
        plan.chewStartedAt = t;
        plan.progress = 0;
        plan.crumbsTimer = 0;
        plan.chewSoundTimer = 0;
        if (!state.gnawHintShown) {
          state.gnawHintShown = true;
          showToast("Усач грызёт стену! Через 3 секунды появится дыра.", 2400);
          announce("Усач грызёт стену. Через три секунды появится дыра.");
        }
      } else if (t - plan.startedAt > 2.8) {
        cancelGnawPlan(ant, 0.3);
      }
    } else {
      ant.vx = 0;
      ant.vy = 0;
      plan.progress = Math.min(GNAW_TIME, plan.progress + dt);
      const face = Math.atan2(plan.wallY - ant.y, plan.wallX - ant.x);
      ant.angle = easeAngle(ant.angle, face, 1 - Math.exp(-12 * dt));
      ant.legPhase += dt * 4.6;
      ant.antennaPhase += dt * 9;
      ant.bump = Math.max(0, ant.bump - dt * 3.3);

      plan.crumbsTimer -= dt;
      if (plan.crumbsTimer <= 0) {
        plan.crumbsTimer = 0.1 + Math.random() * 0.05;
        spawnGnawCrumbs(plan.wallX, plan.wallY, plan.nx, plan.ny);
      }
      plan.chewSoundTimer -= dt;
      if (plan.chewSoundTimer <= 0) {
        plan.chewSoundTimer = 0.24;
        sound.chew();
      }

      if (plan.progress >= GNAW_TIME) {
        completeGnaw(ant, plan);
      }
    }

    ant.footTimer -= dt;
    if (ant.footTimer <= 0 && dispLen > 0.03 * u) {
      ant.footTimer = 0.155;
      if (state.footprints.length > 95) state.footprints.shift();
      state.footprints.push({
        x: ant.x - Math.cos(ant.angle) * 7 * u,
        y: ant.y - Math.sin(ant.angle) * 7 * u,
        angle: ant.angle,
        life: 1.5,
        maxLife: 1.5,
      });
    }

    return { escape: !pointInField(ant.x, ant.y), hit: false, sprinting: false, alerting: false };
  }

  function completeGnaw(ant, plan) {
    const u = world.unit;
    const cx = plan.wallX;
    const cy = plan.wallY;
    const radius = gnawHoleRadius(ant);
    cutWallHole(cx, cy, radius);
    state.holes.push({
      x: cx,
      y: cy,
      r: radius,
      antId: ant.id,
      chewStartedAt: plan.chewStartedAt,
      completedAt: state.gameTime,
    });
    spawnHoleBurst(cx, cy, plan.nx, plan.ny);
    sound.crunch();

    ant.gnaw = null;
    ant.gnawCooldownUntil = state.gameTime + 0.35;
    ant.vx = 0;
    ant.vy = 0;
    ant.bump = 0.5;
    ant.sprintUntil = state.gameTime + 0.8;
    ant.alertAt = Infinity;
    ant.pulseAt = state.gameTime + 0.8 + rand(state.level.pulse[0], state.level.pulse[1]);
    ant.target = { x: cx - plan.nx * 160 * u, y: cy - plan.ny * 160 * u };
    ant.targetTtl = 2.2;
    ant.steerTimer = 0;

    for (const other of state.ants) {
      if (other !== ant && other.gnaw && Math.hypot(other.gnaw.wallX - cx, other.gnaw.wallY - cy) < radius + 6 * u) {
        cancelGnawPlan(other, 0.25);
      }
    }

    if (!state.holeHintShown) {
      state.holeHintShown = true;
      showToast("Дыра готова! Усач выходит — успей обвести его снова.", 2400);
      announce("Усач прогрыз дыру в стене и выходит через неё. Обведи его снова.");
    }
  }

  // -------------------------------------------------------------------------
  //  Физика и поведение Усача
  // -------------------------------------------------------------------------

  function pickInitialTarget(ant) {
    const f = world.field;
    if (ant.initialAngle !== null) {
      const a = ant.initialAngle + rand(-0.06, 0.06);
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const tx = dx > 0 ? f.x + f.w : f.x;
      const ty = dy > 0 ? f.y + f.h : f.y;
      const kx = dx !== 0 ? (tx - ant.x) / dx : Infinity;
      const ky = dy !== 0 ? (ty - ant.y) / dy : Infinity;
      const k = Math.max(10, Math.min(kx, ky));
      ant.target = { x: ant.x + dx * (k + 32 * world.unit), y: ant.y + dy * (k + 32 * world.unit) };
      ant.targetTtl = rand(4.5, 5.5);
      return;
    }
    const cx = f.x + f.w / 2;
    const cy = f.y + f.h / 2;
    let base = Math.atan2(ant.y - cy, ant.x - cx);
    if (Math.hypot(ant.x - cx, ant.y - cy) < 26 * world.unit) base = Math.random() * TAU;
    const a = base + Math.PI + rand(-0.48, 0.48);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const tx = dx > 0 ? f.x + f.w : f.x;
    const ty = dy > 0 ? f.y + f.h : f.y;
    const kx = dx !== 0 ? (tx - cx) / dx : Infinity;
    const ky = dy !== 0 ? (ty - cy) / dy : Infinity;
    const k = Math.max(10, Math.min(kx, ky));
    ant.target = { x: cx + dx * (k + 34 * world.unit), y: cy + dy * (k + 34 * world.unit) };
    ant.targetTtl = rand(3.5, 5.0);
  }

  function pickRandomTarget(ant) {
    const f = world.field;
    const dists = [ant.x - f.x, f.x + f.w - ant.x, ant.y - f.y, f.y + f.h - ant.y];
    const sorted = dists.map((d, i) => ({ d, i })).sort((a, b) => a.d - b.d);
    let edge;
    const roll = Math.random();
    if (roll < 0.42) edge = sorted[0].i;
    else if (roll < 0.62) edge = sorted[1].i;
    else edge = Math.floor(Math.random() * 4);
    const out = 28 * world.unit;
    const t = rand(0.09, 0.91);
    let x;
    let y;
    if (edge === 0) {
      x = f.x - out;
      y = f.y + t * f.h;
    } else if (edge === 1) {
      x = f.x + f.w + out;
      y = f.y + t * f.h;
    } else if (edge === 2) {
      x = f.x + t * f.w;
      y = f.y - out;
    } else {
      x = f.x + t * f.w;
      y = f.y + f.h + out;
    }
    ant.target = { x, y };
    ant.targetTtl = rand(3.1, 4.7);
  }

  function rayClearance(ant, dx, dy) {
    const unit = world.unit;
    const r = ant.radius + world.wallHalf + 0.9 * unit;
    const r2 = r * r;
    const segs = state.segments;
    if (segs.length === 0) return 100;
    const step = 10.5 * unit;
    const maxLook = 94.5 * unit;
    const start = 10.5 * unit;
    for (let d = start; d <= maxLook + 0.01; d += step) {
      const px = ant.x + dx * d;
      const py = ant.y + dy * d;
      let hit = false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const sx = s.bx - s.ax;
        const sy = s.by - s.ay;
        const len2 = sx * sx + sy * sy;
        let t = 0;
        if (len2 > 0.00001) {
          t = ((px - s.ax) * sx + (py - s.ay) * sy) / len2;
          if (t < 0) t = 0;
          else if (t > 1) t = 1;
        }
        const ox = px - (s.ax + sx * t);
        const oy = py - (s.ay + sy * t);
        if (ox * ox + oy * oy < r2) {
          hit = true;
          break;
        }
      }
      if (hit) return Math.max(0, d - step);
    }
    return 100;
  }

  function computeSteer(ant, sprinting, alerting) {
    if (!ant.target) {
      if (state.gameTime <= 0.05) pickInitialTarget(ant);
      else pickRandomTarget(ant);
    }
    const tx = ant.target.x - ant.x;
    const ty = ant.target.y - ant.y;
    const tlen = Math.hypot(tx, ty) || 1;
    const tdx = tx / tlen;
    const tdy = ty / tlen;

    let bestScore = -Infinity;
    let bestDir = { x: tdx, y: tdy };
    const count = 24;
    const alignWeight = sprinting ? 1.65 : alerting ? 1.2 : 0.96;
    const clearWeight = sprinting ? 0.36 : alerting ? 0.46 : 0.88;
    const momentumWeight = sprinting ? 0.02 : 0.085;

    for (let i = 0; i < count; i++) {
      const a = (i / count) * TAU;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const clearance = rayClearance(ant, dx, dy);
      const align = dx * tdx + dy * tdy;
      const momentum = dx * Math.cos(ant.angle) + dy * Math.sin(ant.angle);
      const noise = (Math.random() - 0.5) * 0.17;
      const score = align * alignWeight + (clearance / 100) * clearWeight + momentum * momentumWeight + noise;
      if (score > bestScore) {
        bestScore = score;
        bestDir = { x: dx, y: dy };
      }
    }
    ant.steerDir = bestDir;
    ant.steerTimer = 0.12 + Math.random() * 0.035;
  }

  function resolveAntCollisions(ant) {
    const clearance = ant.radius + world.wallHalf;
    const clear2 = clearance * clearance;
    let hitNx = 0;
    let hitNy = 0;
    let hitCount = 0;
    const segs = state.segments;

    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        const dx = s.bx - s.ax;
        const dy = s.by - s.ay;
        const len2 = dx * dx + dy * dy;
        let t = 0;
        if (len2 > 0.00001) {
          t = ((ant.x - s.ax) * dx + (ant.y - s.ay) * dy) / len2;
          if (t < 0) t = 0;
          else if (t > 1) t = 1;
        }
        const cx = s.ax + dx * t;
        const cy = s.ay + dy * t;
        let ox = ant.x - cx;
        let oy = ant.y - cy;
        let d2 = ox * ox + oy * oy;
        if (d2 >= clear2) continue;

        let dist = Math.sqrt(d2);
        let nx;
        let ny;
        if (dist > 0.0001) {
          nx = ox / dist;
          ny = oy / dist;
        } else {
          const slen = Math.sqrt(len2) || 1;
          nx = -dy / slen;
          ny = dx / slen;
          if (nx * ant.vx + ny * ant.vy > 0) {
            nx = -nx;
            ny = -ny;
          }
          dist = 0;
        }
        const push = clearance - dist + 0.06;
        ant.x += nx * push;
        ant.y += ny * push;
        const vn = ant.vx * nx + ant.vy * ny;
        if (vn < 0) {
          ant.vx -= vn * nx;
          ant.vy -= vn * ny;
        }
        // Не даём столкновению вытолкнуть муравья за пределы листа.
        if (ant.x < world.field.x + 1 || ant.x > world.field.x + world.field.w - 1) {
          ant.x = clamp(ant.x, world.field.x + 1, world.field.x + world.field.w - 1);
        }
        if (ant.y < world.field.y + 1 || ant.y > world.field.y + world.field.h - 1) {
          ant.y = clamp(ant.y, world.field.y + 1, world.field.y + world.field.h - 1);
        }
        hitNx += nx;
        hitNy += ny;
        hitCount++;
        moved = true;
      }
      if (!moved) break;
    }

    if (hitCount > 0) {
      const l = Math.hypot(hitNx, hitNy) || 1;
      return { x: hitNx / l, y: hitNy / l, count: hitCount };
    }
    return null;
  }

  function updateAnt(ant, dt) {
    if (ant.gnaw) return updateAntGnawing(ant, dt);

    const lv = state.level;
    const t = state.gameTime;
    const unit = world.unit;

    if (t >= ant.pulseAt) {
      ant.sprintUntil = t + 1.05;
      ant.pulseAt = ant.sprintUntil + rand(lv.pulse[0], lv.pulse[1]);
      ant.alertAt = Infinity;
      ant.alertNotified = false;
      ant.steerTimer = 0;
    } else if (t >= ant.sprintUntil && ant.alertAt === Infinity) {
      ant.alertAt = ant.pulseAt - 0.65;
      ant.alertNotified = false;
    }

    const sprinting = t < ant.sprintUntil;
    const alerting = t >= ant.alertAt && t < ant.pulseAt;
    if (alerting && !ant.alertNotified) {
      ant.alertNotified = true;
      sound.antAlert();
    }

    ant.targetTtl -= dt;
    if (!ant.target || ant.targetTtl <= 0) {
      if (state.gameTime <= 0.08) pickInitialTarget(ant);
      else pickRandomTarget(ant);
      ant.steerTimer = 0;
    }
    ant.steerTimer -= dt;
    if (ant.steerTimer <= 0) computeSteer(ant, sprinting, alerting);

    const speedFactor = sprinting ? 1.44 : alerting ? 0.52 : 1;
    const baseSpeed = lv.speed * unit * ant.sizeSpeed;
    const desiredSpeed = baseSpeed * speedFactor;
    const targetVx = ant.steerDir.x * desiredSpeed;
    const targetVy = ant.steerDir.y * desiredSpeed;
    const smooth = 1 - Math.exp(-6.8 * dt);
    ant.vx += (targetVx - ant.vx) * smooth;
    ant.vy += (targetVy - ant.vy) * smooth;

    const oldX = ant.x;
    const oldY = ant.y;
    const moveX = ant.vx * dt;
    const moveY = ant.vy * dt;
    const moveLen = Math.hypot(moveX, moveY);
    const steps = Math.max(1, Math.min(7, Math.ceil(moveLen / (1.9 * unit))));
    let hitAny = null;

    for (let s = 0; s < steps; s++) {
      ant.x += moveX / steps;
      ant.y += moveY / steps;
      const hit = resolveAntCollisions(ant);
      if (hit) hitAny = hit;
    }

    const dispX = ant.x - oldX;
    const dispY = ant.y - oldY;
    const dispLen = Math.hypot(dispX, dispY);
    if (dispLen > 0.02 * unit) {
      const targetAngle = Math.atan2(dispY, dispX);
      ant.angle = easeAngle(ant.angle, targetAngle, 1 - Math.exp(-15 * dt));
    }

    ant.legPhase += dt * (2.1 + (dispLen / Math.max(dt, 0.001) / unit) * 0.16);
    ant.antennaPhase += dt * (alerting ? 9.5 : sprinting ? 6 : 2.2);
    ant.bump = Math.max(0, ant.bump - dt * 3.3);

    if (hitAny) {
      if (t >= ant.hitCooldown) {
        ant.hitCooldown = t + 0.28;
        ant.bump = 1;
        ant.target = null;
        ant.targetTtl = 0;
        ant.steerTimer = 0;
        const px = ant.x + hitAny.x * (ant.radius + world.wallHalf) * 0.65;
        const py = ant.y + hitAny.y * (ant.radius + world.wallHalf) * 0.65;
        spawnBumpDust(px, py, hitAny.x, hitAny.y);
        if (state.gameTime - state.lastBumpSoundAt > 0.1) {
          state.lastBumpSoundAt = state.gameTime;
          sound.bump();
        }
      }
    }

    ant.footTimer -= dt;
    if (ant.footTimer <= 0 && dispLen > 0.03 * unit) {
      ant.footTimer = 0.155;
      if (state.footprints.length > 95) state.footprints.shift();
      state.footprints.push({
        x: ant.x - Math.cos(ant.angle) * 7 * unit,
        y: ant.y - Math.sin(ant.angle) * 7 * unit,
        angle: ant.angle,
        life: 1.5,
        maxLife: 1.5,
      });
    }

    return { escape: !pointInField(ant.x, ant.y), hit: Boolean(hitAny), sprinting, alerting };
  }

  function updateFootprints(dt) {
    for (let i = state.footprints.length - 1; i >= 0; i--) {
      state.footprints[i].life -= dt;
      if (state.footprints[i].life <= 0) state.footprints.splice(i, 1);
    }
  }

  function updateParticles(dt) {
    const gravity = 95 * world.unit;
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.vy += gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 1.6 * dt;
    }
  }

  function updatePenTimers(dt) {
    if (state.cooldownLeft > 0) {
      state.cooldownLeft = Math.max(0, state.cooldownLeft - dt);
    }
    if (state.activeStroke) {
      state.strokeTime += dt;
      if (state.strokeTime >= MAX_STROKE_TIME) {
        restStroke();
      }
    }
    if (state.activePointerId !== null && !state.activeStroke && state.cooldownLeft <= 0) {
      tryResumeHeldStroke();
    }
  }

  function updateGame(dt) {
    state.gameTime += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);

    updateFootprints(dt);
    updateParticles(dt);

    if (state.timeLeft <= 0) {
      finishWin();
      return;
    }

    updatePenTimers(dt);
    updateNavigation(dt);

    for (const ant of state.ants) {
      const result = updateAnt(ant, dt);
      if (result.escape) {
        beginEscape(ant);
        return;
      }
    }
  }

  function updateEscaping(dt) {
    state.escapeTimer += dt;
    const ant = state.ants.find((a) => a.id === state.escapeAntId);
    if (ant) {
      const speed = state.level.speed * world.unit * ant.sizeSpeed * 2.05;
      ant.x += state.escapeDir.x * speed * dt;
      ant.y += state.escapeDir.y * speed * dt;
      ant.vx = state.escapeDir.x * speed;
      ant.vy = state.escapeDir.y * speed;
      ant.angle = easeAngle(ant.angle, Math.atan2(state.escapeDir.y, state.escapeDir.x), 1 - Math.exp(-16 * dt));
      ant.legPhase += dt * 26;
      ant.antennaPhase += dt * 11;
      ant.bump = Math.max(0, ant.bump - dt * 3.3);
      ant.footTimer -= dt;
      if (ant.footTimer <= 0) {
        ant.footTimer = 0.075;
        if (state.footprints.length > 95) state.footprints.shift();
        state.footprints.push({
          x: ant.x - Math.cos(ant.angle) * 7 * world.unit,
          y: ant.y - Math.sin(ant.angle) * 7 * world.unit,
          angle: ant.angle,
          life: 1.5,
          maxLife: 1.5,
        });
      }
    }
    updateFootprints(dt);
    updateParticles(dt);
    if (state.escapeTimer >= ESCAPE_TIME) finishLoss();
  }

  function updateIdle(dt) {
    if (state.mode !== "ready" && state.mode !== "countdown") return;
    for (const ant of state.ants) {
      ant.legPhase += dt * 1.35;
      ant.antennaPhase += dt * 2.4;
      const cyc = (ant.antennaPhase + ant.index) * 0.25;
      ant.angle += Math.sin(cyc) * dt * 0.09;
    }
  }

  // -------------------------------------------------------------------------
  //  Отрисовка
  // -------------------------------------------------------------------------

  function drawWalls() {
    const segs = state.segments;
    if (segs.length === 0 && state.strokes.length === 0) return;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = WALL_COLOR;
    ctx.fillStyle = WALL_COLOR;
    ctx.lineWidth = world.wallHalf * 2;

    for (const stroke of state.strokes) {
      const pts = stroke.points;
      if (!pts.length) continue;
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, world.wallHalf, 0, TAU);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    }

    // Едва заметный «влажный» блик на свежей линии.
    if (state.activeStroke && state.activeStroke.points.length > 1) {
      const pts = state.activeStroke.points;
      const last = pts[pts.length - 1];
      ctx.beginPath();
      ctx.fillStyle = "rgba(255, 249, 236, 0.23)";
      ctx.arc(last.x - world.wallHalf * 0.9, last.y - world.wallHalf * 0.9, Math.max(1.2, world.wallHalf * 0.24), 0, TAU);
      ctx.fill();
    }
  }

  function drawFootprints() {
    if (!state.footprints.length) return;
    const u = world.unit;
    ctx.save();
    for (const fp of state.footprints) {
      const alpha = clamp(fp.life / fp.maxLife, 0, 1) * 0.2;
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(fp.angle);
      ctx.fillStyle = `rgba(120, 91, 57, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, -4.5 * u, 3.7 * u, 1.5 * u, -0.35, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(1.5 * u, 4.5 * u, 3.7 * u, 1.5 * u, 0.35, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawParticles() {
    if (!state.particles.length) return;
    ctx.save();
    for (const p of state.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha * (p.type === "dust" ? 0.85 : 0.85);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.7 + 0.3 * alpha), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawGnawIndicators() {
    if (state.mode !== "playing") return;
    for (const ant of state.ants) {
      const plan = ant.gnaw;
      if (!plan || !plan.chewing) continue;
      const u = world.unit;
      const cx = plan.wallX;
      const cy = plan.wallY;
      const ringR = ant.radius + world.wallHalf + 18 * u;
      const ratio = clamp(plan.progress / GNAW_TIME, 0, 1);

      ctx.save();
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, TAU);
      ctx.strokeStyle = "rgba(255, 249, 236, 0.94)";
      ctx.lineWidth = 7 * u;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, TAU);
      ctx.strokeStyle = "rgba(30, 35, 29, 0.22)";
      ctx.lineWidth = 3.7 * u;
      ctx.stroke();
      if (ratio > 0.001) {
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + TAU * ratio);
        ctx.strokeStyle = "#EB684A";
        ctx.lineWidth = 4.7 * u;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawGnawLabels() {
    if (state.mode !== "playing") return;
    const u = world.unit;
    const f = world.field;
    for (const ant of state.ants) {
      const plan = ant.gnaw;
      if (!plan || !plan.chewing) continue;
      const remaining = Math.max(0, GNAW_TIME - plan.progress);
      const timeText = remaining >= GNAW_TIME - 0.001 ? "3,0" : remaining.toFixed(1).replace(".", ",");
      const text = `Грызёт ${timeText} с`;
      const fontSize = clamp(12.5 * u, 10.5, 15.5);
      ctx.save();
      ctx.font = `900 ${fontSize}px "Nunito", "Segoe UI", sans-serif`;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const padX = 10 * u;
      const pillH = 24 * u;
      const pillW = ctx.measureText(text).width + padX * 2;
      const ringR = ant.radius + world.wallHalf + 18 * u;
      let x = plan.wallX - pillW / 2;
      let y = plan.wallY - ringR - pillH - 8 * u;
      x = clamp(x, f.x + 6 * u, f.x + f.w - pillW - 6 * u);
      if (y < f.y + 6 * u) y = plan.wallY + ringR + 8 * u;
      y = clamp(y, f.y + 6 * u, f.y + f.h - pillH - 6 * u);
      roundRectPath(ctx, x, y, pillW, pillH, pillH / 2);
      ctx.fillStyle = "#FFF9EC";
      ctx.fill();
      ctx.strokeStyle = "#1E231D";
      ctx.lineWidth = 2 * u;
      ctx.stroke();
      ctx.fillStyle = "#1E231D";
      ctx.fillText(text, x + padX, y + pillH / 2 + 0.6 * u);
      ctx.restore();
    }
  }

  function drawAnt(ant, now) {
    const u = world.unit;
    const s = u * ant.size * ANT_VISUAL_SCALE;
    const colors = ant.colors;
    const walking = state.mode === "playing" || state.mode === "escaping";
    const sprinting = state.mode === "playing" && now < ant.sprintUntil;
    const alerting = state.mode === "playing" && now >= ant.alertAt && now < ant.pulseAt;
    const gnawing = Boolean(ant.gnaw && ant.gnaw.chewing);
    const bob = Math.sin(ant.legPhase * 0.5) * 0.5 * s;
    const gnawBob = gnawing ? Math.sin(ant.legPhase * 2.15) * 1.05 * s : 0;

    ctx.save();
    ctx.translate(ant.x + Math.cos(ant.angle) * gnawBob, ant.y + Math.sin(ant.angle) * gnawBob);
    ctx.rotate(ant.angle + Math.sin(ant.bump * 12) * 0.045 * ant.bump);

    // Тень под телом.
    ctx.fillStyle = "rgba(21, 38, 29, 0.18)";
    ctx.beginPath();
    ctx.ellipse(-13 * s + 2 * s, 4.2 * s, 16.5 * s, 11.5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(15 * s + 2 * s, 4.2 * s, 11.8 * s, 10.2 * s, 0, 0, TAU);
    ctx.fill();

    // Скоростные штрихи, когда Усач делает рывок.
    if (sprinting || ant.escaping) {
      ctx.save();
      ctx.strokeStyle = "rgba(30, 35, 29, 0.46)";
      ctx.lineWidth = 2.1 * s;
      ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const y = (i - 1) * 8.5 * s;
        const len = (9 + i * 2.2) * s;
        ctx.beginPath();
        ctx.moveTo(-30 * s - (i % 2) * 3 * s, y);
        ctx.lineTo(-30 * s - len, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Лапки: три пары, с шарнирами и походкой «три через три».
    const reach = 17.5 * s;
    const legDirs = [0.56, 0.03, -0.5];
    ctx.strokeStyle = "#20231c";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let side = -1; side <= 1; side += 2) {
      for (let pair = 0; pair < 3; pair++) {
        const attachX = (pair === 0 ? 4.7 : pair === 1 ? 0.2 : -4.4) * s;
        const attachY = side * 4.6 * s;
        const phase = ant.legPhase + pair * 2.05 + (side > 0 ? Math.PI : 0);
        const swing = Math.sin(phase) * (walking ? 0.35 : 0.1);
        const a = legDirs[pair] + swing;
        const lift = Math.max(0, Math.cos(phase)) * 1.6 * s * (walking ? 1 : 0.4);
        const kx = attachX + Math.sin(a) * reach * 0.52;
        const ky = attachY + side * (Math.cos(a) * reach * 0.5 - lift * 0.6);
        const fx = attachX + Math.sin(a + 0.06) * reach * 0.99;
        const fy = attachY + side * Math.cos(a + 0.06) * reach * 0.98;
        ctx.lineWidth = 2.7 * s;
        ctx.beginPath();
        ctx.moveTo(attachX, attachY);
        ctx.lineTo(kx, ky);
        ctx.lineTo(fx, fy);
        ctx.stroke();
        ctx.fillStyle = "#20231c";
        ctx.beginPath();
        ctx.arc(fx, fy, 1.7 * s, 0, TAU);
        ctx.fill();
      }
    }

    // Усики.
    const antennaTwitch = alerting ? 1.9 : 1;
    ctx.strokeStyle = "#20231c";
    ctx.lineWidth = 2.25 * s;
    ctx.lineCap = "round";
    for (let side = -1; side <= 1; side += 2) {
      const wave = Math.sin(ant.antennaPhase + (side > 0 ? 0.9 : 0)) * 2.2 * s * antennaTwitch;
      const bx = 23.3 * s;
      const by = side * 3.9 * s;
      const cpx = 31.2 * s + wave * 0.3;
      const cpy = side * (3.9 * s + 4.6 * s + wave * 0.2);
      const ex = 37.8 * s - Math.abs(wave) * 0.14;
      const ey = side * (11.2 * s) + wave;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(cpx, cpy, ex, ey);
      ctx.stroke();
      ctx.fillStyle = "#20231c";
      ctx.beginPath();
      ctx.arc(ex, ey, 2.35 * s, 0, TAU);
      ctx.fill();
    }

    // Брюшко.
    ctx.fillStyle = colors.abdomen;
    ctx.strokeStyle = "#20231c";
    ctx.lineWidth = 2.65 * s;
    ctx.beginPath();
    ctx.ellipse(-14 * s, bob, 15.2 * s, 11.4 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Полоски на брюшке.
    ctx.save();
    ctx.strokeStyle = "rgba(30, 35, 29, 0.38)";
    ctx.lineWidth = 1.7 * s;
    ctx.lineCap = "round";
    for (const bx of [-11.4, -18.2]) {
      ctx.beginPath();
      ctx.moveTo(bx * s, (-7.2 + bob) * s);
      ctx.quadraticCurveTo((bx - 1.5) * s, bob, bx * s, (7.2 + bob) * s);
      ctx.stroke();
    }
    ctx.restore();

    // Блик на спинке.
    ctx.fillStyle = "rgba(255, 245, 214, 0.42)";
    ctx.beginPath();
    ctx.ellipse(-18 * s, (-4.6 + bob) * s, 4.4 * s, 2.2 * s, -0.35, 0, TAU);
    ctx.fill();

    // Грудь.
    ctx.fillStyle = colors.thorax;
    ctx.strokeStyle = "#20231c";
    ctx.lineWidth = 2.65 * s;
    ctx.beginPath();
    ctx.ellipse(0.1 * s, bob * 0.5, 8.5 * s, 7.3 * s, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // Маленький воротничок-блик.
    ctx.strokeStyle = "rgba(255, 245, 214, 0.4)";
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.arc(0, bob * 0.5, 4.6 * s, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();

    // Голова.
    ctx.fillStyle = colors.head;
    ctx.strokeStyle = "#20231c";
    ctx.lineWidth = 2.65 * s;
    ctx.beginPath();
    ctx.arc(17 * s, bob * 0.25, 9.8 * s, 0, TAU);
    ctx.fill();
    ctx.stroke();

    if (gnawing) {
      // Клешни-зубцы: выдвигаются, когда Усач грызёт стену.
      const chewPhase = ant.legPhase * 2.35;
      const openBase = 0.32 + 0.22 * (0.5 + 0.5 * Math.sin(chewPhase));
      const jawLen = (19 + 1.8 * (0.5 + 0.5 * Math.sin(chewPhase + 0.6))) * s;
      const jawW = 4.45 * s;
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        ctx.translate(24.6 * s, side * 4.1 * s + bob * 0.25);
        ctx.rotate(side * openBase);
        ctx.beginPath();
        ctx.moveTo(-0.8 * s, -jawW);
        ctx.quadraticCurveTo(jawLen * 0.48, -jawW * 0.92, jawLen, 0);
        ctx.quadraticCurveTo(jawLen * 0.58, jawW * 0.42, -0.8 * s, jawW);
        ctx.closePath();
        ctx.fillStyle = colors.head;
        ctx.strokeStyle = "#20231c";
        ctx.lineWidth = 2.2 * s;
        ctx.lineJoin = "round";
        ctx.fill();
        ctx.stroke();

        const innerSign = -side;
        ctx.fillStyle = "#fff9ec";
        ctx.strokeStyle = "#20231c";
        ctx.lineWidth = 1.05 * s;
        for (const toothAt of [0.42, 0.6, 0.77]) {
          const tx = jawLen * toothAt;
          const baseY = innerSign * jawW * (0.48 - toothAt * 0.18);
          const tw = jawW * 0.34;
          ctx.beginPath();
          ctx.moveTo(tx - tw, baseY);
          ctx.lineTo(tx + tw, baseY);
          ctx.lineTo(tx + tw * 0.08, innerSign * jawW * 1.24);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        ctx.strokeStyle = "rgba(255, 245, 214, 0.5)";
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(jawLen * 0.12, -innerSign * jawW * 0.42);
        ctx.quadraticCurveTo(jawLen * 0.38, -innerSign * jawW * 0.48, jawLen * 0.56, -innerSign * jawW * 0.24);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Обычные маленькие жвалы.
      ctx.lineWidth = 2.15 * s;
      ctx.strokeStyle = "#20231c";
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(25.3 * s, side * 4.6 * s + bob * 0.25);
        ctx.quadraticCurveTo(29.1 * s, side * 4 * s, 29.5 * s, side * 1.3 * s);
        ctx.stroke();
      }
    }

    // Глаза.
    const eyeR = 3.55 * s;
    for (let side = -1; side <= 1; side += 2) {
      const ex = 20.6 * s;
      const ey = side * 4.65 * s + bob * 0.25;
      ctx.fillStyle = "#fff9e9";
      ctx.strokeStyle = "#20231c";
      ctx.lineWidth = 1.7 * s;
      ctx.beginPath();
      ctx.arc(ex, ey, eyeR, 0, TAU);
      ctx.fill();
      ctx.stroke();
      const look = alerting || gnawing ? 1.15 : 0.65;
      ctx.fillStyle = "#20231c";
      ctx.beginPath();
      ctx.arc(ex + look * s, ey + side * 0.2 * s, 1.55 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(ex + (look - 0.55) * s, ey - 0.55 * s, 0.55 * s, 0, TAU);
      ctx.fill();
    }

    // Восклицательный знак перед рывком.
    if (alerting && state.mode === "playing") {
      const bounce = Math.sin(ant.antennaPhase * 0.95) * 2.2 * s;
      ctx.save();
      ctx.translate(0, -37 * s + bounce);
      ctx.fillStyle = "#fff9ec";
      ctx.strokeStyle = "#20231c";
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5 * s, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e05235";
      ctx.font = `900 ${17 * s}px "Unbounded", "Arial Black", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", 0, 0.5 * s);
      ctx.restore();
    }

    // Крошечные искры при ударе о стену.
    if (ant.bump > 0.08) {
      ctx.save();
      ctx.strokeStyle = `rgba(235, 104, 74, ${(ant.bump * 0.75).toFixed(3)})`;
      ctx.lineWidth = 2 * s;
      ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const a = -0.6 + i * 0.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 17 * s, Math.sin(a) * 13 * s);
        ctx.lineTo(Math.cos(a) * 23 * s, Math.sin(a) * 17 * s);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function draw() {
    if (world.w < 20 || world.h < 20) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (backgroundCanvas) ctx.drawImage(backgroundCanvas, 0, 0);
    ctx.setTransform(world.dpr, 0, 0, world.dpr, 0, 0);

    drawFootprints();
    drawWalls();
    drawParticles();
    drawGnawIndicators();

    const now = state.gameTime;
    for (const ant of state.ants) drawAnt(ant, now);
    drawGnawLabels();
    refreshBubble();
  }

  // -------------------------------------------------------------------------
  //  Модальная памятка, звук, полный экран, клавиатура
  // -------------------------------------------------------------------------

  function applySoundState() {
    sound.muted = Boolean(progress.muted);
    document.body.classList.toggle("is-muted", sound.muted);
    els.soundBtn.setAttribute("aria-pressed", sound.muted ? "false" : "true");
    els.soundBtn.setAttribute("aria-label", sound.muted ? "Включить звук" : "Выключить звук");
  }

  function toggleSound() {
    progress.muted = !progress.muted;
    applySoundState();
    saveProgress();
    if (!progress.muted) {
      sound.click();
    }
  }

  function openHelp() {
    if (els.helpDialog.open) return;
    if (state.mode === "playing") {
      pauseGame({ silent: true });
    } else if (state.mode === "countdown" || state.mode === "escaping") {
      buildLevel(state.levelIndex, "ready");
    }
    endStroke(false);
    els.nib.classList.remove("is-visible", "is-down");
    try {
      els.helpDialog.showModal();
    } catch (error) {
      els.helpDialog.setAttribute("open", "");
    }
  }

  function closeHelp() {
    if (typeof els.helpDialog.close === "function") els.helpDialog.close();
    else els.helpDialog.removeAttribute("open");
  }

  function updateFullscreenUi() {
    const isFull = Boolean(document.fullscreenElement);
    document.body.classList.toggle("is-fullscreen", isFull);
    els.fullscreenBtn.setAttribute("aria-label", isFull ? "Выйти из полноэкранного режима" : "Во весь экран");
  }

  function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        const req = document.documentElement.requestFullscreen();
        if (req && typeof req.catch === "function") req.catch(() => {});
      } else {
        const exit = document.exitFullscreen();
        if (exit && typeof exit.catch === "function") exit.catch(() => {});
      }
    } catch (error) {
      /* полноэкранный режим необязателен */
    }
  }

  function onKeyDown(e) {
    if (els.helpDialog.open) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target;
    const tag = target && target.tagName ? target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select") return;

    if (e.code === "Space" || e.code === "KeyP") {
      if (e.code === "Space" && (tag === "button" || tag === "a")) return;
      if (state.mode === "playing" || state.mode === "paused") {
        e.preventDefault();
        togglePause();
      } else if (e.code === "Space" && state.mode === "ready") {
        e.preventDefault();
        runAction("start");
      }
    } else if (e.code === "KeyR") {
      if (state.mode === "ready") {
        e.preventDefault();
        runAction("start");
      } else if (state.mode === "playing" || state.mode === "paused" || state.mode === "won" || state.mode === "lost") {
        e.preventDefault();
        runAction("retry");
      }
    } else if (e.code === "Escape") {
      if (state.mode === "paused") {
        e.preventDefault();
        resumeGame();
      }
    }
  }

  // -------------------------------------------------------------------------
  //  Главный цикл
  // -------------------------------------------------------------------------

  function frame(now) {
    if (!lastFrameTime) lastFrameTime = now;
    let dt = (now - lastFrameTime) / 1000;
    lastFrameTime = now;
    if (!Number.isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.045);

    if (state.mode === "countdown") {
      state.countdownLeft -= dt;
      if (state.countdownLeft <= 0) {
        startPlaying();
      } else {
        renderCountdown();
      }
      updateIdle(dt);
    } else if (state.mode === "playing") {
      if (state.goFlash > 0) {
        state.goFlash -= dt;
        if (state.goFlash <= 0) hideCountdown();
      }
      updateGame(dt);
    } else if (state.mode === "escaping") {
      updateEscaping(dt);
    } else if (state.mode === "ready") {
      updateIdle(dt);
    }

    updateHud();
    draw();
    window.requestAnimationFrame(frame);
  }

  // -------------------------------------------------------------------------
  //  События
  // -------------------------------------------------------------------------

  function bindEvents() {
    els.primaryBtn.addEventListener("click", () => runAction(els.primaryBtn.dataset.action));
    els.ovPrimary.addEventListener("click", () => runAction(els.ovPrimary.dataset.action));
    els.ovSecondary.addEventListener("click", () => runAction(els.ovSecondary.dataset.action));
    els.pauseHudBtn.addEventListener("click", () => {
      if (state.mode === "paused") {
        els.pauseHudBtn.dataset.action = "resume";
      }
      runAction(els.pauseHudBtn.dataset.action);
    });

    for (const btn of els.levelBtns) {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        const index = Number(btn.dataset.level);
        sound.click();
        buildLevel(index, "ready");
      });
    }

    els.helpBtn.addEventListener("click", openHelp);
    els.helpCloseIcon.addEventListener("click", closeHelp);
    els.helpCloseBtn.addEventListener("click", closeHelp);
    els.helpDialog.addEventListener("click", (e) => {
      if (e.target === els.helpDialog) closeHelp();
    });
    els.helpDialog.addEventListener("close", () => {
      // Если игра ждёт продолжения, возвращаем фокус на кнопку паузы,
      // чтобы случайное нажатие пробела не открыло памятку снова.
      if (state.mode === "paused" && state.overlayMode === "paused") {
        window.setTimeout(() => {
          if (state.mode === "paused" && !els.overlay.hidden) els.ovPrimary.focus({ preventScroll: true });
        }, 0);
      }
    });

    els.soundBtn.addEventListener("click", toggleSound);
    els.fullscreenBtn.addEventListener("click", toggleFullscreen);
    document.addEventListener("fullscreenchange", () => {
      updateFullscreenUi();
      scheduleResize();
    });

    els.canvas.addEventListener("pointerdown", onPointerDown);
    els.canvas.addEventListener("pointermove", onPointerMove);
    els.canvas.addEventListener("pointerup", onPointerUp);
    els.canvas.addEventListener("pointercancel", onPointerCancel);
    els.canvas.addEventListener("lostpointercapture", (e) => {
      if (state.activePointerId === e.pointerId) endStroke(false);
    });
    els.canvas.addEventListener("pointerleave", onPointerLeave);
    els.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    window.addEventListener("keydown", onKeyDown);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && state.mode === "playing") {
        pauseGame({ silent: true });
      }
    });

    window.addEventListener("resize", scheduleResize);
    window.addEventListener("blur", () => {
      els.nib.classList.remove("is-visible", "is-down");
    });

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(scheduleResize);
      ro.observe(els.stage);
    }

    // На всякий случай: если указатель отпустили вне окна.
    window.addEventListener("pointerup", (e) => {
      if (state.activePointerId === e.pointerId) endStroke(true);
    });
  }

  // -------------------------------------------------------------------------
  //  Старт
  // -------------------------------------------------------------------------

  function init() {
    applySoundState();
    if (typeof document.documentElement.requestFullscreen !== "function") {
      els.fullscreenBtn.hidden = true;
    }
    if (!coarsePointer && window.matchMedia) {
      const fine = window.matchMedia("(pointer: fine)").matches;
      els.stage.classList.toggle("is-fine-pointer", fine);
    }

    bindEvents();
    measureAndResize(true);
    buildLevel(0, "ready");
    updateFullscreenUi();
    window.requestAnimationFrame((now) => {
      lastFrameTime = now;
      frame(now);
    });
  }

  // Небольшой публичный уголок для отладки и автотестов.
  window.__oliviaAnt = {
    get state() {
      return state;
    },
    get world() {
      return world;
    },
    get level() {
      return state.level;
    },
    get progress() {
      return progress;
    },
    getSegments() {
      return state.segments.map((s) => ({ ...s }));
    },
    getAnts() {
      return state.ants.map((a) => ({ ...a, target: a.target ? { ...a.target } : null }));
    },
    getHoles() {
      return state.holes.map((h) => ({ ...h }));
    },
    canExit(index = 0) {
      return antHasExit(state.ants[index]);
    },
    refreshNavigation() {
      rebuildNavigation();
      state.navDirty = false;
      state.navTimer = 0.12;
      state.trapTimer = 0;
    },
    startLevel(index = state.levelIndex) {
      buildLevel(index, "countdown");
    },
    finishWinForTest() {
      finishWin();
    },
    finishLossForTest() {
      if (state.mode === "playing") beginEscape(state.ants[0]);
    },
    action(action) {
      runAction(action);
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
