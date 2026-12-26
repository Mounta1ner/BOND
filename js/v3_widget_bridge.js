/* Bond (v3.1) - Modul 7: Separate Body (4x2) & Mind (4x2) Android Widgets + Deep-Link Router */
(function () {
  'use strict';

  const WIDGET_PAYLOAD_KEY = 'bond_widget_payload_v1';
  const BODY_WIDGET_PAYLOAD_KEY = 'bond_body_widget_payload_v1';
  const DB = window.BOND_MIND_DB || {};

  function isMindPlan(p) {
    if (!p) return false;
    if (p.isMind === true || /^m/i.test(String(p.id || ''))) return true;
    const items = Array.isArray(p.items) ? p.items : [];
    if (!items.length || typeof window.v3IsMindExercise !== 'function' || typeof ex !== 'function') return false;
    return items.every(it => {
      const exObj = ex(it.ex);
      return exObj && window.v3IsMindExercise(exObj);
    });
  }

  function countHabitDoneThisWeek(h) {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - wd(now));
    let count = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dStr = iso(d);
      const cnt = typeof habitCountOn === 'function'
        ? habitCountOn(dStr, h.id)
        : (S.habitLog?.[dStr]?.[h.id] ? 1 : 0);
      if (cnt > 0) count += cnt;
    }
    return count;
  }

  function findNextOpenExerciseInfo(p, dtStr) {
    if (!p || !Array.isArray(p.items)) return { nextExText: '', doneSets: 0, totalSets: 0 };
    const logForPlan = (S.log?.[dtStr] || {})[p.id] || {};
    let doneSets = 0;
    let totalSets = 0;
    let firstOpen = '';
    p.items.forEach((rawIt, i) => {
      const it = typeof effective === 'function' ? effective(rawIt, p) : rawIt;
      const sets = Math.max(1, Number(it?.sets) || 1);
      const dn = Math.min(sets, Number(logForPlan[i]) || 0);
      totalSets += sets;
      doneSets += dn;
      if (!firstOpen && dn < sets) {
        const exObj = typeof ex === 'function' ? ex(it.ex) : null;
        if (exObj) {
          const u = typeof unit === 'function' ? unit(exObj) : 'Wdh.';
          const repTxt = u !== 'Wdh.' ? `${it.reps} ${u}` : `${it.reps}×`;
          firstOpen = dn > 0
            ? `${exObj.n} (Satz ${dn + 1}/${sets})`
            : `${exObj.n} (${sets}× ${repTxt})`;
        }
      }
    });
    return { nextExText: firstOpen, doneSets, totalSets };
  }

  window.v3GetDueItemsForDate = function (dateObj) {
    const targetDate = dateObj instanceof Date ? dateObj : new Date();
    const key = iso(targetDate);
    const weekday = wd(targetDate);
    const todayDate = new Date();
    const todayKey = iso(todayDate);
    const isToday = key === todayKey;

    const curMon = new Date(todayDate);
    curMon.setHours(0, 0, 0, 0);
    curMon.setDate(todayDate.getDate() - wd(todayDate));
    const curSun = new Date(curMon);
    curSun.setDate(curMon.getDate() + 6);
    const curMonKey = iso(curMon);
    const curSunKey = iso(curSun);
    const inCurrentWeek = key >= curMonKey && key <= curSunKey;

    const dueHabits = [];
    for (const h of (S.habits || [])) {
      if (!h) continue;
      const norm = typeof normalizeHabitMode === 'function'
        ? normalizeHabitMode(h)
        : (h.mode === 'daily' ? 'days' : (h.mode || 'days'));
      const doneOnDay = typeof habitCountOn === 'function'
        ? habitCountOn(key, h.id)
        : (S.habitLog?.[key]?.[h.id] ? 1 : 0);

      if (norm === 'days') {
        const hasDays = Array.isArray(h.targetDays) && h.targetDays.length > 0;
        const dueDay = h.mode === 'daily' || !hasDays || h.targetDays.includes(weekday);
        if (dueDay && (!isToday || doneOnDay <= 0)) {
          dueHabits.push({ id: h.id, name: h.name, label: h.name, mode: 'days' });
        }
      } else if (norm === 'weekly' || norm === 'week') {
        const targetW = Number(h.weeklyTarget) || 3;
        if (inCurrentWeek) {
          const doneW = countHabitDoneThisWeek(h);
          if (doneW < targetW && (!isToday || doneOnDay <= 0)) {
            dueHabits.push({
              id: h.id,
              name: h.name,
              label: `${h.name} (${doneW}/${targetW} Wo.)`,
              mode: 'weekly'
            });
          }
        } else if (key > curSunKey && [0, 2, 4].includes(weekday)) {
          dueHabits.push({
            id: h.id,
            name: h.name,
            label: `${h.name} (${targetW}×/Wo.)`,
            mode: 'weekly'
          });
        }
      }
    }

    const duePlans = [];
    for (const p of (S.plans || [])) {
      if (!p) continue;
      const pct = isToday ? planPct(p, key) : 0;
      if (isToday && pct >= 100) continue;
      const hasFixedDays = Array.isArray(p.days) && p.days.length > 0;
      const mindP = isMindPlan(p);

      if (p.rhythm === 'every2days') {
        const dueToday2 = typeof window.v3IsPlanDueOnDate === 'function' ? window.v3IsPlanDueOnDate(p, key) : true;
        if (!dueToday2) continue;
        const info = findNextOpenExerciseInfo(p, key);
        duePlans.push({
          id: p.id,
          name: p.name,
          label: pct > 0 ? `${p.name} · ${pct}%` : p.name,
          pct,
          nextExText: info.nextExText,
          doneSets: info.doneSets,
          totalSets: info.totalSets,
          isFixedToday: true,
          isMind: mindP,
          action: mindP ? 'open_mind_plan' : (pct > 0 ? 'resume_workout_player' : 'open_body_plan'),
          targetId: p.id,
          planId: p.id,
          kind: 'plan'
        });
      } else if (hasFixedDays) {
        if (!p.days.includes(weekday)) continue;
        const info = findNextOpenExerciseInfo(p, key);
        duePlans.push({
          id: p.id,
          name: p.name,
          label: pct > 0 ? `${p.name} · ${pct}%` : p.name,
          pct,
          nextExText: info.nextExText,
          doneSets: info.doneSets,
          totalSets: info.totalSets,
          isFixedToday: true,
          isMind: mindP,
          action: mindP ? 'open_mind_plan' : (pct > 0 ? 'resume_workout_player' : 'open_body_plan'),
          targetId: p.id,
          planId: p.id,
          kind: 'plan'
        });
      } else {
        const pw = Number(p.pw) || 1;
        const doneW = typeof weekDone === 'function' ? weekDone(p) : 0;
        const shouldShowToday = inCurrentWeek ? (isToday && doneW < pw) : [1, 3, 5].slice(0, pw).includes(weekday);
        if (shouldShowToday) {
          const info = findNextOpenExerciseInfo(p, key);
          duePlans.push({
            id: p.id,
            name: p.name,
            label: inCurrentWeek ? `${p.name} · ${doneW}/${pw} Wo.` : `${p.name} · ${pw}×/Wo.`,
            pct,
            nextExText: info.nextExText,
            doneSets: info.doneSets,
            totalSets: info.totalSets,
            isFixedToday: false,
            isMind: mindP,
            action: mindP ? 'open_mind_plan' : (pct > 0 ? 'resume_workout_player' : 'open_body_plan'),
            targetId: p.id,
            planId: p.id,
            kind: 'plan'
          });
        }
      }
    }

    // Outdoor Performance Plans (scheduled runs/rides for targetDate)
    ['run', 'cycle'].forEach(sportId => {
      const op = S.outdoorPerfPlans?.[sportId];
      if (!op || !Array.isArray(op.weeks)) return;
      const doneKeys = op.completedKeys || {};
      for (const w of op.weeks) {
        for (const r of (w.runs || [])) {
          if (r.date === key && !doneKeys[r.key]) {
            const cleanTitle = String(r.title || (sportId === 'cycle' ? 'Rad-Einheit' : 'Lauf-Einheit')).replace(/^[^\wÄÖÜäöüß]+\s*/, '');
            duePlans.push({
              id: r.key,
              name: `${sportId === 'cycle' ? '🚴' : '🏃'} ${cleanTitle} (${r.km} km)`,
              label: `${cleanTitle} (${r.km} km)`,
              pct: 0,
              nextExText: r.targetHint || `${r.km} km`,
              isFixedToday: true,
              isMind: false,
              action: 'open_outdoor_plan',
              targetId: sportId,
              planId: sportId,
              kind: 'outdoor_plan'
            });
          }
        }
      }
    });

    // Mind Coaching Plans (Active 21-day habit building / maintenance)
    const activeMindIds = Object.keys(S.mindState?.activePlanProgress || {});
    for (const pid of activeMindIds) {
      const prog = S.mindState.activePlanProgress[pid];
      const mp = (DB.MIND_PLANS || []).find(x => x.id === pid);
      if (!prog || !mp || typeof DB.getPlanDrillAndReminderStatus !== 'function') continue;
      if (isToday && prog.lastCompletedDate === key) continue;
      const daysSinceStart = Math.max(0, Math.floor((targetDate.getTime() - new Date(prog.startedAt).getTime()) / 86400000));
      const status = DB.getPlanDrillAndReminderStatus(pid, daysSinceStart, (prog.completedDays || []).length);
      if (status.isReminderDueToday && status.drillForToday) {
        duePlans.push({
          id: status.drillForToday.id,
          name: `🧠 ${status.drillForToday.title}`,
          label: `🧠 ${status.drillForToday.title}`,
          pct: 0,
          nextExText: `${status.drillForToday.durationMinutes || 3} Min. Mental-Übung`,
          isFixedToday: true,
          isMind: true,
          action: 'open_mind_drill',
          targetId: status.drillForToday.id,
          planId: pid,
          kind: 'mind_drill'
        });
      }
    }

    // Active Cognitive Daily Plan
    const cogAp = S.cognitive?.activePlan;
    if (cogAp) {
      const cogDone = !!(cogAp.completedDates && cogAp.completedDates[key]);
      const cogDueDay = isToday ? !cogDone : (weekday < (cogAp.pw || 5));
      if (cogDueDay) {
        const cogDur = cogAp.duration === 'short'
          ? 'Kurz-Mix (~3–4 Min.)'
          : cogAp.duration === 'long'
            ? 'Intensiv-Mix (~8–10 Min.)'
            : 'Standard-Mix (~5–7 Min.)';
        duePlans.push({
          id: 'cog_daily',
          name: '🧩 Kognitiv-Training',
          label: '🧩 Kognitiv-Training',
          pct: 0,
          nextExText: cogDur,
          isFixedToday: weekday < (cogAp.pw || 5),
          isMind: true,
          action: 'open_cognitive_plan',
          targetId: 'cog_daily',
          planId: '',
          kind: 'cognitive'
        });
      }
    }

    // Open weekly summary (for weekly goal notifications) + check if any weekly unit was completed today
    const openWeeklyItems = [];
    let doneWeeklyToday = false;
    for (const p of (S.plans || [])) {
      if ((!p.days || !p.days.length) && p.rhythm !== 'every2days') {
        const pw = Number(p.pw) || 1;
        const dw = typeof weekDone === 'function' ? weekDone(p) : 0;
        const pctToday = isToday ? planPct(p, key) : 0;
        if (isToday && pctToday >= 100) doneWeeklyToday = true;
        if (dw < pw && (!isToday || pctToday < 100)) openWeeklyItems.push(`${p.name} ${dw}/${pw}`);
      }
    }
    for (const h of (S.habits || [])) {
      const norm = typeof normalizeHabitMode === 'function' ? normalizeHabitMode(h) : h.mode;
      if (norm === 'weekly' || norm === 'week') {
        const tw = Number(h.weeklyTarget) || 3;
        const dw = countHabitDoneThisWeek(h);
        const doneOnDay = typeof habitCountOn === 'function'
          ? habitCountOn(key, h.id)
          : (S.habitLog?.[key]?.[h.id] ? 1 : 0);
        if (isToday && doneOnDay > 0) doneWeeklyToday = true;
        if (dw < tw && (!isToday || doneOnDay <= 0)) openWeeklyItems.push(`${h.name} ${dw}/${tw}`);
      }
    }

    return { dueHabits, duePlans, openWeeklyItems, doneWeeklyToday };
  };

  // --- 1A. 4x2 MIND WIDGET PAYLOAD ---
  window.v3BuildMindWidgetPayload = function () {
    const todayStr = iso();
    const weekday = wd(new Date());
    const activeMindIds = Object.keys(S.mindState?.activePlanProgress || {});

    let openHabitDrillDueToday = null;
    let openHabitDrillAny = null;
    for (const pid of activeMindIds) {
      const prog = S.mindState.activePlanProgress[pid];
      const mp = (DB.MIND_PLANS || []).find(p => p.id === pid);
      if (!prog || !mp || typeof DB.getPlanDrillAndReminderStatus !== 'function') continue;

      const daysSinceStart = Math.max(0, Math.floor((Date.now() - new Date(prog.startedAt).getTime()) / 86400000));
      const status = DB.getPlanDrillAndReminderStatus(pid, daysSinceStart, (prog.completedDays || []).length);
      const doneToday = prog.lastCompletedDate === todayStr;

      if (!doneToday && status.drillForToday) {
        const candidate = {
          planId: mp.id,
          planTitle: mp.title,
          drillId: status.drillForToday.id,
          drillTitle: status.drillForToday.title,
          durationMinutes: status.drillForToday.durationMinutes || 3
        };
        if (status.isReminderDueToday && !openHabitDrillDueToday) {
          openHabitDrillDueToday = candidate;
        } else if (!openHabitDrillAny) {
          openHabitDrillAny = candidate;
        }
      }
    }

    const mindPlans = (S.plans || []).filter(isMindPlan);
    const openMindToday = mindPlans.filter(p =>
      Array.isArray(p.days) && p.days.includes(weekday) && planPct(p, todayStr) < 100
    );
    const openMindWeek = mindPlans.filter(p =>
      (!Array.isArray(p.days) || !p.days.length) &&
      typeof weekDone === 'function' &&
      weekDone(p) < (p.pw || 1)
    );

    const modules = DB.ALL_MIND_MODULES || [];
    const latestEval = S.mindState?.evaluations?.[0];
    const driverInfo = DB.STRESS_DRIVER_INFO || {};
    const offsetVal = Number(S.mindState?.impulseOffset) || 0;
    const dayIndex = Math.floor(Date.now() / 86400000) + offsetVal;

    const driverEntries = Object.values(driverInfo).filter(d => d && d.permissionThought);
    const fallbackThoughts = [
      'Ich darf gute 80 % leisten, klare Grenzen setzen und im Hier und Jetzt handeln.',
      'Fortschritt entsteht durch Dranbleiben in Graustufen – nicht durch Perfektion.',
      'Ein Gedanke ist nur ein Vorschlag meines Gehirns, keine Tatsache.',
      'Ich muss heute nicht alles lösen – nur den nächsten machbaren Schritt.'
    ];
    const thoughtPool = driverEntries.length
      ? driverEntries.map(d => d.permissionThought)
      : fallbackThoughts;

    let driverName = '';
    let permissionThought = thoughtPool[Math.abs(dayIndex) % thoughtPool.length];
    if (latestEval?.dominantDrivers?.[0] && driverInfo[latestEval.dominantDrivers[0]]) {
      driverName = driverInfo[latestEval.dominantDrivers[0]].name;
      if (offsetVal === 0) {
        permissionThought = driverInfo[latestEval.dominantDrivers[0]].permissionThought;
      }
    }

    const mod = modules.length ? modules[Math.abs(dayIndex) % modules.length] : null;
    const reflectionQuestion = mod?.compactCard?.reflectionQuestion || 'Welcher eine Schritt bringt mir heute am meisten Ruhe und Klarheit?';

    const impulses = [{
      permissionThought,
      reflectionQuestion,
      moduleTitle: driverName ? driverName : (mod?.title || 'Mind-Impuls')
    }];
    const maxImpulses = 10;
    const sourceCount = Math.max(modules.length, thoughtPool.length);
    for (let i = 1; i <= sourceCount && impulses.length < maxImpulses; i++) {
      const mItem = modules.length ? modules[Math.abs(dayIndex + i) % modules.length] : null;
      const pText = thoughtPool[Math.abs(dayIndex + i) % thoughtPool.length] || permissionThought;
      const rText = mItem?.compactCard?.reflectionQuestion || reflectionQuestion;
      if (!impulses.some(x => x.permissionThought === pText && x.reflectionQuestion === rText)) {
        impulses.push({
          permissionThought: pText,
          reflectionQuestion: rText,
          moduleTitle: mItem?.title || 'Mind-Impuls'
        });
      }
    }

    let statusLine = '✓ Mind heute erledigt · Quick-Check öffnen';
    let hasOpenReminder = false;
    let tapAction = 'quick_check';
    let targetId = '';
    let planId = '';

    if (openHabitDrillDueToday) {
      hasOpenReminder = true;
      statusLine = `🧠 Heute: ${openHabitDrillDueToday.drillTitle} (${openHabitDrillDueToday.durationMinutes} Min.)`;
      tapAction = 'open_mind_drill';
      targetId = openHabitDrillDueToday.drillId;
      planId = openHabitDrillDueToday.planId;
    } else if (openMindToday.length > 0) {
      hasOpenReminder = true;
      const p = openMindToday[0];
      statusLine = `🧠 Heute: ${p.name} (${Math.round(planPct(p, todayStr))}%)`;
      tapAction = 'open_mind_plan';
      targetId = p.id;
      planId = p.id;
    } else if (openMindWeek.length > 0) {
      hasOpenReminder = true;
      const p = openMindWeek[0];
      statusLine = `🧠 Woche: ${p.name} (${weekDone(p)}/${p.pw || 1})`;
      tapAction = 'open_mind_plan';
      targetId = p.id;
      planId = p.id;
    } else if (openHabitDrillAny) {
      hasOpenReminder = true;
      statusLine = `🧠 Offen: ${openHabitDrillAny.drillTitle} (${openHabitDrillAny.durationMinutes} Min.)`;
      tapAction = 'open_mind_drill';
      targetId = openHabitDrillAny.drillId;
      planId = openHabitDrillAny.planId;
    }

    return {
      appName: 'BOND · Mind',
      updatedAt: new Date().toISOString(),
      date: todayStr,
      statusLine,
      hasOpenReminder,
      driverName,
      permissionThought,
      reflectionQuestion,
      impulses,
      tapAction,
      targetId,
      planId
    };
  };

  window.v3BuildBondWidgetPayload = window.v3BuildMindWidgetPayload;

  // --- 1B. 4x2 / 4x1 BODY WIDGET PAYLOAD (OHNE MIND-INHALTE, KEINE HEUTE ERLEDIGTEN WOCHENZIELE) ---
  window.v3BuildBodyWidgetPayload = function () {
    const todayStr = iso();
    const weekday = wd(new Date());
    const isEn = S.lang === 'en';
    const dueItems = [];

    const bodyPlans = (S.plans || []).filter(p => !isMindPlan(p));
    // 1. Fixed-day & every2days Body plans due today
    bodyPlans.forEach(p => {
      const pct = Math.round(planPct(p, todayStr));
      if (pct >= 100) return;
      const isDueToday = p.rhythm === 'every2days'
        ? (typeof window.v3IsPlanDueOnDate === 'function' ? window.v3IsPlanDueOnDate(p, todayStr) : true)
        : (Array.isArray(p.days) && p.days.length > 0 && p.days.includes(weekday));
      if (isDueToday) {
        dueItems.push({
          text: pct > 0 ? `⏳ ${p.name} · ${pct}%` : `▶ ${p.name}`,
          action: pct > 0 ? 'resume_workout_player' : 'start_body_plan_direct',
          targetId: p.id
        });
      }
    });

    // 2. Scheduled Outdoor Performance Plan session due today
    ['run', 'cycle'].forEach(sportId => {
      const op = S.outdoorPerfPlans?.[sportId];
      if (!op || !Array.isArray(op.weeks)) return;
      const doneKeys = op.completedKeys || {};
      for (const w of op.weeks) {
        for (const r of (w.runs || [])) {
          if (r.date === todayStr && !doneKeys[r.key]) {
            const cleanTitle = String(r.title || (sportId === 'cycle' ? 'Rad-Einheit' : 'Lauf-Einheit')).replace(/^[^\wÄÖÜäöüß]+\s*/, '');
            dueItems.push({
              text: `${sportId === 'cycle' ? '🚴' : '🏃'} ${cleanTitle} · ${r.km} km`,
              action: 'open_outdoor_plan',
              targetId: sportId
            });
          }
        }
      }
    });

    // 3. Fixed-day / daily Habits due today not yet logged today
    (S.habits || []).forEach(h => {
      if (!h) return;
      const norm = typeof normalizeHabitMode === 'function' ? normalizeHabitMode(h) : h.mode;
      if (norm === 'days' || h.mode === 'daily') {
        const hasDays = Array.isArray(h.targetDays) && h.targetDays.length > 0;
        const dueDay = h.mode === 'daily' || !hasDays || h.targetDays.includes(weekday);
        if (!dueDay) return;
        const cnt = typeof habitCountOn === 'function' ? habitCountOn(todayStr, h.id) : (S.habitLog?.[todayStr]?.[h.id] ? 1 : 0);
        if (cnt <= 0) {
          dueItems.push({
            text: `🎯 ${h.name}`,
            action: 'open_body_activities',
            targetId: h.id
          });
        }
      }
    });

    // 4. Flexible weekly Body plans — only if NOT already completed today
    bodyPlans.forEach(p => {
      const hasFixed = Array.isArray(p.days) && p.days.length > 0;
      if (hasFixed || p.rhythm === 'every2days') return;
      const pct = Math.round(planPct(p, todayStr));
      if (pct >= 100) return;
      const pw = Number(p.pw) || 1;
      const dw = typeof weekDone === 'function' ? weekDone(p) : 0;
      if (dw < pw) {
        dueItems.push({
          text: `📅 ${p.name} · ${dw}/${pw}`,
          action: pct > 0 ? 'resume_workout_player' : 'start_body_plan_direct',
          targetId: p.id
        });
      }
    });

    // 5. Flexible weekly Habits — only if NOT already done today
    (S.habits || []).forEach(h => {
      if (!h) return;
      const norm = typeof normalizeHabitMode === 'function' ? normalizeHabitMode(h) : h.mode;
      if (norm === 'weekly' || norm === 'week') {
        const tw = Number(h.weeklyTarget) || 3;
        const dw = countHabitDoneThisWeek(h);
        const cntToday = typeof habitCountOn === 'function' ? habitCountOn(todayStr, h.id) : (S.habitLog?.[todayStr]?.[h.id] ? 1 : 0);
        if (dw < tw && cntToday <= 0) {
          dueItems.push({
            text: `📅 ${h.name} · ${dw}/${tw}`,
            action: 'open_body_activities',
            targetId: h.id
          });
        }
      }
    });

    let statusLine = isEn ? '✓ Nothing else due today' : '✓ Heute nichts mehr fällig';
    let statusLine2 = '';
    let hasOpenBody = false;
    let tapAction = 'open_home';
    let targetId = '';

    if (dueItems.length > 0) {
      hasOpenBody = true;
      statusLine = dueItems[0].text;
      tapAction = dueItems[0].action;
      targetId = dueItems[0].targetId || '';
      if (dueItems.length > 1) {
        statusLine2 = dueItems[1].text + (dueItems.length > 2 ? ` +${dueItems.length - 2}` : '');
      }
    }

    const prot = typeof window.v3ComputeProtectedDashboardStats === 'function'
      ? window.v3ComputeProtectedDashboardStats()
      : null;
    const baseSt = typeof stats === 'function' ? stats() : { run: 0, best: 0, total: 0 };
    const run = prot ? prot.run : (baseSt.run || 0);
    const best = prot ? prot.best : (baseSt.best || 0);
    const total = baseSt.total || 0;

    let motivationLine = isEn ? '💪 Start your streak today!' : '💪 Starte heute deine Trainingsserie!';
    if (run > 0) {
      motivationLine = isEn
        ? `🔥 ${run}d streak · 🏆 ${best} · ✅ ${total}`
        : `🔥 ${run} Tage Serie · 🏆 ${best} · ✅ ${total} Trainings`;
    } else if (total > 0) {
      motivationLine = isEn
        ? `✅ ${total} workouts · 🏆 Best ${best}`
        : `✅ ${total} Trainings · 🏆 Rekord ${best}`;
    }

    return {
      title: '💪 BOND · Body',
      statusLine,
      statusLine2,
      dueCount: dueItems.length,
      motivationLine,
      hasOpenBody,
      tapAction,
      targetId
    };
  };

  let lastIdleStatusDigest = '';
  let scheduleNotifTimer = 0;

  window.v3SyncOngoingNotification = function () {
    const bridge = window.AndroidBridge;
    if (!bridge || typeof bridge.updateActiveStatusNotification !== 'function') return;

    const todayKey = iso();
    const isEn = S.lang === 'en';

    // 1. Aktives Workout im Workout-Player oder Halte-/Phasen-Timer
    const activeW = typeof window.v3GetActiveWorkoutNotificationState === 'function'
      ? window.v3GetActiveWorkoutNotificationState()
      : null;
    if (activeW) {
      const elapsedSec = Math.max(0, Math.floor((Date.now() - (activeW.startedAtMs || Date.now())) / 1000));
      let title = '';
      let body = '';
      if (activeW.kind === 'phase') {
        title = activeW.running
          ? `⏱️ ${activeW.planName} · ${activeW.exName}`
          : `⏸️ ${activeW.planName} · ${activeW.exName}`;
        body = `${activeW.phaseLabel || (isEn ? 'Hold timer' : 'Halte-Timer')} (${activeW.remSec}s) · ${isEn ? 'Tap to return' : 'Tippen zum Zurückspringen'}`;
      } else {
        const wt = +activeW.curKg > 0 ? ` · ${activeW.curKg} kg` : '';
        if (activeW.state === 'rest') {
          title = `⏳ ${activeW.planName} · ${isEn ? 'Rest' : 'Satzpause'} (${activeW.doneSteps}/${activeW.totalSteps})`;
          body = `${isEn ? 'Next up' : 'Als Nächstes'}: ${activeW.exName} · ${isEn ? 'Set' : 'Satz'} ${activeW.setNum}/${activeW.totalSets} (${activeW.curReps} ${activeW.unit}${wt})`;
        } else {
          title = `🏋️ ${activeW.planName} · ${activeW.exName} (${activeW.doneSteps}/${activeW.totalSteps})`;
          body = `${isEn ? 'Current' : 'Jetzt dran'}: ${isEn ? 'Set' : 'Satz'} ${activeW.setNum}/${activeW.totalSets} (${activeW.curReps} ${activeW.unit}${wt}) · ${isEn ? 'Tap to resume' : 'Tippen zum Fortsetzen'}`;
        }
      }
      lastIdleStatusDigest = '';
      try {
        bridge.updateActiveStatusNotification(JSON.stringify({
          title,
          body,
          subText: isEn ? 'Active workout' : 'Training läuft',
          action: 'resume_workout_player',
          targetId: activeW.planId || '',
          planId: activeW.planId || '',
          ongoing: true,
          useChronometer: activeW.kind === 'phase' ? !!activeW.running : true,
          elapsedSec
        }));
      } catch (_) {}
      return;
    }

    // 2. Aktives Kognitiv-Training
    const activeCog = typeof window.v3GetActiveCognitiveSession === 'function'
      ? window.v3GetActiveCognitiveSession()
      : null;
    if (activeCog) {
      const elapsedSec = Math.max(0, Math.floor((Date.now() - (activeCog.startedAtMs || Date.now())) / 1000));
      lastIdleStatusDigest = '';
      try {
        bridge.updateActiveStatusNotification(JSON.stringify({
          title: `🧩 ${activeCog.drillName} (${activeCog.stepNum}/${activeCog.totalSteps})`,
          body: `${activeCog.planTitle} · ${isEn ? 'Tap to jump back in' : 'Tippen, um direkt weiterzumachen'}`,
          subText: isEn ? 'Cognitive session active' : 'Kognitiv-Training aktiv',
          action: 'resume_cognitive_live',
          targetId: '',
          planId: '',
          ongoing: true,
          useChronometer: true,
          elapsedSec
        }));
      } catch (_) {}
      return;
    }

    // Offene Tagesziele / angefangene Pläne in der Statusleiste nur bei aktiviertem Opt-In anzeigen
    if (!S.v27?.notifications?.liveStatus) {
      lastIdleStatusDigest = '';
      try { bridge.cancelActiveStatusNotification(); } catch (_) {}
      return;
    }

    // 3. Begonnener, aber noch nicht abgeschlossener Trainingsplan von heute (0 < pct < 100)
    const startedPlan = (S.plans || []).find(p => {
      const pc = planPct(p, todayKey);
      return pc > 0 && pc < 100;
    });
    if (startedPlan) {
      const pc = planPct(startedPlan, todayKey);
      const info = findNextOpenExerciseInfo(startedPlan, todayKey);
      const startedAtMs = S.ui?.activePlanSession?.[startedPlan.id]?.dt === todayKey
        ? S.ui.activePlanSession[startedPlan.id].startedAtMs
        : null;
      const elapsedSec = startedAtMs ? Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)) : 0;
      const elapsedMin = Math.max(1, Math.round(elapsedSec / 60));
      const title = `🏋️ ${startedPlan.name} ${isEn ? 'open' : 'offen'} (${pc}%)`;
      const body = `${isEn ? 'Next' : 'Nächste Übung'}: ${info.nextExText || startedPlan.name}${startedAtMs ? ` · ${isEn ? `started ${elapsedMin}m ago` : `vor ${elapsedMin} Min. gestartet`}` : ''} · ${isEn ? 'Tap to continue' : 'Tippen zum Weitermachen'}`;
      lastIdleStatusDigest = '';
      try {
        bridge.updateActiveStatusNotification(JSON.stringify({
          title,
          body,
          subText: `${info.doneSets}/${info.totalSets} ${isEn ? 'sets' : 'Sätze'}`,
          action: isMindPlan(startedPlan) ? 'open_mind_plan' : 'resume_workout_player',
          targetId: startedPlan.id,
          planId: startedPlan.id,
          ongoing: true,
          useChronometer: !!startedAtMs,
          elapsedSec
        }));
      } catch (_) {}
      return;
    }

    // 4. Heutige fest fällige offene Pläne / Outdoor-Einheit / Aktivitäten (noch nicht gestartet)
    const outdoorLive = typeof window.v3IsOutdoorTrackingLive === 'function' && window.v3IsOutdoorTrackingLive();
    if (outdoorLive) {
      // Native OutdoorTrackingService already displays live notification 4201 — avoid duplicate tray entry
      lastIdleStatusDigest = '';
      try { bridge.cancelActiveStatusNotification(); } catch (_) {}
      return;
    }

    const due = window.v3GetDueItemsForDate(new Date());
    const duePlansToday = due.duePlans.filter(p => p.isFixedToday);
    const dueHabitsToday = due.dueHabits;

    if (!duePlansToday.length && !dueHabitsToday.length) {
      lastIdleStatusDigest = '';
      try { bridge.cancelActiveStatusNotification(); } catch (_) {}
      return;
    }

    let title = '';
    let body = '';
    let action = 'open_home';
    let targetId = '';
    let planId = '';

    if (duePlansToday.length > 0) {
      const firstP = duePlansToday[0];
      title = duePlansToday.length > 1
        ? `${isEn ? 'Due today' : 'Heute fällig'}: ${firstP.name} +${duePlansToday.length - 1}`
        : `${isEn ? 'Due today' : 'Heute fällig'}: ${firstP.name}`;
      const parts = [];
      if (firstP.nextExText) parts.push(firstP.nextExText);
      if (duePlansToday.length > 1) {
        parts.push(duePlansToday.slice(1, 3).map(x => x.name).join(', '));
      }
      if (dueHabitsToday.length > 0) {
        const hNames = dueHabitsToday.slice(0, 3).map(h => h.name).join(', ') + (dueHabitsToday.length > 3 ? ` +${dueHabitsToday.length - 3}` : '');
        parts.push(hNames);
      }
      body = parts.join(' · ') || (isEn ? 'Tap to start' : 'Tippen zum Starten');
      if (duePlansToday.length === 1 && !firstP.isMind && firstP.kind === 'plan') {
        action = 'start_body_plan_direct';
      } else {
        action = firstP.action || 'open_home';
      }
      targetId = firstP.targetId || '';
      planId = firstP.planId || '';
    } else {
      const hNames = dueHabitsToday.slice(0, 4).map(h => h.name).join(', ') + (dueHabitsToday.length > 4 ? ` +${dueHabitsToday.length - 4}` : '');
      title = dueHabitsToday.length === 1
        ? `${isEn ? 'Due today' : 'Heute fällig'}: ${dueHabitsToday[0].name}`
        : `${dueHabitsToday.length} ${isEn ? 'activities due today' : 'Aktivitäten fällig'}`;
      body = hNames;
      action = 'open_body_activities';
      targetId = dueHabitsToday[0]?.id || '';
    }

    const digest = `${todayKey}|${title}|${body}`;
    if (digest === lastIdleStatusDigest) return;
    lastIdleStatusDigest = digest;

    try {
      bridge.updateActiveStatusNotification(JSON.stringify({
        title,
        body,
        subText: isEn ? 'Today’s schedule' : 'Tagesziel',
        action,
        targetId,
        planId,
        ongoing: false,
        useChronometer: false,
        elapsedSec: -1
      }));
    } catch (_) {}
  };

  // --- 2. SYNCHRONISATION MIT LOCALSTORAGE & NATIVER ANDROID-BRIDGE ---
  window.v3SyncBondWidget = function () {
    const mindPayload = window.v3BuildMindWidgetPayload();
    const bodyPayload = window.v3BuildBodyWidgetPayload();
    const mindJson = JSON.stringify(mindPayload);

    try {
      localStorage.setItem(WIDGET_PAYLOAD_KEY, mindJson);
      localStorage.setItem(BODY_WIDGET_PAYLOAD_KEY, JSON.stringify(bodyPayload));
    } catch (_) {}

    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.updateBondFocusWidget === 'function') {
        window.AndroidBridge.updateBondFocusWidget(mindJson);
      } else if (window.AndroidBridge && typeof window.AndroidBridge.syncWidgets === 'function') {
        window.AndroidBridge.syncWidgets(mindJson);
      }
      if (window.AndroidBridge && typeof window.AndroidBridge.sync === 'function') {
        window.AndroidBridge.sync(JSON.stringify({
          plan: bodyPayload.title,
          next: bodyPayload.statusLine,
          next2: bodyPayload.statusLine2 || '',
          bodyStats: bodyPayload.motivationLine,
          bodyAction: bodyPayload.tapAction,
          bodyTargetId: bodyPayload.targetId,
          habits: S.habits || [],
          palette: S.palette || 'petrol',
          supporterUnlocked: !!S.supporterUnlocked
        }));
      }
    } catch (e) {
      console.warn('Bond Widget Bridge Hinweis:', e);
    }

    try { window.v3SyncOngoingNotification(); } catch (_) {}
    clearTimeout(scheduleNotifTimer);
    scheduleNotifTimer = setTimeout(() => {
      if (typeof v27ScheduleNotifications === 'function') v27ScheduleNotifications();
    }, 1800);

    return mindPayload;
  };

  if (typeof window.syncWidgets === 'function') {
    const _origSyncWidgets = window.syncWidgets;
    window.syncWidgets = function () {
      _origSyncWidgets();
      window.v3SyncBondWidget();
    };
  }

  const _origSaveWidget = save;
  save = function () {
    _origSaveWidget();
    window.v3SyncBondWidget();
  };

  // --- 3. DEEP-LINK ROUTER BEIM ÖFFNEN ÜBER DIE ANDROID-WIDGETS & NOTIFICATIONS ---
  function routeDeepLink(action, targetId, planId) {
    if (!action) return;
    setTimeout(() => {
      if (action === 'open_outdoor_live') {
        if (typeof window.v3OutdoorResumeActiveOrDraft === 'function') window.v3OutdoorResumeActiveOrDraft();
        else if (typeof go === 'function') go('today');
      } else if (action === 'open_outdoor_plan') {
        if (typeof go === 'function') go('body');
        setTimeout(() => {
          S.ui = S.ui || {};
          if (targetId) S.ui.outdoorSport = targetId;
          if (typeof window.v3OpenOutdoorHub === 'function') window.v3OpenOutdoorHub();
          else if (typeof go === 'function') {
            go('today');
            setTimeout(() => {
              const el = document.querySelector(`[data-card="home_outdoor_plan_${targetId || 'run'}"]`) ||
                         document.querySelector('[data-card^="home_outdoor_plan_"]');
              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 120);
          }
        }, 120);
      } else if (action === 'start_body_plan_direct' && targetId) {
        S.ui = S.ui || {};
        S.ui['planCol_' + targetId] = false;
        if (typeof go === 'function') go('today');
        setTimeout(() => {
          if (typeof window.v3ResumeOrOpenPlayer === 'function') window.v3ResumeOrOpenPlayer(targetId);
          else if (typeof window.v3OpenPlayer === 'function') window.v3OpenPlayer(targetId);
          else document.querySelector(`[data-plan-id="${targetId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 140);
      } else if (action === 'resume_workout_player' && targetId) {
        if (typeof go === 'function') go('today');
        setTimeout(() => {
          if (typeof window.v3ResumeOrOpenPlayer === 'function') window.v3ResumeOrOpenPlayer(targetId);
          else if (typeof window.v3OpenPlayer === 'function') window.v3OpenPlayer(targetId);
        }, 120);
      } else if (action === 'resume_cognitive_live') {
        const cogOv = document.getElementById('v3CogOverlay');
        if (cogOv) cogOv.style.display = 'flex';
        else if (typeof window.v3CogStartActivePlan === 'function') window.v3CogStartActivePlan();
        else if (typeof go === 'function') go('today');
      } else if (action === 'open_cognitive_plan') {
        if (typeof go === 'function') go('today');
        if (typeof window.v3CogStartActivePlan === 'function') {
          setTimeout(() => window.v3CogStartActivePlan(), 140);
        }
      } else if (action === 'open_cognitive_short') {
        if (typeof go === 'function') go('today');
        setTimeout(() => {
          if (typeof window.v3CogStartMode === 'function') window.v3CogStartMode('mix', 'short');
          else if (typeof go === 'function') go('mind');
        }, 140);
      } else if (action === 'open_breath_quick') {
        if (typeof go === 'function') go('today');
        setTimeout(() => {
          if (typeof window.v27StartBreathQuick === 'function') window.v27StartBreathQuick();
          else if (typeof go === 'function') go('mind');
        }, 140);
      } else if ((action === 'open_mind_drill' || action === 'open_drill') && targetId && typeof window.v3OpenMindDrill === 'function') {
        window.v3OpenMindDrill(targetId);
      } else if (action === 'open_mind_plan' && targetId) {
        S.ui = S.ui || {};
        S.ui['planCol_' + targetId] = false;
        if (typeof go === 'function') go('today');
        if (typeof window.v3OpenPlayer === 'function') {
          setTimeout(() => window.v3OpenPlayer(targetId), 120);
        }
      } else if (action === 'quick_check' && typeof window.v3OpenQuickCheckModal === 'function') {
        window.v3OpenQuickCheckModal();
      } else if (action === 'open_mind_reflection') {
        if (typeof go === 'function') go('mind');
        setTimeout(() => {
          const reflQ = targetId || 'Welcher eine Schritt bringt mir heute am meisten Ruhe und Klarheit?';
          const mantraTxt = planId || '';
          window._v3WidgetMindReflCtx = { reflectionQuestion: reflQ, mantra: mantraTxt };
          if (typeof v27Modal === 'function') {
            v27Modal(`
              <h2 style="margin-bottom:6px">📓 Mind-Notiz</h2>
              ${mantraTxt ? `<div class="v3-mind-quote" style="margin-bottom:8px">„${esc(mantraTxt)}“</div>` : ''}
              <p style="font-size:13.5px;margin:0 0 8px"><b>Reflexion:</b> ${esc(reflQ)}</p>
              <textarea id="v3WidgetMindReflInput" rows="4" placeholder="Schreibe deinen Gedanken direkt hier rein..."></textarea>
              <div class="r" style="gap:8px;margin-top:10px">
                <button type="button" class="b" style="flex:1" onclick="v3SaveWidgetMindReflection()">📓 Ins Mental-Logbuch speichern</button>
                <button type="button" class="chip" onclick="v27CloseModal()">Schließen</button>
              </div>
            `, false);
            setTimeout(() => document.getElementById('v3WidgetMindReflInput')?.focus(), 120);
          }
        }, 140);
      } else if (action === 'open_body_plan' && targetId) {
        S.ui = S.ui || {};
        S.ui['planCol_' + targetId] = false;
        if (typeof go === 'function') go('today');
        setTimeout(() => {
          document.querySelector(`[data-plan-id="${targetId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else if (action === 'open_body_activities') {
        if (typeof go === 'function') go('today');
        setTimeout(() => {
          document.querySelector('[data-card="home_habits"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } else if (action === 'open_focus_dashboard') {
        S.ui = S.ui || {};
        S.ui.d282DashOpen = S.ui.d282DashOpen || {};
        S.ui.d282DashOpen.focusGuard = true;
        if (typeof go === 'function') go('hist');
        setTimeout(() => {
          document.querySelector('[data-card="dash_focus_guard"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 160);
      } else if (action === 'focus_unlock_cognitive') {
        if (typeof go === 'function') go('mind');
        setTimeout(() => {
          if (typeof window.v3FocusStartCognitiveUnlock === 'function') window.v3FocusStartCognitiveUnlock();
        }, 160);
      } else if (action === 'focus_unlock_mind') {
        if (typeof go === 'function') go('mind');
        setTimeout(() => {
          if (typeof window.v3FocusStartMindUnlock === 'function') window.v3FocusStartMindUnlock();
        }, 160);
      } else if (action === 'focus_unlock_body') {
        if (typeof go === 'function') go('today');
        setTimeout(() => {
          if (typeof window.v3FocusStartBodyUnlock === 'function') window.v3FocusStartBodyUnlock();
        }, 160);
      } else if (action === 'open_home' && typeof go === 'function') {
        go('today');
      }
    }, 220);
  }

  window.v3SaveWidgetMindReflection = function () {
    const inp = document.getElementById('v3WidgetMindReflInput');
    const text = (inp?.value || '').trim();
    if (!text) {
      if (typeof toast === 'function') toast('Bitte einen kurzen Gedanken eingeben');
      return;
    }
    const ctx = window._v3WidgetMindReflCtx || {};
    S.mindJournal = Array.isArray(S.mindJournal) ? S.mindJournal : [];
    S.mindJournal.push({
      id: 'mj_w_' + Date.now(),
      exId: 'widget_reflection',
      name: 'Mind-Widget Notiz',
      cat: 'Mentales Training',
      at: new Date().toISOString(),
      trigger: ctx.reflectionQuestion || '',
      check: ctx.mantra || '',
      reframe: text
    });
    if (typeof save === 'function') save();
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof toast === 'function') toast('📓 Reflexion im Mental-Logbuch gespeichert!');
    if (typeof render === 'function') render();
  };

  window.v3ConsumeWidgetDeepLink = function () {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.consumeWidgetDeepLink === 'function') {
        const raw = window.AndroidBridge.consumeWidgetDeepLink();
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.action) {
            routeDeepLink(parsed.action, parsed.targetId || '', parsed.planId || '');
            return;
          }
        }
      }
      const params = new URLSearchParams(window.location.search || '');
      const action = params.get('bondWidgetAction') || localStorage.getItem('bond_pending_widget_action');
      const targetId = params.get('targetId') || localStorage.getItem('bond_pending_widget_target') || '';
      if (!action) return;

      localStorage.removeItem('bond_pending_widget_action');
      localStorage.removeItem('bond_pending_widget_target');

      if (params.has('bondWidgetAction')) {
        params.delete('bondWidgetAction');
        params.delete('targetId');
        const cleanUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
        window.history.replaceState({}, '', cleanUrl);
      }

      routeDeepLink(action, targetId);
    } catch (_) {}
  };

  window.addEventListener('focus', () => {
    window.v3ConsumeWidgetDeepLink();
    if (typeof window.v3SyncOngoingNotification === 'function') window.v3SyncOngoingNotification();
  });

  try {
    const ln = window.Capacitor?.Plugins?.LocalNotifications;
    if (ln && typeof ln.addListener === 'function') {
      ln.addListener('localNotificationActionPerformed', ev => {
        const extra = ev?.notification?.extra || {};
        if (extra.bondWidgetAction) {
          routeDeepLink(extra.bondWidgetAction, extra.targetId || '', extra.planId || '');
        }
      });
    }
  } catch (_) {}

  setInterval(() => {
    if (window.WP?.active || document.getElementById('v3CogOverlay')) {
      if (typeof window.v3SyncOngoingNotification === 'function') window.v3SyncOngoingNotification();
    }
  }, 30000);

  // --- 4. LIVE-VORSCHAU IM EINSTELLUNGSPUNKT „NATIVE ANDROID WIDGETS“ ---
  const _prevVSetWidget = vSet;
  vSet = function () {
    const html = _prevVSetWidget();
    const tpl = document.createElement('template');
    tpl.innerHTML = html;

    const widgetCard = [...tpl.content.querySelectorAll('.c')].find(c =>
      /Native Android Widgets/i.test(c.querySelector('h3, summary')?.textContent || '')
    );

    if (widgetCard) {
      const body = widgetCard.querySelector('details > div') || widgetCard;
      const mindP = window.v3BuildMindWidgetPayload();
      const bodyP = window.v3BuildBodyWidgetPayload();
      const previewBox = document.createElement('div');
      previewBox.style.cssText = 'margin-top:10px;display:flex;flex-direction:column;gap:10px';
      previewBox.innerHTML = `
        <div style="padding:12px;border-radius:14px;border:1.5px solid var(--ac);background:var(--bg)">
          <div class="r" style="justify-content:space-between;margin-bottom:6px">
            <small style="font-weight:700;color:var(--ac)">💪 Vorschau: Body Widget (4×2)</small>
            <button type="button" class="chip" style="padding:3px 8px;font-size:11px" onclick="v3SyncBondWidget();toast('Widget-Daten synchronisiert')">↻ Sync</button>
          </div>
          <div style="font-size:13px;font-weight:600;margin-bottom:4px">${esc(bodyP.statusLine)}</div>
          <div class="mu" style="font-size:12px">${esc(bodyP.motivationLine)}</div>
        </div>
        <div style="padding:12px;border-radius:14px;border:1.5px solid var(--mc);background:var(--bg)">
          <div class="r" style="justify-content:space-between;margin-bottom:6px">
            <small style="font-weight:700;color:var(--mc)">🧠 Vorschau: Mind Widget (4×2)</small>
          </div>
          <div style="font-size:12px;font-weight:700;color:${mindP.hasOpenReminder ? 'var(--mc)' : 'var(--ok)'};margin-bottom:4px">
            ${esc(mindP.statusLine)}
          </div>
          <div style="font-size:13px;font-weight:600;margin-bottom:4px">„${esc(mindP.permissionThought)}“</div>
          <div class="mu" style="font-size:12px">Reflexion: ${esc(mindP.reflectionQuestion)}</div>
        </div>
      `;
      body.appendChild(previewBox);
    }

    return tpl.innerHTML;
  };

  window.v3SyncBondWidget();
  window.v3ConsumeWidgetDeepLink();
})();
