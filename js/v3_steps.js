/* BOND · Ganztages-Schrittzähler (nur aktiv, wenn eingeschaltet · Hardware TYPE_STEP_COUNTER ohne neue Berechtigungen)
 * - Home-Kachel standardmäßig aktiv, direkt auf Home oder in Einstellungen einschaltbar
 * - Dashboard-Grafik: 14 Tage · 14 Wochen · 14 Monate inkl. Kilometer
 * - Automatische 3-stufige Schrittlänge: Manuell -> GPS-Gehen/Wandern -> Körpergröße
 * - Evidenzbasierter Schrittziel-Vorschlag aus Alter & BMI
 * - Optionales Hinzufügen zu „Jeder Schritt zählt“ bei erreichtem Tagesziel
 */
(function () {
  'use strict';

  const MAX_HISTORY_DAYS = 450;
  let lastBarInfoText = '';

  function isEn() {
    return typeof S === 'object' && S && S.lang === 'en';
  }

  function tx(de, en) {
    return isEn() ? en : de;
  }

  function safeEsc(v) {
    return typeof esc === 'function' ? esc(v == null ? '' : String(v)) : String(v == null ? '' : v);
  }

  function hasNativeSteps() {
    return !!(window.AndroidBridge && typeof window.AndroidBridge.getDailyStepCounterState === 'function');
  }

  function todayIso() {
    return typeof iso === 'function' ? iso(new Date()) : new Date().toISOString().slice(0, 10);
  }

  function fmtNum(n) {
    const v = Math.round(Number(n) || 0);
    return v.toLocaleString(isEn() ? 'en-US' : 'de-AT');
  }

  function fmtKm(km) {
    const v = Number(km) || 0;
    return v.toFixed(v >= 100 ? 0 : 1).replace('.', isEn() ? '.' : ',') + ' km';
  }

  function ensureStepsState() {
    if (typeof S !== 'object' || !S) return null;
    if (!S.dailySteps || typeof S.dailySteps !== 'object') {
      S.dailySteps = {};
    }
    const ds = S.dailySteps;
    if (typeof ds.enabled !== 'boolean') ds.enabled = false;
    ds.goal = Math.max(0, Math.min(50000, Math.round(Number(ds.goal) || 0)));
    ds.customStrideCm = Math.max(0, Math.min(120, Math.round(Number(ds.customStrideCm) || 0)));
    if (typeof ds.countForPulse !== 'boolean') ds.countForPulse = true;
    if (ds.range !== '14d' && ds.range !== '14w' && ds.range !== '14m') ds.range = '14d';
    if (!ds.history || typeof ds.history !== 'object') ds.history = {};
    return ds;
  }

  function getProfileStats() {
    const rawH = Number(S?.height || S?.ui?.heightCm || 0);
    const hasHeight = rawH >= 100 && rawH <= 240;
    const heightCm = hasHeight ? rawH : 175;
    const rawAge = Number(S?.age || S?.ui?.age || 0);
    const hasAge = rawAge >= 14 && rawAge <= 99;
    const age = hasAge ? rawAge : 0;
    let weightKg = 0;
    if (Array.isArray(S?.weights) && S.weights.length) {
      const sorted = [...S.weights]
        .filter(w => Number(w?.kg) > 20)
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
      if (sorted.length) weightKg = Number(sorted[sorted.length - 1].kg);
    }
    const hasWeight = weightKg > 20;
    const bmi = (hasHeight && hasWeight) ? (weightKg / Math.pow(heightCm / 100, 2)) : 0;
    return { heightCm, hasHeight, age, hasAge, weightKg, hasWeight, bmi };
  }

  window.v3StepsRecommendedGoal = function () {
    const p = getProfileStats();
    let goal = 8000;
    let reasonPartsDe = [];
    let reasonPartsEn = [];

    if (p.hasAge) {
      if (p.age < 45) {
        goal = 9000;
        reasonPartsDe.push(`Alter ${p.age}`);
        reasonPartsEn.push(`age ${p.age}`);
      } else if (p.age < 60) {
        goal = 8000;
        reasonPartsDe.push(`Alter ${p.age}`);
        reasonPartsEn.push(`age ${p.age}`);
      } else if (p.age < 75) {
        goal = 7000;
        reasonPartsDe.push(`Alter ${p.age}`);
        reasonPartsEn.push(`age ${p.age}`);
      } else {
        goal = 5500;
        reasonPartsDe.push(`Alter ${p.age}`);
        reasonPartsEn.push(`age ${p.age}`);
      }
    }

    if (p.bmi >= 30) {
      goal = Math.max(5000, goal - 1000);
      reasonPartsDe.push('gelenkschonend bei BMI ' + p.bmi.toFixed(0));
      reasonPartsEn.push('joint-friendly for BMI ' + p.bmi.toFixed(0));
    } else if (S?.fitnessRefMode === 'modified') {
      goal = Math.max(5000, goal - 1000);
      reasonPartsDe.push('sanft angepasst');
      reasonPartsEn.push('gently adjusted');
    }

    const hasProfile = p.hasAge || p.bmi >= 30 || S?.fitnessRefMode === 'modified';
    return {
      goal,
      hasProfile,
      reasonDe: reasonPartsDe.length ? reasonPartsDe.join(' · ') : 'allgemeiner Richtwert · Alter im Ich-Tab ergänzen',
      reasonEn: reasonPartsEn.length ? reasonPartsEn.join(' · ') : 'general baseline · add age in Me tab'
    };
  };

  function effectiveGoal() {
    const ds = ensureStepsState();
    if (ds && ds.goal >= 1000) return ds.goal;
    return window.v3StepsRecommendedGoal().goal;
  }

  /** 3-tier stride length: 1) Manual cm, 2) GPS walk/hike sessions, 3) Height * 0.414 */
  window.v3StepsGetStrideMeters = function () {
    const ds = ensureStepsState();
    // Only use walking / hiking / nordic walking GPS sessions (running strides are significantly longer)
    const walkSessions = (Array.isArray(S?.outdoorSessions) ? S.outdoorSessions : []).filter(s => {
      if (!s) return false;
      const sp = String(s.sportId || '').toLowerCase();
      const isWalk = sp === 'walk' || sp === 'hike' || sp === 'nordic_walk' || /geh|walk|wander|spazier|nordic/i.test(String(s.sportName || ''));
      return isWalk && Number(s.steps) >= 400 && Number(s.distanceKm) >= 0.3;
    });
    const gpsAvailableCount = walkSessions.length;

    if (ds && ds.customStrideCm >= 40 && ds.customStrideCm <= 120) {
      return {
        meters: ds.customStrideCm / 100,
        cm: ds.customStrideCm,
        source: 'custom',
        labelDe: `${ds.customStrideCm} cm · manuell`,
        labelEn: `${ds.customStrideCm} cm · custom`,
        gpsCount: 0,
        gpsAvailableCount
      };
    }

    if (walkSessions.length) {
      let sumMeters = 0;
      let sumSteps = 0;
      walkSessions.forEach(s => {
        sumMeters += Number(s.distanceKm) * 1000;
        sumSteps += Number(s.steps);
      });
      if (sumSteps > 0) {
        const raw = sumMeters / sumSteps;
        if (raw >= 0.5 && raw <= 1.05) {
          const cm = Math.round(raw * 100);
          return {
            meters: raw,
            cm,
            source: 'gps_walk',
            labelDe: `${cm} cm · aus ${walkSessions.length} GPS-Geheinheit${walkSessions.length === 1 ? '' : 'en'}`,
            labelEn: `${cm} cm · from ${walkSessions.length} GPS walk${walkSessions.length === 1 ? '' : 's'}`,
            gpsCount: walkSessions.length,
            gpsAvailableCount
          };
        }
      }
    }

    const p = getProfileStats();
    const meters = Math.max(0.55, Math.min(0.95, (p.heightCm * 0.414) / 100));
    const cm = Math.round(meters * 100);
    return {
      meters,
      cm,
      source: 'height',
      labelDe: p.hasHeight ? `${cm} cm · aus ${p.heightCm} cm Größe` : `${cm} cm · Standardwert`,
      labelEn: p.hasHeight ? `${cm} cm · from ${p.heightCm} cm height` : `${cm} cm · default`,
      gpsCount: 0,
      gpsAvailableCount
    };
  };

  function stepsToKm(steps) {
    const stride = window.v3StepsGetStrideMeters().meters;
    return (Math.max(0, Number(steps) || 0) * stride) / 1000;
  }

  function pruneHistoryObj(hist) {
    if (!hist || typeof hist !== 'object') return;
    const keys = Object.keys(hist).sort();
    if (keys.length <= MAX_HISTORY_DAYS) return;
    for (let i = 0; i < keys.length - MAX_HISTORY_DAYS; i++) {
      delete hist[keys[i]];
    }
  }

  function getStepsOnDate(dStr) {
    const ds = ensureStepsState();
    return Math.max(0, Math.round(Number(ds?.history?.[dStr]) || 0));
  }

  window.v3StepsReachedGoalOnDate = function (dStr) {
    const ds = ensureStepsState();
    if (!ds || !ds.enabled || ds.countForPulse === false) return false;
    return getStepsOnDate(dStr) >= effectiveGoal();
  };

  window.v3StepsSyncFromNative = function () {
    const ds = ensureStepsState();
    if (!ds || !hasNativeSteps()) return false;
    try {
      const raw = window.AndroidBridge.getDailyStepCounterState();
      const parsed = JSON.parse(raw || '{}');
      let changed = false;
      if (parsed && parsed.history && typeof parsed.history === 'object') {
        Object.keys(parsed.history).forEach(k => {
          const val = Math.max(0, Math.round(Number(parsed.history[k]) || 0));
          const prev = Math.max(0, Math.round(Number(ds.history[k]) || 0));
          if (val > prev) {
            ds.history[k] = val;
            changed = true;
          }
        });
      }
      if (parsed && typeof parsed.enabled === 'boolean' && parsed.enabled !== ds.enabled && ds.enabled === false) {
        ds.enabled = parsed.enabled;
        changed = true;
      }
      if (changed) {
        pruneHistoryObj(ds.history);
        if (typeof save === 'function') save();
      }
      return changed;
    } catch (_) {
      return false;
    }
  };

  function refreshHomeStepNumbers(steps) {
    const goal = effectiveGoal();
    const pct = Math.min(100, Math.round((steps / Math.max(1, goal)) * 100));
    const km = stepsToKm(steps);
    const cEl = document.getElementById('v3StepsHomeCount');
    const kEl = document.getElementById('v3StepsHomeKm');
    const pEl = document.getElementById('v3StepsHomePct');
    const bEl = document.getElementById('v3StepsHomeBar');
    if (cEl) cEl.textContent = fmtNum(steps);
    if (kEl) kEl.textContent = fmtKm(km);
    if (pEl) pEl.textContent = pct >= 100 ? '✓ ' + pct + '%' : pct + '%';
    if (bEl) {
      bEl.style.width = pct + '%';
      bEl.style.background = pct >= 100 ? 'var(--ok)' : 'var(--ac)';
    }
  }

  window.onBondDailyStepsUpdated = function (todaySteps) {
    const ds = ensureStepsState();
    if (!ds || !ds.enabled) return;
    const val = Math.max(0, Math.round(Number(todaySteps) || 0));
    const dt = todayIso();
    const prev = Math.max(0, Math.round(Number(ds.history[dt]) || 0));
    if (val >= prev) {
      ds.history[dt] = val;
      if (typeof save === 'function') save();
      refreshHomeStepNumbers(val);
    }
  };

  window.onBondDailyStepsPermission = function (granted) {
    const ds = ensureStepsState();
    if (!ds) return;
    if (granted) {
      ds.enabled = true;
      if (ds.goal < 1000) ds.goal = window.v3StepsRecommendedGoal().goal;
      try { window.AndroidBridge?.setDailyStepCounterEnabled?.(true); } catch (_) {}
      if (typeof save === 'function') save();
      if (typeof toast === 'function') toast(tx('✓ Schrittzähler aktiviert', '✓ Step counter enabled'));
    } else if (typeof toast === 'function') {
      toast(tx('Bewegungs-Berechtigung nicht erteilt.', 'Activity permission not granted.'));
    }
    if (typeof render === 'function') render();
  };

  window.v3StepsToggleEnabled = function (wantOn) {
    const ds = ensureStepsState();
    if (!ds) return;
    if (wantOn) {
      if (hasNativeSteps()) {
        if (!window.AndroidBridge.isDailyStepSensorAvailable()) {
          if (typeof toast === 'function') toast(tx('Kein Schritt-Sensor auf diesem Gerät gefunden.', 'No step sensor found on this device.'));
          return;
        }
        if (!window.AndroidBridge.hasDailyStepPermission()) {
          window.AndroidBridge.requestDailyStepPermission();
          return;
        }
        window.AndroidBridge.setDailyStepCounterEnabled(true);
      }
      ds.enabled = true;
      if (ds.goal < 1000) ds.goal = window.v3StepsRecommendedGoal().goal;
      if (typeof save === 'function') save();
      if (typeof toast === 'function') toast(tx('✓ Schrittzähler aktiviert', '✓ Step counter enabled'));
    } else {
      ds.enabled = false;
      if (hasNativeSteps()) {
        try { window.AndroidBridge.setDailyStepCounterEnabled(false); } catch (_) {}
      }
      if (typeof save === 'function') save();
      if (typeof toast === 'function') toast(tx('Schrittzähler pausiert', 'Step counter paused'));
    }
    if (typeof render === 'function') render();
  };

  window.v3StepsSetField = function (key, value) {
    const ds = ensureStepsState();
    if (!ds) return;
    if (key === 'goal') ds.goal = Math.max(1000, Math.min(50000, Math.round(Number(value) || 8000)));
    else if (key === 'customStrideCm') ds.customStrideCm = Math.max(0, Math.min(120, Math.round(Number(value) || 0)));
    else if (key === 'countForPulse') ds.countForPulse = !!value;
    else if (key === 'range' && ['14d', '14w', '14m'].includes(value)) {
      ds.range = value;
      lastBarInfoText = '';
    }
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3StepsAddManual = function (delta) {
    const ds = ensureStepsState();
    if (!ds) return;
    const dt = todayIso();
    const next = Math.max(0, Math.round((Number(ds.history[dt]) || 0) + (Number(delta) || 0)));
    ds.history[dt] = next;
    pruneHistoryObj(ds.history);
    if (typeof save === 'function') save();
    refreshHomeStepNumbers(next);
    if (typeof render === 'function') render();
  };

  window.v3StepsOpenManualModal = function () {
    if (typeof v27Modal !== 'function') return;
    const dt = todayIso();
    const cur = getStepsOnDate(dt);
    v27Modal(`
      <h2 style="margin-bottom:6px">👣 ${tx('Schritte heute eintragen', 'Log today’s steps')}</h2>
      <p class="mu" style="font-size:12.5px;margin:0 0 10px">${tx('Aktuellen Tagesstand eingeben oder über die Schnell-Buttons ergänzen.', 'Enter today’s total steps or use quick buttons.')}</p>
      <input id="v3StepsManualInput" type="number" min="0" max="100000" value="${cur}" style="font-size:20px;font-weight:700;text-align:center;margin-bottom:10px">
      <div class="r" style="gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3StepsSaveManualModal()">✓ ${tx('Speichern', 'Save')}</button>
        <button type="button" class="chip" onclick="v27CloseModal()">${tx('Abbrechen', 'Cancel')}</button>
      </div>
    `, true);
  };

  window.v3StepsSaveManualModal = function () {
    const ds = ensureStepsState();
    if (!ds) return;
    const val = Math.max(0, Math.min(100000, Math.round(Number(document.getElementById('v3StepsManualInput')?.value) || 0)));
    ds.history[todayIso()] = val;
    pruneHistoryObj(ds.history);
    if (typeof save === 'function') save();
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof render === 'function') render();
  };

  window.v3StepsOpenStrideModal = function () {
    if (typeof v27Modal !== 'function') return;
    const ds = ensureStepsState();
    if (!ds) return;
    const stride = window.v3StepsGetStrideMeters();
    const gpsNote = stride.gpsAvailableCount > 0
      ? tx(
          `${stride.gpsAvailableCount} passende GPS-Geheinheit${stride.gpsAvailableCount === 1 ? '' : 'en'} gefunden (ab 300 m & 400 Schritten).`,
          `${stride.gpsAvailableCount} matching GPS walk${stride.gpsAvailableCount === 1 ? '' : 's'} found (≥300 m & 400 steps).`
        )
      : tx(
          'Noch keine passende GPS-Geheinheit vorhanden — aktiv ab 300 m & 400 Schritten.',
          'No matching GPS walk yet — used automatically from 300 m & 400 steps.'
        );
    v27Modal(`
      <h2 style="margin-bottom:6px">📏 ${tx('Schrittlänge anpassen', 'Adjust stride length')}</h2>
      <div style="padding:10px 12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--bd);font-size:13px;margin-bottom:10px">
        <b>${tx('Aktuell aktiv:', 'Currently active:')}</b> ${safeEsc(isEn() ? stride.labelEn : stride.labelDe)}
        <div class="mu" style="font-size:11.5px;margin-top:4px;line-height:1.4">${gpsNote}</div>
      </div>
      <label style="display:block;font-size:12.5px;margin-bottom:6px">${tx('Eigene Schrittlänge in cm · 0 = automatisch', 'Custom stride length in cm · 0 = automatic')}
        <input id="v3StepsStrideInput" type="number" min="0" max="120" value="${ds.customStrideCm || 0}" style="font-size:18px;font-weight:700;text-align:center;margin-top:4px">
      </label>
      <p class="mu" style="font-size:11.5px;margin:0 0 12px;line-height:1.4">${tx(
        'Bei 0 cm automatisch: nutzt GPS-Gehen/Wandern ab 300 m & 400 Schritten, sonst deine Körpergröße aus dem Ich-Tab.',
        'At 0 cm automatic: uses GPS walks/hikes from 300 m & 400 steps, otherwise your height from the Me tab.'
      )}</p>
      <div class="r" style="gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3StepsSaveStrideModal()">✓ ${tx('Speichern', 'Save')}</button>
        ${ds.customStrideCm > 0 ? `<button type="button" class="chip" onclick="v3StepsSetField('customStrideCm',0);v27CloseModal()">↻ ${tx('Auto', 'Auto')}</button>` : ''}
        <button type="button" class="chip" onclick="v27CloseModal()">${tx('Abbrechen', 'Cancel')}</button>
      </div>
    `, true);
  };

  window.v3StepsSaveStrideModal = function () {
    const raw = Number(document.getElementById('v3StepsStrideInput')?.value) || 0;
    window.v3StepsSetField('customStrideCm', raw);
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof toast === 'function') {
      toast(raw >= 40 ? tx(`✓ Schrittlänge auf ${Math.round(raw)} cm gesetzt`, `✓ Stride length set to ${Math.round(raw)} cm`) : tx('✓ Automatische Schrittlänge aktiv', '✓ Automatic stride length active'));
    }
  };

  window.v3StepsDismissHomeCard = function () {
    if (typeof S !== 'object' || !S) return;
    S.homeVisible = S.homeVisible || {};
    S.homeVisible.steps = false;
    if (typeof save === 'function') save();
    if (typeof toast === 'function') toast(tx('Schrittzähler-Kachel ausgeblendet — jederzeit im Home-Layout wieder einblendbar.', 'Step counter card hidden — re-enable anytime in Home Layout.'));
    if (typeof render === 'function') render();
  };

  // --- Home Card (active by default!) ---
  window.v3RenderStepsHomeCard = function () {
    const ds = ensureStepsState();
    if (!ds) return '';
    if (S.homeVisible && S.homeVisible.steps === false) return '';
    window.v3StepsSyncFromNative();

    if (!ds.enabled) {
      const rec = window.v3StepsRecommendedGoal();
      return `
        <div class="c" data-card="home_mod_steps" data-module="steps" data-label="${tx('Schrittzähler', 'Step Counter')}" style="padding:12px 14px">
          <div class="r" style="justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:nowrap">
            <div style="flex:1;min-width:0">
              <div style="font-weight:800;font-size:14.5px">👣 ${tx('Schrittzähler', 'Step Counter')}</div>
              <p class="mu" style="font-size:12px;margin:3px 0 0;line-height:1.4">${tx(
                `Optional & nur aktiv, wenn eingeschaltet. Vorschlag: ${fmtNum(rec.goal)} Schritte pro Tag.`,
                `Optional & only runs when enabled. Suggested: ${fmtNum(rec.goal)} steps per day.`
              )}</p>
            </div>
            <button type="button" class="x" style="min-width:30px;min-height:30px;font-size:14px;flex:none" onclick="v3StepsDismissHomeCard()" aria-label="${tx('Ausblenden', 'Hide')}">✕</button>
          </div>
          <div class="r" style="gap:8px;margin-top:9px">
            <button type="button" class="b" style="padding:7px 13px;min-height:36px;font-size:12.5px" onclick="v3StepsToggleEnabled(true)">▶ ${tx('Einschalten', 'Enable')}</button>
            <button type="button" class="chip" style="padding:6px 11px;font-size:12px" onclick="bondOpenSettingsSection('steps')">⚙️ ${tx('Einstellungen', 'Settings')}</button>
          </div>
        </div>`;
    }

    const dt = todayIso();
    const steps = getStepsOnDate(dt);
    const goal = effectiveGoal();
    const pct = Math.min(100, Math.round((steps / Math.max(1, goal)) * 100));
    const km = stepsToKm(steps);

    return `
      <div class="c" data-card="home_mod_steps" data-module="steps" data-label="${tx('Schrittzähler', 'Step Counter')}" style="padding:11px 13px">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:nowrap">
          <div style="flex:1;min-width:0;cursor:pointer" onclick="S.ui=S.ui||{};S.ui.d282DashOpen=S.ui.d282DashOpen||{};S.ui.d282DashOpen.steps=true;go('hist');setTimeout(()=>document.querySelector('[data-card=&quot;dash_steps&quot;]')?.scrollIntoView({behavior:'smooth',block:'start'}),140)">
            <div style="font-weight:800;font-size:14px;display:flex;align-items:baseline;gap:6px;flex-wrap:nowrap;overflow:hidden">
              <span>👣</span>
              <span id="v3StepsHomeCount" style="font-variant-numeric:tabular-nums">${fmtNum(steps)}</span>
              <span class="mu" style="font-size:11.5px;font-weight:600;white-space:nowrap">/ ${fmtNum(goal)}</span>
              <span id="v3StepsHomeKm" class="mu" style="font-size:11.5px;font-weight:600;white-space:nowrap">· ${fmtKm(km)}</span>
            </div>
            <div class="bar" style="height:6px;margin-top:6px"><i id="v3StepsHomeBar" style="width:${pct}%;background:${pct >= 100 ? 'var(--ok)' : 'var(--ac)'}"></i></div>
          </div>
          <div class="r" style="gap:4px;flex-wrap:nowrap;flex:none">
            <span id="v3StepsHomePct" class="chip ${pct >= 100 ? 'on' : ''}" style="font-size:11px;padding:3px 7px;font-variant-numeric:tabular-nums">${pct >= 100 ? '✓ ' : ''}${pct}%</span>
            <button type="button" class="chip" style="padding:5px 8px;font-size:12px" onclick="bondOpenSettingsSection('steps')" aria-label="${tx('Einstellungen', 'Settings')}">⚙️</button>
            <button type="button" class="x" style="min-width:26px;min-height:28px;font-size:13px" onclick="v3StepsDismissHomeCard()" aria-label="${tx('Ausblenden', 'Hide')}">✕</button>
          </div>
        </div>
        ${!hasNativeSteps() ? `
          <div class="r" style="gap:6px;margin-top:8px">
            <button type="button" class="chip" style="padding:4px 9px;font-size:11.5px" onclick="v3StepsAddManual(500)">+500</button>
            <button type="button" class="chip" style="padding:4px 9px;font-size:11.5px" onclick="v3StepsAddManual(1000)">+1.000</button>
            <button type="button" class="chip" style="padding:4px 9px;font-size:11.5px" onclick="v3StepsOpenManualModal()">✎ ${tx('Eingeben', 'Edit')}</button>
          </div>` : ''}
      </div>`;
  };

  // --- Settings Card ---
  window.v3RenderStepsSettingsHtml = function () {
    const ds = ensureStepsState();
    if (!ds) return '';
    window.v3StepsSyncFromNative();
    const rec = window.v3StepsRecommendedGoal();
    const curGoal = effectiveGoal();
    const stride = window.v3StepsGetStrideMeters();
    const isAndroid = hasNativeSteps();
    const hasPerm = isAndroid ? window.AndroidBridge.hasDailyStepPermission() : true;
    const sensorOk = isAndroid ? window.AndroidBridge.isDailyStepSensorAvailable() : false;

    return `
      <div class="settingsRow" style="padding:4px 0 8px;border-bottom:1px solid var(--bd)">
        <span style="flex:1">
          <b>${tx('Schrittzähler aktivieren', 'Enable step counter')}</b>
          <div class="mu" style="font-size:11.5px">${isAndroid
            ? (sensorOk
                ? tx('Hardware-Sensor · läuft nur, wenn eingeschaltet', 'Hardware sensor · only runs while enabled')
                : tx('Kein Hardware-Sensor gefunden · manuell nutzbar', 'No hardware sensor · manual entry available'))
            : tx('Im Browser nur manuell · in der Android-App automatisch', 'Manual only in browser · automatic in Android app')}</div>
        </span>
        <input type="checkbox" style="width:22px;height:22px" ${ds.enabled ? 'checked' : ''} onchange="v3StepsToggleEnabled(this.checked)">
      </div>

      ${isAndroid && ds.enabled && !hasPerm ? `
        <button type="button" class="b" style="width:100%;margin-top:8px" onclick="window.AndroidBridge.requestDailyStepPermission()">${tx('Bewegungs-Berechtigung erlauben', 'Allow activity permission')}</button>` : ''}

      <div style="margin-top:10px">
        <div class="r" style="gap:8px;align-items:flex-end">
          <label style="flex:1;font-size:12px">${tx('Tages-Schrittziel', 'Daily step goal')}
            <input type="number" min="1000" max="50000" step="500" value="${curGoal}" onchange="v3StepsSetField('goal',this.value)">
          </label>
          <button type="button" class="chip" style="min-height:40px;white-space:nowrap" onclick="v3StepsSetField('goal',${rec.goal})">
            ✨ ${fmtNum(rec.goal)} ${tx('übernehmen', 'use')}
          </button>
        </div>
        <div class="mu" style="font-size:11.5px;margin-top:4px">${tx('Empfehlung: ', 'Suggested: ')}${fmtNum(rec.goal)} · ${isEn() ? rec.reasonEn : rec.reasonDe}</div>
      </div>

      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">
        <div class="r" style="justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <b style="font-size:12.5px">${tx('Schrittlänge für Kilometer', 'Stride length for km')}</b>
          <span class="chip ${stride.source === 'gps_walk' ? 'on' : ''}" style="font-size:11.5px;padding:3px 9px">📏 ${safeEsc(isEn() ? stride.labelEn : stride.labelDe)}</span>
        </div>
        <div class="r" style="gap:8px;align-items:flex-end;margin-top:6px">
          <label style="flex:1;font-size:12px">${tx('Eigene Schrittlänge in cm · 0 = automatisch', 'Custom stride length in cm · 0 = automatic')}
            <input type="number" min="0" max="120" value="${ds.customStrideCm || 0}" onchange="v3StepsSetField('customStrideCm',this.value)">
          </label>
          ${ds.customStrideCm > 0 ? `<button type="button" class="chip" style="min-height:40px;white-space:nowrap" onclick="v3StepsSetField('customStrideCm',0)">↻ ${tx('Auto', 'Auto')}</button>` : ''}
        </div>
        <div class="mu" style="font-size:11.5px;margin-top:4px;line-height:1.4">${tx(
          'Bei 0 cm automatisch: nutzt GPS-Gehen/Wandern ab 300 m & 400 Schritten, sonst deine Körpergröße aus dem Ich-Tab.',
          'At 0 cm automatic: uses GPS walks/hikes from 300 m & 400 steps, otherwise your height from the Me tab.'
        )}${stride.source === 'custom' && stride.gpsAvailableCount > 0 ? tx(
          ` (${stride.gpsAvailableCount} GPS-Geheinheit${stride.gpsAvailableCount === 1 ? '' : 'en'} verfügbar)`,
          ` (${stride.gpsAvailableCount} GPS walk${stride.gpsAvailableCount === 1 ? '' : 's'} available)`
        ) : ''}</div>
      </div>

      <div class="settingsRow" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--bd)">
        <span style="flex:1">
          <b>${tx('Zählt für „Jeder Schritt zählt“', 'Counts toward Every Step Counts')}</b>
          <div class="mu" style="font-size:11.5px">${tx('Bei erreichtem Tagesziel gilt der Tag als aktiv.', 'Hitting your daily goal marks the day active.')}</div>
        </span>
        <input type="checkbox" style="width:22px;height:22px" ${ds.countForPulse !== false ? 'checked' : ''} onchange="v3StepsSetField('countForPulse',this.checked)">
      </div>`;
  };

  // --- Dashboard Chart Aggregation (14d / 14w / 14m) ---
  function buildSeries(range) {
    const goal = effectiveGoal();
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const bars = [];

    if (range === '14w') {
      const dow = (today.getDay() + 6) % 7;
      const curMon = new Date(today);
      curMon.setDate(today.getDate() - dow);
      for (let i = 13; i >= 0; i--) {
        const start = new Date(curMon);
        start.setDate(curMon.getDate() - i * 7);
        let sum = 0;
        let days = 0;
        const limit = i === 0 ? (dow + 1) : 7;
        for (let d = 0; d < limit; d++) {
          const dt = new Date(start);
          dt.setDate(start.getDate() + d);
          const key = typeof iso === 'function' ? iso(dt) : dt.toISOString().slice(0, 10);
          sum += getStepsOnDate(key);
          days++;
        }
        const avg = days ? Math.round(sum / days) : 0;
        const lbl = `${String(start.getDate()).padStart(2, '0')}.${String(start.getMonth() + 1).padStart(2, '0')}`;
        bars.push({
          label: lbl.slice(0, 2),
          fullLabel: `${tx('Woche ab', 'Week of')} ${lbl}`,
          total: sum,
          value: avg,
          km: stepsToKm(sum),
          hit: avg >= goal,
          isCurrent: i === 0
        });
      }
      return bars;
    }

    if (range === '14m') {
      for (let i = 13; i >= 0; i--) {
        const mDate = new Date(today.getFullYear(), today.getMonth() - i, 1, 12, 0, 0);
        const y = mDate.getFullYear();
        const m = mDate.getMonth();
        const daysInMonth = new Date(y, m + 1, 0).getDate();
        const limit = i === 0 ? today.getDate() : daysInMonth;
        let sum = 0;
        for (let d = 1; d <= limit; d++) {
          const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          sum += getStepsOnDate(key);
        }
        const avg = limit ? Math.round(sum / limit) : 0;
        const mNames = isEn()
          ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
          : ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
        bars.push({
          label: mNames[m].slice(0, 2),
          fullLabel: `${mNames[m]} ${y}`,
          total: sum,
          value: avg,
          km: stepsToKm(sum),
          hit: avg >= goal,
          isCurrent: i === 0
        });
      }
      return bars;
    }

    // Default: 14 days
    for (let i = 13; i >= 0; i--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      const key = typeof iso === 'function' ? iso(dt) : dt.toISOString().slice(0, 10);
      const steps = getStepsOnDate(key);
      bars.push({
        label: key.slice(8),
        fullLabel: dt.toLocaleDateString(isEn() ? 'en-GB' : 'de-AT'),
        total: steps,
        value: steps,
        km: stepsToKm(steps),
        hit: steps >= goal,
        isCurrent: i === 0
      });
    }
    return bars;
  }

  window.v3StepsSelectBar = function (idx) {
    const ds = ensureStepsState();
    const bars = buildSeries(ds?.range || '14d');
    const b = bars[idx];
    if (!b) return;
    lastBarInfoText = ds?.range === '14d'
      ? `${b.fullLabel}: ${fmtNum(b.total)} ${tx('Schritte', 'steps')} · ${fmtKm(b.km)}`
      : `${b.fullLabel}: ${fmtNum(b.total)} ${tx('gesamt', 'total')} · Ø ${fmtNum(b.value)}/${tx('Tag', 'day')} · ${fmtKm(b.km)}`;
    const el = document.getElementById('v3StepsBarInfo');
    if (el) el.textContent = lastBarInfoText;
  };

  window.v3RenderStepsDashboardCard = function () {
    const ds = ensureStepsState();
    if (!ds) return '';
    const hasAnyData = Object.values(ds.history || {}).some(v => Number(v) > 0);
    if (!ds.enabled && !hasAnyData) return '';

    const range = ds.range || '14d';
    const goal = effectiveGoal();
    const bars = buildSeries(range);
    const maxVal = Math.max(goal, 1, ...bars.map(b => b.value));
    const goalBottomPct = Math.min(96, Math.max(8, Math.round((goal / maxVal) * 100)));
    const todaySteps = getStepsOnDate(todayIso());
    const totalSum = bars.reduce((a, b) => a + b.total, 0);
    const avgPerBucket = Math.round(bars.reduce((a, b) => a + b.value, 0) / Math.max(1, bars.length));
    const hitCount = bars.filter(b => b.hit).length;
    const totalKm = stepsToKm(totalSum);
    const stride = window.v3StepsGetStrideMeters();

    const colsHtml = bars.map((b, idx) => {
      const hPx = b.value > 0 ? Math.max(6, Math.round((b.value / maxVal) * 104)) : 4;
      const bg = b.value === 0 ? '' : (b.hit ? 'background:var(--ok)' : 'background:var(--ac)');
      return `<button type="button" class="d282-day ${b.isCurrent ? 'is-today' : ''}" onclick="v3StepsSelectBar(${idx})" aria-label="${safeEsc(b.fullLabel)}: ${b.value}">
        <span class="d282-columns"><span class="d282-bar ${b.value === 0 ? 'is-zero' : ''}" style="height:${hPx}px;${bg}"></span></span>
        <small>${safeEsc(b.label)}</small>
      </button>`;
    }).join('');

    return `
      <div class="c" data-card="dash_steps" data-label="${tx('Schrittzähler', 'Step Counter')}">
        <div class="r" style="justify-content:space-between;align-items:center;gap:6px">
          <h3 style="margin:0">👣 ${tx('Schrittzähler', 'Step Counter')}</h3>
          <button type="button" class="chip" style="padding:4px 10px;font-size:11.5px" onclick="bondOpenSettingsSection('steps')">⚙️ ${tx('Einstellen', 'Settings')}</button>
        </div>

        <div class="d282-stats" style="margin-top:8px">
          <div class="d282-stat">
            <span class="d282-stat-ic">👣</span>
            <span class="d282-stat-body"><strong>${fmtNum(todaySteps)}</strong><small>${tx('Heute', 'Today')} · ${fmtKm(stepsToKm(todaySteps))}</small></span>
          </div>
          <div class="d282-stat">
            <span class="d282-stat-ic">📊</span>
            <span class="d282-stat-body"><strong>${fmtNum(avgPerBucket)}</strong><small>${tx('Ø pro Tag', 'Avg / day')}</small></span>
          </div>
          <div class="d282-stat">
            <span class="d282-stat-ic">🗺️</span>
            <span class="d282-stat-body"><strong>${fmtKm(totalKm)}</strong><small>${range === '14d' ? '14 T.' : range === '14w' ? '14 Wo.' : '14 Mo.'}</small></span>
          </div>
          <div class="d282-stat">
            <span class="d282-stat-ic">🎯</span>
            <span class="d282-stat-body"><strong>${hitCount}/14</strong><small>${tx('Ziel erreicht', 'Goal hit')}</small></span>
          </div>
        </div>

        <div class="r" style="gap:6px;margin:10px 0 6px;flex-wrap:wrap">
          <button type="button" class="chip ${range === '14d' ? 'on' : ''}" style="padding:4px 10px;font-size:12px" onclick="v3StepsSetField('range','14d')">${tx('14 Tage', '14 days')}</button>
          <button type="button" class="chip ${range === '14w' ? 'on' : ''}" style="padding:4px 10px;font-size:12px" onclick="v3StepsSetField('range','14w')">${tx('14 Wochen', '14 weeks')}</button>
          <button type="button" class="chip ${range === '14m' ? 'on' : ''}" style="padding:4px 10px;font-size:12px" onclick="v3StepsSetField('range','14m')">${tx('14 Monate', '14 months')}</button>
        </div>

        <div style="position:relative">
          <div style="position:absolute;left:0;right:0;bottom:${22 + Math.round(goalBottomPct * 1.04)}px;border-top:1.5px dashed var(--ok);opacity:.55;pointer-events:none;z-index:1"></div>
          <div class="d282-chart">${colsHtml}</div>
        </div>

        <div id="v3StepsBarInfo" class="mu" style="font-size:12px;margin-top:6px;min-height:16px">
          ${lastBarInfoText ? safeEsc(lastBarInfoText) : tx(`Ziel: ${fmtNum(goal)} / Tag · Balken antippen für Details.`, `Goal: ${fmtNum(goal)} / day · tap a bar for details.`)}
        </div>
        <div style="margin-top:6px">
          <button type="button" class="chip" style="padding:4px 10px;font-size:11.5px" onclick="v3StepsOpenStrideModal()">📏 ${tx('Schrittlänge', 'Stride length')}: ${safeEsc(isEn() ? stride.labelEn : stride.labelDe)} ✎</button>
        </div>
      </div>`;
  };

  // --- Inject Home card via vToday wrapper ---
  if (typeof vToday === 'function') {
    const _prevVTodaySteps = vToday;
    vToday = function () {
      const html = _prevVTodaySteps();
      if (S.homeVisible && S.homeVisible.steps === false) return html;
      const cardHtml = window.v3RenderStepsHomeCard();
      if (!cardHtml) return html;
      const tpl = document.createElement('template');
      tpl.innerHTML = html;
      if (tpl.content.querySelector('[data-card="home_mod_steps"]')) return html;
      const wrap = document.createElement('template');
      wrap.innerHTML = cardHtml;
      const node = wrap.content.firstElementChild;
      if (!node) return html;
      const anchor = tpl.content.querySelector('[data-card="home_mod_pulse"]')
        || tpl.content.querySelector('section[data-module="plans"]')
        || tpl.content.querySelector('[data-card="home_plans"]');
      if (anchor) anchor.after(node);
      else tpl.content.prepend(node);
      return tpl.innerHTML;
    };
  }

  window.addEventListener('focus', () => {
    if (window.v3StepsSyncFromNative()) {
      refreshHomeStepNumbers(getStepsOnDate(todayIso()));
    }
  });
})();
