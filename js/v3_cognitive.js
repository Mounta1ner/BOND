/* BOND · Kognitiv (Phase 1 + 2): Original procedural cognitive training under Mind
 * 11 touch-optimized drills across 4 categories (Memory, Concentration, Spatial, Logic & Math),
 * Level 1–7 progression, Pilotentauglich & Top Gun Pilot ranks, Mix/Category plans & Dashboard stats. */
(function () {
  'use strict';

  const COG_CATS = [
    { id: 'memory', name: 'Gedächtnis', icon: '🧠', desc: 'Zahlen, Anzeigen & leuchtende Sequenzen merken' },
    { id: 'focus', name: 'Konzentration', icon: '⚡', desc: 'Go/No-Go, Stroop & Dual-Task unter Zeitdruck' },
    { id: 'spatial', name: 'Raum & Orientierung', icon: '🧭', desc: 'Würfelnetze, mentale Rotation & Kompass' },
    { id: 'logic', name: 'Logik & Rechnen', icon: '🔢', desc: 'Kopfrechnen, Textaufgaben & Zahlen-/Musterreihen' }
  ];

  const COG_RANKS = [
    { level: 1, name: 'Einsteiger', badge: '🌱' },
    { level: 2, name: 'Fokussiert', badge: '🎯' },
    { level: 3, name: 'Scharfsinnig', badge: '⚡' },
    { level: 4, name: 'Stratege', badge: '🧭' },
    { level: 5, name: 'Co-Pilot', badge: '🛫' },
    { level: 6, name: 'Pilotentauglich', badge: '✈️' },
    { level: 7, name: 'Top Gun Pilot', badge: '🕶️' }
  ];

  const COG_DRILLS = [
    {
      id: 'digit_span',
      catId: 'memory',
      name: 'Zahlen-Spanne',
      sub: 'Audio & Visuell · ab Stufe 4 rückwärts',
      estSec: 75,
      icon: '🔢'
    },
    {
      id: 'gauges',
      catId: 'memory',
      name: 'Cockpit-Anzeigen',
      sub: 'Farbe, Form & angezeigte Werte merken',
      estSec: 80,
      icon: '🎛️'
    },
    {
      id: 'symbol_seq',
      catId: 'memory',
      name: 'Symbol-Sequenz',
      sub: 'Leuchtende Felder in exakter Reihenfolge nachtippen',
      estSec: 75,
      icon: '🔷'
    },
    {
      id: 'go_nogo',
      catId: 'focus',
      name: 'Form & Farbe (Go/No-Go)',
      sub: 'Zielsignale blitzschnell treffen, Sperr-Reize ignorieren',
      estSec: 65,
      icon: '🚦'
    },
    {
      id: 'stroop',
      catId: 'focus',
      name: 'Farb-Fokus (Stroop)',
      sub: 'Schriftfarbe erkennen statt Wort lesen',
      estSec: 60,
      icon: '🎨'
    },
    {
      id: 'dual_task',
      catId: 'focus',
      name: 'Dual-Task: Pegel & Rechnen',
      sub: 'Driften von Pegeln stoppen & gleichzeitig Kopfrechnen',
      estSec: 70,
      icon: '🎚️'
    },
    {
      id: 'cube_fold',
      catId: 'spatial',
      name: 'Würfel-Falten',
      sub: '2D-Würfelnetz dem passenden 3D-Würfel zuordnen',
      estSec: 90,
      icon: '🧊'
    },
    {
      id: 'mental_rot',
      catId: 'spatial',
      name: 'Mentale Rotation & Kompass',
      sub: 'Gedrehte vs. gespiegelte Figuren & Kompass-Drehungen',
      estSec: 70,
      icon: '🔄'
    },
    {
      id: 'math_speed',
      catId: 'logic',
      name: 'Schnellrechnen',
      sub: '+, −, ×, ÷ und Prozent unter Zeitdruck',
      estSec: 75,
      icon: '➗'
    },
    {
      id: 'math_word',
      catId: 'logic',
      name: 'Textaufgaben & Einheiten',
      sub: 'Rabatte, Alter, Geschwindigkeit, Dreisatz & Einheiten',
      estSec: 95,
      icon: '📐'
    },
    {
      id: 'pattern_seq',
      catId: 'logic',
      name: 'Zahlen- & Musterreihen',
      sub: 'Gesetzmäßigkeiten in Zahlen- & Grafikfolgen erkennen',
      estSec: 80,
      icon: '💠'
    }
  ];

  let runState = null;
  let activeTimers = [];
  let keyListenerAttached = null;

  function safeEsc(v) {
    if (typeof esc === 'function') return esc(v == null ? '' : String(v));
    return String(v == null ? '' : v).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function todayStr() {
    return typeof iso === 'function' ? iso() : new Date().toISOString().slice(0, 10);
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function ensureCogState() {
    if (typeof S !== 'object' || !S) return null;
    if (!S.cognitive || typeof S.cognitive !== 'object') {
      S.cognitive = {};
    }
    if (!S.cognitive.drillLevels || typeof S.cognitive.drillLevels !== 'object') {
      S.cognitive.drillLevels = {};
    }
    COG_DRILLS.forEach(d => {
      const lv = Number(S.cognitive.drillLevels[d.id]);
      if (!Number.isFinite(lv) || lv < 1 || lv > 7) S.cognitive.drillLevels[d.id] = 1;
      else S.cognitive.drillLevels[d.id] = Math.round(lv);
    });
    if (!S.cognitive.streakPass || typeof S.cognitive.streakPass !== 'object') S.cognitive.streakPass = {};
    if (!Array.isArray(S.cognitive.sessions)) S.cognitive.sessions = [];
    if (!Array.isArray(S.cognitive.favs)) S.cognitive.favs = [];
    if (S.cognitive.audioEnabled === undefined) S.cognitive.audioEnabled = true;
    if (!S.cognitive.activePlan && !S.cognitive.planDismissed) {
      S.cognitive.activePlan = { mode: 'mix', duration: 'short', pw: 5, completedDates: {} };
    }
    if (!S.ui || typeof S.ui !== 'object') S.ui = {};
    return S.cognitive;
  }

  function rankForLevel(lvl) {
    const idx = Math.max(0, Math.min(COG_RANKS.length - 1, Math.round(Number(lvl) || 1) - 1));
    return COG_RANKS[idx];
  }

  function getCategoryStats(catId) {
    const st = ensureCogState();
    const drills = COG_DRILLS.filter(d => d.catId === catId);
    const levelAvg = drills.length
      ? drills.reduce((s, d) => s + (st?.drillLevels?.[d.id] || 1), 0) / drills.length
      : 1;
    const catSessions = (st?.sessions || []).filter(s => s.catId === catId);
    const recent = catSessions.slice(-20);
    const avgAccuracy = recent.length ? Math.round(recent.reduce((a, b) => a + (Number(b.accuracy) || 0), 0) / recent.length) : 0;
    const rtVals = recent.map(x => Number(x.avgRtMs) || 0).filter(v => v > 0);
    const avgRtMs = rtVals.length ? Math.round(rtVals.reduce((a, b) => a + b, 0) / rtVals.length) : 0;
    const avgScore = recent.length ? Math.round(recent.reduce((a, b) => a + (Number(b.score) || 0), 0) / recent.length) : 0;
    return {
      catId,
      levelAvg: Math.round(levelAvg * 10) / 10,
      rank: rankForLevel(Math.round(levelAvg)),
      sessionsCount: catSessions.length,
      avgAccuracy,
      avgRtMs,
      avgScore
    };
  }

  function getOverallCogRank() {
    const st = ensureCogState();
    const catStats = COG_CATS.map(c => getCategoryStats(c.id));
    const levelAvg = catStats.reduce((s, c) => s + c.levelAvg, 0) / COG_CATS.length;
    const rankIdx = levelAvg >= 6.5 ? 6 : levelAvg >= 5.5 ? 5 : Math.max(0, Math.min(4, Math.floor(levelAvg) - 1));
    return {
      levelAvg: Math.round(levelAvg * 10) / 10,
      rank: COG_RANKS[rankIdx],
      totalSessions: (st?.sessions || []).length,
      catStats
    };
  }

  window.v3GetCognitiveProfileSummary = function () {
    const st = ensureCogState();
    const overall = getOverallCogRank();
    const categories = COG_CATS.map(c => {
      const stat = getCategoryStats(c.id);
      return {
        id: c.id,
        name: c.name,
        icon: c.icon,
        desc: c.desc,
        levelAvg: stat.levelAvg,
        rank: stat.rank,
        sessionsCount: stat.sessionsCount,
        avgAccuracy: stat.avgAccuracy,
        avgRtMs: stat.avgRtMs,
        avgScore: stat.avgScore
      };
    });

    const sessions = st?.sessions || [];
    let recentScoreDelta = null;
    if (sessions.length >= 4) {
      const half = Math.min(5, Math.floor(sessions.length / 2));
      const newer = sessions.slice(-half);
      const older = sessions.slice(-half * 2, -half);
      if (older.length) {
        const meanNew = newer.reduce((a, x) => a + (Number(x.score) || 0), 0) / newer.length;
        const meanOld = older.reduce((a, x) => a + (Number(x.score) || 0), 0) / older.length;
        recentScoreDelta = Math.round(meanNew - meanOld);
      }
    }

    const byBest = categories.slice().sort((a, b) =>
      (b.levelAvg - a.levelAvg) || (b.avgScore - a.avgScore) || (b.sessionsCount - a.sessionsCount)
    );
    const strongest = byBest[0] || null;
    const weakest = byBest[byBest.length - 1] || null;

    return {
      overallRank: overall.rank,
      levelAvg: overall.levelAvg,
      totalSessions: overall.totalSessions,
      recentScoreDelta,
      categories,
      strongest,
      weakest
    };
  };

  function clearRunTimers() {
    activeTimers.forEach(t => {
      try { clearTimeout(t); clearInterval(t); } catch (_) {}
    });
    activeTimers = [];
    try { window.speechSynthesis?.cancel?.(); } catch (_) {}
  }

  function regTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    activeTimers.push(id);
    return id;
  }

  function regInterval(fn, ms) {
    const id = setInterval(fn, ms);
    activeTimers.push(id);
    return id;
  }

  function speakText(text) {
    const st = ensureCogState();
    if (!st || st.audioEnabled === false) return;
    if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      const msg = String(text);
      // Short delay prevents iOS Safari from dropping utterances immediately after cancel().
      setTimeout(() => {
        try {
          const u = new SpeechSynthesisUtterance(msg);
          u.lang = (typeof S === 'object' && S?.lang === 'en') ? 'en-US' : 'de-DE';
          u.rate = 1.02;
          window.speechSynthesis.speak(u);
        } catch (_) {}
      }, 45);
    } catch (_) {}
  }

  function beepFeedback(ok) {
    const st = ensureCogState();
    if (!st || st.audioEnabled === false) return;
    try {
      const ACtx = window.AudioContext || window.webkitAudioContext;
      if (!ACtx) return;
      if (!window._v3CogAudioCtx) window._v3CogAudioCtx = new ACtx();
      const ctx = window._v3CogAudioCtx;
      if (ctx.state === 'suspended') ctx.resume();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = ok ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(ok ? 660 : 210, ctx.currentTime);
      if (ok) o.frequency.setValueAtTime(880, ctx.currentTime + 0.06);
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.18);
    } catch (_) {}
  }

  function unlockCogAudioAndTts() {
    const st = ensureCogState();
    if (!st || st.audioEnabled === false) return;
    try {
      const ACtx = window.AudioContext || window.webkitAudioContext;
      if (ACtx) {
        if (!window._v3CogAudioCtx) window._v3CogAudioCtx = new ACtx();
        const ctx = window._v3CogAudioCtx;
        if (ctx.state === 'suspended') ctx.resume();
        const buf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
      }
    } catch (_) {}
    try {
      if (typeof window.speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined' && !window._v3CogTtsWarmed) {
        window._v3CogTtsWarmed = true;
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        u.lang = 'de-DE';
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
  }

  function toneForTile(idx) {
    const st = ensureCogState();
    if (!st || st.audioEnabled === false) return;
    const freqs = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880];
    try {
      const ACtx = window.AudioContext || window.webkitAudioContext;
      if (!ACtx) return;
      if (!window._v3CogAudioCtx) window._v3CogAudioCtx = new ACtx();
      const ctx = window._v3CogAudioCtx;
      if (ctx.state === 'suspended') ctx.resume();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freqs[Math.abs(idx) % freqs.length], ctx.currentTime);
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
      o.connect(g).connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.16);
    } catch (_) {}
  }

  // ---- CSS Injection ----
  function ensureStyles() {
    if (document.getElementById('v3-cog-css')) return;
    const st = document.createElement('style');
    st.id = 'v3-cog-css';
    st.textContent = `
      .v3-cog-overlay {
        position: fixed; inset: 0; z-index: 10020; background: var(--bg); color: var(--tx);
        display: flex; flex-direction: column; overflow: auto; -webkit-overflow-scrolling: touch;
        padding: calc(14px + max(env(safe-area-inset-top, 0px), var(--safe-area-inset-top, 0px))) 16px calc(24px + max(env(safe-area-inset-bottom, 0px), var(--safe-area-inset-bottom, 0px)));
      }
      .v3-cog-wrap { max-width: 540px; width: 100%; margin: 0 auto; flex: 1; display: flex; flex-direction: column; }
      .v3-cog-stage {
        flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center;
        text-align: center; padding: 14px 8px; min-height: 280px;
      }
      .v3-cog-big-digit {
        font-size: 72px; font-weight: 900; color: var(--ac); line-height: 1.05;
        min-height: 84px; display: flex; align-items: center; justify-content: center;
      }
      .v3-cog-keypad {
        display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px;
        width: 100%; max-width: 300px; margin: 12px auto 0;
      }
      .v3-cog-key {
        min-height: 50px; font-size: 20px; font-weight: 700; border-radius: 12px;
        border: 1.5px solid var(--bd); background: var(--card); color: var(--tx); cursor: pointer;
      }
      .v3-cog-key:active { background: var(--ac2); border-color: var(--ac); }
      .v3-cog-mc-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;
        width: 100%; margin-top: 14px;
      }
      .v3-cog-mc-btn {
        min-height: 54px; padding: 10px 12px; border-radius: 12px; font-size: 16px; font-weight: 700;
        border: 1.5px solid var(--bd); background: var(--card); color: var(--tx); cursor: pointer;
      }
      .v3-cog-mc-btn:active { border-color: var(--ac); background: var(--ac2); }
      .v3-cog-mc-btn.ok { border-color: #16a34a; background: rgba(22, 163, 74, .18); }
      .v3-cog-mc-btn.bad { border-color: #dc2626; background: rgba(220, 38, 38, .18); }
      .v3-cog-gauges-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: 10px;
        width: 100%; margin: 10px 0;
      }
      .v3-cog-gauge-box {
        background: var(--card); border: 1.5px solid var(--bd); border-radius: 14px;
        padding: 10px 6px; display: flex; flex-direction: column; align-items: center; gap: 4px;
      }
      .v3-cog-cube-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;
        width: 100%; max-width: 380px; margin: 10px auto 0;
      }
      .v3-cog-cube-card {
        background: var(--card); border: 1.5px solid var(--bd); border-radius: 14px;
        padding: 8px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px;
      }
      .v3-cog-cube-card.ok { border-color: #16a34a; background: rgba(22, 163, 74, .18); }
      .v3-cog-cube-card.bad { border-color: #dc2626; background: rgba(220, 38, 38, .18); }
      .v3-cog-timerbar { width: 100%; height: 6px; background: var(--bd); border-radius: 99px; overflow: hidden; margin: 6px 0 10px; }
      .v3-cog-timerbar > i { display: block; height: 100%; background: var(--ac); transition: width .12s linear; }
      .v3-cog-seq-grid { display: grid; gap: 8px; width: 100%; max-width: 300px; margin: 10px auto; }
      .v3-cog-seq-cell {
        aspect-ratio: 1 / 1; border-radius: 12px; border: 1.5px solid var(--bd); background: var(--card);
        color: var(--tx); font-weight: 800; font-size: 16px; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: transform .1s ease, background .12s ease, border-color .12s ease;
      }
      .v3-cog-seq-cell.lit { background: var(--ac); border-color: var(--ac); color: #fff; transform: scale(1.04); }
      .v3-cog-seq-cell.ok { background: rgba(22, 163, 74, .22); border-color: #16a34a; }
      .v3-cog-seq-cell.bad { background: rgba(220, 38, 38, .22); border-color: #dc2626; }
      .v3-cog-dual-bars { display: grid; gap: 8px; width: 100%; margin: 6px 0 12px; }
      .v3-cog-dual-gauge {
        background: var(--card); border: 1.5px solid var(--bd); border-radius: 12px; padding: 8px 10px;
        cursor: pointer; text-align: left; width: 100%; color: var(--tx);
      }
      .v3-cog-dual-gauge:active { transform: scale(.985); border-color: var(--ac); }
      .v3-cog-dual-track { width: 100%; height: 12px; background: var(--bg); border-radius: 99px; overflow: hidden; margin-top: 5px; border: 1px solid var(--bd); }
      .v3-cog-dual-fill { height: 100%; background: var(--ok); transition: width .12s linear, background .15s ease; }
      .v3-cog-dual-fill.warn { background: #f59e0b; }
      .v3-cog-dual-fill.crit { background: #dc2626; }
      .v3-cog-rot-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; width: 100%; max-width: 360px; margin: 10px auto; }
      .v3-cog-rot-box { background: var(--card); border: 1.5px solid var(--bd); border-radius: 14px; padding: 10px; display: flex; flex-direction: column; align-items: center; gap: 4px; }
      .v3-cog-seq-strip { display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap; margin: 10px 0; }
      .v3-cog-seq-chip { background: var(--card); border: 1.5px solid var(--bd); border-radius: 10px; padding: 8px 10px; font-weight: 800; font-size: 16px; min-width: 44px; text-align: center; }
    `;
    document.head.appendChild(st);
  }

  // ---- 3D Chiral Cube Engine (100 % exact cross-product math) ----
  const CUBE_VECS = {
    U: [0, 0, 1],
    D: [0, 0, -1],
    F: [0, -1, 0],
    B: [0, 1, 0],
    L: [-1, 0, 0],
    R: [1, 0, 0]
  };
  const FACE_IDS = ['U', 'D', 'F', 'B', 'L', 'R'];
  const OPP_FACE = { U: 'D', D: 'U', F: 'B', B: 'F', L: 'R', R: 'L' };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const vecEq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

  const VALID_TRIPLES = [];
  FACE_IDS.forEach(top => {
    FACE_IDS.forEach(front => {
      if (front === top || front === OPP_FACE[top]) return;
      FACE_IDS.forEach(right => {
        if (right === top || right === OPP_FACE[top] || right === front || right === OPP_FACE[front]) return;
        if (vecEq(cross(CUBE_VECS[front], CUBE_VECS[right]), CUBE_VECS[top])) {
          VALID_TRIPLES.push([top, front, right]);
        }
      });
    });
  });

  const CUBE_SYMS = [
    { id: 'dot', svg: '<circle cx="24" cy="24" r="9" fill="var(--tx)"/>' },
    { id: 'tri', svg: '<polygon points="24,11 37,35 11,35" fill="var(--ac)"/>' },
    { id: 'sq', svg: '<rect x="14" y="14" width="20" height="20" rx="3" fill="none" stroke="var(--tx)" stroke-width="4"/>' },
    { id: 'cross', svg: '<path d="M24 12v24M12 24h24" stroke="var(--mc)" stroke-width="5" stroke-linecap="round"/>' },
    { id: 'ring', svg: '<circle cx="24" cy="24" r="10" fill="none" stroke="var(--ac)" stroke-width="4.5"/>' },
    { id: 'diag', svg: '<polygon points="24,10 38,24 24,38 10,24" fill="var(--mc)"/>' }
  ];

  function generateCubePuzzle() {
    const symPerm = shuffle(CUBE_SYMS);
    const faceMap = {};
    FACE_IDS.forEach((f, idx) => { faceMap[f] = symPerm[idx]; });
    const answerTriple = pick(VALID_TRIPLES);

    const isTripleValid = tr => VALID_TRIPLES.some(v => v[0] === tr[0] && v[1] === tr[1] && v[2] === tr[2]);
    const distractors = [];
    // 1. Chirality swap (exact mirror impossibility)
    const mirror = [answerTriple[0], answerTriple[2], answerTriple[1]];
    if (!isTripleValid(mirror)) distractors.push(mirror);
    // 2. Opposite-face violations or reversed triples
    let guard = 0;
    while (distractors.length < 3 && guard < 80) {
      guard++;
      const a = pick(FACE_IDS);
      const b = guard % 2 === 0 ? OPP_FACE[a] : pick(FACE_IDS.filter(x => x !== a));
      const c = pick(FACE_IDS.filter(x => x !== a && x !== b));
      const cand = shuffle([a, b, c]);
      if (!isTripleValid(cand) && !distractors.some(d => d.join(',') === cand.join(','))) {
        distractors.push(cand);
      }
    }
    const choices = shuffle([
      { triple: answerTriple, correct: true },
      ...distractors.map(t => ({ triple: t, correct: false }))
    ]);
    return { faceMap, choices };
  }

  function renderCubeNetSvg(faceMap) {
    // Net layout: B above U, L left of U, R right of U, F below U, D below F
    const cells = [
      { f: 'B', x: 46, y: 4 },
      { f: 'L', x: 4, y: 46 },
      { f: 'U', x: 46, y: 46 },
      { f: 'R', x: 88, y: 46 },
      { f: 'F', x: 46, y: 88 },
      { f: 'D', x: 46, y: 130 }
    ];
    return `
      <svg viewBox="0 0 134 176" style="width:128px;height:168px;display:block;margin:0 auto">
        ${cells.map(c => `
          <g transform="translate(${c.x},${c.y})">
            <rect x="0" y="0" width="40" height="40" rx="5" fill="var(--card)" stroke="var(--bd)" stroke-width="1.8"/>
            <g transform="translate(2,2) scale(0.75)">${faceMap[c.f].svg}</g>
          </g>
        `).join('')}
      </svg>`;
  }

  function renderIsoCubeSvg(faceMap, triple) {
    const [topF, frontF, rightF] = triple;
    // Isometric projection for top, front (bottom-left visible), right (bottom-right visible)
    // Center vertex (55, 52), Top (55,14), TopRight (90,33), RightBot (90,71), Bottom (55,90), LeftBot (20,71), TopLeft (20,33)
    return `
      <svg viewBox="0 0 110 104" style="width:94px;height:88px;display:block">
        <polygon points="55,14 90,33 55,52 20,33" fill="var(--bg)" stroke="var(--tx)" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="20,33 55,52 55,90 20,71" fill="var(--card)" stroke="var(--tx)" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="55,52 90,33 90,71 55,90" fill="var(--ac2)" stroke="var(--tx)" stroke-width="1.8" stroke-linejoin="round"/>
        <g transform="translate(39,17) scale(0.66,0.44)">${faceMap[topF].svg}</g>
        <g transform="translate(23,43) scale(0.62) skewY(26)">${faceMap[frontF].svg}</g>
        <g transform="translate(57,57) scale(0.62) skewY(-26)">${faceMap[rightF].svg}</g>
      </svg>`;
  }

  // ---- Shapes & Colors for Gauges / Go-No-Go / Stroop ----
  const COG_COLORS = [
    { id: 'blue', name: 'Blau', hex: '#2563eb' },
    { id: 'green', name: 'Grün', hex: '#16a34a' },
    { id: 'red', name: 'Rot', hex: '#dc2626' },
    { id: 'purple', name: 'Violett', hex: '#9333ea' },
    { id: 'yellow', name: 'Gelb', hex: '#ca8a04' },
    { id: 'cyan', name: 'Türkis', hex: '#0891b2' }
  ];

  const COG_SHAPES = [
    { id: 'circle', name: 'Kreis', draw: (col, txt) => `<svg viewBox="0 0 80 80" width="66" height="66"><circle cx="40" cy="40" r="34" fill="${col}"/><text x="40" y="49" text-anchor="middle" font-size="26" font-weight="800" fill="#fff">${safeEsc(txt || '')}</text></svg>` },
    { id: 'square', name: 'Quadrat', draw: (col, txt) => `<svg viewBox="0 0 80 80" width="66" height="66"><rect x="8" y="8" width="64" height="64" rx="10" fill="${col}"/><text x="40" y="49" text-anchor="middle" font-size="26" font-weight="800" fill="#fff">${safeEsc(txt || '')}</text></svg>` },
    { id: 'triangle', name: 'Dreieck', draw: (col, txt) => `<svg viewBox="0 0 80 80" width="66" height="66"><polygon points="40,6 74,70 6,70" fill="${col}"/><text x="40" y="56" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">${safeEsc(txt || '')}</text></svg>` },
    { id: 'diamond', name: 'Raute', draw: (col, txt) => `<svg viewBox="0 0 80 80" width="66" height="66"><polygon points="40,4 76,40 40,76 4,40" fill="${col}"/><text x="40" y="49" text-anchor="middle" font-size="24" font-weight="800" fill="#fff">${safeEsc(txt || '')}</text></svg>` }
  ];

  // ---- Procedural Math & Word Problems ----
  function makeNumericChoices(answer, spreadList) {
    const set = new Set([answer]);
    const spreads = spreadList || [2, -2, 5, -5, 10, -10, 1, -1, 12, -8];
    let i = 0;
    while (set.size < 4 && i < 40) {
      const delta = spreads[i % spreads.length] * (i >= spreads.length ? 2 : 1);
      const cand = Math.round((answer + delta) * 100) / 100;
      if (cand > 0 && cand !== answer) set.add(cand);
      i++;
    }
    while (set.size < 4) set.add(answer + set.size * 3 + 1);
    return shuffle([...set]);
  }

  function genMathSpeedQuestion(level) {
    let text = '', ans = 0;
    const mode = level <= 1 ? randInt(0, 1) : level === 2 ? randInt(0, 2) : randInt(0, 4);
    if (mode === 0) {
      const max = 25 + level * 22;
      const a = randInt(12, max), b = randInt(8, max);
      text = `${a} + ${b} = ?`;
      ans = a + b;
    } else if (mode === 1) {
      const max = 35 + level * 25;
      const b = randInt(9, Math.floor(max * 0.65));
      const a = b + randInt(7, max);
      text = `${a} − ${b} = ?`;
      ans = a - b;
    } else if (mode === 2) {
      const a = randInt(4, 9 + level * 2);
      const b = randInt(3, 9 + level);
      text = `${a} × ${b} = ?`;
      ans = a * b;
    } else if (mode === 3) {
      const b = randInt(3, 8 + level);
      const res = randInt(4, 12 + level * 3);
      text = `${b * res} ÷ ${b} = ?`;
      ans = res;
    } else {
      const pct = pick(level <= 3 ? [10, 20, 25, 50] : [10, 15, 20, 25, 30, 40, 75]);
      const base = pick([40, 60, 80, 100, 120, 160, 200, 240, 300, 320, 400]);
      ans = Math.round((base * pct) / 100);
      text = `${pct} % von ${base} = ?`;
    }
    return {
      prompt: text,
      answer: ans,
      choices: makeNumericChoices(ans, [10, -10, 2, -2, 4, -4, 6, -6]).map(v => ({ label: String(v), val: v }))
    };
  }

  function fmtEuro(val) {
    const r = Math.round(val * 100) / 100;
    return (Number.isInteger(r) ? String(r) : r.toFixed(2).replace('.', ',')) + ' €';
  }

  function genMathWordQuestion(level) {
    const tType = pick(level <= 2 ? ['discount', 'age', 'units', 'rule3'] : ['discount', 'age', 'speed', 'units', 'rule3']);

    if (tType === 'discount') {
      const pct = pick(level <= 2 ? [10, 20, 25, 50] : [15, 20, 25, 30, 40]);
      const price = pick([40, 60, 80, 90, 98, 120, 140, 150, 180, 220]);
      const ans = Math.round(price * (100 - pct)) / 100;
      const trapSaved = Math.round(price * pct) / 100;
      const opts = new Set([ans, trapSaved > 5 && trapSaved !== ans ? trapSaved : ans + 5]);
      while (opts.size < 4) opts.add(Math.max(5, Math.round((ans + pick([-8, -4, 4, 8, 10, -10])) * 10) / 10));
      return {
        prompt: `Ein Artikel kostet ${fmtEuro(price)} und bekommt ${pct} % Rabatt. Wie viel kostet er jetzt?`,
        answer: fmtEuro(ans),
        explain: `${pct} % von ${fmtEuro(price)} sind ${fmtEuro(trapSaved)} ➔ Endpreis ${fmtEuro(ans)}`,
        choices: shuffle([...opts]).map(v => ({ label: fmtEuro(v), val: fmtEuro(v) }))
      };
    }

    if (tType === 'age') {
      const young = randInt(7, 22);
      const diff = randInt(22, 38);
      const old = young + diff;
      const sum = young + old;
      const askYounger = Math.random() < 0.65;
      const ans = askYounger ? young : old;
      const trap = Math.max(2, sum - diff); // classic S - D mistake
      const set = new Set([ans, trap !== ans ? trap : ans + 4]);
      while (set.size < 4) set.add(Math.max(3, ans + pick([-6, -3, 3, 6, 8])));
      const pair = pick([['Mutter', 'Tochter'], ['Vater', 'Sohn'], ['Anna', 'Ben']]);
      const q = askYounger
        ? `${pair[0]} und ${pair[1]} sind zusammen ${sum} Jahre alt. ${pair[0]} ist ${diff} Jahre älter. Wie alt ist ${pair[1]}?`
        : `${pair[0]} und ${pair[1]} sind zusammen ${sum} Jahre alt. ${pair[0]} ist ${diff} Jahre älter. Wie alt ist ${pair[0]}?`;
      return {
        prompt: q,
        answer: `${ans} J.`,
        explain: `(${sum} − ${diff}) ÷ 2 = ${young} Jahre (${pair[1]}), +${diff} = ${old} Jahre`,
        choices: shuffle([...set]).map(v => ({ label: `${v} J.`, val: `${v} J.` }))
      };
    }

    if (tType === 'speed') {
      if (Math.random() < 0.5) {
        const kmh = pick([60, 80, 90, 100, 120, 150]);
        const mins = pick([20, 30, 40, 45, 75, 80, 90]);
        const ans = Math.round((kmh * mins) / 60);
        const hTxt = mins >= 60 ? `${Math.floor(mins / 60)} Std. ${mins % 60 ? (mins % 60) + ' Min.' : ''}`.trim() : `${mins} Min.`;
        return {
          prompt: `Du bewegst dich mit ${kmh} km/h für ${hTxt}. Welche Strecke legst du zurück?`,
          answer: `${ans} km`,
          explain: `${kmh} km/h × ${mins}/60 Std. = ${ans} km`,
          choices: makeNumericChoices(ans, [10, -10, 15, -15, 20, -5]).map(v => ({ label: `${v} km`, val: `${v} km` }))
        };
      }
      const kmh = pick([40, 60, 80, 100, 120]);
      const mins = pick([15, 30, 45, 75, 90]);
      const dist = (kmh * mins) / 60;
      return {
        prompt: `Wie viele Minuten dauert eine Strecke von ${dist} km bei konstant ${kmh} km/h?`,
        answer: `${mins} Min.`,
        explain: `${dist} ÷ ${kmh} Std. = ${mins} Minuten`,
        choices: makeNumericChoices(mins, [15, -15, 10, -10, 20, 5]).map(v => ({ label: `${v} Min.`, val: `${v} Min.` }))
      };
    }

    if (tType === 'units') {
      const kind = pick(['kmh_ms', 'l_ml', 'time_min', 'km_m']);
      if (kind === 'kmh_ms') {
        const ms = pick([5, 10, 15, 20, 25, 30, 35, 40]);
        const kmh = Math.round(ms * 3.6);
        const toMs = Math.random() < 0.55;
        return toMs ? {
          prompt: `Wie viel m/s entsprechen ${kmh} km/h?`,
          answer: `${ms} m/s`,
          explain: `${kmh} ÷ 3,6 = ${ms} m/s`,
          choices: makeNumericChoices(ms, [5, -5, 10, 3, -3]).map(v => ({ label: `${v} m/s`, val: `${v} m/s` }))
        } : {
          prompt: `Wie viel km/h entsprechen ${ms} m/s?`,
          answer: `${kmh} km/h`,
          explain: `${ms} × 3,6 = ${kmh} km/h`,
          choices: makeNumericChoices(kmh, [18, -18, 12, -12, 36]).map(v => ({ label: `${v} km/h`, val: `${v} km/h` }))
        };
      }
      if (kind === 'l_ml') {
        const l = pick([0.75, 1.25, 1.5, 2.4, 3.2]);
        const ml = Math.round(l * 1000);
        return {
          prompt: `Wie viel Milliliter sind ${String(l).replace('.', ',')} Liter?`,
          answer: `${ml} ml`,
          explain: `1 Liter = 1000 ml ➔ ${ml} ml`,
          choices: makeNumericChoices(ml, [250, -250, 500, -500, 100]).map(v => ({ label: `${v} ml`, val: `${v} ml` }))
        };
      }
      if (kind === 'time_min') {
        const h = randInt(2, 5);
        const m = pick([15, 25, 35, 45]);
        const ans = h * 60 + m;
        return {
          prompt: `Wie viele Minuten sind ${h} Std. ${m} Min.?`,
          answer: `${ans} Min.`,
          explain: `${h} × 60 + ${m} = ${ans} Min.`,
          choices: makeNumericChoices(ans, [60, -60, 20, -20, 10]).map(v => ({ label: `${v} Min.`, val: `${v} Min.` }))
        };
      }
      const km = pick([1.8, 2.5, 4.2, 7.5, 12.4]);
      const m = Math.round(km * 1000);
      return {
        prompt: `Wie viele Meter sind ${String(km).replace('.', ',')} km?`,
        answer: `${m} m`,
        explain: `1 km = 1000 m ➔ ${m} m`,
        choices: makeNumericChoices(m, [1000, -1000, 500, -500, 200]).map(v => ({ label: `${v} m`, val: `${v} m` }))
      };
    }

    // Dreisatz / Tank-Bruchteil
    if (Math.random() < 0.5) {
      const n1 = pick([2, 3, 4, 5]);
      const unitPrice = pick([1.5, 2.5, 3.5, 4.0, 6.0]);
      const n2 = n1 + pick([2, 3, 4]);
      const ans = Math.round(n2 * unitPrice * 100) / 100;
      const total1 = n1 * unitPrice;
      const opts = new Set([ans]);
      while (opts.size < 4) opts.add(Math.max(2, Math.round((ans + pick([-3, -1.5, 1.5, 3, 4.5])) * 100) / 100));
      return {
        prompt: `${n1} Flaschen kosten zusammen ${fmtEuro(total1)}. Wie viel kosten ${n2} Flaschen?`,
        answer: fmtEuro(ans),
        explain: `1 Flasche = ${fmtEuro(unitPrice)} ➔ ${n2} × ${fmtEuro(unitPrice)} = ${fmtEuro(ans)}`,
        choices: shuffle([...opts]).map(v => ({ label: fmtEuro(v), val: fmtEuro(v) }))
      };
    }
    const denom = pick([3, 4, 5]);
    const cap = denom * pick([12, 16, 20, 25]);
    const part = cap / denom;
    return {
      prompt: `Ein Tank ist zu 1/${denom} gefüllt (${part} Liter). Wie viel Liter fasst er insgesamt?`,
      answer: `${cap} l`,
      explain: `${part} l × ${denom} = ${cap} l`,
      choices: makeNumericChoices(cap, [20, -20, 15, -15, 10]).map(v => ({ label: `${v} l`, val: `${v} l` }))
    };
  }

  // ---- Runner Engine ----
  function getOverlay() {
    ensureStyles();
    let ov = document.getElementById('v3CogOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v3CogOverlay';
      ov.className = 'v3-cog-overlay';
      document.body.appendChild(ov);
    }
    return ov;
  }

  window.v3CogClose = function () {
    clearRunTimers();
    if (keyListenerAttached) {
      document.removeEventListener('keydown', keyListenerAttached);
      keyListenerAttached = null;
    }
    runState = null;
    document.getElementById('v3CogOverlay')?.remove();
    if (typeof window.v3SyncOngoingNotification === 'function') window.v3SyncOngoingNotification();
    if (typeof render === 'function') render();
    setTimeout(() => window.bondMaybeShowSupporterPrompt?.(), 420);
  };

  window.v3CogToggleAudio = function () {
    const st = ensureCogState();
    if (!st) return;
    st.audioEnabled = !st.audioEnabled;
    if (!st.audioEnabled) try { window.speechSynthesis?.cancel?.(); } catch (_) {}
    if (typeof save === 'function') save();
    const btn = document.getElementById('v3CogAudioBtn');
    if (btn) btn.textContent = st.audioEnabled ? '🔊 Ton an' : '🔇 Stumm';
  };

  function renderRunShell(title, subtitle, bodyHtml) {
    const st = ensureCogState();
    const ov = getOverlay();
    const qInfo = runState && runState.queue.length > 1
      ? `<span class="chip" style="font-size:11px;padding:3px 9px">Übung ${runState.queueIdx + 1}/${runState.queue.length}</span>`
      : '';
    ov.innerHTML = `
      <div class="v3-cog-wrap">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
          <div style="flex:1;min-width:0">
            <div style="font-size:16px;font-weight:800">${safeEsc(title)}</div>
            <div class="mu" style="font-size:12px">${safeEsc(subtitle)}</div>
          </div>
          <div class="r" style="gap:6px;flex-wrap:nowrap">
            ${qInfo}
            <button type="button" id="v3CogAudioBtn" class="chip" style="padding:5px 9px;font-size:12px" onclick="v3CogToggleAudio()">${st?.audioEnabled !== false ? '🔊 Ton an' : '🔇 Stumm'}</button>
            <button type="button" class="x" onclick="v3CogClose()" aria-label="Beenden">✕</button>
          </div>
        </div>
        <div class="v3-cog-stage" id="v3CogStage">${bodyHtml}</div>
      </div>`;
  }

  function pickDrillForCat(catId) {
    if (catId === 'spatial') {
      const st = ensureCogState();
      const rotLvl = st?.drillLevels?.mental_rot || 1;
      const spatialRuns = (st?.sessions || []).filter(s => s.catId === 'spatial').length;
      if (rotLvl <= 1 || spatialRuns < 2 || (rotLvl <= 2 && Math.random() < 0.75)) {
        return 'mental_rot';
      }
    }
    return pick(COG_DRILLS.filter(d => d.catId === catId)).id;
  }

  function buildQueue(mode, duration, singleDrillId) {
    if (singleDrillId) return [singleDrillId];
    const wantCount = duration === 'short' ? 2 : duration === 'long' ? 7 : 4;
    if (mode === 'mix' || !mode) {
      if (wantCount === 2) {
        const cats = shuffle(COG_CATS).slice(0, 2);
        return cats.map(c => pickDrillForCat(c.id));
      }
      if (wantCount === 7) {
        const base4 = COG_CATS.map(c => pickDrillForCat(c.id));
        const used = new Set(base4);
        const extra = shuffle(COG_DRILLS.filter(d => !used.has(d.id))).slice(0, 3).map(d => d.id);
        return [...base4, ...extra];
      }
      return COG_CATS.map(c => pickDrillForCat(c.id));
    }
    const catDrills = COG_DRILLS.filter(d => d.catId === mode).map(d => d.id);
    if (wantCount >= 7) {
      const pool = [...catDrills, ...shuffle(catDrills), ...shuffle(COG_DRILLS.map(d => d.id))];
      return pool.slice(0, 6);
    }
    return wantCount >= 4 && catDrills.length < 3 ? [...catDrills, ...shuffle(catDrills)].slice(0, 3) : catDrills;
  }

  function cogDurationMeta(duration) {
    if (duration === 'short') return { label: 'Kurz-Mix', title: 'Kurz-Mix (~3–4 Min.)', txt: '~3–4 Min. · 2 Übungen' };
    if (duration === 'long') return { label: 'Intensiv-Mix', title: 'Intensiv-Mix (~8–10 Min.)', txt: '~8–10 Min. · 7 Übungen' };
    return { label: 'Standard-Mix', title: 'Standard-Mix (~5–7 Min.)', txt: '~5–7 Min. · 4 Übungen' };
  }

  function cogPlanLabel(mode, duration) {
    if (!mode || mode === 'mix') return cogDurationMeta(duration).label;
    return COG_CATS.find(c => c.id === mode)?.name || mode;
  }

  window.v3CogStartMode = function (mode, duration) {
    const dur = duration || 'standard';
    const queue = buildQueue(mode || 'mix', dur, null);
    startSessionQueue(queue, cogDurationMeta(dur).title, mode || 'mix');
  };

  window.v3CogStartSingle = function (drillId, forcedLevel) {
    const st = ensureCogState();
    if (forcedLevel && st) {
      st.drillLevels[drillId] = Math.max(1, Math.min(7, Number(forcedLevel) || 1));
      if (typeof save === 'function') save();
    }
    const d = COG_DRILLS.find(x => x.id === drillId);
    if (!d) return;
    startSessionQueue([drillId], d.name, d.catId);
  };

  window.v3CogStartActivePlan = function () {
    const st = ensureCogState();
    const ap = st?.activePlan;
    if (!ap) return window.v3CogStartMode('mix', 'standard');
    const queue = buildQueue(ap.mode || 'mix', ap.duration || 'standard', null);
    const meta = cogDurationMeta(ap.duration);
    const label = ap.duration === 'short' ? 'Plan-Einheit (~3–4 Min.)' : ap.duration === 'long' ? 'Plan-Einheit (~8–10 Min.)' : 'Plan-Einheit (~5–7 Min.)';
    startSessionQueue(queue, label || meta.title, ap.mode || 'mix', true);
  };

  function getDrillBriefing(drillId, lvl) {
    const level = Math.max(1, Number(lvl) || 1);
    const map = {
      digit_span: level >= 4
        ? `Merke dir die angezeigten/gesprochenen Ziffern und gib sie anschließend über das Tastenfeld <b>rückwärts</b> ein.`
        : `Merke dir die angezeigten/gesprochenen Ziffern der Reihe nach und gib sie danach <b>vorwärts</b> ein.`,
      gauges: `Präge dir für jede Cockpit-Anzeige <b>Farbe, Form und Zahlenwert</b> ein, bevor die Anzeigen verschwinden, und ordne danach die gefragten Werte zu.`,
      symbol_seq: `Beobachte, in welcher Reihenfolge die Felder aufleuchten, und tippe die <b>exakte Sequenz</b> danach Feld für Feld nach.`,
      go_nogo: `Tippe <b>so schnell wie möglich</b>, sobald Ziel-Form und Ziel-Farbe erscheinen – bei allen anderen Reizen <b>nicht tippen</b>.`,
      stroop: `Wähle immer die <b>Schriftfarbe</b>, in der das Wort gedruckt ist – nicht die Bedeutung des Wortes selbst.`,
      dual_task: `Halte oben alle Pegel per Tipp über <b>25 %</b> (nicht absinken lassen) und löse gleichzeitig unten die kurzen Rechenaufgaben.`,
      cube_fold: `Falte das 2D-Würfelnetz gedanklich zum 3D-Würfel zusammen und tippe auf die <b>eine korrekte</b> Würfelansicht.`,
      mental_rot: level >= 3
        ? `Erkenne bei Figuren, ob sie nur <b>gedreht</b> oder <b>gespiegelt</b> wurden – und bestimme bei Kompass-Aufgaben den neuen Zielkurs.`
        : `Vergleiche beide Figuren und entscheide, ob die rechte Figur <b>nur gedreht (gleich)</b> oder <b>gespiegelt</b> ist.`,
      math_speed: `Löse schnelle Aufgaben zu <b>+, −, ×, ÷ und Prozent</b> per Multiple Choice – Tempo und Genauigkeit zählen.`,
      math_word: `Löse kompakte Alltags- und Einheitenaufgaben (Rabatt, Alter, Geschwindigkeit, Dreisatz) – prüfe kurz, ob das Ergebnis plausibel ist.`,
      pattern_seq: `Erkenne das Gesetz der Zahlen- oder Grafikfolge und wähle den <b>passenden nächsten Schritt</b>.`
    };
    return map[drillId] || 'Löse die Aufgaben so konzentriert und zügig wie möglich.';
  }

  function renderBriefingBox(d, lvl, heading) {
    if (!d) return '';
    return `
      <div style="background:var(--bg);border:1px solid var(--bd);border-radius:10px;padding:10px 12px;text-align:left;margin:10px 0">
        <div class="mu" style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.03em">${safeEsc(heading)}</div>
        <div style="font-weight:700;font-size:14px;margin:2px 0 4px">${d.icon} ${safeEsc(d.name)} <small class="mu">(Stufe ${lvl}/7)</small></div>
        <div style="font-size:13px;line-height:1.45">${getDrillBriefing(d.id, lvl)}</div>
      </div>`;
  }

  window.v3GetActiveCognitiveSession = function () {
    if (!runState || !Array.isArray(runState.queue)) return null;
    if ((runState.results?.length || 0) >= runState.queue.length) return null;
    const drillId = runState.queue[runState.queueIdx];
    const d = COG_DRILLS.find(x => x.id === drillId);
    return {
      planTitle: runState.planTitle || 'Kognitiv-Training',
      drillName: d?.name || 'Übung',
      stepNum: (runState.queueIdx || 0) + 1,
      totalSteps: runState.queue.length,
      startedAtMs: runState.startedAtMs || Date.now()
    };
  };

  window.v3CogGetDrillIds = function () {
    return COG_DRILLS.map(d => d.id);
  };

  window.v3CogStartSingleForFocusUnlock = function (drillId, onVerifiedComplete) {
    const picked = COG_DRILLS.find(d => d.id === drillId) || COG_DRILLS[0];
    startSessionQueue([picked.id], 'Fokus-Freischaltung · ' + picked.name, 'focus_unlock', false);
    if (runState) {
      runState.onFocusUnlockComplete = typeof onVerifiedComplete === 'function' ? onVerifiedComplete : null;
    }
  };

  function startSessionQueue(queue, planTitle, planMode, isPlanRun) {
    ensureCogState();
    clearRunTimers();
    const estTotalSec = queue.reduce((a, id) => a + (COG_DRILLS.find(d => d.id === id)?.estSec || 70), 0);
    const estMinLo = Math.max(1, Math.floor(estTotalSec / 60));
    const estMinHi = Math.max(estMinLo + 1, Math.ceil((estTotalSec * 1.25) / 60));

    runState = {
      queue,
      queueIdx: 0,
      planTitle,
      planMode,
      isPlanRun: !!isPlanRun,
      startedAtMs: Date.now(),
      results: [],
      drillCtx: null
    };
    if (typeof window.v3SyncOngoingNotification === 'function') window.v3SyncOngoingNotification();

    if (queue.length > 1) {
      const firstD = COG_DRILLS.find(x => x.id === queue[0]);
      const firstLvl = S.cognitive.drillLevels[queue[0]] || 1;
      renderRunShell(
        planTitle,
        `Dauer ca. ${estMinLo}–${estMinHi} Min. · ${queue.length} Übungen`,
        `<div class="c" style="width:100%;text-align:left">
          <h3 style="margin:0 0 6px">Dein Trainingsablauf <span class="bond-count-pill">${queue.length}</span></h3>
          <p class="mu" style="margin:0 0 10px;font-size:13px">Geschätzte Dauer: <b>${estMinLo}–${estMinHi} Min.</b> Danach kannst du bei Bedarf direkt weitere Runden anhängen.</p>
          ${queue.map((id, i) => {
            const d = COG_DRILLS.find(x => x.id === id);
            const lvl = S.cognitive.drillLevels[id] || 1;
            return `<div class="settingsRow" style="padding:6px 0;border-bottom:1px solid var(--bd)"><span>${i + 1}. ${d.icon} <b>${safeEsc(d.name)}</b></span><span class="mu" style="font-size:12px">Stufe ${lvl}</span></div>`;
          }).join('')}
          ${renderBriefingBox(firstD, firstLvl, 'Gleich zuerst')}
          <button type="button" class="b" style="width:100%;margin-top:6px" onclick="v3CogLaunchCurrent()">▶ Jetzt starten</button>
        </div>`
      );
    } else {
      const d = COG_DRILLS.find(x => x.id === queue[0]);
      const lvl = S.cognitive.drillLevels[queue[0]] || 1;
      const estMin = Math.max(1, Math.round((d?.estSec || 70) / 60));
      renderRunShell(
        `${d?.icon || '🧩'} ${d?.name || 'Übung'}`,
        `~${estMin} Min. · Stufe ${lvl}/7`,
        `<div class="c" style="width:100%;text-align:left">
          ${renderBriefingBox(d, lvl, 'So geht’s')}
          <button type="button" class="b" style="width:100%;margin-top:6px" onclick="v3CogLaunchCurrent()">▶ Los geht’s</button>
        </div>`
      );
    }
  }

  window.v3CogLaunchCurrent = function () {
    if (!runState) return;
    clearRunTimers();
    unlockCogAudioAndTts();
    const drillId = runState.queue[runState.queueIdx];
    const d = COG_DRILLS.find(x => x.id === drillId);
    const lvl = S.cognitive.drillLevels[drillId] || 1;
    runState.drillCtx = {
      drill: d,
      level: lvl,
      startedAt: Date.now(),
      correct: 0,
      total: 0,
      rts: []
    };
    if (typeof window.v3SyncOngoingNotification === 'function') window.v3SyncOngoingNotification();
    if (drillId === 'digit_span') runDigitSpan();
    else if (drillId === 'gauges') runGauges();
    else if (drillId === 'symbol_seq') runSymbolSeq();
    else if (drillId === 'go_nogo') runGoNoGo();
    else if (drillId === 'stroop') runStroop();
    else if (drillId === 'dual_task') runDualTask();
    else if (drillId === 'cube_fold') runCubeFold();
    else if (drillId === 'mental_rot') runMentalRot();
    else if (drillId === 'math_speed') runMathSpeed();
    else if (drillId === 'math_word') runMathWord();
    else if (drillId === 'pattern_seq') runPatternSeq();
  };

  function finishCurrentDrill() {
    clearRunTimers();
    if (!runState || !runState.drillCtx) return;
    const ctx = runState.drillCtx;
    const d = ctx.drill;
    const st = ensureCogState();
    const total = Math.max(1, ctx.total);
    const accuracy = Math.round((ctx.correct / total) * 100);
    const avgRtMs = ctx.rts.length ? Math.round(ctx.rts.reduce((a, b) => a + b, 0) / ctx.rts.length) : 0;

    // Score (0-100): accuracy weighted 80%, speed bonus 20% where applicable
    let speedBonus = 15;
    if (avgRtMs > 0) {
      if (d.id === 'go_nogo' || d.id === 'stroop') speedBonus = Math.max(0, Math.min(20, Math.round((1600 - avgRtMs) / 60)));
      else speedBonus = Math.max(0, Math.min(20, Math.round((9000 - avgRtMs) / 400)));
    }
    const score = Math.max(0, Math.min(100, Math.round(accuracy * 0.8 + speedBonus)));
    const durationSec = Math.max(5, Math.round((Date.now() - ctx.startedAt) / 1000));

    // Level-Up tracking (2× >= 85%)
    let leveledUpTo = null;
    if (score >= 85) {
      st.streakPass[d.id] = (Number(st.streakPass[d.id]) || 0) + 1;
      if (st.streakPass[d.id] >= 2 && ctx.level < 7) {
        st.drillLevels[d.id] = ctx.level + 1;
        st.streakPass[d.id] = 0;
        leveledUpTo = ctx.level + 1;
      }
    } else if (score < 60) {
      st.streakPass[d.id] = 0;
    }

    const sessionEntry = {
      id: 'cog_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      at: new Date().toISOString(),
      date: todayStr(),
      drillId: d.id,
      catId: d.catId,
      level: ctx.level,
      score,
      accuracy,
      avgRtMs,
      correct: ctx.correct,
      total,
      durationSec
    };
    st.sessions.push(sessionEntry);
    if (st.sessions.length > 400) st.sessions = st.sessions.slice(-400);

    S.exerciseHistory = Array.isArray(S.exerciseHistory) ? S.exerciseHistory : [];
    S.exerciseHistory.push({
      id: 'cog_' + d.id,
      name: 'Kognitiv: ' + d.name,
      at: sessionEntry.at,
      unit: 'seconds',
      seconds: durationSec,
      reps: 0,
      source: 'cognitive'
    });

    runState.results.push({ ...sessionEntry, leveledUpTo, drillName: d.name, icon: d.icon, summaryNote: ctx.summaryNote || '' });
    if (typeof save === 'function') save();

    if (runState.queueIdx + 1 < runState.queue.length) {
      const nextD = COG_DRILLS.find(x => x.id === runState.queue[runState.queueIdx + 1]);
      runState.queueIdx++;
      renderRunShell(
        `${d.icon} ${d.name} abgeschlossen`,
        `Score: ${score} · Treffer: ${ctx.correct}/${total}`,
        `<div class="c" style="width:100%">
          <div style="font-size:32px;font-weight:900;color:var(--ac)">${score} Pkt.</div>
          <div class="mu" style="margin:4px 0 ${ctx.summaryNote ? '4px' : '12px'}">Genauigkeit: <b>${accuracy}%</b>${avgRtMs ? ` · Ø ${avgRtMs} ms` : ''}</div>
          ${ctx.summaryNote ? `<div class="mu" style="font-size:12px;margin-bottom:10px">${safeEsc(ctx.summaryNote)}</div>` : ''}
          ${leveledUpTo ? `<div class="pill" style="background:var(--ok);color:#fff;margin-bottom:10px">⬆ Stufe ${leveledUpTo} erreicht (${rankForLevel(leveledUpTo).badge} ${rankForLevel(leveledUpTo).name})!</div>` : ''}
          ${renderBriefingBox(nextD, st.drillLevels[nextD.id] || 1, 'Als Nächstes')}
          <button type="button" class="b" style="width:100%" onclick="v3CogLaunchCurrent()">▶ Weiter</button>
        </div>`
      );
      return;
    }

    // Whole Queue completed!
    if (runState.isPlanRun && st.activePlan) {
      st.activePlan.completedDates = st.activePlan.completedDates || {};
      st.activePlan.completedDates[todayStr()] = (Number(st.activePlan.completedDates[todayStr()]) || 0) + 1;
      if (typeof save === 'function') save();
    }
    if (typeof window.v3SyncOngoingNotification === 'function') window.v3SyncOngoingNotification();

    if (runState.onFocusUnlockComplete && ctx.total >= 1) {
      const cb = runState.onFocusUnlockComplete;
      runState.onFocusUnlockComplete = null;
      try { cb({ drillId: d.id, score, accuracy, total: ctx.total }); } catch (_) {}
    }

    const overall = getOverallCogRank();
    const avgQueueScore = Math.round(runState.results.reduce((a, r) => a + r.score, 0) / runState.results.length);
    renderRunShell(
      'Kognitiv-Training abgeschlossen',
      `Gesamtrang: ${overall.rank.badge} ${overall.rank.name} (Ø ${overall.levelAvg}/7)`,
      `<div class="c" style="width:100%;text-align:left">
        <div style="text-align:center;margin-bottom:10px">
          <div style="font-size:34px;font-weight:900;color:var(--ac)">${avgQueueScore} Pkt.</div>
          <div class="mu" style="font-size:13px">Aktueller Rang: <b>${overall.rank.badge} ${overall.rank.name}</b></div>
        </div>
        ${runState.results.map(r => `
          <div class="settingsRow" style="padding:7px 0;border-bottom:1px solid var(--bd)">
            <span style="flex:1">${r.icon} <b>${safeEsc(r.drillName)}</b> <small class="mu">(St. ${r.level})</small>${r.leveledUpTo ? ` <span class="pill" style="font-size:10px;background:var(--ok);color:#fff">⬆ St.${r.leveledUpTo}</span>` : ''}${r.summaryNote ? `<div class="mu" style="font-size:11px">${safeEsc(r.summaryNote)}</div>` : ''}</span>
            <span><b>${r.score}</b> · ${r.accuracy}%${r.avgRtMs ? ` · ${r.avgRtMs}ms` : ''}</span>
          </div>`).join('')}
        <div class="r" style="gap:8px;margin-top:14px">
          <button type="button" class="b" style="flex:1" onclick="v3CogClose()">✓ Fertig</button>
          <button type="button" class="b g" onclick="v3CogStartMode('${safeEsc(runState.planMode || 'mix')}','short')">+ Noch eine Kurzrunde</button>
        </div>
      </div>`
    );
  }

  // ---- Drill 1: Zahlen-Spanne (Audio & Visuell) ----
  function runDigitSpan() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const reverse = lvl >= 4;
    const len = reverse ? (lvl + 1) : (lvl + 3); // L1:4, L2:5, L3:6, L4:5 rev, L5:6 rev, L6:7 rev, L7:8 rev
    const totalRounds = 5;
    let round = 0;

    function nextRound() {
      if (!runState || !runState.drillCtx) return;
      if (round >= totalRounds) { finishCurrentDrill(); return; }
      round++;
      const seq = Array.from({ length: len }, () => randInt(0, 9));
      const expected = reverse ? seq.slice().reverse().join('') : seq.join('');
      ctx.curRound = { seq, expected, entered: '', shownAt: 0 };

      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Runde ${round}/${totalRounds} · ${len} Ziffern ${reverse ? '(RÜCKWÄRTS eingeben!)' : '(vorwärts)'}`,
        `<div class="mu" style="margin-bottom:8px">${reverse ? 'Merken und später <b>rückwärts</b> eingeben:' : 'Ziffernreihe merken:'}</div>
         <div class="v3-cog-big-digit" id="cogSpanDigit">…</div>
         <div class="mu" id="cogSpanHint" style="font-size:12px">Startet gleich…</div>`
      );

      const stepMs = Math.max(760, 1020 - lvl * 35);
      let idx = 0;
      const showNext = () => {
        if (!runState || !runState.drillCtx) return;
        const el = document.getElementById('cogSpanDigit');
        const hint = document.getElementById('cogSpanHint');
        if (!el) return;
        if (idx < seq.length) {
          const val = seq[idx];
          el.textContent = String(val);
          if (hint) hint.textContent = `Ziffer ${idx + 1} von ${seq.length}`;
          speakText(String(val));
          idx++;
          regTimeout(() => {
            if (el) el.textContent = '·';
            regTimeout(showNext, 160);
          }, stepMs - 160);
        } else {
          renderDigitKeypad(round, totalRounds, len, reverse);
        }
      };
      regTimeout(showNext, 550);
    }

    function renderDigitKeypad(rNum, rTot, length, rev) {
      ctx.curRound.shownAt = Date.now();
      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Runde ${rNum}/${rTot} · Bitte ${length} Ziffern ${rev ? 'RÜCKWÄRTS' : 'vorwärts'} eingeben`,
        `<div style="font-size:28px;font-weight:800;letter-spacing:6px;min-height:42px;color:var(--ac)" id="cogSpanInput">_</div>
         <div class="v3-cog-keypad">
           ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" class="v3-cog-key" onclick="v3CogSpanTap('${n}')">${n}</button>`).join('')}
           <button type="button" class="v3-cog-key" onclick="v3CogSpanBack()">⌫</button>
           <button type="button" class="v3-cog-key" onclick="v3CogSpanTap('0')">0</button>
           <button type="button" class="v3-cog-key" style="background:var(--ac);color:var(--bg);border-color:var(--ac)" onclick="v3CogSpanSubmit()">✓</button>
         </div>`
      );
    }

    window.v3CogSpanTap = ch => {
      const r = runState?.drillCtx?.curRound;
      if (!r || r.entered.length >= r.expected.length) return;
      r.entered += ch;
      const el = document.getElementById('cogSpanInput');
      if (el) el.textContent = r.entered || '_';
    };
    window.v3CogSpanBack = () => {
      const r = runState?.drillCtx?.curRound;
      if (!r) return;
      r.entered = r.entered.slice(0, -1);
      const el = document.getElementById('cogSpanInput');
      if (el) el.textContent = r.entered || '_';
    };
    window.v3CogSpanSubmit = () => {
      const c = runState?.drillCtx;
      const r = c?.curRound;
      if (!c || !r || r.submitted) return;
      r.submitted = true;
      const ok = r.entered === r.expected;
      c.total++;
      if (ok) c.correct++;
      c.rts.push(Date.now() - r.shownAt);
      beepFeedback(ok);
      const stg = document.getElementById('cogSpanInput');
      if (stg) {
        stg.style.color = ok ? '#16a34a' : '#dc2626';
        stg.textContent = ok ? `✓ ${r.expected}` : `✗ Lösung: ${r.expected}`;
      }
      regTimeout(nextRound, ok ? 700 : 1200);
    };

    nextRound();
  }

  // ---- Drill 2: Cockpit-Anzeigen (Instrumente merken) ----
  function runGauges() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const gaugeCount = [2, 3, 3, 4, 4, 5, 6][lvl - 1] || 3;
    const showMs = Math.max(3000, 4900 - lvl * 250);
    const totalRounds = 4;
    let round = 0;

    function nextRound() {
      if (!runState || !runState.drillCtx) return;
      if (round >= totalRounds) { finishCurrentDrill(); return; }
      round++;

      // Unique (color, shape) combinations
      const combos = shuffle(COG_COLORS.flatMap(col => COG_SHAPES.map(sh => ({ col, sh })))).slice(0, gaugeCount);
      const vals = shuffle(Array.from({ length: 85 }, (_, i) => i + 12)).slice(0, gaugeCount);
      const gauges = combos.map((cb, idx) => ({ col: cb.col, sh: cb.sh, val: vals[idx] }));
      const qTargets = shuffle(gauges).slice(0, 2);

      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Runde ${round}/${totalRounds} · Werte aller ${gaugeCount} Anzeigen einprägen`,
        `<div class="v3-cog-timerbar"><i id="cogGaugeBar" style="width:100%"></i></div>
         <div class="v3-cog-gauges-grid">
           ${gauges.map(g => `
             <div class="v3-cog-gauge-box">
               ${g.sh.draw(g.col.hex, String(g.val))}
               <small class="mu">${g.col.name} ${g.sh.name}</small>
             </div>`).join('')}
         </div>`
      );

      const start = Date.now();
      const iv = regInterval(() => {
        const bar = document.getElementById('cogGaugeBar');
        if (!bar) return;
        const pct = Math.max(0, 100 - ((Date.now() - start) / showMs) * 100);
        bar.style.width = pct + '%';
      }, 80);

      let qIdx = 0;
      const askQuestion = () => {
        if (!runState || !runState.drillCtx) return;
        if (qIdx >= qTargets.length) { nextRound(); return; }
        const target = qTargets[qIdx++];
        const otherVals = gauges.filter(g => g !== target).map(g => g.val);
        const set = new Set([target.val]);
        otherVals.forEach(v => { if (set.size < 4) set.add(v); });
        while (set.size < 4) set.add(randInt(12, 95));
        const choices = shuffle([...set]);
        const askedAt = Date.now();

        renderRunShell(
          `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
          `Runde ${round}/${totalRounds} · Abfrage ${qIdx}/${qTargets.length}`,
          `<div style="margin-bottom:8px">${target.sh.draw(target.col.hex, '?')}</div>
           <div style="font-size:17px;font-weight:700">Welchen Wert zeigte: <b>${target.col.name} (${target.sh.name})</b>?</div>
           <div class="v3-cog-mc-grid">
             ${choices.map((v, i) => `<button type="button" class="v3-cog-mc-btn" id="cogMc_${i}" onclick="v3CogGaugeAns(${i},${v},${target.val},${askedAt})">${v}</button>`).join('')}
           </div>`
        );
      };

      window.v3CogGaugeAns = (btnIdx, chosen, expected, askedAt) => {
        if (ctx.locked) return;
        ctx.locked = true;
        const ok = chosen === expected;
        ctx.total++;
        if (ok) ctx.correct++;
        ctx.rts.push(Date.now() - askedAt);
        beepFeedback(ok);
        const btn = document.getElementById('cogMc_' + btnIdx);
        if (btn) btn.classList.add(ok ? 'ok' : 'bad');
        regTimeout(() => { ctx.locked = false; askQuestion(); }, ok ? 450 : 900);
      };

      regTimeout(() => { clearInterval(iv); askQuestion(); }, showMs);
    }

    nextRound();
  }

  // ---- Drill 3: Form & Farbe (Go / No-Go) ----
  function runGoNoGo() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const totalStim = 18;
    const stimMs = Math.max(820, 1520 - lvl * 95);
    const rules = lvl <= 2
      ? { label: 'Tippe NUR bei: Blauer Kreis', match: (c, s) => c.id === 'blue' && s.id === 'circle' }
      : lvl <= 4
        ? { label: 'Tippe bei: Blauer Kreis ODER Violettes Dreieck', match: (c, s) => (c.id === 'blue' && s.id === 'circle') || (c.id === 'purple' && s.id === 'triangle') }
        : { label: 'Tippe bei: Blauer Kreis ODER Grünes Quadrat', match: (c, s) => (c.id === 'blue' && s.id === 'circle') || (c.id === 'green' && s.id === 'square') };

    let step = 0;
    let curIsGo = false;
    let curTapped = false;
    let curShownAt = 0;

    renderRunShell(
      `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
      `${totalStim} Reize · ${rules.label}`,
      `<div class="pill" style="background:var(--ac2);font-weight:700;margin-bottom:14px">${safeEsc(rules.label)}</div>
       <div id="cogGoStim" style="min-height:90px;display:flex;align-items:center;justify-content:center;width:120px;border-radius:16px;border:2px solid var(--bd)"></div>
       <div id="cogGoStatus" class="mu" style="font-size:12px;margin:8px 0">Bereit…</div>
       <button type="button" class="b" style="width:100%;max-width:280px;min-height:60px;font-size:18px" onclick="v3CogGoTap()">⚡ JETZT TIPPEN</button>`
    );

    const scorePrevious = () => {
      if (step === 0 || curTapped) return;
      ctx.total++;
      if (!curIsGo) ctx.correct++; // Correct rejection on No-Go!
    };

    const nextStim = () => {
      if (!runState || !runState.drillCtx) return;
      scorePrevious();
      if (step >= totalStim) { finishCurrentDrill(); return; }
      step++;
      curTapped = false;

      // Force ~45% Go probability
      const wantGo = Math.random() < 0.45;
      let col, sh;
      for (let k = 0; k < 30; k++) {
        col = pick(COG_COLORS.slice(0, 4));
        sh = pick(COG_SHAPES);
        if (rules.match(col, sh) === wantGo) break;
      }
      curIsGo = rules.match(col, sh);
      curShownAt = Date.now();

      const stimEl = document.getElementById('cogGoStim');
      const stEl = document.getElementById('cogGoStatus');
      if (stimEl) {
        stimEl.style.borderColor = 'var(--bd)';
        stimEl.innerHTML = sh.draw(col.hex, '');
      }
      if (stEl) stEl.textContent = `Signal ${step} / ${totalStim}`;
      regTimeout(nextStim, stimMs);
    };

    window.v3CogGoTap = () => {
      if (!runState || !runState.drillCtx || step === 0 || curTapped) return;
      curTapped = true;
      ctx.total++;
      const rt = Date.now() - curShownAt;
      const stimEl = document.getElementById('cogGoStim');
      if (curIsGo) {
        ctx.correct++;
        ctx.rts.push(rt);
        beepFeedback(true);
        if (stimEl) stimEl.style.borderColor = '#16a34a';
      } else {
        beepFeedback(false);
        if (stimEl) stimEl.style.borderColor = '#dc2626';
      }
    };

    regTimeout(nextStim, 800);
  }

  // ---- Drill 4: Farb-Fokus (Stroop-Speed) ----
  function runStroop() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const palette = lvl >= 4 ? COG_COLORS.slice(0, 6) : COG_COLORS.slice(0, 4);
    const totalItems = 16;
    const limitMs = Math.max(1800, 3900 - lvl * 300);
    let idx = 0;

    function nextItem() {
      if (!runState || !runState.drillCtx) return;
      if (idx >= totalItems) { finishCurrentDrill(); return; }
      idx++;
      const ink = pick(palette);
      const word = Math.random() < 0.78 ? pick(palette.filter(c => c.id !== ink.id)) : ink;
      const shownAt = Date.now();
      let answered = false;

      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Aufgabe ${idx}/${totalItems} · Tippe die SCHRIFTFARBE an`,
        `<div class="v3-cog-timerbar"><i id="cogStroopBar" style="width:100%"></i></div>
         <div style="font-size:44px;font-weight:900;margin:14px 0;color:${ink.hex}">${word.name.toUpperCase()}</div>
         <div class="v3-cog-mc-grid">
           ${palette.map(c => `<button type="button" class="v3-cog-mc-btn" style="border-color:${c.hex};color:${c.hex}" onclick="v3CogStroopAns('${c.id}')">${c.name}</button>`).join('')}
         </div>`
      );

      const iv = regInterval(() => {
        const bar = document.getElementById('cogStroopBar');
        if (!bar) return;
        bar.style.width = Math.max(0, 100 - ((Date.now() - shownAt) / limitMs) * 100) + '%';
      }, 60);

      const timeoutId = regTimeout(() => {
        if (answered) return;
        answered = true;
        clearInterval(iv);
        ctx.total++;
        beepFeedback(false);
        nextItem();
      }, limitMs);

      window.v3CogStroopAns = chosenId => {
        if (answered) return;
        answered = true;
        clearInterval(iv);
        clearTimeout(timeoutId);
        const ok = chosenId === ink.id;
        ctx.total++;
        if (ok) ctx.correct++;
        ctx.rts.push(Date.now() - shownAt);
        beepFeedback(ok);
        regTimeout(nextItem, 220);
      };
    }

    nextItem();
  }

  // ---- Drill 5: Würfel-Falten (2D -> 3D) ----
  function runCubeFold() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const totalPuzzles = lvl <= 1 ? 3 : lvl === 2 ? 4 : lvl === 3 ? 5 : Math.min(8, 2 + lvl);
    let idx = 0;

    function nextPuzzle() {
      if (!runState || !runState.drillCtx) return;
      if (idx >= totalPuzzles) { finishCurrentDrill(); return; }
      idx++;
      const puz = generateCubePuzzle();
      const shownAt = Date.now();
      let locked = false;

      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Würfel ${idx}/${totalPuzzles} · Welcher zugeklappte Würfel passt zum Netz?`,
        `<div style="margin-bottom:6px">${renderCubeNetSvg(puz.faceMap)}</div>
         <div class="mu" style="font-size:11px;margin-bottom:4px">Symbole liegen auf der Außenseite beim Zusammenklappen nach unten.</div>
         <div class="v3-cog-cube-grid">
           ${puz.choices.map((ch, cIdx) => `
             <button type="button" class="v3-cog-cube-card" id="cogCube_${cIdx}" onclick="v3CogCubePick(${cIdx},${ch.correct ? 'true' : 'false'})">
               <small class="mu">${['A', 'B', 'C', 'D'][cIdx]}</small>
               ${renderIsoCubeSvg(puz.faceMap, ch.triple)}
             </button>`).join('')}
         </div>`
      );

      window.v3CogCubePick = (cIdx, isCorrect) => {
        if (locked) return;
        locked = true;
        ctx.total++;
        if (isCorrect) ctx.correct++;
        ctx.rts.push(Date.now() - shownAt);
        beepFeedback(isCorrect);
        const btn = document.getElementById('cogCube_' + cIdx);
        if (btn) btn.classList.add(isCorrect ? 'ok' : 'bad');
        if (!isCorrect) {
          const rightIdx = puz.choices.findIndex(c => c.correct);
          const rBtn = document.getElementById('cogCube_' + rightIdx);
          if (rBtn) rBtn.classList.add('ok');
        }
        regTimeout(nextPuzzle, isCorrect ? 550 : 1200);
      };
    }

    nextPuzzle();
  }

  // ---- Drill 6: Schnellrechnen ----
  function runMathSpeed() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const totalQ = 12;
    const limitMs = Math.max(8000, 14500 - lvl * 800);
    let idx = 0;

    function nextQ() {
      if (!runState || !runState.drillCtx) return;
      if (idx >= totalQ) { finishCurrentDrill(); return; }
      idx++;
      const q = genMathSpeedQuestion(lvl);
      const shownAt = Date.now();
      let answered = false;

      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Aufgabe ${idx}/${totalQ}`,
        `<div class="v3-cog-timerbar"><i id="cogMathBar" style="width:100%"></i></div>
         <div style="font-size:32px;font-weight:800;margin:16px 0">${safeEsc(q.prompt)}</div>
         <div class="v3-cog-mc-grid">
           ${q.choices.map((ch, i) => `<button type="button" class="v3-cog-mc-btn" id="cogMathBtn_${i}" onclick="v3CogMathPick(${i},${ch.val})">${safeEsc(ch.label)}</button>`).join('')}
         </div>`
      );

      const iv = regInterval(() => {
        const bar = document.getElementById('cogMathBar');
        if (!bar) return;
        bar.style.width = Math.max(0, 100 - ((Date.now() - shownAt) / limitMs) * 100) + '%';
      }, 100);

      const tId = regTimeout(() => {
        if (answered) return;
        answered = true;
        clearInterval(iv);
        ctx.total++;
        beepFeedback(false);
        nextQ();
      }, limitMs);

      window.v3CogMathPick = (bIdx, val) => {
        if (answered) return;
        answered = true;
        clearInterval(iv);
        clearTimeout(tId);
        const ok = val === q.answer;
        ctx.total++;
        if (ok) ctx.correct++;
        ctx.rts.push(Date.now() - shownAt);
        beepFeedback(ok);
        const btn = document.getElementById('cogMathBtn_' + bIdx);
        if (btn) btn.classList.add(ok ? 'ok' : 'bad');
        regTimeout(nextQ, ok ? 380 : 850);
      };
    }

    nextQ();
  }

  // ---- Drill 7: Textaufgaben & Einheiten ----
  function runMathWord() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const totalQ = 8;
    let idx = 0;

    function nextQ() {
      if (!runState || !runState.drillCtx) return;
      if (idx >= totalQ) { finishCurrentDrill(); return; }
      idx++;
      const q = genMathWordQuestion(lvl);
      const shownAt = Date.now();
      let locked = false;

      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Aufgabe ${idx}/${totalQ} · Multiple Choice`,
        `<div class="c" style="width:100%;font-size:17px;font-weight:700;line-height:1.4;margin-bottom:8px">${safeEsc(q.prompt)}</div>
         <div class="v3-cog-mc-grid">
           ${q.choices.map((ch, i) => `<button type="button" class="v3-cog-mc-btn" id="cogWordBtn_${i}" onclick="v3CogWordPick(${i})">${safeEsc(ch.label)}</button>`).join('')}
         </div>
         <div id="cogWordExplain" class="mu" style="font-size:12px;margin-top:10px;min-height:18px"></div>`
      );

      window.v3CogWordPick = bIdx => {
        if (locked) return;
        locked = true;
        const chosen = q.choices[bIdx]?.val;
        const ok = chosen === q.answer;
        ctx.total++;
        if (ok) ctx.correct++;
        ctx.rts.push(Date.now() - shownAt);
        beepFeedback(ok);
        const btn = document.getElementById('cogWordBtn_' + bIdx);
        if (btn) btn.classList.add(ok ? 'ok' : 'bad');
        const expEl = document.getElementById('cogWordExplain');
        if (!ok) {
          const rightIdx = q.choices.findIndex(c => c.val === q.answer);
          const rBtn = document.getElementById('cogWordBtn_' + rightIdx);
          if (rBtn) rBtn.classList.add('ok');
          if (expEl) expEl.textContent = '💡 ' + q.explain;
        } else if (expEl) {
          expEl.textContent = '✓ Richtig!';
        }
        regTimeout(nextQ, ok ? 650 : 1700);
      };
    }

    nextQ();
  }

  // ---- Drill 8: Symbol-Sequenz (Phase 2 · Gedächtnis) ----
  function runSymbolSeq() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const gridN = lvl >= 5 ? 4 : 3;
    const totalCells = gridN * gridN;
    const seqLen = [3, 4, 5, 6, 6, 7, 8][lvl - 1] || 4;
    const litMs = Math.max(340, 650 - lvl * 35);
    const totalRounds = 5;
    let round = 0;

    function nextRound() {
      if (!runState || !runState.drillCtx) return;
      if (round >= totalRounds) { finishCurrentDrill(); return; }
      round++;

      const seq = [];
      for (let i = 0; i < seqLen; i++) {
        let next = randInt(0, totalCells - 1);
        while (seq.length && next === seq[seq.length - 1]) next = randInt(0, totalCells - 1);
        seq.push(next);
      }

      let locked = true;
      let userStep = 0;
      let inputStart = 0;

      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Runde ${round}/${totalRounds} · ${seqLen} Felder merken`,
        `<div id="cogSeqHint" class="mu" style="margin-bottom:6px;font-weight:700">Reihenfolge beobachten…</div>
         <div class="v3-cog-seq-grid" style="grid-template-columns:repeat(${gridN},minmax(0,1fr))">
           ${Array.from({ length: totalCells }, (_, i) => `<button type="button" class="v3-cog-seq-cell" id="cogSeqCell_${i}" onclick="v3CogSeqTap(${i})">${i + 1}</button>`).join('')}
         </div>`
      );

      let playIdx = 0;
      function stepPlay() {
        if (!runState || !runState.drillCtx) return;
        if (playIdx >= seq.length) {
          locked = false;
          inputStart = Date.now();
          const h = document.getElementById('cogSeqHint');
          if (h) h.textContent = `Jetzt nachtippen (0/${seqLen})`;
          return;
        }
        const cellIdx = seq[playIdx];
        const el = document.getElementById('cogSeqCell_' + cellIdx);
        if (el) el.classList.add('lit');
        toneForTile(cellIdx);
        regTimeout(() => {
          if (el) el.classList.remove('lit');
          playIdx++;
          regTimeout(stepPlay, 150);
        }, litMs);
      }
      regTimeout(stepPlay, 450);

      window.v3CogSeqTap = cellIdx => {
        if (locked) return;
        const expected = seq[userStep];
        const el = document.getElementById('cogSeqCell_' + cellIdx);
        if (cellIdx === expected) {
          toneForTile(cellIdx);
          if (el) {
            el.classList.add('ok');
            regTimeout(() => el.classList.remove('ok'), 220);
          }
          userStep++;
          const h = document.getElementById('cogSeqHint');
          if (h) h.textContent = `Jetzt nachtippen (${userStep}/${seqLen})`;
          if (userStep >= seqLen) {
            locked = true;
            ctx.total++;
            ctx.correct++;
            ctx.rts.push(Date.now() - inputStart);
            beepFeedback(true);
            if (h) h.textContent = '✓ Perfekt gemerkt!';
            regTimeout(nextRound, 520);
          }
        } else {
          locked = true;
          ctx.total++;
          beepFeedback(false);
          if (el) el.classList.add('bad');
          const expEl = document.getElementById('cogSeqCell_' + expected);
          if (expEl) expEl.classList.add('lit');
          const h = document.getElementById('cogSeqHint');
          if (h) h.textContent = `✕ Erwartet war Feld ${expected + 1}`;
          regTimeout(nextRound, 780);
        }
      };
    }

    nextRound();
  }

  // ---- Drill 9: Dual-Task (Pegel halten & gleichzeitig Rechnen · Phase 2 · Konzentration) ----
  function runDualTask() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const durMs = lvl <= 2 ? 55000 : lvl <= 5 ? 65000 : 70000;
    const barCount = lvl >= 4 ? 3 : 2;
    const labels = ['Pegel A', 'Pegel B', 'Pegel C'].slice(0, barCount);
    const levels = labels.map(() => randInt(76, 92));
    let barSafeTicks = 0;
    let barTotalTicks = 0;
    let mathCorrect = 0;
    let mathTotal = 0;
    let finished = false;
    let qShownAt = Date.now();
    let qLocked = false;
    let curQ = null;

    function makeDualMathQuestion() {
      const useMul = lvl >= 3 && Math.random() < 0.35;
      let a, b, op, ans;
      if (useMul) {
        a = randInt(3, 8 + lvl);
        b = randInt(3, 9);
        op = '×';
        ans = a * b;
      } else if (Math.random() < 0.5) {
        a = randInt(8, 25 + lvl * 8);
        b = randInt(6, 18 + lvl * 5);
        op = '+';
        ans = a + b;
      } else {
        b = randInt(5, 16 + lvl * 4);
        ans = randInt(6, 20 + lvl * 6);
        a = b + ans;
        op = '−';
      }
      const opts = new Set([ans]);
      while (opts.size < 4) {
        const cand = ans + pick([-10, -4, -3, -2, -1, 1, 2, 3, 4, 10]);
        if (cand >= 0) opts.add(cand);
      }
      return { prompt: `${a} ${op} ${b} = ?`, answer: ans, choices: shuffle([...opts]) };
    }

    function updateBarsDom() {
      for (let i = 0; i < barCount; i++) {
        const val = Math.round(levels[i]);
        const fill = document.getElementById('cogDualFill_' + i);
        const txt = document.getElementById('cogDualVal_' + i);
        if (fill) {
          fill.style.width = val + '%';
          fill.className = 'v3-cog-dual-fill' + (val < 25 ? ' crit' : val < 45 ? ' warn' : '');
        }
        if (txt) {
          txt.textContent = val < 25 ? `${val}% ⚠ Tippen!` : `${val}%`;
          txt.style.color = val < 25 ? '#dc2626' : '';
        }
      }
    }

    function renderMathBox() {
      curQ = makeDualMathQuestion();
      qShownAt = Date.now();
      qLocked = false;
      const box = document.getElementById('cogDualMath');
      if (!box) return;
      box.innerHTML = `
        <div class="mu" style="font-size:11px;margin-bottom:4px">Gleichzeitig lösen (${mathCorrect}/${mathTotal} richtig)</div>
        <div style="font-size:30px;font-weight:900;color:var(--ac);margin-bottom:8px">${safeEsc(curQ.prompt)}</div>
        <div class="v3-cog-mc-grid" style="margin-top:6px">
          ${curQ.choices.map((val, i) => `<button type="button" class="v3-cog-mc-btn" id="cogDualBtn_${i}" onclick="v3CogDualAns(${i})">${val}</button>`).join('')}
        </div>`;
    }

    renderRunShell(
      `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
      'Pegel ≥ 25% halten (antippen) + nebenbei rechnen',
      `<div class="v3-cog-timerbar"><i id="cogDualTimerBar" style="width:100%"></i></div>
       <div class="v3-cog-dual-bars" style="grid-template-columns:repeat(${barCount},minmax(0,1fr))">
         ${labels.map((lbl, i) => `
           <button type="button" class="v3-cog-dual-gauge" onclick="v3CogDualRefill(${i})">
             <div class="r" style="justify-content:space-between;font-size:12px">
               <b>${lbl}</b><span id="cogDualVal_${i}">${Math.round(levels[i])}%</span>
             </div>
             <div class="v3-cog-dual-track"><div class="v3-cog-dual-fill" id="cogDualFill_${i}" style="width:${Math.round(levels[i])}%"></div></div>
           </button>`).join('')}
       </div>
       <div class="c" id="cogDualMath" style="width:100%"></div>`
    );

    renderMathBox();
    updateBarsDom();

    window.v3CogDualRefill = idx => {
      if (finished || idx < 0 || idx >= barCount) return;
      levels[idx] = 94;
      toneForTile(idx + 3);
      updateBarsDom();
    };

    window.v3CogDualAns = bIdx => {
      if (finished || qLocked || !curQ) return;
      qLocked = true;
      const ok = curQ.choices[bIdx] === curQ.answer;
      mathTotal++;
      if (ok) mathCorrect++;
      ctx.rts.push(Date.now() - qShownAt);
      beepFeedback(ok);
      const btn = document.getElementById('cogDualBtn_' + bIdx);
      if (btn) btn.classList.add(ok ? 'ok' : 'bad');
      regTimeout(() => {
        if (!finished) renderMathBox();
      }, 220);
    };

    const startAt = Date.now();
    const baseDrain = 0.72 + lvl * 0.16;
    const jitter = 0.72 + lvl * 0.12;
    regInterval(() => {
      if (finished || !runState || !runState.drillCtx) return;
      const elapsed = Date.now() - startAt;
      const remPct = Math.max(0, 100 - (elapsed / durMs) * 100);
      const tBar = document.getElementById('cogDualTimerBar');
      if (tBar) tBar.style.width = remPct.toFixed(1) + '%';

      for (let i = 0; i < barCount; i++) {
        levels[i] = Math.max(4, levels[i] - (baseDrain + Math.random() * jitter));
      }
      barTotalTicks++;
      if (levels.every(v => v >= 25)) barSafeTicks++;
      updateBarsDom();

      if (elapsed >= durMs) {
        finished = true;
        const barPct = Math.round((barSafeTicks / Math.max(1, barTotalTicks)) * 100);
        const mathRaw = mathTotal > 0 ? (mathCorrect / mathTotal) * 100 : 0;
        const mathEff = Math.min(100, Math.round(mathRaw * Math.min(1, mathTotal / 6)));
        const combined = Math.round(barPct * 0.5 + mathEff * 0.5);
        ctx.total = 100;
        ctx.correct = combined;
        ctx.summaryNote = `Pegel stabil: ${barPct}% · Rechnen: ${mathCorrect}/${mathTotal}`;
        finishCurrentDrill();
      }
    }, 200);
  }

  // ---- Drill 10: Mentale Rotation & Kompass (Phase 2 · Raum & Orientierung) ----
  const CHIRAL_SHAPES = [
    [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
    [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
    [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
    [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
    [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 0], [0, 2]]
  ];

  function renderPolyominoSvg(cells, angleDeg, mirrored) {
    const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const size = 20;
    const totalW = (maxX - minX + 1) * size;
    const totalH = (maxY - minY + 1) * size;
    const ox = (120 - totalW) / 2;
    const oy = (120 - totalH) / 2;
    const rects = cells.map(([cx, cy], idx) => {
      const rx = ox + (cx - minX) * size;
      const ry = oy + (cy - minY) * size;
      const fill = idx === 0 ? 'var(--ac)' : 'var(--tx)';
      const dot = idx === 0 ? `<circle cx="${rx + size / 2}" cy="${ry + size / 2}" r="3.5" fill="#fff"/>` : '';
      return `<rect x="${rx}" y="${ry}" width="${size - 1.5}" height="${size - 1.5}" rx="4" fill="${fill}" opacity="${idx === 0 ? '1' : '0.82'}"/>${dot}`;
    }).join('');
    return `<svg viewBox="0 0 120 120" width="110" height="110" aria-hidden="true"><g transform="translate(60 60) rotate(${angleDeg}) scale(${mirrored ? -1 : 1} 1) translate(-60 -60)">${rects}</g></svg>`;
  }

  function renderCompassSvg(dirIdx) {
    const deg = dirIdx * 90;
    return `<svg viewBox="0 0 120 120" width="110" height="110" aria-hidden="true">
      <circle cx="60" cy="60" r="46" fill="none" stroke="var(--bd)" stroke-width="2.5"/>
      <text x="60" y="25" text-anchor="middle" font-size="11" font-weight="800" fill="var(--tx)">N</text>
      <text x="98" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="var(--mu)">O</text>
      <text x="60" y="102" text-anchor="middle" font-size="11" font-weight="700" fill="var(--mu)">S</text>
      <text x="22" y="64" text-anchor="middle" font-size="11" font-weight="700" fill="var(--mu)">W</text>
      <g transform="translate(60 60) rotate(${deg})">
        <polygon points="0,-30 9,14 0,6 -9,14" fill="var(--ac)"/>
      </g>
    </svg>`;
  }

  function runMentalRot() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const totalQ = 10;
    let idx = 0;

    function nextQ() {
      if (!runState || !runState.drillCtx) return;
      if (idx >= totalQ) { finishCurrentDrill(); return; }
      idx++;
      const shownAt = Date.now();
      let locked = false;

      if (lvl >= 3 && Math.random() < 0.35) {
        const dirs = ['N', 'O', 'S', 'W'];
        const dirNames = ['Nord (N)', 'Ost (O)', 'Süd (S)', 'West (W)'];
        const turnsPool = [
          { label: '+90° rechts', d: 1 },
          { label: '+90° links', d: 3 },
          { label: '180° Kehrtwende', d: 2 }
        ];
        const start = randInt(0, 3);
        const turnCount = lvl >= 5 ? 2 : 1;
        const turns = Array.from({ length: turnCount }, () => pick(turnsPool));
        const endIdx = turns.reduce((acc, t) => (acc + t.d) % 4, start);
        const ansDir = dirs[endIdx];

        renderRunShell(
          `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
          `Aufgabe ${idx}/${totalQ} · Kompass-Drehung`,
          `<div class="c" style="width:100%">
             <div style="margin-bottom:6px">${renderCompassSvg(start)}</div>
             <div class="mu" style="font-size:12px">Startkurs: <b>${dirNames[start]}</b></div>
             <div style="font-size:17px;font-weight:800;margin:6px 0">${turns.map(t => t.label).join(' → ')}</div>
           </div>
           <div class="v3-cog-mc-grid">
             ${dirs.map((dStr, bIdx) => `<button type="button" class="v3-cog-mc-btn" id="cogRotBtn_${bIdx}" onclick="v3CogRotPick('${dStr}',${bIdx})">${dirNames[bIdx]}</button>`).join('')}
           </div>
           <div id="cogRotExp" class="mu" style="font-size:12px;margin-top:8px;min-height:18px"></div>`
        );

        window.v3CogRotPick = (val, bIdx) => {
          if (locked) return;
          locked = true;
          const ok = val === ansDir;
          ctx.total++;
          if (ok) ctx.correct++;
          ctx.rts.push(Date.now() - shownAt);
          beepFeedback(ok);
          const btn = document.getElementById('cogRotBtn_' + bIdx);
          if (btn) btn.classList.add(ok ? 'ok' : 'bad');
          const exp = document.getElementById('cogRotExp');
          if (!ok) {
            const rightIdx = dirs.indexOf(ansDir);
            document.getElementById('cogRotBtn_' + rightIdx)?.classList.add('ok');
            if (exp) exp.textContent = `💡 Zielkurs nach Drehung: ${dirNames[endIdx]}`;
          } else if (exp) exp.textContent = '✓ Kurs stimmt!';
          regTimeout(nextQ, ok ? 450 : 1200);
        };
        return;
      }

      const shape = pick(CHIRAL_SHAPES);
      const isMirror = Math.random() < 0.5;
      const angle = pick(lvl <= 3 ? [90, 180, 270] : [45, 90, 135, 180, 225, 270, 315]);

      renderRunShell(
        `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
        `Aufgabe ${idx}/${totalQ} · Ist die rechte Figur nur gedreht oder gespiegelt?`,
        `<div class="v3-cog-rot-row">
           <div class="v3-cog-rot-box">
             <span class="mu" style="font-size:11px">Original</span>
             ${renderPolyominoSvg(shape, 0, false)}
           </div>
           <div class="v3-cog-rot-box">
             <span class="mu" style="font-size:11px">Vergleich (${angle}°)</span>
             ${renderPolyominoSvg(shape, angle, isMirror)}
           </div>
         </div>
         <div class="v3-cog-mc-grid">
           <button type="button" class="v3-cog-mc-btn" id="cogRotSame" onclick="v3CogRotMirrorPick(false)">✓ Gleich (gedreht)</button>
           <button type="button" class="v3-cog-mc-btn" id="cogRotMir" onclick="v3CogRotMirrorPick(true)">⇄ Gespiegelt</button>
         </div>
         <div id="cogRotExp" class="mu" style="font-size:12px;margin-top:8px;min-height:18px"></div>`
      );

      window.v3CogRotMirrorPick = chosenMirror => {
        if (locked) return;
        locked = true;
        const ok = chosenMirror === isMirror;
        ctx.total++;
        if (ok) ctx.correct++;
        ctx.rts.push(Date.now() - shownAt);
        beepFeedback(ok);
        const btn = document.getElementById(chosenMirror ? 'cogRotMir' : 'cogRotSame');
        if (btn) btn.classList.add(ok ? 'ok' : 'bad');
        const exp = document.getElementById('cogRotExp');
        if (!ok) {
          document.getElementById(isMirror ? 'cogRotMir' : 'cogRotSame')?.classList.add('ok');
          if (exp) exp.textContent = isMirror ? '💡 Figur war gespiegelt.' : `💡 Figur war nur um ${angle}° gedreht.`;
        } else if (exp) exp.textContent = '✓ Richtig erkannt!';
        regTimeout(nextQ, ok ? 450 : 1100);
      };
    }

    nextQ();
  }

  // ---- Drill 11: Zahlen- & Musterreihen (Phase 2 · Logik & Rechnen) ----
  function makeNumberSeries(lvl) {
    const mode = lvl <= 2 ? pick(['const', 'const', 'double']) : lvl <= 4 ? pick(['grow', 'altAddSub', 'const']) : pick(['altMul', 'grow', 'fib', 'squares']);
    let seq = [];
    let explain = '';

    if (mode === 'const') {
      const step = pick([-8, -6, -4, -3, 3, 4, 5, 6, 7, 8, 9]);
      let cur = step < 0 ? randInt(38, 65) : randInt(3, 18);
      for (let i = 0; i < 6; i++) { seq.push(cur); cur += step; }
      explain = `Immer ${step >= 0 ? '+' + step : step}`;
    } else if (mode === 'double') {
      let cur = randInt(2, 5);
      for (let i = 0; i < 6; i++) { seq.push(cur); cur *= 2; }
      explain = 'Immer × 2';
    } else if (mode === 'grow') {
      let cur = randInt(2, 12);
      const base = randInt(1, 3);
      const inc = randInt(1, 2);
      seq.push(cur);
      for (let i = 0; i < 5; i++) { cur += base + i * inc; seq.push(cur); }
      explain = `Abstand wächst jedes Mal um +${inc} (+${base}, +${base + inc}, …)`;
    } else if (mode === 'altAddSub') {
      const a = randInt(5, 11);
      const b = randInt(2, 4);
      let cur = randInt(10, 24);
      seq.push(cur);
      for (let i = 0; i < 5; i++) {
        cur += (i % 2 === 0 ? a : -b);
        seq.push(cur);
      }
      explain = `Abwechselnd +${a} und −${b}`;
    } else if (mode === 'altMul') {
      const a = randInt(2, 5);
      let cur = randInt(2, 5);
      seq.push(cur);
      for (let i = 0; i < 5; i++) {
        cur = i % 2 === 0 ? cur + a : cur * 2;
        seq.push(cur);
      }
      explain = `Abwechselnd +${a} und × 2`;
    } else if (mode === 'fib') {
      const x0 = randInt(1, 4), x1 = randInt(2, 6);
      seq = [x0, x1];
      while (seq.length < 6) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
      explain = 'Summe der beiden vorherigen Zahlen';
    } else {
      const off = randInt(0, 3);
      for (let n = 1; n <= 6; n++) seq.push(n * n + off);
      explain = off === 0 ? 'Quadratzahlen (1², 2², 3², …)' : `Quadratzahlen + ${off}`;
    }

    const shown = seq.slice(0, 5);
    const ans = seq[5];
    const opts = new Set([ans]);
    while (opts.size < 4) {
      const cand = ans + pick([-12, -8, -4, -3, -2, -1, 1, 2, 3, 4, 8, 12]);
      if (cand >= 0) opts.add(cand);
    }
    return { kind: 'num', shown, ans, choices: shuffle([...opts]), explain };
  }

  function renderVisualFrameSvg(kind, state) {
    if (kind === 'arrow') {
      const deg = (state.dir % 4) * 90;
      const dots = Array.from({ length: state.dots }, (_, i) => `<circle cx="${14 + i * 10}" cy="52" r="3" fill="var(--tx)"/>`).join('');
      return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
        <g transform="translate(32 28) rotate(${deg})"><path d="M0 -14 L10 4 L4 4 L4 14 L-4 14 L-4 4 L-10 4 Z" fill="var(--ac)"/></g>
        ${dots}
      </svg>`;
    }
    if (kind === 'corner') {
      const coords = [[16, 16], [48, 16], [48, 48], [16, 48]];
      const [cx, cy] = coords[state.pos % 4];
      return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
        <rect x="6" y="6" width="52" height="52" rx="8" fill="none" stroke="var(--bd)" stroke-width="2"/>
        <line x1="32" y1="6" x2="32" y2="58" stroke="var(--bd)" stroke-dasharray="3,3"/>
        <line x1="6" y1="32" x2="58" y2="32" stroke="var(--bd)" stroke-dasharray="3,3"/>
        ${state.shape === 'sq'
          ? `<rect x="${cx - 8}" y="${cy - 8}" width="16" height="16" rx="3" fill="var(--ac)"/>`
          : `<circle cx="${cx}" cy="${cy}" r="8" fill="var(--ac)"/>`}
      </svg>`;
    }
    // dots progression
    const positions = [
      [[32, 32]],
      [[20, 32], [44, 32]],
      [[20, 22], [44, 22], [32, 44]],
      [[20, 20], [44, 20], [20, 44], [44, 44]],
      [[18, 18], [46, 18], [32, 32], [18, 46], [46, 46]],
      [[18, 18], [32, 18], [46, 18], [18, 44], [32, 44], [46, 44]]
    ];
    const pts = positions[Math.max(0, Math.min(5, state.count - 1))];
    return `<svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="10" fill="none" stroke="var(--bd)" stroke-width="2"/>
      ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${state.hollow ? 'none' : 'var(--ac)'}" stroke="var(--ac)" stroke-width="2.5"/>`).join('')}
    </svg>`;
  }

  function makeVisualSeries(lvl) {
    const kind = pick(['arrow', 'corner', 'dots']);
    if (kind === 'arrow') {
      const startDir = randInt(0, 3);
      const dirStep = pick([1, 3]);
      const useDots = lvl >= 4;
      const frames = [0, 1, 2, 3].map(i => ({ dir: (startDir + i * dirStep) % 4, dots: useDots ? (i + 1) : 0 }));
      const ans = frames[3];
      const opts = [ans];
      const keys = new Set([`${ans.dir}_${ans.dots}`]);
      for (let d = 0; d < 4 && opts.length < 4; d++) {
        for (const dt of (useDots ? [4, 3, 2, 1] : [0])) {
          const k = `${d}_${dt}`;
          if (!keys.has(k) && opts.length < 4) { keys.add(k); opts.push({ dir: d, dots: dt }); }
        }
      }
      return {
        kind: 'vis',
        visKind: 'arrow',
        frames: frames.slice(0, 3),
        ansIdxKey: `${ans.dir}_${ans.dots}`,
        choices: shuffle(opts).map(o => ({ key: `${o.dir}_${o.dots}`, state: o })),
        explain: (dirStep === 1 ? 'Pfeil dreht +90° rechts' : 'Pfeil dreht +90° links') + (useDots ? ' + 1 Punkt mehr' : '')
      };
    }
    if (kind === 'corner') {
      const startPos = randInt(0, 3);
      const step = pick([1, 3]);
      const altShape = lvl >= 3;
      const frames = [0, 1, 2, 3].map(i => ({ pos: (startPos + i * step) % 4, shape: altShape && i % 2 === 1 ? 'sq' : 'dot' }));
      const ans = frames[3];
      const opts = [ans];
      const keys = new Set([`${ans.pos}_${ans.shape}`]);
      for (let p = 0; p < 4 && opts.length < 4; p++) {
        for (const sh of (altShape ? ['sq', 'dot'] : ['dot'])) {
          const k = `${p}_${sh}`;
          if (!keys.has(k) && opts.length < 4) { keys.add(k); opts.push({ pos: p, shape: sh }); }
        }
      }
      return {
        kind: 'vis',
        visKind: 'corner',
        frames: frames.slice(0, 3),
        ansIdxKey: `${ans.pos}_${ans.shape}`,
        choices: shuffle(opts).map(o => ({ key: `${o.pos}_${o.shape}`, state: o })),
        explain: (step === 1 ? 'Wandert im Uhrzeigersinn' : 'Wandert gegen den Uhrzeigersinn') + (altShape ? ' · Form wechselt' : '')
      };
    }
    const up = Math.random() < 0.6;
    const base = up ? randInt(1, 3) : randInt(4, 6);
    const altHollow = lvl >= 3;
    const frames = [0, 1, 2, 3].map(i => ({ count: up ? base + i : base - i, hollow: altHollow && i % 2 === 1 }));
    const ans = frames[3];
    const opts = [ans];
    const keys = new Set([`${ans.count}_${ans.hollow}`]);
    for (let c = 1; c <= 6 && opts.length < 4; c++) {
      for (const h of (altHollow ? [true, false] : [false])) {
        const k = `${c}_${h}`;
        if (!keys.has(k) && opts.length < 4) { keys.add(k); opts.push({ count: c, hollow: h }); }
      }
    }
    return {
      kind: 'vis',
      visKind: 'dots',
      frames: frames.slice(0, 3),
      ansIdxKey: `${ans.count}_${ans.hollow}`,
      choices: shuffle(opts).map(o => ({ key: `${o.count}_${o.hollow}`, state: o })),
      explain: (up ? 'Pro Feld +1 Punkt' : 'Pro Feld −1 Punkt') + (altHollow ? ' · gefüllt/leer wechselt' : '')
    };
  }

  function runPatternSeq() {
    const ctx = runState.drillCtx;
    const lvl = ctx.level;
    const totalQ = 10;
    let idx = 0;

    function nextQ() {
      if (!runState || !runState.drillCtx) return;
      if (idx >= totalQ) { finishCurrentDrill(); return; }
      idx++;
      const shownAt = Date.now();
      let locked = false;
      const useVisual = Math.random() < 0.32;
      const q = useVisual ? makeVisualSeries(lvl) : makeNumberSeries(lvl);

      if (q.kind === 'num') {
        renderRunShell(
          `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
          `Aufgabe ${idx}/${totalQ} · Zahlenreihe fortsetzen`,
          `<div class="v3-cog-seq-strip">
             ${q.shown.map(n => `<span class="v3-cog-seq-chip">${n}</span>`).join('<span class="mu">→</span>')}
             <span class="mu">→</span>
             <span class="v3-cog-seq-chip" style="border-color:var(--ac);color:var(--ac)">?</span>
           </div>
           <div class="v3-cog-mc-grid">
             ${q.choices.map((val, i) => `<button type="button" class="v3-cog-mc-btn" id="cogPatBtn_${i}" onclick="v3CogPatPick(${i})">${val}</button>`).join('')}
           </div>
           <div id="cogPatExp" class="mu" style="font-size:12px;margin-top:10px;min-height:18px"></div>`
        );

        window.v3CogPatPick = bIdx => {
          if (locked) return;
          locked = true;
          const ok = q.choices[bIdx] === q.ans;
          ctx.total++;
          if (ok) ctx.correct++;
          ctx.rts.push(Date.now() - shownAt);
          beepFeedback(ok);
          document.getElementById('cogPatBtn_' + bIdx)?.classList.add(ok ? 'ok' : 'bad');
          const exp = document.getElementById('cogPatExp');
          if (!ok) {
            const rightIdx = q.choices.indexOf(q.ans);
            document.getElementById('cogPatBtn_' + rightIdx)?.classList.add('ok');
            if (exp) exp.textContent = '💡 Regel: ' + q.explain;
          } else if (exp) exp.textContent = '✓ Richtig!';
          regTimeout(nextQ, ok ? 450 : 1200);
        };
      } else {
        renderRunShell(
          `${ctx.drill.icon} ${ctx.drill.name} · Stufe ${lvl}`,
          `Aufgabe ${idx}/${totalQ} · Musterreihe fortsetzen`,
          `<div class="v3-cog-seq-strip">
             ${q.frames.map(f => `<div class="v3-cog-seq-chip" style="padding:4px">${renderVisualFrameSvg(q.visKind, f)}</div>`).join('')}
             <div class="v3-cog-seq-chip" style="padding:14px 18px;border-color:var(--ac);color:var(--ac)">?</div>
           </div>
           <div class="v3-cog-cube-grid">
             ${q.choices.map((ch, i) => `<button type="button" class="v3-cog-cube-card" id="cogPatVis_${i}" onclick="v3CogPatVisPick(${i})">${renderVisualFrameSvg(q.visKind, ch.state)}</button>`).join('')}
           </div>
           <div id="cogPatExp" class="mu" style="font-size:12px;margin-top:8px;min-height:18px"></div>`
        );

        window.v3CogPatVisPick = bIdx => {
          if (locked) return;
          locked = true;
          const ok = q.choices[bIdx]?.key === q.ansIdxKey;
          ctx.total++;
          if (ok) ctx.correct++;
          ctx.rts.push(Date.now() - shownAt);
          beepFeedback(ok);
          document.getElementById('cogPatVis_' + bIdx)?.classList.add(ok ? 'ok' : 'bad');
          const exp = document.getElementById('cogPatExp');
          if (!ok) {
            const rightIdx = q.choices.findIndex(c => c.key === q.ansIdxKey);
            document.getElementById('cogPatVis_' + rightIdx)?.classList.add('ok');
            if (exp) exp.textContent = '💡 Regel: ' + q.explain;
          } else if (exp) exp.textContent = '✓ Richtig!';
          regTimeout(nextQ, ok ? 450 : 1200);
        };
      }
    }

    nextQ();
  }

  // ---- Favorites, Plan Configuration & UI Renderers ----
  window.v3CogToggleFav = function (drillId) {
    const st = ensureCogState();
    if (!st) return;
    if (st.favs.includes(drillId)) st.favs = st.favs.filter(x => x !== drillId);
    else st.favs.push(drillId);
    if (typeof save === 'function') save();
    if (typeof toast === 'function') toast(st.favs.includes(drillId) ? '⭐ Als Kognitiv-Favorit auf Home abgelegt' : 'Aus Favoriten entfernt');
    if (typeof render === 'function') render();
  };

  window.v3CogSetPlan = function (mode, duration) {
    const st = ensureCogState();
    if (!st) return;
    st.planDismissed = false;
    st.activePlan = {
      mode: mode || 'mix',
      duration: (duration === 'short' || duration === 'long') ? duration : 'standard',
      pw: 5,
      completedDates: st.activePlan?.completedDates || {}
    };
    if (typeof save === 'function') save();
    if (typeof toast === 'function') toast('🧠 Kognitiv-Plan für Home aktiviert');
    if (typeof render === 'function') render();
  };

  window.v3CogRemovePlan = function () {
    const st = ensureCogState();
    if (!st) return;
    st.activePlan = null;
    st.planDismissed = true;
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3RenderCognitiveHub = function () {
    const st = ensureCogState();
    const overall = getOverallCogRank();
    const filterCat = S.ui.cogCatFilter || 'Alle';
    const visibleDrills = filterCat === 'Alle' ? COG_DRILLS : COG_DRILLS.filter(d => d.catId === filterCat);

    return `
      <div class="c" style="margin-top:8px">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <div class="mu" style="font-size:11px">BOND · Kognitiv-Training</div>
            <h3 style="margin:2px 0">${overall.rank.badge} ${safeEsc(overall.rank.name)} <span class="bond-count-pill">Ø ${overall.levelAvg}/7</span></h3>
          </div>
          <span class="chip" style="font-size:11px">${overall.totalSessions} Durchgänge</span>
        </div>
        <p class="mu" style="font-size:12px;margin:6px 0 10px">Training für Gedächtnis, Konzentration, Raumorientierung &amp; Logik – bis zu den Rängen <b>✈️ Pilotentauglich</b> &amp; <b>🕶️ Top Gun Pilot</b>.</p>
        <div class="r" style="gap:8px;flex-wrap:wrap">
          <button type="button" class="b" style="flex:1;min-width:140px" onclick="v3CogStartMode('mix','standard')">▶ Standard-Mix (~5–7 Min.)</button>
          <button type="button" class="b g" style="flex:1;min-width:130px" onclick="v3CogStartMode('mix','short')">⚡ Kurz-Mix (~3–4 Min.)</button>
          <button type="button" class="b g" style="flex:1;min-width:140px" onclick="v3CogStartMode('mix','long')">🔥 Intensiv-Mix (~8–10 Min.)</button>
        </div>
        <div class="r" style="justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid var(--bd);font-size:12px">
          <span class="mu">${st?.activePlan ? '✓ Daily-Brain-Plan auf Home aktiv' : 'Täglichen Kognitiv-Mix auf Home einplanen:'}</span>
          ${st?.activePlan
            ? `<button type="button" class="chip" onclick="v3CogRemovePlan()">Plan entfernen</button>`
            : `<button type="button" class="chip on" onclick="v3CogSetPlan('mix','standard')">+ Auf Home aktivieren</button>`}
        </div>
      </div>

      <div class="r sc" style="margin:8px 0">
        <button type="button" class="chip ${filterCat === 'Alle' ? 'on' : ''}" onclick="S.ui.cogCatFilter='Alle';render()">Alle (${COG_DRILLS.length})</button>
        ${COG_CATS.map(c => `<button type="button" class="chip ${filterCat === c.id ? 'on' : ''}" onclick="S.ui.cogCatFilter='${c.id}';render()">${c.icon} ${c.name}</button>`).join('')}
      </div>

      ${filterCat !== 'Alle' ? `
        <div style="margin-bottom:8px">
          <button type="button" class="b g" style="width:100%" onclick="v3CogStartMode('${filterCat}','standard')">▶ Gesamte Kategorie trainieren (~3–4 Min.)</button>
        </div>` : ''}

      ${visibleDrills.map(d => {
        const lvl = st?.drillLevels?.[d.id] || 1;
        const rk = rankForLevel(lvl);
        const catObj = COG_CATS.find(c => c.id === d.catId);
        const isFav = (st?.favs || []).includes(d.id);
        const streak = st?.streakPass?.[d.id] || 0;
        return `
          <div class="c" style="padding:12px">
            <div class="r" style="justify-content:space-between;align-items:flex-start;gap:8px">
              <div style="flex:1;min-width:160px">
                <div style="font-weight:700;font-size:15px">${d.icon} ${safeEsc(d.name)}</div>
                <div class="mu" style="font-size:12px;margin-top:2px">${safeEsc(d.sub)}</div>
                <div class="mu" style="font-size:11px;margin-top:4px">${catObj?.name} · <b>${rk.badge} Stufe ${lvl}/7</b>${streak === 1 ? ' · 🔥 1× ≥85% (noch 1× für Stufenaufstieg)' : ''}</div>
              </div>
              <div class="r" style="gap:6px;flex-wrap:nowrap">
                <button type="button" class="chip ${isFav ? 'on' : ''}" style="padding:4px 8px" onclick="v3CogToggleFav('${d.id}')" title="Favorit">${isFav ? '⭐' : '☆'}</button>
                <button type="button" class="b" style="padding:7px 14px" onclick="v3CogStartSingle('${d.id}')">▶ Start</button>
              </div>
            </div>
          </div>`;
      }).join('')}
    `;
  };

  window.v3RenderCognitivePlanSection = function () {
    const st = ensureCogState();
    const ap = st?.activePlan;
    const isPlanOn = (mode, dur) => !!(ap && ap.mode === mode && (ap.duration || 'standard') === dur);
    const isCatOn = (catId) => !!(ap && ap.mode === catId);
    return `
      <div class="c" style="margin-top:12px">
        <details ${window._bondPlansOpen?.mindCog ? 'open' : ''} ontoggle="window._bondPlansOpen=window._bondPlansOpen||{};window._bondPlansOpen.mindCog=this.open">
          <summary style="font-weight:700;cursor:pointer;line-height:1.35">🧩 Kognitiv-Pläne ${ap ? '<span class="chip on" style="font-size:11px;padding:2px 8px;margin-left:4px;white-space:nowrap;display:inline-flex;align-items:center">✓ Aktiv</span>' : ''}<div class="mu" style="font-weight:400;font-size:12px;margin-top:3px">Kurzes Gehirntraining · 3–10 Min. für Gedächtnis, Konzentration, Raum &amp; Rechnen mit automatischem Stufenaufstieg.</div></summary>
          <div style="margin-top:10px">
            <p class="mu" style="font-size:12px;margin:0 0 10px">Wähle deinen Rhythmus – Kurz 3–4 Min., Standard 5–7 Min. oder Intensiv 8–10 Min. Bei ≥ 85 % steigt deine Stufe automatisch.</p>
            ${ap ? `<div class="mu" style="font-size:12px;margin-bottom:8px">Aktiver Plan: <b>${safeEsc(cogPlanLabel(ap.mode, ap.duration))}</b> · ${cogDurationMeta(ap.duration).txt}</div>` : ''}
            <div class="r" style="gap:6px;flex-wrap:wrap">
              <button type="button" class="${isPlanOn('mix', 'standard') ? 'b' : 'b g'}" onclick="v3CogSetPlan('mix','standard')">${isPlanOn('mix', 'standard') ? '✓ ' : ''}Standard-Mix · 5–7 Min.</button>
              <button type="button" class="${isPlanOn('mix', 'short') ? 'b' : 'b g'}" onclick="v3CogSetPlan('mix','short')">${isPlanOn('mix', 'short') ? '✓ ' : ''}Kurz-Mix · 3–4 Min.</button>
              <button type="button" class="${isPlanOn('mix', 'long') ? 'b' : 'b g'}" onclick="v3CogSetPlan('mix','long')">${isPlanOn('mix', 'long') ? '✓ ' : ''}🔥 Intensiv-Mix · 8–10 Min.</button>
              ${COG_CATS.map(c => `<button type="button" class="chip ${isCatOn(c.id) ? 'on' : ''}" onclick="v3CogSetPlan('${c.id}','short')">${isCatOn(c.id) ? '✓ ' : ''}${c.icon} ${c.name}</button>`).join('')}
              ${ap ? `<button type="button" class="chip" style="color:var(--mc)" onclick="v3CogRemovePlan()">Deaktivieren</button>` : ''}
            </div>
          </div>
        </details>
      </div>`;
  };

  window.v3RenderCognitiveHomeCard = function () {
    const st = ensureCogState();
    const ap = st?.activePlan;
    if (!ap) return '';
    const overall = getOverallCogRank();
    const todayDone = !!(ap.completedDates && ap.completedDates[todayStr()]);
    const planLbl = cogPlanLabel(ap.mode, ap.duration);
    const durMeta = cogDurationMeta(ap.duration);
    return `
      <div class="c" data-card="home_cognitive" data-label="Kognitiv-Training" style="margin-top:8px">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div style="flex:1;min-width:160px">
            <div style="font-weight:700">🧩 Kognitiv · ${safeEsc(planLbl)}</div>
            <div class="mu" style="font-size:12px">${overall.rank.badge} ${safeEsc(overall.rank.name)} · ${durMeta.txt}${todayDone ? ' · ✓ Heute absolviert' : ''}</div>
          </div>
          <button type="button" class="b ${todayDone ? 'g' : ''}" style="padding:7px 14px" onclick="v3CogStartActivePlan()">${todayDone ? '✓ Nochmal' : '▶ Starten'}</button>
        </div>
      </div>`;
  };

  window.v3RenderCognitiveDashboardCard = function () {
    const st = ensureCogState();
    if (!st || !Array.isArray(st.sessions) || st.sessions.length === 0) return '';
    const overall = getOverallCogRank();
    const sessions = st.sessions.slice(-20);

    let trendSvg = '<p class="mu" style="font-size:12px;margin:8px 0 0">Nach mindestens 2 Kognitiv-Einheiten erscheint hier deine Score-Kurve.</p>';
    if (sessions.length >= 2) {
      const W = 320, H = 108, L = 26, R = 308, T = 14, B = 84;
      const pts = sessions.map((s, i) => {
        const x = L + (i * (R - L)) / (sessions.length - 1);
        const y = B - (Math.max(0, Math.min(100, Number(s.score) || 0)) / 100) * (B - T);
        return { x, y, score: Math.round(Number(s.score) || 0), date: String(s.date || '').slice(5) };
      });
      const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const firstDt = pts[0]?.date || '';
      const lastDt = pts[pts.length - 1]?.date || '';
      const lastScore = pts[pts.length - 1]?.score ?? 0;
      trendSvg = `
        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--bd)">
          <div class="r" style="justify-content:space-between;align-items:center;font-size:11px;margin-bottom:2px">
            <b>Score-Verlauf (0–100 Pkt.)</b>
            <span class="mu">Kombination aus Genauigkeit (80 %) &amp; Tempo · Letzte ${sessions.length} Einh.</span>
          </div>
          <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">
            <text x="2" y="17" font-size="9" fill="var(--mu)">100</text>
            <text x="6" y="52" font-size="9" fill="var(--mu)">50</text>
            <text x="12" y="86" font-size="9" fill="var(--mu)">0</text>
            <line x1="${L}" y1="${T}" x2="${R}" y2="${T}" stroke="var(--bd)" stroke-dasharray="3,3"/>
            <line x1="${L}" y1="${Math.round((T + B) / 2)}" x2="${R}" y2="${Math.round((T + B) / 2)}" stroke="var(--bd)" stroke-dasharray="3,3"/>
            <line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="var(--bd)"/>
            <polyline points="${poly}" fill="none" stroke="var(--ac)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            ${pts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.8" fill="var(--ac)"/>`).join('')}
            <text x="${L}" y="102" font-size="9" fill="var(--mu)">${safeEsc(firstDt)}</text>
            <text x="${R}" y="102" font-size="9" fill="var(--ac)" font-weight="700" text-anchor="end">${safeEsc(lastDt)} · ${lastScore} Pkt.</text>
          </svg>
        </div>`;
    }

    const isOpen = !!S.ui?.cogDashOpen;
    return `
      <div class="c" data-card="dash_cognitive" data-label="Kognitiv-Profil">
        <details ${isOpen ? 'open' : ''} ontoggle="S.ui=S.ui||{};S.ui.cogDashOpen=this.open;save()">
          <summary style="cursor:pointer;list-style:none">
            <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
              <h3 style="margin:0">🧩 Kognitiv-Profil · ${overall.rank.badge} ${safeEsc(overall.rank.name)}</h3>
              <span class="r" style="gap:6px;flex-wrap:nowrap"><span class="mu" style="font-size:12px">Ø St. ${overall.levelAvg}/7 · ${overall.totalSessions} Einh.</span><span class="bond-collapse-ic" aria-hidden="true"></span></span>
            </div>
          </summary>
          <div style="margin-top:10px">
            ${overall.catStats.map((cs, i) => {
              const c = COG_CATS[i];
              const pct = Math.round((cs.levelAvg / 7) * 100);
              return `
                <div style="margin-bottom:8px">
                  <div class="r" style="justify-content:space-between;font-size:12px">
                    <span>${c.icon} <b>${c.name}</b></span>
                    <span>${cs.sessionsCount ? `${cs.rank.badge} ${cs.rank.name} (St. ${cs.levelAvg}) · ${cs.avgAccuracy}%${cs.avgRtMs ? ` · ${cs.avgRtMs}ms` : ''}` : '<span class="mu">Noch offen</span>'}</span>
                  </div>
                  <div class="bar" style="height:5px;margin-top:3px"><i style="width:${pct}%"></i></div>
                </div>`;
            }).join('')}
            ${trendSvg}
          </div>
        </details>
      </div>`;
  };

  // Extend Home Favorites with starred cognitive drills
  if (typeof window.favHtml === 'function') {
    const _prevCogFavHtml = window.favHtml;
    window.favHtml = function () {
      const base = _prevCogFavHtml();
      const st = ensureCogState();
      const favIds = (st?.favs || []).filter(id => COG_DRILLS.some(d => d.id === id));
      if (!favIds.length) return base;
      const rows = favIds.map(id => {
        const d = COG_DRILLS.find(x => x.id === id);
        const lvl = st.drillLevels[id] || 1;
        return `
          <div class="settingsRow" style="gap:8px;padding:6px 0;border-bottom:1px solid var(--bd)">
            <span style="flex:1"><b>${d.icon} ${safeEsc(d.name)}</b> <span class="mu" style="font-size:11px">· Kognitiv St. ${lvl}</span></span>
            <button type="button" class="b" style="padding:6px 10px" onclick="v3CogStartSingle('${d.id}')">▶ Start</button>
          </div>`;
      }).join('');
      if (base && base.trim().endsWith('</div>')) {
        return base.trim().slice(0, -6) + `<div style="margin-top:8px">${rows}</div></div>`;
      }
      return `<div class="c" data-card="home_fav" data-label="Favoriten"><h3>⭐ Meine Favoriten</h3>${rows}</div>`;
    };
    try { favHtml = window.favHtml; } catch (_) {}
  }
})();
