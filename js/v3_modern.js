/* BOND v4.3 Modern UI & Micro-Bites: Daily Pulse, Weekly Muscle Coverage, Quick-Bites & Compact Weekly Split */
(function () {
  'use strict';

  const CLUSTERS = [
    {
      id: 'legs',
      labelDe: 'Beine & Po',
      labelEn: 'Legs & Glutes',
      ids: new Set(['e0', 'e1', 'e2', 'e3', 'e9', 'e10', 'e16', 'e17', 'e18', 'e46', 'e48', 'e49', 'e50', 'e51', 'e109', 'e110', 'e111', 'e120', 'e138', 'e139', 'e142', 'e147', 'e149']),
      re: /Kniebeuge|Squat|Ausfallschritt|Lunge|Hüftbrücke|Glute|Wade|Calf|Bein|Step-up|Kreuzheben/i,
      snack: [
        { id: 'e0', sets: 2, reps: 12, unit: 'reps' },
        { id: 'e3', sets: 2, reps: 15, unit: 'reps' },
        { id: 'e1', sets: 2, reps: 10, unit: 'reps' }
      ]
    },
    {
      id: 'push',
      labelDe: 'Druck',
      labelEn: 'Push',
      ids: new Set(['e4', 'e12', 'e13', 'e15', 'e112', 'e115', 'e116', 'e121', 'e137', 'e148', 'e151']),
      re: /Liegestütz|Push-Up|Schulterdrücken|Seitheben|Dips|Brust|Trizeps|Butterfly|Schulterpresse/i,
      snack: [
        { id: 'e4', sets: 2, reps: 10, unit: 'reps' },
        { id: 'e12', sets: 2, reps: 10, unit: 'reps' },
        { id: 'e15', sets: 2, reps: 10, unit: 'reps' }
      ]
    },
    {
      id: 'pull',
      labelDe: 'Zug & Rücken',
      labelEn: 'Pull & Back',
      ids: new Set(['e7', 'e8', 'e11', 'e14', 'e101', 'e113', 'e114', 'e117', 'e140', 'e141']),
      re: /Rudern|Row|Rücken|Bizeps|Latzug|Pull-Apart|Vierfüßler|Außenrotation/i,
      snack: [
        { id: 'e14', sets: 2, reps: 12, unit: 'reps' },
        { id: 'e8', sets: 2, reps: 12, unit: 'reps' },
        { id: 'e7', sets: 2, reps: 10, unit: 'reps' }
      ]
    },
    {
      id: 'core',
      labelDe: 'Core & Balance',
      labelEn: 'Core & Balance',
      ids: new Set(['e5', 'e6', 'e19', 'e35', 'e36', 'e42', 'e43', 'e44', 'e119', 'e150', 'e152']),
      re: /Unterarmstütz|Seitstütz|Plank|Dead Bug|Crunch|Hollow|L-Sit|Einbeinstand|Balance|Tandemstand|Standwaage|Rumpf|Bauch/i,
      snack: [
        { id: 'e5', sets: 2, reps: 30, unit: 'seconds' },
        { id: 'e42', sets: 2, reps: 10, unit: 'reps' },
        { id: 'e6', sets: 2, reps: 25, unit: 'seconds' }
      ]
    },
    {
      id: 'mobility',
      labelDe: 'Mobilität',
      labelEn: 'Mobility',
      ids: new Set(['e20', 'e21', 'e22', 'e23', 'e24', 'e25', 'e26', 'e27', 'e28', 'e38', 'e39', 'e40', 'e41', 'e52', 'e53', 'e54', 'e55', 'e56', 'e57', 'e58', 'e143', 'e144', 'e145', 'e146']),
      re: /Dehnung|dehnen|Stretch|Katze-Kuh|Kindhaltung|Kreisen|Rotation|Sphinx|Kobra|Mobilität/i,
      snack: [
        { id: 'e143', sets: 1, reps: 30, unit: 'seconds' },
        { id: 'e24', sets: 1, reps: 30, unit: 'seconds' },
        { id: 'e23', sets: 1, reps: 30, unit: 'seconds' }
      ]
    }
  ];

  const COMPACT_SPLIT_NAMES = [
    'Kompakt · Beine & Po',
    'Kompakt · Druck & Oberkörper',
    'Kompakt · Zug & Rücken',
    'Kompakt · Core & Mobilität'
  ];

  function isEn() {
    return typeof S === 'object' && S && S.lang === 'en';
  }

  function t(de, en) {
    return isEn() ? en : de;
  }

  function ic(name, fallback) {
    if (typeof window.bondSvg === 'function') {
      const s = window.bondSvg(name);
      if (s) return s;
    }
    return fallback || '';
  }

  function safeEsc(v) {
    return typeof esc === 'function' ? esc(v == null ? '' : String(v)) : String(v == null ? '' : v);
  }

  function isoDay(d) {
    return typeof iso === 'function' ? iso(d) : new Date(d || Date.now()).toISOString().slice(0, 10);
  }

  function weekStartDate(refDate) {
    const d = new Date((refDate || isoDay()) + 'T12:00:00');
    const offset = typeof wd === 'function' ? wd(d) : ((d.getDay() + 6) % 7);
    d.setDate(d.getDate() - offset);
    return d;
  }

  function classifyExerciseToClusters(exId, nameHint) {
    const out = [];
    const e = typeof ex === 'function' ? ex(exId) : null;
    const text = (e?.n || nameHint || '') + ' ' + (e?.c || '') + ' ' + (e?.sub || '');
    for (const c of CLUSTERS) {
      if (c.ids.has(exId) || (text.trim() && c.re.test(text))) {
        out.push(c.id);
      }
    }
    return out;
  }

  function isBodyExerciseId(exId) {
    if (!exId) return false;
    const s = String(exId);
    if (s.startsWith('cog_') || s.startsWith('m') || s.startsWith('tap_')) return false;
    const e = typeof ex === 'function' ? ex(exId) : null;
    if (!e) return true;
    if (e.br) return false;
    if (typeof window.v3IsMindExercise === 'function' && window.v3IsMindExercise(e)) return false;
    return true;
  }

  function hasDayActivity(dStr) {
    const planLog = (S.log || {})[dStr] || {};
    if (Object.values(planLog).some(m => Object.values(m || {}).some(v => Number(v) > 0))) return true;
    const hLog = (S.habitLog || {})[dStr] || {};
    if (Object.values(hLog).some(v => v === true || Number(v) > 0)) return true;
    if ((S.exerciseHistory || []).some(x => x?.at && String(x.at).slice(0, 10) === dStr)) return true;
    if ((S.outdoorSessions || []).some(s => String(s?.startedAt || s?.date || '').slice(0, 10) === dStr)) return true;
    if (typeof window.v3StepsReachedGoalOnDate === 'function' && window.v3StepsReachedGoalOnDate(dStr)) return true;
    if ((S.mindJournal || []).some(m => m?.at && String(m.at).slice(0, 10) === dStr)) return true;
    if ((S.cognitive?.sessions || []).some(c => c?.at && String(c.at).slice(0, 10) === dStr)) return true;
    const prog = S.mindState?.activePlanProgress || {};
    if (Object.values(prog).some(p => p?.lastCompletedDate === dStr)) return true;
    return false;
  }

  function computeTodayDimensions(dt) {
    const w = typeof wd === 'function' ? wd(new Date(dt + 'T12:00:00')) : ((new Date(dt + 'T12:00:00').getDay() + 6) % 7);
    const duePlans = (S.plans || []).filter(p => typeof window.v3IsPlanDueOnDate === 'function' ? window.v3IsPlanDueOnDate(p, dt) : ((p.days && p.days.length) ? p.days.includes(w) : (p.flexAlways || (typeof weekDone === 'function' && weekDone(p) < (p.pw || 1)) || (typeof planPct === 'function' && planPct(p, dt) > 0))));
    let bodyPct = 0;
    if (duePlans.length && typeof planPct === 'function') {
      const sum = duePlans.reduce((acc, p) => acc + planPct(p, dt), 0);
      bodyPct = Math.round(sum / duePlans.length);
    }
    const bodyHistToday = (S.exerciseHistory || []).some(x => x?.at && String(x.at).slice(0, 10) === dt && x.source !== 'mind' && isBodyExerciseId(x.id));
    const outdoorToday = (S.outdoorSessions || []).some(s => String(s?.startedAt || s?.date || '').slice(0, 10) === dt);
    const stepsGoalToday = typeof window.v3StepsReachedGoalOnDate === 'function' && window.v3StepsReachedGoalOnDate(dt);
    if (bodyHistToday || outdoorToday || stepsGoalToday) bodyPct = Math.max(bodyPct, 100);

    const mindJournalToday = (S.mindJournal || []).some(m => m?.at && String(m.at).slice(0, 10) === dt);
    const mindPlanToday = Object.values(S.mindState?.activePlanProgress || {}).some(p => p?.lastCompletedDate === dt);
    const cogToday = (S.cognitive?.sessions || []).some(c => c?.at && String(c.at).slice(0, 10) === dt);
    const breathToday = (S.exerciseHistory || []).some(x => {
      if (!x?.at || String(x.at).slice(0, 10) !== dt) return false;
      const e = typeof ex === 'function' ? ex(x.id) : null;
      return !!(e && e.br);
    });
    const tapOrMindHistToday = (S.exerciseHistory || []).some(x => {
      if (!x?.at || String(x.at).slice(0, 10) !== dt) return false;
      return String(x.id || '').startsWith('tap_') || x.source === 'mind';
    });
    const mindPct = (mindJournalToday || mindPlanToday || cogToday || breathToday || tapOrMindHistToday) ? 100 : 0;

    // Manual S.habits intentionally excluded from Jeder Schritt zählt (Decision #1)
    const habitPct = mindPct;
    const innerPct = mindPct;
    const totalPct = Math.round((bodyPct + mindPct) / 2);
    return { bodyPct, mindPct, habitPct, innerPct, totalPct };
  }

  window.v3GetWeeklyMuscleCoverage = function () {
    const dt = isoDay();
    const mon = weekStartDate(dt);
    const weekDates = new Set();
    for (let i = 0; i < 7; i++) {
      const d = new Date(mon);
      d.setDate(mon.getDate() + i);
      weekDates.add(isoDay(d));
    }

    const hitMap = {};
    CLUSTERS.forEach(c => { hitMap[c.id] = false; });

    // 1. S.log / S.setLog
    weekDates.forEach(d => {
      const dayPlans = (S.log || {})[d] || {};
      Object.keys(dayPlans).forEach(pid => {
        const p = (S.plans || []).find(x => x.id === pid);
        const itemMap = dayPlans[pid] || {};
        Object.keys(itemMap).forEach(idxStr => {
          if (Number(itemMap[idxStr]) > 0) {
            const exId = p?.items?.[Number(idxStr)]?.ex;
            if (exId) classifyExerciseToClusters(exId).forEach(cid => { hitMap[cid] = true; });
          }
        });
      });
    });

    // 2. S.exerciseHistory
    (S.exerciseHistory || []).forEach(x => {
      if (!x?.at) return;
      const d = String(x.at).slice(0, 10);
      if (!weekDates.has(d)) return;
      classifyExerciseToClusters(x.id, x.name).forEach(cid => { hitMap[cid] = true; });
    });

    // 3. S.outdoorSessions count toward legs
    (S.outdoorSessions || []).forEach(s => {
      const d = String(s?.startedAt || s?.date || '').slice(0, 10);
      if (weekDates.has(d)) hitMap.legs = true;
    });

    const clusters = CLUSTERS.map(c => ({
      id: c.id,
      label: t(c.labelDe, c.labelEn),
      done: !!hitMap[c.id],
      snack: c.snack
    }));
    const doneCount = clusters.filter(c => c.done).length;
    const nextCluster = clusters.find(c => !c.done) || clusters[0];
    return { clusters, doneCount, total: clusters.length, nextCluster };
  };

  function getSnackDoneTodayIds() {
    const dt = isoDay();
    const set = new Set();
    (S.exerciseHistory || []).forEach(x => {
      if (x?.at && String(x.at).slice(0, 10) === dt && x.id) set.add(x.id);
    });
    return set;
  }

  window.v3SnackToggleEx = function (clusterId, exId, reps, unitType) {
    const e = typeof ex === 'function' ? ex(exId) : null;
    if (!e) return;
    S.exerciseHistory = Array.isArray(S.exerciseHistory) ? S.exerciseHistory : [];
    S.exerciseHistory.push({
      id: e.id,
      name: e.n,
      at: new Date().toISOString(),
      unit: unitType === 'seconds' ? 'seconds' : 'reps',
      reps: unitType === 'seconds' ? 0 : Number(reps) || 10,
      seconds: unitType === 'seconds' ? Number(reps) || 30 : 0,
      source: 'micro_snack'
    });
    if (typeof save === 'function') save();
    if (typeof toast === 'function') toast('✓ ' + e.n + ' ' + t('erfasst', 'logged'));
    window.v3OpenMuscleSnackModal(clusterId);
    if (typeof render === 'function') render();
  };

  window.v3SnackCompleteAll = function (clusterId) {
    const c = CLUSTERS.find(x => x.id === clusterId) || CLUSTERS[0];
    const doneIds = getSnackDoneTodayIds();
    S.exerciseHistory = Array.isArray(S.exerciseHistory) ? S.exerciseHistory : [];
    let added = 0;
    c.snack.forEach(item => {
      if (doneIds.has(item.id)) return;
      const e = typeof ex === 'function' ? ex(item.id) : null;
      if (!e) return;
      S.exerciseHistory.push({
        id: e.id,
        name: e.n,
        at: new Date().toISOString(),
        unit: item.unit === 'seconds' ? 'seconds' : 'reps',
        reps: item.unit === 'seconds' ? 0 : item.reps,
        seconds: item.unit === 'seconds' ? item.reps : 0,
        source: 'micro_snack'
      });
      added++;
    });
    if (typeof save === 'function') save();
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof toast === 'function') {
      toast(added > 0
        ? t('Stark! Muskel-Snack erledigt (' + added + ' Üb.)', 'Nice! Muscle snack completed (' + added + ' ex.)')
        : t('Muskel-Snack für heute bereits erledigt ✓', 'Muscle snack already done today ✓'));
    }
    if (typeof render === 'function') render();
  };

  window.v3OpenMuscleSnackModal = function (clusterId) {
    if (typeof v27Modal !== 'function') return;
    const cov = window.v3GetWeeklyMuscleCoverage();
    const activeId = clusterId || cov.nextCluster.id;
    const cluster = cov.clusters.find(c => c.id === activeId) || cov.clusters[0];
    const doneToday = getSnackDoneTodayIds();

    const pillsHtml = cov.clusters.map(c => `
      <button type="button" class="chip ${c.id === cluster.id ? 'on' : ''}" style="padding:6px 11px;font-size:12px" onclick="v3OpenMuscleSnackModal('${c.id}')">
        ${c.done ? '✓ ' : ''}${safeEsc(c.label)}
      </button>
    `).join('');

    const rowsHtml = cluster.snack.map(item => {
      const e = typeof ex === 'function' ? ex(item.id) : null;
      if (!e) return '';
      const isDone = doneToday.has(item.id);
      const figHtml = typeof fig === 'function' ? fig(e, 0, 44) : '';
      const setsNum = Math.max(1, Number(item.sets) || 1);
      const targetTxt = item.unit === 'seconds'
        ? `${setsNum} × ${item.reps} ${t('Sek.', 'sec')}`
        : `${setsNum} × ${item.reps} ${t('Wdh.', 'reps')}`;
      return `
        <div class="r" style="justify-content:space-between;flex-wrap:nowrap;padding:9px 0;border-bottom:1px solid var(--bd)">
          <div class="r" role="button" tabindex="0" style="flex:1;min-width:0;flex-wrap:nowrap;gap:10px;cursor:pointer" onclick="v3OpenSnackExerciseDetailModal('${cluster.id}','${item.id}',${setsNum},${item.reps},'${item.unit}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();v3OpenSnackExerciseDetailModal('${cluster.id}','${item.id}',${setsNum},${item.reps},'${item.unit}')}">
            ${figHtml}
            <div style="min-width:0">
              <div style="font-weight:750;font-size:14px;line-height:1.25">${safeEsc(e.n)} <span class="mu" style="font-weight:600;font-size:11px">›</span></div>
              <div class="mu" style="font-size:12px">${targetTxt}</div>
            </div>
          </div>
          <button type="button" class="${isDone ? 'b' : 'b g'}" style="min-height:40px;padding:6px 12px;font-size:12.5px;white-space:nowrap" onclick="event.stopPropagation();v3SnackToggleEx('${cluster.id}','${item.id}',${item.reps},'${item.unit}')">
            ${isDone ? '✓ ' + t('Erledigt', 'Done') : '+ ' + t('Abhaken', 'Log')}
          </button>
        </div>`;
    }).join('');

    const allDone = cluster.snack.every(item => doneToday.has(item.id));
    v27Modal(`
      <h2 style="margin-bottom:4px">${t('Muskel-Snack', 'Muscle Snack')} <span class="bond-count-pill">~4 Min.</span></h2>
      <p class="mu" style="margin:0 0 10px">${t('Tippe auf eine Übung für Details mit Start-/Endbild & Direkt-Start.', 'Tap an exercise for start/end illustrations & direct start.')}</p>
      <div class="r" style="gap:6px;margin-bottom:12px">${pillsHtml}</div>
      <div>${rowsHtml}</div>
      <div class="r" style="margin-top:14px;justify-content:space-between;gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3SnackCompleteAll('${cluster.id}')">${allDone ? '✓ ' + t('Alle erledigt', 'All done') : '✓ ' + t('Alle 3 abhaken', 'Complete all 3')}</button>
        <button type="button" class="chip" onclick="v27CloseModal()">${t('Schließen', 'Close')}</button>
      </div>
    `, false);
  };

  let _snackTimerId = 0;
  window.v3ClearSnackTimer = function () {
    if (_snackTimerId) {
      clearInterval(_snackTimerId);
      _snackTimerId = 0;
    }
  };

  window.v3OpenSnackExerciseDetailModal = function (clusterId, exId, sets, reps, unitType) {
    window.v3ClearSnackTimer();
    const e = typeof ex === 'function' ? ex(exId) : null;
    if (!e || typeof v27Modal !== 'function') return;
    const setsNum = Math.max(1, Number(sets) || 1);
    const repsNum = Math.max(1, Number(reps) || 10);
    const isSec = unitType === 'seconds' || (typeof isT === 'function' && isT(e));
    const targetTxt = isSec
      ? `${setsNum} × ${repsNum} ${t('Sek.', 'sec')}`
      : `${setsNum} × ${repsNum} ${t('Wdh.', 'reps')}`;
    const figStart = typeof fig === 'function' ? fig(e, 0, 96) : '';
    const figEnd = typeof fig === 'function' ? fig(e, 1, 96) : '';
    const instrHtml = typeof detTxt === 'function'
      ? detTxt(e)
      : `<p style="font-size:13px;line-height:1.45">${safeEsc(e.d || '')}</p>`;

    v27Modal(`
      <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:nowrap;margin-bottom:6px">
        <button type="button" class="chip" style="padding:5px 10px;font-size:12px" onclick="v3ClearSnackTimer();v3OpenMuscleSnackModal('${safeEsc(clusterId)}')">← ${t('Zurück', 'Back')}</button>
        <span class="bond-count-pill">${targetTxt}</span>
      </div>
      <h2 style="margin:2px 0 8px">${safeEsc(e.n)}</h2>
      <div class="r" style="justify-content:center;gap:14px;margin:8px 0 12px;flex-wrap:nowrap">
        <div style="text-align:center">${figStart}<div class="mu" style="font-size:11px;margin-top:3px">Start</div></div>
        <div style="text-align:center">${figEnd}<div class="mu" style="font-size:11px;margin-top:3px">${t('Ende', 'End')}</div></div>
      </div>
      <div class="c" style="background:var(--bg);margin:0 0 12px;padding:10px 12px;max-height:34vh;overflow:auto">${instrHtml}</div>
      <div class="r" style="gap:8px;flex-wrap:nowrap">
        <button type="button" class="b" style="flex:1" onclick="v3StartSnackDirect('${safeEsc(clusterId)}','${safeEsc(exId)}',${setsNum},${repsNum},'${isSec ? 'seconds' : 'reps'}')">▶ ${t('Direkt starten', 'Start now')}</button>
        <button type="button" class="b g" onclick="v3SnackToggleEx('${safeEsc(clusterId)}','${safeEsc(exId)}',${repsNum},'${isSec ? 'seconds' : 'reps'}')">+ ${t('Abhaken', 'Log')}</button>
      </div>
    `, false);
  };

  window.v3StartSnackDirect = function (clusterId, exId, sets, reps, unitType) {
    window.v3ClearSnackTimer();
    const e = typeof ex === 'function' ? ex(exId) : null;
    if (!e || typeof v27Modal !== 'function') return;
    const setsNum = Math.max(1, Number(sets) || 1);
    const repsNum = Math.max(1, Number(reps) || 10);
    const isSec = unitType === 'seconds';

    if (isSec) {
      if (typeof window.v3OpenPhaseTimer === 'function') {
        if (typeof v27CloseModal === 'function') v27CloseModal();
        window.v3OpenPhaseTimer(
          exId,
          repsNum,
          () => {
            window.v3SnackToggleEx(clusterId, exId, repsNum, 'seconds');
          },
          `${t('Muskel-Snack', 'Muscle Snack')} · ${e.n}`
        );
        return;
      }
      let left = repsNum;
      let paused = false;
      const figHtml = typeof fig === 'function' ? fig(e, 0, 88) : '';
      v27Modal(`
        <h2 style="margin-bottom:4px">⏱️ ${safeEsc(e.n)}</h2>
        <div style="display:flex;justify-content:center;margin:8px 0">${figHtml}</div>
        <div id="v3SnackSecDisp" style="font-size:52px;font-weight:900;text-align:center;color:var(--ac);font-variant-numeric:tabular-nums;margin:8px 0">${left} s</div>
        <div class="r" style="gap:8px;margin-top:12px">
          <button type="button" id="v3SnackPauseBtn" class="b g" style="flex:1" onclick="window._v3SnackTogglePause()">⏸ ${t('Pause', 'Pause')}</button>
          <button type="button" class="b" style="flex:1" onclick="v3ClearSnackTimer();v3SnackToggleEx('${safeEsc(clusterId)}','${safeEsc(exId)}',${repsNum},'seconds')">✓ ${t('Fertig', 'Done')}</button>
        </div>
        <button type="button" class="chip" style="width:100%;margin-top:8px" onclick="v3ClearSnackTimer();v3OpenSnackExerciseDetailModal('${safeEsc(clusterId)}','${safeEsc(exId)}',${setsNum},${repsNum},'seconds')">← ${t('Zurück', 'Back')}</button>
      `, false);
      window._v3SnackTogglePause = function () {
        paused = !paused;
        const b = document.getElementById('v3SnackPauseBtn');
        if (b) b.textContent = paused ? '▶ ' + t('Weiter', 'Resume') : '⏸ ' + t('Pause', 'Pause');
      };
      _snackTimerId = setInterval(() => {
        if (paused || document.hidden) return;
        const d = document.getElementById('v3SnackSecDisp');
        if (!d) { window.v3ClearSnackTimer(); return; }
        left--;
        d.textContent = Math.max(0, left) + ' s';
        if (left <= 0) {
          window.v3ClearSnackTimer();
          try { navigator.vibrate?.([90, 50, 90]); } catch (_) {}
          window.v3SnackToggleEx(clusterId, exId, repsNum, 'seconds');
        }
      }, 1000);
      return;
    }

    // Rep-based direct counter with multi-set support
    window._v3SnackRepCtx = { clusterId, exId, setsNum, repsNum, curSet: 1, left: repsNum };
    const figHtml = typeof fig === 'function' ? fig(e, 0, 88) : '';
    v27Modal(`
      <h2 style="margin-bottom:2px">${safeEsc(e.n)}</h2>
      <p id="v3SnackSetLbl" class="mu" style="margin:0 0 8px">${t(`Satz 1 von ${setsNum} · Einmal je Wiederholung tippen`, `Set 1 of ${setsNum} · Tap once per rep`)}</p>
      <div style="display:flex;justify-content:center;margin:4px 0 8px">${figHtml}</div>
      <button type="button" class="v27Counter" id="v3SnackRepBtn" onclick="v3TapSnackRep()">${repsNum}</button>
      <div class="r" style="gap:8px;margin-top:12px">
        <button type="button" class="b g" style="flex:1" onclick="v3SnackFinishSet()">✓ ${t('Satz abhaken', 'Complete set')}</button>
        <button type="button" class="chip" onclick="v3OpenSnackExerciseDetailModal('${safeEsc(clusterId)}','${safeEsc(exId)}',${setsNum},${repsNum},'reps')">← ${t('Zurück', 'Back')}</button>
      </div>
    `, false);
  };

  window.v3TapSnackRep = function () {
    const ctx = window._v3SnackRepCtx;
    if (!ctx) return;
    ctx.left = Math.max(0, ctx.left - 1);
    const btn = document.getElementById('v3SnackRepBtn');
    if (btn) btn.textContent = String(ctx.left);
    try { navigator.vibrate?.(ctx.left === 0 ? [80, 40, 80] : 25); } catch (_) {}
    if (ctx.left === 0) window.v3SnackFinishSet();
  };

  window.v3SnackFinishSet = function () {
    const ctx = window._v3SnackRepCtx;
    if (!ctx) return;
    if (ctx.curSet < ctx.setsNum) {
      ctx.curSet++;
      ctx.left = ctx.repsNum;
      const lbl = document.getElementById('v3SnackSetLbl');
      if (lbl) lbl.textContent = t(`Satz ${ctx.curSet} von ${ctx.setsNum} · Einmal je Wiederholung tippen`, `Set ${ctx.curSet} of ${ctx.setsNum} · Tap once per rep`);
      const btn = document.getElementById('v3SnackRepBtn');
      if (btn) btn.textContent = String(ctx.left);
      if (typeof toast === 'function') toast(t(`✓ Satz ${ctx.curSet - 1} geschafft!`, `✓ Set ${ctx.curSet - 1} done!`));
      return;
    }
    window._v3SnackRepCtx = null;
    window.v3SnackToggleEx(ctx.clusterId, ctx.exId, ctx.repsNum, 'reps');
  };

  window.v3OpenQuickMindQuestionModal = function () {
    if (typeof v27Modal !== 'function') return;
    const imp = typeof window.v3GetDailyMindImpulse === 'function'
      ? window.v3GetDailyMindImpulse()
      : {
          moduleId: 'daily_impulse',
          moduleTitle: t('Tages-Reflexion', 'Daily Reflection'),
          permissionThought: t('Gute 70 % heute schlagen perfekte 0 % jedes Mal.', 'Good 70% today beats perfect 0% every time.'),
          reflectionQuestion: t('Welcher eine kleine Schritt bringt mir heute am meisten Ruhe oder Energie?', 'Which one small step brings me the most calm or energy today?')
        };

    v27Modal(`
      <h2 style="margin-bottom:4px">${t('1-Minuten-Mind-Frage', '1-Minute Mind Question')}</h2>
      <p class="mu" style="margin:0 0 10px">${safeEsc(imp.moduleTitle || t('Tages-Reflexion', 'Daily Reflection'))}</p>
      <div class="v3-mind-quote" style="margin-bottom:10px">„${safeEsc(imp.permissionThought)}“</div>
      <div class="v3-mind-question" style="margin-bottom:12px">${safeEsc(imp.reflectionQuestion)}</div>
      <textarea id="v3QuickMindNote" rows="3" placeholder="${t('Optional: 1–2 Sätze für dein Mental-Logbuch...', 'Optional: 1–2 sentences for your journal...')}"></textarea>
      <div class="r" style="margin-top:14px;gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3SaveQuickMindModal(false)">${t('Im Logbuch speichern', 'Save to journal')}</button>
        <button type="button" class="b g" onclick="v3SaveQuickMindModal(true)">✓ ${t('Nur durchdacht', 'Reflected')}</button>
      </div>
    `, true);
  };

  window.v3SaveQuickMindModal = function (onlyThought) {
    const imp = typeof window.v3GetDailyMindImpulse === 'function'
      ? window.v3GetDailyMindImpulse()
      : { moduleId: 'daily_impulse', moduleTitle: 'Tages-Reflexion', reflectionQuestion: '' };
    const txt = (document.getElementById('v3QuickMindNote')?.value || '').trim();
    if (!onlyThought && !txt) {
      if (typeof toast === 'function') toast(t('Bitte Gedanken eingeben oder „Nur durchdacht“ wählen', 'Enter a note or tap "Reflected"'));
      return;
    }
    S.mindJournal = Array.isArray(S.mindJournal) ? S.mindJournal : [];
    S.mindJournal.push({
      id: 'mj_' + Date.now(),
      exId: imp.moduleId || 'daily_impulse',
      name: (onlyThought ? t('Kurz-Reflexion: ', 'Quick reflection: ') : t('Tages-Reflexion: ', 'Daily reflection: ')) + (imp.moduleTitle || 'Mind'),
      cat: 'Mentales Training',
      at: new Date().toISOString(),
      trigger: imp.reflectionQuestion || '',
      check: '',
      reframe: txt || t('(Kurz durchdacht ✓)', '(Reflected ✓)')
    });
    if (typeof save === 'function') save();
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof toast === 'function') toast('✓ ' + t('Mental-Impuls verbucht', 'Mind reflection logged'));
    if (typeof render === 'function') render();
  };

  window.v3ActivateCompactWeekSplit = function () {
    const templates = (window.FITNESS_CATALOG && window.FITNESS_CATALOG.plans && Array.isArray(window.FITNESS_CATALOG.plans.templates))
      ? window.FITNESS_CATALOG.plans.templates
      : [];
    const fallbackItems = {
      'Kompakt · Beine & Po': 'Kniebeuge,3,12,0;Hüftbrücke,3,15,0;Ausfallschritt,2,10,0;Wadenheben,2,15,0',
      'Kompakt · Druck & Oberkörper': 'Liegestütz,3,10,0;Schulterdrücken,3,10,2;Dips am Stuhl,2,10,0;Brustdehnung im Türrahmen,1,30,0',
      'Kompakt · Zug & Rücken': 'Vorgebeugtes Rudern,3,12,3;Rückenheben,3,12,0;Vierfüßler diagonal,2,10,0;Katze-Kuh,1,30,0',
      'Kompakt · Core & Mobilität': "Unterarmstütz,3,30,0;Seitstütz,2,25,0;Dead Bug,2,10,0;World's Greatest Stretch,2,30,0"
    };

    let created = 0;
    COMPACT_SPLIT_NAMES.forEach((name, idx) => {
      if ((S.plans || []).some(p => p.name === name || p.name === name + ' (10 Min.)')) return;
      const tpl = templates.find(x => x[0] === name);
      const rawItems = tpl ? tpl[2] : fallbackItems[name];
      const items = String(rawItems || '').split(';').map(s => {
        const [n, a, b, c] = s.split(',');
        const e = typeof EX !== 'undefined' ? EX.find(x => x.n === n) : null;
        return e ? { ex: e.id, sets: +a || 2, reps: +b || 10, kg: +c || 0 } : null;
      }).filter(Boolean);
      if (!items.length) return;
      S.plans.push({
        id: 'p' + Date.now() + '_cw' + idx,
        name,
        days: [],
        pw: 1,
        items,
        level: S.defaultPlanLevel || 'Anfänger'
      });
      created++;
    });

    if (typeof save === 'function') save();
    if (typeof toast === 'function') {
      toast(created > 0
        ? t(created + ' Wochen-Kompakt-Pläne angelegt (flexibel)', 'Added ' + created + ' compact weekly plans (flexible)')
        : t('Wochen-Kompakt-Split ist bereits aktiv ✓', 'Compact weekly split is already active ✓'));
    }
    if (typeof render === 'function') render();
  };

  window.v3TogglePulseCard = function () {
    S.ui = S.ui || {};
    S.ui.pulseCollapsed = !S.ui.pulseCollapsed;
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3RenderHomePulseCard = function () {
    const dt = isoDay();
    const dims = computeTodayDimensions(dt);
    const cov = window.v3GetWeeklyMuscleCoverage();
    const collapsed = !!S.ui?.pulseCollapsed;

    const mon = weekStartDate(dt);
    const dayLetters = isEn() ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['M', 'D', 'M', 'D', 'F', 'S', 'S'];
    let activeDaysWeek = 0;
    const weekHtml = dayLetters.map((lbl, i) => {
      const d = new Date(mon);
      d.setDate(mon.getDate() + i);
      const dStr = isoDay(d);
      const done = hasDayActivity(dStr);
      if (done) activeDaysWeek++;
      const isToday = dStr === dt;
      return `
        <div class="bond-week-day ${isToday ? 'is-today' : ''}">
          <span class="bond-week-ring ${done ? 'done' : ''}">${done ? '✓' : '·'}</span>
          <span>${isToday ? `<strong style="color:var(--ac);font-size:10.5px;letter-spacing:0">${t('Heute', 'Today')}</strong>` : lbl}</span>
        </div>`;
    }).join('');

    const rRing = 35;
    const cRing = 2 * Math.PI * rRing;
    const bodyShare = Math.max(0, Math.min(50, (Number(dims.bodyPct) || 0) * 0.5));
    const innerShare = Math.max(0, Math.min(50, (Number(dims.innerPct) || 0) * 0.5));
    const totalShare = Math.min(100, bodyShare + innerShare);
    const bodyArc = cRing * (bodyShare / 100);
    const innerArc = cRing * (innerShare / 100);
    const ringCap = (bodyShare > 0 && innerShare > 0 && totalShare >= 99.5) ? 'butt' : 'round';

    const statusHeadline = t('Jeder Schritt zählt', 'Every step counts');
    const badgeTxt = (dims.totalPct >= 85 ? '✓ ' : '') + activeDaysWeek + '/7 ' + t('Tage aktiv', 'days active');

    const rMini = 13;
    const cMini = 2 * Math.PI * rMini;
    const offMini = cMini * (1 - Math.max(0, Math.min(100, dims.totalPct)) / 100);
    const miniRingHtml = collapsed ? `
      <div class="bond-pulse-mini-ring" aria-hidden="true">
        <svg viewBox="0 0 34 34" width="34" height="34" style="transform:rotate(-90deg)">
          <circle cx="17" cy="17" r="${rMini}" fill="none" stroke="var(--bd)" stroke-width="3.2" opacity=".55"/>
          ${dims.totalPct > 0 ? `<circle cx="17" cy="17" r="${rMini}" fill="none" stroke="var(--ac)" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${cMini.toFixed(1)}" stroke-dashoffset="${offMini.toFixed(1)}"/>` : ''}
        </svg>
        <span>${dims.totalPct >= 100 ? '✓' : dims.totalPct + '%'}</span>
      </div>` : '';

    return `
      <div class="c bond-pulse-card" data-card="home_mod_pulse" data-label="${t('Jeder Schritt zählt', 'Every step counts')}">
        <div class="bond-pulse-head bond-pulse-toggle ${collapsed ? '' : 'is-open'}" role="button" tabindex="0" aria-expanded="${!collapsed}" onclick="v3TogglePulseCard()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();v3TogglePulseCard()}">
          <div class="r" style="gap:10px;flex:1;min-width:0;flex-wrap:nowrap">
            ${miniRingHtml}
            <div class="bond-pulse-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${statusHeadline}</div>
          </div>
          <div class="r" style="gap:6px;flex-wrap:nowrap;flex:none">
            <span class="bond-pulse-badge">${badgeTxt}</span>
            <span class="bond-collapse-ic ${collapsed ? '' : 'open'}" aria-hidden="true"></span>
          </div>
        </div>
        ${collapsed ? '' : `
        <div class="bond-pulse-top">
          <div class="bond-ring-wrap" aria-label="${t('Tagesfortschritt', 'Daily progress')} ${dims.totalPct}%">
            <svg viewBox="0 0 86 86" width="86" height="86" style="transform:rotate(-90deg)">
              <circle cx="43" cy="43" r="${rRing}" fill="none" stroke="var(--bd)" stroke-width="7.5" opacity=".5"/>
              ${bodyShare > 0 ? `<circle cx="43" cy="43" r="${rRing}" fill="none" stroke="var(--ac)" stroke-width="7.5" stroke-linecap="${ringCap}" stroke-dasharray="${bodyArc.toFixed(2)} ${cRing.toFixed(2)}" stroke-dashoffset="0"/>` : ''}
              ${innerShare > 0 ? `<circle cx="43" cy="43" r="${rRing}" fill="none" stroke="var(--ok)" stroke-width="7.5" stroke-linecap="${ringCap}" stroke-dasharray="${innerArc.toFixed(2)} ${cRing.toFixed(2)}" stroke-dashoffset="${(-bodyArc).toFixed(2)}"/>` : ''}
            </svg>
            <div class="bond-ring-center">
              <strong>${dims.totalPct}%</strong>
              <small>${t('Heute', 'Today')}</small>
            </div>
          </div>
          <div class="bond-pulse-kpis">
            <div class="bond-pulse-row">
              <span class="bond-pulse-lbl"><i class="bond-pulse-dot" style="background:var(--ac)"></i>Body</span>
              <span class="bond-pulse-val">${dims.bodyPct}%</span>
            </div>
            <div class="bond-pulse-row">
              <span class="bond-pulse-lbl"><i class="bond-pulse-dot" style="background:var(--ok)"></i>Mind</span>
              <span class="bond-pulse-val">${dims.mindPct}%</span>
            </div>
            <div class="bond-pulse-row">
              <span class="bond-pulse-lbl"><i class="bond-pulse-dot" style="background:var(--mc)"></i>${t('Wochen-Mix', 'Week mix')}</span>
              <span class="bond-pulse-val">${cov.doneCount}/${cov.total}</span>
            </div>
          </div>
        </div>
        <div class="bond-week-strip">${weekHtml}</div>
        <div class="bond-pulse-div"></div>
        <div class="bond-bites-head">
          <span>${t('Kleine Happen · 1–4 Min.', 'Quick Bites · 1–4 min')}</span>
          <span style="font-weight:600;text-transform:none;letter-spacing:0">${t('Nächster Fokus:', 'Next:')} ${safeEsc(cov.nextCluster.label)}</span>
        </div>
        <div class="bond-bites-grid">
          <button type="button" class="bond-bite-card" onclick="v3OpenMuscleSnackModal('${cov.nextCluster.id}')">
            <span class="bond-bite-ic">${ic('training', '💪')}</span>
            <span class="bond-bite-txt">
              <div class="bond-bite-title">${t('Muskel-Snack', 'Muscle snack')}</div>
              <div class="bond-bite-sub">~4 Min. · ${safeEsc(cov.nextCluster.label)}</div>
            </span>
          </button>
          <button type="button" class="bond-bite-card" onclick="v3OpenQuickMindQuestionModal()">
            <span class="bond-bite-ic">${ic('bulb', '💭')}</span>
            <span class="bond-bite-txt">
              <div class="bond-bite-title">${t('Mind-Frage', 'Mind prompt')}</div>
              <div class="bond-bite-sub">~1 Min. · ${t('Kurz reflektieren', 'Quick reflect')}</div>
            </span>
          </button>
          <button type="button" class="bond-bite-card" onclick="if(typeof v3CogStartMode==='function')v3CogStartMode('mix','short')">
            <span class="bond-bite-ic">${ic('energy', '⚡')}</span>
            <span class="bond-bite-txt">
              <div class="bond-bite-title">${t('Kognitiv-Quickie', 'Brain quickie')}</div>
              <div class="bond-bite-sub">~3 Min. · ${t('Kurz-Mix', 'Short mix')}</div>
            </span>
          </button>
          <button type="button" class="bond-bite-card" onclick="if(typeof brOpen==='function')brOpen('e123',1,iso(),'',-1,{durationSec:60})">
            <span class="bond-bite-ic">${ic('wind', '🌬️')}</span>
            <span class="bond-bite-txt">
              <div class="bond-bite-title">${t('Atem-Reset', 'Breath reset')}</div>
              <div class="bond-bite-sub">60 Sek. · ${t('Runterfahren', 'Calm down')}</div>
            </span>
          </button>
        </div>`}
      </div>`;
  };

  if (typeof vPlans === 'function') {
    const _prevVPlansModern = vPlans;
    vPlans = function () {
      const html = _prevVPlansModern();
      if (typeof ed !== 'undefined' && ed) return html;
      if (S?.ui?.planDomain === 'mind') return html;

      const cov = window.v3GetWeeklyMuscleCoverage();
      const allActive = COMPACT_SPLIT_NAMES.every(nm => (S.plans || []).some(p => p.name === nm || p.name === nm + ' (10 Min.)'));
      const pills = cov.clusters.map(c => `
        <button type="button" class="bond-muscle-pill ${c.done ? 'done' : ''}" onclick="v3OpenMuscleSnackModal('${c.id}')">
          ${c.done ? '✓ ' : ''}${safeEsc(c.label)}
        </button>
      `).join('');

      const banner = `
        <div class="c bond-pulse-card" style="margin-top:10px">
          <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
            <div style="flex:1;min-width:160px">
              <div style="font-weight:800;font-size:15px">${t('Wochen-Kompakt · Alle Muskelgruppen', 'Weekly Compact · All Muscle Groups')}</div>
              <div class="mu" style="font-size:12px;margin-top:2px">${t('4 kurze 10-Min.-Einheiten flexibel über die Woche · ' + cov.doneCount + '/5 abgedeckt.', '4 short 10-min sessions flexible across your week · ' + cov.doneCount + '/5 covered.')}</div>
            </div>
            ${allActive
              ? `<span class="bond-pulse-badge">✓ ${t('Split aktiv', 'Split active')}</span>`
              : `<button type="button" class="b" style="padding:8px 13px;min-height:38px;font-size:12.5px" onclick="v3ActivateCompactWeekSplit()">+ ${t('4×10 Min. anlegen', 'Add 4×10 min')}</button>`}
          </div>
          <div class="bond-muscle-strip">${pills}</div>
        </div>`;

      const tpl = document.createElement('template');
      tpl.innerHTML = html;
      const h2 = tpl.content.querySelector('h2');
      const wrap = document.createElement('template');
      wrap.innerHTML = banner;
      if (h2 && h2.nextElementSibling) {
        h2.nextElementSibling.after(wrap.content.firstElementChild);
      } else {
        tpl.content.prepend(wrap.content.firstElementChild);
      }
      return tpl.innerHTML;
    };
  }

  // --- Central Back-Stack Handler (Android Hardware Back/Gesture + iOS/Web Swipe Back / popstate) ---
  function isVisibleEl(id) {
    const el = document.getElementById(id);
    return !!(el && el.style.display !== 'none' && el.style.display !== '');
  }

  window.bondCanGoBack = function () {
    if (document.getElementById('v3TourOverlay')) return true;
    if (isVisibleEl('v27Overlay')) return true;
    if (document.getElementById('brov')) return true;
    if (document.getElementById('v3TapOverlay')) return true;
    if (isVisibleEl('v3PhaseOv')) return true;
    if (document.getElementById('v3OutHistMapOverlay')) return true;
    if (document.getElementById('v3OutBigMapOverlay')) return true;
    if (document.getElementById('v3OutCountdownOverlay')) return true;
    if (document.getElementById('v3OutTrackerOverlay')) return true;
    if (document.getElementById('v3CogOverlay')) return true;
    if (window.WP && window.WP.active) return true;
    if (document.getElementById('bondLayoutDoneFab')) return true;
    if (typeof ed !== 'undefined' && ed) return true;
    if (typeof rm !== 'undefined' && rm) return true;
    if (typeof cf !== 'undefined' && cf) return true;
    if (typeof opn !== 'undefined' && opn) return true;
    if (typeof chAct !== 'undefined' && chAct) return true;
    if (typeof tab !== 'undefined' && tab !== 'today') return true;
    return false;
  };

  window.bondHandleBack = function () {
    // 0. Interactive tour overlay
    if (document.getElementById('v3TourOverlay') && typeof window.v3TourClose === 'function') {
      window.v3TourClose();
      return true;
    }
    // 1. Modals
    if (isVisibleEl('v27Overlay')) {
      if (S.ui?.d282Current && typeof window.d282Cancel === 'function') {
        window.d282Cancel();
      } else if (typeof v27CloseModal === 'function') {
        v27CloseModal();
      }
      return true;
    }
    // 2. Breathing overlay
    if (document.getElementById('brov') && typeof brClose === 'function') {
      brClose(false);
      return true;
    }
    // 3. Somatic tapping overlay
    if (document.getElementById('v3TapOverlay') && typeof window.v3CloseTappingSession === 'function') {
      window.v3CloseTappingSession();
      return true;
    }
    // 4. Multi-phase hold timer
    if (isVisibleEl('v3PhaseOv') && typeof window.v3ClosePhaseTimer === 'function') {
      window.v3ClosePhaseTimer(false);
      return true;
    }
    // 5. Outdoor history big map
    if (document.getElementById('v3OutHistMapOverlay') && typeof window.v3OutdoorCloseHistoryBigMap === 'function') {
      window.v3OutdoorCloseHistoryBigMap();
      return true;
    }
    // 6. Outdoor live big map
    if (document.getElementById('v3OutBigMapOverlay') && typeof window.v3OutdoorCloseLiveBigMap === 'function') {
      window.v3OutdoorCloseLiveBigMap();
      return true;
    }
    // 6b. Outdoor 10s GPS pre-start countdown
    if (document.getElementById('v3OutCountdownOverlay') && typeof window.v3OutdoorCancelPreStart === 'function') {
      window.v3OutdoorCancelPreStart();
      return true;
    }
    // 7. Outdoor live GPS tracker (protected)
    const outOv = document.getElementById('v3OutTrackerOverlay');
    if (outOv) {
      if (outOv.classList.contains('v3-out-dim') && typeof window.v3OutdoorToggleDim === 'function') {
        window.v3OutdoorToggleDim();
      } else if (document.body.classList.contains('v3-out-lock-active')) {
        if (typeof toast === 'function') toast(t('🔒 Zum Entsperren Regler schieben', '🔒 Slide to unlock'));
      } else if (typeof window.v3OutdoorFinishModal === 'function') {
        window.v3OutdoorFinishModal();
      }
      return true;
    }
    // 8. Cognitive training overlay
    if (document.getElementById('v3CogOverlay') && typeof window.v3CogClose === 'function') {
      window.v3CogClose();
      return true;
    }
    // 9. Fullscreen workout player
    if (window.WP && window.WP.active && typeof window.v3ClosePlayer === 'function') {
      window.v3ClosePlayer();
      return true;
    }
    // 10. Layout edit mode FAB
    const doneFab = document.getElementById('bondLayoutDoneFab');
    if (doneFab) {
      doneFab.click();
      return true;
    }
    // 11. In-view editors / details
    if ((typeof ed !== 'undefined' && ed) ||
        (typeof rm !== 'undefined' && rm) ||
        (typeof cf !== 'undefined' && cf) ||
        (typeof opn !== 'undefined' && opn) ||
        (typeof chAct !== 'undefined' && chAct)) {
      if (typeof appBack === 'function') appBack();
      return true;
    }
    // 12. Tab navigation stack back to Home
    if (typeof navHistory !== 'undefined' && Array.isArray(navHistory)) {
      while (navHistory.length && navHistory[navHistory.length - 1] === tab) {
        navHistory.pop();
      }
    }
    if (typeof tab !== 'undefined' && tab !== 'today') {
      if (typeof appBack === 'function') appBack();
      if (tab === 'today' && typeof navHistory !== 'undefined' && Array.isArray(navHistory)) {
        navHistory.length = 0;
        const bb = document.getElementById('navBackBtn');
        if (bb) bb.style.display = 'none';
      }
      return true;
    }
    return false;
  };

  // Web / iOS PWA History API guard for browser swipe-back & back button
  if (!window.AndroidBridge && typeof window.history?.pushState === 'function') {
    let backGuardArmed = false;
    let handlingPop = false;

    function syncWebBackGuard() {
      if (handlingPop) return;
      try {
        if (window.bondCanGoBack() && !backGuardArmed) {
          window.history.pushState({ bondBackGuard: 1 }, '');
          backGuardArmed = true;
        }
      } catch (_) {}
    }

    if (typeof window.go === 'function') {
      const _prevGoGuard = window.go;
      window.go = function () {
        const res = _prevGoGuard.apply(this, arguments);
        syncWebBackGuard();
        return res;
      };
    }
    if (typeof render === 'function') {
      const _prevRenderGuard = render;
      render = function () {
        const res = _prevRenderGuard.apply(this, arguments);
        syncWebBackGuard();
        return res;
      };
    }
    if (typeof v27Modal === 'function') {
      const _prevModalGuard = v27Modal;
      v27Modal = function () {
        const res = _prevModalGuard.apply(this, arguments);
        syncWebBackGuard();
        return res;
      };
    }
    const overlayObserver = new MutationObserver(() => syncWebBackGuard());
    if (document.body) {
      overlayObserver.observe(document.body, { childList: true, subtree: false });
    }

    window.addEventListener('popstate', () => {
      handlingPop = true;
      backGuardArmed = false;
      const handled = window.bondHandleBack('popstate');
      handlingPop = false;
      if (handled && window.bondCanGoBack()) {
        syncWebBackGuard();
      }
    });
  }
})();
