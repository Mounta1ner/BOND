/* BOND (v3.1) - „Ich“-Menü: Körpergröße, Gewicht, BMI & Gewichtsverlauf */
(function () {
  'use strict';

  function isEn() {
    return typeof S !== 'undefined' && S && S.lang === 'en';
  }

  function t(de, en) {
    return isEn() ? en : de;
  }

  function safeEsc(v) {
    if (typeof esc === 'function') return esc(v == null ? '' : String(v));
    return String(v == null ? '' : v);
  }

  window.v3OpenIchTab = function () {
    if (typeof go === 'function') go('ich');
  };

  function ichAccordionCard(key, titleHtml, badgeHtml, innerHtml, defaultOpen = false) {
    const isOpen = (S.ui && S.ui.ichOpen && S.ui.ichOpen[key] !== undefined)
      ? !!S.ui.ichOpen[key]
      : !!defaultOpen;
    return `
      <div class="c">
        <details ${isOpen ? 'open' : ''} ontoggle="S.ui=S.ui||{};S.ui.ichOpen=S.ui.ichOpen||{};S.ui.ichOpen['${key}']=this.open;save()">
          <summary style="list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px">
            <span style="font-weight:700;font-size:15px">${titleHtml}</span>
            <span class="r" style="gap:6px;flex-wrap:nowrap;flex-shrink:0">
              ${badgeHtml ? `<span class="chip" style="font-size:11px;padding:2px 8px">${badgeHtml}</span>` : ''}
              <span class="mu" style="font-size:12px">▾</span>
            </span>
          </summary>
          <div style="margin-top:10px">${innerHtml}</div>
        </details>
      </div>`;
  }

  window.setAge = function (val) {
    if (typeof S === 'undefined' || !S) return;
    const raw = String(val == null ? '' : val).trim();
    if (!raw) {
      delete S.age;
      if (typeof save === 'function') save();
      if (typeof render === 'function') render();
      return;
    }
    const n = Math.round(Number(raw));
    if (!Number.isFinite(n) || n < 14 || n > 99) {
      if (typeof toast === 'function') toast(t('Alter bitte zwischen 14 und 99 Jahren eingeben.', 'Please enter an age between 14 and 99.'));
      return;
    }
    S.age = n;
    if (typeof save === 'function') save();
    if (typeof toast === 'function') toast(t(`Alter gespeichert: ${n} Jahre`, `Age saved: ${n} years`));
    if (typeof render === 'function') render();
  };

  window.setFitnessRefMode = function (mode) {
    if (typeof S === 'undefined' || !S) return;
    S.fitnessRefMode = mode === 'modified' ? 'modified' : 'standard';
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  function renderPauseAndJokerIchCard() {
    const pm = (typeof S === 'object' && S.pauseMode) ? S.pauseMode : { active: false, reason: '', until: '' };
    const js = typeof window.v3GetJokerStats === 'function' ? window.v3GetJokerStats() : { max: 2, used: 0, remaining: 2 };
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yIso = typeof iso === 'function' ? iso(yesterday) : yesterday.toISOString().slice(0, 10);
    const yProtected = typeof window.v3IsDateProtected === 'function' ? window.v3IsDateProtected(yIso) : false;

    const badge = pm.active
      ? t('Aktiv', 'Active')
      : `${js.remaining}/${js.max} ${t('Joker', 'jokers')}`;
    const inner = `
        <p class="mu" style="font-size:12px;margin:0 0 8px">${t(
          'Bei Urlaub, Krankheit oder Regeneration bleiben Serien & Make-me-feel-it fair geschützt.',
          'Protects streaks and Make-me-feel-it rules during vacation, illness, or recovery.'
        )}</p>
        ${pm.active ? `
          <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
            <span style="font-size:13px"><b>${safeEsc(pm.reason || t('Pausiert', 'Paused'))}</b>${pm.until ? ` (${t('bis', 'until')} ${safeEsc(pm.until)})` : ''}</span>
            <button type="button" class="b" onclick="if(typeof v3TogglePauseMode==='function')v3TogglePauseMode(false)">▶️ ${t('Pause beenden', 'Resume')}</button>
          </div>
        ` : `
          <div class="r" style="gap:6px;align-items:center;flex-wrap:wrap">
            <input id="ichPauseReason" style="flex:1;min-width:140px" placeholder="${t('Grund (z. B. Urlaub, Erholung)', 'Reason (e.g. Vacation)')}">
            <input id="ichPauseUntil" type="date" style="width:auto" title="${t('Optional bis Datum', 'Optional until date')}">
            <button type="button" class="b g" onclick="if(typeof v3TogglePauseMode==='function')v3TogglePauseMode(true, document.getElementById('ichPauseReason')?.value||'Regeneration / Urlaub', document.getElementById('ichPauseUntil')?.value||'')">⏸️ ${t('Pausieren', 'Pause')}</button>
          </div>
        `}
        <div class="r" style="justify-content:space-between;align-items:center;margin-top:10px;padding-top:8px;border-top:1px solid var(--bd);font-size:12px">
          <span>🃏 ${t('Serien-Joker diesen Monat:', 'Monthly streak jokers:')} <b>${js.remaining} / ${js.max}</b> ${t('frei', 'left')}</span>
          ${!yProtected && js.remaining > 0 ? `<button type="button" class="chip" onclick="if(typeof v3UseStreakJoker==='function')v3UseStreakJoker('${yIso}')">🃏 ${t('Gestern schützen', 'Protect yesterday')}</button>` : ''}
        </div>`;
    return ichAccordionCard(
      'pause',
      `⏸️ ${t('Urlaubs-/Pausiermodus & Joker', 'Pause mode & Streak Jokers')}`,
      badge,
      inner,
      !!pm.active
    );
  }

  function safeNum(v, fallback = 0) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function cutoffIsoDays(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return typeof iso === 'function' ? iso(d) : d.toISOString().slice(0, 10);
  }

  function fmtPaceMinKm(km, sec) {
    if (!(km > 0.05) || !(sec > 0)) return '–';
    const paceSec = Math.round(sec / km);
    const m = Math.floor(paceSec / 60);
    const s = paceSec % 60;
    return `${m}:${String(s).padStart(2, '0')} /km`;
  }

  function collectBiomechanicsAndOutdoor() {
    const sessions = Array.isArray(S?.outdoorSessions)
      ? S.outdoorSessions.slice().sort((a, b) => String(a.startedAt || a.date || '').localeCompare(String(b.startedAt || b.date || '')))
      : [];
    const cutoff30 = cutoffIsoDays(30);
    const sessions30 = sessions.filter(s => String(s.date || '') >= cutoff30);
    const totalKm30 = sessions30.reduce((a, x) => a + safeNum(x.distanceKm), 0);

    const isRun = s => s && (s.sportId === 'run' || /run|lauf|jog/i.test(String(s.sportName || '')));
    const runs = sessions.filter(s => isRun(s) && safeNum(s.distanceKm) >= 0.5 && safeNum(s.durationSec) >= 60);
    const recentRuns = runs.slice(-10);

    const avgWhere = (arr, fn) => {
      const vals = arr.map(fn).filter(v => Number.isFinite(v) && v > 0);
      if (!vals.length) return { avg: 0, count: 0 };
      return { avg: vals.reduce((a, b) => a + b, 0) / vals.length, count: vals.length };
    };

    const runKm = recentRuns.reduce((a, x) => a + safeNum(x.distanceKm), 0);
    const runSec = recentRuns.reduce((a, x) => a + safeNum(x.durationSec), 0);
    const avgKmh = runSec > 0 ? (runKm / (runSec / 3600)) : 0;

    const cad = avgWhere(recentRuns, r => safeNum(r.avgCadenceSpm));
    const stride = avgWhere(recentRuns, r => safeNum(r.avgStrideM));
    const gct = avgWhere(recentRuns, r => safeNum(r.avgGctMs));

    const heightM = safeNum(S?.height) >= 100 ? safeNum(S.height) / 100 : 0;
    const strideRatio = (stride.avg > 0 && heightM > 0) ? (stride.avg / heightM) : 0;

    // Pace-Trend zwischen neuerer und älterer Hälfte der letzten Läufe
    let paceTrendSec = null;
    if (recentRuns.length >= 4) {
      const mid = Math.floor(recentRuns.length / 2);
      const older = recentRuns.slice(0, mid);
      const newer = recentRuns.slice(mid);
      const pOld = older.reduce((a, x) => a + safeNum(x.durationSec), 0) / Math.max(0.1, older.reduce((a, x) => a + safeNum(x.distanceKm), 0));
      const pNew = newer.reduce((a, x) => a + safeNum(x.durationSec), 0) / Math.max(0.1, newer.reduce((a, x) => a + safeNum(x.distanceKm), 0));
      paceTrendSec = Math.round(pNew - pOld); // negativ = schneller geworden
    }

    // Positive Splits (Einbruch gegen Ende eines Laufs) & Intensitätsverteilung
    let splitFadeCount = 0;
    let splitAnalyzedCount = 0;
    recentRuns.forEach(r => {
      if (Array.isArray(r.splits) && r.splits.length >= 3) {
        splitAnalyzedCount++;
        const first = safeNum(r.splits[0]?.sec);
        const last = safeNum(r.splits[r.splits.length - 1]?.sec);
        if (first > 0 && last > first * 1.08) splitFadeCount++;
      }
    });
    const hardRuns = recentRuns.filter(r => r.feeling === 'hart').length;
    const easyRuns = recentRuns.filter(r => r.feeling === 'locker').length;

    const nonRun30 = sessions30.filter(s => !isRun(s) && safeNum(s.distanceKm) > 0);
    const nonRunStride = avgWhere(nonRun30, s => safeNum(s.avgStrideM));
    const nonRunCad = avgWhere(nonRun30, s => safeNum(s.avgCadenceSpm));
    const nonRunGct = avgWhere(nonRun30, s => safeNum(s.avgGctMs));

    return {
      sessions,
      sessions30,
      totalKm30,
      runs,
      recentRuns,
      runKm,
      runSec,
      avgKmh,
      avgCadence: cad.avg ? Math.round(cad.avg) : 0,
      avgStrideM: stride.avg ? Math.round(stride.avg * 100) / 100 : 0,
      avgGctMs: gct.avg ? Math.round(gct.avg) : 0,
      strideRatio,
      paceTrendSec,
      splitFadeCount,
      splitAnalyzedCount,
      hardRuns,
      easyRuns,
      nonRun30,
      nonRunStrideM: nonRunStride.avg ? Math.round(nonRunStride.avg * 100) / 100 : 0,
      nonRunCadence: nonRunCad.avg ? Math.round(nonRunCad.avg) : 0,
      nonRunGctMs: nonRunGct.avg ? Math.round(nonRunGct.avg) : 0
    };
  }

  function collectLoadAndExerciseStats() {
    // 1) RPE & Outdoor-Gefühl
    const rpeList = [];
    const fbObj = (typeof S === 'object' && S?.workoutFeedback) ? S.workoutFeedback : {};
    Object.keys(fbObj).sort().forEach(dt => {
      const dayFb = fbObj[dt] || {};
      Object.keys(dayFb).forEach(pid => {
        const entry = dayFb[pid];
        const val = safeNum(entry?.rpe);
        if (val >= 1 && val <= 4) {
          const pl = (S.plans || []).find(p => p.id === pid);
          rpeList.push({ dt, pid, planName: pl?.name || 'Plan', rpe: val });
        }
      });
    });
    const recentRpe = rpeList.slice(-14);
    const outList = Array.isArray(S?.outdoorSessions) ? S.outdoorSessions.slice(-14) : [];

    const rpeCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    recentRpe.forEach(x => { rpeCounts[x.rpe] = (rpeCounts[x.rpe] || 0) + 1; });
    const outHard = outList.filter(s => s.feeling === 'hart').length;
    const outEasy = outList.filter(s => s.feeling === 'locker').length;
    const outGood = outList.filter(s => s.feeling === 'gut' || !s.feeling).length;

    const totalFeelings = recentRpe.length + outList.length;
    const hardOrPain = rpeCounts[3] + rpeCounts[4] + outHard;
    const recentPainEntry = recentRpe.slice().reverse().find(x => x.rpe === 4) || null;
    const painPlanExists = recentPainEntry ? (S.plans || []).find(p => p.id === recentPainEntry.pid) : null;

    // 2) Übungs-Häufigkeit (30 Tage bevorzugt, sonst Gesamt)
    const cutoff30 = cutoffIsoDays(30);
    const gatherSince = (minIso) => {
      const byEx = {};
      const pillars = { strength: 0, core: 0, cardio: 0, mobility: 0 };
      let pushCount = 0;
      let backPostureCount = 0;

      const addItem = (id, name, weight, explicitCat) => {
        const key = id || ('name:' + (name || 'Übung'));
        if (!byEx[key]) byEx[key] = { id, name: name || 'Übung', count: 0 };
        byEx[key].count += weight;

        const exObj = (id && typeof ex === 'function') ? ex(id) : null;
        const catStr = String(explicitCat || exObj?.c || '').toLowerCase();
        const subStr = String(exObj?.sub || '').toLowerCase();
        const nameStr = String(exObj?.n || name || '').toLowerCase();
        const grpStr = String(exObj?.g || '').toLowerCase();

        if (/rumpf|core|bauch|plank/.test(catStr + ' ' + nameStr)) {
          pillars.core += weight;
        } else if (/outdoor|ausdauer|schnelligkeit|cardio|lauf|rad|burpee|seil|step/.test(catStr + ' ' + subStr + ' ' + nameStr)) {
          pillars.cardio += weight;
        } else if (/dehnung|mobil|gleichgewicht|balance|atmen/.test(catStr)) {
          pillars.mobility += weight;
        } else {
          pillars.strength += weight;
        }

        if (/liegestütz|push|bankdrück|dips|brust|trizeps/.test(nameStr + ' ' + grpStr)) pushCount += weight;
        if (/rücken|rudern|klimmzug|zug|superman|hyperext|schulterblatt|pull/.test(nameStr + ' ' + grpStr)) backPostureCount += weight;
      };

      // Detailliertes Satz-Log (S.setLog)
      const setDates = Object.keys(S?.setLog || {}).filter(d => !minIso || d >= minIso);
      setDates.forEach(d => {
        const dayPlans = S.setLog[d] || {};
        Object.keys(dayPlans).forEach(pid => {
          const p = (S.plans || []).find(x => x.id === pid);
          const items = dayPlans[pid] || {};
          Object.keys(items).forEach(idxStr => {
            const arr = items[idxStr];
            if (!Array.isArray(arr) || !arr.length) return;
            const exId = p?.items?.[Number(idxStr)]?.ex;
            const exObj = exId && typeof ex === 'function' ? ex(exId) : null;
            addItem(exId, exObj?.n || 'Übung', arr.length, exObj?.c);
          });
        });
      });

      // Fallback Legacy S.log ohne S.setLog-Eintrag
      Object.keys(S?.log || {}).filter(d => !minIso || d >= minIso).forEach(d => {
        const dayPlans = S.log[d] || {};
        Object.keys(dayPlans).forEach(pid => {
          const p = (S.plans || []).find(x => x.id === pid);
          if (!p) return;
          const items = dayPlans[pid] || {};
          Object.keys(items).forEach(idxStr => {
            const sets = safeNum(items[idxStr]);
            if (sets <= 0) return;
            if (Array.isArray(S?.setLog?.[d]?.[pid]?.[idxStr]) && S.setLog[d][pid][idxStr].length) return;
            const exId = p.items?.[Number(idxStr)]?.ex;
            const exObj = exId && typeof ex === 'function' ? ex(exId) : null;
            addItem(exId, exObj?.n || 'Übung', sets, exObj?.c);
          });
        });
      });

      // Einzelübungen (ohne planId, um Doppelzählung zu vermeiden)
      (S?.exerciseHistory || []).forEach(h => {
        const dStr = String(h?.at || '').slice(0, 10);
        if (minIso && dStr < minIso) return;
        if (h?.planId) return;
        addItem(h.id, h.name, 1);
      });

      // Outdoor-Einheiten
      (S?.outdoorSessions || []).forEach(os => {
        const dStr = String(os?.date || '');
        if (minIso && dStr < minIso) return;
        addItem('outdoor_' + (os.sportId || 'run'), os.sportName || 'Outdoor', 2, 'Outdoor');
      });

      const totalUnits = pillars.strength + pillars.core + pillars.cardio + pillars.mobility;
      return { byEx, pillars, totalUnits, pushCount, backPostureCount };
    };

    let periodStats = gatherSince(cutoff30);
    let isAllTime = false;
    if (periodStats.totalUnits < 5) {
      periodStats = gatherSince('');
      isAllTime = true;
    }
    const topExercises = Object.values(periodStats.byEx).sort((a, b) => b.count - a.count).slice(0, 5);

    return {
      recentRpe,
      outList,
      rpeCounts,
      outHard,
      outEasy,
      outGood,
      totalFeelings,
      hardOrPain,
      recentPainEntry,
      painPlanExists,
      isAllTime,
      topExercises,
      pillars: periodStats.pillars,
      totalUnits: periodStats.totalUnits,
      pushCount: periodStats.pushCount,
      backPostureCount: periodStats.backPostureCount
    };
  }

  function renderHolisticOverviewCard(bio, load, cog) {
    const st = typeof stats === 'function' ? stats() : { run: 0, best: 0, total: 0 };
    const latestEval = Array.isArray(S?.mindState?.evaluations) ? S.mindState.evaluations[0] : null;
    const DB = window.BOND_MIND_DB || {};
    const topDriver = latestEval?.dominantDrivers?.[0] ? DB.STRESS_DRIVER_INFO?.[latestEval.dominantDrivers[0]] : null;
    const persInfo = latestEval?.primaryPersonality ? DB.PERSONALITY_TYPE_INFO?.[latestEval.primaryPersonality] : null;
    const defLvl = S?.defaultPlanLevel || 'Anfänger';

    let focusTitle = '';
    let focusBody = '';
    if (load.recentPainEntry) {
      focusTitle = t('Schmerzschutz & Regeneration priorisieren', 'Prioritize joint protection & recovery');
      focusBody = t(
        `Bei „${load.recentPainEntry.planName}“ wurden Beschwerden gemeldet. Gönn dir etwas Entlastung, Mobility und lockere Atmung vor dem nächsten intensiven Reiz.`,
        `Discomfort was logged in "${load.recentPainEntry.planName}". Prioritize gentle relief, mobility, and easy breathing before your next hard session.`
      );
    } else if (load.totalFeelings >= 3 && load.hardOrPain / load.totalFeelings >= 0.45) {
      focusTitle = t('Belastungs-Steuerung: mehr 80/20-Erholung', 'Load control: shift towards 80/20 recovery');
      focusBody = t(
        'Viele deiner letzten Einheiten fühlten sich sehr anstrengend an. Reduziere kurzfristig 1 Satz oder laufe häufiger locker in Zone 2.',
        'Many recent sessions felt very hard. Trim 1 set temporarily or shift more runs into easy Zone 2.'
      );
    } else if (bio.avgCadence > 0 && bio.avgCadence < 160) {
      focusTitle = t('Laufökonomie: Schrittfrequenz leicht erhöhen', 'Running economy: boost cadence slightly');
      focusBody = t(
        `Deine Ø Schrittfrequenz liegt bei ${bio.avgCadence} /Min. Mit +5–8 Schritten/Min (kürzerer Bodenkontakt) wirst du effizienter und gelenkschonender schneller.`,
        `Your avg cadence is ${bio.avgCadence} spm. +5–8 spm (shorter ground contact) boosts speed smoothly with less joint impact.`
      );
    } else if (load.totalUnits >= 8 && load.pillars.mobility === 0) {
      focusTitle = t('Ausgleich im Alltag: Mobilität & Dehnung ergänzen', 'Daily balance: add mobility & stretching');
      focusBody = t(
        'Du trainierst fleißig Kraft/Ausdauer, aber Mobilität liegt bei 0 %. Schon 5 Min. Dehnung/Rumpfdrehung halten Gelenke geschmeidig.',
        'Great strength/cardio consistency, while mobility is at 0%. Even 5 min of stretching keeps joints supple.'
      );
    } else if (!S?.fitnessAssessment?.updatedAt || !latestEval) {
      focusTitle = t('Persönliches Profil vervollständigen', 'Complete your personal baseline');
      focusBody = t(
        'Je mehr Daten aus Einstufungstest, Mind-Fragebogen, Kognitiv-Drills & Outdoor-Läufen vorliegen, desto präziser passen sich deine Empfehlungen an.',
        'As you log Fitness Test, Mind questionnaire, Cognitive drills & Outdoor runs, your recommendations adapt automatically.'
      );
    } else {
      focusTitle = t('Starke Basis – gezielt feintunen', 'Strong foundation – keep fine-tuning');
      focusBody = t(
        `${st.run ? `${st.run} Tage Serie aktiv! ` : ''}Halte die Balance aus Kraft, Zone-2-Bewegung, ${topDriver ? `Entlastung bei „${topDriver.name}“` : 'mentaler Klarheit'} und kurzen Kognitiv-Reizen.`,
        `${st.run ? `${st.run}-day streak active! ` : ''}Maintain your mix of strength, Zone-2 cardio, mental clarity, and short cognitive drills.`
      );
    }

    return `
      <div class="c" style="border:1.5px solid var(--ac)">
        <div class="r" style="justify-content:space-between;align-items:center;gap:6px">
          <h3 style="margin:0">✨ ${t('Alles über dich · 360°-Profil', 'Everything about you · 360° Profile')}</h3>
          <span class="chip on" style="font-size:11px">${safeEsc(defLvl)}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:10px 0">
          <div style="padding:8px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
            <div style="font-size:11px;color:var(--mu)">💪 ${t('Körper', 'Body')}</div>
            <div style="font-size:14px;font-weight:800;margin-top:2px">${st.run || 0} ${t('Tage Serie', 'd streak')}</div>
            <div class="mu" style="font-size:11px">${bio.totalKm30 > 0 ? `${bio.totalKm30.toFixed(1)} km / 30T` : `${st.total || 0} ${t('Workouts', 'workouts')}`}</div>
          </div>
          <div style="padding:8px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
            <div style="font-size:11px;color:var(--mu)">🧠 Mind</div>
            <div style="font-size:13px;font-weight:800;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${persInfo ? safeEsc(persInfo.name.split(' ')[0]) : t('Offen', 'Open')}</div>
            <div class="mu" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${topDriver ? safeEsc(topDriver.name) : t('Test offen', 'Quiz open')}</div>
          </div>
          <div style="padding:8px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
            <div style="font-size:11px;color:var(--mu)">🧩 ${t('Kognitiv', 'Cognitive')}</div>
            <div style="font-size:13px;font-weight:800;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${cog ? `${cog.overallRank.badge} ${safeEsc(cog.overallRank.name)}` : '🌱 —'}</div>
            <div class="mu" style="font-size:11px">${cog ? `Ø ${cog.levelAvg}/7 · ${cog.totalSessions}×` : '0×'}</div>
          </div>
        </div>
        <div style="padding:9px 11px;border-radius:10px;background:var(--ac2);font-size:12px;line-height:1.45">
          <b>🎯 ${t('Dein wichtigster Hebel aktuell:', 'Top focus right now:')} ${safeEsc(focusTitle)}</b><br>
          ${safeEsc(focusBody)}
        </div>
      </div>`;
  }

  function renderRunningAndMovementInsightsCard(bio) {
    if (!bio.recentRuns.length) {
      const hasWalkBike = bio.nonRun30.length > 0;
      const walkMetrics = hasWalkBike ? `
        <div class="v3-out-grid" style="margin:8px 0">
          <div class="v3-out-kpi"><div class="v3-out-kpi-val">${bio.nonRun30.length}×</div><div class="v3-out-kpi-lbl">${t('Outdoor (30 T.)', 'Outdoor (30d)')}</div></div>
          <div class="v3-out-kpi"><div class="v3-out-kpi-val">${bio.totalKm30.toFixed(1)} <small style="font-size:.55em">km</small></div><div class="v3-out-kpi-lbl">${t('Gesamtstrecke', 'Total dist')}</div></div>
          ${bio.nonRunStrideM ? `<div class="v3-out-kpi"><div class="v3-out-kpi-val">${bio.nonRunStrideM.toFixed(2)} m</div><div class="v3-out-kpi-lbl">${t('Ø Schrittlänge', 'Avg stride')}</div></div>` : ''}
          ${bio.nonRunGctMs ? `<div class="v3-out-kpi"><div class="v3-out-kpi-val">~${bio.nonRunGctMs} ms</div><div class="v3-out-kpi-lbl">${t('Ø Bodenkontakt', 'Avg GCT')}</div></div>` : ''}
        </div>` : '';
      const innerEmpty = `
          ${walkMetrics}
          <p class="mu" style="font-size:12px;margin:0 0 10px">${t(
            'Sobald GPS-Läufe mit Schrittlänge, Frequenz & Bodenkontakt aufgezeichnet werden, siehst du hier konkrete Tipps, wie du effizienter und schneller wirst.',
            'Once GPS runs with stride length, cadence & ground contact are saved, personalized speed and economy tips appear here.'
          )}</p>
          ${typeof window.v3OutdoorStartSport === 'function' ? `<button type="button" class="b g" onclick="v3OutdoorStartSport('run')">🏃 ${t('Ersten GPS-Lauf starten', 'Start first GPS run')}</button>` : ''}`;
      return ichAccordionCard(
        'running',
        `🏃 ${t('Lauf- & Bewegungs-Coach', 'Running & Movement Coach')}`,
        hasWalkBike ? `${bio.nonRun30.length}× · ${bio.totalKm30.toFixed(1)} km` : t('Bereit', 'Ready'),
        innerEmpty,
        false
      );
    }

    const paceStr = fmtPaceMinKm(bio.runKm, bio.runSec);
    const trendTxt = bio.paceTrendSec === null ? '' : bio.paceTrendSec <= -4
      ? t(` · ↗ ${Math.abs(bio.paceTrendSec)}s/km schneller`, ` · ↗ ${Math.abs(bio.paceTrendSec)}s/km faster`)
      : bio.paceTrendSec >= 5
        ? t(` · ${bio.paceTrendSec}s/km ruhiger`, ` · ${bio.paceTrendSec}s/km slower`)
        : t(' · stabil', ' · steady');

    const tips = [];
    // 1. Kadenz & Schrittlänge (Schneller werden ohne Bremsen)
    if (bio.avgCadence > 0) {
      if (bio.avgCadence < 158) {
        const targetCad = Math.min(176, bio.avgCadence + 8);
        tips.push(t(
          `Schrittfrequenz erhöhen (${bio.avgCadence} → ~${targetCad} /Min): Kürzere, schnellere Schritte setzen den Fuß direkt unter dem Körperschwerpunkt auf, vermeiden „Bremsen“ über die Ferse und machen dich bei gleichem Puls schneller.`,
          `Increase cadence (${bio.avgCadence} → ~${targetCad} spm): Shorter, quicker steps land under your center of mass, avoiding braking forces and boosting efficiency.`
        ));
      } else if (bio.avgCadence <= 168) {
        tips.push(t(
          `Solide Grundfrequenz (${bio.avgCadence} /Min): Baue nach lockeren Läufen 4–6× 20 Sek. lockere Steigerungsläufe ein, um bei Tempo-Läufen sauber Richtung 170+ /Min zu kommen.`,
          `Solid base cadence (${bio.avgCadence} spm): Add 4–6× 20s relaxed strides after easy runs to unlock higher speed smoothly.`
        ));
      } else {
        tips.push(t(
          `Starke Lauffrequenz (${bio.avgCadence} /Min): Dein Takt passt sehr gut – für den nächsten Temporsprung lohnt sich vor allem etwas mehr ruhiges Grundlagen-Volumen in Zone 2.`,
          `Strong running cadence (${bio.avgCadence} spm): Your turnover is dialed in — focus on Zone-2 aerobic base volume + weekly intervals for the next speed jump.`
        ));
      }
    }

    // 2. Schrittlänge im Verhältnis zur Körpergröße
    if (bio.avgStrideM > 0) {
      if (bio.strideRatio > 0.67 && bio.avgCadence > 0 && bio.avgCadence < 162) {
        tips.push(t(
          `Schrittlänge (${bio.avgStrideM.toFixed(2)} m · ${Math.round(bio.strideRatio * 100)} % der Körpergröße): Eher weit nach vorne gegriffen. Fuß etwas früher unter der Hüfte landen lassen und Vortrieb nach hinten holen.`,
          `Stride (${bio.avgStrideM.toFixed(2)} m): Watch for slight overstriding; aim to land beneath your hips and push behind you.`
        ));
      } else if (bio.avgCadence >= 166 && ((bio.strideRatio > 0 && bio.strideRatio < 0.56) || bio.avgStrideM < 0.92)) {
        tips.push(t(
          `Abdruckkraft ausbauen (Schrittlänge ${bio.avgStrideM.toFixed(2)} m): Deine Frequenz ist hoch – mit Ausfallschritten, Wadenheben oder sanften Hügelsprints gewinnst du mehr Raumgriff pro Schritt.`,
          `Build push-off power (stride ${bio.avgStrideM.toFixed(2)} m): Combine your high cadence with lunges, calf raises, or short hill sprints to lengthen stride naturally.`
        ));
      } else {
        tips.push(t(
          `Ausgewogene Schrittlänge (${bio.avgStrideM.toFixed(2)} m${bio.strideRatio > 0 ? ` · ${Math.round(bio.strideRatio * 100)} % der Größe` : ''}): Gutes Gleichgewicht aus Frequenz und Vortrieb.`,
          `Balanced stride length (${bio.avgStrideM.toFixed(2)} m): Healthy balance of cadence and forward drive.`
        ));
      }
    }

    // 3. Bodenkontaktzeit
    if (bio.avgGctMs > 0) {
      if (bio.avgGctMs > 270) {
        tips.push(t(
          `Bodenkontakt verkürzen (~${bio.avgGctMs} ms): Kurzes Seilspringen (2–3 Min.), aktiver Fußaufsatz am Mittelfuß und starker Rumpf reduzieren „Einsinken“ beim Abdruck.`,
          `Reduce ground contact (~${bio.avgGctMs} ms): Short jump-rope sets (2–3 min), midfoot push-off, and core stability create a snappier rebound.`
        ));
      } else if (bio.avgGctMs < 238) {
        tips.push(t(
          `Sehr reaktiver Bodenkontakt (~${bio.avgGctMs} ms): Dein Abdruck ist federnd und dynamisch.`,
          `Very snappy ground contact (~${bio.avgGctMs} ms): Reactive and springy foot strike.`
        ));
      } else {
        tips.push(t(
          `Guter Bodenkontakt (~${bio.avgGctMs} ms): Mit regelmäßigen Rumpf-/Wadenübungen bleibt der Abdruck auch bei müden Beinen stabil.`,
          `Good ground contact (~${bio.avgGctMs} ms): Keep calves and core strong so form holds late in runs.`
        ));
      }
    }

    // 4. Pacing / 80-20 Intensität
    if (bio.splitAnalyzedCount >= 2 && bio.splitFadeCount / bio.splitAnalyzedCount >= 0.4) {
      tips.push(t(
        `Pacing-Hebel (${bio.splitFadeCount}× am Ende langsamer): Starte Kilometer 1 bewusst 15–20 Sek./km ruhiger – so hältst du das Tempo hinten raus und wirst im Schnitt schneller.`,
        `Pacing lever (${bio.splitFadeCount} positive splits): Start km 1 ~15–20s/km calmer so you finish stronger and faster overall.`
      ));
    } else if (bio.recentRuns.length >= 3 && bio.hardRuns / bio.recentRuns.length > 0.5) {
      tips.push(t(
        `80/20-Regel nutzen (${bio.hardRuns}/${bio.recentRuns.length} Läufe „hart“): Laufe 75–80 % im lockeren Plaudertempo (Zone 2) und setze nur 1× pro Woche einen klaren Intervall-Reiz – so steigert sich Tempo ohne Übertraining.`,
        `Use 80/20 pacing (${bio.hardRuns}/${bio.recentRuns.length} hard): Keep 75–80% of runs conversational (Zone 2) + 1 interval session/week for faster adaptation.`
      ));
    } else if (bio.avgCadence === 0 && bio.avgGctMs === 0) {
      tips.push(t(
        'Für Schrittfrequenz, Schrittlänge & Bodenkontakt Handy während des Laufs am Körper tragen (Hose/Laufgurt).',
        'Carry your phone in a pocket or running belt to capture cadence, stride length, and ground contact.'
      ));
    }

    const innerRuns = `
        <div class="v3-out-grid" style="margin:0 0 8px">
          <div class="v3-out-kpi"><div class="v3-out-kpi-val">${paceStr}</div><div class="v3-out-kpi-lbl">${bio.avgKmh.toFixed(1)} km/h${safeEsc(trendTxt)}</div></div>
          <div class="v3-out-kpi"><div class="v3-out-kpi-val">${bio.avgCadence || '–'} <small style="font-size:.52em">/Min</small></div><div class="v3-out-kpi-lbl">${t('Ø Schrittfrequenz', 'Avg cadence')}</div></div>
          <div class="v3-out-kpi"><div class="v3-out-kpi-val">${bio.avgStrideM ? bio.avgStrideM.toFixed(2) + ' m' : '–'}</div><div class="v3-out-kpi-lbl">${bio.strideRatio > 0 ? `${Math.round(bio.strideRatio * 100)}% ${t('Körpergröße', 'height')}` : t('Ø Schrittlänge', 'Avg stride')}</div></div>
          <div class="v3-out-kpi"><div class="v3-out-kpi-val">${bio.avgGctMs ? '~' + bio.avgGctMs + ' ms' : '–'}</div><div class="v3-out-kpi-lbl">${t('Ø Bodenkontakt', 'Avg GCT')}</div></div>
        </div>
        <div style="padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
          <div style="font-size:12px;font-weight:700;margin-bottom:4px">⚡ ${t('Worauf du achten solltest, um schneller zu werden:', 'How to get faster & run lighter:')}</div>
          ${tips.map(tip => `<div style="font-size:12px;line-height:1.45;margin-top:4px">• ${safeEsc(tip)}</div>`).join('')}
        </div>
        <div class="r" style="gap:6px;margin-top:10px;flex-wrap:wrap">
          ${typeof window.v3OutdoorOpenIntervalModal === 'function' ? `<button type="button" class="b g" style="font-size:12px" onclick="v3OutdoorOpenIntervalModal('run')">🎵 ${t('BPM-/Intervall-Lauf', 'BPM / Interval run')}</button>` : ''}
          ${typeof window.v3OutdoorStartSport === 'function' ? `<button type="button" class="chip" style="font-size:12px" onclick="v3OutdoorStartSport('run')">🏃 ${t('Lockerer Zone-2-Lauf', 'Easy Zone-2 run')}</button>` : ''}
        </div>`;
    return ichAccordionCard(
      'running',
      `🏃 ${t('Lauf- & Bewegungs-Coach', 'Running & Movement Coach')}`,
      `${safeEsc(paceStr)}${bio.avgCadence ? ` · ${bio.avgCadence}/Min` : ''}`,
      innerRuns,
      false
    );
  }

  function renderLoadWellbeingAndExerciseBalanceCard(load) {
    const latestEval = Array.isArray(S?.mindState?.evaluations) ? S.mindState.evaluations[0] : null;
    const domDrivers = latestEval?.dominantDrivers || [];
    const hasEndureDriver = domDrivers.includes('endure') || domDrivers.includes('perfection');

    // A) Wohlbefinden / Belastungs-Coach
    let loadTitle = '';
    let loadTips = [];
    let loadBtns = '';

    if (load.totalFeelings === 0) {
      loadTitle = t('Noch keine Belastungs-Bewertungen gespeichert', 'No workout feedback logged yet');
      loadTips.push(t(
        'Bewerte abgeschlossene Workouts (🟢 bis 🔴) oder Outdoor-Einheiten – dann erkennt BOND automatisch Überlastung, Schmerzsignale oder Luft nach oben.',
        'Rate finished workouts (🟢 to 🔴) or Outdoor runs so BOND can adapt load and recovery tips automatically.'
      ));
    } else if (load.recentPainEntry) {
      loadTitle = t('🔴 Beschwerden gemeldet – Gelenkschutz aktivieren', '🔴 Discomfort noted – shift to recovery');
      loadTips.push(t(
        `Zuletzt bei „${load.recentPainEntry.planName}“ (${load.recentPainEntry.dt}) wurden Beschwerden vermerkt. Reduziere für 3–5 Tage das Tempo/Gewicht um 1 Stufe und ersetze Sprünge durch ruhige Mobilität.`,
        `Discomfort was logged in "${load.recentPainEntry.planName}". Drop 1 level for 3–5 days and swap impact moves for gentle mobility.`
      ));
      loadTips.push(t(
        'Bei anhaltendem, stechendem Gelenk- oder Sehnenschmerz bitte gezielt pausieren und ärztlich/physiotherapeutisch abklären.',
        'If sharp joint or tendon pain persists, pause the aggravating movement and seek medical advice.'
      ));
      if (load.painPlanExists) {
        loadBtns += `<button type="button" class="b" style="font-size:12px" onclick="if(typeof levelDownPlan==='function')levelDownPlan('${safeEsc(load.painPlanExists.id)}')">🛡️ ${t('Plan-Stufe sanft senken', 'Lower plan level')}</button>`;
      }
      if (typeof openBreath === 'function') {
        loadBtns += `<button type="button" class="b g" style="font-size:12px" onclick="openBreath('Entspannen')">🌿 ${t('Atem & Entlastung', 'Breathing & relief')}</button>`;
      }
    } else if (load.hardOrPain >= 2 && load.hardOrPain / load.totalFeelings >= 0.45) {
      loadTitle = t('🟠 Hohe gefühlte Belastung – so kommst du wieder in die Kraft', '🟠 High perceived strain – recovery protocol');
      loadTips.push(t(
        'Reduziere vorübergehend auf die 70-%-Lösung: 1 Satz weniger pro Übung oder 1 Intensitätsstufe tiefer, dafür saubere Technik.',
        'Temporarily apply the 70% solution: trim 1 set per exercise or drop 1 intensity level with clean form.'
      ));
      loadTips.push(t(
        'Pausen zwischen Sätzen auf 75–90 Sek. verlängern und zwischen harten Tagen einen reinen Geh-/Mobilitäts-Tag einlegen.',
        'Extend rest timers to 75–90s and insert an easy walking/mobility day between hard sessions.'
      ));
      if (hasEndureDriver) {
        loadTips.push(t(
          'Mental-Check: Dein Mind-Profil zeigt starken Druck („Halte durch! / Sei perfekt!“). Bewusste Erholung ist Training, kein Versagen.',
          'Mind link: Your Mind profile flags strong inner pressure ("Endure / Be perfect"). Planned recovery IS part of training.'
        ));
      }
      if (typeof openBreath === 'function') {
        loadBtns += `<button type="button" class="b g" style="font-size:12px" onclick="openBreath('Runterkommen')">🌙 ${t('Runterkommen (Atmung)', 'Wind down (Breathing)')}</button>`;
      }
    } else if ((load.rpeCounts[1] + load.outEasy) >= 3 && (load.rpeCounts[1] + load.outEasy) / load.totalFeelings >= 0.55) {
      loadTitle = t('🟢 Viel Reserve – gezielt steigern', '🟢 Lots of reserve – ready to progress');
      loadTips.push(t(
        'Über die Hälfte deiner Einheiten fühlte sich locker an. Erhöhe beim nächsten Training leicht (+1–2 Wdh., +2,5 kg oder längere Haltezeit).',
        'Over half your sessions felt easy. Nudge difficulty up slightly (+1–2 reps, +2.5 kg, or longer holds).'
      ));
    } else {
      loadTitle = t('🟡 Belastung & Erholung im gesunden Gleichgewicht', '🟡 Training load & recovery well balanced');
      loadTips.push(t(
        'Dein Wechsel aus Trainingsreiz und Erholung passt – bleib bei dieser konstanten Routine.',
        'Your mix of training stimulus and recovery looks healthy — keep up the steady rhythm.'
      ));
    }

    // B) Übungs-Häufigkeit & 4-Säulen-Balance
    const totalU = Math.max(1, load.totalUnits);
    const pct = v => Math.round((v / totalU) * 100);
    const pillarRows = [
      { key: 'strength', lbl: t('Kraft', 'Strength'), icon: '🏋️', val: load.pillars.strength, p: pct(load.pillars.strength) },
      { key: 'core', lbl: t('Rumpf / Core', 'Core'), icon: '🧱', val: load.pillars.core, p: pct(load.pillars.core) },
      { key: 'cardio', lbl: t('Ausdauer & Outdoor', 'Cardio & Outdoor'), icon: '🏃', val: load.pillars.cardio, p: pct(load.pillars.cardio) },
      { key: 'mobility', lbl: t('Mobilität & Balance', 'Mobility & Balance'), icon: '🧘', val: load.pillars.mobility, p: pct(load.pillars.mobility) }
    ];

    let balanceHint = '';
    if (load.totalUnits >= 5) {
      const lowestPillar = pillarRows.slice().sort((a, b) => a.val - b.val)[0];
      if (load.pushCount >= 8 && load.backPostureCount < load.pushCount * 0.35) {
        balanceHint = t(
          'Haltungs-Hinweis: Viele Druckübungen (z. B. Liegestütz/Brust), aber wenig oberer Rücken/Ruder-Zug. Ergänze Rückenübungen (z. B. Superman/Rudern), damit die Schultern aufrecht bleiben.',
          'Posture cue: Heavy pushing volume with little upper-back pulling. Add back/posture work so shoulders stay upright.'
        );
      } else if (lowestPillar && lowestPillar.p <= 10) {
        const fixMap = {
          mobility: t('Mobilität & Dehnung macht aktuell < 10 % aus – 5 Min. Hüft-/Rumpfdehnung beugen Verspannungen im Alltag vor.', 'Mobility is under 10% — 5 min of hip/spine stretching prevents daily stiffness.'),
          core: t('Rumpftraining liegt aktuell niedrig – 2×/Wo. Plank/Rumpfstütz schützt den unteren Rücken im Alltag.', 'Core share is low — 2×/wk planks protect your lower back in daily life.'),
          cardio: t('Wenig Ausdauer-Einheiten zuletzt – schon 2×/Wo. zügiges Gehen oder Locker-Lauf stärkt Herz & Energie.', 'Cardio share is low — 2×/wk brisk walking or easy running boosts energy & endurance.'),
          strength: t('Kaum Kraft-Sätze zuletzt – 2 kurze Einheiten (Kniebeugen/Stütz) erhalten Muskelkraft und Gelenkschutz.', 'Strength volume is low — 2 brief sessions preserve muscle and joint support.')
        };
        balanceHint = fixMap[lowestPillar.key] || '';
      }
    }

    const loadBadge = load.recentPainEntry
      ? t('🔴 Entlastung', '🔴 Relief')
      : load.totalUnits > 0
        ? `${load.totalUnits} ${t('Einh.', 'units')}`
        : t('Bereit', 'Ready');
    const innerLoad = `
        ${load.totalFeelings > 0 ? `
          <div class="r" style="gap:6px;flex-wrap:wrap;margin-bottom:8px">
            <span class="pill" style="font-size:11px">🟢 ${t('Locker/Leicht:', 'Easy:')} ${load.rpeCounts[1] + load.outEasy}</span>
            <span class="pill" style="font-size:11px">🟡 ${t('Passend:', 'Good:')} ${load.rpeCounts[2] + load.outGood}</span>
            <span class="pill" style="font-size:11px">🟠 ${t('Sehr hart:', 'Hard:')} ${load.rpeCounts[3] + load.outHard}</span>
            ${load.rpeCounts[4] > 0 ? `<span class="pill" style="font-size:11px;background:rgba(220,38,38,.14);color:#ef4444">🔴 ${t('Beschwerden:', 'Pain:')} ${load.rpeCounts[4]}</span>` : ''}
          </div>` : ''}
        <div style="padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
          <div style="font-size:12px;font-weight:700;margin-bottom:4px">${safeEsc(loadTitle)}</div>
          ${loadTips.map(tip => `<div style="font-size:12px;line-height:1.45;margin-top:4px">• ${safeEsc(tip)}</div>`).join('')}
          ${loadBtns ? `<div class="r" style="gap:6px;margin-top:8px;flex-wrap:wrap">${loadBtns}</div>` : ''}
        </div>

        <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
          <div class="r" style="justify-content:space-between;align-items:center;margin-bottom:6px">
            <b style="font-size:13px">📊 ${t(`Trainings-Fokus (${load.isAllTime ? 'Gesamt' : 'letzte 30 Tage'})`, `Training mix (${load.isAllTime ? 'all time' : 'last 30d'})`)}</b>
            <span class="mu" style="font-size:11px">${load.totalUnits} ${t('Einheiten/Sätze', 'units/sets')}</span>
          </div>
          ${load.totalUnits > 0 ? `
            ${pillarRows.map(pr => `
              <div style="margin:5px 0">
                <div class="r" style="justify-content:space-between;font-size:12px">
                  <span>${pr.icon} ${safeEsc(pr.lbl)}</span>
                  <span><b>${pr.p}%</b></span>
                </div>
                <div class="bar" style="height:5px;margin-top:2px"><i style="width:${pr.p}%"></i></div>
              </div>`).join('')}
            ${load.topExercises.length ? `<div class="mu" style="font-size:12px;margin-top:8px"><b>${t('Häufigste Übungen:', 'Top exercises:')}</b> ${load.topExercises.map(x => `${safeEsc(x.name)} (${x.count}×)`).join(' · ')}</div>` : ''}
            ${balanceHint ? `<div style="font-size:12px;margin-top:6px;padding:8px 10px;border-radius:8px;background:var(--ac2)">💡 ${safeEsc(balanceHint)}</div>` : ''}
          ` : `<p class="mu" style="font-size:12px;margin:0">${t('Nach deinen ersten Trainings & Outdoor-Einheiten siehst du hier deine Trainingsverteilung und Balance-Tipps.', 'Your training distribution and muscle balance will appear here after your first workouts.')}</p>`}
        </div>`;
    return ichAccordionCard(
      'load',
      `⚖️ ${t('Trainings-Gefühl & Übungs-Balance', 'Load, Wellbeing & Exercise Balance')}`,
      loadBadge,
      innerLoad,
      false
    );
  }

  function renderMindProfileIchCard() {
    const evaluations = Array.isArray(S?.mindState?.evaluations) ? S.mindState.evaluations : [];
    const latestEval = evaluations[0] || null;
    const DB = window.BOND_MIND_DB || {};
    const driverInfo = DB.STRESS_DRIVER_INFO || {};
    const persInfo = latestEval?.primaryPersonality ? DB.PERSONALITY_TYPE_INFO?.[latestEval.primaryPersonality] : null;
    const secPersInfo = latestEval?.secondaryPersonality ? DB.PERSONALITY_TYPE_INFO?.[latestEval.secondaryPersonality] : null;
    const quickChecks = Array.isArray(S?.mindState?.quickChecks) ? S.mindState.quickChecks : [];
    const quizCount = Object.keys(S?.mindState?.completedQuizzes || {}).length;

    if (!latestEval) {
      const innerEmptyMind = `
          <p class="mu" style="font-size:12px;margin:0 0 10px">${t(
            'Fülle den kurzen Mind-Fragebogen aus (~3 Min.), um deine persönlichen Stress-Antreiber, deinen Persönlichkeitstyp und konkrete Alltags-Erlaubnissätze hier zu sehen.',
            'Complete the brief Mind questionnaire (~3 min) to unlock your personal stress drivers, personality profile, and everyday permission thoughts here.'
          )}</p>
          <div class="r" style="gap:8px;flex-wrap:wrap">
            ${typeof window.v3OpenMindAssessment === 'function' ? `<button type="button" class="b" onclick="v3OpenMindAssessment()">✨ ${t('Fragebogen starten (~3 Min.)', 'Start questionnaire (~3 min)')}</button>` : ''}
            ${typeof window.v3OpenQuickCheckModal === 'function' ? `<button type="button" class="b g" onclick="v3OpenQuickCheckModal()">⚡ ${t('Situations-Check', 'Quick Check')}</button>` : ''}
          </div>`;
      return ichAccordionCard(
        'mind',
        `🧠 ${t('Mind-Profil & Fragebogen', 'Mind Profile & Questionnaires')}`,
        t('Fragebogen offen', 'Quiz open'),
        innerEmptyMind,
        false
      );
    }

    const sortedDrivers = Object.entries(latestEval.driverScores || {}).sort((a, b) => b[1] - a[1]);
    const topDriverKey = latestEval.dominantDrivers?.[0] || sortedDrivers[0]?.[0];
    const topDriver = topDriverKey ? driverInfo[topDriverKey] : null;

    // Häufigste Alltagssituationen aus Quick-Checks
    const sitFreq = {};
    quickChecks.forEach(qc => {
      const lbl = qc?.situationLabel;
      if (lbl) sitFreq[lbl] = (sitFreq[lbl] || 0) + 1;
    });
    const topSituations = Object.entries(sitFreq).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const evalDate = String(latestEval.timestamp || '').slice(0, 10);

    const mindBadge = persInfo
      ? safeEsc(persInfo.name.split(' ')[0])
      : (topDriver ? safeEsc(topDriver.name) : evalDate);
    const innerMind = `
        ${evalDate ? `<div class="mu" style="font-size:11px;margin-bottom:6px">${t('Auswertung vom:', 'Evaluated on:')} ${evalDate}</div>` : ''}
        ${persInfo ? `
          <div style="padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
            <div style="font-size:13px;font-weight:800">🎭 ${safeEsc(persInfo.name)}${secPersInfo ? ` <span class="mu" style="font-weight:500;font-size:12px">+ ${safeEsc(secPersInfo.name)}</span>` : ''}</div>
            <div style="font-size:12px;margin-top:4px;line-height:1.45"><b>${t('Stärke:', 'Strength:')}</b> ${safeEsc(persInfo.strengths)}</div>
            <div style="font-size:12px;margin-top:3px;line-height:1.45"><b>${t('Unter Stress:', 'Under stress:')}</b> ${safeEsc(persInfo.stressPattern)}</div>
            ${persInfo.communicationTip ? `<div class="mu" style="font-size:12px;margin-top:3px;line-height:1.45"><b>${t('Alltags-Tipp:', 'Everyday tip:')}</b> ${safeEsc(persInfo.communicationTip)}</div>` : ''}
          </div>` : ''}

        <div style="margin-top:10px">
          <div style="font-size:12px;font-weight:700;margin-bottom:4px">🔥 ${t('Deine inneren Antreiber (0–15 Pkt.)', 'Your inner stress drivers (0–15 pts)')}</div>
          ${sortedDrivers.map(([dKey, score]) => {
            const info = driverInfo[dKey];
            const isTop = (latestEval.dominantDrivers || []).includes(dKey);
            const delta = latestEval.scoreDeltaToPrevious?.[dKey];
            const deltaTxt = delta ? ` (${delta > 0 ? '+' + delta : delta})` : '';
            return `
              <div style="margin:5px 0">
                <div class="r" style="justify-content:space-between;font-size:12px">
                  <span>${isTop ? '⚠️ ' : ''}<b>${safeEsc(info?.name || dKey)}</b></span>
                  <span><b>${score}/15</b>${safeEsc(deltaTxt)}</span>
                </div>
                <div class="bar" style="height:5px;margin-top:2px"><i style="width:${Math.round((safeNum(score) / 15) * 100)}%;${isTop ? 'background:var(--mc)' : ''}"></i></div>
              </div>`;
          }).join('')}
        </div>

        ${topDriver ? `
          <div style="margin-top:8px;padding:9px 11px;border-radius:10px;background:var(--ac2);font-size:12px;line-height:1.45">
            <b>💡 ${t('Worauf du achten solltest:', 'What to watch for:')}</b> ${safeEsc(topDriver.riskDescription)}<br>
            <b>${t('Hilfreicher Erlaubnissatz:', 'Permission thought:')}</b> „${safeEsc(topDriver.permissionThought)}“
          </div>` : ''}

        ${(topSituations.length || quizCount > 0) ? `
          <div class="mu" style="font-size:12px;margin-top:8px;line-height:1.45">
            ${topSituations.length ? `<b>${t('Häufigste Stress-Trigger (Quick-Check):', 'Frequent triggers:')}</b> ${topSituations.map(([lbl, c]) => `${safeEsc(lbl)} (${c}×)`).join(' · ')}<br>` : ''}
            ${quizCount > 0 ? `✓ ${quizCount} ${t('Wissens-Module mit Quiz gelöst', 'knowledge quizzes completed')}` : ''}
          </div>` : ''}

        <div class="r" style="gap:6px;margin-top:10px;flex-wrap:wrap">
          ${typeof window.v3OpenMindAssessment === 'function' ? `<button type="button" class="chip" style="font-size:12px" onclick="v3OpenMindAssessment()">🔄 ${t('Fragebogen erneuern', 'Retake questionnaire')}</button>` : ''}
          ${typeof window.v3OpenQuickCheckModal === 'function' ? `<button type="button" class="b g" style="font-size:12px" onclick="v3OpenQuickCheckModal()">⚡ ${t('Situations-Check', 'Quick Check')}</button>` : ''}
        </div>`;
    return ichAccordionCard(
      'mind',
      `🧠 ${t('Mind-Profil & Fragebogen', 'Mind Profile & Questionnaires')}`,
      mindBadge,
      innerMind,
      false
    );
  }

  function renderCognitiveProfileIchCard(cog) {
    if (!cog) return '';
    const everydayMap = {
      memory: t('Arbeitsgedächtnis: Namen, Zahlen, Aufgaben & Gesprächsinhalte sicher behalten.', 'Working memory: retain numbers, names, and multi-step instructions.'),
      focus: t('Konzentration: Störungen ausblenden, Impulse steuern und unter Zeitdruck ruhig bleiben.', 'Focus: block distractions, control impulses, and stay calm under pressure.'),
      spatial: t('Raum & Orientierung: Karten, Wege, Parklücken & technische Skizzen schneller erfassen.', 'Spatial orientation: read maps, routes, and 3D layouts faster.'),
      logic: t('Logik & Rechnen: Preise, Zeitschätzungen, Muster & Entscheidungen zügig durchblicken.', 'Logic & math: recognize patterns, estimate quickly, and decide clearly.')
    };
    const weakest = cog.weakest;
    const strongest = cog.strongest;
    const deltaHtml = cog.recentScoreDelta !== null && cog.recentScoreDelta !== 0
      ? `<span class="pill" style="font-size:11px;${cog.recentScoreDelta > 0 ? 'background:rgba(22,163,74,.14);color:var(--ok)' : ''}">${cog.recentScoreDelta > 0 ? '+' : ''}${cog.recentScoreDelta} Pkt. Trend</span>`
      : '';

    const cogBadge = `${cog.overallRank.badge} Ø ${cog.levelAvg}/7`;
    const innerCog = `
        <div class="r" style="justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <div class="mu" style="font-size:12px">${cog.overallRank.badge} <b>${safeEsc(cog.overallRank.name)}</b> · Ø ${t('Stufe', 'Level')} ${cog.levelAvg}/7 · ${cog.totalSessions} ${t('Einheiten', 'sessions')}</div>
          ${deltaHtml}
        </div>

        <div style="margin-top:8px">
          ${cog.categories.map(c => {
            const wPct = Math.max(8, Math.round((c.levelAvg / 7) * 100));
            const statsTxt = c.sessionsCount > 0
              ? `${c.avgAccuracy}% ${t('Genauigkeit', 'acc.')}${c.avgRtMs > 0 ? ` · ${c.avgRtMs} ms` : ''}`
              : t('Noch keine Einheit', 'No session yet');
            return `
              <div style="margin:7px 0">
                <div class="r" style="justify-content:space-between;font-size:12px;gap:6px">
                  <span>${c.icon} <b>${safeEsc(c.name)}</b> <small class="mu">(${c.rank.badge} St. ${c.levelAvg}/7)</small></span>
                  <span class="mu" style="font-size:11px">${safeEsc(statsTxt)}</span>
                </div>
                <div class="bar" style="height:5px;margin-top:2px"><i style="width:${wPct}%"></i></div>
              </div>`;
          }).join('')}
        </div>

        <div style="margin-top:8px;padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd);font-size:12px;line-height:1.45">
          ${cog.totalSessions > 0 ? `
            ${strongest ? `<div><b>🌟 ${t('Stärkster Bereich:', 'Strongest domain:')}</b> ${strongest.icon} ${safeEsc(strongest.name)} (${strongest.levelAvg}/7)</div>` : ''}
            ${weakest ? `<div style="margin-top:4px"><b>🎯 ${t('Trainings-Potenzial:', 'Growth potential:')}</b> ${weakest.icon} ${safeEsc(weakest.name)} — ${safeEsc(everydayMap[weakest.id] || weakest.desc)}</div>` : ''}
          ` : `
            <div>${t('Starte ein kurzes Kognitiv-Training in den 4 Kategorien (Gedächtnis, Konzentration, Raum & Logik), um hier dein genaues Fähigkeits- und Reaktionsprofil zu sehen.', 'Complete your first cognitive drills across Memory, Focus, Spatial & Logic to see your detailed ability & reaction profile here.')}</div>
          `}
        </div>

        ${weakest && typeof window.v3CogStartMode === 'function' ? `
          <div class="r" style="margin-top:10px">
            <button type="button" class="b g" style="font-size:12px" onclick="v3CogStartMode('${safeEsc(weakest.id)}','short')">${weakest.icon} ${t(`Fokus „${weakest.name}“ trainieren (~3 Min.)`, `Train "${weakest.name}" (~3 min)`)}</button>
          </div>` : ''}`;
    return ichAccordionCard(
      'cognitive',
      `🧩 ${t('Kognitive Fähigkeiten', 'Cognitive Abilities')}`,
      cogBadge,
      innerCog,
      false
    );
  }

  window.vIch = function () {
    const weights = Array.isArray(S.weights) ? S.weights : [];
    const latest = weights.length ? weights[weights.length - 1] : null;
    const prev = weights.length >= 2 ? weights[weights.length - 2] : null;
    const first = weights.length >= 2 ? weights[0] : null;
    const heightCm = Number(S.height) || 0;
    const ageVal = Number(S.age) || 0;
    const bmi = latest && heightCm >= 80 ? (latest.kg / Math.pow(heightCm / 100, 2)) : null;

    let deltaHtml = '';
    if (latest && prev) {
      const diffPrev = latest.kg - prev.kg;
      const diffStart = latest.kg - first.kg;
      const fmtDelta = d => (d > 0 ? '+' : '') + d.toFixed(1) + ' kg';
      deltaHtml = `
        <div class="r" style="gap:14px;margin:8px 0;font-size:13px">
          <span>${t('Seit letztem Eintrag:', 'Since last entry:')} <b>${fmtDelta(diffPrev)}</b></span>
          <span>${t('Gesamt:', 'Overall:')} <b>${fmtDelta(diffStart)}</b></span>
        </div>
      `;
    }

    const chartHtml = typeof weightChart === 'function' ? weightChart() : '';
    const entriesHtml = weights.slice().reverse().map(x => `
      <div class="settingsRow" style="border-bottom:1px solid var(--bd);margin:0;padding:6px 0">
        <span style="flex:1">${safeEsc(String(x.date || '').slice(0, 10))}</span>
        <b>${Number(x.kg).toFixed(1)} kg</b>
        <button type="button" class="chip" style="padding:4px 10px;min-height:32px" onclick="deleteWeight('${safeEsc(x.date)}')">✕</button>
      </div>
    `).join('') || `<p class="mu">${t('Noch keine Gewichtseinträge vorhanden.', 'No weight entries yet.')}</p>`;

    const bio = collectBiomechanicsAndOutdoor();
    const load = collectLoadAndExerciseStats();
    const cog = typeof window.v3GetCognitiveProfileSummary === 'function' ? window.v3GetCognitiveProfileSummary() : null;

    return `
      <h2>${t('Ich', 'Me')}</h2>

      ${renderHolisticOverviewCard(bio, load, cog)}

      <div class="c">
        <h3>📏 ${t('Körpergröße, Alter & BMI', 'Height, Age & BMI')}</h3>
        <div class="r" style="gap:8px">
          <label style="flex:1">${t('Körpergröße (cm)', 'Height (cm)')}
            <input id="ichBodyHeight" type="number" min="80" max="240" step="1" value="${heightCm || ''}" onchange="setHeight(this.value)">
          </label>
          <label style="flex:1">${t('Alter (Jahre)', 'Age (years)')}
            <input id="ichAge" type="number" min="14" max="99" step="1" placeholder="z. B. 35" value="${ageVal || ''}" onchange="setAge(this.value)">
          </label>
        </div>
        <div class="r" style="justify-content:space-between;margin-top:10px;font-size:14px">
          <span>${t('Aktuelles Gewicht:', 'Current weight:')} <b>${latest ? latest.kg.toFixed(1) + ' kg' : '–'}</b></span>
          <span>BMI: <b>${bmi ? bmi.toFixed(1) : '–'}</b></span>
        </div>
        <p class="mu" style="margin:6px 0 0;font-size:12px">${t(
          'BMI ist ein Richtwert; Muskelmasse wird nicht berücksichtigt. Größe & Alter speisen Schrittlänge und Fitness-Normen.',
          'BMI is a rough estimate; height and age also calibrate stride ratios and fitness norms.'
        )}</p>
      </div>

      ${renderRunningAndMovementInsightsCard(bio)}

      ${renderLoadWellbeingAndExerciseBalanceCard(load)}

      ${typeof window.v3RenderFitnessIchCard === 'function' ? window.v3RenderFitnessIchCard() : ''}

      ${renderMindProfileIchCard()}

      ${renderCognitiveProfileIchCard(cog)}

      ${ichAccordionCard(
        'weight',
        `⚖️ ${t('Gewicht & Verlauf', 'Weight & Progress')}`,
        latest ? `${latest.kg.toFixed(1)} kg` : `${weights.length}`,
        `<div class="weight-entry">
          <button type="button" class="stepper" aria-label="${t('Gewicht minus 0,1 kg', 'Weight minus 0.1 kg')}" onclick="weightStep(-0.1)">−</button>
          <input aria-label="${t('Gewicht in Kilogramm', 'Weight in kg')}" id="weightVal" type="number" min="20" max="400" step="0.1" inputmode="decimal" value="${latest ? latest.kg : ''}">
          <button type="button" class="stepper" aria-label="${t('Gewicht plus 0,1 kg', 'Weight plus 0.1 kg')}" onclick="weightStep(0.1)">+</button>
          <button type="button" class="b weight-save" onclick="addWeight()">${t('Speichern', 'Save')}</button>
        </div>
        <div style="margin-top:12px">${chartHtml}</div>
        ${deltaHtml}
        <details style="margin-top:8px">
          <summary class="mu" style="cursor:pointer;font-size:12px">${t(`Alle Gewichtseinträge <span class="bond-count-pill">${weights.length}</span>`, `All weight entries <span class="bond-count-pill">${weights.length}</span>`)}</summary>
          <div style="max-height:220px;overflow:auto;margin-top:8px">${entriesHtml}</div>
        </details>`,
        false
      )}

      ${renderPauseAndJokerIchCard()}
      ${typeof window.v3RenderMindJournalCard === 'function' ? window.v3RenderMindJournalCard() : ''}
    `;
  };

  if (typeof vSet === 'function') {
    const _prevVSetIch = vSet;
    vSet = function () {
      const html = _prevVSetIch();
      const tpl = document.createElement('template');
      tpl.innerHTML = html;
      [...tpl.content.children].forEach(card => {
        if (!card.classList || !card.classList.contains('c')) return;
        const heading = card.querySelector(':scope > h3, :scope > details > summary')?.textContent || '';
        const hasHeightInput = !!card.querySelector('input[onchange*="setHeight"]');
        const hasWeightInput = !!card.querySelector('#weightVal');
        if (hasHeightInput || hasWeightInput || /Persönliche Daten|Personal settings|Gewicht\s*&\s*BMI/i.test(heading)) {
          card.remove();
        }
      });
      return tpl.innerHTML;
    };
  }

  if (typeof render === 'function') {
    const _prevRenderIch = render;
    render = function () {
      const res = _prevRenderIch.apply(this, arguments);
      const ichBtn = document.getElementById('ichBtn');
      const setBtn = document.getElementById('thx');
      if (ichBtn) ichBtn.style.color = (typeof tab !== 'undefined' && tab === 'ich') ? 'var(--ac)' : 'var(--mu)';
      if (setBtn) setBtn.style.color = (typeof tab !== 'undefined' && tab === 'set') ? 'var(--ac)' : 'var(--mu)';
      return res;
    };
  }
})();
