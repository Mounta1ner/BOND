/* Outdoor Activities, Smooth GPS + Elevation + Steps Tracking (Android + iOS PWA), BPM + Warm Gong Intervals, Running/Cycling Performance Plans, Famous Distance Forecasts, Map/Elevation View, Photo Share Card & GPX/CSV Export */
(function () {
  'use strict';

  const DRAFT_KEY = 'bond_outdoor_draft_v1';
  const MAX_POINTS = 1500;
  const TILE_CACHE = new Map();
  const SHARE_TILE_CACHE = new Map();
  const GPS_PIN_SVG = '<svg class="bond-gps-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 2.2a6.1 6.1 0 0 0-6.1 6.1c0 4.2 5.1 9.4 5.7 10a.55.55 0 0 0 .8 0c.6-.6 5.7-5.8 5.7-10A6.1 6.1 0 0 0 12 2.2Zm0 8.5a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8Z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M7.2 16.5C4.8 17.1 3.3 18 3.3 19.2c0 1.6 3.9 2.8 8.7 2.8s8.7-1.2 8.7-2.8c0-1.2-1.5-2.1-3.9-2.7"/></svg>';
  const SHADOW_ICON_SVG = '<svg class="bond-gps-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g opacity=".38" transform="translate(-3.4,0)"><circle cx="15" cy="4.5" r="1.9"/><path d="m7.5 11.5 3.5-2.5 3 .5 2.5 2.5 2.5-.5M14 9.5 11 14l4.5 1.2-1 5.3M11 14l-3.5 3-3.5-1"/></g><circle cx="15" cy="4.5" r="2" fill="currentColor" stroke="none"/><path d="m7.5 11.5 3.5-2.5 3 .5 2.5 2.5 2.5-.5M14 9.5 11 14l4.5 1.2-1 5.3M11 14l-3.5 3-3.5-1"/></svg>';

  const BASE_SPORTS = [
    { id: 'run', name: 'Running', label: 'Running (Laufen)', icon: '🏃', met: 9.8, speedKmh: 10, autoPauseMs: 0.65, maxSpeedMs: 8.6, autoPauseMaxKmh: 28, supportsInterval: true, supportsSteps: true },
    { id: 'cycle', name: 'Cycling', label: 'Cycling (Radfahren)', icon: '🚴', met: 7.5, speedKmh: 21, autoPauseMs: 0.80, maxSpeedMs: 22.5, autoPauseMaxKmh: null, supportsInterval: true, supportsSteps: false },
    { id: 'walk', name: 'Walking', label: 'Walking (Gehen)', icon: '🚶', met: 3.8, speedKmh: 5.2, autoPauseMs: 0.45, maxSpeedMs: 2.65, autoPauseMaxKmh: 25, supportsInterval: false, supportsSteps: true },
    { id: 'nordic_walk', name: 'Nordic Walking', label: 'Nordic Walking', icon: '🥾', met: 4.8, speedKmh: 6.0, autoPauseMs: 0.5, maxSpeedMs: 3.1, autoPauseMaxKmh: 25, supportsInterval: false, supportsSteps: true },
    { id: 'xc_ski', name: 'Langlaufen', label: 'Langlaufen · Klassisch / Skating', icon: '🎿', met: 8.8, speedKmh: 11.5, autoPauseMs: 0.55, maxSpeedMs: 18.5, autoPauseMaxKmh: 48, supportsInterval: true, supportsSteps: false },
    { id: 'nordic_ski', name: 'Skiing', label: 'Skiing (Skifahren)', icon: '⛷️', met: 7.2, speedKmh: 22, autoPauseMs: 0.65, maxSpeedMs: 32.0, autoPauseMaxKmh: null, supportsInterval: false, supportsSteps: false }
  ];

  const LEVEL_LIST = ['Anfänger', 'Amateur', 'Fortgeschritten', 'Intensiv', 'Intensiv L2', 'Intensiv L3', 'Intensiv L4'];

  const LEVEL_CONFIG = {
    'Anfänger': { sessionsPerWeek: 3, startFactor: 0.42, peakFactor: 1.25, intervalShare: 0.20, days: [1, 3, 6] },
    'Amateur': { sessionsPerWeek: 3, startFactor: 0.52, peakFactor: 1.48, intervalShare: 0.25, days: [1, 3, 6] },
    'Fortgeschritten': { sessionsPerWeek: 4, startFactor: 0.62, peakFactor: 1.80, intervalShare: 0.30, days: [1, 3, 4, 6] },
    'Intensiv': { sessionsPerWeek: 4, startFactor: 0.72, peakFactor: 2.10, intervalShare: 0.34, days: [0, 2, 4, 6] },
    'Intensiv L2': { sessionsPerWeek: 5, startFactor: 0.80, peakFactor: 2.40, intervalShare: 0.37, days: [0, 1, 3, 5, 6] },
    'Intensiv L3': { sessionsPerWeek: 5, startFactor: 0.88, peakFactor: 2.75, intervalShare: 0.40, days: [0, 1, 3, 5, 6] },
    'Intensiv L4': { sessionsPerWeek: 6, startFactor: 0.96, peakFactor: 3.10, intervalShare: 0.42, days: [0, 1, 2, 4, 5, 6] }
  };

  let tracker = null;
  let audioCtx = null;
  let shareState = null;
  let webStepState = null;
  let liveBigMapState = null;
  let histMapState = null;

  function ensureOutdoorState() {
    if (typeof S !== 'object' || !S) return;
    if (!Array.isArray(S.outdoorSessions)) S.outdoorSessions = [];
    if (!Array.isArray(S.outdoorCustomTypes)) S.outdoorCustomTypes = [];
    if (!Array.isArray(S.outdoorFavs)) S.outdoorFavs = [];
    if (!Array.isArray(S.outdoorGpxRoutes)) S.outdoorGpxRoutes = [];
    if (!S.outdoorPerfPlans || typeof S.outdoorPerfPlans !== 'object') S.outdoorPerfPlans = {};
    if (!S.ui || typeof S.ui !== 'object') S.ui = {};
    if (!S.bpmStyle) S.bpmStyle = S.ui.outdoorBeatStyle || 'classic';
    S.ui.outdoorBeatStyle = S.bpmStyle;
    if (S.ui.outdoorAudioEnabled === undefined) S.ui.outdoorAudioEnabled = true;
    if (S.ui.outdoorGhostVoice === undefined) S.ui.outdoorGhostVoice = true;
    if (S.ui.outdoorIntervalVoice === undefined) S.ui.outdoorIntervalVoice = true;
    if (S.ui.outXcSkiStyle !== 'classic' && S.ui.outXcSkiStyle !== 'skating') S.ui.outXcSkiStyle = 'classic';
    // Migrate legacy runningGoalPlan cleanly into outdoorPerfPlans.run once
    if (S.runningGoalPlan && !S.outdoorPerfPlans.run) {
      const rp = S.runningGoalPlan;
      const goalSec = rp.targetTimeMin ? Math.round(rp.targetTimeMin * 60) : Math.round((Number(rp.targetKm) || 10) * 330);
      S.outdoorPerfPlans.run = {
        sportId: 'run',
        targetKm: Number(rp.targetKm) || 10,
        targetTimeSec: goalSec,
        targetSpeedKmh: goalSec > 0 ? Math.round(((Number(rp.targetKm) || 10) / (goalSec / 3600)) * 10) / 10 : 10.9,
        targetDate: rp.targetDate || addDaysIso(todayIso(), 56),
        startDate: rp.startDate || todayIso(),
        level: rp.level || 'Amateur',
        baselineSpeedKmh: null,
        completedKeys: rp.completedKeys || {},
        dismissedUpgradeForId: null
      };
    }
  }

  function allSports() {
    ensureOutdoorState();
    const custom = (S?.outdoorCustomTypes || []).map(c => ({
      id: c.id,
      name: c.name,
      label: c.name,
      icon: c.icon || '🏅',
      met: Number(c.met) > 0 ? Number(c.met) : 6.0,
      speedKmh: 8,
      autoPauseMs: 0.55,
      maxSpeedMs: 30,
      supportsInterval: true,
      supportsSteps: true,
      custom: true
    }));
    return [...BASE_SPORTS, ...custom];
  }

  function findSport(sportId, fallbackName) {
    const found = allSports().find(x => x.id === sportId || x.name === sportId);
    if (found) return found;
    return {
      id: sportId || 'custom',
      name: fallbackName || sportId || 'Outdoor',
      label: fallbackName || sportId || 'Outdoor',
      icon: '🏅',
      met: 6.0,
      speedKmh: 8,
      autoPauseMs: 0.55,
      maxSpeedMs: 30,
      supportsInterval: false,
      supportsSteps: true
    };
  }

  function getUserBodyStats() {
    ensureOutdoorState();
    let weightKg = 75;
    let hasWeight = false;
    if (Array.isArray(S?.weights) && S.weights.length) {
      const sorted = [...S.weights].filter(w => Number(w?.kg) > 20).sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
      if (sorted.length) {
        weightKg = Number(sorted[sorted.length - 1].kg);
        hasWeight = true;
      }
    }
    const rawH = Number(S?.height || S?.ui?.heightCm || 0);
    const heightCm = rawH >= 100 && rawH <= 240 ? rawH : 175;
    const hasHeight = rawH >= 100 && rawH <= 240;
    const rawAge = Number(S?.age || S?.ui?.age || 0);
    const age = rawAge >= 12 && rawAge <= 100 ? rawAge : 35;
    return { weightKg, heightCm, age, hasWeight, hasHeight };
  }

  function dynamicMet(sportId, avgSpeedKmh, xcStyle) {
    const s = findSport(sportId);
    const v = Number(avgSpeedKmh) || 0;
    if (sportId === 'run') {
      if (v <= 0) return s.met;
      if (v < 7.5) return 7.0;
      if (v < 9.0) return 8.8;
      if (v < 10.5) return 10.0;
      if (v < 12.0) return 11.4;
      if (v < 14.0) return 12.8;
      return 14.5;
    }
    if (sportId === 'cycle') {
      if (v <= 0) return s.met;
      if (v < 14) return 4.8;
      if (v < 19) return 6.8;
      if (v < 23) return 8.2;
      if (v < 28) return 10.0;
      return 12.0;
    }
    if (sportId === 'walk') {
      if (v <= 0) return s.met;
      if (v < 4.0) return 3.0;
      if (v < 5.5) return 3.8;
      if (v < 6.8) return 4.8;
      return 5.6;
    }
    if (sportId === 'nordic_walk') return v >= 6.2 ? 5.6 : 4.8;
    if (sportId === 'xc_ski') {
      const style = xcStyle || (typeof tracker === 'object' && tracker?.xcStyle) || S?.ui?.outXcSkiStyle || 'classic';
      if (style === 'skating') {
        if (v <= 0) return 9.6;
        if (v < 10) return 8.0;
        if (v < 13.5) return 9.8;
        if (v < 17) return 11.5;
        return 13.0;
      }
      if (v <= 0) return 8.2;
      if (v < 8) return 6.8;
      if (v < 11) return 8.2;
      if (v < 14) return 9.6;
      return 11.2;
    }
    if (sportId === 'nordic_ski') {
      if (v <= 0) return s.met;
      if (v < 12) return 6.0;
      if (v < 22) return 7.2;
      return 8.5;
    }
    return s.met || 6.0;
  }

  function estimateCalories(sportId, durationSec, distanceKm, elevationGainM) {
    const hours = Math.max(0, Number(durationSec) || 0) / 3600;
    if (hours <= 0) return 0;
    const { weightKg, heightCm, age } = getUserBodyStats();
    const avgKmh = hours > 0 ? (Number(distanceKm) || 0) / hours : 0;
    const met = dynamicMet(sportId, avgKmh);
    const rmrPerHour = (10 * weightKg + 6.25 * heightCm - 5 * age + 5) / 24;
    const baseKcal = Math.max(weightKg * 0.9, rmrPerHour) * met * hours;
    const climbBonus = Math.max(0, Number(elevationGainM) || 0) * weightKg * 0.0075;
    return Math.round(baseKcal + climbBonus);
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  // EGM96 Geoid Undulation N (meters, WGS84 ellipsoid minus MSL) for Europe: lat 36..60 step 4, lon -12..32 step 4
  const EU_GEOID_GRID = [
    /* 36N */ [47.5, 48.2, 47.0, 44.5, 42.8, 41.5, 38.0, 32.5, 25.0, 19.5, 18.0, 19.5],
    /* 40N */ [52.0, 51.8, 50.5, 49.2, 48.0, 46.2, 43.0, 38.5, 34.0, 29.5, 27.0, 26.5],
    /* 44N */ [54.5, 53.2, 51.5, 50.8, 50.2, 48.0, 45.5, 42.8, 39.5, 35.5, 31.0, 27.5],
    /* 48N */ [56.0, 53.0, 49.5, 48.5, 48.8, 48.0, 46.4, 44.6, 41.8, 37.5, 32.5, 27.5],
    /* 52N */ [57.5, 54.0, 49.0, 45.8, 44.8, 43.2, 41.2, 39.2, 36.0, 32.0, 27.5, 23.0],
    /* 56N */ [58.0, 54.5, 49.5, 44.5, 41.0, 38.5, 35.8, 32.8, 29.5, 25.8, 22.0, 18.5],
    /* 60N */ [58.5, 53.5, 48.0, 43.5, 40.2, 36.5, 32.0, 27.5, 23.5, 20.0, 17.5, 15.5]
  ];
  function geoidUndulationMeters(lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return 0;
    if (lat >= 36 && lat <= 60 && lon >= -12 && lon <= 32) {
      const fy = (lat - 36) / 4;
      const fx = (lon - (-12)) / 4;
      const y0 = Math.max(0, Math.min(5, Math.floor(fy)));
      const x0 = Math.max(0, Math.min(10, Math.floor(fx)));
      const ty = Math.max(0, Math.min(1, fy - y0));
      const tx = Math.max(0, Math.min(1, fx - x0));
      const r0 = EU_GEOID_GRID[y0], r1 = EU_GEOID_GRID[y0 + 1];
      const v0 = r0[x0] * (1 - tx) + r0[x0 + 1] * tx;
      const v1 = r1[x0] * (1 - tx) + r1[x0 + 1] * tx;
      return v0 * (1 - ty) + v1 * ty;
    }
    // Coarse global low-degree spherical harmonic approximation outside Europe
    const phi = (lat * Math.PI) / 180;
    const lam = (lon * Math.PI) / 180;
    const cosPhi = Math.cos(phi);
    return Math.max(-95, Math.min(75,
      14 * Math.sin(2 * phi) * Math.cos(lam - 0.35) +
      26 * cosPhi * cosPhi * Math.cos(2 * (lam + 0.32)) -
      18 * Math.sin(phi)
    ));
  }
  function wgs84ToMslMeters(lat, lon, rawAlt, altIsMsl) {
    if (typeof rawAlt !== 'number' || !Number.isFinite(rawAlt)) return null;
    if (altIsMsl === true) return rawAlt;
    return rawAlt - geoidUndulationMeters(lat, lon);
  }

  function minDistToPolylineMeters(lat, lon, poly) {
    if (!Array.isArray(poly) || poly.length < 2) return 0;
    const mPerLat = 111320;
    const mPerLon = 111320 * Math.cos((lat * Math.PI) / 180);
    const px = lon * mPerLon;
    const py = lat * mPerLat;
    let minD = Infinity;
    for (let i = 1; i < poly.length; i++) {
      const a = poly[i - 1], b = poly[i];
      if (!a || !b) continue;
      const ax = a[1] * mPerLon, ay = a[0] * mPerLat;
      const bx = b[1] * mPerLon, by = b[0] * mPerLat;
      const dx = bx - ax, dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      let t = lenSq > 0 ? ((px - ax) * dx + (py - ay) * dy) / lenSq : 0;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const cx = ax + t * dx, cy = ay + t * dy;
      const d = Math.hypot(px - cx, py - cy);
      if (d < minD) minD = d;
    }
    return Number.isFinite(minD) ? minD : 0;
  }

  function playOffRouteAlert() {
    const ctx = ensureAudioCtx();
    if (ctx) {
      try {
        const now = ctx.currentTime;
        [540, 400].forEach((freq, idx) => {
          const t0 = now + idx * 0.16;
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.001, t0);
          g.gain.linearRampToValueAtTime(0.18, t0 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
          o.connect(g).connect(ctx.destination);
          o.start(t0);
          o.stop(t0 + 0.14);
        });
      } catch (_) {}
    }
    try { if (typeof navigator?.vibrate === 'function') navigator.vibrate([140, 80, 140]); } catch (_) {}
  }

  function fmtDur(totalSec) {
    const s = Math.max(0, Math.round(Number(totalSec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

  function parseDurToSec(str, fallbackSec) {
    const raw = String(str || '').trim();
    if (!raw) return fallbackSec || 0;
    const parts = raw.split(':').map(x => Number(x));
    if (parts.some(x => !Number.isFinite(x) || x < 0)) return fallbackSec || 0;
    if (parts.length === 1) return Math.round(parts[0] * 60);
    if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
    if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
    return fallbackSec || 0;
  }

  function fmtPaceFromSpeed(speedKmh) {
    if (!(speedKmh > 1.2)) return '–';
    const paceSec = 3600 / speedKmh;
    if (!Number.isFinite(paceSec) || paceSec > 2400) return '–';
    const m = Math.floor(paceSec / 60);
    let s = Math.round(paceSec % 60);
    if (s === 60) { return `${m + 1}:00 /km`; }
    return `${m}:${String(s).padStart(2, '0')} /km`;
  }

  function fmtPace(distanceKm, durationSec) {
    if (!(distanceKm > 0.02) || !(durationSec > 0)) return '–';
    return fmtPaceFromSpeed(distanceKm / (durationSec / 3600));
  }

  function todayIso() {
    return typeof iso === 'function' ? iso() : new Date().toISOString().slice(0, 10);
  }

  function addDaysIso(startIso, offsetDays) {
    const d = new Date(startIso + 'T12:00:00');
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function daysBetweenIso(a, b) {
    const d1 = new Date(a + 'T12:00:00').getTime();
    const d2 = new Date(b + 'T12:00:00').getTime();
    return Math.round((d2 - d1) / 86400000);
  }

  function isIosDevice() {
    return /iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function isIosWebApp() {
    return isIosDevice() && !window.AndroidBridge && !window.Capacitor;
  }
  const IOS_OUTDOOR_TIP_TEXT = 'iOS-Tipp: Energiesparmodus deaktivieren, damit das Display anbleibt. Für eine komplette Tastensperre inkl. Home-Balken kannst du in iOS den „Geführten Zugriff“ (3× Seitentaste) nutzen.';
  window.v3OutdoorDismissIosTip = function (dismiss) {
    S.ui = S.ui || {};
    S.ui.iosOutdoorTipDismissed = !!dismiss;
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  // ---- Herzfrequenz- & Trainingszonen (Zone 1–5 nach Tanaka HFmax) ----
  window.v3GetHrZones = function (age) {
    const a = Number(age);
    const hasAge = Number.isFinite(a) && a >= 14 && a <= 99;
    const hfMax = hasAge ? Math.round(208 - 0.7 * a) : null;
    const rangeTxt = (lo, hi) => (hfMax ? `${Math.round(hfMax * lo)}–${Math.round(hfMax * hi)} S/min` : null);
    const defs = [
      { zone: 1, name: 'Zone 1 · Regeneration', pctLabel: '50–60 % HFmax', bpmRange: rangeTxt(0.5, 0.6), talkTest: 'Sehr leicht, ruhige Nasenatmung', purpose: 'Aufwärmen, Auslaufen & aktive Erholung' },
      { zone: 2, name: 'Zone 2 · Fettverbrennung & Grundlage', pctLabel: '60–70 % HFmax', bpmRange: rangeTxt(0.6, 0.7), talkTest: 'Ganze Sätze flüssig sprechen („Laufen ohne Schnaufen“), Gehpausen erlaubt', purpose: 'Optimal zum Abnehmen, Ausdauer-Aufbau & Gelenkschutz' },
      { zone: 3, name: 'Zone 3 · Tempo-Ausdauer', pctLabel: '70–80 % HFmax', bpmRange: rangeTxt(0.7, 0.8), talkTest: 'Nur noch kurze Halbsätze möglich', purpose: 'Zügiges Tempo & sanfte Fettstoffwechsel-Intervalle' },
      { zone: 4, name: 'Zone 4 · Schwelle / Performance', pctLabel: '80–90 % HFmax', bpmRange: rangeTxt(0.8, 0.9), talkTest: 'Nur einzelne Wörter möglich', purpose: 'Performance-Intervalle zur Pace-/Geschwindigkeitssteigerung' },
      { zone: 5, name: 'Zone 5 · Maximal', pctLabel: '90–100 % HFmax', bpmRange: rangeTxt(0.9, 1.0), talkTest: 'Kaum sprechen möglich', purpose: 'Kurze Endspurts für gut Trainierte' }
    ];
    return { age: hasAge ? Math.round(a) : null, hfMax, zones: defs };
  };

  window.v3RenderZonesGuideHtml = function (highlightZone, collapsed) {
    const age = typeof S === 'object' && S ? S.age : null;
    const info = window.v3GetHrZones(age);
    const hiZ = Number(highlightZone) || 2;
    return `
      <details ${collapsed === false ? 'open' : ''} style="margin-top:8px;padding:6px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
        <summary style="cursor:pointer;font-size:13px;font-weight:700">ℹ️ Trainings- &amp; Pulszonen <span class="bond-count-pill">Zone 1–5${info.hfMax ? ` · HFmax ~${info.hfMax}` : ''}</span></summary>
        <div style="margin-top:8px">
          <div class="mu" style="font-size:11px;margin-bottom:6px">${info.hfMax ? `Berechnet für ${info.age} Jahre (Tanaka). Immer auch mit dem Sprechtest gegenprüfen.` : 'Trage dein Alter im Menü „Ich“ ein für deine persönlichen Pulsbereiche – ohne Pulsuhr zählt der Sprechtest.'}</div>
          ${info.zones.map(z => `
            <div style="padding:6px 8px;margin-bottom:5px;border-radius:8px;border:1px solid ${z.zone === hiZ ? 'var(--ac)' : 'var(--bd)'};background:var(--card)">
              <div class="r" style="justify-content:space-between;font-size:12px">
                <b>${esc(z.name)}</b>
                <span><b>${esc(z.bpmRange || z.pctLabel)}</b></span>
              </div>
              <div class="mu" style="font-size:11px;margin-top:2px">${esc(z.talkTest)} · ${esc(z.purpose)}</div>
            </div>
          `).join('')}
        </div>
      </details>`;
  };

  // ---- Audio: Background BPM (Classic / Drum & Bass / Rock) + Warm Resonant Gong Cues ----
  let noiseBuf = null;
  function ensureAudioCtx() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (_) {}
    return audioCtx;
  }

  function getNoiseBuffer(ctx) {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function playKickAt(t0, fStart, fEnd, durSec, vol) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(fStart || 140, t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(28, fEnd || 42), t0 + (durSec || 0.12));
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.34, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + (durSec || 0.14));
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + (durSec || 0.14) + 0.02);
    } catch (_) {}
  }

  function playSnareAt(t0, vol, crisp) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = crisp ? 'bandpass' : 'highpass';
      hp.frequency.setValueAtTime(crisp ? 1900 : 1200, t0);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t0);
      ng.gain.linearRampToValueAtTime(vol || 0.22, t0 + 0.005);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + (crisp ? 0.10 : 0.13));
      src.connect(hp).connect(ng).connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + 0.14);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(crisp ? 220 : 175, t0);
      body.frequency.exponentialRampToValueAtTime(95, t0 + 0.07);
      bg.gain.setValueAtTime(0.001, t0);
      bg.gain.linearRampToValueAtTime((vol || 0.22) * 0.65, t0 + 0.004);
      bg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
      body.connect(bg).connect(ctx.destination);
      body.start(t0);
      body.stop(t0 + 0.09);
    } catch (_) {}
  }

  function playHiHatAt(t0, vol, decay) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(6500, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.07, t0 + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + (decay || 0.045));
      src.connect(hp).connect(g).connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + (decay || 0.045) + 0.01);
    } catch (_) {}
  }

  function playBassPulseAt(t0, freq, durSec, vol) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq || 82.4, t0);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, t0);
      lp.frequency.exponentialRampToValueAtTime(160, t0 + (durSec || 0.14));
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.10, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + (durSec || 0.14));
      o.connect(lp).connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + (durSec || 0.14) + 0.02);
    } catch (_) {}
  }

  const VALID_BEAT_STYLES = ['classic', 'dnb', 'rock', 'sax'];
  // 100 % eigenständiger 2-Takt Euro-House Club-Sax-Groove (32 Steps / 16tel-Grid in A-Moll)
  const SAX_RIFF = {
    0:  { f: 440.00, len: 2.2, acc: true },
    3:  { f: 523.25, len: 1.8, acc: false },
    6:  { f: 587.33, len: 1.8, acc: true },
    8:  { f: 523.25, len: 1.5, acc: false },
    10: { f: 440.00, len: 1.8, acc: false },
    12: { f: 392.00, len: 2.2, acc: true },
    15: { f: 440.00, len: 1.1, acc: false },
    16: { f: 523.25, len: 2.2, acc: true, hiF: 659.25 },
    19: { f: 587.33, len: 1.8, acc: false },
    22: { f: 659.25, len: 2.2, acc: true, hiF: 783.99 },
    26: { f: 587.33, len: 1.5, acc: false },
    28: { f: 523.25, len: 1.8, acc: true },
    30: { f: 493.88, len: 1.6, acc: false }
  };

  function beatSubDivForStyle(st) {
    return (st === 'dnb' || st === 'sax') ? 4 : st === 'rock' ? 2 : 1;
  }

  function playSaxNoteAt(t0, freq, durSec, vol, accent) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const dur = Math.max(0.065, Math.min(0.55, durSec || 0.22));
      const v = vol || 0.15;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o2.type = 'sawtooth';
      // Expressive 22ms breath scoop up into pitch + slight conical detune
      o1.frequency.setValueAtTime(freq * 0.978, t0);
      o1.frequency.exponentialRampToValueAtTime(freq, t0 + 0.022);
      o2.frequency.setValueAtTime(freq * 0.978, t0);
      o2.frequency.exponentialRampToValueAtTime(freq, t0 + 0.022);
      o2.detune.setValueAtTime(4.5, t0);

      let lfo = null;
      if (dur >= 0.16) {
        lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(5.4, t0);
        lfoGain.gain.setValueAtTime(2.6, t0);
        lfo.connect(lfoGain);
        lfoGain.connect(o1.frequency);
        lfoGain.connect(o2.frequency);
      }

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.setValueAtTime(2.4, t0);
      const startCut = Math.max(500, freq * 2.0);
      const peakCut = Math.min(3400, freq * (accent ? 5.4 : 4.4));
      lp.frequency.setValueAtTime(startCut, t0);
      lp.frequency.exponentialRampToValueAtTime(Math.max(startCut + 60, peakCut), t0 + Math.min(0.032, dur * 0.35));
      lp.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 2.5), t0 + dur);

      const formant = ctx.createBiquadFilter();
      formant.type = 'peaking';
      formant.frequency.setValueAtTime(1050, t0);
      formant.Q.setValueAtTime(1.2, t0);
      formant.gain.setValueAtTime(4.5, t0);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(v, t0 + 0.016);
      if (dur > 0.06) g.gain.linearRampToValueAtTime(v * 0.82, t0 + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      o1.connect(lp);
      o2.connect(lp);
      lp.connect(formant).connect(g).connect(ctx.destination);

      // Subtle reed/breath chiff at attack
      const breath = ctx.createBufferSource();
      breath.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2150, t0);
      bp.Q.setValueAtTime(3.0, t0);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.001, t0);
      bg.gain.linearRampToValueAtTime(v * 0.14, t0 + 0.005);
      bg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.022);
      breath.connect(bp).connect(bg).connect(ctx.destination);

      o1.start(t0);
      o2.start(t0);
      breath.start(t0);
      o1.stop(t0 + dur + 0.025);
      o2.stop(t0 + dur + 0.025);
      breath.stop(t0 + 0.03);
      if (lfo) {
        lfo.start(t0);
        lfo.stop(t0 + dur + 0.025);
      }
    } catch (_) {}
  }

  function playDnbSnareAt(t0, vol) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(220, t0);
      o.frequency.exponentialRampToValueAtTime(145, t0 + 0.05);
      og.gain.setValueAtTime(0.001, t0);
      og.gain.linearRampToValueAtTime((vol || 0.22) * 0.72, t0 + 0.003);
      og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.07);
      o.connect(og).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.08);

      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, t0);
      bp.Q.setValueAtTime(0.9, t0);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t0);
      ng.gain.linearRampToValueAtTime(vol || 0.22, t0 + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
      src.connect(bp).connect(ng).connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + 0.105);
    } catch (_) {}
  }

  function playReeseBassAt(t0, freq, durSec, vol) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const dur = Math.max(0.08, durSec || 0.20);
      const v = vol || 0.12;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const sub = ctx.createOscillator();
      o1.type = 'sawtooth';
      o2.type = 'sawtooth';
      sub.type = 'sine';
      o1.frequency.setValueAtTime(freq, t0);
      o2.frequency.setValueAtTime(freq * 1.008, t0);
      sub.frequency.setValueAtTime(freq, t0);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.setValueAtTime(4.2, t0);
      lp.frequency.setValueAtTime(160, t0);
      lp.frequency.exponentialRampToValueAtTime(620, t0 + Math.min(0.05, dur * 0.3));
      lp.frequency.exponentialRampToValueAtTime(170, t0 + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(v, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      o1.connect(lp);
      o2.connect(lp);
      lp.connect(g);
      sub.connect(g);
      g.connect(ctx.destination);
      o1.start(t0);
      o2.start(t0);
      sub.start(t0);
      o1.stop(t0 + dur + 0.02);
      o2.stop(t0 + dur + 0.02);
      sub.stop(t0 + dur + 0.02);
    } catch (_) {}
  }

  function playBeatStep(style, stepIdx, isHigh, whenSec, bpmVal) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const t0 = (typeof whenSec === 'number' && whenSec >= ctx.currentTime - 0.01) ? whenSec : (ctx.currentTime + 0.005);
    const bpm = Math.max(30, Math.min(240, Number(bpmVal) || 150));
    const beatSec = 60 / bpm;

    if (style === 'sax') {
      const s = stepIdx % 32;
      const subStepSec = beatSec / 4;
      // Driving 4-on-the-floor Euro-House Kick + Clap + Off-beat Hi-Hat + Pumping Bass + Original Club-Sax Hook
      if (s % 4 === 0) playKickAt(t0, 142, 46, Math.min(0.115, beatSec * 0.28), (s % 8 === 0) ? 0.34 : 0.28);
      if (s % 8 === 4) playSnareAt(t0, isHigh ? 0.23 : 0.19, true);
      if (s % 4 === 2) {
        playHiHatAt(t0, 0.085, 0.065);
        const bassProg = [110.00, 87.31, 98.00, 82.41];
        const bassHz = bassProg[Math.floor(s / 8) % 4];
        playBassPulseAt(t0, bassHz, Math.max(0.11, subStepSec * 1.9), isHigh ? 0.14 : 0.12);
      } else if (isHigh && s % 4 === 3) {
        playHiHatAt(t0, 0.04, 0.028);
      }
      const note = SAX_RIFF[s];
      if (note) {
        const freq = (isHigh && note.hiF) ? note.hiF : note.f;
        const dur = Math.max(0.065, Math.min(0.46, note.len * subStepSec));
        playSaxNoteAt(t0, freq, dur, isHigh ? 0.175 : 0.155, note.acc);
      }
      return;
    }

    if (style === 'dnb') {
      const s = stepIdx % 16;
      const subStepSec = beatSec / 4;
      // Classic electronic two-step breakbeat + Reese bassline
      if (s === 0) {
        playKickAt(t0, 155, 42, 0.11, isHigh ? 0.35 : 0.30);
        playReeseBassAt(t0, isHigh ? 65.4 : 55.0, Math.max(0.14, subStepSec * 5.2), 0.12);
      } else if (s === 6) {
        playReeseBassAt(t0, 65.4, Math.max(0.11, subStepSec * 3.5), 0.09);
      } else if (s === 10) {
        playKickAt(t0, 148, 44, 0.10, isHigh ? 0.30 : 0.25);
        playReeseBassAt(t0, 49.0, Math.max(0.14, subStepSec * 4.5), 0.11);
      }
      if (s === 4 || s === 12) playDnbSnareAt(t0, isHigh ? 0.25 : 0.21);
      else if (s === 7 || s === 9 || (isHigh && s === 15)) playDnbSnareAt(t0, 0.075);
      // Fast 16th electronic hi-hat / shaker groove
      playHiHatAt(t0, (s % 4 === 2) ? 0.08 : 0.05, (s % 4 === 2) ? 0.065 : (s % 2 === 0 ? 0.042 : 0.026));
      return;
    }

    if (style === 'rock') {
      const s = stepIdx % 8;
      if (s === 0 || s === 4) playKickAt(t0, 125, 48, 0.12, isHigh ? 0.34 : 0.28);
      else if (s === 5) playKickAt(t0, 118, 50, 0.075, 0.13);
      if (s === 2 || s === 6) playSnareAt(t0, isHigh ? 0.25 : 0.20, false);
      playHiHatAt(t0, (s % 2 === 0) ? 0.085 : 0.045, (s % 2 === 0) ? 0.055 : 0.038);
      if (s === 0 || (isHigh && s === 4)) playBassPulseAt(t0, s === 0 ? 110 : 123.5, Math.min(0.15, beatSec * 0.42), 0.09);
      return;
    }

    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const freq = (stepIdx % 4 === 0) ? 860 : (stepIdx % 2 === 0) ? 720 : 560;
      const vol = (stepIdx % 4 === 0) ? 0.14 : (stepIdx % 2 === 0) ? 0.11 : 0.09;
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.038);
      o.connect(g).connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.045);
    } catch (_) {}
  }

  function getBeatStyle() {
    const v = typeof S === 'object' ? (S?.bpmStyle || S?.ui?.outdoorBeatStyle || 'classic') : 'classic';
    return VALID_BEAT_STYLES.includes(v) ? v : 'classic';
  }

  let beatPreviewTimer = null;
  window.v3OutdoorSetBeatStyle = function (style) {
    ensureOutdoorState();
    const st = VALID_BEAT_STYLES.includes(style) ? style : 'classic';
    S.bpmStyle = st;
    S.ui.outdoorBeatStyle = st;
    if (typeof save === 'function') save();
    if (tracker && ((tracker.intervals && tracker.intervals.metronomeOn) || tracker.freeBpmOn)) {
      startMetronomeLoop();
    }
    if (typeof bpmTimer !== 'undefined' && bpmTimer && typeof bpmStart === 'function') {
      bpmStart();
    }
    ['ivBeatStyle', 'setOutBeatStyle', 'homeBpmStyle', 'inlineBpmStyle'].forEach(id => {
      const sel = document.getElementById(id);
      if (sel) sel.value = st;
    });
  };
  window.v3SetBpmStyle = window.v3OutdoorSetBeatStyle;

  window.v3OutdoorPreviewBeatStyle = function (style, customBpm) {
    const st = VALID_BEAT_STYLES.includes(style) ? style : getBeatStyle();
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    if (beatPreviewTimer) { clearInterval(beatPreviewTimer); beatPreviewTimer = null; }
    const previewBpm = Math.max(40, Math.min(240,
      Number(customBpm) || Number(document.getElementById('ivFastBpm')?.value) || Number(document.getElementById('inlineBpmVal')?.value) || Number(document.getElementById('bpmVal')?.value) || Number(typeof S === 'object' && S?.bpm) || 160
    ));
    const subDiv = beatSubDivForStyle(st);
    const stepSec = 60 / previewBpm / subDiv;
    const totalSteps = subDiv * 8;
    let step = 0;
    let nextNoteTime = ctx.currentTime + 0.025;
    const pump = () => {
      while (step < totalSteps && nextNoteTime < ctx.currentTime + 0.10) {
        playBeatStep(st, step++, true, nextNoteTime, previewBpm);
        nextNoteTime += stepSec;
      }
      if (step >= totalSteps && beatPreviewTimer) {
        clearInterval(beatPreviewTimer);
        beatPreviewTimer = null;
      }
    };
    pump();
    beatPreviewTimer = setInterval(pump, 25);
  };

  window.v3PlayBeatStep = playBeatStep;
  window.v3GetBeatStyle = getBeatStyle;
  window.v3BeatSubDiv = beatSubDivForStyle;
  window.v3EnsureBeatAudioCtx = ensureAudioCtx;

  window.v3RenderBeatStyleSettingsHtml = function () {
    ensureOutdoorState();
    const cur = getBeatStyle();
    return `
      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">
        <h4 style="margin:0 0 6px">🥁 Globaler BPM-Beat Sound</h4>
        <p class="mu" style="font-size:12px;margin:0 0 8px">Gilt app-weit für das BPM-Metronom bei allen Übungen, im Workout-Player sowie beim Outdoor-Training:</p>
        <div class="r" style="gap:6px;flex-wrap:wrap;align-items:center">
          <select id="setOutBeatStyle" style="flex:1;min-width:170px" onchange="v3OutdoorSetBeatStyle(this.value)">
            <option value="classic" ${cur === 'classic' ? 'selected' : ''}>🔔 Klassisch (Klarer Klick)</option>
            <option value="dnb" ${cur === 'dnb' ? 'selected' : ''}>🥁 Drum &amp; Bass (Treibend)</option>
            <option value="rock" ${cur === 'rock' ? 'selected' : ''}>🎸 Rock (Schlagzeug &amp; Bass)</option>
            <option value="sax" ${cur === 'sax' ? 'selected' : ''}>🎷 Saxophon Beat (Funky Groove)</option>
          </select>
          <button type="button" class="chip" onclick="v3OutdoorPreviewBeatStyle(document.getElementById('setOutBeatStyle')?.value)">▶ Probehören</button>
        </div>
      </div>`;
  };

  function isOutdoorVoiceAllowed(kind) {
    ensureOutdoorState();
    if (S?.ui?.outdoorAudioEnabled === false) return false;
    if (kind === 'ghost' && S?.ui?.outdoorGhostVoice === false) return false;
    if (kind === 'interval' && S?.ui?.outdoorIntervalVoice === false) return false;
    return true;
  }

  window.v3OutdoorSetAudioPref = function (key, val) {
    ensureOutdoorState();
    S.ui[key] = !!val;
    if (key === 'outdoorAudioEnabled' && tracker) {
      tracker.ghostVoiceOn = !!val;
      if (!val) {
        try { window.speechSynthesis?.cancel?.(); } catch (_) {}
      }
      saveDraft();
    }
    save();
    render();
  };

  window.v3OutdoorTestVoiceCue = function () {
    unlockGhostTts();
    const isEn = typeof S === 'object' && S?.lang === 'en';
    const msg = isEn
      ? 'Interval start, 5 minutes 15 per kilometer. You are ahead.'
      : 'Intervall Start – 5 Minuten 15 pro Kilometer. Du bist vorne.';
    if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
      if (typeof toast === 'function') toast(isEn ? 'Speech synthesis not available' : 'Sprachausgabe nicht verfügbar');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      setTimeout(() => {
        try {
          const u = new SpeechSynthesisUtterance(msg);
          u.lang = isEn ? 'en-US' : 'de-DE';
          u.rate = 1.02;
          window.speechSynthesis.speak(u);
        } catch (_) {}
      }, 45);
    } catch (_) {}
  };

  window.v3RenderOutdoorAudioSettingsHtml = function () {
    ensureOutdoorState();
    const masterOn = S?.ui?.outdoorAudioEnabled !== false;
    const ivOn = S?.ui?.outdoorIntervalVoice !== false;
    const ghostOn = S?.ui?.outdoorGhostVoice !== false;
    const isEn = typeof S === 'object' && S?.lang === 'en';
    return `
      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">
          <h4 style="margin:0">🔊 ${isEn ? 'Outdoor Voice Cues (Ghost &amp; Interval)' : 'Outdoor-Sprachansagen (Ghost &amp; Intervall)'}</h4>
          <button type="button" class="chip" style="padding:4px 10px;font-size:12px" onclick="v3OutdoorTestVoiceCue()">▶ ${isEn ? 'Test cue' : 'Test-Ansage'}</button>
        </div>
        <label class="settingsRow"><input type="checkbox" ${masterOn ? 'checked' : ''} onchange="v3OutdoorSetAudioPref('outdoorAudioEnabled',this.checked)"> <b>${isEn ? 'Enable outdoor voice announcements' : 'Audio-Ansagen beim Outdoor-Training aktivieren'}</b></label>
        <div style="padding-left:18px;opacity:${masterOn ? '1' : '0.5'}">
          <label class="settingsRow"><input type="checkbox" ${ivOn ? 'checked' : ''} ${masterOn ? '' : 'disabled'} onchange="v3OutdoorSetAudioPref('outdoorIntervalVoice',this.checked)"> <span>${isEn ? 'Interval cues („Interval start X min/km“, „Interval rest“)' : 'Intervall-Ansagen („Intervall Start X min/km“, „Intervall Pause – locker laufen“)'}</span></label>
          <label class="settingsRow"><input type="checkbox" ${ghostOn ? 'checked' : ''} ${masterOn ? '' : 'disabled'} onchange="v3OutdoorSetAudioPref('outdoorGhostVoice',this.checked)"> <span>${isEn ? 'Ghost cues („You are ahead / behind / even“, finish forecast)' : 'Ghost-Ansagen („Du bist vorne / hinten / gleich auf“, Ziel-Prognose)'}</span></label>
        </div>
      </div>`;
  };

  function playTone(freq, durSec, type, vol, delaySec) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delaySec || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + durSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + durSec + 0.03);
    } catch (_) {}
  }

  function playGongPartial(freq, decaySec, vol, delaySec) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delaySec || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0005, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + decaySec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + decaySec + 0.05);
    } catch (_) {}
  }

  function playGongCue(kind) {
    if (kind === 'high') {
      // Heller, aktivierender Gong (Tempo erhöhen)
      playGongPartial(330, 1.35, 0.24, 0);
      playGongPartial(495, 1.05, 0.14, 0.01);
      playGongPartial(668, 0.85, 0.09, 0.02);
      playGongPartial(440, 1.15, 0.18, 0.22);
    } else if (kind === 'low') {
      // Tiefer, warmer Gong (Tempo senken / locker)
      playGongPartial(196, 1.65, 0.26, 0);
      playGongPartial(294, 1.25, 0.14, 0.015);
      playGongPartial(395, 0.90, 0.07, 0.03);
    } else if (kind === 'done') {
      playGongPartial(261.63, 1.6, 0.22, 0);
      playGongPartial(329.63, 1.5, 0.18, 0.22);
      playGongPartial(392.0, 1.8, 0.20, 0.44);
    } else if (kind === 'km') {
      playGongPartial(523.25, 0.65, 0.18, 0);
      playGongPartial(783.99, 0.75, 0.16, 0.14);
    } else if (kind === 'tick') {
      playGongPartial(880, 0.16, 0.10, 0);
    }
  }
  window.playGongCue = playGongCue;

  function formatSecMinSec(sec) {
    const s = Math.max(60, Math.min(1800, Math.round(Number(sec) || 330)));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function formatPaceSpeechDe(sec) {
    const s = Math.max(60, Math.round(Number(sec) || 330));
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (r === 0) return `${m} Minuten`;
    return `${m} Minuten ${r}`;
  }

  function buildIntervalTimeline(cfg, sportId) {
    const phases = [];
    const isCycle = sportId === 'cycle';
    const warm = Math.max(0, Math.round((Number(cfg.warmupMin) || 0) * 60));
    const high = Math.max(10, Math.round(Number(cfg.highSec) || 60));
    const low = Math.max(10, Math.round(Number(cfg.lowSec) || 60));
    const rounds = Math.max(1, Math.min(40, Math.round(Number(cfg.rounds) || 6)));
    const cool = Math.max(0, Math.round((Number(cfg.cooldownMin) || 0) * 60));
    const easyBpm = Math.max(60, Math.min(220, Math.round(Number(cfg.easyBpm) || 152)));
    const fastBpm = Math.max(60, Math.min(220, Math.round(Number(cfg.fastBpm) || 176)));

    let fastSpeedMs = 0;
    let easySpeedMs = 0;
    let fastLabel = '';
    let easyLabel = '';
    let fastSpeech = '';
    let easySpeech = '';
    if (isCycle) {
      const fKmh = Number(cfg.fastKmh) || 0;
      const eKmh = Number(cfg.easyKmh) || 0;
      if (fKmh > 3) {
        fastSpeedMs = fKmh / 3.6;
        fastLabel = `${fKmh.toFixed(0)} km/h`;
        fastSpeech = `${Math.round(fKmh)} km/h`;
      }
      if (eKmh > 3) {
        easySpeedMs = eKmh / 3.6;
        easyLabel = `${eKmh.toFixed(0)} km/h`;
        easySpeech = `${Math.round(eKmh)} km/h`;
      }
    } else {
      const fSec = Number(cfg.fastPaceSec) || 0;
      const eSec = Number(cfg.easyPaceSec) || 0;
      if (fSec >= 90 && fSec <= 1200) {
        fastSpeedMs = 1000 / fSec;
        fastLabel = `${formatSecMinSec(fSec)} /km`;
        fastSpeech = `${formatPaceSpeechDe(fSec)} pro Kilometer`;
      }
      if (eSec >= 90 && eSec <= 1200) {
        easySpeedMs = 1000 / eSec;
        easyLabel = `${formatSecMinSec(eSec)} /km`;
        easySpeech = `${formatPaceSpeechDe(eSec)} pro Kilometer`;
      }
    }

    if (warm > 0) phases.push({ kind: 'warmup', label: 'Aufwärmen (Locker)', durSec: warm, bpm: easyBpm, color: '#2b6cb0', targetSpeedMs: easySpeedMs, targetLabel: easyLabel, targetSpeech: easySpeech, isCycle });
    for (let r = 1; r <= rounds; r++) {
      phases.push({ kind: 'high', round: r, totalRounds: rounds, label: `Tempo ${r}/${rounds}`, durSec: high, bpm: fastBpm, color: '#d97706', targetSpeedMs: fastSpeedMs, targetLabel: fastLabel, targetSpeech: fastSpeech, isCycle });
      if (r < rounds || cool === 0) {
        phases.push({ kind: 'low', round: r, totalRounds: rounds, label: `Erholung ${r}/${rounds}`, durSec: low, bpm: easyBpm, color: '#15803d', targetSpeedMs: easySpeedMs, targetLabel: easyLabel, targetSpeech: easySpeech, isCycle });
      }
    }
    if (cool > 0) phases.push({ kind: 'cooldown', label: 'Auslaufen / Locker', durSec: cool, bpm: easyBpm, color: '#475569', targetSpeedMs: easySpeedMs, targetLabel: easyLabel, targetSpeech: easySpeech, isCycle });
    return phases;
  }

  function currentIntervalState(phases, movingSec) {
    if (!Array.isArray(phases) || !phases.length) return null;
    let acc = 0;
    for (let i = 0; i < phases.length; i++) {
      const p = phases[i];
      if (movingSec < acc + p.durSec) {
        return {
          index: i,
          phase: p,
          phaseStartSec: acc,
          elapsedSec: Math.max(0, movingSec - acc),
          remainingSec: Math.ceil(acc + p.durSec - movingSec),
          nextPhase: phases[i + 1] || null,
          finished: false
        };
      }
      acc += p.durSec;
    }
    return { index: phases.length - 1, phase: phases[phases.length - 1], phaseStartSec: Math.max(0, acc - phases[phases.length - 1].durSec), elapsedSec: phases[phases.length - 1].durSec, remainingSec: 0, nextPhase: null, finished: true };
  }

  // ---- Hybrid Step Counter (Android Hardware Sensor + iOS PWA Accelerometer) ----
  function startStepsCapture(sport) {
    if (!sport?.supportsSteps || !tracker) return;
    tracker.stepSource = 'none';

    // Web / iOS Safari / Android fallback via DeviceMotion accelerometer peak detection
    if (typeof window.DeviceMotionEvent !== 'undefined') {
      const attachMotion = () => {
        if (!tracker) return;
        webStepState = { gravity: 9.81, lastStepAt: 0, stanceStartAt: 0, stancePeakDelta: 0, inStance: false };
        webStepState.handler = ev => {
          if (!tracker || tracker.manualPaused || tracker.autoPaused) return;
          const acc = ev.accelerationIncludingGravity || ev.acceleration;
          if (!acc) return;
          const mag = Math.sqrt((acc.x || 0) ** 2 + (acc.y || 0) ** 2 + (acc.z || 0) ** 2);
          if (!Number.isFinite(mag) || mag === 0) return;
          webStepState.gravity = webStepState.gravity * 0.88 + mag * 0.12;
          const delta = mag - webStepState.gravity;
          const now = Date.now();
          if (delta > 1.25 && now - webStepState.lastStepAt > 260) {
            webStepState.lastStepAt = now;
            tracker.webSteps = (tracker.webSteps || 0) + 1;
            tracker.steps = Math.max(tracker.nativeSteps || 0, tracker.webSteps);
            tracker.stepTimestamps.push(now);
            const cutoff = now - 20000;
            tracker.stepTimestamps = tracker.stepTimestamps.filter(ts => ts >= cutoff);
          }
          // Geschätzte Bodenkontaktzeit (GCT) beim Laufen: Aufsatz-Impuls bis Abdruck-Entlastung
          if (!webStepState.inStance && delta > 1.05) {
            webStepState.inStance = true;
            webStepState.stanceStartAt = now;
            webStepState.stancePeakDelta = delta;
          } else if (webStepState.inStance) {
            if (delta > webStepState.stancePeakDelta) webStepState.stancePeakDelta = delta;
            const stanceDur = now - webStepState.stanceStartAt;
            if (stanceDur > 420) {
              webStepState.inStance = false;
            } else if (webStepState.stancePeakDelta > 2.3 && delta < -1.6) {
              webStepState.inStance = false;
              const isRunning = tracker.sportId === 'run' || currentCadenceSpm() >= 135;
              if (isRunning && stanceDur >= 155 && stanceDur <= 360) {
                tracker.gctSamples = tracker.gctSamples || [];
                tracker.gctSamples.push({ t: now, ms: stanceDur });
                tracker.gctSamples = tracker.gctSamples.filter(s => s.t >= now - 25000).slice(-18);
                if (tracker.gctSamples.length >= 4) {
                  const meanGct = tracker.gctSamples.reduce((a, x) => a + x.ms, 0) / tracker.gctSamples.length;
                  tracker.gctMs = Math.round(meanGct / 5) * 5;
                }
              }
            }
          }
        };
        window.addEventListener('devicemotion', webStepState.handler);
        if (tracker.stepSource === 'none') tracker.stepSource = 'web';
      };

      if (typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission()
          .then(res => { if (res === 'granted') attachMotion(); })
          .catch(() => {});
      } else {
        attachMotion();
      }
    }

    if (window.AndroidBridge && typeof window.AndroidBridge.isStepSensorAvailable === 'function') {
      try {
        if (window.AndroidBridge.isStepSensorAvailable()) {
          const hasPerm = typeof window.AndroidBridge.hasStepPermission === 'function'
            ? window.AndroidBridge.hasStepPermission()
            : true;
          const startNative = () => {
            if (!tracker) return;
            try {
              window.AndroidBridge.startStepTracking();
              tracker.stepSource = 'android';
            } catch (_) {}
          };
          if (hasPerm) {
            startNative();
          } else {
            // Verzögern, damit der GPS-Berechtigungsdialog von Android zuerst abgeschlossen wird
            tracker.stepPermTimer = setTimeout(startNative, 2800);
          }
        }
      } catch (_) {}
    }
  }

  function pollAndroidSteps() {
    if (!tracker || tracker.stepSource !== 'android') return;
    try {
      const nativeDelta = Number(window.AndroidBridge?.getTrackedSteps?.() || 0);
      const totalNative = (tracker.stepBaseOffset || 0) + nativeDelta;
      if (totalNative > (tracker.nativeSteps || 0)) {
        const diff = totalNative - (tracker.nativeSteps || 0);
        const now = Date.now();
        for (let i = 0; i < Math.min(diff, 25); i++) tracker.stepTimestamps.push(now);
        tracker.nativeSteps = totalNative;
      }
      tracker.steps = Math.max(tracker.nativeSteps || 0, tracker.webSteps || 0);
      const cutoff = Date.now() - 20000;
      tracker.stepTimestamps = tracker.stepTimestamps.filter(ts => ts >= cutoff);
    } catch (_) {}
  }

  function stopStepsCapture() {
    if (tracker?.stepPermTimer) {
      clearTimeout(tracker.stepPermTimer);
      tracker.stepPermTimer = null;
    }
    if (tracker?.stepSource === 'android') {
      try { window.AndroidBridge?.stopStepTracking?.(); } catch (_) {}
    }
    if (webStepState?.handler) {
      try { window.removeEventListener('devicemotion', webStepState.handler); } catch (_) {}
      webStepState = null;
    }
  }

  function currentCadenceSpm() {
    if (!tracker) return 0;
    const now = Date.now();
    const recent = (tracker.stepTimestamps || []).filter(ts => ts >= now - 15000);
    if (recent.length >= 4) {
      const spanMin = Math.max(0.08, (now - recent[0]) / 60000);
      const spm = Math.round(recent.length / spanMin);
      if (spm >= 40 && spm <= 240) return spm;
    }
    const movingMin = tracker.movingMs / 60000;
    if (tracker.steps > 10 && movingMin > 0.25) return Math.round(tracker.steps / movingMin);
    return 0;
  }

  // ---- Draft persistence ----
  function saveDraft() {
    if (!tracker) return;
    try {
      const payload = {
        id: tracker.id,
        sportId: tracker.sportId,
        sportName: tracker.sportName,
        sportIcon: tracker.sportIcon,
        startedAt: tracker.startedAt,
        movingMs: tracker.movingMs,
        pausedMs: tracker.pausedMs || 0,
        distanceM: tracker.distanceM,
        elevationGainM: tracker.elevationGainM,
        elevationLossM: tracker.elevationLossM,
        maxAlt: tracker.maxAlt,
        minAlt: tracker.minAlt,
        maxSpeedMs: tracker.maxSpeedMs,
        steps: tracker.steps || 0,
        gctMs: tracker.gctMs || null,
        autoPause: tracker.autoPause,
        skiLiftPaused: !!tracker.skiLiftPaused,
        skiLiftCount: tracker.skiLiftCount || 0,
        skiLiftPeakAlt: tracker.skiLiftPeakAlt ?? null,
        skiLiftTopPt: tracker.skiLiftTopPt || null,
        points: tracker.points,
        splits: tracker.splits,
        intervals: tracker.intervals || null,
        ghost: tracker.ghost || null,
        ghostVoiceOn: tracker.ghostVoiceOn !== false,
        planWeekRunKey: tracker.planWeekRunKey || null,
        calibrationPlanSport: tracker.calibrationPlanSport || null,
        savedAt: Date.now()
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    } catch (_) {}
  }

  function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (_) {} }
  function loadDraft() {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return obj && obj.startedAt ? obj : null;
    } catch (_) { return null; }
  }

  async function requestWakeLock() {
    if (!tracker || !('wakeLock' in navigator) || typeof navigator.wakeLock?.request !== 'function') return;
    try {
      if (!tracker.wakeLock) {
        tracker.wakeLock = await navigator.wakeLock.request('screen');
        tracker.wakeLock.addEventListener('release', () => { if (tracker) tracker.wakeLock = null; });
      }
    } catch (_) {}
  }

  function releaseWakeLock() {
    if (tracker?.wakeLock) {
      try { tracker.wakeLock.release(); } catch (_) {}
      tracker.wakeLock = null;
    }
  }

  function reconcileTrackerClock(atMs, forcePaused) {
    if (!tracker) return;
    const prevTick = tracker.lastTickAt || atMs;
    if (atMs <= prevTick) return;
    const deltaMs = Math.min(6 * 3600 * 1000, atMs - prevTick);
    const isPaused = forcePaused !== undefined ? !!forcePaused : !!(tracker.manualPaused || tracker.autoPaused);
    if (isPaused) tracker.pausedMs = (tracker.pausedMs || 0) + deltaMs;
    else tracker.movingMs += deltaMs;
    tracker.lastTickAt = atMs;
  }

  function onVisibilityWake() {
    if (tracker && document.visibilityState === 'visible') {
      requestWakeLock();
      ensureAudioCtx();
      pollAndroidGps();
      reconcileTrackerClock(Date.now());
      updateTrackerDom();
      syncOutdoorLiveNotification(true);
    } else if (tracker) {
      saveDraft();
    }
  }

  function pollAndroidGps() {
    if (!tracker || !tracker.nativeGpsActive) return false;
    if (typeof window.AndroidBridge?.drainGpsPoints !== 'function') return false;
    try {
      const raw = window.AndroidBridge.drainGpsPoints();
      if (!raw || raw === '[]') return false;
      const pts = JSON.parse(raw);
      if (!Array.isArray(pts) || !pts.length) return false;
      tracker.lastNativeFixAt = Date.now();
      pts.sort((a, b) => (Number(a.t) || 0) - (Number(b.t) || 0));
      pts.forEach(pt => {
        if (pt && typeof pt.lat === 'number' && typeof pt.lon === 'number') {
          addTrackPoint(pt.lat, pt.lon, pt.alt, pt.speed, typeof pt.acc === 'number' ? pt.acc : 25, pt.altAcc, pt.t, pt.altMsl === true);
        }
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  function applyKalmanGpsFilter(rawLat, rawLon, accuracyM, nowMs, maxSpeedMs) {
    const acc = Math.max(3, Math.min(80, Number(accuracyM) || 20));
    if (!tracker.kalman) {
      tracker.kalman = { lat: rawLat, lon: rawLon, variance: acc * acc, t: nowMs };
      return [rawLat, rawLon];
    }
    const dtSec = Math.max(0.2, Math.min(20, (nowMs - tracker.kalman.t) / 1000));
    const qStd = Math.max(0.8, Math.min(3.5, (Number(maxSpeedMs) || 6) * 0.45));
    const predVar = tracker.kalman.variance + dtSec * qStd * qStd;
    const measVar = Math.max(9, acc * acc);
    const k = predVar / (predVar + measVar);
    tracker.kalman.lat += k * (rawLat - tracker.kalman.lat);
    tracker.kalman.lon += k * (rawLon - tracker.kalman.lon);
    tracker.kalman.variance = (1 - k) * predVar;
    tracker.kalman.t = nowMs;
    return [tracker.kalman.lat, tracker.kalman.lon];
  }

  // ---- Smooth Non-Jumpy GPS + Kalman Filter + Pace + Elevation + >25 km/h & Ski-Lift Auto-Pause ----
  function addTrackPoint(lat, lon, alt, speedMs, accuracyM, altAccuracyM, fixTimeMs, altIsMsl) {
    if (!tracker || tracker.manualPaused) return;
    if (typeof fixTimeMs === 'number' && fixTimeMs > 0 && fixTimeMs < (tracker.startedAtMs || 0) - 2000) return;
    const now = (typeof fixTimeMs === 'number' && fixTimeMs > 0) ? Math.max(fixTimeMs, (tracker.lastRawPt?.t || 0) + 1) : Date.now();
    if (tracker.lastRawPt && (now - tracker.lastRawPt.t) < 750 && typeof fixTimeMs === 'number') return;
    const sport = findSport(tracker.sportId, tracker.sportName);
    const accM = (typeof accuracyM === 'number' && Number.isFinite(accuracyM) && accuracyM > 0) ? accuracyM : 25;
    tracker.lastAccuracy = accM;
    tracker.gpsStatus = accM <= 14 ? `GPS stark (±${Math.round(accM)} m)` : accM <= 30 ? `GPS gut (±${Math.round(accM)} m)` : `GPS schwach (±${Math.round(accM)} m)`;

    if (!tracker.lastDistAnchor) {
      const warmupLimit = (now - (tracker.startedAtMs || now)) < 12000 ? 30 : 42;
      if (accM > warmupLimit) {
        tracker.gpsStatus = `Warte auf genaues GPS (±${Math.round(accM)} m)…`;
        updateTrackerDom();
        return;
      }
    } else if (accM > 45) {
      return;
    }

    const [fLat, fLon] = applyKalmanGpsFilter(lat, lon, accM, now, sport.maxSpeedMs);
    lat = fLat;
    lon = fLon;
    tracker.smoothLatLon = [lat, lon];

    // WGS84 -> MSL Geoid correction + 5-point median pre-filter (runs before Auto-Pause checks so Ski-Lift detection gets clean MSL altitude)
    const mslAlt = wgs84ToMslMeters(lat, lon, alt, altIsMsl);
    const altAccOk = !Number.isFinite(altAccuracyM) || altAccuracyM <= 22;
    let hasFreshAlt = false;
    if (accM <= 26 && altAccOk && mslAlt !== null && mslAlt > -450 && mslAlt < 6000) {
      tracker.altBuf = (tracker.altBuf || []).filter(s => now - s.t <= 25000);
      tracker.altBuf.push({ v: mslAlt, t: now });
      if (tracker.altBuf.length > 5) tracker.altBuf.shift();
      const sortedAlt = tracker.altBuf.map(s => s.v).sort((a, b) => a - b);
      const medAlt = sortedAlt[Math.floor(sortedAlt.length / 2)];
      if (tracker.smoothAlt === null || tracker.smoothAlt === undefined) {
        tracker.smoothAlt = medAlt;
        tracker.anchorAlt = medAlt;
        tracker.maxAlt = medAlt;
        tracker.minAlt = medAlt;
        tracker.altJumpStreak = 0;
      } else if (Math.abs(medAlt - tracker.smoothAlt) >= 35) {
        // Avoid permanent 30m deadlock: confirm large true level shift over 3 consecutive fixes, then re-anchor without fake gain/loss
        tracker.altJumpStreak = (tracker.altJumpStreak || 0) + 1;
        if (tracker.altJumpStreak >= 3) {
          tracker.smoothAlt = medAlt;
          tracker.anchorAlt = medAlt;
          tracker.altJumpStreak = 0;
        }
      } else {
        tracker.altJumpStreak = 0;
        tracker.smoothAlt = tracker.smoothAlt * 0.75 + medAlt * 0.25;
      }
      hasFreshAlt = true;
    }
    const cleanAlt = (tracker.smoothAlt !== null && tracker.smoothAlt !== undefined)
      ? Math.round(tracker.smoothAlt * 10) / 10
      : null;

    // Skiing: Gondola / Ski-Lift Auto-Pause handling
    if (tracker.sportId === 'nordic_ski' && tracker.autoPause) {
      if (tracker.skiLiftPaused) {
        if (hasFreshAlt && (tracker.skiLiftPeakAlt === null || tracker.smoothAlt > tracker.skiLiftPeakAlt + 0.5)) {
          tracker.skiLiftPeakAlt = tracker.smoothAlt;
          tracker.skiLiftTopPt = [lat, lon];
          tracker.skiLiftPeakAt = now;
        }
        const dtLift = tracker.lastRawPt ? Math.max(0.5, (now - tracker.lastRawPt.t) / 1000) : 1;
        const stepLift = tracker.lastRawPt ? haversineMeters(tracker.lastRawPt.lat, tracker.lastRawPt.lon, lat, lon) : 0;
        const curSpd = (typeof speedMs === 'number' && speedMs >= 0 && Number.isFinite(speedMs)) ? speedMs : (stepLift / dtLift);
        const topRef = tracker.skiLiftTopPt || [lat, lon];
        const distFromTop = haversineMeters(topRef[0], topRef[1], lat, lon);
        const dropFromPeak = (tracker.skiLiftPeakAlt !== null && tracker.smoothAlt !== null) ? (tracker.skiLiftPeakAlt - tracker.smoothAlt) : 0;
        const resumeLift = (dropFromPeak >= 4.0 && (curSpd >= 1.0 || distFromTop >= 14)) ||
          ((now - (tracker.skiLiftPeakAt || now)) >= 10000 && distFromTop >= 28 && dropFromPeak >= -1.0 && curSpd >= 1.3);

        reconcileTrackerClock(now, true);
        tracker.lastRawPt = { lat, lon, t: now };
        tracker.lastDistAnchor = { lat, lon, t: now };

        if (!resumeLift) {
          if (now - (tracker.lastMapRedrawAt || 0) >= 3000 || !tracker.lastMapRedrawAt) {
            tracker.lastMapRedrawAt = now;
            const liveCanvas = document.getElementById('v3OutLiveCanvas');
            if (liveCanvas) {
              const mapPts = tracker.points.length ? tracker.points : [[lat, lon]];
              const livePos = getLiveTrackerLatLon() || [lat, lon];
              drawRouteCanvas(liveCanvas, mapPts, true, tracker.guideRoute?.points || null, {
                liveFollow: true,
                followZoom: 16,
                centerLatLon: livePos,
                markerLatLon: livePos,
                markerIcon: tracker.sportIcon || '⛷️',
                liveLiftTo: livePos,
                fitBoth: false
              });
            }
            if (liveBigMapState) redrawLiveBigMap();
          }
          updateTrackerDom();
          syncOutdoorLiveNotification(false);
          return;
        }

        // Mountain station exit -> resume active recording and tag straight air-line segment
        tracker.skiLiftPaused = false;
        tracker.autoPaused = false;
        tracker.autoPauseReason = '';
        tracker.anchorAlt = tracker.smoothAlt;
        tracker.skiLowAlt = tracker.smoothAlt;
        tracker.skiValleyAnchor = null;
        if (tracker.smoothAlt !== null) {
          if (tracker.maxAlt === null || tracker.smoothAlt > tracker.maxAlt) tracker.maxAlt = tracker.smoothAlt;
          if (tracker.minAlt === null || tracker.smoothAlt < tracker.minAlt) tracker.minAlt = tracker.smoothAlt;
        }
        tracker.speedWindow10 = [];
        tracker.speedWindow20 = [];
        tracker.liveSpeedWindow = [];
        tracker.avg10sSpeedMs = 0;
        tracker.avg20sSpeedMs = 0;
        tracker.smoothSpeedMs = 0;
        tracker.liveSpeedMs = 0;
        tracker.points.push([
          Math.round(lat * 1e6) / 1e6,
          Math.round(lon * 1e6) / 1e6,
          cleanAlt,
          Math.round(tracker.movingMs / 1000),
          'lift'
        ]);
        tracker.lastMapRedrawAt = now;
        const liveCanvas = document.getElementById('v3OutLiveCanvas');
        if (liveCanvas) {
          const livePos = getLiveTrackerLatLon() || [lat, lon];
          drawRouteCanvas(liveCanvas, tracker.points, true, tracker.guideRoute?.points || null, {
            liveFollow: true,
            followZoom: 16,
            centerLatLon: livePos,
            markerLatLon: livePos,
            markerIcon: tracker.sportIcon || '⛷️',
            fitBoth: false
          });
        }
        if (liveBigMapState) redrawLiveBigMap();
        updateTrackerDom();
        syncOutdoorLiveNotification(true);
        return;
      }

      if (hasFreshAlt && tracker.smoothAlt !== null) {
        if (tracker.skiLowAlt === null || tracker.skiLowAlt === undefined || tracker.smoothAlt <= tracker.skiLowAlt + 1.0) {
          if (tracker.skiLowAlt === null || tracker.skiLowAlt === undefined || tracker.smoothAlt < tracker.skiLowAlt) {
            tracker.skiLowAlt = tracker.smoothAlt;
          }
          tracker.skiValleyAnchor = {
            lat, lon,
            alt: cleanAlt,
            distM: tracker.distanceM,
            elevGainM: tracker.elevationGainM,
            ptsLen: tracker.points.length,
            t: now
          };
        } else if (tracker.smoothAlt - tracker.skiLowAlt >= 10.0) {
          // Climbed >= 10 m uphill -> Gondola / Ski-Lift detected! Roll back the 10 m entry climb & enable Auto-Pause
          const anc = tracker.skiValleyAnchor;
          if (anc) {
            tracker.distanceM = anc.distM;
            tracker.elevationGainM = anc.elevGainM;
            if (tracker.points.length > anc.ptsLen && anc.ptsLen >= 1) {
              tracker.points.length = anc.ptsLen;
            } else if (!tracker.points.length) {
              tracker.points.push([Math.round(anc.lat * 1e6) / 1e6, Math.round(anc.lon * 1e6) / 1e6, anc.alt, Math.round(tracker.movingMs / 1000)]);
            }
            const entryRollbackMs = Math.max(0, Math.min(tracker.movingMs, (tracker.lastTickAt || now) - anc.t));
            tracker.movingMs = Math.max(0, tracker.movingMs - entryRollbackMs);
            tracker.pausedMs = (tracker.pausedMs || 0) + entryRollbackMs;
          }
          reconcileTrackerClock(now, true);
          tracker.skiLiftPaused = true;
          tracker.skiLiftCount = (tracker.skiLiftCount || 0) + 1;
          tracker.skiLiftPeakAlt = tracker.smoothAlt;
          tracker.skiLiftTopPt = [lat, lon];
          tracker.skiLiftPeakAt = now;
          tracker.autoPaused = true;
          tracker.autoPauseReason = '🚡 Lift / Gondel – Auto-Pause';
          tracker.smoothSpeedMs = 0;
          tracker.avg10sSpeedMs = 0;
          tracker.avg20sSpeedMs = 0;
          tracker.liveSpeedMs = 0;
          tracker.speedWindow10 = [];
          tracker.speedWindow20 = [];
          tracker.liveSpeedWindow = [];
          tracker.lastRawPt = { lat, lon, t: now };
          tracker.lastDistAnchor = { lat, lon, t: now };
          updateTrackerDom();
          syncOutdoorLiveNotification(true);
          return;
        }
      }
    }

    const maxFootMs = sport.autoPauseMaxKmh ? (sport.autoPauseMaxKmh / 3.6) : (sport.maxSpeedMs * 1.35);

    if (tracker.lastDistAnchor && tracker.lastRawPt) {
      const dtRaw = Math.max(0.5, (now - tracker.lastRawPt.t) / 1000);
      const stepRaw = haversineMeters(tracker.lastRawPt.lat, tracker.lastRawPt.lon, lat, lon);
      const dtAnchor = Math.max(0.5, (now - tracker.lastDistAnchor.t) / 1000);
      const distFromAnchor = haversineMeters(tracker.lastDistAnchor.lat, tracker.lastDistAnchor.lon, lat, lon);
      const anchorSpeed = distFromAnchor / dtAnchor;
      const calcRawSpeed = stepRaw / dtRaw;
      const rawSpeed = (typeof speedMs === 'number' && speedMs >= 0 && Number.isFinite(speedMs)) ? speedMs : calcRawSpeed;

      // > 25 km/h Auto-Pause für Running/Walking/Nordic Walking bzw. unmögliche Auto-/Teleportsprünge
      const tooFastMoving = (anchorSpeed > maxFootMs && distFromAnchor > 18) ||
        (rawSpeed > maxFootMs * 1.15 && anchorSpeed > maxFootMs * 0.85 && distFromAnchor > 12);
      const giantUnplausibleJump = (distFromAnchor > 250 && anchorSpeed > maxFootMs) || anchorSpeed > Math.max(maxFootMs * 1.4, 42);

      if (tooFastMoving || giantUnplausibleJump) {
        tracker.autoPaused = true;
        tracker.autoPauseReason = sport.autoPauseMaxKmh
          ? `🚗 Über ${sport.autoPauseMaxKmh} km/h – Auto-Pause`
          : '⚠️ GPS-Sprung – Auto-Pause';
        tracker.smoothSpeedMs = 0;
        tracker.avg10sSpeedMs = 0;
        tracker.avg20sSpeedMs = 0;
        tracker.liveSpeedMs = 0;
        tracker.lowSpeedSince = now;
        reconcileTrackerClock(now, true);
        // Anker und Punkt nachführen, damit Auto-Fahrtstrecken später nicht als Einzelsprung addiert werden
        tracker.lastRawPt = { lat, lon, t: now };
        tracker.lastDistAnchor = { lat, lon, t: now };
        updateTrackerDom();
        return;
      }

      const validRawSpeed = Math.min(sport.maxSpeedMs, Math.max(0, rawSpeed));
      const hasDoppler = typeof speedMs === 'number' && speedMs >= 0 && Number.isFinite(speedMs);
      let safeStepDist = Math.min(stepRaw, sport.maxSpeedMs * dtRaw);
      if (hasDoppler && calcRawSpeed > Math.max(speedMs * 1.75 + 1.0, 3.0)) {
        safeStepDist = Math.min(safeStepDist, Math.max(speedMs * 1.25, 0.8) * dtRaw);
      }

      // 1) 10s-km/h-Schnitt (chord-bounded + Doppler median cap for Max km/h)
      tracker.speedWindow10 = tracker.speedWindow10 || [];
      tracker.speedWindow10.push({ t: now, distM: safeStepDist, lat, lon, dopplerMs: hasDoppler ? validRawSpeed : null });
      tracker.speedWindow10 = tracker.speedWindow10.filter(x => x.t >= now - 10500);
      const span10 = tracker.speedWindow10.length >= 2 ? (now - tracker.speedWindow10[0].t) / 1000 : dtRaw;
      const sumDist10 = tracker.speedWindow10.reduce((a, x) => a + x.distM, 0);
      const w0 = tracker.speedWindow10[0];
      const chord10 = tracker.speedWindow10.length >= 2 ? haversineMeters(w0.lat, w0.lon, lat, lon) : sumDist10;
      const effDist10 = Math.min(sumDist10, chord10 * 1.06);
      let raw10 = tracker.speedWindow10.length >= 2 ? (effDist10 / Math.max(3.5, span10)) : validRawSpeed;
      const dopplerSamples = tracker.speedWindow10.map(x => x.dopplerMs).filter(v => v !== null);
      if (dopplerSamples.length >= 3) {
        const sortedDop = dopplerSamples.slice().sort((a, b) => a - b);
        const medDop = sortedDop[Math.floor(sortedDop.length / 2)];
        if (raw10 > medDop * 1.12 + 0.5) {
          raw10 = Math.max(medDop * 1.06, (raw10 + medDop) * 0.5);
        }
      }
      const clamped10 = Math.min(sport.maxSpeedMs, Math.max(0, raw10));

      // 2) 20s-Pace-Schnitt (chord-bounded ruhig für Lauf-Pace & Ghost-Vergleich)
      tracker.speedWindow20 = tracker.speedWindow20 || [];
      tracker.speedWindow20.push({ t: now, distM: safeStepDist, lat, lon });
      tracker.speedWindow20 = tracker.speedWindow20.filter(x => x.t >= now - 20500);
      const span20 = tracker.speedWindow20.length >= 2 ? (now - tracker.speedWindow20[0].t) / 1000 : dtRaw;
      const sumDist20 = tracker.speedWindow20.reduce((a, x) => a + x.distM, 0);
      const w20_0 = tracker.speedWindow20[0];
      const chord20 = tracker.speedWindow20.length >= 2 ? haversineMeters(w20_0.lat, w20_0.lon, lat, lon) : sumDist20;
      const effDist20 = Math.min(sumDist20, chord20 * 1.10);
      const raw20 = tracker.speedWindow20.length >= 2 ? (effDist20 / Math.max(4.0, span20)) : clamped10;
      const clamped20 = Math.min(sport.maxSpeedMs, Math.max(0, raw20));

      // 3) 2-3s Live-km/h (ohne Einfluss auf Max km/h)
      tracker.liveSpeedWindow = tracker.liveSpeedWindow || [];
      tracker.liveSpeedWindow.push({ t: now, distM: safeStepDist });
      tracker.liveSpeedWindow = tracker.liveSpeedWindow.filter(x => x.t >= now - 3200);
      const liveSpanSec = tracker.liveSpeedWindow.length >= 2 ? Math.max(1.4, (now - tracker.liveSpeedWindow[0].t) / 1000) : dtRaw;
      const liveDist = tracker.liveSpeedWindow.reduce((a, x) => a + x.distM, 0);
      const gpsLiveCandidate = hasDoppler ? Math.min(sport.maxSpeedMs, speedMs) : (liveDist / liveSpanSec);
      const rawLiveBlend = tracker.liveSpeedWindow.length >= 2
        ? ((liveDist / liveSpanSec) * 0.55 + gpsLiveCandidate * 0.45)
        : gpsLiveCandidate;
      const clampedLive = Math.min(sport.maxSpeedMs, Math.max(0, rawLiveBlend));

      // Auto-Pause resume hysteresis (prevent stationary GPS jitter from flickering out of Auto-Pause)
      if (tracker.autoPause && tracker.autoPaused && !tracker.skiLiftPaused) {
        const resumeMs = Math.max(sport.autoPauseMs * 1.25, 0.85);
        if (clampedLive < resumeMs && distFromAnchor < 6.0) {
          reconcileTrackerClock(now, true);
          tracker.lastRawPt = { lat, lon, t: now };
          updateTrackerDom();
          return;
        }
      }

      // Stillstands-Auto-Pause erst nach 8s Startphase und >= 6s unter Schwellwert
      if (tracker.autoPause && (now - (tracker.startedAtMs || now)) > 8000 && clamped10 < sport.autoPauseMs && validRawSpeed < sport.autoPauseMs) {
        if (!tracker.lowSpeedSince) tracker.lowSpeedSince = now;
        if (now - tracker.lowSpeedSince >= 6000) {
          tracker.autoPaused = true;
          tracker.autoPauseReason = 'Stillstand – Auto-Pause';
          tracker.smoothSpeedMs = 0;
          tracker.avg10sSpeedMs = 0;
          tracker.avg20sSpeedMs = 0;
          tracker.liveSpeedMs = 0;
          reconcileTrackerClock(now);
          tracker.lastRawPt = { lat, lon, t: now };
          updateTrackerDom();
          return;
        }
      } else {
        tracker.lowSpeedSince = null;
      }

      // Aktive Zeit anhand echter Fix-Zeitstempel fortschreiben (auch wenn setInterval bei Display-Aus pausiert)
      reconcileTrackerClock(now);

      tracker.autoPaused = false;
      tracker.autoPauseReason = '';
      tracker.avg10sSpeedMs = tracker.avg10sSpeedMs > 0 ? (tracker.avg10sSpeedMs * 0.55 + clamped10 * 0.45) : clamped10;
      tracker.avg20sSpeedMs = tracker.avg20sSpeedMs > 0 ? (tracker.avg20sSpeedMs * 0.65 + clamped20 * 0.35) : clamped20;
      tracker.smoothSpeedMs = tracker.avg10sSpeedMs;
      tracker.liveSpeedMs = tracker.liveSpeedMs > 0 ? (tracker.liveSpeedMs * 0.45 + clampedLive * 0.55) : clampedLive;

      // Max km/h zählt ausschließlich über ein volles ~10s-Fenster (>= 4 Fixes, > 12s Laufzeit, Genauigkeit <= 18 m)
      if ((now - (tracker.startedAtMs || now)) >= 12000 && accM <= 18 && span10 >= 8.5 && tracker.speedWindow10.length >= 4 &&
          tracker.avg10sSpeedMs > tracker.maxSpeedMs && tracker.avg10sSpeedMs <= sport.maxSpeedMs) {
        tracker.maxSpeedMs = tracker.avg10sSpeedMs;
      }

      // WICHTIG: lastDistAnchor erst vorschieben, wenn echter Fortbewegungs-Schritt >= minStepM erreicht wurde!
      const minStepM = Math.max(3.5, Math.min(9.0, accM * 0.30));
      if (distFromAnchor >= minStepM) {
        const prevKm = Math.floor(tracker.distanceM / 1000);
        tracker.distanceM += distFromAnchor;
        tracker.lastDistAnchor = { lat, lon, t: now };
        const nextKm = Math.floor(tracker.distanceM / 1000);
        if (nextKm > prevKm && nextKm >= 1) {
          const prevSplitSec = tracker.splits.reduce((a, x) => a + x.sec, 0);
          const totalSec = Math.round(tracker.movingMs / 1000);
          const lapSec = Math.max(1, totalSec - prevSplitSec);
          tracker.splits.push({ km: nextKm, sec: lapSec, paceSec: lapSec });
          playGongCue('km');
          if (typeof toast === 'function') toast(`🏁 Kilometer ${nextKm} · ${fmtDur(lapSec)}/km`);
        }
      }
    } else {
      tracker.autoPaused = false;
      tracker.autoPauseReason = '';
      tracker.lastDistAnchor = { lat, lon, t: now };
      const initSp = (typeof speedMs === 'number' && speedMs > 0 && speedMs <= sport.maxSpeedMs) ? speedMs : 0;
      tracker.smoothSpeedMs = initSp;
      tracker.avg10sSpeedMs = initSp;
      tracker.avg20sSpeedMs = initSp;
      tracker.liveSpeedMs = initSp;
    }

    // Höhenmeter-Akkumulation mit 4.2m-Hysterese nur bei gültigem MSL-Fix außerhalb von Auto-Pause / Lift
    if (!tracker.autoPaused && !tracker.manualPaused && !tracker.skiLiftPaused && hasFreshAlt && tracker.smoothAlt !== null) {
      if (tracker.maxAlt === null || tracker.smoothAlt > tracker.maxAlt) tracker.maxAlt = tracker.smoothAlt;
      if (tracker.minAlt === null || tracker.smoothAlt < tracker.minAlt) tracker.minAlt = tracker.smoothAlt;
      if (tracker.anchorAlt === null || tracker.anchorAlt === undefined) tracker.anchorAlt = tracker.smoothAlt;
      const deltaAlt = tracker.smoothAlt - tracker.anchorAlt;
      if (deltaAlt >= 4.2) {
        tracker.elevationGainM += deltaAlt;
        tracker.anchorAlt = tracker.smoothAlt;
      } else if (deltaAlt <= -4.2) {
        tracker.elevationLossM += Math.abs(deltaAlt);
        tracker.anchorAlt = tracker.smoothAlt;
      }
    }

    tracker.lastRawPt = { lat, lon, t: now };
    if (tracker.guideRoute?.points?.length >= 2) {
      const offM = minDistToPolylineMeters(lat, lon, tracker.guideRoute.points);
      tracker.offRouteDistM = Math.round(offM);
      if (offM > 50 && !tracker.offRouteAlerted) {
        tracker.offRouteAlerted = true;
        playOffRouteAlert();
      } else if (offM < 35) {
        tracker.offRouteAlerted = false;
      }
    } else {
      tracker.offRouteDistM = 0;
    }
    const elapsedSec = Math.round(tracker.movingMs / 1000);
    const prevSaved = tracker.points[tracker.points.length - 1];
    const distFromSaved = prevSaved ? haversineMeters(prevSaved[0], prevSaved[1], lat, lon) : 999;
    const secFromSaved = prevSaved ? (elapsedSec - prevSaved[3]) : 999;
    if (!prevSaved || distFromSaved >= 5 || secFromSaved >= 5) {
      tracker.points.push([
        Math.round(lat * 1e6) / 1e6,
        Math.round(lon * 1e6) / 1e6,
        cleanAlt,
        elapsedSec
      ]);
      if (tracker.points.length > MAX_POINTS) {
        const thinned = [tracker.points[0]];
        for (let i = 1; i < tracker.points.length - 1; i++) {
          const keepLift = tracker.points[i][4] === 'lift' || tracker.points[i + 1]?.[4] === 'lift';
          if (keepLift || i % 2 === 1) thinned.push(tracker.points[i]);
        }
        thinned.push(tracker.points[tracker.points.length - 1]);
        tracker.points = thinned;
      }
    }
    if (now - (tracker.lastMapRedrawAt || 0) >= 3000 || !tracker.lastMapRedrawAt) {
      tracker.lastMapRedrawAt = now;
      const liveCanvas = document.getElementById('v3OutLiveCanvas');
      if (liveCanvas) {
        const mapPts = tracker.points.length ? tracker.points : [[lat, lon]];
        const livePos = getLiveTrackerLatLon() || [lat, lon];
        drawRouteCanvas(liveCanvas, mapPts, true, tracker.guideRoute?.points || null, {
          liveFollow: true,
          followZoom: tracker.sportId === 'cycle' ? 15 : 16,
          centerLatLon: livePos,
          markerLatLon: livePos,
          markerIcon: tracker.sportIcon || '🏃',
          liveLiftTo: tracker.skiLiftPaused ? livePos : null,
          fitBoth: false
        });
      }
      if (liveBigMapState) redrawLiveBigMap();
    }
    updateTrackerDom();
    syncOutdoorLiveNotification(false);
  }

  function syncOutdoorLiveNotification(force) {
    if (!tracker || typeof window.AndroidBridge?.updateOutdoorNotification !== 'function') return;
    const now = Date.now();
    if (!force && now - (tracker.lastNotifSyncAt || 0) < 1000) return;
    tracker.lastNotifSyncAt = now;
    try {
      const movingSec = Math.max(0, Math.floor((tracker.movingMs || 0) / 1000));
      const km = (tracker.distanceM || 0) / 1000;
      const isPaused = !!(tracker.manualPaused || tracker.autoPaused);
      const overallPace = fmtPace(km, movingSec);
      const liveKmh = (tracker.liveSpeedMs || tracker.smoothSpeedMs || 0) * 3.6;
      const avgKmh = movingSec > 5 ? (km * 3600) / movingSec : 0;
      const title = isPaused
        ? `⏸️ ${tracker.sportName} · ${km.toFixed(2)} km · ${fmtDur(movingSec)}`
        : `${tracker.sportIcon || '🏃'} ${tracker.sportName} · ${km.toFixed(2)} km · ${fmtDur(movingSec)}`;
      const metricPart = tracker.sportId === 'cycle'
        ? `Ø ${avgKmh.toFixed(1)} km/h · Akt. ${liveKmh.toFixed(1)} km/h`
        : `Pace ${overallPace} · ${liveKmh.toFixed(1)} km/h`;
      const body = `${metricPart} · Tippen für Live-Ansicht`;
      window.AndroidBridge.updateOutdoorNotification(title, body, movingSec, tracker.distanceM || 0, isPaused);
    } catch (_) {}
  }

  window.v3GetActiveOutdoorNotificationState = function () {
    if (!tracker) return null;
    const movingSec = Math.max(0, Math.floor((tracker.movingMs || 0) / 1000));
    const distanceKm = (tracker.distanceM || 0) / 1000;
    return {
      sportName: tracker.sportName,
      distanceKm,
      movingSec,
      paceText: fmtPace(distanceKm, movingSec),
      paused: !!(tracker.manualPaused || tracker.autoPaused)
    };
  };

  window.v3SetXcSkiStyle = function (style) {
    ensureOutdoorState();
    S.ui.outXcSkiStyle = style === 'skating' ? 'skating' : 'classic';
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3IsOutdoorTrackingLive = function () {
    return !!tracker;
  };

  window.v3OutdoorResumeActiveOrDraft = function () {
    if (tracker) {
      if (typeof v27CloseModal === 'function') v27CloseModal();
      renderTrackerShell();
      return;
    }
    const draft = loadDraft();
    if (draft) {
      if (typeof v27CloseModal === 'function') v27CloseModal();
      startTracker(draft);
      pollAndroidGps();
      return;
    }
    if (typeof go === 'function') go('today');
  };

  function startMetronomeLoop() {
    if (!tracker) return;
    stopMetronomeLoop();
    const state = { nextNoteTime: 0, step: 0, lastStyle: getBeatStyle() };
    tracker.metronomeTimer = setInterval(() => {
      const isIv = !!tracker?.intervals;
      const active = isIv ? !!tracker.intervals.metronomeOn : !!tracker?.freeBpmOn;
      if (!tracker || !active || tracker.manualPaused || tracker.autoPaused) {
        state.nextNoteTime = 0;
        return;
      }
      let bpm = 160;
      let isHigh = true;
      if (isIv) {
        const phases = tracker.intervalPhases || [];
        const cur = currentIntervalState(phases, tracker.movingMs / 1000);
        if (!cur || cur.finished) return;
        bpm = Math.max(40, Math.min(240, Number(cur.phase.bpm) || 160));
        isHigh = cur.phase.kind === 'high';
      } else {
        const defBpm = tracker.sportId === 'cycle' ? 86 : (tracker.sportId === 'walk' || tracker.sportId === 'nordic_walk') ? 116 : 162;
        bpm = Math.max(40, Math.min(240, (typeof S === 'object' && Number(S?.bpm)) || defBpm));
      }
      const ctx = ensureAudioCtx();
      if (!ctx) return;
      const style = getBeatStyle();
      if (style !== state.lastStyle) {
        state.lastStyle = style;
        state.step = 0;
        state.nextNoteTime = ctx.currentTime + 0.025;
      }
      if (!state.nextNoteTime || state.nextNoteTime < ctx.currentTime - 0.2) {
        state.nextNoteTime = ctx.currentTime + 0.025;
      }
      const stepSec = 60 / bpm / beatSubDivForStyle(style);
      while (state.nextNoteTime < ctx.currentTime + 0.10) {
        playBeatStep(style, state.step++, isHigh, state.nextNoteTime, bpm);
        state.nextNoteTime += stepSec;
      }
    }, 25);
  }

  function stopMetronomeLoop() {
    if (tracker?.metronomeTimer) {
      clearInterval(tracker.metronomeTimer);
      tracker.metronomeTimer = null;
    }
  }

  // ---- Letzte-8-Einheiten-Durchschnitt & Ghost-Pacer ----
  function getLast8SportStats(sportId, excludeId) {
    ensureOutdoorState();
    const list = (S.outdoorSessions || [])
      .filter(s => s.sportId === sportId && s.id !== excludeId && Number(s.distanceKm) >= 0.08 && Number(s.durationSec) >= 20)
      .sort((a, b) => String(b.startedAt || b.date).localeCompare(String(a.startedAt || a.date)))
      .slice(0, 8);
    if (!list.length) return null;
    const sumKm = list.reduce((a, x) => a + Number(x.distanceKm), 0);
    const sumSec = list.reduce((a, x) => a + Number(x.durationSec), 0);
    const avgKm = sumKm / list.length;
    const avgDurSec = Math.round(sumSec / list.length);
    const avgSpeedMs = sumSec > 0 ? (sumKm * 1000) / sumSec : 0;
    const avgSpeedKmh = avgSpeedMs * 3.6;
    return {
      count: list.length,
      sessions: list,
      avgKm,
      avgDurSec,
      avgSpeedMs,
      avgSpeedKmh,
      avgPaceStr: fmtPace(sumKm, sumSec)
    };
  }

  function unlockGhostTts() {
    try {
      if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined' || window._v3GhostTtsWarmed) return;
      window._v3GhostTtsWarmed = true;
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      u.lang = (typeof S === 'object' && S?.lang === 'en') ? 'en-US' : 'de-DE';
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function speakGhostCue(text) {
    if (!tracker || tracker.ghostVoiceOn === false) return;
    if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      const msg = String(text);
      const lang = (typeof S === 'object' && S?.lang === 'en') ? 'en-US' : 'de-DE';
      // Short delay prevents iOS Safari from swallowing utterances immediately after cancel().
      setTimeout(() => {
        try {
          const u = new SpeechSynthesisUtterance(msg);
          u.lang = lang;
          u.rate = 1.02;
          window.speechSynthesis.speak(u);
        } catch (_) {}
      }, 45);
    } catch (_) {}
  }

  function computeLiveGhostStatus() {
    if (!tracker) return { empty: true };
    const movingSec = Math.max(0, tracker.movingMs / 1000);
    const cur20Ms = (tracker.avg20sSpeedMs || 0) > 0.3
      ? tracker.avg20sSpeedMs
      : (movingSec >= 5 ? (tracker.distanceM / movingSec) : 0);

    if (tracker.ghost && Number(tracker.ghost.targetKm) > 0 && Number(tracker.ghost.targetSec) > 0) {
      const targetKm = Number(tracker.ghost.targetKm);
      const targetSec = Number(tracker.ghost.targetSec);
      const targetSpeedMs = (targetKm * 1000) / targetSec;
      const expectedDistM = targetSpeedMs * movingSec;
      const diffM = Math.round(tracker.distanceM - expectedDistM);
      const expectedTimeAtMyDist = targetSpeedMs > 0 ? (tracker.distanceM / targetSpeedMs) : 0;
      const diffSec = Math.round(expectedTimeAtMyDist - movingSec);
      const remM = Math.max(0, targetKm * 1000 - tracker.distanceM);
      const refSpeedMs = cur20Ms > 0.4 ? cur20Ms : targetSpeedMs;
      const remEstSec = refSpeedMs > 0.2 ? Math.round(remM / refSpeedMs) : 0;
      const projTotalSec = movingSec + remEstSec;
      const finishDeltaSec = Math.round(targetSec - projTotalSec);
      return {
        hasTarget: true,
        label: tracker.ghost.label || `${targetKm.toFixed(1)} km · ${fmtDur(targetSec)}`,
        targetKm,
        targetSec,
        diffSec,
        diffM,
        remKm: remM / 1000,
        remEstSec,
        finishDeltaSec
      };
    }

    const st8 = getLast8SportStats(tracker.sportId, tracker.id);
    if (!st8 || !(st8.avgSpeedMs > 0.2)) return { empty: true };
    const expectedDistM = st8.avgSpeedMs * movingSec;
    const diffM = Math.round(tracker.distanceM - expectedDistM);
    const diffSec = Math.round((tracker.distanceM / st8.avgSpeedMs) - movingSec);
    return {
      hasTarget: false,
      isAvg8: true,
      count: st8.count,
      avgPaceStr: st8.avgPaceStr,
      avgSpeedKmh: st8.avgSpeedKmh,
      diffSec,
      diffM
    };
  }

  function computeIntervalGhostStatus(ivState, movingSec) {
    if (!tracker || !ivState || ivState.finished || !ivState.phase || !(ivState.phase.targetSpeedMs > 0.2)) {
      return null;
    }
    const ph = ivState.phase;
    const startSec = Number.isFinite(tracker.intervalPhaseStartSec) ? tracker.intervalPhaseStartSec : ivState.phaseStartSec;
    const startDistM = Number.isFinite(tracker.intervalPhaseStartDistM) ? tracker.intervalPhaseStartDistM : tracker.distanceM;
    const phElapsedSec = Math.max(0, movingSec - startSec);
    if (phElapsedSec < 5) return { empty: true, targetLabel: ph.targetLabel };
    const actualDistM = Math.max(0, tracker.distanceM - startDistM);
    const expectedDistM = ph.targetSpeedMs * phElapsedSec;
    const diffM = Math.round(actualDistM - expectedDistM);
    const diffSec = Math.round((actualDistM / ph.targetSpeedMs) - phElapsedSec);
    return {
      empty: false,
      diffM,
      diffSec,
      targetLabel: ph.targetLabel
    };
  }

  function announceIntervalPhase(ivState) {
    if (!tracker || !ivState || tracker.ghostVoiceOn === false || !isOutdoorVoiceAllowed('interval')) return;
    const ph = ivState.phase;
    if (!ph) return;
    const isEn = typeof S === 'object' && S?.lang === 'en';
    let msg = '';
    if (ivState.finished) {
      msg = isEn ? 'Interval workout complete.' : 'Intervall Training abgeschlossen.';
    } else if (ph.kind === 'warmup') {
      msg = isEn ? 'Warm up start, easy pace.' : 'Aufwärmen Start – locker einlaufen.';
    } else if (ph.kind === 'cooldown') {
      msg = isEn ? 'Cool down, easy pace.' : 'Auslaufen – locker auslaufen.';
    } else if (ph.kind === 'high') {
      const roundWord = ph.round ? (isEn ? ` ${ph.round}` : ` ${ph.round}`) : '';
      if (ph.targetSpeech) {
        msg = isEn ? `Interval${roundWord} start, target ${ph.targetLabel}.` : `Intervall${roundWord} Start – ${ph.targetSpeech}.`;
      } else {
        msg = isEn ? `Interval${roundWord} start, fast pace.` : `Intervall${roundWord} Start – Tempo.`;
      }
    } else {
      msg = isEn
        ? (ph.isCycle ? 'Interval recovery, easy spin.' : 'Interval rest, easy jog.')
        : (ph.isCycle ? 'Intervall Pause – locker fahren.' : 'Intervall Pause – locker laufen.');
    }
    if (msg) speakGhostCue(msg);
  }

  function maybeAnnounceIntervalGhost(ivState, movingSec) {
    if (!tracker || !ivState || ivState.finished || tracker.manualPaused || tracker.autoPaused) return;
    if (tracker.ghostVoiceOn === false || !isOutdoorVoiceAllowed('interval')) return;
    const ph = ivState.phase;
    if (!ph || ph.kind !== 'high' || !(ph.targetSpeedMs > 0.2) || ph.durSec < 45) return;
    const minElapsed = Math.max(20, Math.round(ph.durSec * 0.45));
    if (ivState.elapsedSec < minElapsed || ivState.remainingSec < 12) return;
    const now = Date.now();
    if (tracker.lastIvPaceSpokenAt && (now - tracker.lastIvPaceSpokenAt < 45000)) return;
    const ivG = computeIntervalGhostStatus(ivState, movingSec);
    if (!ivG || ivG.empty) return;
    tracker.lastIvPaceSpokenAt = now;
    const isEn = typeof S === 'object' && S?.lang === 'en';
    const absSec = Math.abs(ivG.diffSec);
    let msg = '';
    if (absSec <= 3) {
      msg = isEn ? 'Pace is on target.' : 'Tempo passt.';
    } else if (ivG.diffSec > 3) {
      msg = isEn
        ? `Ease up slightly, ${absSec} ${absSec === 1 ? 'second' : 'seconds'} ahead.`
        : `Etwas langsamer – ${absSec} ${absSec === 1 ? 'Sekunde' : 'Sekunden'} vorne.`;
    } else {
      msg = isEn
        ? `Pick it up, ${absSec} ${absSec === 1 ? 'second' : 'seconds'} behind.`
        : `Etwas schneller – ${absSec} ${absSec === 1 ? 'Sekunde' : 'Sekunden'} hinten.`;
    }
    if (msg) speakGhostCue(msg);
  }

  function maybeAnnounceGhost() {
    if (!tracker || tracker.intervalPhases || tracker.manualPaused || tracker.autoPaused || tracker.ghostVoiceOn === false || !isOutdoorVoiceAllowed('ghost')) return;
    const movingSec = tracker.movingMs / 1000;
    if (movingSec < 25 || tracker.distanceM < 120) return;
    const g = computeLiveGhostStatus();
    if (!g || g.empty) return;

    const stepM = tracker.sportId === 'cycle' ? 2000 : 1000;
    const curBucket = Math.floor(tracker.distanceM / stepM);
    const leadZone = g.diffSec > 10 ? 'ahead' : g.diffSec < -10 ? 'behind' : 'even';
    const now = Date.now();
    const bucketReached = curBucket >= 1 && curBucket > (tracker.lastGhostBucket || 0);
    const leadChanged = tracker.lastGhostLeadZone !== null && leadZone !== tracker.lastGhostLeadZone && (now - (tracker.lastGhostSpokenAt || 0) >= 60000);
    if (tracker.lastGhostLeadZone === null) tracker.lastGhostLeadZone = leadZone;
    if (!bucketReached && !leadChanged) return;

    tracker.lastGhostBucket = Math.max(tracker.lastGhostBucket || 0, curBucket);
    tracker.lastGhostLeadZone = leadZone;
    tracker.lastGhostSpokenAt = now;

    const isEn = typeof S === 'object' && S?.lang === 'en';
    const absSec = Math.abs(g.diffSec);
    let msg = '';
    if (absSec <= 10) {
      msg = isEn ? 'You are even.' : 'Du bist gleich auf.';
    } else {
      const mins = Math.round(absSec / 60);
      const timeTxt = absSec >= 60
        ? `${mins} ${isEn ? (mins === 1 ? 'minute' : 'minutes') : (mins === 1 ? 'Minute' : 'Minuten')}`
        : `${absSec} ${isEn ? (absSec === 1 ? 'second' : 'seconds') : (absSec === 1 ? 'Sekunde' : 'Sekunden')}`;
      msg = isEn
        ? (g.diffSec > 0 ? `You are ${timeTxt} ahead.` : `You are ${timeTxt} behind.`)
        : (g.diffSec > 0 ? `Du bist ${timeTxt} vorne.` : `Du bist ${timeTxt} hinten.`);
    }
    if (g.hasTarget && g.remKm > 0.05 && tracker.distanceM >= 250 && Math.abs(g.finishDeltaSec) >= 30) {
      const mins = Math.max(1, Math.round(Math.abs(g.finishDeltaSec) / 60));
      const minWord = isEn ? (mins === 1 ? 'minute' : 'minutes') : (mins === 1 ? 'Minute' : 'Minuten');
      msg += isEn
        ? ` Projected finish ${mins} ${minWord} ${g.finishDeltaSec > 0 ? 'faster' : 'slower'}.`
        : ` Du bist in ${mins} ${minWord} ${g.finishDeltaSec > 0 ? 'schneller' : 'später'} im Ziel.`;
    }
    speakGhostCue(msg);
  }

  window.v3OutdoorToggleGhostVoice = function () {
    if (!tracker) return;
    tracker.ghostVoiceOn = tracker.ghostVoiceOn === false;
    if (tracker.ghostVoiceOn) unlockGhostTts();
    else try { window.speechSynthesis?.cancel?.(); } catch (_) {}
    updateTrackerDom();
  }

  window.v3OutdoorUpdateGhostPreview = function (sportId) {
    const km = Math.max(0.1, Number(document.getElementById('v3GhostKm')?.value) || 0);
    const sec = parseDurToSec(document.getElementById('v3GhostTime')?.value, 0);
    const el = document.getElementById('v3GhostPreview');
    if (!el) return;
    const isEn = typeof S === 'object' && S?.lang === 'en';
    if (km > 0 && sec > 0) {
      const sp = km / (sec / 3600);
      el.textContent = `${isEn ? 'Target pace' : 'Ziel-Tempo'}: ${fmtPaceFromSpeed(sp)} · ${sp.toFixed(1)} km/h`;
    } else {
      el.textContent = isEn ? 'Enter distance & time as MM:SS.' : 'Bitte Distanz & Zeit im Format MM:SS eingeben.';
    }
  };

  window.v3OutdoorPickGhostSession = function (kmVal, secVal, labelTxt) {
    const kmEl = document.getElementById('v3GhostKm');
    const tEl = document.getElementById('v3GhostTime');
    const lblEl = document.getElementById('v3GhostLabel');
    if (kmEl) kmEl.value = Number(kmVal).toFixed(2);
    if (tEl) tEl.value = fmtDur(secVal);
    if (lblEl) lblEl.value = labelTxt || '';
    v3OutdoorUpdateGhostPreview();
  };

  window.v3OutdoorApplyGhost = function (sportId, inActiveTracker, clearToAvg8) {
    const voiceOn = document.getElementById('v3GhostVoice')?.checked !== false;
    if (voiceOn) unlockGhostTts();
    let ghostCfg = null;
    if (!clearToAvg8) {
      const targetKm = Math.max(0.1, Number(document.getElementById('v3GhostKm')?.value) || 0);
      const targetSec = Math.max(15, parseDurToSec(document.getElementById('v3GhostTime')?.value, 0));
      const customLbl = String(document.getElementById('v3GhostLabel')?.value || '').trim();
      ghostCfg = {
        mode: customLbl ? 'session' : 'target',
        targetKm: Math.round(targetKm * 100) / 100,
        targetSec,
        label: customLbl || `${targetKm.toFixed(1)} km · ${fmtDur(targetSec)}`
      };
    }
    const isEn = typeof S === 'object' && S?.lang === 'en';
    v27CloseModal();
    if (preStartState && !inActiveTracker) {
      preStartState.opts.ghost = ghostCfg;
      preStartState.opts.ghostVoiceOn = voiceOn;
      preStartState.paused = false;
      renderPreStartOverlay();
      if (typeof toast === 'function') toast(ghostCfg ? (isEn ? `Ghost set: ${ghostCfg.label}` : `Ghost gesetzt: ${ghostCfg.label}`) : (isEn ? 'Ghost set to avg last 8' : 'Ghost auf Ø letzte 8 gesetzt'));
      return;
    }
    if (inActiveTracker && tracker) {
      tracker.ghost = ghostCfg;
      tracker.ghostVoiceOn = voiceOn;
      tracker.lastGhostLeadZone = null;
      saveDraft();
      updateTrackerDom();
      if (typeof toast === 'function') toast(ghostCfg ? (isEn ? `Ghost active: ${ghostCfg.label}` : `Ghost aktiv: ${ghostCfg.label}`) : (isEn ? 'Ghost set to avg last 8' : 'Ghost auf Ø letzte 8 gesetzt'));
      return;
    }
    v3OutdoorStartSport(sportId, null, null, '', { ghost: ghostCfg, ghostVoiceOn: voiceOn });
  };

  window.v3OutdoorOpenGhostModal = function (sportId, inActiveTracker) {
    ensureOutdoorState();
    const sport = findSport(sportId || tracker?.sportId || 'run');
    const st8 = getLast8SportStats(sport.id, tracker?.id);
    const isPreStart = !!preStartState && !inActiveTracker;
    const curG = inActiveTracker ? tracker?.ghost : (isPreStart ? preStartState.opts?.ghost : null);
    const defKm = curG?.targetKm ? Number(curG.targetKm).toFixed(2) : (st8 ? st8.avgKm.toFixed(2) : (sport.id === 'cycle' ? '20.00' : '5.00'));
    const defSec = curG?.targetSec ? curG.targetSec : (st8 ? st8.avgDurSec : (sport.id === 'cycle' ? 3000 : 1800));
    const voiceChecked = inActiveTracker && tracker
      ? (tracker.ghostVoiceOn !== false)
      : (isPreStart && preStartState.opts.ghostVoiceOn !== undefined
          ? !!preStartState.opts.ghostVoiceOn
          : (S?.ui?.outdoorAudioEnabled !== false && S?.ui?.outdoorGhostVoice !== false));

    const isEn = typeof S === 'object' && S?.lang === 'en';
    v27Modal(`
      <h2>${SHADOW_ICON_SVG}${esc(sport.name)} · Ghost-Pacer</h2>
      <p class="mu" style="margin-top:0">${isEn ? 'Race live against your target time, one of your last 8 sessions, or automatically your rolling average.' : 'Vergleiche dich live mit deiner Zielzeit, einer der letzten 8 Einheiten oder automatisch dem Ø der letzten 8.'}</p>
      <div class="v3-form-grid-2" style="margin-bottom:6px">
        <label>${isEn ? 'Target distance · km' : 'Zieldistanz · km'}<input id="v3GhostKm" type="number" step="0.05" min="0.1" value="${defKm}" oninput="v3OutdoorUpdateGhostPreview('${esc(sport.id)}')"></label>
        <label>${isEn ? 'Target time · MM:SS' : 'Zielzeit · MM:SS'}<input id="v3GhostTime" value="${fmtDur(defSec)}" placeholder="28:00" oninput="v3OutdoorUpdateGhostPreview('${esc(sport.id)}')"></label>
      </div>
      <input id="v3GhostLabel" type="hidden" value="${esc(curG?.label || '')}">
      <div id="v3GhostPreview" class="pill" style="margin-bottom:8px;background:var(--ac2)"></div>
      ${st8 ? `
        <div style="margin:8px 0">
          <div class="mu" style="font-size:12px;margin-bottom:4px">${isEn ? `Tap one of your last ${st8.count} sessions · Ø ${st8.avgKm.toFixed(2)} km · ${st8.avgPaceStr}:` : `Letzte ${st8.count} Einheiten antippen · Ø ${st8.avgKm.toFixed(2)} km · ${st8.avgPaceStr}:`}</div>
          <div style="max-height:160px;overflow:auto;border:1px solid var(--bd);border-radius:10px;padding:4px 8px">
            ${st8.sessions.map(s => `
              <div class="settingsRow" style="padding:5px 0;border-bottom:1px solid var(--bd);cursor:pointer;font-size:12px"
                onclick="v3OutdoorPickGhostSession(${Number(s.distanceKm)},${Number(s.durationSec)},'${esc(s.date)} (${Number(s.distanceKm).toFixed(2)} km)')">
                <span><b>${esc(s.date)}</b> · ${Number(s.distanceKm).toFixed(2)} km</span>
                <span>${fmtDur(s.durationSec)} (${fmtPace(s.distanceKm, s.durationSec)})</span>
              </div>`).join('')}
          </div>
        </div>` : `<p class="mu" style="font-size:12px">${isEn ? 'No previous sessions yet — just enter distance & target time above.' : 'Noch keine früheren Einheiten dieser Sportart — trage oben einfach Distanz & Zielzeit ein.'}</p>`}
      <label class="r" style="align-items:center;gap:8px;margin:8px 0">
        <input id="v3GhostVoice" type="checkbox" ${voiceChecked ? 'checked' : ''} style="width:auto">
        <span>🔊 ${isEn ? 'Voice cues · ahead/behind & finish forecast' : 'Sprachansagen · vorne/hinten & Prognose'}</span>
      </label>
      <div class="r" style="gap:8px;margin-top:10px;flex-wrap:wrap">
        <button type="button" class="b" style="flex:1" onclick="v3OutdoorApplyGhost('${esc(sport.id)}',${!!inActiveTracker},false)">${inActiveTracker ? (isEn ? '✓ Set Ghost' : '✓ Ghost setzen') : isPreStart ? (isEn ? '✓ Use Ghost' : '✓ Ghost übernehmen') : (isEn ? '▶ Start with Ghost' : '▶ Mit Ghost starten')}</button>
        ${st8 ? `<button type="button" class="chip" onclick="v3OutdoorApplyGhost('${esc(sport.id)}',${!!inActiveTracker},true)">${isEn ? `Avg last ${st8.count}` : `Ø letzte ${st8.count}`}</button>` : ''}
        ${isPreStart ? `<button type="button" class="chip" onclick="v3OutdoorResumeCountdownFromGhost()">${isEn ? 'Cancel' : 'Abbrechen'}</button>` : ''}
      </div>
    `, true);
    const ov = document.getElementById('v27Overlay');
    if (ov) ov.style.zIndex = '10010';
    v3OutdoorUpdateGhostPreview(sport.id);
  };

  const OUTDOOR_LIVE_FIELDS = [
    { id: 'dist', label: 'Distanz (km)', defaultOn: true, defaultWide: false, footOnly: false },
    { id: 'time', label: 'Aktive Zeit & Pause', defaultOn: true, defaultWide: false, footOnly: false },
    { id: 'pace', label: 'Pace & 20s-Schnitt', defaultOn: true, defaultWide: false, footOnly: false },
    { id: 'speed', label: 'km/h (10s & Max)', defaultOn: true, defaultWide: false, footOnly: false },
    { id: 'steps', label: 'Schritte & Schrittlänge', defaultOn: true, defaultWide: false, footOnly: true },
    { id: 'ghost', label: 'Ghost-Vergleich', defaultOn: true, defaultWide: false, footOnly: false },
    { id: 'elev', label: 'Höhenmeter', defaultOn: false, defaultWide: false, footOnly: false },
    { id: 'cadence', label: 'Schritte/Min & Bodenkontakt', defaultOn: false, defaultWide: false, footOnly: true },
    { id: 'kcal', label: 'Kalorien (kcal)', defaultOn: false, defaultWide: false, footOnly: false }
  ];

  function getOutdoorLiveLayout() {
    ensureOutdoorState();
    const validIds = new Set(OUTDOOR_LIVE_FIELDS.map(f => f.id));
    const saved = Array.isArray(S?.ui?.outdoorLiveLayout) ? S.ui.outdoorLiveLayout : [];
    const seen = new Set();
    const list = [];
    saved.forEach(item => {
      if (item && validIds.has(item.id) && !seen.has(item.id)) {
        seen.add(item.id);
        list.push({ id: item.id, on: item.on !== false, wide: !!item.wide });
      }
    });
    OUTDOOR_LIVE_FIELDS.forEach(f => {
      if (!seen.has(f.id)) {
        seen.add(f.id);
        list.push({ id: f.id, on: f.defaultOn, wide: f.defaultWide });
      }
    });
    if (S?.ui) S.ui.outdoorLiveLayout = list;
    return list;
  }

  function renderLiveFieldsModalInner() {
    const layout = getOutdoorLiveLayout();
    const fieldMap = new Map(OUTDOOR_LIVE_FIELDS.map(f => [f.id, f]));
    return `
      <div class="v27Modal" style="max-width:440px" onclick="event.stopPropagation()">
        <h2>⚙️ Live-Anzeige anpassen</h2>
        <p class="mu" style="margin-top:0;font-size:12px">Wähle sichtbare Felder, Reihenfolge und mit <b>2×</b> eine größere Darstellung über zwei Spalten.</p>
        <div style="max-height:54vh;overflow:auto;margin:8px 0">
          ${layout.map((item, idx) => {
            const meta = fieldMap.get(item.id);
            if (!meta) return '';
            return `
              <div class="settingsRow" style="padding:7px 0;border-bottom:1px solid var(--bd);gap:6px">
                <label style="flex:1;display:flex;align-items:center;gap:8px;cursor:pointer;margin:0">
                  <input type="checkbox" ${item.on ? 'checked' : ''} onchange="v3OutdoorToggleLiveField('${item.id}',this.checked)">
                  <span>${esc(meta.label)}</span>
                </label>
                <button type="button" class="chip ${item.wide ? 'on' : ''}" style="padding:3px 8px;font-size:11px" onclick="v3OutdoorToggleLiveFieldWide('${item.id}')" title="Über 2 Felder groß darstellen">2×</button>
                <button type="button" class="chip" style="padding:3px 7px;font-size:11px" ${idx === 0 ? 'disabled style="opacity:.35"' : ''} onclick="v3OutdoorMoveLiveField('${item.id}',-1)">↑</button>
                <button type="button" class="chip" style="padding:3px 7px;font-size:11px" ${idx === layout.length - 1 ? 'disabled style="opacity:.35"' : ''} onclick="v3OutdoorMoveLiveField('${item.id}',1)">↓</button>
              </div>`;
          }).join('')}
        </div>
        <div class="r" style="gap:8px;margin-top:10px">
          <button type="button" class="chip" onclick="v3OutdoorResetLiveFields()">↺ Standard</button>
          <button type="button" class="b" style="flex:1" onclick="document.getElementById('v3OutFieldsOverlay').style.display='none'">✓ Fertig</button>
        </div>
      </div>`;
  }

  window.v3OutdoorOpenLiveFieldsModal = function () {
    let ov = document.getElementById('v3OutFieldsOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v3OutFieldsOverlay';
      ov.style.cssText = 'position:fixed;inset:0;z-index:10025;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:16px';
      ov.onclick = ev => { if (ev.target === ov) ov.style.display = 'none'; };
      document.body.appendChild(ov);
    }
    ov.innerHTML = renderLiveFieldsModalInner();
    ov.style.display = 'flex';
  };

  function refreshLiveFieldsUi() {
    const ov = document.getElementById('v3OutFieldsOverlay');
    if (ov && ov.style.display !== 'none') ov.innerHTML = renderLiveFieldsModalInner();
    if (typeof save === 'function') save();
    updateTrackerDom();
  }

  window.v3OutdoorToggleLiveField = function (id, checked) {
    const layout = getOutdoorLiveLayout();
    const item = layout.find(x => x.id === id);
    if (!item) return;
    item.on = !!checked;
    refreshLiveFieldsUi();
  };

  window.v3OutdoorToggleLiveFieldWide = function (id) {
    const layout = getOutdoorLiveLayout();
    const item = layout.find(x => x.id === id);
    if (!item) return;
    item.wide = !item.wide;
    refreshLiveFieldsUi();
  };

  window.v3OutdoorMoveLiveField = function (id, delta) {
    const layout = getOutdoorLiveLayout();
    const idx = layout.findIndex(x => x.id === id);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= layout.length) return;
    [layout[idx], layout[nextIdx]] = [layout[nextIdx], layout[idx]];
    refreshLiveFieldsUi();
  };

  window.v3OutdoorResetLiveFields = function () {
    if (S?.ui) delete S.ui.outdoorLiveLayout;
    getOutdoorLiveLayout();
    refreshLiveFieldsUi();
  };

  function updateTrackerDom() {
    if (!tracker) return;
    if (tracker.dimMode) {
      const movingSecAod = Math.round(tracker.movingMs / 1000);
      const kmAod = tracker.distanceM / 1000;
      const pace20sMsAod = (tracker.avg20sSpeedMs || tracker.smoothSpeedMs || 0) * 3.6;
      const liveKmhAod = (tracker.liveSpeedMs || tracker.avg10sSpeedMs || 0) * 3.6;
      const paceStrAod = tracker.sportId === 'cycle'
        ? `${((tracker.avg10sSpeedMs || tracker.smoothSpeedMs || 0) * 3.6 || liveKmhAod).toFixed(1)} km/h`
        : (pace20sMsAod > 0.5 ? fmtPaceFromSpeed(pace20sMsAod) : fmtPace(kmAod, movingSecAod));
      const ivAod = tracker.intervalPhases ? currentIntervalState(tracker.intervalPhases, movingSecAod) : null;
      const statusAod = tracker.manualPaused ? 'Pausiert' : (tracker.autoPaused ? 'Auto-Pause' : 'Läuft');
      const mEl = document.getElementById('v3AodMeta');
      const tEl = document.getElementById('v3AodTime');
      const dEl = document.getElementById('v3AodDist');
      const pEl = document.getElementById('v3AodPace');
      const ivEl = document.getElementById('v3AodIv');
      const wEl = document.getElementById('v3OutAodWrap');
      if (mEl) mEl.textContent = `${tracker.sportName} · ${statusAod}`;
      if (tEl) tEl.textContent = fmtDur(movingSecAod);
      if (dEl) dEl.textContent = `${kmAod.toFixed(2)} km`;
      if (pEl) pEl.textContent = paceStrAod === '–' ? '--:-- /km' : paceStrAod;
      if (ivEl) {
        if (ivAod && !ivAod.finished && ivAod.phase) {
          ivEl.style.display = 'block';
          ivEl.textContent = `${ivAod.phase.label} · noch ${fmtDur(ivAod.remSec)}`;
        } else {
          ivEl.style.display = 'none';
        }
      }
      if (wEl) {
        const shifts = [[-5, -4], [0, -6], [5, -4], [6, 2], [4, 6], [0, 6], [-5, 4], [-6, 0]];
        const [sx, sy] = shifts[Math.floor(Date.now() / 60000) % shifts.length];
        wEl.style.transform = `translate(${sx}px, ${sy}px)`;
      }
      return;
    }
    const el = document.getElementById('v3OutLiveBody');
    if (!el) return;
    const sport = findSport(tracker.sportId, tracker.sportName);
    const movingSec = Math.round(tracker.movingMs / 1000);
    const pausedSec = Math.round((tracker.pausedMs || 0) / 1000);
    const km = tracker.distanceM / 1000;
    const kmh10s = (tracker.avg10sSpeedMs || tracker.smoothSpeedMs || 0) * 3.6;
    const pace20sMs = (tracker.avg20sSpeedMs || tracker.smoothSpeedMs || 0) * 3.6;
    const pace20s = fmtPaceFromSpeed(pace20sMs);
    const overallPace = fmtPace(km, movingSec);
    const liveKmh = (tracker.liveSpeedMs || tracker.avg10sSpeedMs || 0) * 3.6;
    const maxKmh = tracker.maxSpeedMs * 3.6;
    const kcal = estimateCalories(tracker.sportId, movingSec, km, tracker.elevationGainM);
    const spm = currentCadenceSpm();
    const strideM = (tracker.steps >= 15 && tracker.distanceM >= 20)
      ? Math.max(0.30, Math.min(2.20, tracker.distanceM / tracker.steps))
      : null;
    const g = computeLiveGhostStatus();
    const ivState = tracker.intervalPhases ? currentIntervalState(tracker.intervalPhases, movingSec) : null;
    const ivGhost = computeIntervalGhostStatus(ivState, movingSec);

    let ivBanner = '';
    if (ivState) {
      const ph = ivState.phase;
      const phPct = Math.max(0, Math.min(100, Math.round((ivState.elapsedSec / Math.max(1, ph.durSec)) * 100)));
      let ivGhostHtml = '';
      if (ph.targetLabel) {
        const curLabel = tracker.sportId === 'cycle'
          ? `${(kmh10s || liveKmh).toFixed(1)} km/h`
          : (pace20s !== '–' ? pace20s : fmtPaceFromSpeed(liveKmh));
        let deltaHtml = '';
        if (ivGhost && !ivGhost.empty) {
          const signT = ivGhost.diffSec >= 0 ? '+' : '−';
          const signM = ivGhost.diffM >= 0 ? '+' : '';
          const col = ivGhost.diffSec >= -2 ? '#dcfce7' : '#fee2e2';
          deltaHtml = ` · <b style="color:${col}">${SHADOW_ICON_SVG}${signT}${Math.abs(ivGhost.diffSec)} s (${signM}${ivGhost.diffM} m)</b>`;
        }
        ivGhostHtml = `<div style="font-size:11px;margin-top:3px;opacity:.96">Ziel ${esc(ph.targetLabel)} · Akt. ${esc(curLabel)}${deltaHtml}</div>`;
      }
      ivBanner = `
        <div class="v3-out-phase-banner" style="background:${ph.color};flex-direction:column;align-items:stretch;gap:6px">
          <div class="r" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:nowrap">
            <div style="min-width:0;flex:1">
              <div style="font-size:11px;opacity:.9">${tracker.sportId === 'cycle' ? 'Rad-Intervall' : 'Lauf-Intervall'} · ${tracker.intervals.metronomeOn ? `🥁 ${ph.bpm} BPM (${getBeatStyle() === 'dnb' ? 'DnB' : getBeatStyle() === 'rock' ? 'Rock' : getBeatStyle() === 'sax' ? 'Sax' : 'Klick'})` : 'Beat aus'}</div>
              <div style="font-size:18px;font-weight:800">${esc(ph.label)}</div>
              ${ivGhostHtml}
              ${ivState.nextPhase ? `<div style="font-size:11px;opacity:.88">Danach: ${esc(ivState.nextPhase.label)}${ivState.nextPhase.targetLabel ? ` (${esc(ivState.nextPhase.targetLabel)})` : ''}</div>` : ''}
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div style="font-size:24px;font-weight:800;font-variant-numeric:tabular-nums">${ivState.finished ? '✓' : fmtDur(ivState.remainingSec)}</div>
              <button type="button" class="chip" style="background:rgba(255,255,255,.22);color:#fff;border-color:rgba(255,255,255,.35)" onclick="v3OutdoorToggleMetronome()">${tracker.intervals.metronomeOn ? '🔇 BPM' : '🥁 BPM'}</button>
            </div>
          </div>
          <div style="height:5px;border-radius:999px;background:rgba(255,255,255,.25);overflow:hidden"><div style="height:100%;width:${phPct}%;background:#fff;transition:width .4s linear"></div></div>
        </div>`;
    }

    const doneSplitsSec = tracker.splits.reduce((a, x) => a + x.sec, 0);
    const curKmProgressM = Math.round(tracker.distanceM % 1000);
    const curSplitSec = Math.max(0, movingSec - doneSplitsSec);

    let ghostValHtml = `${SHADOW_ICON_SVG}–`;
    let ghostLblHtml = 'Ghost-Ziel wählen';
    if (tracker.intervalPhases && ivState) {
      if (ivGhost && !ivGhost.empty) {
        const absSec = Math.abs(ivGhost.diffSec);
        const sign = ivGhost.diffSec > 0 ? '+' : ivGhost.diffSec < 0 ? '−' : '±';
        const timeDelta = absSec >= 60 ? `${sign}${fmtDur(absSec)}` : `${sign}${absSec} s`;
        const mDelta = `${ivGhost.diffM >= 0 ? '+' : ''}${ivGhost.diffM} m`;
        ghostValHtml = `<span style="color:${ivGhost.diffSec >= -2 ? 'var(--ok)' : 'var(--mc)'}">${timeDelta}</span>`;
        ghostLblHtml = `${SHADOW_ICON_SVG}Intervall ${mDelta} · Ziel ${ivGhost.targetLabel}`;
      } else {
        ghostLblHtml = `${SHADOW_ICON_SVG}Intervall${ivState.phase?.targetLabel ? ` · ${ivState.phase.targetLabel}` : ''}`;
      }
    } else if (!g.empty) {
      const absSec = Math.abs(g.diffSec);
      const sign = g.diffSec > 0 ? '+' : g.diffSec < 0 ? '−' : '±';
      const timeDelta = absSec >= 60 ? `${sign}${fmtDur(absSec)}` : `${sign}${absSec} s`;
      const mDelta = `${g.diffM >= 0 ? '+' : ''}${g.diffM} m`;
      ghostValHtml = `<span style="color:${g.diffSec >= 0 ? 'var(--ok)' : 'var(--mc)'}">${timeDelta}</span>`;
      ghostLblHtml = g.hasTarget
        ? `${SHADOW_ICON_SVG}${mDelta} · Rest ${g.remKm.toFixed(2)} km (~${fmtDur(g.remEstSec)})`
        : `${SHADOW_ICON_SVG}${mDelta} vs. Ø ${g.count} (${g.avgPaceStr})`;
    }

    const kpiRenderers = {
      dist: wide => `<div class="v3-out-kpi${wide}"><div class="v3-out-kpi-val">${km.toFixed(2)} <small style="font-size:.55em;font-weight:700">km</small></div><div class="v3-out-kpi-lbl">Split ${curKmProgressM} m · ${fmtDur(curSplitSec)}</div></div>`,
      time: wide => `<div class="v3-out-kpi${wide}"><div class="v3-out-kpi-val">${fmtDur(movingSec)}</div><div class="v3-out-kpi-lbl">Aktive Zeit · Pause ${fmtDur(pausedSec)}</div></div>`,
      pace: wide => `<div class="v3-out-kpi${wide}"><div class="v3-out-kpi-val">${overallPace}</div><div class="v3-out-kpi-lbl">20s-Schnitt ${pace20s}</div></div>`,
      speed: wide => `<div class="v3-out-kpi${wide}"><div class="v3-out-kpi-val">${liveKmh.toFixed(1)} <small style="font-size:.55em;font-weight:700">km/h</small></div><div class="v3-out-kpi-lbl">10s: ${kmh10s.toFixed(1)} · Max ${maxKmh.toFixed(1)}</div></div>`,
      elev: wide => `<div class="v3-out-kpi${wide}"><div class="v3-out-kpi-val">+${Math.round(tracker.elevationGainM)} m</div><div class="v3-out-kpi-lbl">Höhe${tracker.smoothAlt !== null ? ` · Akt. ${Math.round(tracker.smoothAlt)} m` : ''}</div></div>`,
      steps: wide => `<div class="v3-out-kpi${wide}"><div class="v3-out-kpi-val">${tracker.steps || 0}</div><div class="v3-out-kpi-lbl">Schritte${strideM ? ` · Ø ${strideM.toFixed(2)} m` : ''}</div></div>`,
      cadence: wide => `<div class="v3-out-kpi${wide}" style="cursor:pointer" onclick="v3OutdoorOpenStepDynamicsInfo()" title="Info zu Schrittfrequenz & Bodenkontakt"><div class="v3-out-kpi-val">${spm || '–'} <small style="font-size:.52em;font-weight:700">S/Min</small></div><div class="v3-out-kpi-lbl">Schrittfrequenz · ${tracker.gctMs ? `~${tracker.gctMs} ms` : '–'} ⓘ</div></div>`,
      kcal: wide => `<div class="v3-out-kpi${wide}"><div class="v3-out-kpi-val">${kcal} <small style="font-size:.55em;font-weight:700">kcal</small></div><div class="v3-out-kpi-lbl">Kalorien</div></div>`,
      ghost: wide => `<div class="v3-out-kpi${wide}" style="cursor:pointer" onclick="v3OutdoorOpenGhostModal('${esc(tracker.sportId)}',true)"><div class="v3-out-kpi-val">${ghostValHtml}</div><div class="v3-out-kpi-lbl">${ghostLblHtml}</div></div>`
    };
    const fieldMetaMap = new Map(OUTDOOR_LIVE_FIELDS.map(f => [f.id, f]));
    const activeKpis = getOutdoorLiveLayout()
      .filter(item => {
        if (!item.on) return false;
        const m = fieldMetaMap.get(item.id);
        return m && (!m.footOnly || sport.supportsSteps) && typeof kpiRenderers[item.id] === 'function';
      })
      .map(item => kpiRenderers[item.id](item.wide ? ' v3-out-kpi-wide' : ''))
      .join('');

    const bpmOn = tracker.intervals ? !!tracker.intervals.metronomeOn : !!tracker.freeBpmOn;
    el.innerHTML = `
      <div class="r" style="justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;flex-wrap:wrap">
        <span class="pill" style="font-size:11px;padding:4px 8px">${tracker.manualPaused ? '⏸️ Pausiert' : tracker.autoPaused ? `⏸️ ${esc(tracker.autoPauseReason || 'Auto-Pause')}` : '🟢 Läuft'} · ${esc(tracker.gpsStatus || 'GPS sucht…')}${tracker.lastAccuracy ? ` (±${Math.round(tracker.lastAccuracy)} m)` : ''}</span>
        <div class="r" style="gap:4px;flex-wrap:nowrap">
          <button type="button" class="chip ${tracker.ghost ? 'on' : ''}" style="padding:3px 8px;font-size:12px" onclick="v3OutdoorOpenGhostModal('${esc(tracker.sportId)}',true)">${SHADOW_ICON_SVG}Ghost</button>
          <button type="button" class="chip ${tracker.ghostVoiceOn !== false ? 'on' : ''}" style="padding:3px 8px;font-size:12px" onclick="v3OutdoorToggleGhostVoice()" title="Sprachansagen ein/aus">${tracker.ghostVoiceOn !== false ? '🔊' : '🔇'}</button>
          <button type="button" class="chip ${bpmOn ? 'on' : ''}" style="padding:3px 8px;font-size:12px" onclick="v3OutdoorToggleMetronome()">${bpmOn ? '🥁 BPM' : '🔇 BPM'}</button>
          <button type="button" class="chip" style="padding:3px 8px;font-size:12px" onclick="v3OutdoorOpenLiveFieldsModal()" title="Felder anpassen">⚙️</button>
        </div>
      </div>
      ${tracker.calibrationPlanSport ? `<div class="pill" style="margin-bottom:5px;background:var(--ac2)">🎯 Kalibrierungs-Einheit – wird direkt für deinen Trainingsplan genutzt</div>` : ''}
      ${tracker.guideRoute ? `<div class="pill" style="margin-bottom:5px;background:var(--ac2)">🗺️ GPX: ${esc(tracker.guideRoute.name)} (${Number(tracker.guideRoute.distanceKm || 0).toFixed(1)} km)</div>` : ''}
      ${tracker.guideRoute && tracker.offRouteDistM > 50 ? `<div class="v3-out-offroute-banner">⚠️ GPX-Route um ${tracker.offRouteDistM} m verlassen – zurück zur blauen Linie</div>` : ''}
      ${tracker.zoneHint ? `<div class="pill" style="margin-bottom:5px;background:var(--ac2)">${esc(tracker.zoneHint)}</div>` : ''}
      ${ivBanner}
      <div class="v3-out-grid v3-out-grid-live" style="margin-top:6px">
        ${activeKpis || kpiRenderers.dist('')}
      </div>
      ${tracker.splits.length ? `<div class="r" style="margin-top:6px;gap:5px;flex-wrap:wrap"><small class="mu" style="font-weight:700">Splits:</small>${tracker.splits.slice(-6).map(sp => `<span class="pill" style="font-size:11px;padding:2px 7px">km ${sp.km}: ${fmtDur(sp.sec)}</span>`).join('')}</div>` : ''}`;
    if (liveBigMapState) updateLiveBigMapHeader();
  }

  function getLiveTrackerLatLon() {
    if (!tracker) return null;
    if (tracker.smoothLatLon && tracker.smoothLatLon.length === 2) return tracker.smoothLatLon;
    if (tracker.lastRawPt) return [tracker.lastRawPt.lat, tracker.lastRawPt.lon];
    if (tracker.points.length) {
      const last = tracker.points[tracker.points.length - 1];
      return [last[0], last[1]];
    }
    return null;
  }

  window.v3OutdoorOpenStepDynamicsInfo = function () {
    let ov = document.getElementById('v3OutStepInfoOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v3OutStepInfoOverlay';
      ov.style.cssText = 'position:fixed;inset:0;z-index:10025;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:16px';
      ov.onclick = ev => { if (ev.target === ov) ov.style.display = 'none'; };
      document.body.appendChild(ov);
    }
    ov.innerHTML = `
      <div class="v27Modal" style="max-width:440px" onclick="event.stopPropagation()">
        <h2>🦶 Schritte, Schrittfrequenz & Bodenkontakt</h2>
        <p style="margin:0 0 10px"><b>Schritte & Ø Schrittlänge:</b> Schrittzahl aus deinen Schrittsensor-/Tempo-Daten. Die durchschnittliche Schrittlänge ergibt sich aus <i>Distanz ÷ Schritte</i> (Gehen meist ~0,65–0,85 m, Laufen ~0,95–1,40 m).</p>
        <p style="margin:0 0 10px"><b>Schritte/Min (Kadenz):</b> Aktuelle bzw. durchschnittliche Schrittfrequenz beider Füße zusammen (Gehen ca. 95–125 /Min, zügiges Laufen ca. 160–185 /Min).</p>
        <p style="margin:0 0 12px"><b>Bodenkontakt (~ms):</b> Geschätzte Zeit pro Schritt, in der der Fuß Bodenkontakt hat – abgeleitet aus Bewegungssensorik und Tempo. Kürzere Werte (z. B. 210–260 ms beim Laufen, 450–650 ms beim Gehen) deuten auf einen reaktiveren, effizienteren Abdruck hin.</p>
        <p class="mu" style="font-size:12px;margin:0 0 14px">Hinweis: Da das Handy in Tasche oder Hand getragen wird, ist die Bodenkontaktzeit ein Schätzwert zur Trendbeobachtung.</p>
        <button type="button" class="b v27-modal-close" style="width:100%" onclick="document.getElementById('v3OutStepInfoOverlay').style.display='none'">✓ Verstanden</button>
      </div>`;
    ov.style.display = 'flex';
  };

  let holdUnlockRaf = null;
  function cancelHoldUnlock() {
    if (holdUnlockRaf) {
      cancelAnimationFrame(holdUnlockRaf);
      holdUnlockRaf = null;
    }
    const fill = document.getElementById('v3OutHoldFill');
    if (fill) fill.style.width = '0%';
  }

  function setBodyLockState(locked) {
    try {
      document.documentElement.classList.toggle('v3-out-lock-active', !!locked);
      document.body.classList.toggle('v3-out-lock-active', !!locked);
    } catch (_) {}
  }

  function renderTouchShieldHtml() {
    return `
      <div id="v3OutTouchShield" class="v3-out-lock-shield" role="dialog" aria-label="Touchscreen gesperrt">
        <div class="v3-out-lock-bar">
          <div class="v3-out-lock-label">🔒 Display gesperrt · 1,5 Sek. gedrückt halten</div>
          <button type="button" id="v3OutHoldUnlockBtn" class="v3-out-hold-btn" aria-label="1,5 Sekunden gedrückt halten zum Entsperren">
            <span id="v3OutHoldFill" class="v3-out-hold-fill"></span>
            <span class="v3-out-hold-txt">🔓 Gedrückt halten zum Entsperren</span>
          </button>
        </div>
      </div>`;
  }

  function bindTouchShieldGuard() {
    const shield = document.getElementById('v3OutTouchShield');
    const btn = document.getElementById('v3OutHoldUnlockBtn');
    if (!shield) return;

    const blockOutside = e => {
      if (btn && (e.target === btn || btn.contains(e.target))) return;
      e.preventDefault();
      e.stopPropagation();
    };
    ['touchstart', 'touchmove', 'touchend', 'contextmenu'].forEach(ev => {
      shield.addEventListener(ev, blockOutside, { passive: false });
    });

    if (!btn) return;
    let startAt = 0;
    let startX = 0;
    let startY = 0;
    const HOLD_MS = 1500;

    const onStart = e => {
      e.preventDefault();
      e.stopPropagation();
      cancelHoldUnlock();
      const pt = e.touches ? e.touches[0] : e;
      startX = pt ? pt.clientX : 0;
      startY = pt ? pt.clientY : 0;
      startAt = performance.now();
      const step = now => {
        if (!startAt || !tracker || !tracker.touchLocked) {
          cancelHoldUnlock();
          return;
        }
        const pct = Math.min(100, ((now - startAt) / HOLD_MS) * 100);
        const fill = document.getElementById('v3OutHoldFill');
        if (fill) fill.style.width = pct.toFixed(1) + '%';
        if (pct >= 100) {
          startAt = 0;
          holdUnlockRaf = null;
          tracker.touchLocked = false;
          setBodyLockState(false);
          try { navigator.vibrate?.(40); } catch (_) {}
          document.getElementById('v3OutTouchShield')?.remove();
          if (typeof toast === 'function') toast('🔓 Touchscreen entsperrt');
          renderTrackerShell();
          return;
        }
        holdUnlockRaf = requestAnimationFrame(step);
      };
      holdUnlockRaf = requestAnimationFrame(step);
    };

    const onMove = e => {
      if (!startAt) return;
      e.preventDefault();
      const pt = e.touches ? e.touches[0] : e;
      if (pt && Math.hypot(pt.clientX - startX, pt.clientY - startY) > 24) {
        startAt = 0;
        cancelHoldUnlock();
      }
    };

    const onCancel = e => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      startAt = 0;
      cancelHoldUnlock();
    };

    btn.addEventListener('pointerdown', onStart, { passive: false });
    btn.addEventListener('pointermove', onMove, { passive: false });
    btn.addEventListener('pointerup', onCancel, { passive: false });
    btn.addEventListener('pointercancel', onCancel, { passive: false });
    btn.addEventListener('pointerleave', onCancel, { passive: false });
    btn.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  }

  function renderTrackerShell() {
    let ov = document.getElementById('v3OutTrackerOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v3OutTrackerOverlay';
      ov.className = 'v3-out-overlay';
      document.body.appendChild(ov);
    }
    ov.classList.toggle('v3-out-dim', !!tracker?.dimMode);
    ov.style.display = tracker ? 'flex' : 'none';
    setBodyLockState(!!tracker?.touchLocked);
    if (!tracker) return;

    if (tracker.dimMode) {
      ov.innerHTML = `
        <div id="v3OutAodWrap" class="v3-out-aod-wrap">
          <div id="v3AodMeta" class="v3-out-aod-meta"></div>
          <div id="v3AodTime" class="v3-out-aod-time">00:00</div>
          <div class="v3-out-aod-row">
            <div>
              <div id="v3AodDist" class="v3-out-aod-val">0.00 km</div>
              <div class="v3-out-aod-lbl">Distanz</div>
            </div>
            <div>
              <div id="v3AodPace" class="v3-out-aod-val">--:-- /km</div>
              <div class="v3-out-aod-lbl">${tracker.sportId === 'cycle' ? 'Tempo' : 'Pace'}</div>
            </div>
          </div>
          <div id="v3AodIv" class="v3-out-aod-iv" style="display:none"></div>
        </div>
        ${tracker.touchLocked ? renderTouchShieldHtml() : `
          <div class="v3-out-aod-actions">
            <button type="button" class="v3-out-aod-btn" onclick="v3OutdoorToggleDim()">☀️ Dimmer aus</button>
            <button type="button" class="v3-out-aod-btn" onclick="v3OutdoorToggleTouchLock()">🔒 Sperren</button>
          </div>`}`;
      updateTrackerDom();
      if (tracker.touchLocked) bindTouchShieldGuard();
      return;
    }

    ov.innerHTML = `
      <div class="r" style="justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:nowrap;gap:8px">
        <div style="font-size:18px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1">${esc(tracker.sportIcon)} ${esc(tracker.sportName)}</div>
        <div class="r" style="gap:6px;flex-shrink:0">
          <button type="button" class="chip ${tracker.dimMode ? 'on' : ''}" onclick="v3OutdoorToggleDim()">🌙 ${tracker.dimMode ? 'Hell' : 'Spar-Dimmer'}</button>
          <button type="button" class="chip ${tracker.touchLocked ? 'on' : ''}" onclick="v3OutdoorToggleTouchLock()" title="Touchscreen sperren">${tracker.touchLocked ? '🔓 Entsperren' : '🔒 Sperre'}</button>
          <button type="button" class="chip ${tracker.autoPause ? 'on' : ''}" onclick="v3OutdoorToggleAutoPause()">Auto-Pause ${tracker.autoPause ? 'AN' : 'AUS'}</button>
        </div>
      </div>
      ${isIosWebApp() ? `<div class="v3-out-ios-tip"><span>${IOS_OUTDOOR_TIP_TEXT}</span></div>` : ''}
      <div id="v3OutLiveBody"></div>
      <div class="v3-out-map-wrap" style="margin-top:8px">
        <canvas id="v3OutLiveCanvas" width="480" height="175" style="cursor:pointer" onclick="v3OutdoorOpenLiveBigMap()" title="Karte vergrößern"></canvas>
        <span class="v3-out-map-badge">Groß</span>
      </div>
      <div class="r" style="margin-top:10px;gap:10px">
        <button type="button" class="b g" style="flex:1" onclick="v3OutdoorTogglePause()">${tracker.manualPaused ? '▶ Fortsetzen' : '⏸️ Pause'}</button>
        <button type="button" class="b" style="flex:1" onclick="v3OutdoorFinishModal()">⏹ Beenden & Speichern</button>
      </div>
      <div style="text-align:center;margin-top:6px">
        <button type="button" class="chip" onclick="v3OutdoorDiscard()">Abbrechen (verwerfen)</button>
      </div>
      ${tracker.touchLocked ? renderTouchShieldHtml() : ''}`;
    updateTrackerDom();
    if (tracker.touchLocked) bindTouchShieldGuard();
    const liveCanvas = document.getElementById('v3OutLiveCanvas');
    if (liveCanvas) {
      const mapPts = tracker.points.length ? tracker.points : (tracker.lastRawPt ? [[tracker.lastRawPt.lat, tracker.lastRawPt.lon]] : []);
      const livePos = getLiveTrackerLatLon();
      drawRouteCanvas(liveCanvas, mapPts, true, tracker.guideRoute?.points || null, {
        liveFollow: true,
        followZoom: tracker.sportId === 'cycle' ? 15 : 16,
        centerLatLon: livePos,
        markerLatLon: livePos,
        markerIcon: tracker.sportIcon || '🏃',
        liveLiftTo: tracker.skiLiftPaused ? livePos : null,
        fitBoth: false
      });
    }
    if (liveBigMapState) {
      const bigOv = document.getElementById('v3OutBigMapOverlay');
      if (bigOv) bigOv.classList.toggle('v3-out-dim', !!tracker.dimMode);
      redrawLiveBigMap();
    }
  }

  function startTracker(opts) {
    ensureAudioCtx();
    ensureOutdoorState();
    const sport = findSport(opts.sportId, opts.sportName);
    const intervalCfg = opts.intervals || null;
    const intervalPhases = intervalCfg ? buildIntervalTimeline(intervalCfg, sport.id) : null;
    const selGpxId = opts.guideRouteId !== undefined ? opts.guideRouteId : S?.ui?.selectedGpxRouteId;
    const guideRoute = selGpxId ? (S.outdoorGpxRoutes || []).find(r => r.id === selGpxId) || null : null;

    const xcStyle = sport.id === 'xc_ski' ? (opts.xcStyle || S?.ui?.outXcSkiStyle || 'classic') : null;
    const displaySportName = sport.id === 'xc_ski'
      ? `${sport.name} · ${xcStyle === 'skating' ? 'Skating' : 'Klassisch'}`
      : sport.name;
    tracker = {
      id: opts.id || ('out_' + Date.now()),
      sportId: sport.id,
      sportName: displaySportName,
      xcStyle,
      sportIcon: sport.icon,
      startedAt: opts.startedAt || new Date().toISOString(),
      movingMs: Number(opts.movingMs) || 0,
      pausedMs: Number(opts.pausedMs) || 0,
      distanceM: Number(opts.distanceM) || 0,
      elevationGainM: Number(opts.elevationGainM) || 0,
      elevationLossM: Number(opts.elevationLossM) || 0,
      maxAlt: opts.maxAlt ?? null,
      minAlt: opts.minAlt ?? null,
      smoothAlt: opts.maxAlt ?? null,
      anchorAlt: opts.maxAlt ?? null,
      altBuf: [],
      altJumpStreak: 0,
      skiLiftPaused: !!opts.skiLiftPaused,
      skiLiftCount: Number(opts.skiLiftCount) || 0,
      skiLiftPeakAlt: opts.skiLiftPeakAlt ?? null,
      skiLiftTopPt: opts.skiLiftTopPt || null,
      skiLiftPeakAt: 0,
      skiLowAlt: null,
      skiValleyAnchor: null,
      maxSpeedMs: Number(opts.maxSpeedMs) || 0,
      smoothSpeedMs: 0,
      avg10sSpeedMs: 0,
      avg20sSpeedMs: 0,
      liveSpeedMs: 0,
      speedWindow10: [],
      speedWindow20: [],
      liveSpeedWindow: [],
      steps: Number(opts.steps) || 0,
      webSteps: Number(opts.steps) || 0,
      nativeSteps: 0,
      stepBaseOffset: Number(opts.steps) || 0,
      stepTimestamps: [],
      gctSamples: [],
      gctMs: Number.isFinite(Number(opts.gctMs)) ? Number(opts.gctMs) : null,
      stepSource: 'none',
      autoPause: opts.autoPause !== undefined ? !!opts.autoPause : true,
      autoPaused: !!opts.skiLiftPaused,
      autoPauseReason: opts.skiLiftPaused ? '🚡 Lift / Gondel – Auto-Pause' : '',
      lowSpeedSince: null,
      startedAtMs: Date.now(),
      lastMapRedrawAt: 0,
      manualPaused: false,
      dimMode: false,
      touchLocked: false,
      points: Array.isArray(opts.points) ? opts.points : [],
      splits: Array.isArray(opts.splits) ? opts.splits : [],
      guideRoute,
      ghost: opts.ghost || null,
      ghostVoiceOn: opts.ghostVoiceOn !== undefined ? !!opts.ghostVoiceOn : (S?.ui?.outdoorAudioEnabled !== false),
      lastGhostBucket: 0,
      lastGhostLeadZone: null,
      lastGhostSpokenAt: 0,
      lastIvPaceSpokenAt: 0,
      offRouteDistM: 0,
      offRouteAlerted: false,
      nativeGpsActive: false,
      lastNativeFixAt: 0,
      kalman: null,
      smoothLatLon: null,
      intervals: intervalCfg,
      intervalPhases,
      lastPhaseIdx: 0,
      lastPhaseWarnIdx: -1,
      intervalPhaseStartDistM: Number(opts.distanceM) || 0,
      intervalPhaseStartSec: Math.round((Number(opts.movingMs) || 0) / 1000),
      planWeekRunKey: opts.planWeekRunKey || null,
      calibrationPlanSport: opts.calibrationPlanSport || null,
      zoneHint: opts.zoneHint || '',
      lastRawPt: null,
      lastDistAnchor: null,
      lastAccuracy: null,
      gpsStatus: 'GPS wird gestartet…',
      lastTickAt: Date.now(),
      watchId: null,
      clockTimer: null,
      metronomeTimer: null,
      stepPermTimer: null,
      draftCounter: 0,
      wakeLock: null
    };

    renderTrackerShell();
    requestWakeLock();
    document.addEventListener('visibilitychange', onVisibilityWake);
    window.addEventListener('pageshow', onVisibilityWake);
    window.addEventListener('pagehide', saveDraft);
    window.addEventListener('focus', pollAndroidGps);

    if (opts._nativeAlreadyWarm) {
      tracker.nativeGpsActive = true;
    } else if (window.AndroidBridge && typeof window.AndroidBridge.startOutdoorTracking === 'function') {
      try {
        window.AndroidBridge.startOutdoorTracking(sport.name);
        tracker.nativeGpsActive = true;
      } catch (_) {}
    }
    syncOutdoorLiveNotification(true);

    if ('geolocation' in navigator) {
      tracker.watchId = navigator.geolocation.watchPosition(
        pos => {
          if (tracker?.nativeGpsActive) {
            pollAndroidGps();
            if (Date.now() - (tracker.lastNativeFixAt || 0) < 4000) return;
          }
          addTrackPoint(
            pos.coords.latitude,
            pos.coords.longitude,
            pos.coords.altitude,
            pos.coords.speed,
            pos.coords.accuracy || 25,
            pos.coords.altitudeAccuracy,
            pos.timestamp
          );
        },
        err => {
          if (!tracker) return;
          if (!tracker.nativeGpsActive) {
            tracker.gpsStatus = err.code === 1 ? 'GPS-Berechtigung fehlt' : 'GPS Signal schwach';
            updateTrackerDom();
          }
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
      );
    } else if (!tracker.nativeGpsActive) {
      tracker.gpsStatus = 'Kein GPS verfügbar';
    }

    startStepsCapture(sport);

    if (tracker.intervalPhases) {
      const initState = currentIntervalState(tracker.intervalPhases, Math.round(tracker.movingMs / 1000));
      playGongCue(initState?.phase?.kind === 'high' ? 'high' : 'low');
      announceIntervalPhase(initState);
      startMetronomeLoop();
    }

    tracker.clockTimer = setInterval(() => {
      if (!tracker) return;
      pollAndroidGps();
      const now = Date.now();
      const maxGap = 6 * 3600 * 1000;
      const dt = Math.min(maxGap, Math.max(0, now - tracker.lastTickAt));
      tracker.lastTickAt = Math.max(tracker.lastTickAt || 0, now);
      pollAndroidSteps();
      if (!tracker.manualPaused && !tracker.autoPaused) {
        tracker.movingMs += dt;
        maybeAnnounceGhost();
        if (tracker.intervalPhases) {
          const movingNowSec = tracker.movingMs / 1000;
          const cur = currentIntervalState(tracker.intervalPhases, movingNowSec);
          if (cur && cur.index !== tracker.lastPhaseIdx && !cur.finished) {
            tracker.lastPhaseIdx = cur.index;
            tracker.lastPhaseWarnIdx = -1;
            tracker.lastIvPaceSpokenAt = 0;
            tracker.intervalPhaseStartDistM = tracker.distanceM;
            tracker.intervalPhaseStartSec = movingNowSec;
            playGongCue(cur.phase.kind === 'high' ? 'high' : 'low');
            announceIntervalPhase(cur);
          } else if (cur && cur.finished && tracker.lastPhaseIdx !== 9999) {
            tracker.lastPhaseIdx = 9999;
            playGongCue('done');
            announceIntervalPhase(cur);
          } else if (cur && !cur.finished && cur.remainingSec === 3 && tracker.lastPhaseWarnIdx !== cur.index) {
            tracker.lastPhaseWarnIdx = cur.index;
            playGongCue('tick');
          } else if (cur && !cur.finished) {
            maybeAnnounceIntervalGhost(cur, movingNowSec);
          }
        }
      } else {
        tracker.pausedMs = (tracker.pausedMs || 0) + dt;
      }
      tracker.draftCounter++;
      if (tracker.draftCounter % 8 === 0) {
        saveDraft();
        const liveCanvas = document.getElementById('v3OutLiveCanvas');
        if (liveCanvas) {
          const mapPts = tracker.points.length ? tracker.points : (tracker.lastRawPt ? [[tracker.lastRawPt.lat, tracker.lastRawPt.lon]] : []);
          const livePos = getLiveTrackerLatLon();
          drawRouteCanvas(liveCanvas, mapPts, true, tracker.guideRoute?.points || null, {
            liveFollow: true,
            followZoom: tracker.sportId === 'cycle' ? 15 : 16,
            centerLatLon: livePos,
            markerLatLon: livePos,
            markerIcon: tracker.sportIcon || '🏃',
            liveLiftTo: tracker.skiLiftPaused ? livePos : null,
            fitBoth: false
          });
        }
        if (liveBigMapState) redrawLiveBigMap();
      }
      updateTrackerDom();
      syncOutdoorLiveNotification(false);
    }, 1000);
  }

  function stopTrackerHardware() {
    if (!tracker) return;
    if (tracker.nativeGpsActive && window.AndroidBridge && typeof window.AndroidBridge.stopOutdoorTracking === 'function') {
      try { window.AndroidBridge.stopOutdoorTracking(); } catch (_) {}
    }
    if (tracker.watchId !== null && 'geolocation' in navigator) {
      try { navigator.geolocation.clearWatch(tracker.watchId); } catch (_) {}
    }
    if (tracker.clockTimer) clearInterval(tracker.clockTimer);
    stopMetronomeLoop();
    stopStepsCapture();
    applyDimHardware(false);
    cancelHoldUnlock();
    setBodyLockState(false);
    releaseWakeLock();
    document.removeEventListener('visibilitychange', onVisibilityWake);
    window.removeEventListener('pageshow', onVisibilityWake);
    window.removeEventListener('pagehide', saveDraft);
    window.removeEventListener('focus', pollAndroidGps);
  }

  function destroyTrackerOverlay() {
    v3OutdoorCloseLiveBigMap();
    stopTrackerHardware();
    tracker = null;
    clearDraft();
    const ov = document.getElementById('v3OutTrackerOverlay');
    if (ov) ov.remove();
  }

  let savedThemeColorMeta = null;
  function applyDimHardware(on) {
    try {
      window.AndroidBridge?.setScreenBrightness?.(on ? 0.01 : -1.0);
    } catch (_) {}
    try {
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        if (on) {
          if (savedThemeColorMeta === null) savedThemeColorMeta = meta.getAttribute('content') || '#f6f7f9';
          meta.setAttribute('content', '#000000');
        } else if (savedThemeColorMeta !== null) {
          meta.setAttribute('content', savedThemeColorMeta);
          savedThemeColorMeta = null;
        }
      }
    } catch (_) {}
  }

  window.v3OutdoorToggleDim = function () {
    if (!tracker) return;
    tracker.dimMode = !tracker.dimMode;
    applyDimHardware(tracker.dimMode);
    requestWakeLock();
    renderTrackerShell();
  };
  window.v3OutdoorToggleTouchLock = function () {
    if (!tracker) return;
    tracker.touchLocked = !tracker.touchLocked;
    requestWakeLock();
    renderTrackerShell();
  };
  window.v3OutdoorOnUnlockSlide = function (val, isRelease) {
    if (!tracker) return;
    if (Number(val) >= 88) {
      tracker.touchLocked = false;
      document.getElementById('v3OutTouchShield')?.remove();
      if (typeof toast === 'function') toast('🔓 Touchscreen entsperrt');
      renderTrackerShell();
    } else if (isRelease) {
      const s = document.getElementById('v3OutLockSlider');
      if (s) s.value = '0';
    }
  };
  function finalizePendingSkiLiftPoint() {
    if (!tracker || !tracker.skiLiftPaused) return;
    const endPos = getLiveTrackerLatLon() || tracker.skiLiftTopPt;
    const lastPt = tracker.points[tracker.points.length - 1];
    if (endPos && lastPt && haversineMeters(lastPt[0], lastPt[1], endPos[0], endPos[1]) >= 15) {
      const cAlt = (tracker.smoothAlt !== null && tracker.smoothAlt !== undefined) ? Math.round(tracker.smoothAlt * 10) / 10 : null;
      tracker.points.push([
        Math.round(endPos[0] * 1e6) / 1e6,
        Math.round(endPos[1] * 1e6) / 1e6,
        cAlt,
        Math.round(tracker.movingMs / 1000),
        'lift'
      ]);
    }
    tracker.skiLiftPaused = false;
    tracker.autoPaused = false;
    tracker.autoPauseReason = '';
    tracker.skiLowAlt = tracker.smoothAlt;
    tracker.skiValleyAnchor = null;
  }

  window.v3OutdoorToggleAutoPause = function () {
    if (!tracker) return;
    tracker.autoPause = !tracker.autoPause;
    if (!tracker.autoPause) {
      if (tracker.skiLiftPaused) finalizePendingSkiLiftPoint();
      else tracker.autoPaused = false;
    }
    renderTrackerShell();
  };
  window.v3OutdoorTogglePause = function () {
    if (!tracker) return;
    tracker.manualPaused = !tracker.manualPaused;
    tracker.lastTickAt = Date.now();
    renderTrackerShell();
    syncOutdoorLiveNotification(true);
  };
  window.v3OutdoorToggleMetronome = function () {
    if (!tracker) return;
    if (tracker.intervals) {
      tracker.intervals.metronomeOn = !tracker.intervals.metronomeOn;
      if (tracker.intervals.metronomeOn) startMetronomeLoop();
      else stopMetronomeLoop();
    } else {
      tracker.freeBpmOn = !tracker.freeBpmOn;
      if (tracker.freeBpmOn) startMetronomeLoop();
      else stopMetronomeLoop();
    }
    ensureAudioCtx();
    updateTrackerDom();
  };
  window.v3OutdoorDiscard = function () {
    if (!tracker || !confirm('Aufzeichnung wirklich abbrechen und verwerfen?')) return;
    if (typeof v27CloseModal === 'function') v27CloseModal();
    destroyTrackerOverlay();
    if (typeof render === 'function') render();
  };

  window.v3OutdoorFinishModal = function () {
    if (!tracker) return;
    tracker.manualPaused = true;
    pollAndroidSteps();
    saveDraft();
    const sport = findSport(tracker.sportId, tracker.sportName);
    const movingSec = Math.max(1, Math.round(tracker.movingMs / 1000));
    const km = Math.round((tracker.distanceM / 1000) * 100) / 100;
    const gain = Math.round(tracker.elevationGainM);
    const kcal = estimateCalories(tracker.sportId, movingSec, km, gain);

    v27Modal(`
      <h2>🏁 ${esc(tracker.sportName)} abschließen</h2>
      <div class="r" style="gap:8px;margin-bottom:8px">
        <label style="flex:1">Distanz (km)<input id="v3OutFinKm" type="number" step="0.01" min="0" value="${km}"></label>
        <label style="flex:1">Dauer (Min)<input id="v3OutFinMin" type="number" step="0.1" min="0.1" value="${(movingSec / 60).toFixed(1)}"></label>
      </div>
      <div class="r" style="gap:8px;margin-bottom:8px">
        <label style="flex:1">Höhenmeter (+m)<input id="v3OutFinGain" type="number" step="1" min="0" value="${gain}"></label>
        <label style="flex:1">Kalorien (kcal)<input id="v3OutFinKcal" type="number" step="1" min="0" value="${kcal}"></label>
        ${sport.supportsSteps ? `<label style="flex:1">Schritte<input id="v3OutFinSteps" type="number" step="1" min="0" value="${tracker.steps || 0}"></label>` : ''}
      </div>
      <label>Gefühl
        <select id="v3OutFinFeel">
          <option value="locker">😊 Locker / Reserven</option>
          <option value="gut" selected>💪 Gut / Planmäßig</option>
          <option value="hart">🔥 Intensiv / Am Limit</option>
        </select>
      </label>
      <label class="r" style="align-items:center;gap:8px;margin:8px 0">
        <input id="v3OutFinComp" type="checkbox" style="width:auto">
        <span>🏆 Als Wettkampf / Bestzeit-Test markieren (für 5k–42k Prognose)</span>
      </label>
      <label>Notiz (optional)<input id="v3OutFinNote" placeholder="Wetter, Strecke, Gefühl…"></label>
      <div class="r" style="margin-top:12px;gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3OutdoorConfirmSave()">✓ Einheit speichern</button>
        <button type="button" class="chip" onclick="v3OutdoorResumeFromFinish()">Zurück</button>
      </div>
    `, false);
    const ov = document.getElementById('v27Overlay');
    if (ov) ov.style.zIndex = '10010';
  };

  window.v3OutdoorResumeFromFinish = function () {
    v27CloseModal();
    if (tracker) {
      tracker.manualPaused = false;
      tracker.lastTickAt = Date.now();
      renderTrackerShell();
    }
  };

  window.v3OutdoorConfirmSave = function () {
    if (!tracker) {
      const draft = loadDraft();
      if (!draft) return;
      tracker = Object.assign({
        maxSpeedMs: 0, elevationGainM: 0, elevationLossM: 0, maxAlt: null, minAlt: null,
        steps: 0, splits: [], points: []
      }, draft);
    }
    if (tracker.skiLiftPaused) finalizePendingSkiLiftPoint();
    ensureOutdoorState();
    const km = Math.max(0, Number(document.getElementById('v3OutFinKm')?.value) || 0);
    const min = Math.max(0.1, Number(document.getElementById('v3OutFinMin')?.value) || 0.1);
    const movingSec = Math.round(min * 60);
    const gain = Math.max(0, Math.round(Number(document.getElementById('v3OutFinGain')?.value) || 0));
    const kcal = Math.max(0, Math.round(Number(document.getElementById('v3OutFinKcal')?.value) || estimateCalories(tracker.sportId, movingSec, km, gain)));
    const stepsEl = document.getElementById('v3OutFinSteps');
    const steps = stepsEl ? Math.max(0, Math.round(Number(stepsEl.value) || 0)) : 0;
    const avgCadenceSpm = steps > 0 && movingSec >= 15 ? Math.round(steps / (movingSec / 60)) : 0;
    const feeling = document.getElementById('v3OutFinFeel')?.value || 'gut';
    const isCompetition = !!document.getElementById('v3OutFinComp')?.checked;
    const note = String(document.getElementById('v3OutFinNote')?.value || '').trim();
    const avgKmh = movingSec > 0 ? Math.round((km / (movingSec / 3600)) * 10) / 10 : 0;
    const maxKmh = Math.max(avgKmh, Math.round(tracker.maxSpeedMs * 3.6 * 10) / 10);

    const pausedSec = Math.max(0, Math.round((tracker.pausedMs || 0) / 1000));
    const avgStrideM = (steps >= 15 && km >= 0.02)
      ? Math.round(Math.max(0.30, Math.min(2.20, (km * 1000) / steps)) * 100) / 100
      : null;
    const avgGctMs = Number.isFinite(Number(tracker.gctMs)) && tracker.gctMs > 0 ? Math.round(tracker.gctMs) : null;
    const ghostSnap = (tracker.intervalPhases && !tracker.ghost) ? null : computeLiveGhostStatus();
    const ghostSummary = (ghostSnap && !ghostSnap.empty)
      ? `${ghostSnap.diffSec >= 0 ? '+' : '−'}${fmtDur(Math.abs(ghostSnap.diffSec))} (${ghostSnap.diffM >= 0 ? '+' : ''}${ghostSnap.diffM} m)` + (ghostSnap.isAvg8 ? ` vs. Ø ${ghostSnap.count}` : (ghostSnap.label ? ` · ${ghostSnap.label}` : ''))
      : '';

    const session = {
      id: tracker.id,
      date: tracker.startedAt.slice(0, 10),
      startedAt: tracker.startedAt,
      endedAt: new Date().toISOString(),
      sportId: tracker.sportId,
      sportName: tracker.sportName,
      xcStyle: tracker.xcStyle || null,
      sportIcon: tracker.sportIcon,
      distanceKm: Math.round(km * 100) / 100,
      durationSec: movingSec,
      pausedSec,
      avgSpeedKmh: avgKmh,
      maxSpeedKmh: maxKmh,
      elevationGainM: gain,
      elevationLossM: Math.round(tracker.elevationLossM),
      maxHeightM: tracker.maxAlt !== null ? Math.round(tracker.maxAlt) : null,
      minHeightM: tracker.minAlt !== null ? Math.round(tracker.minAlt) : null,
      calories: kcal,
      steps,
      avgCadenceSpm,
      avgStrideM,
      avgGctMs,
      ghostSummary,
      ghostDiffSec: (ghostSnap && !ghostSnap.empty) ? ghostSnap.diffSec : null,
      isCompetition,
      feeling,
      note,
      splits: tracker.splits || [],
      intervals: tracker.intervals || null,
      liftCount: tracker.skiLiftCount || 0,
      points: tracker.points || []
    };

    S.outdoorSessions.push(session);
    const calSport = tracker.calibrationPlanSport;
    if (calSport && S.outdoorPerfPlans[calSport] && avgKmh > 1) {
      S.outdoorPerfPlans[calSport].baselineSpeedKmh = avgKmh;
      S.outdoorPerfPlans[calSport].baselineLabel = `${session.distanceKm.toFixed(2)} km in ${fmtDur(session.durationSec)} (${avgKmh.toFixed(1)} km/h)`;
    }
    if (tracker.planWeekRunKey) {
      const pTarget = S.outdoorPerfPlans[tracker.sportId];
      if (pTarget) {
        pTarget.completedKeys = pTarget.completedKeys || {};
        pTarget.completedKeys[tracker.planWeekRunKey] = session.id;
      }
      if (S.runningGoalPlan) {
        S.runningGoalPlan.completedKeys = S.runningGoalPlan.completedKeys || {};
        S.runningGoalPlan.completedKeys[tracker.planWeekRunKey] = session.id;
      }
    }
    if (typeof save === 'function') save();
    destroyTrackerOverlay();
    v27CloseModal();
    if (typeof toast === 'function') toast(`✓ ${session.sportName} gespeichert (${session.distanceKm.toFixed(2)} km)`);
    if (typeof render === 'function') render();

    // Moderne, kompakte Abschluss-Übersicht mit klickbarer Karte, Kennzahlen-Liste, Telemetrie-Chart & Dehn-Shortcut
    const sumCanvasId = 'v3OutSummaryMap_' + session.id;
    const finChartBoxId = 'v3OutFinChart_' + session.id;
    const hasRoute = Array.isArray(session.points) && session.points.length > 0;
    const hasTrack = Array.isArray(session.points) && session.points.length >= 2;
    v27Modal(`
      <h2 class="bond-done-head"><span class="bond-done-ic">${SUM_ICONS.check}</span><span>Einheit abgeschlossen</span></h2>
      ${buildOutdoorModernSummaryHtml(session, sumCanvasId, true)}
      ${hasTrack ? `<div id="${finChartBoxId}" class="v3-out-chart-card"></div>` : ''}
      <div class="r" style="gap:8px;margin-top:8px;flex-wrap:wrap">
        <button type="button" class="b" style="flex:1" onclick="v27CloseModal()">✓ Fertig</button>
        <button type="button" class="chip" onclick="v3OutdoorOpenShareCardModal('${esc(session.id)}')">📸 Foto-Karte</button>
        ${hasRoute ? `<button type="button" class="chip" onclick="v3OutdoorExportGpx('${esc(session.id)}')">🗺 GPX</button>` : ''}
      </div>
    `, false);
    if (hasRoute) {
      setTimeout(() => {
        const c = document.getElementById(sumCanvasId);
        if (c) drawRouteCanvas(c, session.points, true);
        if (hasTrack) {
          const telemetry = buildSessionTelemetry(session);
          const box = document.getElementById(finChartBoxId);
          if (box && telemetry.points.length >= 2) {
            mountTelemetryChart(box, {
              uid: 'fin_' + session.id,
              session,
              telemetry,
              metric: (session.sportId === 'cycle' || session.sportId === 'nordic_ski') ? 'speed' : 'pace',
              xAxis: 'min',
              activeIdx: null,
              onScrub: idx => {
                const canvas = document.getElementById(sumCanvasId);
                const pt = telemetry.points[idx];
                if (canvas && pt) {
                  drawRouteCanvas(canvas, session.points || [], true, null, {
                    markerLatLon: [pt.lat, pt.lon],
                    markerIcon: session.sportIcon || '🏃',
                    progressIndex: idx
                  });
                }
              }
            });
          }
        }
      }, 30);
    }
    window._bondCheckSupporterAfterModal = true;
  };

  const SUM_ICONS = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    pace: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
    speed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h13m0 0-4-4m4 4-4 4M4 7h6M4 17h6"/></svg>',
    elev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 19 6-9 4 5 3-4 5 8H3Z"/></svg>',
    steps: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20v-4l3-4-2-4M14 20v-5l3-3"/><circle cx="11" cy="4" r="2"/></svg>',
    fluid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5C12 2.5 6 10 6 14.5a6 6 0 0 0 12 0C18 10 12 2.5 12 2.5Z"/></svg>'
  };

  window.v3OutdoorStartPostRunStretch = function () {
    const STRETCH_LIST = [
      { n: 'Wadendehnung', reps: 35 },
      { n: 'Oberschenkel-Vorderseite dehnen', reps: 35 },
      { n: 'Oberschenkel-Rückseite dehnen', reps: 35 },
      { n: 'Hüftbeuger-Dehnung', reps: 35 },
      { n: 'Piriformis-Dehnung', reps: 35 },
      { n: 'Schienbein-Dehnung', reps: 25 }
    ];
    let plan = (S.plans || []).find(p => /Dehnen nach dem Laufen/i.test(p.name || ''));
    if (!plan && typeof EX !== 'undefined' && Array.isArray(EX)) {
      const items = STRETCH_LIST.map(s => {
        const found = EX.find(x => x.n === s.n);
        return found ? { ex: found.id, sets: 1, reps: s.reps, kg: 0 } : null;
      }).filter(Boolean);
      if (items.length) {
        plan = {
          id: 'p_post_run_stretch',
          name: 'Dehnen nach dem Laufen',
          days: [],
          pw: 2,
          lvl: 'Anfänger',
          notes: 'Kurzes Cool-down-Dehnprogramm nach dem Laufen (ca. 6 Min.)',
          items
        };
        S.plans = Array.isArray(S.plans) ? S.plans : [];
        S.plans.push(plan);
        if (typeof save === 'function') save();
      }
    }
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (plan && typeof window.v3OpenPlayer === 'function') {
      window.v3OpenPlayer(plan.id);
    } else if (typeof go === 'function') {
      go('plans');
    }
  };

  function buildOutdoorModernSummaryHtml(s, sumCanvasId, isCompletionView) {
    const sport = findSport(s.sportId, s.sportName);
    const km = Number(s.distanceKm) || 0;
    const durSec = Math.max(0, Number(s.durationSec) || 0);
    const pausedSec = Math.max(0, Number(s.pausedSec) || 0);
    const avgKmh = Number(s.avgSpeedKmh) || 0;
    const maxKmh = Number(s.maxSpeedKmh) || 0;
    const elevUp = Math.round(Number(s.elevationGainM) || 0);
    const elevDown = Math.round(Number(s.elevationLossM) || 0);
    const kcal = Math.round(Number(s.calories) || 0);
    const steps = Math.round(Number(s.steps) || 0);
    const strideM = Number(s.avgStrideM) || 0;
    const cadence = Number(s.avgCadenceSpm) || 0;
    const gct = Number(s.avgGctMs) || 0;
    const hasPts = Array.isArray(s.points) && s.points.length > 0;
    const hasTrack = Array.isArray(s.points) && s.points.length >= 2;
    const effKmh = durSec > 0 ? (km / (durSec / 3600)) : avgKmh;
    const mlPerMin = s.sportId === 'cycle'
      ? Math.max(3.5, Math.min(12.0, 4.0 + Math.max(0, effKmh - 8) * 0.30))
      : Math.max(2.5, Math.min(13.5, 2.5 + effKmh * 0.72));
    const rawFluid = (durSec / 60) * mlPerMin + elevUp * 0.25;
    const fluidMl = durSec >= 300 ? Math.max(100, Math.round(rawFluid / 10) * 10) : 0;

    let ghostToneCls = 'is-even';
    if (s.ghostSummary) {
      let gSec = Number.isFinite(Number(s.ghostDiffSec)) ? Number(s.ghostDiffSec) : null;
      if (gSec === null) {
        const gm = String(s.ghostSummary).trim().match(/^([+−-])(?:(\d+):)?(\d+)(?::(\d+))?/);
        if (gm) {
          const sign = gm[1] === '+' ? 1 : -1;
          const totalS = gm[4] !== undefined
            ? (Number(gm[2]) * 3600 + Number(gm[3]) * 60 + Number(gm[4]))
            : (gm[2] !== undefined ? (Number(gm[2]) * 60 + Number(gm[3])) : Number(gm[3]));
          gSec = sign * totalS;
        }
      }
      if (gSec !== null) {
        ghostToneCls = gSec > 10 ? 'is-faster' : gSec < -10 ? 'is-slower' : 'is-even';
      }
    }

    const isSpeedPrimary = s.sportId === 'cycle' || s.sportId === 'nordic_ski';
    const liftPtCount = Array.isArray(s.points) ? s.points.filter(p => p && p[4] === 'lift').length : 0;
    const lifts = Number(s.liftCount) || liftPtCount;
    const liftCol = getOutdoorThemeVisuals().liftColor || '#f97316';

    const statRows = isSpeedPrimary
      ? [
          ['Ø Geschw.', esc(`${avgKmh.toFixed(1)} km/h`), SUM_ICONS.speed],
          ['Max. Geschw.', esc(`${maxKmh.toFixed(1)} km/h`), SUM_ICONS.speed],
          ['Ø Pace', esc(fmtPace(km, durSec)), SUM_ICONS.pace],
          ['Aufwärts', esc(`${elevUp} m`), SUM_ICONS.elev]
        ]
      : [
          ['Ø Pace', esc(fmtPace(km, durSec)), SUM_ICONS.pace],
          ['Ø Geschw.', esc(`${avgKmh.toFixed(1)} km/h`), SUM_ICONS.speed],
          ['Max. Geschw.', esc(`${maxKmh.toFixed(1)} km/h`), SUM_ICONS.speed],
          ['Aufwärts', esc(`${elevUp} m`), SUM_ICONS.elev]
        ];
    if (elevDown > 0) statRows.push(['Abwärts', esc(`${elevDown} m`), SUM_ICONS.elev]);
    if (s.maxHeightM !== null && s.maxHeightM !== undefined) statRows.push(['Max. Höhenmeter', esc(`${s.maxHeightM} m`), SUM_ICONS.elev]);
    if (lifts > 0) statRows.push(['Lift / Gondel (pausiert)', esc(`${lifts}× · Luftlinie`), SUM_ICONS.elev]);
    if (steps > 0) statRows.push(['Schritte', esc(`${steps}${strideM > 0 ? ` · Ø ${strideM.toFixed(2)} m` : ''}`), SUM_ICONS.steps]);
    if (steps > 0 && (cadence > 0 || gct > 0)) {
      const cadHtml = `<span style="white-space:nowrap">${esc(cadence || '–')} Schritte/Min</span>${gct ? `<span style="display:block;font-size:11px;font-weight:600;color:var(--mu);white-space:nowrap">Bodenkontakt ~${esc(gct)} ms</span>` : ''}`;
      statRows.push(['Schrittfrequenz ⓘ', cadHtml, SUM_ICONS.steps, 'v3OutdoorOpenStepDynamicsInfo()']);
    }
    if (fluidMl > 0) statRows.push(['Flüssigkeitsbedarf', esc(`~${fluidMl} ml`), SUM_ICONS.fluid]);

    const subHeaderText = isCompletionView
      ? `${esc(s.sportIcon || '🏃')} ${esc(s.sportName)} · ${esc(s.date)}${s.isCompetition ? ' 🏆' : ''}`
      : `${esc(s.date)}${s.isCompetition ? ' · 🏆 Wettkampf' : ''}`;

    return `
      <div class="r" style="justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
        <div style="font-size:13px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--mu)">${subHeaderText}</div>
      </div>
      ${hasPts ? `
        <div class="v3-out-sum-map" ${hasTrack ? `onclick="v3OutdoorOpenHistoryBigMap('${esc(s.id)}',false)" title="Vollbild-Karte öffnen"` : ''}>
          <canvas id="${sumCanvasId}" width="480" height="150"></canvas>
          ${hasTrack ? '<span class="v3-out-map-badge">Karte</span>' : ''}
        </div>
        ${lifts > 0 ? `<div class="mu" style="font-size:11px;margin:2px 0 6px;display:flex;align-items:center;gap:6px"><span style="display:inline-block;width:18px;border-top:2.5px dashed ${liftCol}"></span><span>Lift / Gondel (Luftlinie, nicht gewertet)</span></div>` : ''}` : ''}
      <div class="v3-out-hero-row">
        <div>
          <div class="v3-out-hero-val">${km.toFixed(2)}</div>
          <div class="v3-out-hero-lbl">Distanz (km)</div>
        </div>
        <div>
          <div class="v3-out-hero-val">${fmtDur(durSec)}</div>
          <div class="v3-out-hero-lbl">${pausedSec > 0 ? `Dauer · P ${fmtDur(pausedSec)}` : 'Dauer'}</div>
        </div>
        <div>
          <div class="v3-out-hero-val">${kcal}</div>
          <div class="v3-out-hero-lbl">Kalorien</div>
        </div>
      </div>
      ${s.ghostSummary ? `<div class="v3-out-ghost-pill ${ghostToneCls}">${SHADOW_ICON_SVG}Ghost: ${esc(s.ghostSummary)}</div>` : ''}
      <div class="v3-out-stat-list">
        ${statRows.map(([lbl, valHtml, ic, onClk]) => `
          <div class="v3-out-stat-row"${onClk ? ` style="cursor:pointer" onclick="${onClk}"` : ''}>
            <span class="v3-out-stat-l">${ic}<span>${lbl}</span></span>
            <span class="v3-out-stat-r">${valHtml}</span>
          </div>`).join('')}
      </div>
      ${sport.supportsSteps ? `<div style="margin-bottom:6px"><button type="button" class="b g" style="width:100%;padding:8px 12px;min-height:38px;font-size:13px" onclick="v3OutdoorStartPostRunStretch()">Dehnen</button></div>` : ''}`;
  }

  // --- 10-Sekunden-GPS-Countdown mit Vorwärmung & Ghost-Option ---
  let preStartState = null;

  function drainPreStartAndroidGps() {
    if (!preStartState || !preStartState.nativeWarmed) return;
    if (typeof window.AndroidBridge?.drainGpsPoints !== 'function') return;
    try {
      const raw = window.AndroidBridge.drainGpsPoints();
      if (!raw || raw === '[]') return;
      const pts = JSON.parse(raw);
      if (!Array.isArray(pts) || !pts.length) return;
      const newest = pts[pts.length - 1];
      if (newest && typeof newest.acc === 'number' && Number.isFinite(newest.acc)) {
        preStartState.gpsAccM = Math.max(1, Math.round(newest.acc));
        preStartState.gpsState = preStartState.gpsAccM <= 25 ? 'ready' : 'weak';
      }
    } catch (_) {}
  }

  function stopPreStartHardware(stopNative) {
    if (!preStartState) return;
    if (preStartState.timer) {
      clearInterval(preStartState.timer);
      preStartState.timer = null;
    }
    if (preStartState.preWarmWatchId !== null && 'geolocation' in navigator) {
      try { navigator.geolocation.clearWatch(preStartState.preWarmWatchId); } catch (_) {}
      preStartState.preWarmWatchId = null;
    }
    if (stopNative && preStartState.nativeWarmed && typeof window.AndroidBridge?.stopOutdoorTracking === 'function') {
      try { window.AndroidBridge.stopOutdoorTracking(); } catch (_) {}
    }
  }

  function renderPreStartOverlay() {
    if (!preStartState) return;
    let ov = document.getElementById('v3OutCountdownOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v3OutCountdownOverlay';
      ov.style.cssText = 'position:fixed;inset:0;z-index:10005;background:var(--bg);color:var(--tx);display:flex;flex-direction:column;justify-content:space-between;padding:calc(24px + max(env(safe-area-inset-top,0px),var(--safe-area-inset-top,0px))) 20px calc(24px + max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px)))';
      document.body.appendChild(ov);
    }
    const ps = preStartState;
    const isEn = typeof S === 'object' && S?.lang === 'en';
    const r = 74;
    const circ = 2 * Math.PI * r;
    const frac = Math.max(0, Math.min(1, ps.secondsLeft / ps.totalSec));
    const dashOff = circ * (1 - frac);

    let gpsBadge = isEn ? '🛰️ Searching GPS signal…' : '🛰️ Suche GPS-Signal…';
    let gpsCol = 'var(--mu)';
    if (ps.gpsState === 'ready') {
      gpsBadge = isEn ? `🟢 GPS ready · ±${ps.gpsAccM} m` : `🟢 GPS bereit · ±${ps.gpsAccM} m`;
      gpsCol = 'var(--ok)';
    } else if (ps.gpsState === 'weak') {
      gpsBadge = isEn ? `🟡 GPS found · ±${ps.gpsAccM} m` : `🟡 GPS gefunden · ±${ps.gpsAccM} m`;
      gpsCol = 'var(--ac)';
    } else if (ps.gpsState === 'error') {
      gpsBadge = isEn ? '⚠️ Check GPS permission' : '⚠️ GPS-Signal prüfen';
      gpsCol = 'var(--mc)';
    }

    const st8 = getLast8SportStats(ps.sport.id, null);
    const ghostLbl = ps.opts.ghost?.label
      ? ps.opts.ghost.label
      : (st8 ? `${isEn ? 'Avg last' : 'Ø letzte'} ${st8.count}` : (isEn ? 'Off' : 'Aus'));
    const voiceOn = ps.opts.ghostVoiceOn !== false;

    ov.innerHTML = `
      <div style="text-align:center">
        <div style="font-size:20px;font-weight:800;letter-spacing:-.01em">${esc(ps.sport.icon)} ${esc(ps.sport.name)}</div>
        <div style="display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:6px 13px;border-radius:999px;background:var(--card);border:1px solid var(--bd);font-size:12.5px;font-weight:700;color:${gpsCol}">${gpsBadge}</div>
      </div>

      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1">
        <div style="position:relative;width:176px;height:176px;display:grid;place-items:center">
          <svg viewBox="0 0 176 176" width="176" height="176" style="transform:rotate(-90deg)">
            <circle cx="88" cy="88" r="${r}" fill="none" stroke="var(--bd)" stroke-width="10" opacity=".45"/>
            <circle cx="88" cy="88" r="${r}" fill="none" stroke="var(--ac)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOff.toFixed(1)}" style="transition:stroke-dashoffset .35s linear"/>
          </svg>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none">
            <strong style="font-size:62px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums">${ps.secondsLeft}</strong>
            <small class="mu" style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-top:4px">${ps.paused ? (isEn ? 'Paused' : 'Pausiert') : (isEn ? 'Seconds' : 'Sekunden')}</small>
          </div>
        </div>
        <div class="mu" style="font-size:13px;margin-top:12px;text-align:center">${ps.paused
          ? `<button type="button" class="chip on" onclick="v3OutdoorResumeCountdownFromGhost()">▶ ${isEn ? 'Resume countdown' : 'Countdown fortsetzen'}</button>`
          : (isEn ? 'Get ready · GPS warms up in background' : 'Bereit machen · GPS wird im Hintergrund gesucht')}</div>
      </div>

      <div>
        <div class="c" style="padding:11px 13px;margin:0 0 12px">
          <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
            <div style="flex:1;min-width:0">
              <div style="font-weight:750;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${SHADOW_ICON_SVG}Ghost: ${esc(ghostLbl)}</div>
            </div>
            <button type="button" class="chip" style="padding:5px 10px;font-size:12px" onclick="v3OutdoorOpenGhostFromCountdown()">${isEn ? 'Configure' : 'Einstellen'}</button>
          </div>
          <div class="r" style="gap:6px;margin-top:8px">
            <button type="button" class="chip ${voiceOn ? 'on' : ''}" style="font-size:12px;padding:5px 10px" onclick="v3OutdoorTogglePreStartVoice()">${voiceOn ? '🔊' : '🔇'} ${isEn ? (voiceOn ? 'Voice ON' : 'Voice OFF') : (voiceOn ? 'Ansagen AN' : 'Ansagen AUS')}</button>
          </div>
        </div>
        <div class="r" style="gap:10px">
          <button type="button" class="b" style="flex:1;min-height:48px;font-size:15px;font-weight:800" onclick="v3OutdoorSkipPreStart()">▶ ${isEn ? 'Start now' : 'Sofort starten'}</button>
          <button type="button" class="chip" style="min-height:48px;padding:0 16px" onclick="v3OutdoorCancelPreStart()">${isEn ? 'Cancel' : 'Abbrechen'}</button>
        </div>
      </div>`;
  }

  function finishPreStartAndLaunch() {
    if (!preStartState) return;
    const opts = preStartState.opts;
    const wasNativeWarmed = preStartState.nativeWarmed;
    // Discard stationary pre-start points so 0m jitter enters the real track
    drainPreStartAndroidGps();
    stopPreStartHardware(false);
    document.getElementById('v3OutCountdownOverlay')?.remove();
    preStartState = null;
    if (wasNativeWarmed) opts._nativeAlreadyWarm = true;
    startTracker(opts);
  }

  function openOutdoorPreStartCountdown(opts) {
    ensureAudioCtx();
    ensureOutdoorState();
    if (preStartState) {
      stopPreStartHardware(true);
      document.getElementById('v3OutCountdownOverlay')?.remove();
      preStartState = null;
    }
    const sport = findSport(opts.sportId, opts.sportName);
    preStartState = {
      opts: Object.assign({
        sportId: sport.id,
        sportName: sport.name,
        sportIcon: sport.icon,
        ghostVoiceOn: S?.ui?.outdoorAudioEnabled !== false
      }, opts || {}),
      sport,
      secondsLeft: 10,
      totalSec: 10,
      paused: false,
      timer: null,
      preWarmWatchId: null,
      nativeWarmed: false,
      gpsAccM: null,
      gpsState: 'searching'
    };

    renderPreStartOverlay();

    if (window.AndroidBridge && typeof window.AndroidBridge.startOutdoorTracking === 'function') {
      try {
        window.AndroidBridge.startOutdoorTracking(sport.name);
        preStartState.nativeWarmed = true;
      } catch (_) {}
    }

    if ('geolocation' in navigator) {
      preStartState.preWarmWatchId = navigator.geolocation.watchPosition(
        pos => {
          if (!preStartState) return;
          const acc = Math.max(1, Math.round(pos.coords.accuracy || 25));
          preStartState.gpsAccM = acc;
          preStartState.gpsState = acc <= 25 ? 'ready' : 'weak';
          renderPreStartOverlay();
        },
        () => {
          if (!preStartState || preStartState.nativeWarmed) return;
          preStartState.gpsState = 'error';
          renderPreStartOverlay();
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
      );
    }

    preStartState.timer = setInterval(() => {
      if (!preStartState) return;
      drainPreStartAndroidGps();
      if (preStartState.paused) {
        renderPreStartOverlay();
        return;
      }
      preStartState.secondsLeft--;
      if (preStartState.secondsLeft <= 0) {
        if (S?.ui?.outdoorAudioEnabled !== false) playTone(880, 0.14, 'sine', 0.22);
        finishPreStartAndLaunch();
        return;
      }
      if (preStartState.secondsLeft <= 3 && S?.ui?.outdoorAudioEnabled !== false) {
        playTone(580, 0.06, 'sine', 0.14);
      }
      renderPreStartOverlay();
    }, 1000);
  }

  window.v3OutdoorSkipPreStart = function () {
    if (!preStartState) return;
    if (S?.ui?.outdoorAudioEnabled !== false) playTone(880, 0.14, 'sine', 0.22);
    finishPreStartAndLaunch();
  };

  window.v3OutdoorCancelPreStart = function () {
    if (!preStartState) return;
    stopPreStartHardware(true);
    document.getElementById('v3OutCountdownOverlay')?.remove();
    preStartState = null;
  };

  window.v3OutdoorOpenGhostFromCountdown = function () {
    if (!preStartState) return;
    preStartState.paused = true;
    renderPreStartOverlay();
    v3OutdoorOpenGhostModal(preStartState.sport.id, false);
  };

  window.v3OutdoorResumeCountdownFromGhost = function () {
    v27CloseModal();
    if (!preStartState) return;
    preStartState.paused = false;
    renderPreStartOverlay();
  };

  window.v3OutdoorTogglePreStartVoice = function () {
    if (!preStartState) return;
    preStartState.opts.ghostVoiceOn = preStartState.opts.ghostVoiceOn === false;
    if (preStartState.opts.ghostVoiceOn) unlockGhostTts();
    renderPreStartOverlay();
  };

  window.v3OutdoorStartSport = function (sportId, planWeekRunKey, calibrationPlanSport, zoneHint, extraOpts) {
    const draft = loadDraft();
    if (draft && !tracker) {
      if (confirm(`Es gibt eine ungesicherte Outdoor-Aufzeichnung (${draft.sportName}, ${(draft.distanceM / 1000).toFixed(2)} km). Fortsetzen?`)) {
        startTracker(draft);
        return;
      }
      clearDraft();
    }
    const sport = findSport(sportId);
    const launchOpts = Object.assign({
      sportId: sport.id,
      sportName: sport.name,
      sportIcon: sport.icon,
      planWeekRunKey: planWeekRunKey || null,
      calibrationPlanSport: calibrationPlanSport || null,
      zoneHint: zoneHint || ''
    }, extraOpts || {});
    if (launchOpts.skipCountdown) {
      startTracker(launchOpts);
      return;
    }
    openOutdoorPreStartCountdown(launchOpts);
  };

  function paceToRecommendedBpm(speedMs, isCycle, histCadenceSpm) {
    if (isCycle) {
      const kmh = speedMs * 3.6;
      return Math.max(70, Math.min(108, Math.round(68 + kmh * 1.05)));
    }
    // Laufen: höhere Geschwindigkeit -> höhere Schrittfrequenz (ca. 154–184 SPM), sanft verankert an eigener Historie
    const modelBpm = 136 + speedMs * 11.5;
    const blended = (histCadenceSpm >= 135 && histCadenceSpm <= 200)
      ? (modelBpm * 0.65 + histCadenceSpm * 0.35)
      : modelBpm;
    return Math.max(146, Math.min(186, Math.round(blended)));
  }

  function computeSmartIntervalRecommendation(sportId) {
    ensureOutdoorState();
    const sid = sportId || 'run';
    const isCycle = sid === 'cycle';
    const goalPlan = S?.outdoorPerfPlans?.[sid] || null;
    const validSessions = (S.outdoorSessions || [])
      .filter(s => (s.sportId === sid || s.sportName === findSport(sid).name) && Number(s.distanceKm) >= 1.5 && Number(s.durationSec) >= 300)
      .sort((a, b) => String(a.startedAt || a.date).localeCompare(String(b.startedAt || b.date)));
    const ratedSessions = validSessions.filter(s => ['locker', 'gut', 'hart'].includes(s.feeling));
    const minRatedNeeded = 3;
    const hasEnoughHistory = ratedSessions.length >= minRatedNeeded;

    if (!goalPlan && !hasEnoughHistory) {
      return {
        ready: false,
        ratedCount: ratedSessions.length,
        missingRuns: Math.max(1, minRatedNeeded - ratedSessions.length)
      };
    }

    const st8 = getLast8SportStats(sid);
    const histMs = (st8 && st8.avgSpeedMs > 1.2) ? st8.avgSpeedMs : 0;
    const goalMs = (goalPlan && Number(goalPlan.targetSpeedKmh) > 3) ? (Number(goalPlan.targetSpeedKmh) / 3.6) : 0;
    let baseMs = (histMs > 0 && goalMs > 0) ? (histMs * 0.55 + goalMs * 0.45) : (goalMs || histMs || (isCycle ? 6.1 : 2.85));

    // Jüngstes Belastungsgefühl berücksichtigen
    const recentFeel = ratedSessions.slice(-4).map(s => s.feeling);
    const hardCnt = recentFeel.filter(f => f === 'hart').length;
    const easyCnt = recentFeel.filter(f => f === 'locker').length;
    const feelFactor = hardCnt >= 2 ? 0.96 : (easyCnt >= 2 ? 1.03 : 1.0);
    baseMs *= feelFactor;

    const cadenceSamples = validSessions.slice(-8).map(s => Number(s.avgCadenceSpm) || 0).filter(c => c >= 130 && c <= 205);
    const histCadence = cadenceSamples.length ? (cadenceSamples.reduce((a, b) => a + b, 0) / cadenceSamples.length) : 0;

    const refKm = goalPlan && Number(goalPlan.targetKm) > 0
      ? Number(goalPlan.targetKm)
      : (st8 && st8.avgKm > 0 ? st8.avgKm : (isCycle ? 20 : 5));

    let highSec = 60, lowSec = 60, rounds = 6, fMult = 1.14, eMult = 0.86, focusLbl = 'Tempogefühl';
    if (refKm >= (isCycle ? 35 : 12)) {
      highSec = 180; lowSec = 90; rounds = hardCnt >= 2 ? 3 : 4; fMult = 1.08; eMult = 0.87; focusLbl = 'Schwellen-Ausdauer';
    } else if (refKm >= (isCycle ? 18 : 6)) {
      highSec = 90; lowSec = 75; rounds = hardCnt >= 2 ? 5 : 6; fMult = 1.12; eMult = 0.86; focusLbl = 'Tempohärte';
    } else {
      highSec = 60; lowSec = hardCnt >= 2 ? 75 : 60; rounds = easyCnt >= 2 ? 7 : 6; fMult = 1.16; eMult = 0.85; focusLbl = 'Speed & Dynamik';
    }

    const fastMs = baseMs * fMult;
    const easyMs = baseMs * eMult;
    const fastBpm = paceToRecommendedBpm(fastMs, isCycle, histCadence ? histCadence + 6 : 0);
    const easyBpm = Math.max(isCycle ? 68 : 142, paceToRecommendedBpm(easyMs, isCycle, histCadence ? histCadence - 4 : 0));

    const targets = isCycle
      ? { fastKmh: Math.round(fastMs * 3.6), easyKmh: Math.round(easyMs * 3.6), fastPace: String(Math.round(fastMs * 3.6)), easyPace: String(Math.round(easyMs * 3.6)) }
      : { fastPaceSec: Math.round(1000 / fastMs), easyPaceSec: Math.round(1000 / easyMs), fastPace: formatSecMinSec(Math.round(1000 / fastMs)), easyPace: formatSecMinSec(Math.round(1000 / easyMs)) };

    const srcParts = [];
    if (goalPlan) srcParts.push(`Ziel ${goalPlan.targetKm} km`);
    if (hasEnoughHistory) srcParts.push(`${ratedSessions.length} bewertete Einheiten`);

    return {
      ready: true,
      sourceLabel: srcParts.join(' & '),
      cfg: Object.assign({
        warmupMin: 5,
        cooldownMin: 4,
        highSec,
        lowSec,
        rounds,
        easyBpm,
        fastBpm,
        metronomeOn: true,
        targetHint: `Für dich (${focusLbl} · Basis: ${srcParts.join(' + ')})`
      }, targets)
    };
  }

  function intervalPresetForLevel(sportId, kind) {
    if (kind === 'smart') {
      const rec = computeSmartIntervalRecommendation(sportId);
      if (rec.ready && rec.cfg) return rec.cfg;
      kind = 'fatburn';
    }
    const isCycle = sportId === 'cycle';
    const lvl = (typeof S === 'object' && S?.defaultPlanLevel) || 'Anfänger';
    const idx = LEVEL_LIST.indexOf(lvl);
    const tier = idx >= 2 ? 2 : idx === 1 ? 1 : 0; // 0: Anfänger, 1: Amateur, 2: Fortgeschritten+
    const zInfo = window.v3GetHrZones(typeof S === 'object' ? S?.age : null);
    const z2Txt = zInfo.zones[1]?.bpmRange ? ` (${zInfo.zones[1].bpmRange})` : '';
    const z3Txt = zInfo.zones[2]?.bpmRange ? ` (${zInfo.zones[2].bpmRange})` : '';
    const z4Txt = zInfo.zones[3]?.bpmRange ? ` (${zInfo.zones[3].bpmRange})` : '';
    const st8 = getLast8SportStats(sportId);
    const baseMs = (st8 && st8.avgSpeedMs > 1.2)
      ? st8.avgSpeedMs
      : (isCycle ? [5.2, 6.1, 7.2][tier] : [2.55, 2.85, 3.25][tier]);
    const mkTargets = (fMult, eMult) => {
      const fMs = baseMs * fMult;
      const eMs = baseMs * eMult;
      const fBpm = paceToRecommendedBpm(fMs, isCycle, 0);
      const eBpm = paceToRecommendedBpm(eMs, isCycle, 0);
      return isCycle
        ? { fastKmh: Math.round(fMs * 3.6), easyKmh: Math.round(eMs * 3.6), fastPace: String(Math.round(fMs * 3.6)), easyPace: String(Math.round(eMs * 3.6)), fastBpm: fBpm, easyBpm: eBpm }
        : { fastPaceSec: Math.round(1000 / fMs), easyPaceSec: Math.round(1000 / eMs), fastPace: formatSecMinSec(Math.round(1000 / fMs)), easyPace: formatSecMinSec(Math.round(1000 / eMs)), fastBpm: fBpm, easyBpm: eBpm };
    };

    if (kind === 'entry') {
      const highSec = [90, 120, 180][tier];
      return Object.assign({
        warmupMin: 5, highSec, lowSec: tier === 0 ? 90 : 60, rounds: 6, cooldownMin: 5,
        metronomeOn: true,
        targetHint: `Einstieg & Zone 2${z2Txt}: lockeres Traben im Wechsel mit Gehen`
      }, mkTargets(1.04, 0.85));
    }
    if (kind === 'fatburn') {
      return Object.assign({
        warmupMin: 5, highSec: tier === 2 ? 90 : 60, lowSec: tier === 2 ? 75 : 90, rounds: tier === 0 ? 5 : tier === 1 ? 6 : 8, cooldownMin: 5,
        metronomeOn: true,
        targetHint: `Ausdauer Zone 2–3${z3Txt}: zügig & rhythmisch, kein Sprint`
      }, mkTargets(1.10, 0.88));
    }
    return Object.assign({
      warmupMin: 5, highSec: tier === 0 ? 45 : 60, lowSec: tier === 0 ? 90 : 60, rounds: tier === 0 ? 5 : tier === 1 ? 6 : 8, cooldownMin: 4,
      metronomeOn: true,
      targetHint: `Tempo Zone 4${z4Txt}: knackige Intervalle mit aktivem Abdruck`
    }, mkTargets(1.18, 0.86));
  }

  function formatIntervalQuickSummary(isCycle) {
    const warm = Math.max(0, Number(document.getElementById('ivWarm')?.value) || 0);
    const cool = Math.max(0, Number(document.getElementById('ivCool')?.value) || 0);
    const high = Math.max(10, Number(document.getElementById('ivHigh')?.value) || 60);
    const low = Math.max(10, Number(document.getElementById('ivLow')?.value) || 60);
    const rounds = Math.max(1, Number(document.getElementById('ivRounds')?.value) || 6);
    const fPace = String(document.getElementById('ivFastPace')?.value || '').trim();
    const ePace = String(document.getElementById('ivEasyPace')?.value || '').trim();
    const fBpm = Math.max(60, Number(document.getElementById('ivFastBpm')?.value) || 170);
    const eBpm = Math.max(60, Number(document.getElementById('ivEasyBpm')?.value) || 152);
    const unitLbl = isCycle ? 'km/h' : '/km';
    const totalMin = Math.max(1, Math.round(warm + cool + (rounds * (high + low) - (cool > 0 ? 0 : low)) / 60));
    return `
      <div style="font-size:14px;font-weight:700">${rounds} × ${high} s Tempo${fPace ? ` (${esc(fPace)} ${unitLbl} · ${fBpm} BPM)` : ` (${fBpm} BPM)`}</div>
      <div class="mu" style="font-size:12px;margin-top:2px">Erholung ${low} s${ePace ? ` (${esc(ePace)} ${unitLbl} · ${eBpm} BPM)` : ''} · Ein/Aus ${warm}+${cool} Min · Gesamt ~${totalMin} Min</div>`;
  }

  window.v3OutdoorRefreshIntervalSummary = function (isCycle) {
    const box = document.getElementById('ivQuickSummary');
    if (box) box.innerHTML = formatIntervalQuickSummary(!!isCycle);
  };

  window.v3OutdoorApplyIntervalPreset = function (sportId, kind, btnEl) {
    const p = intervalPresetForLevel(sportId, kind);
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    setVal('ivWarm', p.warmupMin);
    setVal('ivCool', p.cooldownMin);
    setVal('ivHigh', p.highSec);
    setVal('ivLow', p.lowSec);
    setVal('ivRounds', p.rounds);
    setVal('ivEasyBpm', p.easyBpm);
    setVal('ivFastBpm', p.fastBpm);
    setVal('ivFastPace', p.fastPace || '');
    setVal('ivEasyPace', p.easyPace || '');
    setVal('ivHint', p.targetHint || '');
    const hintBox = document.getElementById('ivHintDisplay');
    if (hintBox) {
      hintBox.textContent = p.targetHint || '';
      hintBox.style.display = p.targetHint ? 'block' : 'none';
    }
    if (btnEl && btnEl.parentElement) {
      [...btnEl.parentElement.querySelectorAll('.chip')].forEach(c => c.classList.toggle('on', c === btnEl));
    }
    window.v3OutdoorRefreshIntervalSummary(sportId === 'cycle');
  };

  window.v3OutdoorOpenIntervalModal = function (sportId, planWeekRunKey, preset) {
    const sid = sportId || 'run';
    const sport = findSport(sid);
    const isCycle = sid === 'cycle';
    const smartRec = computeSmartIntervalRecommendation(sid);
    const defaultKind = smartRec.ready ? 'smart' : 'fatburn';
    const basePreset = intervalPresetForLevel(sid, defaultKind);
    const hasCustomSaved = !!(S?.ui?.['lastIntervalCfg_' + sid]);
    const saved = preset
      ? Object.assign({}, basePreset, preset)
      : (smartRec.ready && !hasCustomSaved ? basePreset : Object.assign({}, basePreset, S?.ui?.['lastIntervalCfg_' + sid] || {}));
    if (!saved.fastPace) saved.fastPace = basePreset.fastPace;
    if (!saved.easyPace) saved.easyPace = basePreset.easyPace;
    const curBeat = getBeatStyle();
    const onInp = `oninput="v3OutdoorRefreshIntervalSummary(${isCycle})"`;

    const unlockBanner = smartRec.ready
      ? `<div class="mu" style="font-size:12px;margin-bottom:8px">Automatisch abgestimmt auf <b>${esc(smartRec.sourceLabel)}</b> (inkl. passendem BPM-Takt).</div>`
      : `<div style="font-size:12px;padding:7px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd);margin-bottom:8px" class="mu">💡 Für persönliche Auto-Intervalle: noch <b>${smartRec.missingRuns} von 3</b> Einheiten mit Bewertung speichern oder einen <b>${isCycle ? 'Rad' : 'Lauf'}-Zielplan</b> anlegen.</div>`;

    v27Modal(`
      <h2 style="margin-bottom:4px">🎵 ${esc(sport.name)} · Intervall</h2>
      ${unlockBanner}
      <div class="r" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">
        ${smartRec.ready ? `<button type="button" class="chip ${!hasCustomSaved && !preset ? 'on' : ''}" onclick="v3OutdoorApplyIntervalPreset('${esc(sid)}','smart',this)">⭐ Für dich</button>` : ''}
        <button type="button" class="chip" onclick="v3OutdoorApplyIntervalPreset('${esc(sid)}','entry',this)">🌿 Einstieg</button>
        <button type="button" class="chip ${!smartRec.ready && !hasCustomSaved ? 'on' : ''}" onclick="v3OutdoorApplyIntervalPreset('${esc(sid)}','fatburn',this)">🔥 Ausdauer</button>
        <button type="button" class="chip" onclick="v3OutdoorApplyIntervalPreset('${esc(sid)}','perf',this)">⚡ Tempo</button>
      </div>
      <div class="c" style="margin:0 0 8px;padding:10px 12px;background:var(--bg)">
        <div id="ivQuickSummary"></div>
        <div id="ivHintDisplay" class="mu" style="font-size:11px;margin-top:4px;${saved.targetHint ? '' : 'display:none'}">${esc(saved.targetHint || '')}</div>
      </div>
      <div class="r" style="gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap">
        <label class="r" style="align-items:center;gap:6px;margin:0;flex:1;min-width:150px;cursor:pointer">
          <input id="ivSound" type="checkbox" ${saved.metronomeOn !== false ? 'checked' : ''} style="width:auto">
          <span style="font-size:13px"><b>BPM-Beat</b> &amp; Ansagen</span>
        </label>
        <select id="ivBeatStyle" style="width:auto;min-width:130px;padding:5px 8px;font-size:12px" onchange="v3OutdoorSetBeatStyle(this.value)">
          <option value="classic" ${curBeat === 'classic' ? 'selected' : ''}>🔔 Klassisch</option>
          <option value="dnb" ${curBeat === 'dnb' ? 'selected' : ''}>🥁 Drum &amp; Bass</option>
          <option value="rock" ${curBeat === 'rock' ? 'selected' : ''}>🎸 Rock</option>
          <option value="sax" ${curBeat === 'sax' ? 'selected' : ''}>🎷 Saxophon</option>
        </select>
        <button type="button" class="chip" style="padding:5px 9px;font-size:12px" onclick="v3OutdoorPreviewBeatStyle(document.getElementById('ivBeatStyle')?.value)">▶</button>
      </div>
      <details style="margin:6px 0 10px">
        <summary class="mu" style="cursor:pointer;font-size:12px;font-weight:600">⚙️ Zeiten, Ziel-Pace &amp; BPM anpassen</summary>
        <div style="margin-top:8px">
          <div class="v3-form-grid-3" style="margin-bottom:8px">
            <label>Tempo (Sek.)<input id="ivHigh" type="number" min="10" max="1200" value="${saved.highSec}" ${onInp}></label>
            <label>Pause (Sek.)<input id="ivLow" type="number" min="10" max="1200" value="${saved.lowSec}" ${onInp}></label>
            <label>Runden<input id="ivRounds" type="number" min="1" max="30" value="${saved.rounds}" ${onInp}></label>
          </div>
          <div class="v3-form-grid-2" style="margin-bottom:8px">
            <label>${isCycle ? 'Tempo (km/h)' : 'Tempo-Pace (MM:SS)'}<input id="ivFastPace" value="${esc(saved.fastPace || '')}" placeholder="${isCycle ? '26' : '4:50'}" ${onInp}></label>
            <label>${isCycle ? 'Locker (km/h)' : 'Locker-Pace (MM:SS)'}<input id="ivEasyPace" value="${esc(saved.easyPace || '')}" placeholder="${isCycle ? '19' : '6:00'}" ${onInp}></label>
          </div>
          <div class="v3-form-grid-2" style="margin-bottom:8px">
            <label>Tempo ${isCycle ? 'RPM/BPM' : 'BPM'}<input id="ivFastBpm" type="number" min="60" max="220" value="${saved.fastBpm}" ${onInp}></label>
            <label>Locker ${isCycle ? 'RPM/BPM' : 'BPM'}<input id="ivEasyBpm" type="number" min="60" max="210" value="${saved.easyBpm}" ${onInp}></label>
          </div>
          <div class="v3-form-grid-2" style="margin-bottom:6px">
            <label>Einlaufen (Min)<input id="ivWarm" type="number" min="0" max="30" value="${saved.warmupMin}" ${onInp}></label>
            <label>Auslaufen (Min)<input id="ivCool" type="number" min="0" max="30" value="${saved.cooldownMin}" ${onInp}></label>
          </div>
          ${window.v3RenderZonesGuideHtml(4, true)}
        </div>
      </details>
      <input id="ivHint" type="hidden" value="${esc(saved.targetHint || '')}">
      <button type="button" class="b" style="width:100%" onclick="v3OutdoorStartInterval('${esc(sport.id)}','${esc(planWeekRunKey || '')}')">▶ Intervall starten</button>
    `, true);
    window.v3OutdoorRefreshIntervalSummary(isCycle);
  };

  window.v3OutdoorStartInterval = function (sportId, planWeekRunKey) {
    const sid = sportId || 'run';
    const isCycle = sid === 'cycle';
    const fastRaw = String(document.getElementById('ivFastPace')?.value || '').trim();
    const easyRaw = String(document.getElementById('ivEasyPace')?.value || '').trim();
    const cfg = {
      warmupMin: Math.max(0, Number(document.getElementById('ivWarm')?.value) || 0),
      cooldownMin: Math.max(0, Number(document.getElementById('ivCool')?.value) || 0),
      highSec: Math.max(10, Number(document.getElementById('ivHigh')?.value) || 60),
      lowSec: Math.max(10, Number(document.getElementById('ivLow')?.value) || 60),
      rounds: Math.max(1, Number(document.getElementById('ivRounds')?.value) || 6),
      easyBpm: Math.max(60, Number(document.getElementById('ivEasyBpm')?.value) || 152),
      fastBpm: Math.max(60, Number(document.getElementById('ivFastBpm')?.value) || 176),
      fastPace: fastRaw,
      easyPace: easyRaw,
      fastKmh: isCycle ? (Number(fastRaw) || 0) : 0,
      easyKmh: isCycle ? (Number(easyRaw) || 0) : 0,
      fastPaceSec: !isCycle ? parseDurToSec(fastRaw, 0) : 0,
      easyPaceSec: !isCycle ? parseDurToSec(easyRaw, 0) : 0,
      metronomeOn: !!document.getElementById('ivSound')?.checked,
      targetHint: String(document.getElementById('ivHint')?.value || '').trim()
    };
    ensureOutdoorState();
    S.ui['lastIntervalCfg_' + sid] = cfg;
    if (typeof save === 'function') save();
    v27CloseModal();
    const sport = findSport(sid);
    openOutdoorPreStartCountdown({ sportId: sport.id, sportName: sport.name, sportIcon: sport.icon, intervals: cfg, planWeekRunKey: planWeekRunKey || null });
  };

  window.v3OutdoorOpenManualModal = function () {
    const opts = allSports().map(s => `<option value="${esc(s.id)}">${esc(s.icon)} ${esc(s.label)}</option>`).join('');
    v27Modal(`
      <h2>✏️ Outdoor-Einheit manuell erfassen</h2>
      <label>Aktivität<select id="manSport">${opts}</select></label>
      <div class="r" style="gap:8px;margin-top:8px">
        <label style="flex:1">Datum<input id="manDate" type="date" value="${todayIso()}"></label>
        <label style="flex:1">Distanz (km)<input id="manKm" type="number" step="0.01" min="0.1" value="5.0"></label>
      </div>
      <div class="r" style="gap:8px;margin-top:8px">
        <label style="flex:1">Dauer (Min)<input id="manMin" type="number" step="0.5" min="1" value="32"></label>
        <label style="flex:1">Höhenmeter (+m)<input id="manGain" type="number" step="1" min="0" value="40"></label>
        <label style="flex:1">Schritte (opt.)<input id="manSteps" type="number" step="1" min="0" placeholder="0"></label>
      </div>
      <div class="r" style="gap:8px;margin-top:8px">
        <label style="flex:1">Max Höhe (m)<input id="manMaxH" type="number" step="1" placeholder="optional"></label>
        <label style="flex:1">Gefühl<select id="manFeel"><option value="locker">😊 Locker</option><option value="gut" selected>💪 Gut</option><option value="hart">🔥 Hart</option></select></label>
      </div>
      <label class="r" style="align-items:center;gap:8px;margin:8px 0">
        <input id="manComp" type="checkbox" style="width:auto">
        <span>🏆 Als Wettkampf / Bestzeit-Test markieren</span>
      </label>
      <label>Notiz (optional)<input id="manNote" placeholder="z. B. Abendrunde ohne GPS"></label>
      <button type="button" class="b" style="width:100%;margin-top:12px" onclick="v3OutdoorSaveManual()">✓ Speichern</button>
    `, true);
  };

  window.v3OutdoorSaveManual = function () {
    ensureOutdoorState();
    const sportId = document.getElementById('manSport')?.value || 'run';
    const sport = findSport(sportId);
    const date = document.getElementById('manDate')?.value || todayIso();
    const km = Math.max(0.05, Number(document.getElementById('manKm')?.value) || 0);
    const min = Math.max(1, Number(document.getElementById('manMin')?.value) || 1);
    const durSec = Math.round(min * 60);
    const gain = Math.max(0, Math.round(Number(document.getElementById('manGain')?.value) || 0));
    const steps = Math.max(0, Math.round(Number(document.getElementById('manSteps')?.value) || 0));
    const maxHRaw = document.getElementById('manMaxH')?.value;
    const maxH = maxHRaw !== '' && maxHRaw !== undefined ? Math.round(Number(maxHRaw)) : null;
    const feeling = document.getElementById('manFeel')?.value || 'gut';
    const isCompetition = !!document.getElementById('manComp')?.checked;
    const note = String(document.getElementById('manNote')?.value || '').trim();
    const avgKmh = Math.round((km / (durSec / 3600)) * 10) / 10;
    const kcal = estimateCalories(sport.id, durSec, km, gain);

    S.outdoorSessions.push({
      id: 'out_' + Date.now(),
      date,
      startedAt: `${date}T12:00:00`,
      endedAt: `${date}T12:00:00`,
      sportId: sport.id,
      sportName: sport.name,
      sportIcon: sport.icon,
      distanceKm: Math.round(km * 100) / 100,
      durationSec: durSec,
      avgSpeedKmh: avgKmh,
      maxSpeedKmh: avgKmh,
      elevationGainM: gain,
      elevationLossM: gain,
      maxHeightM: maxH,
      minHeightM: null,
      calories: kcal,
      steps,
      avgCadenceSpm: steps > 0 ? Math.round(steps / min) : 0,
      isCompetition,
      feeling,
      note,
      splits: [],
      points: []
    });
    if (typeof save === 'function') save();
    v27CloseModal();
    if (typeof toast === 'function') toast(`✓ ${sport.name} erfasst (${km.toFixed(2)} km · ${kcal} kcal)`);
    if (typeof render === 'function') render();
  };

  window.v3OutdoorOpenCustomTypeModal = function () {
    v27Modal(`
      <h2>➕ Eigene Outdoor-Aktivität</h2>
      <label>Name (z. B. Trailrunning, Inline Skating, Rudern)
        <input id="custOutName" placeholder="Name der Aktivität">
      </label>
      <div class="r" style="gap:8px;margin-top:8px">
        <label style="flex:1">Symbol<input id="custOutIcon" value="🏅" maxlength="4"></label>
        <label style="flex:2">Anstrengungsgrad (für Kalorienberechnung)
          <select id="custOutMet">
            <option value="3.5">Leicht (z. B. Spazieren)</option>
            <option value="5.5">Mittel (z. B. zügiges Gehen / Wandern)</option>
            <option value="7.5" selected>Sportlich (z. B. Inline Skating, Rudern)</option>
            <option value="9.5">Intensiv (z. B. Trailrunning, Bergtour)</option>
            <option value="11.5">Sehr intensiv (Wettkampftempo)</option>
          </select>
        </label>
      </div>
      <p class="mu" style="font-size:12px;margin:6px 0 0">Dient zusammen mit Gewicht &amp; Größe aus „Ich“ nur zur Schätzung deines Kalorienverbrauchs.</p>
      <button type="button" class="b" style="width:100%;margin-top:12px" onclick="v3OutdoorAddCustomType()">✓ Aktivität anlegen</button>
    `, true);
  };

  window.v3OutdoorAddCustomType = function () {
    ensureOutdoorState();
    const name = String(document.getElementById('custOutName')?.value || '').trim();
    if (!name) return toast?.('Bitte einen Namen eingeben');
    const icon = String(document.getElementById('custOutIcon')?.value || '🏅').trim() || '🏅';
    const met = Math.max(2, Math.min(16, Number(document.getElementById('custOutMet')?.value) || 6.5));
    S.outdoorCustomTypes.push({ id: 'out_type_' + Date.now(), name, icon, met });
    if (typeof save === 'function') save();
    v27CloseModal();
    if (typeof toast === 'function') toast(`✓ ${icon} ${name} hinzugefügt`);
    if (typeof render === 'function') render();
  };

  window.v3OutdoorDeleteCustomType = function (id) {
    ensureOutdoorState();
    if (!confirm('Eigene Outdoor-Aktivität entfernen? Bereits gespeicherte Einheiten bleiben erhalten.')) return;
    S.outdoorCustomTypes = S.outdoorCustomTypes.filter(x => x.id !== id);
    S.outdoorFavs = S.outdoorFavs.filter(x => x !== id);
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  // ---- Outdoor Favorites + Home Integration ----
  window.v3OutdoorToggleFav = function (sportId) {
    ensureOutdoorState();
    if (S.outdoorFavs.includes(sportId)) S.outdoorFavs = S.outdoorFavs.filter(x => x !== sportId);
    else S.outdoorFavs.push(sportId);
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
    if (typeof toast === 'function') toast(S.outdoorFavs.includes(sportId) ? '⭐ Auf Home als Favorit abgelegt' : 'Aus Outdoor-Favoriten entfernt');
  };

  if (typeof window.favHtml === 'function') {
    const _origFavHtml = window.favHtml;
    window.favHtml = function () {
      ensureOutdoorState();
      const base = _origFavHtml();
      const outFavs = (S.outdoorFavs || []).map(id => findSport(id)).filter(Boolean);
      if (!outFavs.length) return base;
      const rows = outFavs.map(sp => `
        <div class="settingsRow" style="gap:8px;padding:6px 0;border-bottom:1px solid var(--bd)">
          <span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><b>${esc(sp.icon)} ${esc(sp.name)}</b> <span class="mu" style="font-size:11px">· Outdoor</span></span>
          ${sp.supportsInterval ? `<button type="button" class="chip" onclick="v3OutdoorOpenIntervalModal('${esc(sp.id)}')">🎵 Intervall</button>` : ''}
          <button type="button" class="b" style="padding:6px 10px" onclick="v3OutdoorStartSport('${esc(sp.id)}')">${GPS_PIN_SVG}Start</button>
        </div>
      `).join('');
      if (base && base.trim().endsWith('</div>')) {
        return base.trim().slice(0, -6) + `<div style="margin-top:8px">${rows}</div></div>`;
      }
      return `<div class="c" data-card="home_fav" data-label="Favoriten"><h3>⭐ Meine Favoriten</h3>${rows}</div>`;
    };
    try { favHtml = window.favHtml; } catch (_) {}
  }

  // ---- GPX Route Parser, Storage & Hub/Settings Helpers ----
  function parseGpxRoute(xmlText, fileName) {
    const rawPts = [];
    try {
      const doc = new DOMParser().parseFromString(String(xmlText || ''), 'application/xml');
      let nodes = [...doc.querySelectorAll('trkpt, rtept')];
      if (!nodes.length) {
        const matches = [...String(xmlText || '').matchAll(/<(?:trkpt|rtept)[^>]*lat=["']([^"']+)["'][^>]*lon=["']([^"']+)["'][^>]*>/gi)];
        matches.forEach(m => rawPts.push([Number(m[1]), Number(m[2]), null]));
      } else {
        nodes.forEach(n => {
          const lat = Number(n.getAttribute('lat'));
          const lon = Number(n.getAttribute('lon'));
          const eleTxt = n.querySelector('ele')?.textContent;
          const ele = eleTxt != null && eleTxt !== '' ? Number(eleTxt) : null;
          if (Number.isFinite(lat) && Number.isFinite(lon)) rawPts.push([lat, lon, Number.isFinite(ele) ? ele : null]);
        });
      }
      const nameNode = doc.querySelector('trk > name, rte > name, metadata > name');
      var parsedName = nameNode?.textContent?.trim();
    } catch (_) {
      var parsedName = '';
    }
    if (rawPts.length < 2) throw new Error('GPX enthält zu wenige Wegpunkte (mind. 2 nötig).');
    let distM = 0, gainM = 0, prevEle = null;
    for (let i = 1; i < rawPts.length; i++) {
      distM += haversineMeters(rawPts[i - 1][0], rawPts[i - 1][1], rawPts[i][0], rawPts[i][1]);
      const ele = rawPts[i][2];
      if (typeof ele === 'number') {
        if (prevEle !== null && ele - prevEle > 2) gainM += (ele - prevEle);
        if (prevEle === null || Math.abs(ele - prevEle) > 2) prevEle = ele;
      }
    }
    let pts = rawPts;
    if (pts.length > 600) {
      const step = pts.length / 600;
      const thinned = [];
      for (let i = 0; i < pts.length; i += step) thinned.push(pts[Math.floor(i)]);
      thinned[thinned.length - 1] = pts[pts.length - 1];
      pts = thinned;
    }
    const cleanName = parsedName || String(fileName || 'GPX Route').replace(/\.gpx$/i, '').slice(0, 48);
    return {
      id: 'gpx_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: cleanName,
      distanceKm: Math.round((distM / 1000) * 100) / 100,
      elevationGainM: Math.round(gainM),
      points: pts.map(p => [Math.round(p[0] * 1e6) / 1e6, Math.round(p[1] * 1e6) / 1e6]),
      importedAt: todayIso()
    };
  }

  window.v3OutdoorSelectGpxRoute = function (routeId) {
    ensureOutdoorState();
    S.ui.selectedGpxRouteId = routeId || '';
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3OutdoorImportGpxFile = function (inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        ensureOutdoorState();
        const route = parseGpxRoute(ev.target.result, file.name);
        S.outdoorGpxRoutes.push(route);
        S.ui.selectedGpxRouteId = route.id;
        if (typeof save === 'function') save();
        if (typeof toast === 'function') toast(`✓ GPX „${route.name}“ (${route.distanceKm.toFixed(1)} km) geladen`);
        if (typeof render === 'function') render();
      } catch (err) {
        if (typeof toast === 'function') toast('GPX Fehler: ' + (err?.message || 'Ungültige Datei'));
      }
      inputEl.value = '';
    };
    reader.readAsText(file, 'utf-8');
  };

  window.v3OutdoorDeleteGpxRoute = function (routeId) {
    ensureOutdoorState();
    if (!confirm('Gespeicherte GPX-Route entfernen?')) return;
    S.outdoorGpxRoutes = (S.outdoorGpxRoutes || []).filter(r => r.id !== routeId);
    if (S.ui.selectedGpxRouteId === routeId) S.ui.selectedGpxRouteId = '';
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3RenderGpxSettingsHtml = function () {
    ensureOutdoorState();
    const routes = S.outdoorGpxRoutes || [];
    return `
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
          <h4 style="margin:0">🗺️ Gespeicherte GPX-Routen <span class="bond-count-pill">${routes.length}</span></h4>
          <label class="chip" style="cursor:pointer;margin:0">📂 GPX laden<input type="file" ${isIosDevice() ? '' : 'accept=".gpx,application/gpx+xml,text/xml"'} style="display:none" onchange="v3OutdoorImportGpxFile(this)"></label>
        </div>
        <p class="mu" style="font-size:12px;margin:4px 0 8px">Importierte Strecken stehen unter <i>Body → Outdoor</i> unterhalb von „GPS starten“ direkt als Karten-Leitlinie bereit.</p>
        ${routes.length ? routes.map(r => `
          <div class="settingsRow" style="padding:6px 0;border-bottom:1px solid var(--bd)">
            <span style="flex:1"><b>${esc(r.name)}</b> <small class="mu">· ${Number(r.distanceKm || 0).toFixed(1)} km · +${Math.round(r.elevationGainM || 0)}m</small></span>
            <button type="button" class="chip" style="padding:4px 10px" onclick="v3OutdoorDeleteGpxRoute('${esc(r.id)}')">✕</button>
          </div>`).join('') : '<p class="mu" style="font-size:12px;margin:0">Noch keine GPX-Routen gespeichert.</p>'}
      </div>`;
  };

  // ---- Route Canvas + Esri/OSM Tile Renderer ----
  function lon2tileX(lon, z) { return ((lon + 180) / 360) * Math.pow(2, z); }
  function lat2tileY(lat, z) {
    const rad = (lat * Math.PI) / 180;
    return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * Math.pow(2, z);
  }

  function drawGuidePolyline(ctx, guidePts, projectFn) {
    if (!Array.isArray(guidePts) || guidePts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(14,165,233,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    guidePts.forEach((pt, idx) => { const p = projectFn(pt[0], pt[1]); if (idx === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    ctx.restore();
  }

  function getOutdoorThemeVisuals() {
    const rawPal = (typeof S === 'object' && S?.palette)
      || (typeof document !== 'undefined' && document.documentElement.getAttribute('data-palette'))
      || ((typeof S === 'object' && S?.theme === 'dark-gold') ? 'gold' : 'petrol');
    const palette = ['petrol', 'gold', 'orange', 'pearl', 'slate'].includes(rawPal) ? rawPal : 'petrol';
    const isDark = (typeof S === 'object' && (S?.mode === 'dark' || S?.theme === 'dark' || S?.theme === 'dark-gold'))
      || ((typeof S !== 'object' || (S?.mode !== 'light' && S?.theme !== 'light'))
        && typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (palette === 'slate') {
      return {
        palette,
        isDark,
        routeColor: isDark ? '#818cf8' : '#4f46e5',
        liftColor: '#f97316',
        casingColor: isDark ? 'rgba(10,14,26,0.86)' : 'rgba(255,255,255,0.94)',
        bgStops: ['#0b1020', '#1e293b', '#060913'],
        panelBorder: 'rgba(129,140,248,0.38)',
        iconSrc: './assets/icon-slate-192.png',
        logo: { grad: ['#3B34A8', '#1E293B', '#0B0F17'], border: '#6366f1', line: '#f8fafc', head: '#38bdf8' }
      };
    }
    if (palette === 'gold') {
      return {
        palette,
        isDark,
        routeColor: isDark ? '#efc861' : '#c59620',
        liftColor: '#38bdf8',
        casingColor: 'rgba(0,0,0,0.84)',
        bgStops: ['#050505', '#241b08', '#000000'],
        panelBorder: 'rgba(239,200,97,0.44)',
        iconSrc: './assets/icon-gold-192.png',
        logo: { bg: '#111111', border: '#ae8737', line: '#efc861', head: '#efc861' }
      };
    }
    if (palette === 'orange') {
      return {
        palette,
        isDark,
        routeColor: isDark ? '#ff932e' : '#ea580c',
        liftColor: '#0284c7',
        casingColor: isDark ? 'rgba(20,10,4,0.82)' : 'rgba(255,255,255,0.92)',
        bgStops: ['#1c110a', '#442412', '#0d0805'],
        panelBorder: 'rgba(249,115,22,0.42)',
        iconSrc: './assets/icon-orange-192.png',
        logo: { bg: '#ffffff', border: '#fed7aa', line: '#ea580c', head: '#ea580c' }
      };
    }
    if (palette === 'pearl') {
      return {
        palette,
        isDark,
        routeColor: isDark ? '#f4f1ea' : '#18181b',
        liftColor: '#f97316',
        casingColor: isDark ? 'rgba(10,10,10,0.86)' : 'rgba(255,255,255,0.95)',
        bgStops: isDark ? ['#0a0a09', '#24221e', '#000000'] : ['#2b2823', '#46413a', '#171614'],
        panelBorder: 'rgba(244,241,234,0.38)',
        iconSrc: './assets/icon-pearl-192.png',
        logo: { grad: ['#fcfbf8', '#eae5da', '#d6cfc2'], border: '#c7bfb0', line: '#1f1f22', head: '#1f1f22' }
      };
    }
    return {
      palette: 'petrol',
      isDark,
      routeColor: isDark ? '#2dd4bf' : '#0f766e',
      liftColor: '#f97316',
      casingColor: isDark ? 'rgba(4,24,22,0.82)' : 'rgba(255,255,255,0.92)',
      bgStops: ['#0b1920', '#11423f', '#070c12'],
      panelBorder: 'rgba(45,212,191,0.34)',
      iconSrc: './assets/icon-petrol-192.png',
      logo: { grad: ['#18C5AC', '#0D8074', '#05453E'], border: null, line: '#ffffff', head: '#fb923c' }
    };
  }

  function drawOverlayMarker(ctx, projectFn, opts) {
    if (!opts?.markerLatLon || !Number.isFinite(opts.markerLatLon[0]) || !Number.isFinite(opts.markerLatLon[1])) return;
    const mp = projectFn(opts.markerLatLon[0], opts.markerLatLon[1]);
    const isCompactScrub = !opts.liveFollow && ctx.canvas && ctx.canvas.height <= 210;
    ctx.save();
    if (isCompactScrub) {
      ctx.shadowColor = 'rgba(14,165,233,0.55)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
      return;
    }
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(mp.x, mp.y, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = getOutdoorThemeVisuals().routeColor;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.font = '18px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(opts.markerIcon || '🏃'), mp.x, mp.y + 1);
    ctx.restore();
  }

  function drawVectorPolyline(ctx, pts, projectFn, w, h, strokeColor, drawGrid, guidePts, opts) {
    if (drawGrid) {
      ctx.strokeStyle = 'rgba(140,155,175,0.16)';
      ctx.lineWidth = 1;
      for (let x = 40; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 35; y < h; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    }
    drawGuidePolyline(ctx, guidePts, projectFn);
    if (!pts || !pts.length) {
      drawOverlayMarker(ctx, projectFn, opts);
      return;
    }
    if (pts.length === 1) {
      const p = projectFn(pts[0][0], pts[0][1]);
      ctx.fillStyle = strokeColor || getOutdoorThemeVisuals().routeColor;
      ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
      drawOverlayMarker(ctx, projectFn, opts);
      return;
    }
    const tv = getOutdoorThemeVisuals();
    const liftCol = opts?.liftColor || tv.liftColor || '#f97316';
    const liftSegs = [];
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][4] === 'lift') {
        liftSegs.push([pts[i - 1], pts[i]]);
      }
    }
    if (Array.isArray(opts?.liveLiftTo) && pts.length > 0) {
      liftSegs.push([pts[pts.length - 1], opts.liveLiftTo]);
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 4;
    ctx.strokeStyle = opts?.casingColor || tv.casingColor;
    ctx.lineWidth = 7;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const p = projectFn(pt[0], pt[1]);
      if (idx === 0 || pt[4] === 'lift') ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = strokeColor || tv.routeColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const p = projectFn(pt[0], pt[1]);
      if (idx === 0 || pt[4] === 'lift') ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    if (liftSegs.length) {
      ctx.save();
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = opts?.casingColor || tv.casingColor;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      liftSegs.forEach(([a, b]) => {
        const pa = projectFn(a[0], a[1]), pb = projectFn(b[0], b[1]);
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      });
      ctx.stroke();

      ctx.globalAlpha = 1;
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = liftCol;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      liftSegs.forEach(([a, b]) => {
        const pa = projectFn(a[0], a[1]), pb = projectFn(b[0], b[1]);
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      liftSegs.forEach(([a, b]) => {
        [a, b].forEach(ep => {
          const pe = projectFn(ep[0], ep[1]);
          ctx.fillStyle = liftCol;
          ctx.beginPath(); ctx.arc(pe.x, pe.y, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
        });
      });
      ctx.restore();
    }

    if (typeof opts?.progressIndex === 'number' && opts.progressIndex >= 1) {
      const endIdx = Math.min(pts.length - 1, Math.round(opts.progressIndex));
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      for (let i = 0; i <= endIdx; i++) {
        const p = projectFn(pts[i][0], pts[i][1]);
        if (i === 0 || pts[i][4] === 'lift') ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }

    const p0 = projectFn(pts[0][0], pts[0][1]);
    const pN = projectFn(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.fillStyle = '#16a34a';
    ctx.beginPath(); ctx.arc(p0.x, p0.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(pN.x, pN.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    drawOverlayMarker(ctx, projectFn, opts);
  }

  function drawRouteCanvas(canvas, points, fetchOsmTiles, guidePoints, opts) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cfg = opts && typeof opts === 'object' ? opts : {};
    const drawGen = (canvas._drawGen = (canvas._drawGen || 0) + 1);
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#e7edf2';
    ctx.fillRect(0, 0, w, h);

    const hasLive = Array.isArray(points) && points.length > 0;
    const hasGuide = Array.isArray(guidePoints) && guidePoints.length > 1;
    if (!hasLive && !hasGuide) {
      ctx.fillStyle = '#64748b';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Noch keine GPS-Route vorhanden', w / 2, h / 2);
      return;
    }

    const boundPts = hasGuide && (cfg.fitBoth || !hasLive || points.length < 3)
      ? [...(points || []), ...guidePoints]
      : (hasLive ? points : guidePoints);
    let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
    for (const pt of boundPts) {
      if (pt[0] < minLat) minLat = pt[0];
      if (pt[0] > maxLat) maxLat = pt[0];
      if (pt[1] < minLon) minLon = pt[1];
      if (pt[1] > maxLon) maxLon = pt[1];
    }
    const lastLivePt = hasLive ? points[points.length - 1] : null;
    const followCenter = Array.isArray(cfg.centerLatLon)
      ? cfg.centerLatLon
      : (cfg.liveFollow && lastLivePt ? [lastLivePt[0], lastLivePt[1]] : null);
    const cLat = followCenter ? followCenter[0] : (minLat + maxLat) / 2;
    const cLon = followCenter ? followCenter[1] : (minLon + maxLon) / 2;

    let baseZ = Number.isFinite(cfg.followZoom)
      ? cfg.followZoom
      : (boundPts.length <= 1 ? 16 : 15);
    if (cfg.liveFollow) {
      if (!Number.isFinite(cfg.followZoom)) baseZ = 16;
    } else if (boundPts.length > 1) {
      for (let testZ = 17; testZ >= 6; testZ--) {
        const pxSpan = (lon2tileX(maxLon, testZ) - lon2tileX(minLon, testZ)) * 256;
        const pySpan = (lat2tileY(minLat, testZ) - lat2tileY(maxLat, testZ)) * 256;
        if (pxSpan <= w * 0.74 && pySpan <= h * 0.74) { baseZ = testZ; break; }
        baseZ = testZ;
      }
    }
    const zoomDelta = (typeof cfg.zoomDelta === 'number' && Number.isFinite(cfg.zoomDelta)) ? cfg.zoomDelta : 0;
    const exactZ = Math.max(5, Math.min(18.5, baseZ + zoomDelta));
    const z = Math.max(5, Math.min(18, Math.round(exactZ)));
    const tilePx = 256 * Math.pow(2, exactZ - z);

    const cx = lon2tileX(cLon, z) * tilePx - (Number(cfg.panX) || 0);
    const cy = lat2tileY(cLat, z) * tilePx - (Number(cfg.panY) || 0);
    const project = (lat, lon) => ({ x: (lon2tileX(lon, z) * tilePx - cx) + w / 2, y: (lat2tileY(lat, z) * tilePx - cy) + h / 2 });

    const tv = getOutdoorThemeVisuals();
    const drawOpts = Object.assign({}, cfg, { casingColor: tv.casingColor });
    drawVectorPolyline(ctx, points, project, w, h, tv.routeColor, true, guidePoints, drawOpts);
    if (fetchOsmTiles === false || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;

    const minTx = Math.floor((cx - w / 2) / tilePx);
    const maxTx = Math.floor((cx + w / 2) / tilePx);
    const minTy = Math.floor((cy - h / 2) / tilePx);
    const maxTy = Math.floor((cy + h / 2) / tilePx);
    const maxIdx = Math.pow(2, z);
    const tiles = [];
    for (let tx = minTx; tx <= maxTx; tx++) {
      for (let ty = minTy; ty <= maxTy; ty++) {
        if (ty < 0 || ty >= maxIdx) continue;
        const wrapX = ((tx % maxIdx) + maxIdx) % maxIdx;
        tiles.push({
          tx, ty,
          url: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${ty}/${wrapX}`,
          fallbackUrl: `https://tile.openstreetmap.org/${z}/${wrapX}/${ty}.png`
        });
      }
    }

    let loadedAny = false;
    const repaintWithTiles = () => {
      if (!loadedAny || canvas._drawGen !== drawGen) return;
      ctx.clearRect(0, 0, w, h);
      for (const t of tiles) {
        const img = TILE_CACHE.get(t.url);
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, t.tx * tilePx - cx + w / 2, t.ty * tilePx - cy + h / 2, tilePx + 0.6, tilePx + 0.6);
        }
      }
      drawVectorPolyline(ctx, points, project, w, h, tv.routeColor, false, guidePoints, drawOpts);
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.fillRect(w - 110, h - 18, 106, 15);
      ctx.fillStyle = '#334155';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('© Esri · OSM', w - 8, h - 7);
    };

    for (const t of tiles) {
      const cached = TILE_CACHE.get(t.url);
      if (cached) { if (cached.complete && cached.naturalWidth > 0) loadedAny = true; continue; }
      const img = new Image();
      TILE_CACHE.set(t.url, img);
      img.onload = () => { loadedAny = true; repaintWithTiles(); };
      img.onerror = () => {
        if (!img.dataset.fb && t.fallbackUrl) {
          img.dataset.fb = '1';
          img.src = t.fallbackUrl;
        }
      };
      img.src = t.url;
    }
    if (loadedAny) repaintWithTiles();
  }

  function attachInteractiveMapControls(canvas, getState, redrawFn) {
    if (!canvas) return;
    const pts = new Map();
    let prevPinchDist = null;
    let prevMid = null;
    let lastTapAt = 0;

    const zoomAt = (dz, localX, localY) => {
      const st = getState();
      if (!st) return;
      const nextZ = Math.max(-4, Math.min(5, (st.zoomDelta || 0) + dz));
      const d = nextZ - (st.zoomDelta || 0);
      if (Math.abs(d) < 0.0001) return;
      const factor = Math.pow(2, d);
      const ox = localX - canvas.width / 2;
      const oy = localY - canvas.height / 2;
      st.panX = ox - (ox - (st.panX || 0)) * factor;
      st.panY = oy - (oy - (st.panY || 0)) * factor;
      st.zoomDelta = nextZ;
      redrawFn();
    };

    const twoFingerMetrics = () => {
      const arr = Array.from(pts.values());
      if (arr.length < 2) return null;
      const [a, b] = arr;
      return {
        dist: Math.hypot(b.x - a.x, b.y - a.y),
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2
      };
    };

    canvas.addEventListener('pointerdown', ev => {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
      if (pts.size === 1) {
        canvas.style.cursor = 'grabbing';
        const now = Date.now();
        if (now - lastTapAt < 280) {
          const st = getState();
          if (st) { st.zoomDelta = 0; st.panX = 0; st.panY = 0; redrawFn(); }
          lastTapAt = 0;
        } else {
          lastTapAt = now;
        }
      } else if (pts.size === 2) {
        const m = twoFingerMetrics();
        prevPinchDist = m ? m.dist : null;
        prevMid = m ? { x: m.mx, y: m.my } : null;
      }
    });

    canvas.addEventListener('pointermove', ev => {
      if (!pts.has(ev.pointerId)) return;
      const st = getState();
      if (!st) return;
      const prev = pts.get(ev.pointerId);
      pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pts.size === 1) {
        st.panX += (ev.clientX - prev.x);
        st.panY += (ev.clientY - prev.y);
        redrawFn();
      } else if (pts.size >= 2) {
        const m = twoFingerMetrics();
        if (m && prevMid) {
          st.panX += (m.mx - prevMid.x);
          st.panY += (m.my - prevMid.y);
          if (prevPinchDist > 10 && m.dist > 10) {
            const rect = canvas.getBoundingClientRect();
            const scale = m.dist / prevPinchDist;
            zoomAt(Math.log2(scale), m.mx - rect.left, m.my - rect.top);
          } else {
            redrawFn();
          }
        }
        if (m) { prevPinchDist = m.dist; prevMid = { x: m.mx, y: m.my }; }
      }
    });

    const endPtr = ev => {
      pts.delete(ev.pointerId);
      if (pts.size < 2) { prevPinchDist = null; prevMid = null; }
      if (pts.size === 0) canvas.style.cursor = 'grab';
    };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    canvas.addEventListener('wheel', ev => {
      const st = getState();
      if (!st) return;
      ev.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const dz = Math.max(-0.6, Math.min(0.6, -ev.deltaY * 0.0022));
      zoomAt(dz, ev.clientX - rect.left, ev.clientY - rect.top);
    }, { passive: false });

    canvas.addEventListener('touchmove', ev => {
      if (ev.touches.length >= 2) ev.preventDefault();
    }, { passive: false });
  }

  // ---- Große interaktive Live-Karte (Pinch/Mausrad-Zoom & Drag-Pan) ----
  function updateLiveBigMapHeader() {
    const hdr = document.getElementById('v3OutBigMapHeader');
    if (!hdr || !tracker) return;
    const movingSec = Math.round(tracker.movingMs / 1000);
    const km = (tracker.distanceM / 1000).toFixed(2);
    const curKmh = tracker.smoothSpeedMs * 3.6;
    const statTxt = tracker.sportId === 'cycle' ? `${curKmh.toFixed(1)} km/h` : fmtPaceFromSpeed(curKmh);
    const warnHtml = (tracker.guideRoute && tracker.offRouteDistM > 50)
      ? `<div class="v3-out-offroute-banner" style="margin:6px 0 0">⚠️ GPX-Route um ${tracker.offRouteDistM} m verlassen – zurück zur blauen Linie</div>`
      : '';
    hdr.innerHTML = `
      <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
        <div style="min-width:0">
          <div style="font-weight:800;font-size:15px">${esc(tracker.sportIcon)} ${esc(tracker.sportName)} · ${km} km · ${fmtDur(movingSec)}</div>
          <div class="mu" style="font-size:12px">${esc(statTxt)}${tracker.guideRoute ? ` · 🗺️ ${esc(tracker.guideRoute.name)}` : ''}</div>
        </div>
        <button type="button" class="chip" onclick="v3OutdoorCloseLiveBigMap()">✕ Schließen</button>
      </div>
      ${warnHtml}`;
  }

  function redrawLiveBigMap() {
    if (!tracker || !liveBigMapState) return;
    const c = document.getElementById('v3OutBigLiveCanvas');
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const dw = Math.max(300, Math.round(rect.width || window.innerWidth || 400));
    const dh = Math.max(260, Math.round(rect.height || (window.innerHeight - 120) || 460));
    if (c.width !== dw || c.height !== dh) { c.width = dw; c.height = dh; }
    const mapPts = tracker.points.length
      ? tracker.points
      : (tracker.lastRawPt ? [[tracker.lastRawPt.lat, tracker.lastRawPt.lon]] : []);
    const livePos = getLiveTrackerLatLon();
    drawRouteCanvas(c, mapPts, true, tracker.guideRoute?.points || null, {
      liveFollow: true,
      followZoom: tracker.sportId === 'cycle' ? 15 : 16,
      centerLatLon: livePos,
      zoomDelta: liveBigMapState.zoomDelta,
      panX: liveBigMapState.panX,
      panY: liveBigMapState.panY,
      fitBoth: !!(tracker.guideRoute?.points?.length > 1),
      markerLatLon: livePos,
      markerIcon: tracker.sportIcon || '🏃',
      liveLiftTo: tracker.skiLiftPaused ? livePos : null
    });
  }

  window.v3OutdoorOpenLiveBigMap = function () {
    if (!tracker) return;
    liveBigMapState = { zoomDelta: 0, panX: 0, panY: 0 };
    let ov = document.getElementById('v3OutBigMapOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v3OutBigMapOverlay';
      ov.className = 'v3-out-bigmap-overlay';
      document.body.appendChild(ov);
    }
    ov.classList.toggle('v3-out-dim', !!tracker.dimMode);
    ov.innerHTML = `
      <div id="v3OutBigMapHeader" class="v3-out-bigmap-head"></div>
      <div class="v3-out-bigmap-stage">
        <canvas id="v3OutBigLiveCanvas" style="width:100%;height:100%;display:block;touch-action:none;cursor:grab"></canvas>
      </div>`;
    updateLiveBigMapHeader();
    attachInteractiveMapControls(document.getElementById('v3OutBigLiveCanvas'), () => liveBigMapState, redrawLiveBigMap);
    requestAnimationFrame(redrawLiveBigMap);
  };

  window.v3OutdoorCloseLiveBigMap = function () {
    liveBigMapState = null;
    document.getElementById('v3OutBigMapOverlay')?.remove();
  };

  // ---- Interaktive Session-Telemetrie (Pace / km/h / Höhenmeter + Min./km Achse) ----
  function fmtShortPace(secPerKm) {
    if (!Number.isFinite(secPerKm) || secPerKm <= 0) return '–';
    const s = Math.round(secPerKm);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function buildSessionTelemetry(session) {
    const pts = Array.isArray(session?.points) ? session.points : [];
    if (pts.length < 2) return { points: [], hasAlt: false, totalKm: 0, totalMin: 0 };
    const sport = findSport(session.sportId, session.sportName);
    const maxKmhCap = (sport.maxSpeedMs || 15) * 3.6;

    const cumDistM = [0];
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][4] === 'lift') {
        cumDistM.push(cumDistM[i - 1]);
      } else {
        cumDistM.push(cumDistM[i - 1] + haversineMeters(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]));
      }
    }
    const rawTotalM = cumDistM[cumDistM.length - 1];
    const targetDistKm = Number(session.distanceKm) > 0 ? Number(session.distanceKm) : (rawTotalM / 1000);
    const distScale = rawTotalM > 10 && targetDistKm > 0 ? (targetDistKm * 1000) / rawTotalM : 1;

    const rawMaxT = Math.max(...pts.map(p => Number(p[3]) || 0));
    const fallbackDur = Math.max(pts.length * 4, Number(session.durationSec) || 0);
    const rawTimes = pts.map((p, i) => {
      if (rawMaxT > 0) return Math.max(0, Number(p[3]) || 0);
      if (rawTotalM > 0) return (cumDistM[i] / rawTotalM) * fallbackDur;
      return (i / (pts.length - 1)) * fallbackDur;
    });
    for (let i = 1; i < rawTimes.length; i++) {
      if (rawTimes[i] < rawTimes[i - 1]) rawTimes[i] = rawTimes[i - 1];
    }

    let altCount = 0;
    const rawSpeeds = pts.map((p, i) => {
      let lo = i;
      let hi = i;
      if (lo > 0 && p[4] !== 'lift') lo--;
      if (hi < pts.length - 1 && pts[hi + 1]?.[4] !== 'lift') hi++;
      while (lo > 0 && pts[lo][4] !== 'lift' && (rawTimes[i] - rawTimes[lo]) < 5 && (i - lo) < 6) lo--;
      while (hi < pts.length - 1 && pts[hi + 1]?.[4] !== 'lift' && (rawTimes[hi] - rawTimes[i]) < 5 && (hi - i) < 6) hi++;
      const dt = Math.max(1, rawTimes[hi] - rawTimes[lo]);
      const dM = Math.max(0, (cumDistM[hi] - cumDistM[lo]) * distScale);
      return Math.max(0, Math.min(maxKmhCap, (dM / dt) * 3.6));
    });
    const smoothSpeeds = rawSpeeds.map((v, i) => {
      if (pts[i][4] === 'lift') return v;
      const hasPrev = i > 0 && pts[i - 1][4] !== 'lift';
      const hasNext = i < pts.length - 1 && pts[i + 1]?.[4] !== 'lift';
      if (hasPrev && hasNext) return rawSpeeds[i - 1] * 0.25 + v * 0.5 + rawSpeeds[i + 1] * 0.25;
      if (hasPrev) return rawSpeeds[i - 1] * 0.35 + v * 0.65;
      if (hasNext) return v * 0.65 + rawSpeeds[i + 1] * 0.35;
      return v;
    });
    const out = pts.map((p, i) => {
      const alt = (typeof p[2] === 'number' && Number.isFinite(p[2])) ? p[2] : null;
      if (alt !== null) altCount++;
      const kmh = smoothSpeeds[i];
      const paceSecKm = kmh > 1.2 ? Math.min(1800, Math.round(3600 / kmh)) : null;
      const cumKm = (cumDistM[i] * distScale) / 1000;
      return {
        lat: p[0],
        lon: p[1],
        alt,
        tSec: rawTimes[i],
        tMin: rawTimes[i] / 60,
        cumKm,
        speedKmh: Math.round(kmh * 10) / 10,
        paceSecKm
      };
    });
    return {
      points: out,
      hasAlt: altCount >= 2,
      totalKm: out[out.length - 1]?.cumKm || 0,
      totalMin: out[out.length - 1]?.tMin || 0
    };
  }

  function computeChartLayout(state) {
    const pts = state?.telemetry?.points || [];
    const W = 340, H = 148;
    const pad = { l: 44, r: 10, t: 12, b: 26 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;
    const xKey = state.xAxis === 'km' ? 'cumKm' : 'tMin';
    const maxX = Math.max(0.01, Number(pts[pts.length - 1]?.[xKey]) || 0.01);

    const isSpeedPrimary = state.session?.sportId === 'cycle' || state.session?.sportId === 'nordic_ski';
    const metric = state.metric || (isSpeedPrimary ? 'speed' : 'pace');
    let rawVals = pts.map(pt => {
      if (metric === 'alt') return pt.alt;
      if (metric === 'pace') return pt.paceSecKm;
      return pt.speedKmh;
    });
    const validRaw = rawVals.filter(v => typeof v === 'number' && Number.isFinite(v));
    if (metric === 'pace' && validRaw.length >= 3) {
      const sorted = validRaw.slice().sort((a, b) => a - b);
      const medPace = sorted[Math.floor(sorted.length / 2)];
      const paceCeil = Math.min(1200, Math.max(isSpeedPrimary ? 540 : 750, Math.round(medPace * 1.85)));
      rawVals = rawVals.map(v => (typeof v === 'number' && Number.isFinite(v)) ? Math.min(v, paceCeil) : v);
    }
    const valid = rawVals.filter(v => typeof v === 'number' && Number.isFinite(v));
    let minV = valid.length ? Math.min(...valid) : 0;
    let maxV = valid.length ? Math.max(...valid) : 10;
    if (maxV - minV < (metric === 'pace' ? 20 : 1.5)) {
      const mid = (minV + maxV) / 2;
      const half = metric === 'pace' ? 15 : 1.0;
      minV = Math.max(0, mid - half);
      maxV = mid + half;
    }

    const coords = pts.map((pt, i) => {
      const xFrac = Math.max(0, Math.min(1, (Number(pt[xKey]) || 0) / maxX));
      const x = pad.l + xFrac * pw;
      const val = rawVals[i];
      let yFrac = 0.5;
      if (typeof val === 'number' && Number.isFinite(val)) {
        // Bei Pace: schneller (kleinere s/km) oben zeichnen, langsamer unten
        yFrac = metric === 'pace'
          ? 1 - (val - minV) / Math.max(0.001, maxV - minV)
          : (val - minV) / Math.max(0.001, maxV - minV);
      }
      const y = pad.t + (1 - Math.max(0, Math.min(1, yFrac))) * ph;
      return { x, y, pt, valid: typeof val === 'number' && Number.isFinite(val), xVal: Number(pt[xKey]) || 0 };
    });

    return { W, H, pad, pw, ph, maxX, minV, maxV, metric, coords };
  }

  function formatReadoutHtml(state) {
    const pts = state?.telemetry?.points || [];
    if (!pts.length) return '';
    if (typeof state.activeIdx === 'number' && pts[state.activeIdx]) {
      const pt = pts[state.activeIdx];
      const isSpeedPrimary = state.session?.sportId === 'cycle' || state.session?.sportId === 'nordic_ski';
      const tempoTxt = isSpeedPrimary
        ? `${pt.speedKmh.toFixed(1)} km/h`
        : `${fmtShortPace(pt.paceSecKm)} /km (${pt.speedKmh.toFixed(1)} km/h)`;
      const altTxt = pt.alt !== null ? ` · ⛰️ ${Math.round(pt.alt)} m` : '';
      return `<span><b>${fmtDur(pt.tSec)}</b> (${pt.tMin.toFixed(1)} Min) · <b>${pt.cumKm.toFixed(2)} km</b> · <b>${tempoTxt}</b>${altTxt}</span>`;
    }
    const s = state.session || {};
    if (state.metric === 'alt') {
      const alts = pts.map(p => p.alt).filter(a => a !== null);
      const minA = alts.length ? Math.round(Math.min(...alts)) : 0;
      const maxA = alts.length ? Math.round(Math.max(...alts)) : 0;
      return `<span class="mu">Antippen oder entlangfahren für Details · Min ${minA} m · Max ${maxA} m</span>`;
    }
    return `<span class="mu">Antippen oder entlangfahren für Details · Ø ${fmtPace(s.distanceKm, s.durationSec)} (${(Number(s.avgSpeedKmh) || 0).toFixed(1)} km/h)</span>`;
  }

  function formatMetricTick(metric, val) {
    if (metric === 'pace') return fmtShortPace(val);
    if (metric === 'alt') return `${Math.round(val)}m`;
    return `${val.toFixed(1)}`;
  }

  function renderTelemetryChartHtml(state) {
    const layout = computeChartLayout(state);
    const { W, H, pad, pw, ph, maxX, minV, maxV, metric, coords } = layout;
    const hasAlt = !!state.telemetry?.hasAlt;
    const uid = esc(state.uid || 'c');

    const linePts = coords.filter(c => c.valid).map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`);
    const areaPts = linePts.length >= 2
      ? [`${coords[0].x.toFixed(1)},${(pad.t + ph).toFixed(1)}`, ...linePts, `${coords[coords.length - 1].x.toFixed(1)},${(pad.t + ph).toFixed(1)}`].join(' ')
      : '';

    const yTicks = [0, 0.5, 1].map(f => {
      const y = pad.t + f * ph;
      const v = metric === 'pace'
        ? minV + f * (maxV - minV)
        : maxV - f * (maxV - minV);
      return `<line x1="${pad.l}" y1="${y.toFixed(1)}" x2="${W - pad.r}" y2="${y.toFixed(1)}" stroke="var(--bd)" stroke-dasharray="3 3" stroke-width="1"/>
              <text x="${pad.l - 5}" y="${(y + 3.5).toFixed(1)}" font-size="9.5" text-anchor="end" fill="var(--mu)">${formatMetricTick(metric, v)}</text>`;
    }).join('');

    const unitLabel = state.xAxis === 'km' ? 'km' : 'Min.';
    const xTicks = [0, 0.33, 0.66, 1].map((f, idx) => {
      const x = pad.l + f * pw;
      const v = f * maxX;
      const txt = state.xAxis === 'km'
        ? (idx === 3 ? `${v.toFixed(2)} km` : v.toFixed(1))
        : (idx === 3 ? `${Math.round(v)} Min.` : `${Math.round(v)}`);
      const anchor = idx === 0 ? 'start' : idx === 3 ? 'end' : 'middle';
      return `<text x="${x.toFixed(1)}" y="${H - 8}" font-size="9.5" text-anchor="${anchor}" fill="var(--mu)">${txt}</text>`;
    }).join('');

    const act = (typeof state.activeIdx === 'number' && coords[state.activeIdx]) ? coords[state.activeIdx] : null;
    const curX = act ? act.x.toFixed(1) : '-20';
    const curY = act ? act.y.toFixed(1) : '-20';
    const curDisp = act ? '' : 'display:none';

    const isSpeedPrimary = state.session?.sportId === 'cycle' || state.session?.sportId === 'nordic_ski';
    const paceBtn = `<button type="button" class="chip ${metric === 'pace' ? 'on' : ''}" data-chart-metric="pace">⚡ Pace</button>`;
    const speedBtn = `<button type="button" class="chip ${metric === 'speed' ? 'on' : ''}" data-chart-metric="speed">📈 km/h</button>`;

    return `
      <div class="r" style="justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">
        <div class="r" style="gap:5px;flex-wrap:wrap">
          ${isSpeedPrimary ? `${speedBtn}${paceBtn}` : `${paceBtn}${speedBtn}`}
          ${hasAlt ? `<button type="button" class="chip ${metric === 'alt' ? 'on' : ''}" data-chart-metric="alt">⛰️ Höhe</button>` : ''}
        </div>
        <button type="button" class="v3-out-axis-btn" data-chart-axis-toggle="1" title="X-Achse umschalten">X: <b>${unitLabel}</b> ⇄</button>
      </div>
      <div id="v3ChartReadout_${uid}" class="v3-out-chart-readout">${formatReadoutHtml(state)}</div>
      <svg id="v3ChartSvg_${uid}" class="v3-out-chart-svg" viewBox="0 0 ${W} ${H}">
        <defs>
          <linearGradient id="v3ChartGrad_${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--ac)" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="var(--ac)" stop-opacity="0.02"/>
          </linearGradient>
        </defs>
        ${yTicks}
        ${areaPts ? `<polygon fill="url(#v3ChartGrad_${uid})" points="${areaPts}"/>` : ''}
        ${linePts.length >= 2 ? `<polyline fill="none" stroke="var(--ac)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${linePts.join(' ')}"/>` : ''}
        ${xTicks}
        <line id="v3ChartCurLine_${uid}" x1="${curX}" y1="${pad.t}" x2="${curX}" y2="${pad.t + ph}" stroke="var(--tx)" stroke-width="1.4" stroke-dasharray="3 2" style="${curDisp}"/>
        <circle id="v3ChartCurDot_${uid}" cx="${curX}" cy="${curY}" r="4.5" fill="var(--ac)" stroke="#ffffff" stroke-width="1.8" style="${curDisp}"/>
      </svg>`;
  }

  function updateTelemetryChartCursor(state) {
    const uid = state?.uid;
    if (!uid) return;
    const ro = document.getElementById(`v3ChartReadout_${uid}`);
    if (ro) ro.innerHTML = formatReadoutHtml(state);
    const line = document.getElementById(`v3ChartCurLine_${uid}`);
    const dot = document.getElementById(`v3ChartCurDot_${uid}`);
    if (!line || !dot) return;
    const layout = state._layout || (state._layout = computeChartLayout(state));
    const idx = state.activeIdx;
    const pt = typeof idx === 'number' ? layout.coords[idx] : null;
    if (!pt) {
      line.style.display = 'none';
      dot.style.display = 'none';
      return;
    }
    const x = pt.x.toFixed(1);
    const y = pt.y.toFixed(1);
    line.setAttribute('x1', x);
    line.setAttribute('x2', x);
    line.style.display = '';
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    dot.style.display = '';
  }

  function mountTelemetryChart(containerEl, state) {
    if (!containerEl || !state?.telemetry?.points?.length) return;
    state._layout = computeChartLayout(state);
    containerEl.innerHTML = renderTelemetryChartHtml(state);

    containerEl.querySelectorAll('[data-chart-metric]').forEach(btn => {
      btn.onclick = () => {
        state.metric = btn.getAttribute('data-chart-metric') || 'pace';
        state._layout = null;
        mountTelemetryChart(containerEl, state);
      };
    });
    const axisBtn = containerEl.querySelector('[data-chart-axis-toggle]');
    if (axisBtn) {
      axisBtn.onclick = () => {
        state.xAxis = state.xAxis === 'km' ? 'min' : 'km';
        state._layout = null;
        mountTelemetryChart(containerEl, state);
      };
    }

    const svgEl = containerEl.querySelector(`#v3ChartSvg_${state.uid}`);
    if (!svgEl) return;
    let dragging = false;
    const scrubAtClientX = clientX => {
      const rect = svgEl.getBoundingClientRect();
      if (!rect.width) return;
      const layout = state._layout || (state._layout = computeChartLayout(state));
      const svgX = ((clientX - rect.left) / rect.width) * layout.W;
      const frac = Math.max(0, Math.min(1, (svgX - layout.pad.l) / Math.max(1, layout.pw)));
      const targetVal = frac * layout.maxX;
      let bestIdx = 0;
      let bestDiff = Infinity;
      for (let i = 0; i < layout.coords.length; i++) {
        const d = Math.abs(layout.coords[i].xVal - targetVal);
        if (d < bestDiff) { bestDiff = d; bestIdx = i; }
      }
      state.activeIdx = bestIdx;
      updateTelemetryChartCursor(state);
      if (typeof state.onScrub === 'function') state.onScrub(bestIdx);
    };
    svgEl.addEventListener('pointerdown', ev => {
      dragging = true;
      try { svgEl.setPointerCapture(ev.pointerId); } catch (_) {}
      scrubAtClientX(ev.clientX);
    });
    svgEl.addEventListener('pointermove', ev => {
      if (!dragging) return;
      scrubAtClientX(ev.clientX);
    });
    const stopScrub = () => { dragging = false; };
    svgEl.addEventListener('pointerup', stopScrub);
    svgEl.addEventListener('pointercancel', stopScrub);
  }

  // ---- Photo / Map + Route + Stats + BOND Logo Share Card ----
  function drawSharePolyline(ctx, pts, projectFn, routeColor, casingColor) {
    if (!Array.isArray(pts) || pts.length < 2) return;
    const liftSegs = [];
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][4] === 'lift') liftSegs.push([pts[i - 1], pts[i]]);
    }
    const liftCol = getOutdoorThemeVisuals().liftColor || '#f97316';

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = casingColor || 'rgba(0,0,0,0.62)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const pt = projectFn(p[0], p[1]);
      if (idx === 0 || p[4] === 'lift') ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    ctx.shadowBlur = 6;
    ctx.strokeStyle = routeColor || '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const pt = projectFn(p[0], p[1]);
      if (idx === 0 || p[4] === 'lift') ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();

    if (liftSegs.length) {
      ctx.save();
      ctx.shadowBlur = 4;
      ctx.setLineDash([14, 10]);
      ctx.strokeStyle = liftCol;
      ctx.lineWidth = 6;
      ctx.beginPath();
      liftSegs.forEach(([a, b]) => {
        const pa = projectFn(a[0], a[1]), pb = projectFn(b[0], b[1]);
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const p0 = projectFn(pts[0][0], pts[0][1]);
    const pN = projectFn(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(p0.x, p0.y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(pN.x, pN.y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  function safeShareCanvasDataUrl(canvas) {
    try {
      return canvas.toDataURL('image/png');
    } catch (_) {
      if (shareState) {
        shareState.disableMapTiles = true;
        renderShareCardCanvas();
      }
      return canvas.toDataURL('image/png');
    }
  }

  function renderShareCardCanvas() {
    const canvas = document.getElementById('v3OutShareCanvas');
    if (!canvas || !shareState) return;
    const s = shareState.session;
    const tv = getOutdoorThemeVisuals();
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const pts = Array.isArray(s.points) ? s.points : [];
    const hasPhoto = !!(shareState.photoImg && shareState.photoImg.complete && shareState.photoImg.naturalWidth > 0);
    let renderedMapTiles = false;
    let mapProjectFn = null;

    // 1. Background: User Photo (only route overlay) OR Map Tiles (default when no photo) with theme-matched gradient fallback
    if (hasPhoto) {
      const img = shareState.photoImg;
      const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, tv.bgStops[0]);
      grad.addColorStop(0.5, tv.bgStops[1]);
      grad.addColorStop(1, tv.bgStops[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      if (pts.length >= 2 && !shareState.disableMapTiles && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
        for (const p of pts) {
          if (p[0] < minLat) minLat = p[0];
          if (p[0] > maxLat) maxLat = p[0];
          if (p[1] < minLon) minLon = p[1];
          if (p[1] > maxLon) maxLon = p[1];
        }
        const cLat = (minLat + maxLat) / 2;
        const cLon = (minLon + maxLon) / 2;
        const targetW = W * 0.74;
        const targetH = H * 0.38;
        const normSpanX = Math.max(1e-7, lon2tileX(maxLon, 0) - lon2tileX(minLon, 0));
        const normSpanY = Math.max(1e-7, lat2tileY(minLat, 0) - lat2tileY(maxLat, 0));
        const rawExactZ = Math.log2(Math.min(targetW / (normSpanX * 256), targetH / (normSpanY * 256)));
        const exactZ = Math.max(5, Math.min(20.6, Number.isFinite(rawExactZ) ? rawExactZ : 16));
        const z = Math.max(5, Math.min(18, Math.floor(exactZ)));
        const tilePx = 256 * Math.pow(2, exactZ - z);
        const anchorY = H * 0.35;
        const cx = lon2tileX(cLon, z) * tilePx;
        const cy = lat2tileY(cLat, z) * tilePx;
        mapProjectFn = (lat, lon) => ({
          x: (lon2tileX(lon, z) * tilePx - cx) + W / 2,
          y: (lat2tileY(lat, z) * tilePx - cy) + anchorY
        });

        const minTx = Math.floor((cx - W / 2) / tilePx);
        const maxTx = Math.floor((cx + W / 2) / tilePx);
        const minTy = Math.floor((cy - anchorY) / tilePx);
        const maxTy = Math.floor((cy + (H - anchorY)) / tilePx);
        const maxIdx = Math.pow(2, z);
        const tiles = [];
        for (let tx = minTx; tx <= maxTx; tx++) {
          for (let ty = minTy; ty <= maxTy; ty++) {
            if (ty < 0 || ty >= maxIdx) continue;
            const wrapX = ((tx % maxIdx) + maxIdx) % maxIdx;
            tiles.push({
              tx, ty,
              url: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${ty}/${wrapX}`,
              fallbackUrl: `https://tile.openstreetmap.org/${z}/${wrapX}/${ty}.png`
            });
          }
        }

        let readyCount = 0;
        for (const t of tiles) {
          let img = SHARE_TILE_CACHE.get(t.url);
          if (!img) {
            img = new Image();
            img.crossOrigin = 'anonymous';
            SHARE_TILE_CACHE.set(t.url, img);
            img.onload = () => { img._corsOk = true; renderShareCardCanvas(); };
            img.onerror = () => {
              if (!img.dataset.fb && t.fallbackUrl) {
                img.dataset.fb = '1';
                img.src = t.fallbackUrl;
              }
            };
            img.src = t.url;
          } else if (img.complete && img.naturalWidth > 0 && img._corsOk !== false) {
            readyCount++;
          }
        }

        if (readyCount > 0) {
          renderedMapTiles = true;
          ctx.fillStyle = '#e7edf2';
          ctx.fillRect(0, 0, W, H);
          for (const t of tiles) {
            const img = SHARE_TILE_CACHE.get(t.url);
            if (img && img.complete && img.naturalWidth > 0) {
              try {
                ctx.drawImage(img, t.tx * tilePx - cx + W / 2, t.ty * tilePx - cy + anchorY, tilePx + 0.8, tilePx + 0.8);
              } catch (_) {}
            }
          }
        }
      }
    }

    // Contrast gradient overlays at top & bottom
    const topFade = ctx.createLinearGradient(0, 0, 0, H * 0.36);
    topFade.addColorStop(0, renderedMapTiles ? 'rgba(5,10,18,0.28)' : 'rgba(5,10,18,0.62)');
    topFade.addColorStop(1, 'rgba(5,10,18,0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, W, H * 0.36);

    const botFade = ctx.createLinearGradient(0, H * 0.56, 0, H);
    botFade.addColorStop(0, 'rgba(5,10,18,0)');
    botFade.addColorStop(1, 'rgba(5,10,18,0.86)');
    ctx.fillStyle = botFade;
    ctx.fillRect(0, H * 0.56, W, H * 0.44);

    if (renderedMapTiles) {
      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '600 18px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('© Esri · OSM', W - 28, 38);
    }

    // 2. GPS Route Line automatically matching active Theme
    if (pts.length >= 2) {
      if (renderedMapTiles && mapProjectFn) {
        drawSharePolyline(ctx, pts, mapProjectFn, tv.routeColor, tv.casingColor);
      } else {
        let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
        for (const p of pts) {
          if (p[0] < minLat) minLat = p[0];
          if (p[0] > maxLat) maxLat = p[0];
          if (p[1] < minLon) minLon = p[1];
          if (p[1] > maxLon) maxLon = p[1];
        }
        const boxW = W * 0.78;
        const boxH = H * 0.34;
        const padX = (W - boxW) / 2;
        const padY = 64;
        const midLatRad = ((minLat + maxLat) / 2) * Math.PI / 180;
        const spanX = Math.max(0.0002, (maxLon - minLon) * Math.cos(midLatRad));
        const spanY = Math.max(0.0002, maxLat - minLat);
        const scale = Math.min(boxW / spanX, boxH / spanY);
        const drawnW = spanX * scale;
        const drawnH = spanY * scale;
        const offX = padX + (boxW - drawnW) / 2;
        const offY = padY + (boxH - drawnH) / 2;

        const projectTop = (lat, lon) => ({
          x: offX + ((lon - minLon) * Math.cos(midLatRad)) * scale,
          y: offY + drawnH - (lat - minLat) * scale
        });
        drawSharePolyline(ctx, pts, projectTop, tv.routeColor, tv.casingColor);
      }
    }

    // 3. Bottom-Left: BOND App Icon (theme-aware, never defaulting to petrol) + Name + Date
    const tLogo = tv.logo;
    const blX = 48, blY = H - 156;
    const iconSize = 104;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(blX, blY, iconSize, iconSize, 24);
    ctx.clip();
    if (shareState.logoImg && shareState.logoImg.complete && shareState.logoImg.naturalWidth > 0 && !shareState.logoFailed) {
      if (tv.palette === 'orange') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(blX, blY, iconSize, iconSize);
      }
      ctx.drawImage(shareState.logoImg, blX, blY, iconSize, iconSize);
    } else {
      if (Array.isArray(tLogo.grad)) {
        const lg = ctx.createLinearGradient(blX, blY, blX, blY + iconSize);
        lg.addColorStop(0, tLogo.grad[0]);
        lg.addColorStop(0.5, tLogo.grad[1]);
        lg.addColorStop(1, tLogo.grad[2]);
        ctx.fillStyle = lg;
      } else {
        ctx.fillStyle = tLogo.bg;
      }
      ctx.fillRect(blX, blY, iconSize, iconSize);
      if (tLogo.border) {
        ctx.strokeStyle = tLogo.border;
        ctx.lineWidth = 4;
        ctx.strokeRect(blX + 2, blY + 2, iconSize - 4, iconSize - 4);
      }
      ctx.strokeStyle = tLogo.line;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(blX + 30, blY + 38); ctx.lineTo(blX + 52, blY + 60); ctx.lineTo(blX + 74, blY + 38);
      ctx.moveTo(blX + 52, blY + 60); ctx.lineTo(blX + 34, blY + 86);
      ctx.moveTo(blX + 52, blY + 60); ctx.lineTo(blX + 70, blY + 86);
      ctx.stroke();
      ctx.fillStyle = tLogo.head;
      ctx.beginPath(); ctx.arc(blX + 52, blY + 26, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BOND', blX + iconSize + 20, blY + 50);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 24px sans-serif';
    ctx.fillText(String(s.date || todayIso()), blX + iconSize + 20, blY + 86);

    // 4. Bottom-Right: Workout Stats Panel
    const paceStr = s.sportId === 'cycle' ? `${(Number(s.avgSpeedKmh) || 0).toFixed(1)} km/h` : fmtPace(s.distanceKm, s.durationSec);
    const statLines = [
      { k: 'DISTANZ', v: `${(Number(s.distanceKm) || 0).toFixed(2)} km` },
      { k: 'ZEIT', v: fmtDur(s.durationSec) },
      { k: s.sportId === 'cycle' ? 'Ø TEMPO' : 'Ø PACE', v: paceStr },
      { k: 'HÖHE', v: `+${Math.round(Number(s.elevationGainM) || 0)} m` },
      { k: 'KALORIEN', v: `${Math.round(Number(s.calories) || 0)} kcal` }
    ];
    if ((Number(s.steps) || 0) > 0) statLines.push({ k: 'SCHRITTE', v: String(s.steps) });

    const cardW = 450;
    const cardH = 82 + Math.ceil(statLines.length / 2) * 86;
    const brX = W - cardW - 44;
    const brY = H - cardH - 44;

    ctx.save();
    ctx.fillStyle = 'rgba(10,16,28,0.76)';
    ctx.strokeStyle = tv.panelBorder || 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(brX, brY, cardW, cardH, 24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${s.sportIcon || '🏃'} ${s.sportName}`, brX + 24, brY + 46);

    statLines.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = brX + 24 + col * 210;
      const sy = brY + 96 + row * 86;
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.font = '700 17px sans-serif';
      ctx.fillText(st.k, sx, sy);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 32px sans-serif';
      ctx.fillText(st.v, sx, sy + 36);
    });
    ctx.restore();
  }

  window.v3OutdoorOpenShareCardModal = function (sessionId) {
    ensureOutdoorState();
    const s = S.outdoorSessions.find(x => x.id === sessionId);
    if (!s) return;
    const tv = getOutdoorThemeVisuals();
    const hdrLogo = document.getElementById('v28HeaderLogo');
    const hdrSrc = hdrLogo?.getAttribute('src') || '';
    const reuseHdr = !!(hdrLogo && hdrLogo.complete && hdrLogo.naturalWidth > 0 && hdrSrc.includes('icon-' + tv.palette));
    const logoImg = reuseHdr ? hdrLogo : new Image();
    if (!reuseHdr) {
      logoImg.onload = () => renderShareCardCanvas();
      logoImg.onerror = () => {
        if (shareState) {
          shareState.logoFailed = true;
          renderShareCardCanvas();
        }
      };
      logoImg.src = tv.iconSrc;
    }

    shareState = { session: s, photoImg: null, logoImg, logoFailed: false, disableMapTiles: false };

    v27Modal(`
      <h2>📸 Export- &amp; Share-Karte</h2>
      <p class="mu" style="margin-top:0">Standardmäßig mit Landkarte deiner Strecke – wählst du ein Foto, bleibt nur die Route über deinem Foto.</p>
      <div class="r" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">
        <label class="b g" style="cursor:pointer;margin:0">🖼️ Foto aus Galerie wählen<input type="file" accept="image/*" style="display:none" onchange="v3OutdoorOnSharePhoto(this)"></label>
        <button type="button" class="chip" onclick="v3OutdoorClearSharePhoto()">🗺️ Landkarte</button>
      </div>
      <canvas id="v3OutShareCanvas" width="1080" height="1350" class="v3-out-share-preview"></canvas>
      <div class="r" style="margin-top:10px;gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3OutdoorSaveShareImage()">💾 Bild speichern</button>
        <button type="button" class="b g" style="flex:1" onclick="v3OutdoorShareImage()">📤 Teilen</button>
      </div>
    `, true);
    setTimeout(renderShareCardCanvas, 40);
  };

  window.v3OutdoorOnSharePhoto = function (input) {
    const file = input?.files?.[0];
    if (!file || !shareState) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => { shareState.photoImg = img; renderShareCardCanvas(); };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.v3OutdoorClearSharePhoto = function () {
    if (!shareState) return;
    shareState.photoImg = null;
    renderShareCardCanvas();
  };

  window.v3OutdoorSaveShareImage = async function () {
    const canvas = document.getElementById('v3OutShareCanvas');
    if (!canvas || !shareState) return;
    const filename = `bond-${shareState.session.sportId}-${shareState.session.date}.png`;
    const dataUrl = safeShareCanvasDataUrl(canvas);

    if (window.AndroidBridge && typeof window.AndroidBridge.saveExportImage === 'function') {
      try {
        window.AndroidBridge.saveExportImage(filename, dataUrl);
        if (typeof toast === 'function') toast('✓ Foto-Karte in Galerie (Pictures/BOND) gespeichert');
        return;
      } catch (_) {}
    }

    if (isIosDevice() && navigator.share) {
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: 'BOND Training' });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1000);
    if (typeof toast === 'function') toast(`✓ ${filename} gespeichert`);
  };

  window.v3OutdoorShareImage = async function () {
    const canvas = document.getElementById('v3OutShareCanvas');
    if (!canvas || !shareState) return;
    const filename = `bond-${shareState.session.sportId}-${shareState.session.date}.png`;
    const dataUrl = safeShareCanvasDataUrl(canvas);

    if (window.AndroidBridge && typeof window.AndroidBridge.shareExportImage === 'function') {
      try {
        window.AndroidBridge.shareExportImage(filename, dataUrl);
        if (typeof toast === 'function') toast('✓ Share-Karte bereitgestellt');
        return;
      } catch (_) {}
    }

    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'BOND Training' });
        return;
      }
    } catch (_) {}

    window.v3OutdoorSaveShareImage();
  };
  window.v3OutdoorExportShareImage = window.v3OutdoorSaveShareImage;

  // ---- Exports (GPX 1.1 & CSV) ----
  async function downloadOrShareText(filename, content, mimeType) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.shareExportFile === 'function') {
        window.AndroidBridge.shareExportFile(filename, content, mimeType);
        if (typeof toast === 'function') toast(`✓ ${filename} bereitgestellt`);
        return;
      }
    } catch (_) {}
    if (isIosDevice() && navigator.share) {
      try {
        const file = new File([content], filename, { type: mimeType || 'text/plain;charset=utf-8' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: filename });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1000);
      if (typeof toast === 'function') toast(`✓ ${filename} heruntergeladen`);
    } catch (_) {
      if (typeof toast === 'function') toast('Export fehlgeschlagen');
    }
  }

  window.v3OutdoorExportGpx = function (sessionId) {
    ensureOutdoorState();
    const s = S.outdoorSessions.find(x => x.id === sessionId);
    if (!s) return;
    const startMs = new Date(s.startedAt || (s.date + 'T12:00:00Z')).getTime();
    const trksegs = [];
    let curSeg = [];
    (s.points || []).forEach(p => {
      if (p && p[4] === 'lift' && curSeg.length) {
        trksegs.push(curSeg);
        curSeg = [];
      }
      curSeg.push(p);
    });
    if (curSeg.length) trksegs.push(curSeg);
    const segXml = trksegs.map(seg => {
      const trkpts = seg.map(p => {
        const t = new Date(startMs + (Number(p[3]) || 0) * 1000).toISOString();
        const ele = typeof p[2] === 'number' ? `<ele>${p[2].toFixed(1)}</ele>` : '';
        return `      <trkpt lat="${p[0]}" lon="${p[1]}">${ele}<time>${t}</time></trkpt>`;
      }).join('\n');
      return `    <trkseg>\n${trkpts}\n    </trkseg>`;
    }).join('\n');
    const gpx = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="BOND" xmlns="http://www.topografix.com/GPX/1/1">\n  <metadata><name>${esc(s.sportName)} ${s.date}</name><time>${new Date(startMs).toISOString()}</time></metadata>\n  <trk>\n    <name>${esc(s.sportName)}</name>\n${segXml}\n  </trk>\n</gpx>`;
    downloadOrShareText(`bond-${s.sportId}-${s.date}.gpx`, gpx, 'application/gpx+xml');
  };

  window.v3OutdoorExportCsv = function () {
    ensureOutdoorState();
    const rows = ['Datum,Aktivitaet,Wettkampf,Distanz_km,Dauer_Min,Avg_kmh,Max_kmh,Hoehenmeter_m,Max_Hoehe_m,Kalorien_kcal,Schritte,Kadenz_spm,Gefuehl,Notiz'];
    S.outdoorSessions.slice().sort((a, b) => String(b.startedAt || b.date).localeCompare(String(a.startedAt || a.date))).forEach(s => {
      const safe = txt => `"${String(txt || '').replace(/"/g, '""')}"`;
      rows.push([
        s.date,
        safe(s.sportName),
        s.isCompetition ? 'Ja' : 'Nein',
        (Number(s.distanceKm) || 0).toFixed(2),
        ((Number(s.durationSec) || 0) / 60).toFixed(1),
        (Number(s.avgSpeedKmh) || 0).toFixed(1),
        (Number(s.maxSpeedKmh) || 0).toFixed(1),
        Math.round(Number(s.elevationGainM) || 0),
        s.maxHeightM ?? '',
        Math.round(Number(s.calories) || 0),
        Math.round(Number(s.steps) || 0),
        Math.round(Number(s.avgCadenceSpm) || 0),
        safe(s.feeling || ''),
        safe(s.note || '')
      ].join(','));
    });
    downloadOrShareText(`bond-outdoor-${todayIso()}.csv`, rows.join('\n'), 'text/csv;charset=utf-8');
  };

  window.v3OutdoorDeleteSession = function (sessionId) {
    ensureOutdoorState();
    if (!confirm('Diese Outdoor-Einheit löschen?')) return;
    S.outdoorSessions = S.outdoorSessions.filter(x => x.id !== sessionId);
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3OutdoorToggleCompetition = function (sessionId) {
    ensureOutdoorState();
    const s = S.outdoorSessions.find(x => x.id === sessionId);
    if (!s) return;
    s.isCompetition = !s.isCompetition;
    if (typeof save === 'function') save();
    v3OutdoorOpenSessionModal(sessionId);
    if (typeof render === 'function') render();
  };

  // ---- Große Historien-Karte + Zeitraffer-Replay (~1 km in 3 s) ----
  function redrawHistBigMap() {
    if (!histMapState) return;
    const c = document.getElementById('v3OutBigHistCanvas');
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const dw = Math.max(300, Math.round(rect.width || window.innerWidth || 400));
    const dh = Math.max(220, Math.round(rect.height || 360));
    if (c.width !== dw || c.height !== dh) { c.width = dw; c.height = dh; }
    const s = histMapState.session;
    const pts = histMapState.telemetry?.points || [];
    const idx = typeof histMapState.activeIdx === 'number' ? histMapState.activeIdx : 0;
    const markerPt = pts[idx] || pts[0];
    drawRouteCanvas(c, s.points || [], true, null, {
      zoomDelta: histMapState.zoomDelta,
      panX: histMapState.panX,
      panY: histMapState.panY,
      markerLatLon: markerPt ? [markerPt.lat, markerPt.lon] : null,
      markerIcon: s.sportIcon || '🏃',
      progressIndex: idx
    });
  }

  function updateHistPlayBtn() {
    const btn = document.getElementById('v3OutHistPlayBtn');
    if (!btn || !histMapState) return;
    btn.textContent = histMapState.playing ? '⏸' : '▶';
    btn.classList.toggle('on', !!histMapState.playing);
  }

  function stopHistReplayAnim() {
    if (histMapState?.rafId) {
      cancelAnimationFrame(histMapState.rafId);
      histMapState.rafId = null;
    }
    if (histMapState) histMapState.playing = false;
    updateHistPlayBtn();
  }

  function stepHistReplay(ts) {
    if (!histMapState || !histMapState.playing) return;
    const pts = histMapState.telemetry?.points || [];
    if (pts.length < 2) { stopHistReplayAnim(); return; }
    if (!histMapState.lastTs) histMapState.lastTs = ts;
    const dt = Math.max(0, Math.min(200, ts - histMapState.lastTs));
    histMapState.lastTs = ts;
    histMapState.progress = Math.min(1, histMapState.progress + dt / histMapState.baseDurMs);

    const totalKm = histMapState.telemetry.totalKm || 0;
    let idx = Math.round(histMapState.progress * (pts.length - 1));
    if (totalKm > 0.01) {
      const targetKm = histMapState.progress * totalKm;
      let best = idx, bestD = Infinity;
      for (let i = 0; i < pts.length; i++) {
        const d = Math.abs(pts[i].cumKm - targetKm);
        if (d < bestD) { bestD = d; best = i; }
      }
      idx = best;
    }
    if (idx !== histMapState.activeIdx) {
      histMapState.activeIdx = idx;
      histMapState.chartState.activeIdx = idx;
      updateTelemetryChartCursor(histMapState.chartState);
      redrawHistBigMap();
    }
    if (histMapState.progress >= 1) {
      stopHistReplayAnim();
      return;
    }
    histMapState.rafId = requestAnimationFrame(stepHistReplay);
  }

  window.v3OutdoorHistMapTogglePlay = function () {
    if (!histMapState) return;
    if (histMapState.playing) {
      stopHistReplayAnim();
      return;
    }
    if (histMapState.progress >= 0.995) {
      histMapState.progress = 0;
      histMapState.activeIdx = 0;
      histMapState.chartState.activeIdx = 0;
      updateTelemetryChartCursor(histMapState.chartState);
      redrawHistBigMap();
    }
    histMapState.playing = true;
    histMapState.lastTs = 0;
    updateHistPlayBtn();
    histMapState.rafId = requestAnimationFrame(stepHistReplay);
  };

  window.v3OutdoorCloseHistoryBigMap = function () {
    stopHistReplayAnim();
    histMapState = null;
    document.getElementById('v3OutHistMapOverlay')?.remove();
  };

  window.v3OutdoorOpenHistoryBigMap = function (sessionId, autoPlay) {
    ensureOutdoorState();
    const s = S.outdoorSessions.find(x => x.id === sessionId);
    if (!s || !Array.isArray(s.points) || s.points.length < 2) return;
    v3OutdoorCloseHistoryBigMap();

    const telemetry = buildSessionTelemetry(s);
    const totalKm = telemetry.totalKm || Number(s.distanceKm) || 0.5;
    const baseDurMs = Math.max(4000, Math.min(45000, Math.round(Math.max(0.5, totalKm) * 3000)));
    const chartState = {
      uid: 'hist_' + s.id,
      session: s,
      telemetry,
      metric: (s.sportId === 'cycle' || s.sportId === 'nordic_ski') ? 'speed' : 'pace',
      xAxis: 'min',
      activeIdx: 0,
      onScrub: idx => {
        if (!histMapState) return;
        stopHistReplayAnim();
        histMapState.activeIdx = idx;
        const pts = histMapState.telemetry.points;
        const kmTotal = histMapState.telemetry.totalKm || 0;
        histMapState.progress = kmTotal > 0.01 && pts[idx]
          ? Math.max(0, Math.min(1, pts[idx].cumKm / kmTotal))
          : (pts.length > 1 ? idx / (pts.length - 1) : 0);
        redrawHistBigMap();
      }
    };
    histMapState = {
      session: s,
      telemetry,
      chartState,
      zoomDelta: 0,
      panX: 0,
      panY: 0,
      activeIdx: 0,
      progress: 0,
      baseDurMs,
      playing: false,
      lastTs: 0,
      rafId: null
    };

    const ov = document.createElement('div');
    ov.id = 'v3OutHistMapOverlay';
    ov.className = 'v3-out-bigmap-overlay';
    ov.style.zIndex = '10015';
    ov.innerHTML = `
      <div class="v3-out-bigmap-head">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
          <div>
            <div style="font-weight:800;font-size:15px">${esc(s.sportIcon || '🏃')} ${esc(s.sportName)} · ${esc(s.date)}</div>
            <div class="mu" style="font-size:12px">${(Number(s.distanceKm) || 0).toFixed(2)} km · ${fmtDur(s.durationSec)}</div>
          </div>
          <button type="button" class="chip" onclick="v3OutdoorCloseHistoryBigMap()">✕ Schließen</button>
        </div>
      </div>
      <div class="v3-out-bigmap-stage">
        <canvas id="v3OutBigHistCanvas" style="width:100%;height:100%;display:block;touch-action:none;cursor:grab"></canvas>
        <div class="v3-out-bigmap-playbar">
          <button type="button" id="v3OutHistPlayBtn" class="b" onclick="v3OutdoorHistMapTogglePlay()" aria-label="Zeitraffer starten oder pausieren">▶</button>
        </div>
      </div>
      <div id="v3OutHistChartBox" class="v3-out-bigmap-dock"></div>`;
    document.body.appendChild(ov);

    const dock = document.getElementById('v3OutHistChartBox');
    mountTelemetryChart(dock, chartState);
    attachInteractiveMapControls(document.getElementById('v3OutBigHistCanvas'), () => histMapState, redrawHistBigMap);

    requestAnimationFrame(() => {
      redrawHistBigMap();
      if (autoPlay) v3OutdoorHistMapTogglePlay();
    });
  };

  window.v3OutdoorOpenSessionModal = function (sessionId) {
    ensureOutdoorState();
    const s = S.outdoorSessions.find(x => x.id === sessionId);
    if (!s) return;
    const canvasId = 'v3OutDetMap_' + s.id;
    const chartBoxId = 'v3OutDetChart_' + s.id;
    const hasTrack = Array.isArray(s.points) && s.points.length >= 2;
    v27Modal(`
      <h2 style="margin-bottom:4px">${esc(s.sportIcon || '🏃')} ${esc(s.sportName)}</h2>
      ${buildOutdoorModernSummaryHtml(s, canvasId, false)}
      ${hasTrack ? `<div id="${chartBoxId}" class="v3-out-chart-card"></div>` : ''}
      ${Array.isArray(s.splits) && s.splits.length ? `<div style="margin-top:8px"><b>Km-Splits:</b> <div class="r" style="gap:5px;flex-wrap:wrap;margin-top:4px">${s.splits.map(sp => `<span class="pill">km ${sp.km}: ${fmtDur(sp.sec)}</span>`).join('')}</div></div>` : ''}
      ${s.note ? `<p class="mu" style="margin-top:8px">📝 ${esc(s.note)}</p>` : ''}
      <div class="r" style="margin-top:12px;gap:8px;flex-wrap:wrap">
        <button type="button" class="b" onclick="v3OutdoorOpenShareCardModal('${esc(s.id)}')">📸 Export-Karte</button>
        <button type="button" class="chip ${s.isCompetition ? 'on' : ''}" onclick="v3OutdoorToggleCompetition('${esc(s.id)}')">🏆 ${s.isCompetition ? 'Wettkampf ✓' : 'Als Wettkampf'}</button>
        ${Array.isArray(s.points) && s.points.length ? `<button type="button" class="chip" onclick="v3OutdoorExportGpx('${esc(s.id)}')">🗺 GPX</button>` : ''}
        <button type="button" class="chip" onclick="v3OutdoorDeleteSession('${esc(s.id)}');v27CloseModal()">🗑 Löschen</button>
      </div>
    `, true);
    setTimeout(() => {
      const c = document.getElementById(canvasId);
      if (c) drawRouteCanvas(c, s.points || [], true);
      if (hasTrack) {
        const telemetry = buildSessionTelemetry(s);
        const box = document.getElementById(chartBoxId);
        if (box && telemetry.points.length >= 2) {
          mountTelemetryChart(box, {
            uid: 'det_' + s.id,
            session: s,
            telemetry,
            metric: (s.sportId === 'cycle' || s.sportId === 'nordic_ski') ? 'speed' : 'pace',
            xAxis: 'min',
            activeIdx: null,
            onScrub: idx => {
              const canvas = document.getElementById(canvasId);
              const pt = telemetry.points[idx];
              if (canvas && pt) {
                drawRouteCanvas(canvas, s.points || [], true, null, {
                  markerLatLon: [pt.lat, pt.lon],
                  markerIcon: s.sportIcon || '🏃',
                  progressIndex: idx
                });
              }
            }
          });
        }
      }
    }, 30);
  };

  // ---- Famous Distance Forecasts (5k / 10k / 21.1k / 42.2k) & Progressive Readiness ----
  function renderDistancePredictionsHtml() {
    ensureOutdoorState();
    const today = todayIso();
    const cutoff90 = addDaysIso(today, -90);
    const cutoff56 = addDaysIso(today, -56);
    const cutoff28 = addDaysIso(today, -28);

    const isRunSession = s => s && (s.sportId === 'run' || /run|lauf/i.test(s.sportName || ''));

    const qualRuns90 = S.outdoorSessions.filter(s => {
      if (!isRunSession(s) || String(s.date || '') < cutoff90) return false;
      const dist = Number(s.distanceKm);
      const sec = Number(s.durationSec);
      const avgKmh = sec > 0 ? (dist * 3600) / sec : 0;
      if (s.isCompetition && dist >= 3.0 && sec >= 600) return true;
      return dist >= 2.5 && sec >= 720 && avgKmh >= 6.0;
    });

    const distinctDays = new Set(qualRuns90.map(r => r.date)).size;
    const totalQualKm = qualRuns90.reduce((a, x) => a + Number(x.distanceKm), 0);
    const compRuns = qualRuns90.filter(s => s.isCompetition && Number(s.distanceKm) >= 3.0);
    const hasCalibrated = compRuns.length > 0 || (qualRuns90.length >= 3 && distinctDays >= 2 && totalQualKm >= 12);

    if (!hasCalibrated) {
      return `
        <div style="margin-top:10px;padding:10px;border-radius:12px;background:var(--bg);border:1px solid var(--bd)">
          <div style="font-size:13px;font-weight:700;margin-bottom:4px">🏆 Distanz-Prognosen <span class="bond-count-pill">Kalibrierung läuft</span></div>
          <div class="mu" style="font-size:12px;line-height:1.4">
            Für verlässliche Zielzeiten werden noch zu wenige Daten gespeichert – erst ab <b>3 Läufen ≥ 2,5 km</b> an mind. <b>2 Tagen</b> und <b>12 km</b> Gesamtumfang (oder 1 Wettkampf ≥ 3 km) startet die Prognose.
          </div>
          <div class="r" style="gap:6px;flex-wrap:wrap;margin-top:6px">
            <span class="pill">Läufe: ${qualRuns90.length}/3</span>
            <span class="pill">Lauftage: ${distinctDays}/2</span>
            <span class="pill">Basis-km: ${totalQualKm.toFixed(1)}/12,0 km</span>
          </div>
        </div>`;
    }

    const sourceRuns = compRuns.length ? compRuns : qualRuns90;
    const projected10ks = sourceRuns.map(r => ({
      r,
      p10: Number(r.durationSec) * Math.pow(10 / Number(r.distanceKm), 1.06)
    })).sort((a, b) => a.p10 - b.p10);
    const topPool = projected10ks.slice(0, Math.min(3, projected10ks.length));
    const ref10kSec = topPool.reduce((a, x) => a + x.p10, 0) / topPool.length;

    const runs4w = qualRuns90.filter(s => String(s.date || '') >= cutoff28);
    const earliest4w = runs4w.reduce((minD, x) => (!minD || String(x.date) < minD ? String(x.date) : minD), '');
    const activeWeeks = earliest4w ? Math.max(1, Math.min(4, Math.ceil((daysBetweenIso(earliest4w, today) + 1) / 7))) : 1;
    const avgWeeklyKm = runs4w.reduce((a, x) => a + Number(x.distanceKm), 0) / activeWeeks;
    const runs8w = qualRuns90.filter(s => String(s.date || '') >= cutoff56);
    const longestRunKm = runs8w.reduce((m, x) => Math.max(m, Number(x.distanceKm)), 0);

    const targets = [
      {
        km: 5, label: '5 km',
        unlocked: longestRunKm >= 3.0,
        lockHint: 'Ab 3,0 km Lauf',
        readiness: () => ({ cls: 'v3-out-badge-ok', txt: '✅ Startklar' })
      },
      {
        km: 10, label: '10 km',
        unlocked: longestRunKm >= 6.0 && totalQualKm >= 18,
        lockHint: 'Frei ab ~6 km Lauf & 18 km',
        readiness: () => (longestRunKm >= 7.5 && avgWeeklyKm >= 14
          ? { cls: 'v3-out-badge-ok', txt: '✅ Bereit' }
          : { cls: 'v3-out-badge-warn', txt: '🟡 Aufbau läuft' })
      },
      {
        km: 21.1, label: '21,1 km',
        unlocked: longestRunKm >= 12.0 && avgWeeklyKm >= 18,
        lockHint: 'Frei ab ~12 km Long-Run',
        readiness: () => (longestRunKm >= 15 && avgWeeklyKm >= 24
          ? { cls: 'v3-out-badge-ok', txt: '✅ Bereit' }
          : { cls: 'v3-out-badge-warn', txt: '🟡 Solide Basis' })
      },
      {
        km: 42.2, label: '42,2 km',
        unlocked: longestRunKm >= 22.0 && avgWeeklyKm >= 32,
        lockHint: 'Frei ab ~22 km Long-Run',
        readiness: () => (longestRunKm >= 28 && avgWeeklyKm >= 42
          ? { cls: 'v3-out-badge-ok', txt: '✅ Bereit' }
          : { cls: 'v3-out-badge-warn', txt: '🟡 Aufbau nötig' })
      }
    ];

    return `
      <div style="margin-top:10px;padding:10px;border-radius:12px;background:var(--bg);border:1px solid var(--bd)">
        <div style="font-size:13px;font-weight:700;margin-bottom:6px">🏆 Distanz-Prognosen <span class="bond-count-pill">${compRuns.length ? 'Basis: Wettkampf-Läufe' : 'Basis: Top-Läufe · 🏆 markierbar'}</span></div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">
          ${targets.map(t => {
            if (!t.unlocked) {
              return `
                <div style="padding:7px 8px;border-radius:10px;border:1px dashed var(--bd);background:var(--card);opacity:.86">
                  <div class="r" style="justify-content:space-between;align-items:center"><b>${t.label}</b><span class="mu" style="font-size:12px">🔒</span></div>
                  <div class="mu" style="font-size:11px;margin-top:2px">${t.lockHint}</div>
                </div>`;
            }
            const predSec = Math.round(ref10kSec * Math.pow(t.km / 10, 1.06));
            const st = t.readiness();
            return `
              <div style="padding:7px 8px;border-radius:10px;border:1px solid var(--bd);background:var(--card)">
                <div class="r" style="justify-content:space-between;align-items:center"><b>${t.label}</b><span><b>${fmtDur(predSec)}</b></span></div>
                <div class="mu" style="font-size:11px">${fmtPace(t.km, predSec)} · <span class="pill ${st.cls}" style="padding:1px 6px;font-size:10px">${st.txt}</span></div>
              </div>`;
          }).join('')}
        </div>
        <div class="mu" style="font-size:11px;margin-top:6px">Längster Lauf (8 Wo.): ${longestRunKm.toFixed(1)} km · Ø Wochenumfang: ${avgWeeklyKm.toFixed(1)} km/Wo.</div>
      </div>`;
  }

  // ---- Performance Plans (Running + Cycling, Target Speed/Time/Km, BPM/Gong Intervals, Adaptive Level-Up) ----
  function buildPerfSchedule(plan) {
    const sport = findSport(plan.sportId || 'run');
    const isCycle = sport.id === 'cycle';
    const cfg = LEVEL_CONFIG[plan.level] || LEVEL_CONFIG['Amateur'];
    const lvlTier = Math.max(0, LEVEL_LIST.indexOf(plan.level));
    const totalDays = Math.max(7, daysBetweenIso(plan.startDate, plan.targetDate));
    const totalWeeks = Math.max(1, Math.min(26, Math.ceil(totalDays / 7)));
    const targetKm = Math.max(1, Number(plan.targetKm) || (isCycle ? 40 : 10));
    const goalSpeed = Number(plan.targetSpeedKmh) > 1 ? Number(plan.targetSpeedKmh) : (isCycle ? 26 : 12);
    const curSpeed = Number(plan.baselineSpeedKmh) > 1 ? Number(plan.baselineSpeedKmh) : Math.max(isCycle ? 14 : 7.5, goalSpeed * 0.84);
    const roundHalf = v => Math.round(v * 2) / 2;
    const isLongTarget = isCycle ? targetKm > 55 : targetKm > 15;
    const easyStart = isLongTarget ? (isCycle ? 0.35 : 0.34) : [0.60, 0.72, 0.85, 0.90, 0.95, 1.00, 1.05][Math.min(6, lvlTier)];
    const ivStart = isLongTarget ? (isCycle ? 0.30 : 0.28) : [0.55, 0.70, 0.82, 0.88, 0.92, 0.98, 1.02][Math.min(6, lvlTier)];
    const longStart = isLongTarget ? (targetKm >= 30 ? 0.52 : 0.65) : [0.85, 1.02, 1.22, 1.28, 1.35, 1.42, 1.50][Math.min(6, lvlTier)];
    const weeks = [];

    for (let w = 1; w <= totalWeeks; w++) {
      const progress = totalWeeks === 1 ? 1 : (w - 1) / (totalWeeks - 1);
      const isFinalWeek = (w === totalWeeks);
      const isDeload = (!isFinalWeek && totalWeeks >= 4 && w % 4 === 0);
      const weekTargetSpeed = curSpeed + (goalSpeed - curSpeed) * progress;
      const ivSpeed = Math.round(weekTargetSpeed * 1.08 * 10) / 10;
      const tempoSpeed = Math.round(weekTargetSpeed * 0.99 * 10) / 10;
      const easySpeed = Math.round(weekTargetSpeed * 0.80 * 10) / 10;
      const ramp = Math.pow(progress, 0.85);
      const deloadScale = isDeload ? 0.75 : isFinalWeek ? 0.82 : 1.0;

      const count = cfg.sessionsPerWeek;
      const wStart = addDaysIso(plan.startDate, (w - 1) * 7);
      const sessions = [];
      for (let i = 0; i < count; i++) {
        const key = `${sport.id}_w${w}_r${i}`;
        if (isFinalWeek && i === count - 1) {
          const gTime = plan.targetTimeSec ? ` in ${fmtDur(plan.targetTimeSec)}` : '';
          sessions.push({
            key, date: plan.targetDate, type: 'goal', isInterval: false,
            title: `🏁 Ziel-Test (${targetKm} km${gTime})`,
            km: targetKm,
            targetHint: `Ziel: ${goalSpeed.toFixed(1)} km/h (${fmtPaceFromSpeed(goalSpeed)})`
          });
          continue;
        }
        const rDate = addDaysIso(wStart, cfg.days[i % cfg.days.length] ?? i);
        if (i === count - 1) {
          const rawLong = targetKm * (longStart + (isLongTarget ? 0.25 : 0.22) * ramp) * deloadScale;
          const longKm = roundHalf(Math.max(isCycle ? 12 : 3, isLongTarget ? Math.min(isCycle ? 130 : 34, rawLong) : rawLong));
          sessions.push({
            key, date: rDate, type: 'long', isInterval: false,
            title: isDeload ? (isCycle ? '🌿 Lockere Ausfahrt' : '🌿 Lockerer langer Lauf') : (isCycle ? '🛣 Lange Grundlagen-Ausfahrt' : '🛣 Langer Ausdauerlauf'),
            km: longKm,
            targetHint: `Ruhig: ca. ${easySpeed.toFixed(1)} km/h (${fmtPaceFromSpeed(easySpeed)})`
          });
        } else if (i === 1 && !isDeload && !isFinalWeek) {
          const rawIv = targetKm * (ivStart + 0.18 * ramp);
          const ivKm = roundHalf(Math.max(isCycle ? 10 : 2.5, isLongTarget ? Math.min(isCycle ? 45 : 14, rawIv) : rawIv));
          const rounds = Math.min(12, 4 + Math.floor(w / 2));
          const easyBpm = isCycle ? 84 : 152;
          const fastBpm = isCycle ? 102 : 176;
          sessions.push({
            key, date: rDate, type: 'interval', isInterval: true,
            title: isCycle ? '🎵 Rad-Intervall' : '🎵 Lauf-Intervall',
            km: ivKm,
            targetHint: `${rounds}× 60s Tempo (~${ivSpeed.toFixed(1)} km/h · ${fmtPaceFromSpeed(ivSpeed)}) / 60s locker`,
            ivPreset: { warmupMin: 5, highSec: 60, lowSec: 60, rounds, cooldownMin: 4, easyBpm, fastBpm, metronomeOn: true, targetHint: `Ziel Tempo: ${ivSpeed.toFixed(1)} km/h (${fmtPaceFromSpeed(ivSpeed)})` }
          });
        } else if (i === 2 && count >= 4 && !isDeload) {
          const rawTmp = targetKm * (easyStart + 0.16 * ramp);
          const tmpKm = roundHalf(Math.max(isCycle ? 10 : 2.5, isLongTarget ? Math.min(isCycle ? 55 : 16, rawTmp) : rawTmp));
          sessions.push({
            key, date: rDate, type: 'tempo', isInterval: false,
            title: isCycle ? '⚡ Schnelle Schwellen-Fahrt' : '⚡ Tempodauerlauf / Fahrtspiel',
            km: tmpKm,
            targetHint: `Zügig: ca. ${tempoSpeed.toFixed(1)} km/h (${fmtPaceFromSpeed(tempoSpeed)})`
          });
        } else {
          const rawEasy = targetKm * (easyStart + 0.15 * ramp) * deloadScale;
          const easyKm = roundHalf(Math.max(isCycle ? 8 : 2, isLongTarget ? Math.min(isCycle ? 50 : 15, rawEasy) : rawEasy));
          sessions.push({
            key, date: rDate, type: 'easy', isInterval: false,
            title: isCycle ? '🌿 Lockere Basis-Tour' : '🌿 Lockerer Grundlagelauf',
            km: easyKm,
            targetHint: `Locker: ca. ${easySpeed.toFixed(1)} km/h (${fmtPaceFromSpeed(easySpeed)})`
          });
        }
      }
      const sumKm = Math.round(sessions.reduce((a, r) => a + r.km, 0) * 10) / 10;
      weeks.push({ week: w, isDeload, isFinalWeek, totalKm: sumKm, runs: sessions });
    }
    return weeks;
  }

  function detectLevelUpSuggestion(plan) {
    ensureOutdoorState();
    const curIdx = LEVEL_LIST.indexOf(plan.level);
    if (curIdx < 0 || curIdx >= LEVEL_LIST.length - 1) return null;
    const recent = S.outdoorSessions
      .filter(s => s.sportId === plan.sportId && String(s.date || '') >= String(plan.startDate || ''))
      .sort((a, b) => String(b.startedAt || b.date).localeCompare(String(a.startedAt || a.date)));
    if (!recent.length) return null;
    const latest = recent[0];
    if (plan.dismissedUpgradeForId === latest.id) return null;
    const easyStreak = recent.slice(0, 2).filter(x => x.feeling === 'locker').length;
    const fastAndGood = latest.feeling !== 'hart' && plan.baselineSpeedKmh && latest.avgSpeedKmh >= Math.max(plan.baselineSpeedKmh * 1.07, 1);
    if (latest.feeling === 'locker' || easyStreak >= 2 || fastAndGood) {
      return {
        nextLevel: LEVEL_LIST[curIdx + 1],
        sessionId: latest.id,
        reason: latest.feeling === 'locker'
          ? `Letzte Einheit (${latest.distanceKm.toFixed(1)} km) fühlte sich locker an.`
          : `Starke Pace/Geschwindigkeit (${latest.avgSpeedKmh.toFixed(1)} km/h) – bereit für die nächste Stufe!`
      };
    }
    return null;
  }

  window.v3OutdoorApplyLevelUp = function (sportId, nextLevel) {
    ensureOutdoorState();
    const p = S.outdoorPerfPlans[sportId];
    if (!p) return;
    p.level = nextLevel;
    p.weeks = buildPerfSchedule(p);
    if (typeof save === 'function') save();
    if (typeof toast === 'function') toast(`🚀 Stufe auf „${nextLevel}“ erhöht!`);
    if (typeof render === 'function') render();
  };

  window.v3OutdoorDismissLevelUp = function (sportId, sessionId) {
    ensureOutdoorState();
    const p = S.outdoorPerfPlans[sportId];
    if (!p) return;
    p.dismissedUpgradeForId = sessionId;
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3OutdoorSyncGoalFields = function (source) {
    const km = Math.max(0.5, Number(document.getElementById('ppKm')?.value) || 0);
    const timeEl = document.getElementById('ppTime');
    const spdEl = document.getElementById('ppSpeed');
    const paceLbl = document.getElementById('ppPaceHint');
    if (!timeEl || !spdEl) return;
    if (source === 'speed') {
      const spd = Math.max(1, Number(spdEl.value) || 10);
      const sec = Math.round((km / spd) * 3600);
      timeEl.value = fmtDur(sec);
    } else {
      const sec = parseDurToSec(timeEl.value, 900);
      if (sec > 0 && km > 0) spdEl.value = (Math.round((km / (sec / 3600)) * 10) / 10);
    }
    if (paceLbl) {
      const spdNow = Number(spdEl.value) || 0;
      paceLbl.textContent = spdNow > 0 ? `Entspricht Pace: ${fmtPaceFromSpeed(spdNow)}` : '';
    }
  };

  window.v3OutdoorOpenPerfPlanModal = function (sportId) {
    ensureOutdoorState();
    const sid = sportId === 'cycle' ? 'cycle' : 'run';
    const isCycle = sid === 'cycle';
    const existing = S.outdoorPerfPlans[sid];
    const defKm = isCycle ? 30 : 4.2;
    const defSec = isCycle ? 3600 : 900; // 30 km in 60:00 or 4.2 km in 15:00
    const cur = existing || {
      targetKm: defKm,
      targetTimeSec: defSec,
      targetSpeedKmh: Math.round((defKm / (defSec / 3600)) * 10) / 10,
      targetDate: addDaysIso(todayIso(), 56),
      level: S?.defaultPlanLevel || 'Amateur',
      baselineSpeedKmh: ''
    };
    const lvls = (typeof PROG_LEVELS !== 'undefined' ? PROG_LEVELS : LEVEL_LIST);
    const recentBest = S.outdoorSessions
      .filter(s => s.sportId === sid && Number(s.avgSpeedKmh) > 1)
      .sort((a, b) => Number(b.avgSpeedKmh) - Number(a.avgSpeedKmh))[0];

    v27Modal(`
      <h2>${isCycle ? '🚴 Rad-Leistungsplan' : '🏃 Lauf-Leistungsplan'}</h2>
      <p class="mu" style="margin-top:0">Definiere Zieldistanz &amp; Zielzeit oder Zielgeschwindigkeit (z. B. 4,2 km in 15:00). Der Plan wechselt zwischen Intervallen (mit BPM/Gong), Tempofahrten/-läufen und ruhiger Grundlage.</p>
      <div class="v3-form-grid-3" style="margin-bottom:8px">
        <label>Ziel-Distanz (km)<input id="ppKm" type="number" step="0.1" min="1" max="250" value="${cur.targetKm}" oninput="v3OutdoorSyncGoalFields('km')"></label>
        <label>Zielzeit (mm:ss)<input id="ppTime" value="${fmtDur(cur.targetTimeSec || defSec)}" oninput="v3OutdoorSyncGoalFields('time')"></label>
        <label>Ziel-km/h<input id="ppSpeed" type="number" step="0.1" min="2" max="70" value="${cur.targetSpeedKmh}" oninput="v3OutdoorSyncGoalFields('speed')"></label>
      </div>
      <div id="ppPaceHint" class="mu" style="font-size:12px;margin:-2px 0 8px">Entspricht Pace: ${fmtPaceFromSpeed(cur.targetSpeedKmh)}</div>
      <div class="v3-form-grid-2" style="margin-bottom:8px">
        <label>Aktuelles Ist-Tempo (km/h, opt.)<input id="ppBaseSpd" type="number" step="0.1" min="2" max="70" placeholder="${recentBest ? recentBest.avgSpeedKmh.toFixed(1) : 'z. B. 10.5'}" value="${cur.baselineSpeedKmh || (recentBest ? recentBest.avgSpeedKmh.toFixed(1) : '')}"></label>
        <label>Ziel-Datum<input id="ppDate" type="date" min="${addDaysIso(todayIso(), 7)}" value="${cur.targetDate}"></label>
      </div>
      <label>Intensitätsstufe<select id="ppLvl">${lvls.map(l => `<option value="${esc(l)}" ${cur.level === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <div class="r" style="gap:8px;margin-top:12px">
        <button type="button" class="b" style="flex:1" onclick="v3OutdoorSavePerfPlan('${esc(sid)}')">✓ Plan erstellen</button>
        <button type="button" class="chip" onclick="v3OutdoorStartCalibration('${esc(sid)}')">🎯 Test-Einheit jetzt</button>
      </div>
    `, true);
  };

  window.v3OutdoorStartCalibration = function (sportId) {
    v3OutdoorSavePerfPlan(sportId, true);
    v3OutdoorStartSport(sportId, null, sportId);
  };

  window.v3OutdoorSavePerfPlan = function (sportId, skipToast) {
    ensureOutdoorState();
    const sid = sportId === 'cycle' ? 'cycle' : 'run';
    const targetKm = Math.max(1, Number(document.getElementById('ppKm')?.value) || (sid === 'cycle' ? 30 : 5));
    const targetTimeSec = Math.max(60, parseDurToSec(document.getElementById('ppTime')?.value, sid === 'cycle' ? 3600 : 900));
    const targetSpeedKmh = Math.round((targetKm / (targetTimeSec / 3600)) * 10) / 10;
    const baseRaw = Number(document.getElementById('ppBaseSpd')?.value);
    const targetDate = document.getElementById('ppDate')?.value || addDaysIso(todayIso(), 56);
    const level = document.getElementById('ppLvl')?.value || 'Amateur';
    if (!skipToast && daysBetweenIso(todayIso(), targetDate) < 7) return toast?.('Ziel-Datum bitte mindestens 7 Tage in die Zukunft legen');

    const plan = {
      sportId: sid,
      targetKm,
      targetTimeSec,
      targetSpeedKmh,
      targetDate,
      startDate: S.outdoorPerfPlans[sid]?.startDate || todayIso(),
      level,
      baselineSpeedKmh: baseRaw > 1 ? baseRaw : (S.outdoorPerfPlans[sid]?.baselineSpeedKmh || null),
      baselineLabel: S.outdoorPerfPlans[sid]?.baselineLabel || null,
      completedKeys: S.outdoorPerfPlans[sid]?.completedKeys || {},
      dismissedUpgradeForId: S.outdoorPerfPlans[sid]?.dismissedUpgradeForId || null
    };
    plan.scheduleVersion = 2;
    plan.weeks = buildPerfSchedule(plan);
    S.outdoorPerfPlans[sid] = plan;
    if (typeof save === 'function') save();
    v27CloseModal();
    if (!skipToast) {
      if (typeof toast === 'function') toast(`✓ ${sid === 'cycle' ? 'Rad' : 'Lauf'}-Leistungsplan erstellt!`);
      if (typeof render === 'function') render();
    }
  };

  window.v3OutdoorDeletePerfPlan = function (sportId) {
    ensureOutdoorState();
    if (!confirm('Leistungsplan wirklich entfernen?')) return;
    delete S.outdoorPerfPlans[sportId];
    if (sportId === 'run') S.runningGoalPlan = null;
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3OutdoorTogglePlanRun = function (key, sportId) {
    ensureOutdoorState();
    const sid = sportId || 'run';
    const p = S.outdoorPerfPlans[sid];
    if (!p) return;
    p.completedKeys = p.completedKeys || {};
    if (p.completedKeys[key]) delete p.completedKeys[key];
    else p.completedKeys[key] = 'manual_' + todayIso();
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3OutdoorStartPlanSession = function (sportId, weekIdx, runIdx) {
    ensureOutdoorState();
    const p = S.outdoorPerfPlans[sportId];
    const weeks = p?.weeks || buildPerfSchedule(p);
    const run = weeks?.[weekIdx]?.runs?.[runIdx];
    if (!run) return v3OutdoorStartSport(sportId);
    if (run.isInterval) v3OutdoorOpenIntervalModal(sportId, run.key, run.ivPreset);
    else v3OutdoorStartSport(sportId, run.key);
  };

  function renderSinglePerfPlanCard(sportId) {
    const p = S.outdoorPerfPlans[sportId];
    const isCycle = sportId === 'cycle';
    if (!p) return '';

    if (p.scheduleVersion !== 2) {
      p.weeks = buildPerfSchedule(p);
      p.scheduleVersion = 2;
    }
    const weeks = Array.isArray(p.weeks) && p.weeks.length ? p.weeks : buildPerfSchedule(p);
    const doneKeys = p.completedKeys || {};
    const totalRuns = weeks.reduce((a, w) => a + w.runs.length, 0);
    const doneCount = Object.keys(doneKeys).length;
    const curWeekIdx = Math.max(0, Math.min(weeks.length - 1, Math.floor(Math.max(0, daysBetweenIso(p.startDate, todayIso())) / 7)));
    const curWeek = weeks[curWeekIdx];
    const suggestion = detectLevelUpSuggestion(p);

    return `
      <div class="c">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0">${isCycle ? '🚴' : '🏃'} Leistungsplan · ${p.targetKm} km in ${fmtDur(p.targetTimeSec)} <span class="bond-count-pill">${p.targetSpeedKmh} km/h</span></h3>
            <div class="mu" style="font-size:12px">Ziel: ${esc(p.targetDate)} · Stufe: ${esc(p.level)} · ${doneCount}/${totalRuns} Einheiten${p.baselineSpeedKmh ? ` · Ist-Stand: ${Number(p.baselineSpeedKmh).toFixed(1)} km/h` : ''}</div>
          </div>
          <div class="r" style="gap:6px">
            <button type="button" class="chip" onclick="v3OutdoorOpenPerfPlanModal('${esc(sportId)}')">✏️ Anpassen</button>
            <button type="button" class="chip" onclick="v3OutdoorDeletePerfPlan('${esc(sportId)}')">🗑</button>
          </div>
        </div>
        ${suggestion ? `
          <div style="margin:8px 0;padding:10px;border-radius:10px;background:rgba(22,163,74,.11);border:1px solid rgba(22,163,74,.35)">
            <div style="font-size:13px"><b>💡 Steigerungs-Vorschlag:</b> ${esc(suggestion.reason)}</div>
            <div class="r" style="margin-top:6px;gap:6px">
              <button type="button" class="b" style="padding:6px 12px;font-size:12px" onclick="v3OutdoorApplyLevelUp('${esc(sportId)}','${esc(suggestion.nextLevel)}')">⬆ Auf „${esc(suggestion.nextLevel)}“ steigern</button>
              <button type="button" class="chip" onclick="v3OutdoorDismissLevelUp('${esc(sportId)}','${esc(suggestion.sessionId)}')">Beibehalten</button>
            </div>
          </div>` : ''}
        ${!p.baselineSpeedKmh ? `<div style="margin:8px 0;padding:8px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)" class="r"><span class="mu" style="flex:1;font-size:12px">Noch kein Ist-Tempo hinterlegt – trage dein Tempo ein oder starte einen kurzen Test.</span><button type="button" class="chip" onclick="v3OutdoorStartSport('${esc(sportId)}',null,'${esc(sportId)}')">🎯 Test starten</button></div>` : ''}
        ${curWeek ? `
          <div style="margin-top:8px">
            <b>Woche ${curWeek.week}/${weeks.length}${curWeek.isDeload ? ' (Entlastung)' : curWeek.isFinalWeek ? ' (Zielwoche)' : ''} · ${curWeek.totalKm} km</b>
            ${curWeek.runs.map((r, rIdx) => {
              const checked = !!doneKeys[r.key];
              return `
                <div class="settingsRow" style="gap:8px;padding:7px 0;border-bottom:1px solid var(--bd)">
                  <div style="flex:1">
                    <div><b>${esc(r.title)}</b> · ${r.km} km</div>
                    <div class="mu" style="font-size:12px">${esc(r.date)}${r.targetHint ? ` · ${esc(r.targetHint)}` : ''}</div>
                  </div>
                  ${!checked ? `<button type="button" class="b" style="padding:6px 10px;font-size:12px" onclick="v3OutdoorStartPlanSession('${esc(sportId)}',${curWeekIdx},${rIdx})">▶ Start</button>` : ''}
                  <button type="button" class="chip ${checked ? 'on' : ''}" onclick="v3OutdoorTogglePlanRun('${esc(r.key)}','${esc(sportId)}')">${checked ? '✓' : 'Abhaken'}</button>
                </div>`;
            }).join('')}
          </div>` : ''}
        ${!isCycle ? renderDistancePredictionsHtml() : ''}
        <details style="margin-top:8px">
          <summary class="mu" style="cursor:pointer;font-size:13px">Alle ${weeks.length} Wochen anzeigen</summary>
          <div style="margin-top:8px;max-height:240px;overflow:auto">
            ${weeks.map(w => `
              <div style="padding:6px 0;border-bottom:1px solid var(--bd)">
                <b>Woche ${w.week}</b> (${w.totalKm} km)${w.isDeload ? ' · 🌿 Entlastung' : w.isFinalWeek ? ' · 🏁 Ziel' : ''}:
                <div class="mu" style="font-size:12px">${w.runs.map(r => `${doneKeys[r.key] ? '✓ ' : ''}${r.title} (${r.km} km)`).join(' · ')}</div>
              </div>`).join('')}
          </div>
        </details>
      </div>`;
  }

  window.v3OutdoorRenderRunPlanCard = function () {
    ensureOutdoorState();
    const runHtml = S.outdoorPerfPlans.run ? renderSinglePerfPlanCard('run') : '';
    const cycleHtml = S.outdoorPerfPlans.cycle ? renderSinglePerfPlanCard('cycle') : '';
    const emptyCreator = (!runHtml || !cycleHtml) ? `
      <div class="c">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0">🎯 Outdoor-Leistungspläne</h3>
            <div class="mu" style="font-size:12px">Wochenplan mit automatischer Tempo- &amp; Intervall-Steigerung auf dein Ziel.</div>
          </div>
          <div class="r" style="gap:6px">
            ${!runHtml ? `<button type="button" class="b" onclick="v3OutdoorOpenPerfPlanModal('run')">+ 🏃 Lauf-Plan</button>` : ''}
            ${!cycleHtml ? `<button type="button" class="b" onclick="v3OutdoorOpenPerfPlanModal('cycle')">+ 🚴 Rad-Plan</button>` : ''}
          </div>
        </div>
        ${!runHtml ? `<details style="margin-top:8px"><summary class="mu" style="cursor:pointer;font-size:12px;font-weight:600">🏁 Distanz-Prognosen <span class="bond-count-pill">5 km – Marathon</span></summary><div style="margin-top:6px">${renderDistancePredictionsHtml()}</div></details>` : ''}
      </div>` : '';
    return runHtml + cycleHtml + emptyCreator;
  };

  window.v3OutdoorRenderHomePerfPlanCard = function () {
    ensureOutdoorState();
    return ['run', 'cycle'].map(sportId => {
      const p = S.outdoorPerfPlans[sportId];
      if (!p) return '';
      if (p.scheduleVersion !== 2) {
        p.weeks = buildPerfSchedule(p);
        p.scheduleVersion = 2;
      }
      const weeks = Array.isArray(p.weeks) && p.weeks.length ? p.weeks : buildPerfSchedule(p);
      const doneKeys = p.completedKeys || {};
      const totalRuns = weeks.reduce((a, w) => a + w.runs.length, 0);
      const doneCount = Object.keys(doneKeys).length;
      const curWeekIdx = Math.max(0, Math.min(weeks.length - 1, Math.floor(Math.max(0, daysBetweenIso(p.startDate, todayIso())) / 7)));
      const curWeek = weeks[curWeekIdx];
      const nextIdx = curWeek ? curWeek.runs.findIndex(r => !doneKeys[r.key]) : -1;
      const nextRun = nextIdx >= 0 ? curWeek.runs[nextIdx] : null;
      const isCycle = sportId === 'cycle';
      return `
        <div class="c" data-card="home_outdoor_plan_${sportId}" data-label="${isCycle ? 'Rad-Leistungsplan' : 'Lauf-Leistungsplan'}">
          <div class="r" style="justify-content:space-between;align-items:center;gap:6px">
            <b>${isCycle ? '🚴' : '🏃'} ${isCycle ? 'Rad' : 'Lauf'}-Plan · ${p.targetKm} km <span class="bond-count-pill">${p.targetSpeedKmh} km/h</span></b>
            <span class="mu" style="font-size:12px">Woche ${curWeek?.week || 1}/${weeks.length} · ${doneCount}/${totalRuns}</span>
          </div>
          ${nextRun ? `
            <div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div style="flex:1;min-width:160px">
                <div style="font-size:13px"><b>${esc(nextRun.title)}</b> · ${nextRun.km} km</div>
                <div class="mu" style="font-size:11px">${esc(nextRun.targetHint || nextRun.date)}</div>
              </div>
              <div class="r" style="gap:6px;flex-wrap:nowrap">
                <button type="button" class="b" style="padding:6px 12px;min-height:36px;font-size:13px" onclick="v3OutdoorStartPlanSession('${esc(sportId)}',${curWeekIdx},${nextIdx})">▶ Start</button>
                <button type="button" class="chip" style="padding:6px 10px;min-height:36px;font-size:12px" onclick="v3OutdoorTogglePlanRun('${esc(nextRun.key)}','${esc(sportId)}')">✓</button>
              </div>
            </div>` : `<div class="mu" style="font-size:12px;margin-top:4px">✓ Alle Einheiten für Woche ${curWeek?.week || 1} geschafft!</div>`}
        </div>`;
    }).join('');
  };

  // ---- Body -> Outdoor Hub ----
  window.v3RenderOutdoorHub = function () {
    ensureOutdoorState();
    const isEn = typeof S === 'object' && S?.lang === 'en';
    const sports = allSports();
    const draft = loadDraft();
    const { weightKg, heightCm, hasWeight, hasHeight } = getUserBodyStats();
    const recent = S.outdoorSessions.slice().sort((a, b) => String(b.startedAt || b.date).localeCompare(String(a.startedAt || a.date))).slice(0, 4);
    const tourTipHtml = typeof window.v3RenderOutdoorTourTipHtml === 'function' ? window.v3RenderOutdoorTourTipHtml() : '';

    return `
      <div class="c">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0">${isEn ? 'Outdoor &amp; GPS Tracking' : 'Outdoor &amp; GPS-Tracking'}</h3>
            ${(!hasWeight || !hasHeight) ? `<div class="mu" style="font-size:12px"><a href="#" onclick="if(typeof v3OpenIchTab==='function')v3OpenIchTab();else go('ich');return false">${isEn ? 'Add weight &amp; height under “Me”' : 'Gewicht &amp; Größe unter „Ich“ ergänzen'}</a></div>` : ''}
          </div>
          <div class="r" style="gap:6px">
            ${isIosWebApp() && S.ui?.iosOutdoorTipDismissed ? `<button type="button" class="chip" style="padding:5px 9px;font-size:12px" onclick="v3OutdoorDismissIosTip(false)" title="iOS-Tipp anzeigen">ℹ️ iOS</button>` : ''}
            <button type="button" class="chip" onclick="v3OutdoorOpenManualModal()">✏️ ${isEn ? 'Manual' : 'Manuell'}</button>
            <button type="button" class="chip" onclick="v3OutdoorOpenCustomTypeModal()">+ ${isEn ? 'Sport' : 'Sportart'}</button>
          </div>
        </div>
        ${tourTipHtml}
        ${isIosWebApp() && !S.ui?.iosOutdoorTipDismissed ? `<div class="v3-out-ios-tip"><span>${IOS_OUTDOOR_TIP_TEXT}</span><button type="button" class="chip" style="padding:2px 8px;font-size:11px;flex-shrink:0" onclick="v3OutdoorDismissIosTip(true)" aria-label="Hinweis ausblenden">✕</button></div>` : ''}
        ${draft ? `<div style="margin-top:10px;padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--ac)"><div class="r" style="justify-content:space-between;align-items:center"><span>⚠️ ${isEn ? 'Open session' : 'Offene Aufzeichnung'}: <b>${esc(draft.sportName)}</b> (${(draft.distanceM / 1000).toFixed(2)} km)</span><button type="button" class="b" onclick="v3OutdoorStartSport('${esc(draft.sportId)}')">${isEn ? 'Resume' : 'Fortsetzen'}</button></div></div>` : ''}
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(154px,1fr));gap:8px;margin-top:12px">
          ${sports.map(sp => {
            const isFav = (S.outdoorFavs || []).includes(sp.id);
            return `
              <div class="c" style="margin:0;padding:10px;display:flex;flex-direction:column;gap:6px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px">
                  <span style="font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1">${esc(sp.icon)} ${esc(sp.name)}</span>
                  <div class="r" style="gap:4px;flex-shrink:0">
                    <button type="button" class="chip ${isFav ? 'on' : ''}" style="padding:1px 6px;font-size:11px" title="Als Favorit auf Home" onclick="v3OutdoorToggleFav('${esc(sp.id)}')">${isFav ? '⭐' : '☆'}</button>
                    ${sp.custom ? `<button type="button" class="chip" style="padding:1px 6px;font-size:11px" onclick="v3OutdoorDeleteCustomType('${esc(sp.id)}')">✕</button>` : ''}
                  </div>
                </div>
                <button type="button" class="b" style="width:100%" onclick="v3OutdoorStartSport('${esc(sp.id)}')">${GPS_PIN_SVG}${isEn ? 'Start GPS' : 'GPS starten'}</button>
                ${sp.id === 'xc_ski' ? `
                  <div class="r" style="gap:4px">
                    <button type="button" class="chip ${(S.ui.outXcSkiStyle || 'classic') === 'classic' ? 'on' : ''}" style="flex:1;padding:4px;font-size:11px" onclick="v3SetXcSkiStyle('classic')">${isEn ? 'Classic' : 'Klassisch'}</button>
                    <button type="button" class="chip ${S.ui.outXcSkiStyle === 'skating' ? 'on' : ''}" style="flex:1;padding:4px;font-size:11px" onclick="v3SetXcSkiStyle('skating')">Skating</button>
                  </div>` : ''}
                ${sp.supportsInterval
                  ? `<div class="r" style="gap:5px"><button type="button" class="chip" style="flex:1;padding:6px 4px;font-size:12px" onclick="v3OutdoorOpenIntervalModal('${esc(sp.id)}')">🎵 ${isEn ? 'Interval' : 'Intervall'}</button><button type="button" class="chip" style="flex:1;padding:6px 4px;font-size:12px" onclick="v3OutdoorOpenGhostModal('${esc(sp.id)}',false)">${SHADOW_ICON_SVG}Ghost</button></div>`
                  : `<button type="button" class="chip" style="width:100%" onclick="v3OutdoorOpenGhostModal('${esc(sp.id)}',false)">${SHADOW_ICON_SVG}Ghost</button>`}
              </div>`;
          }).join('')}
        </div>
        <details ${(S.outdoorGpxRoutes || []).length && S.ui.selectedGpxRouteId ? 'open' : ''} style="margin-top:10px;padding:8px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
          <summary style="cursor:pointer;font-size:12px;font-weight:700">🗺️ GPX-Route &amp; Puls-Zonen${S.ui.selectedGpxRouteId ? ' <span class="bond-count-pill" style="color:var(--ok)">Aktiv</span>' : ''}</summary>
          <div style="margin-top:8px">
            <div class="r" style="justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="mu" style="font-size:12px">Strecke als blaue Leitlinie auf der Karte anzeigen</span>
              <label class="chip" style="cursor:pointer;margin:0">📂 GPX laden<input type="file" ${isIosDevice() ? '' : 'accept=".gpx,application/gpx+xml,text/xml"'} style="display:none" onchange="v3OutdoorImportGpxFile(this)"></label>
            </div>
            ${(S.outdoorGpxRoutes || []).length ? `
              <select style="margin-top:6px" onchange="v3OutdoorSelectGpxRoute(this.value)">
                <option value="">Keine GPX-Route</option>
                ${(S.outdoorGpxRoutes || []).map(r => `<option value="${esc(r.id)}" ${S.ui.selectedGpxRouteId === r.id ? 'selected' : ''}>${esc(r.name)} (${Number(r.distanceKm || 0).toFixed(1)} km)</option>`).join('')}
              </select>` : ''}
            ${window.v3RenderZonesGuideHtml(2, true)}
          </div>
        </details>
      </div>
      ${v3OutdoorRenderRunPlanCard()}
      ${recent.length ? `
        <div class="c">
          <div class="r" style="justify-content:space-between;align-items:center">
            <h3 style="margin:0">Letzte Outdoor-Einheiten</h3>
            <button type="button" class="chip" onclick="go('hist')">Alle im Dashboard →</button>
          </div>
          ${recent.map(s => `
            <div class="settingsRow" style="padding:8px 0;border-bottom:1px solid var(--bd);cursor:pointer" onclick="v3OutdoorOpenSessionModal('${esc(s.id)}')">
              <div><b>${esc(s.sportIcon || '🏃')} ${esc(s.sportName)}</b> · ${esc(s.date)}${s.isCompetition ? ' 🏆' : ''}</div>
              <div><b>${(Number(s.distanceKm) || 0).toFixed(2)} km</b> · ${fmtDur(s.durationSec)} · +${Math.round(Number(s.elevationGainM) || 0)}m${Number(s.steps) > 0 ? ` · ${s.steps} Schr.` : ''}</div>
            </div>`).join('')}
        </div>` : ''}
    `;
  };

  // ---- Dashboard Outdoor Card (collapsed 4-week overview + PRs + Forecasts + Full Details) ----
  window.v3RenderOutdoorDashboardCard = function () {
    ensureOutdoorState();
    const sessions = S.outdoorSessions.slice().sort((a, b) => String(b.startedAt || b.date).localeCompare(String(a.startedAt || a.date)));
    if (!sessions.length) return '';
    const cutoff28 = addDaysIso(todayIso(), -28);
    const last4w = sessions.filter(s => String(s.date || '') >= cutoff28);
    const sum4Km = last4w.reduce((a, x) => a + (Number(x.distanceKm) || 0), 0);
    const sum4Sec = last4w.reduce((a, x) => a + (Number(x.durationSec) || 0), 0);
    const sum4Gain = last4w.reduce((a, x) => a + (Number(x.elevationGainM) || 0), 0);
    const sum4Kcal = last4w.reduce((a, x) => a + (Number(x.calories) || 0), 0);
    const avg4Kmh = sum4Sec > 0 ? (sum4Km / (sum4Sec / 3600)) : 0;

    const filterId = S.ui.outDashFilter || 'Alle';
    const visible = filterId === 'Alle' ? sessions : sessions.filter(s => s.sportId === filterId || s.sportName === filterId);
    const totalKm = visible.reduce((a, x) => a + (Number(x.distanceKm) || 0), 0);
    const totalSec = visible.reduce((a, x) => a + (Number(x.durationSec) || 0), 0);
    const totalGain = visible.reduce((a, x) => a + (Number(x.elevationGainM) || 0), 0);
    const totalKcal = visible.reduce((a, x) => a + (Number(x.calories) || 0), 0);
    const bestDist = visible.reduce((m, x) => Math.max(m, Number(x.distanceKm) || 0), 0);
    const bestSpeed = visible.reduce((m, x) => Math.max(m, Number(x.maxSpeedKmh) || 0), 0);
    const bestGain = visible.reduce((m, x) => Math.max(m, Number(x.elevationGainM) || 0), 0);
    const maxHeight = visible.reduce((m, x) => (x.maxHeightM !== null && x.maxHeightM !== undefined && x.maxHeightM > m ? x.maxHeightM : m), -Infinity);
    const avgKmh = totalSec > 0 ? (totalKm / (totalSec / 3600)) : 0;
    const isOpen = !!S.ui.outDashOpen;

    return `
      <div class="c" data-card="dash_outdoor">
        <details ${isOpen ? 'open' : ''} ontoggle="S.ui.outDashOpen=this.open;save()">
          <summary style="cursor:pointer;list-style:none">
            <div class="r" style="justify-content:space-between;align-items:center">
              <h3 style="margin:0">Outdoor</h3>
              <span class="mu" style="font-size:12px">Letzte 4 Wochen · ${last4w.length} Einheiten</span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px;text-align:center">
              <div style="background:var(--bg);border-radius:10px;padding:6px 4px"><b>${sum4Km.toFixed(1)} km</b><div class="mu" style="font-size:10px">Distanz</div></div>
              <div style="background:var(--bg);border-radius:10px;padding:6px 4px"><b>${fmtDur(sum4Sec)}</b><div class="mu" style="font-size:10px">Zeit</div></div>
              <div style="background:var(--bg);border-radius:10px;padding:6px 4px"><b>+${Math.round(sum4Gain)} m</b><div class="mu" style="font-size:10px">Höhe (${avg4Kmh.toFixed(1)} km/h)</div></div>
              <div style="background:var(--bg);border-radius:10px;padding:6px 4px"><b>${Math.round(sum4Kcal)}</b><div class="mu" style="font-size:10px">kcal</div></div>
            </div>
          </summary>
          <div style="margin-top:12px">
            <div class="r sc" style="gap:6px;margin-bottom:8px">
              ${['Alle', ...allSports().map(x => x.id)].map(id => {
                const lbl = id === 'Alle' ? 'Alle' : (findSport(id).icon + ' ' + findSport(id).name);
                return `<button type="button" class="chip ${filterId === id ? 'on' : ''}" onclick="S.ui.outDashFilter='${esc(id)}';save();render()">${esc(lbl)}</button>`;
              }).join('')}
            </div>
            ${visible.length ? `
              <div class="v3-out-grid" style="margin-bottom:10px">
                <div class="v3-out-kpi"><div class="v3-out-kpi-val">${totalKm.toFixed(2)}</div><div class="v3-out-kpi-lbl">km gesamt</div></div>
                <div class="v3-out-kpi"><div class="v3-out-kpi-val">${avgKmh.toFixed(1)}</div><div class="v3-out-kpi-lbl">Ø km/h · ${fmtPace(totalKm, totalSec)}</div></div>
                <div class="v3-out-kpi"><div class="v3-out-kpi-val">${bestSpeed.toFixed(1)}</div><div class="v3-out-kpi-lbl">Max km/h</div></div>
                <div class="v3-out-kpi"><div class="v3-out-kpi-val">${fmtDur(totalSec)}</div><div class="v3-out-kpi-lbl">Zeit gesamt</div></div>
                <div class="v3-out-kpi"><div class="v3-out-kpi-val">+${Math.round(totalGain)} m</div><div class="v3-out-kpi-lbl">Höhenmeter${maxHeight > -Infinity ? ` · Max ${Math.round(maxHeight)}m` : ''}</div></div>
                <div class="v3-out-kpi"><div class="v3-out-kpi-val">${Math.round(totalKcal)}</div><div class="v3-out-kpi-lbl">kcal gesamt</div></div>
              </div>
              <div class="r" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">
                <span class="pill">🏅 Längste: ${bestDist.toFixed(2)} km</span>
                <span class="pill">⛰️ Max Anstieg: +${Math.round(bestGain)} m</span>
                <span class="pill">⚡ Top Speed: ${bestSpeed.toFixed(1)} km/h</span>
              </div>
              ${(() => {
                const isEnDash = typeof S === 'object' && S?.lang === 'en';
                const catRows = allSports().map(sp => {
                  const list = sessions.filter(s => s.sportId === sp.id || s.sportName === sp.name);
                  if (!list.length) return '';
                  const cKm = list.reduce((a, x) => a + (Number(x.distanceKm) || 0), 0);
                  const cSec = list.reduce((a, x) => a + (Number(x.durationSec) || 0), 0);
                  const aKm = cKm / list.length;
                  const aSec = cSec / list.length;
                  const aKmh = cSec > 0 ? cKm / (cSec / 3600) : 0;
                  const isSpeedSp = sp.id === 'cycle' || sp.id === 'nordic_ski';
                  const paceTxt = isSpeedSp ? `${aKmh.toFixed(1)} km/h` : `${fmtPace(cKm, cSec)} · ${aKmh.toFixed(1)} km/h`;
                  return `
                    <div class="settingsRow" style="padding:6px 0;border-bottom:1px solid var(--bd);gap:8px;flex-wrap:wrap">
                      <span style="min-width:125px;font-weight:700;font-size:12.5px">${esc(sp.icon)} ${esc(sp.name)} <small class="mu" style="font-weight:500">· ${list.length}× · ${cKm.toFixed(1)} km</small></span>
                      <span class="mu" style="font-size:11.5px;text-align:right;flex:1">Ø ${aKm.toFixed(1)} km · Ø ${fmtDur(aSec)} · Ø ${paceTxt}</span>
                    </div>`;
                }).filter(Boolean);
                return catRows.length ? `
                  <div style="margin-bottom:10px;padding:8px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
                    <div style="font-size:11.5px;font-weight:750;margin-bottom:4px">📊 ${isEnDash ? 'Overall &amp; Averages by Sport' : 'Gesamt &amp; Durchschnitt je Kategorie'}</div>
                    ${catRows.join('')}
                  </div>` : '';
              })()}
              ${(() => {
                if (filterId !== 'Alle') {
                  const st8 = getLast8SportStats(filterId);
                  if (!st8) return '';
                  return `<div class="pill" style="margin-bottom:8px;background:var(--ac2)">📊 Ø letzte ${st8.count} (${esc(findSport(filterId).name)}): ${st8.avgKm.toFixed(2)} km · ${st8.avgPaceStr} (${st8.avgSpeedKmh.toFixed(1)} km/h)</div>`;
                }
                const bySport = allSports().map(sp => {
                  const st8 = getLast8SportStats(sp.id);
                  return st8 ? `<span class="pill">${esc(sp.icon)} ${esc(sp.name)} (${st8.count}×): Ø ${st8.avgKm.toFixed(1)} km · ${st8.avgPaceStr}</span>` : '';
                }).filter(Boolean);
                return bySport.length ? `<div style="margin-bottom:8px"><div class="mu" style="font-size:11px;margin-bottom:4px"><b>Ø letzte 8 Einheiten je Aktivität</b></div><div class="r" style="gap:5px;flex-wrap:wrap">${bySport.join('')}</div></div>` : '';
              })()}
              ${renderDistancePredictionsHtml()}
              <div class="r" style="justify-content:space-between;align-items:center;margin:10px 0 6px">
                <b>Alle Einheiten (${visible.length})</b>
                <button type="button" class="chip" onclick="v3OutdoorExportCsv()">⬇ CSV Export</button>
              </div>
              <div style="max-height:280px;overflow:auto">
                ${visible.map(s => `
                  <div class="settingsRow" style="padding:8px 0;border-bottom:1px solid var(--bd);cursor:pointer" onclick="v3OutdoorOpenSessionModal('${esc(s.id)}')">
                    <div>
                      <b>${esc(s.sportIcon || '🏃')} ${esc(s.sportName)}</b> · ${esc(s.date)}${s.isCompetition ? ' 🏆' : ''}
                      ${Array.isArray(s.points) && s.points.length ? ' <span class="pill" style="font-size:10px">🗺 Route</span>' : ''}
                    </div>
                    <div class="mu" style="font-size:12px">${(Number(s.distanceKm) || 0).toFixed(2)} km · ${fmtDur(s.durationSec)} · Ø ${(Number(s.avgSpeedKmh) || 0).toFixed(1)} km/h · +${Math.round(Number(s.elevationGainM) || 0)}m · ${Math.round(Number(s.calories) || 0)} kcal${Number(s.steps) > 0 ? ` · ${s.steps} Schr.` : ''}</div>
                  </div>`).join('')}
              </div>` : `<p class="mu">Noch keine Outdoor-Einheiten erfasst. Unter <b>Body → Outdoor</b> kannst du direkt mit GPS oder manuell starten.</p>`}
          </div>
        </details>
      </div>`;
  };
})();
