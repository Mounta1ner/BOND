/* BOND (v3.1) - Unified Backup, Export, Sharing & Smartphone Handover Hub (Additive, preserves legacy functions) */
(function () {
  'use strict';

  const FINANCE_TYPES_KEY = 'meintraining-finance-types-v1';
  const ADMIN_STORAGE_KEY = 'mt_admin_catalog_overrides_v1';
  const ADMIN_MIND_KEY = 'mt_admin_mind_overrides_v1';
  const VOICE_ENABLED_KEY = 'bond_voice_enabled';
  const REMOTE_URL_KEY = 'mt_remote_data_url';

  let pendingImportPkg = null;

  function isEn() {
    return typeof S !== 'undefined' && S && S.lang === 'en';
  }

  function t(de, en) {
    return isEn() ? en : de;
  }

  function safeEsc(val) {
    if (typeof esc === 'function') return esc(val == null ? '' : String(val));
    return String(val == null ? '' : val).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function deepClone(obj) {
    return obj == null ? obj : JSON.parse(JSON.stringify(obj));
  }

  function todayStamp() {
    if (typeof iso === 'function') return iso();
    return new Date().toISOString().slice(0, 10);
  }

  function encodeBase64Utf8(str) {
    if (typeof TextEncoder === 'function') {
      const bytes = new TextEncoder().encode(str);
      let bin = '';
      for (let i = 0; i < bytes.length; i += 0x8000) {
        bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      }
      return btoa(bin);
    }
    return btoa(unescape(encodeURIComponent(str)));
  }

  function decodeBase64Utf8(b64) {
    const bin = atob(b64);
    if (typeof TextDecoder === 'function') {
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder('utf-8').decode(bytes);
    }
    return decodeURIComponent(escape(bin));
  }

  function encodeShareCode(payloadObj) {
    return encodeBase64Utf8(JSON.stringify(payloadObj));
  }

  function parseInputPayload(rawInput) {
    let text = String(rawInput || '').trim();
    if (!text) throw new Error(t('Keine Daten eingegeben.', 'No data provided.'));
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1).trim();
    if (text.startsWith('BOND1:')) text = text.slice(6).trim();

    if (text.startsWith('{') || text.startsWith('[')) {
      return JSON.parse(text);
    }

    const compact = text.replace(/\s+/g, '');
    const decoded = decodeBase64Utf8(compact);
    return JSON.parse(decoded);
  }

  function readLocalJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (_) {
      return fallback;
    }
  }

  function stripExerciseMedia(list) {
    return (Array.isArray(list) ? list : []).map(item => {
      const copy = deepClone(item);
      delete copy.img;
      delete copy.draw;
      return copy;
    });
  }

  function collectFullExtras() {
    let voiceEnabled = false;
    let remoteDataUrl = '';
    try {
      voiceEnabled = localStorage.getItem(VOICE_ENABLED_KEY) === '1';
      remoteDataUrl = localStorage.getItem(REMOTE_URL_KEY) || '';
    } catch (_) {}
    return {
      financeTypes: readLocalJson(FINANCE_TYPES_KEY, {}),
      adminCatalogOverrides: readLocalJson(ADMIN_STORAGE_KEY, []),
      adminMindOverrides: readLocalJson(ADMIN_MIND_KEY, []),
      voiceEnabled,
      remoteDataUrl
    };
  }

  function buildFullBackupPayload(includeMedia) {
    const stateCopy = deepClone(S || {});
    if (stateCopy.ui && typeof stateCopy.ui === 'object') {
      delete stateCopy.ui.d282Current;
    }
    if (!includeMedia && Array.isArray(stateCopy.custom)) {
      stateCopy.custom = stripExerciseMedia(stateCopy.custom);
    }
    return {
      format: 'bond-backup',
      schemaVersion: 1,
      kind: 'full',
      app: 'BOND',
      exportedAt: new Date().toISOString(),
      includesMedia: !!includeMedia,
      state: stateCopy,
      extras: collectFullExtras()
    };
  }

  function buildSinglePlanPayload(planId, includeMedia) {
    const plan = (S.plans || []).find(p => String(p.id) === String(planId));
    if (!plan) return null;
    const neededIds = new Set((plan.items || []).map(it => String(it.ex)));
    const customList = (S.custom || []).filter(c => neededIds.has(String(c.id)));
    return {
      format: 'bond-backup',
      schemaVersion: 1,
      kind: 'plan',
      exportedAt: new Date().toISOString(),
      includesMedia: !!includeMedia,
      p: deepClone(plan),
      cu: includeMedia ? deepClone(customList) : stripExerciseMedia(customList)
    };
  }

  function buildAllPlansPayload(includeMedia) {
    return {
      format: 'bond-backup',
      schemaVersion: 1,
      kind: 'plans',
      exportedAt: new Date().toISOString(),
      includesMedia: !!includeMedia,
      plans: deepClone(S.plans || []),
      cu: includeMedia ? deepClone(S.custom || []) : stripExerciseMedia(S.custom || [])
    };
  }

  function buildExercisesPayload(includeMedia) {
    return {
      format: 'bond-backup',
      schemaVersion: 1,
      kind: 'exercises',
      exportedAt: new Date().toISOString(),
      includesMedia: !!includeMedia,
      cu: includeMedia ? deepClone(S.custom || []) : stripExerciseMedia(S.custom || [])
    };
  }

  function buildActivitiesPayload() {
    return {
      format: 'bond-backup',
      schemaVersion: 1,
      kind: 'activities',
      exportedAt: new Date().toISOString(),
      habits: deepClone(S.habits || [])
    };
  }

  function buildHistoryPayload(includeMedia) {
    return {
      format: 'bond-backup',
      schemaVersion: 1,
      kind: 'history',
      exportedAt: new Date().toISOString(),
      includesMedia: !!includeMedia,
      log: deepClone(S.log || {}),
      setLog: deepClone(S.setLog || {}),
      workoutFeedback: deepClone(S.workoutFeedback || {}),
      lrLog: deepClone(S.lrLog || {}),
      exerciseHistory: deepClone(S.exerciseHistory || []),
      habitLog: deepClone(S.habitLog || {}),
      activityEvents: deepClone(S.activityEvents || []),
      weights: deepClone(S.weights || []),
      mindState: deepClone(S.mindState || {}),
      mindJournal: deepClone(S.mindJournal || []),
      plans: deepClone(S.plans || []),
      habits: deepClone(S.habits || []),
      cu: includeMedia ? deepClone(S.custom || []) : stripExerciseMedia(S.custom || []),
      outdoorSessions: deepClone(S.outdoorSessions || []),
      outdoorCustomTypes: deepClone(S.outdoorCustomTypes || []),
      outdoorPerfPlans: deepClone(S.outdoorPerfPlans || {}),
      outdoorFavs: deepClone(S.outdoorFavs || []),
      outdoorGpxRoutes: deepClone(S.outdoorGpxRoutes || []),
      runningGoalPlan: S.runningGoalPlan ? deepClone(S.runningGoalPlan) : null,
      height: S.height || null,
      age: S.age || null,
      defaultPlanLevel: S.defaultPlanLevel || null,
      bpmStyle: S.bpmStyle || null,
      fav: deepClone(S.fav || []),
      layout: S.layout ? deepClone(S.layout) : null,
      fitnessRefMode: S.fitnessRefMode || 'standard',
      fitnessAssessment: S.fitnessAssessment ? deepClone(S.fitnessAssessment) : null,
      cognitive: S.cognitive ? deepClone(S.cognitive) : null
    };
  }

  function classifyPackage(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      throw new Error(t('Unbekanntes Sicherungsformat.', 'Unknown backup format.'));
    }

    if (obj.format === 'bond-backup' && obj.kind === 'full' && obj.state && typeof obj.state === 'object') {
      return { kind: 'full', raw: obj };
    }
    if (obj.kind === 'exercises' && Array.isArray(obj.cu)) {
      return { kind: 'exercises', raw: obj };
    }
    if (obj.kind === 'activities' && Array.isArray(obj.habits)) {
      return { kind: 'activities', raw: obj };
    }
    if (
      obj.kind === 'history' ||
      obj.log ||
      obj.setLog ||
      obj.workoutFeedback ||
      obj.habitLog ||
      obj.exerciseHistory ||
      obj.activityEvents ||
      obj.mindState ||
      obj.outdoorSessions
    ) {
      return { kind: 'history', raw: obj };
    }
    if ((obj.kind === 'plan' || (!obj.plans && obj.p)) && obj.p && typeof obj.p === 'object') {
      return { kind: 'plan', raw: obj };
    }
    if ((obj.kind === 'plans' || Array.isArray(obj.plans)) && Array.isArray(obj.plans)) {
      return { kind: 'plans', raw: obj };
    }
    if (Array.isArray(obj.cu)) {
      return { kind: 'exercises', raw: obj };
    }
    if (Array.isArray(obj.habits)) {
      return { kind: 'activities', raw: obj };
    }

    throw new Error(t('Der Code oder die Datei enthält keine gültigen BOND-Daten.', 'The code or file does not contain valid BOND data.'));
  }

  function countMindEntries(mindState, mindJournal) {
    const ms = mindState && typeof mindState === 'object' ? mindState : {};
    const evals = Array.isArray(ms.evaluations) ? ms.evaluations.length : 0;
    const checks = Array.isArray(ms.quickChecks) ? ms.quickChecks.length : 0;
    const activePlans = ms.activePlanProgress && typeof ms.activePlanProgress === 'object'
      ? Object.keys(ms.activePlanProgress).length
      : 0;
    const journal = Array.isArray(mindJournal) ? mindJournal.length : 0;
    return { evals, checks, activePlans, journal, total: evals + checks + activePlans + journal };
  }

  function summarizePackage(pkg) {
    const r = pkg.raw;
    const st = pkg.kind === 'full' ? (r.state || {}) : r;
    const plansCount = pkg.kind === 'plan'
      ? (r.p ? 1 : 0)
      : (Array.isArray(st.plans) ? st.plans.length : 0);
    const customList = pkg.kind === 'full' ? (st.custom || []) : (r.cu || []);
    const customCount = Array.isArray(customList) ? customList.length : 0;
    const mediaCount = Array.isArray(customList)
      ? customList.filter(c => c && (c.img || (Array.isArray(c.draw) && c.draw.some(Boolean)))).length
      : 0;
    const habitsCount = Array.isArray(st.habits) ? st.habits.length : 0;
    const logDays = st.log && typeof st.log === 'object' ? Object.keys(st.log).length : 0;
    const setLogDays = st.setLog && typeof st.setLog === 'object' ? Object.keys(st.setLog).length : 0;
    const exHistCount = Array.isArray(st.exerciseHistory) ? st.exerciseHistory.length : 0;
    const actEventsCount = Array.isArray(st.activityEvents) ? st.activityEvents.length : 0;
    const weightsCount = Array.isArray(st.weights) ? st.weights.length : 0;
    const mindInfo = countMindEntries(st.mindState, st.mindJournal);
    const financeCount = Array.isArray(st.financeLedger) ? st.financeLedger.length : 0;
    const outdoorCount = Array.isArray(st.outdoorSessions) ? st.outdoorSessions.length : 0;
    const cognitiveCount = Array.isArray(st.cognitive?.sessions) ? st.cognitive.sessions.length : 0;
    const fitnessTestCount = (st.fitnessAssessment?.scores && typeof st.fitnessAssessment.scores === 'object')
      ? Object.keys(st.fitnessAssessment.scores).filter(k => Number(st.fitnessAssessment.scores[k]) > 0).length
      : 0;

    return {
      exportedAt: r.exportedAt || null,
      plansCount,
      customCount,
      mediaCount,
      habitsCount,
      logDays,
      setLogDays,
      exHistCount,
      actEventsCount,
      weightsCount,
      mindInfo,
      financeCount,
      outdoorCount,
      cognitiveCount,
      fitnessTestCount
    };
  }

  function formatDateNice(isoStr) {
    if (!isoStr) return t('Unbekannt', 'Unknown');
    try {
      return new Date(isoStr).toLocaleString(isEn() ? 'en-GB' : 'de-AT');
    } catch (_) {
      return String(isoStr);
    }
  }

  function mergeArrayUnique(targetArr, incomingArr, keyFn, onExisting) {
    const out = Array.isArray(targetArr) ? targetArr : [];
    const byKey = new Map();
    out.forEach((item, idx) => {
      const k = keyFn(item);
      if (k) byKey.set(k, idx);
    });
    (Array.isArray(incomingArr) ? incomingArr : []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      const clone = deepClone(item);
      const k = keyFn(clone);
      if (k && byKey.has(k)) {
        if (typeof onExisting === 'function') onExisting(out[byKey.get(k)], clone);
      } else {
        if (k) byKey.set(k, out.length);
        out.push(clone);
      }
    });
    return out;
  }

  function mergeCustomExercises(incomingList, allowRenameOnConflict) {
    S.custom = Array.isArray(S.custom) ? S.custom : [];
    (Array.isArray(incomingList) ? incomingList : []).forEach((item, idx) => {
      if (!item || !item.n) return;
      const clone = deepClone(item);
      if (!clone.id) clone.id = 'c' + Date.now() + '_' + idx;
      const existing = S.custom.find(x => String(x.id) === String(clone.id));
      if (existing) {
        if (!existing.img && clone.img) existing.img = clone.img;
        if (!existing.draw && clone.draw) existing.draw = clone.draw;
        if (allowRenameOnConflict && existing.n !== clone.n) {
          clone.id = 'c' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 1000);
          S.custom.push(clone);
        }
        return;
      }
      S.custom.push(clone);
    });
  }

  function mergeHabits(incomingList, allowRenameOnConflict) {
    S.habits = Array.isArray(S.habits) ? S.habits : [];
    (Array.isArray(incomingList) ? incomingList : []).forEach((item, idx) => {
      if (!item || !item.name) return;
      const clone = deepClone(item);
      if (!clone.id) clone.id = 'h' + Date.now() + '_' + idx;
      const existing = S.habits.find(x => String(x.id) === String(clone.id));
      if (existing) {
        if (allowRenameOnConflict && existing.name !== clone.name) {
          clone.id = 'h' + Date.now() + '_' + idx + '_' + Math.floor(Math.random() * 1000);
          S.habits.push(clone);
        }
        return;
      }
      S.habits.push(clone);
    });
  }

  function mergeHistoryMaps(src) {
    if (!src || typeof src !== 'object') return;

    S.log = S.log || {};
    Object.keys(src.log || {}).forEach(d => {
      S.log[d] = S.log[d] || {};
      Object.keys(src.log[d] || {}).forEach(pid => {
        const dstP = S.log[d][pid] = S.log[d][pid] || {};
        const srcP = src.log[d][pid] || {};
        Object.keys(srcP).forEach(idx => {
          dstP[idx] = Math.max(Number(dstP[idx]) || 0, Number(srcP[idx]) || 0);
        });
      });
    });

    S.setLog = S.setLog || {};
    Object.keys(src.setLog || {}).forEach(d => {
      S.setLog[d] = S.setLog[d] || {};
      Object.keys(src.setLog[d] || {}).forEach(pid => {
        S.setLog[d][pid] = S.setLog[d][pid] || {};
        Object.keys(src.setLog[d][pid] || {}).forEach(idx => {
          const existing = S.setLog[d][pid][idx];
          const incoming = src.setLog[d][pid][idx];
          if (Array.isArray(existing) && Array.isArray(incoming)) {
            if (incoming.length > existing.length) S.setLog[d][pid][idx] = deepClone(incoming);
          } else if (existing && typeof existing === 'object' && incoming && typeof incoming === 'object') {
            S.setLog[d][pid][idx] = Object.assign({}, deepClone(incoming), existing);
          } else if (!existing) {
            S.setLog[d][pid][idx] = deepClone(incoming);
          }
        });
      });
    });

    S.workoutFeedback = S.workoutFeedback || {};
    Object.keys(src.workoutFeedback || {}).forEach(d => {
      S.workoutFeedback[d] = Object.assign({}, deepClone(src.workoutFeedback[d] || {}), S.workoutFeedback[d] || {});
    });

    S.lrLog = S.lrLog || {};
    Object.keys(src.lrLog || {}).forEach(d => {
      S.lrLog[d] = S.lrLog[d] || {};
      Object.keys(src.lrLog[d] || {}).forEach(pid => {
        S.lrLog[d][pid] = Object.assign({}, deepClone(src.lrLog[d][pid] || {}), S.lrLog[d][pid] || {});
      });
    });

    S.habitLog = S.habitLog || {};
    Object.keys(src.habitLog || {}).forEach(d => {
      S.habitLog[d] = S.habitLog[d] || {};
      Object.keys(src.habitLog[d] || {}).forEach(hid => {
        const a = S.habitLog[d][hid];
        const b = src.habitLog[d][hid];
        if (typeof a === 'number' || typeof b === 'number') {
          S.habitLog[d][hid] = Math.max(Number(a) || 0, Number(b) || 0);
        } else {
          S.habitLog[d][hid] = a || b;
        }
      });
    });

    S.exerciseHistory = mergeArrayUnique(
      S.exerciseHistory || [],
      src.exerciseHistory,
      x => x && x.at ? `${x.at}|${x.id || ''}|${x.unit || ''}` : null
    );

    S.activityEvents = mergeArrayUnique(
      S.activityEvents || [],
      src.activityEvents,
      x => x ? (x.id || `${x.at || ''}|${x.habitId || ''}|${x.type || ''}`) : null
    );

    S.weights = mergeArrayUnique(
      S.weights || [],
      src.weights,
      x => x && x.date ? String(x.date).slice(0, 10) : null
    ).sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

    S.outdoorSessions = mergeArrayUnique(
      S.outdoorSessions || [],
      src.outdoorSessions,
      x => x ? (x.id || `${x.startedAt || x.date || ''}|${x.sportId || ''}|${x.distanceKm || 0}`) : null
    ).sort((a, b) => String(a.startedAt || a.date || '').localeCompare(String(b.startedAt || b.date || '')));

    S.outdoorCustomTypes = mergeArrayUnique(
      S.outdoorCustomTypes || [],
      src.outdoorCustomTypes,
      x => x ? (x.id || x.name) : null
    );
    S.outdoorFavs = [...new Set([...(S.outdoorFavs || []), ...(Array.isArray(src.outdoorFavs) ? src.outdoorFavs : [])])];
    S.outdoorGpxRoutes = mergeArrayUnique(
      S.outdoorGpxRoutes || [],
      src.outdoorGpxRoutes,
      x => x ? (x.id || x.name) : null
    );
    if (src.outdoorPerfPlans && typeof src.outdoorPerfPlans === 'object') {
      S.outdoorPerfPlans = S.outdoorPerfPlans && typeof S.outdoorPerfPlans === 'object' ? S.outdoorPerfPlans : {};
      Object.keys(src.outdoorPerfPlans).forEach(k => {
        const inc = src.outdoorPerfPlans[k];
        if (!inc || typeof inc !== 'object') return;
        if (!S.outdoorPerfPlans[k]) {
          S.outdoorPerfPlans[k] = deepClone(inc);
        } else {
          S.outdoorPerfPlans[k].completedKeys = Object.assign(
            {},
            deepClone(inc.completedKeys || {}),
            S.outdoorPerfPlans[k].completedKeys || {}
          );
        }
      });
    }
    if (!S.runningGoalPlan && src.runningGoalPlan && typeof src.runningGoalPlan === 'object') {
      S.runningGoalPlan = deepClone(src.runningGoalPlan);
    }
    if (!S.height && src.height) S.height = Number(src.height);
    if (!S.age && src.age) S.age = Number(src.age);
    if (!S.defaultPlanLevel && src.defaultPlanLevel) S.defaultPlanLevel = src.defaultPlanLevel;
    if (!S.bpmStyle && src.bpmStyle) S.bpmStyle = src.bpmStyle;
    if (!S.layout && src.layout && typeof src.layout === 'object') S.layout = deepClone(src.layout);
    if (Array.isArray(src.fav)) S.fav = [...new Set([...(S.fav || []), ...src.fav])];
    if (!S.fitnessRefMode && src.fitnessRefMode) S.fitnessRefMode = src.fitnessRefMode;
    if (src.fitnessAssessment && typeof src.fitnessAssessment === 'object') {
      S.fitnessAssessment = S.fitnessAssessment && typeof S.fitnessAssessment === 'object'
        ? S.fitnessAssessment
        : { updatedAt: null, scores: {}, history: [] };
      S.fitnessAssessment.scores = Object.assign(
        {},
        deepClone(src.fitnessAssessment.scores || {}),
        S.fitnessAssessment.scores || {}
      );
      if (!S.fitnessAssessment.updatedAt && src.fitnessAssessment.updatedAt) {
        S.fitnessAssessment.updatedAt = src.fitnessAssessment.updatedAt;
      }
      S.fitnessAssessment.history = mergeArrayUnique(
        S.fitnessAssessment.history || [],
        src.fitnessAssessment.history,
        x => x && x.at ? String(x.at) : null
      );
    }

    if (src.mindJournal) {
      S.mindJournal = mergeArrayUnique(
        S.mindJournal || [],
        src.mindJournal,
        x => x ? (x.id || `${x.timestamp || ''}|${x.title || ''}`) : null
      );
    }
    if (src.cognitive && typeof src.cognitive === 'object') {
      S.cognitive = S.cognitive && typeof S.cognitive === 'object' ? S.cognitive : { drillLevels: {}, streakPass: {}, sessions: [], favs: [], audioEnabled: true };
      S.cognitive.drillLevels = S.cognitive.drillLevels || {};
      Object.keys(src.cognitive.drillLevels || {}).forEach(k => {
        S.cognitive.drillLevels[k] = Math.max(Number(S.cognitive.drillLevels[k]) || 1, Number(src.cognitive.drillLevels[k]) || 1);
      });
      S.cognitive.sessions = mergeArrayUnique(S.cognitive.sessions || [], src.cognitive.sessions, x => x?.id || x?.at || null);
      S.cognitive.favs = [...new Set([...(S.cognitive.favs || []), ...(Array.isArray(src.cognitive.favs) ? src.cognitive.favs : [])])];
      if (!S.cognitive.activePlan && src.cognitive.activePlan) S.cognitive.activePlan = deepClone(src.cognitive.activePlan);
    }

    if (src.mindState && typeof src.mindState === 'object') {
      S.mindState = S.mindState || {
        evaluations: [],
        quickChecks: [],
        activePlanProgress: {},
        completedQuizzes: {},
        checkedSelfItems: {},
        impulseOffset: 0
      };
      S.mindState.evaluations = mergeArrayUnique(
        S.mindState.evaluations || [],
        src.mindState.evaluations,
        x => x ? (x.id || x.timestamp) : null
      ).sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));

      S.mindState.quickChecks = mergeArrayUnique(
        S.mindState.quickChecks || [],
        src.mindState.quickChecks,
        x => x ? (x.id || x.timestamp) : null
      ).sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));

      S.mindState.activePlanProgress = S.mindState.activePlanProgress || {};
      Object.keys(src.mindState.activePlanProgress || {}).forEach(pid => {
        const cur = S.mindState.activePlanProgress[pid];
        const inc = src.mindState.activePlanProgress[pid];
        if (!inc || typeof inc !== 'object') return;
        if (!cur) {
          S.mindState.activePlanProgress[pid] = deepClone(inc);
        } else {
          const days = new Set([...(cur.completedDays || []), ...(inc.completedDays || [])]);
          cur.completedDays = [...days].sort();
          if (inc.startedAt && (!cur.startedAt || inc.startedAt < cur.startedAt)) {
            cur.startedAt = inc.startedAt;
          }
          if (inc.lastCompletedDate && (!cur.lastCompletedDate || inc.lastCompletedDate > cur.lastCompletedDate)) {
            cur.lastCompletedDate = inc.lastCompletedDate;
          }
        }
      });

      S.mindState.completedQuizzes = Object.assign(
        {},
        deepClone(src.mindState.completedQuizzes || {}),
        S.mindState.completedQuizzes || {}
      );
      S.mindState.checkedSelfItems = Object.assign(
        {},
        deepClone(src.mindState.checkedSelfItems || {}),
        S.mindState.checkedSelfItems || {}
      );
    }
  }

  function ensureStateIntegrity() {
    S.custom = Array.isArray(S.custom) ? S.custom : [];
    S.plans = Array.isArray(S.plans) ? S.plans : [];
    S.log = S.log && typeof S.log === 'object' ? S.log : {};
    S.habits = Array.isArray(S.habits) ? S.habits : [];
    S.habitLog = S.habitLog && typeof S.habitLog === 'object' ? S.habitLog : {};
    S.fav = Array.isArray(S.fav) ? S.fav : [];
    S.penalty = S.penalty && typeof S.penalty === 'object' ? S.penalty : { enabled: false, balance: 0 };
    S.ui = S.ui && typeof S.ui === 'object' ? S.ui : {};
    delete S.ui.d282Current;
    S.weights = Array.isArray(S.weights) ? S.weights : [];
    S.setLog = S.setLog && typeof S.setLog === 'object' ? S.setLog : {};
    S.workoutFeedback = S.workoutFeedback && typeof S.workoutFeedback === 'object' ? S.workoutFeedback : {};
    S.lrLog = S.lrLog && typeof S.lrLog === 'object' ? S.lrLog : {};
    S.exerciseHistory = Array.isArray(S.exerciseHistory) ? S.exerciseHistory : [];
    S.activityEvents = Array.isArray(S.activityEvents) ? S.activityEvents : [];
    S.financeLedger = Array.isArray(S.financeLedger) ? S.financeLedger : [];
    S.financeSettlements = Array.isArray(S.financeSettlements) ? S.financeSettlements : [];
    S.financeSeen = S.financeSeen && typeof S.financeSeen === 'object' ? S.financeSeen : {};
    S.jokers = S.jokers && typeof S.jokers === 'object' ? S.jokers : { usedDates: [] };
    if (!Array.isArray(S.jokers.usedDates)) S.jokers.usedDates = [];
    S.pauseMode = S.pauseMode && typeof S.pauseMode === 'object' ? S.pauseMode : { active: false, reason: '', until: '', ranges: [] };
    if (!Array.isArray(S.pauseMode.ranges)) S.pauseMode.ranges = [];
    S.mindJournal = Array.isArray(S.mindJournal) ? S.mindJournal : [];
    S.mindState = S.mindState && typeof S.mindState === 'object' ? S.mindState : {
      evaluations: [], quickChecks: [], activePlanProgress: {}, completedQuizzes: {}, checkedSelfItems: {}, impulseOffset: 0
    };
    if (!Array.isArray(S.mindState.evaluations)) S.mindState.evaluations = [];
    if (!Array.isArray(S.mindState.quickChecks)) S.mindState.quickChecks = [];
    if (!S.mindState.activePlanProgress || typeof S.mindState.activePlanProgress !== 'object') S.mindState.activePlanProgress = {};
    if (!S.mindState.completedQuizzes || typeof S.mindState.completedQuizzes !== 'object') S.mindState.completedQuizzes = {};
    if (!S.mindState.checkedSelfItems || typeof S.mindState.checkedSelfItems !== 'object') S.mindState.checkedSelfItems = {};
    S.v27 = S.v27 && typeof S.v27 === 'object' ? S.v27 : {
      onboarded: true, restOn: true, restSeconds: 45, notifications: { training: false, activities: false, weekly: false, streak: false, liveStatus: false, time: '18:00' }, badges: [], challengeEvents: []
    };
    if (!Array.isArray(S.v27.badges)) S.v27.badges = [];
    if (!Array.isArray(S.v27.challengeEvents)) S.v27.challengeEvents = [];
    S.homeVisible = S.homeVisible && typeof S.homeVisible === 'object' ? S.homeVisible : {};
    if (!Array.isArray(S.homeOrder)) {
      S.homeOrder = ['plans', 'mindImpulse', 'activities', 'bpm', 'weight', 'breath', 'finance'];
    }
    if (!Array.isArray(S.outdoorSessions)) S.outdoorSessions = [];
    if (!Array.isArray(S.outdoorCustomTypes)) S.outdoorCustomTypes = [];
    if (!S.outdoorPerfPlans || typeof S.outdoorPerfPlans !== 'object') S.outdoorPerfPlans = {};
    if (!Array.isArray(S.outdoorFavs)) S.outdoorFavs = [];
    if (!Array.isArray(S.outdoorGpxRoutes)) S.outdoorGpxRoutes = [];
    if (!S.fitnessAssessment || typeof S.fitnessAssessment !== 'object') {
      S.fitnessAssessment = { updatedAt: null, scores: {}, history: [] };
    }
    if (!S.fitnessAssessment.scores || typeof S.fitnessAssessment.scores !== 'object') S.fitnessAssessment.scores = {};
    if (!Array.isArray(S.fitnessAssessment.history)) S.fitnessAssessment.history = [];
    if (!S.cognitive || typeof S.cognitive !== 'object') {
      S.cognitive = { drillLevels: {}, streakPass: {}, sessions: [], favs: [], audioEnabled: true };
    }
    if (!Array.isArray(S.cognitive.sessions)) S.cognitive.sessions = [];
    if (!Array.isArray(S.cognitive.favs)) S.cognitive.favs = [];
  }

  function applyExtras(extras, mode) {
    if (!extras || typeof extras !== 'object') return;
    try {
      if (mode === 'replace') {
        if (extras.financeTypes && typeof extras.financeTypes === 'object') {
          localStorage.setItem(FINANCE_TYPES_KEY, JSON.stringify(extras.financeTypes));
        } else {
          localStorage.removeItem(FINANCE_TYPES_KEY);
        }
        if (Array.isArray(extras.adminCatalogOverrides) && extras.adminCatalogOverrides.length) {
          localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(extras.adminCatalogOverrides));
        } else {
          localStorage.removeItem(ADMIN_STORAGE_KEY);
        }
        if (Array.isArray(extras.adminMindOverrides) && extras.adminMindOverrides.length) {
          localStorage.setItem(ADMIN_MIND_KEY, JSON.stringify(extras.adminMindOverrides));
        } else {
          localStorage.removeItem(ADMIN_MIND_KEY);
        }
        if (typeof extras.voiceEnabled === 'boolean') {
          localStorage.setItem(VOICE_ENABLED_KEY, extras.voiceEnabled ? '1' : '0');
        }
        if (typeof extras.remoteDataUrl === 'string' && extras.remoteDataUrl.trim()) {
          localStorage.setItem(REMOTE_URL_KEY, extras.remoteDataUrl.trim());
        }
      } else {
        if (extras.financeTypes && typeof extras.financeTypes === 'object') {
          const mergedFt = Object.assign({}, readLocalJson(FINANCE_TYPES_KEY, {}), extras.financeTypes);
          localStorage.setItem(FINANCE_TYPES_KEY, JSON.stringify(mergedFt));
        }
        if (Array.isArray(extras.adminCatalogOverrides) && extras.adminCatalogOverrides.length) {
          const mergedCat = mergeArrayUnique(
            readLocalJson(ADMIN_STORAGE_KEY, []),
            extras.adminCatalogOverrides,
            x => x && x.id ? String(x.id) : null
          );
          localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(mergedCat));
        }
        if (Array.isArray(extras.adminMindOverrides) && extras.adminMindOverrides.length) {
          const mergedMind = mergeArrayUnique(
            readLocalJson(ADMIN_MIND_KEY, []),
            extras.adminMindOverrides,
            x => x && x.id ? String(x.id) : null
          );
          localStorage.setItem(ADMIN_MIND_KEY, JSON.stringify(mergedMind));
        }
        if (extras.voiceEnabled === true && localStorage.getItem(VOICE_ENABLED_KEY) == null) {
          localStorage.setItem(VOICE_ENABLED_KEY, '1');
        }
        if (typeof extras.remoteDataUrl === 'string' && extras.remoteDataUrl.trim() && !localStorage.getItem(REMOTE_URL_KEY)) {
          localStorage.setItem(REMOTE_URL_KEY, extras.remoteDataUrl.trim());
        }
      }
    } catch (_) {}

    // Live-Overrides direkt in EX und BOND_MIND_DB nachladen
    try {
      const catOv = readLocalJson(ADMIN_STORAGE_KEY, []);
      if (typeof EX !== 'undefined' && Array.isArray(EX) && Array.isArray(catOv)) {
        catOv.forEach(item => {
          if (!item || !item.id) return;
          const idx = EX.findIndex(x => x.id === item.id);
          if (idx >= 0) EX[idx] = Object.assign({}, EX[idx], item);
          else EX.push(item);
        });
      }
      if (window.FITNESS_CATALOG?.mind && typeof window.v3InitBondMindDb === 'function') {
        window.v3InitBondMindDb(window.FITNESS_CATALOG.mind);
      }
    } catch (_) {}
  }

  function applyFullReplace(pkg) {
    const incomingState = deepClone(pkg.raw.state || {});
    Object.keys(S).forEach(k => delete S[k]);
    Object.assign(S, incomingState);
    ensureStateIntegrity();
    applyExtras(pkg.raw.extras, 'replace');
  }

  function applyFullMerge(pkg) {
    const src = pkg.raw.state || {};
    mergeCustomExercises(src.custom, false);
    S.plans = mergeArrayUnique(S.plans || [], src.plans, p => p && p.id ? String(p.id) : null);
    mergeHabits(src.habits, false);
    S.fav = [...new Set([...(S.fav || []), ...(Array.isArray(src.fav) ? src.fav : [])])];

    mergeHistoryMaps(src);

    S.financeLedger = mergeArrayUnique(
      S.financeLedger || [],
      src.financeLedger,
      x => x ? (x.id || `${x.at || ''}|${x.targetId || ''}|${x.cents || 0}`) : null
    );
    S.financeSettlements = mergeArrayUnique(
      S.financeSettlements || [],
      src.financeSettlements,
      x => x ? (x.id || `${x.at || ''}|${x.cents || 0}`) : null
    );
    S.financeSeen = Object.assign({}, deepClone(src.financeSeen || {}), S.financeSeen || {});
    if (src.financeEnabled === true) S.financeEnabled = true;
    if (src.supporterUnlocked === true) S.supporterUnlocked = true;

    S.jokers = S.jokers || { usedDates: [] };
    S.jokers.usedDates = [...new Set([...(S.jokers.usedDates || []), ...(src.jokers?.usedDates || [])])];

    S.pauseMode = S.pauseMode || { active: false, reason: '', until: '', ranges: [] };
    S.pauseMode.ranges = mergeArrayUnique(
      S.pauseMode.ranges || [],
      src.pauseMode?.ranges,
      x => x ? `${x.from || ''}|${x.to || ''}|${x.reason || ''}` : null
    );

    if (src.v27) {
      S.v27 = S.v27 || {};
      S.v27.badges = mergeArrayUnique(S.v27.badges || [], src.v27.badges, x => x && x.key ? String(x.key) : null);
      S.v27.challengeEvents = mergeArrayUnique(
        S.v27.challengeEvents || [],
        src.v27.challengeEvents,
        x => x ? `${x.at || ''}|${x.count || 0}` : null
      );
      if (src.v27.challenge) {
        if (!S.v27.challenge) S.v27.challenge = deepClone(src.v27.challenge);
        else S.v27.challenge.best = Math.max(Number(S.v27.challenge.best) || 0, Number(src.v27.challenge.best) || 0);
      }
      S.v27.onboarded = true;
    }

    if (!S.height && src.height) S.height = src.height;
    ensureStateIntegrity();
    applyExtras(pkg.raw.extras, 'merge');
  }

  function applyPartialImport(pkg) {
    const r = pkg.raw;
    if (pkg.kind === 'plan' || pkg.kind === 'plans') {
      mergeCustomExercises(r.cu, false);
      const list = pkg.kind === 'plan' ? [r.p] : (r.plans || []);
      S.plans = Array.isArray(S.plans) ? S.plans : [];
      list.forEach((p, idx) => {
        if (!p || !p.name) return;
        const copy = deepClone(p);
        copy.id = 'p' + Date.now() + '_' + idx;
        S.plans.push(copy);
      });
    } else if (pkg.kind === 'exercises') {
      mergeCustomExercises(r.cu, true);
    } else if (pkg.kind === 'activities') {
      mergeHabits(r.habits, true);
    } else if (pkg.kind === 'history') {
      mergeCustomExercises(r.cu, false);
      S.plans = mergeArrayUnique(S.plans || [], r.plans, p => p && p.id ? String(p.id) : null);
      mergeHabits(r.habits, false);
      mergeHistoryMaps(r);
    }
    ensureStateIntegrity();
  }

  function finalizeStateUpdate() {
    if (typeof save === 'function') save();
    if (typeof applyTheme === 'function') applyTheme();
    document.documentElement.lang = S.lang === 'en' ? 'en' : 'de';
    try {
      window.AndroidBridge?.sync?.(JSON.stringify({ palette: S.palette || 'petrol', supporterUnlocked: !!S.supporterUnlocked }));
    } catch (_) {}
    if (typeof window.v3SyncBondWidget === 'function') {
      try { window.v3SyncBondWidget(); } catch (_) {}
    }
    if (typeof v27ScheduleNotifications === 'function') {
      try { v27ScheduleNotifications(); } catch (_) {}
    }
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof render === 'function') render();
    if (typeof applyI18N === 'function') {
      try { applyI18N(); } catch (_) {}
    }
  }

  function deliverFile(filename, payloadObj, mode) {
    const jsonStr = JSON.stringify(payloadObj, null, 2);
    const mime = 'application/json';

    if (mode === 'share' && window.AndroidBridge && typeof window.AndroidBridge.shareExportFile === 'function') {
      window.AndroidBridge.shareExportFile(filename, jsonStr, mime);
      return;
    }
    if (mode === 'save' && window.AndroidBridge && typeof window.AndroidBridge.saveExportFile === 'function') {
      window.AndroidBridge.saveExportFile(filename, jsonStr, mime);
      return;
    }

    if (mode === 'share' && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const file = new File([jsonStr], filename, { type: mime });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          navigator.share({
            title: filename,
            files: [file]
          }).then(() => {
            if (typeof toast === 'function') toast(t('Backup geteilt', 'Backup shared'));
          }).catch(() => {
            downloadBlobFallback(filename, jsonStr, mime);
          });
          return;
        }
      } catch (_) {}
    }

    downloadBlobFallback(filename, jsonStr, mime);
  }

  function downloadBlobFallback(filename, content, mime) {
    try {
      const blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(url);
        a.remove();
      }, 4000);
      if (typeof toast === 'function') toast(t('Datei gespeichert: ', 'File saved: ') + filename);
    } catch (_) {
      if (typeof toast === 'function') toast(t('Dateidownload nicht möglich – nutze bitte den Backup-Code.', 'Download unavailable – please use the backup code.'));
    }
  }

  function openCodeExportModal(title, subtitle, codePayload, filePayload, filename) {
    if (typeof v27Modal !== 'function') return;
    const code = encodeShareCode(codePayload);
    const modalId = 'v3BackupCodeOut';
    window._v3BackupModalFilePayload = filePayload;
    window._v3BackupModalFilename = filename;
    v27Modal(`
      <h2 style="margin-top:0">${safeEsc(title)}</h2>
      <p class="mu">${safeEsc(subtitle)}</p>
      <textarea id="${modalId}" rows="5" readonly style="font-size:12px">${safeEsc(code)}</textarea>
      <div class="r" style="margin-top:10px">
        <button type="button" class="b" onclick="cpId('${modalId}')">📋 ${t('Code kopieren', 'Copy code')}</button>
        <button type="button" class="b g" onclick="v3BackupShareActiveFile()">📤 ${t('Als Datei teilen', 'Share file')}</button>
        <button type="button" class="b g" onclick="v3BackupSaveActiveFile()">💾 ${t('Datei speichern', 'Save file')}</button>
      </div>
    `);
  }

  window.v3BackupShareActiveFile = function () {
    if (!window._v3BackupModalFilePayload) return;
    deliverFile(window._v3BackupModalFilename || `BOND-export-${todayStamp()}.json`, window._v3BackupModalFilePayload, 'share');
  };

  window.v3BackupSaveActiveFile = function () {
    if (!window._v3BackupModalFilePayload) return;
    deliverFile(window._v3BackupModalFilename || `BOND-export-${todayStamp()}.json`, window._v3BackupModalFilePayload, 'save');
  };

  function openImportPreviewModal(pkg) {
    if (typeof v27Modal !== 'function') return;
    pendingImportPkg = pkg;
    const s = summarizePackage(pkg);
    const kindLabels = {
      full: t('Komplett-Backup (Alle App-Daten)', 'Full backup (All app data)'),
      plan: t('Einzelner Trainingsplan', 'Single workout plan'),
      plans: t('Alle Trainingspläne', 'All workout plans'),
      exercises: t('Eigene Übungen', 'Custom exercises'),
      activities: t('Aktivitäten & Routinen', 'Activities & routines'),
      history: t('Verlauf & Fortschritt', 'History & progress')
    };

    const rows = [];
    if (s.exportedAt) rows.push(`<div><b>${t('Erstellt:', 'Created:')}</b> ${safeEsc(formatDateNice(s.exportedAt))}</div>`);
    if (s.plansCount) rows.push(`<div>• <b>${s.plansCount}</b> ${t('Trainingspläne', 'workout plans')}</div>`);
    if (s.customCount) {
      const mediaHint = s.mediaCount ? t(` (davon ${s.mediaCount} mit Foto/Zeichnung)`, ` (${s.mediaCount} with photo/drawing)`) : '';
      rows.push(`<div>• <b>${s.customCount}</b> ${t('eigene Übungen', 'custom exercises')}${safeEsc(mediaHint)}</div>`);
    }
    if (s.habitsCount) rows.push(`<div>• <b>${s.habitsCount}</b> ${t('Aktivitäten & Routinen', 'activities & routines')}</div>`);
    if (s.logDays || s.setLogDays) {
      rows.push(`<div>• <b>${Math.max(s.logDays, s.setLogDays)}</b> ${t('Trainingstage im Plan-Verlauf', 'logged workout days')}</div>`);
    }
    if (s.exHistCount) rows.push(`<div>• <b>${s.exHistCount}</b> ${t('Einzelübungs-Einträge', 'single exercise entries')}</div>`);
    if (s.actEventsCount) rows.push(`<div>• <b>${s.actEventsCount}</b> ${t('Aktivitäts-Ereignisse', 'activity events')}</div>`);
    if (s.mindInfo.total) {
      rows.push(`<div>• <b>${s.mindInfo.total}</b> ${t('Mind-Einträge (Tests, Quick-Checks, Pläne, Journal)', 'Mind entries (assessments, quick checks, plans, journal)')}</div>`);
    }
    if (s.weightsCount) rows.push(`<div>• <b>${s.weightsCount}</b> ${t('Gewichtseinträge', 'weight entries')}</div>`);
    if (s.outdoorCount) rows.push(`<div>• <b>${s.outdoorCount}</b> ${t('Outdoor-Einheiten', 'outdoor sessions')}</div>`);
    if (s.cognitiveCount) rows.push(`<div>• <b>${s.cognitiveCount}</b> ${t('Kognitiv-Einheiten', 'cognitive sessions')}</div>`);
    if (s.fitnessTestCount) rows.push(`<div>• <b>${s.fitnessTestCount}</b> ${t('Einstufungstest-Werte', 'fitness test scores')}</div>`);
    if (s.financeCount) rows.push(`<div>• <b>${s.financeCount}</b> ${t('Make-me-feel-it-Buchungen', 'Make me feel it entries')}</div>`);

    const emptyHint = rows.length ? rows.join('') : `<div class="mu">${t('Keine Einträge enthalten.', 'No entries found.')}</div>`;

    const actions = pkg.kind === 'full'
      ? `
        <p class="mu" style="margin:10px 0 8px">${t(
          'Wie sollen die Daten auf diesem Gerät übernommen werden?',
          'How should this backup be applied to this device?'
        )}</p>
        <div class="r">
          <button type="button" class="b" onclick="v3BackupCommit('replace')">🔄 ${t('Alles ersetzen (Neues Smartphone)', 'Replace all (New phone)')}</button>
          <button type="button" class="b g" onclick="v3BackupCommit('merge')">➕ ${t('Mit vorhandenen zusammenführen', 'Merge with existing data')}</button>
        </div>
      `
      : `
        <p class="mu" style="margin:10px 0 8px">${t(
          'Bestehende Daten auf diesem Gerät bleiben erhalten. Fehlende Einträge werden ergänzt.',
          'Existing data on this device stays intact. Missing items will be added.'
        )}</p>
        <div class="r">
          <button type="button" class="b" onclick="v3BackupCommit('merge')">➕ ${t('Jetzt importieren', 'Import now')}</button>
        </div>
      `;

    v27Modal(`
      <h2 style="margin-top:0">📥 ${t('Import-Vorschau', 'Import preview')}</h2>
      <div style="margin-bottom:10px"><span class="chip on">${safeEsc(kindLabels[pkg.kind] || pkg.kind)}</span></div>
      <div style="padding:10px 12px;border:1px solid var(--bd);border-radius:12px;background:var(--bg);font-size:13px;line-height:1.55">
        ${emptyHint}
      </div>
      ${actions}
    `);
  }

  function handleIncomingRawText(rawText) {
    try {
      const obj = parseInputPayload(rawText);
      const pkg = classifyPackage(obj);
      openImportPreviewModal(pkg);
    } catch (err) {
      if (typeof toast === 'function') {
        toast(t('Import fehlgeschlagen: ', 'Import failed: ') + (err?.message || t('Ungültiges Format', 'Invalid format')));
      }
    }
  }

  // Native Android Callbacks
  window.onAndroidExportResult = function (ok, mode, info) {
    if (ok) {
      if (mode === 'save' && typeof toast === 'function') {
        toast(t('Backup gespeichert: ', 'Backup saved: ') + (info || ''));
      }
    } else if (mode !== 'canceled' && typeof toast === 'function') {
      toast(t('Export fehlgeschlagen: ', 'Export failed: ') + (info || ''));
    }
  };

  window.onAndroidImportFile = function (content) {
    handleIncomingRawText(content);
  };

  window.onAndroidImportFileError = function (msg) {
    if (typeof toast === 'function') {
      toast(t('Datei konnte nicht gelesen werden: ', 'Could not read file: ') + (msg || ''));
    }
  };

  // Public Handlers
  window.v3BackupFullShare = function () {
    const payload = buildFullBackupPayload(true);
    deliverFile(`BOND-vollbackup-${todayStamp()}.json`, payload, 'share');
  };

  window.v3BackupFullSave = function () {
    const payload = buildFullBackupPayload(true);
    deliverFile(`BOND-vollbackup-${todayStamp()}.json`, payload, 'save');
  };

  window.v3BackupFullCode = function () {
    const codePayload = buildFullBackupPayload(false);
    const filePayload = buildFullBackupPayload(true);
    openCodeExportModal(
      t('Komplett-Backup-Code', 'Full backup code'),
      t('Enthält alle Pläne, Aktivitäten, Verlauf, Mind-Daten und Einstellungen (ohne Fotos, damit der Code kurz bleibt). Für Fotos nutze „Als Datei teilen/speichern“.', 'Includes all plans, activities, history, Mind data, and settings (without photos to keep the code compact). Use "Share/Save file" to include photos.'),
      codePayload,
      filePayload,
      `BOND-vollbackup-${todayStamp()}.json`
    );
  };

  window.v3BackupPickFile = function () {
    if (window.AndroidBridge && typeof window.AndroidBridge.pickImportFile === 'function') {
      window.AndroidBridge.pickImportFile();
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.txt,application/json,text/plain';
    input.style.display = 'none';
    input.onchange = () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => handleIncomingRawText(String(reader.result || ''));
      reader.onerror = () => {
        if (typeof toast === 'function') toast(t('Datei konnte nicht gelesen werden.', 'Could not read file.'));
      };
      reader.readAsText(file, 'utf-8');
    };
    document.body.appendChild(input);
    input.click();
  };

  window.v3BackupOpenCodeImport = function () {
    if (typeof v27Modal !== 'function') return;
    v27Modal(`
      <h2 style="margin-top:0">📋 ${t('Code oder JSON importieren', 'Import code or JSON')}</h2>
      <p class="mu">${t(
        'Füge einen BOND-Backup-Code, einen geteilten Plan-/Übungs-/Aktivitäts-Code oder JSON-Text ein.',
        'Paste a BOND backup code, a shared plan/exercise/activity code, or JSON text.'
      )}</p>
      <textarea id="v3BackupCodeIn" rows="6" placeholder="${t('Code oder JSON hier einfügen …', 'Paste code or JSON here …')}"></textarea>
      <div class="r" style="margin-top:10px">
        <button type="button" class="b" onclick="v3BackupParseCodeFromModal()">🔍 ${t('Prüfen & Vorschau', 'Inspect & preview')}</button>
        <button type="button" class="b g" onclick="v3BackupPickFile()">📂 ${t('Datei wählen', 'Choose file')}</button>
      </div>
    `);
  };

  window.v3BackupParseCodeFromModal = function () {
    const raw = document.getElementById('v3BackupCodeIn')?.value || '';
    handleIncomingRawText(raw);
  };

  window.v3BackupCommit = function (mode) {
    if (!pendingImportPkg) return;
    const pkg = pendingImportPkg;
    pendingImportPkg = null;

    try {
      if (pkg.kind === 'full') {
        if (mode === 'replace') applyFullReplace(pkg);
        else applyFullMerge(pkg);
      } else {
        applyPartialImport(pkg);
      }
      finalizeStateUpdate();
      if (typeof toast === 'function') {
        toast(pkg.kind === 'full' && mode === 'replace'
          ? t('✓ Alle Daten auf dieses Gerät übertragen', '✓ All data transferred to this device')
          : t('✓ Daten erfolgreich importiert', '✓ Data imported successfully'));
      }
    } catch (err) {
      if (typeof toast === 'function') {
        toast(t('Fehler beim Importieren: ', 'Import error: ') + (err?.message || ''));
      }
    }
  };

  window.v3BackupSharePlan = function (planId) {
    const codePayload = buildSinglePlanPayload(planId, false);
    const filePayload = buildSinglePlanPayload(planId, true);
    if (!codePayload || !filePayload) return;
    const safeName = String(codePayload.p?.name || 'Plan').replace(/[^a-zA-Z0-9äöüÄÖÜß_-]+/g, '-');
    openCodeExportModal(
      t('Plan teilen: ', 'Share plan: ') + (codePayload.p?.name || ''),
      t('Code per Chat an eine andere Person oder ein anderes Gerät senden – oder als Datei inkl. eigener Übungsfotos teilen.', 'Send the code via chat to someone else or another device, or share as a file including custom exercise photos.'),
      codePayload,
      filePayload,
      `BOND-plan-${safeName}-${todayStamp()}.json`
    );
  };

  window.v3BackupExportAllPlansFile = function () {
    const payload = buildAllPlansPayload(true);
    deliverFile(`BOND-plaene-${todayStamp()}.json`, payload, 'share');
  };

  window.v3BackupShareExercises = function (mode) {
    if (!Array.isArray(S.custom) || !S.custom.length) {
      if (typeof toast === 'function') toast(t('Du hast noch keine eigenen Übungen angelegt.', 'You have not created any custom exercises yet.'));
      return;
    }
    const codePayload = buildExercisesPayload(false);
    const filePayload = buildExercisesPayload(true);
    if (mode === 'file') {
      deliverFile(`BOND-uebungen-${todayStamp()}.json`, filePayload, 'share');
      return;
    }
    openCodeExportModal(
      t(`Eigene Übungen teilen (${S.custom.length})`, `Share custom exercises (${S.custom.length})`),
      t('Kompakter Code zum Teilen im Chat (ohne Fotos) – oder als Datei inkl. aller Fotos & Zeichnungen.', 'Compact code for chat sharing (without photos) — or as a file including all photos & drawings.'),
      codePayload,
      filePayload,
      `BOND-uebungen-${todayStamp()}.json`
    );
  };

  window.v3BackupShareActivities = function (mode) {
    if (!Array.isArray(S.habits) || !S.habits.length) {
      if (typeof toast === 'function') toast(t('Du hast noch keine Aktivitäten oder Routinen angelegt.', 'You have not created any activities or routines yet.'));
      return;
    }
    const payload = buildActivitiesPayload();
    if (mode === 'file') {
      deliverFile(`BOND-aktivitaeten-${todayStamp()}.json`, payload, 'share');
      return;
    }
    openCodeExportModal(
      t(`Aktivitäten & Routinen teilen (${S.habits.length})`, `Share activities & routines (${S.habits.length})`),
      t('Zum Übertragen deiner Aktivitäten und Rhythmen an ein anderes Gerät oder eine andere Person.', 'Transfer your activities and schedules to another device or another person.'),
      payload,
      payload,
      `BOND-aktivitaeten-${todayStamp()}.json`
    );
  };

  window.v3BackupExportHistoryFile = function () {
    const payload = buildHistoryPayload(true);
    deliverFile(`BOND-verlauf-${todayStamp()}.json`, payload, 'share');
  };

  function buildUnifiedBackupHubInner() {
    const plans = Array.isArray(S.plans) ? S.plans : [];
    const customCount = Array.isArray(S.custom) ? S.custom.length : 0;
    const habitsCount = Array.isArray(S.habits) ? S.habits.length : 0;
    const logDays = S.log && typeof S.log === 'object' ? Object.keys(S.log).length : 0;
    const mindCount = countMindEntries(S.mindState, S.mindJournal).total;

    const planRows = plans.length
      ? plans.map(p => `
          <div class="settingsRow" style="gap:6px;flex-wrap:wrap">
            <span style="flex:1;min-width:120px;font-weight:600">${safeEsc(p.name)} <small class="mu">(${(p.items || []).length} ${t('Üb.', 'ex.')})</small></span>
            <button type="button" class="b g" style="padding:6px 10px;min-height:36px;font-size:12px" onclick="v3BackupSharePlan('${safeEsc(p.id)}')">📤 ${t('Teilen', 'Share')}</button>
            ${typeof window.v3OpenPlanExportModal === 'function' ? `<button type="button" class="b g" style="padding:6px 10px;min-height:36px;font-size:12px" onclick="v3OpenPlanExportModal('${safeEsc(p.id)}')">🖼️ ${t('Bild / Tabelle', 'Image / Table')}</button>` : ''}
            ${typeof window.v3DuplicatePlan === 'function' ? `<button type="button" class="b g" style="padding:6px 10px;min-height:36px;font-size:12px" onclick="v3DuplicatePlan('${safeEsc(p.id)}')">📋 ${t('Kopie', 'Copy')}</button>` : ''}
          </div>
        `).join('')
      : `<p class="mu">${t('Noch keine Pläne angelegt.', 'No workout plans created yet.')}</p>`;

    return `
      <details ${window._bondSettingsOpen?.backupAll ? 'open' : ''} ontoggle="d282ToggleSettings('backupAll',this.open)">
        <summary style="font-weight:700;cursor:pointer">💾 ${t('Datensicherung, Export & Gerätewechsel', 'Backup, Export & Device Transfer')}</summary>
        <div style="margin-top:12px">
          <h4 style="margin:0 0 6px">📱 ${t('Smartphone-Wechsel (Komplett-Backup)', 'Phone Handover (Full Backup)')}</h4>
          <p class="mu" style="margin:0 0 8px">${t(
            'Sichert mit einem Klick alles: Verlauf, Satz-Logs, Pläne, eigene Übungen (inkl. Fotos/Zeichnungen in Datei), Aktivitäten, Mind-Status & Einstellungen.',
            'Backs up everything in one tap: history, set logs, plans, custom exercises (including photos/drawings in file), activities, Mind progress & settings.'
          )}</p>
          <div class="mu" style="font-size:12px;margin-bottom:10px;padding:8px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
            <b>${plans.length}</b> ${t('Pläne', 'plans')} · <b>${customCount}</b> ${t('Eigene Übungen', 'custom ex.')} · <b>${habitsCount}</b> ${t('Aktivitäten', 'activities')} · <b>${logDays}</b> ${t('Verlaufstage', 'log days')} · <b>${mindCount}</b> ${t('Mind-Einträge', 'Mind items')}
          </div>
          <div class="r">
            <button type="button" class="b" onclick="v3BackupFullShare()">📤 ${t('Komplett-Backup teilen', 'Share full backup')}</button>
            <button type="button" class="b g" onclick="v3BackupFullSave()">💾 ${t('Als Datei speichern', 'Save to file')}</button>
            <button type="button" class="b g" onclick="v3BackupFullCode()">📋 ${t('Backup-Code', 'Backup code')}</button>
          </div>

          <hr style="border:0;border-top:1px solid var(--bd);margin:14px 0">
          <h4 style="margin:0 0 6px">📥 ${t('Importieren (Datei oder Code)', 'Import (File or Code)')}</h4>
          <p class="mu" style="margin:0 0 8px">${t(
            'Erkennt automatisch Komplett-Backups (Ersetzen oder Zusammenführen), einzelne Pläne, Übungen, Aktivitäten & Verläufe.',
            'Automatically detects full backups (Replace or Merge), individual plans, exercises, activities & history.'
          )}</p>
          <div class="r">
            <button type="button" class="b" onclick="v3BackupPickFile()">📂 ${t('Datei importieren (.json)', 'Import file (.json)')}</button>
            <button type="button" class="b g" onclick="v3BackupOpenCodeImport()">📋 ${t('Code einfügen', 'Paste code')}</button>
          </div>

          <hr style="border:0;border-top:1px solid var(--bd);margin:14px 0">
          <details>
            <summary style="font-weight:700;cursor:pointer">📋 ${t('Einzelne Pläne teilen, kopieren & drucken', 'Share, copy & print individual plans')} <span class="bond-count-pill">${plans.length}</span></summary>
            <div style="margin-top:8px">${planRows}</div>
          </details>
          <div class="r" style="margin-top:10px">
            <button type="button" class="b g" onclick="expPlans()">📦 ${t('Alle Pläne (Code & Text)', 'All plans (Code & Text)')}</button>
            <button type="button" class="b g" onclick="v3BackupExportAllPlansFile()">💾 ${t('Alle Pläne (.json)', 'All plans (.json)')}</button>
          </div>

          <hr style="border:0;border-top:1px solid var(--bd);margin:14px 0">
          <h4 style="margin:0 0 6px">🏋️ ${t('Eigene Übungen & Aktivitäten exportieren', 'Export custom exercises & activities')}</h4>
          <div class="r">
            <button type="button" class="b g" onclick="v3BackupShareExercises('code')">🏋️ ${t('Übungen-Code', 'Exercises code')} (${customCount})</button>
            <button type="button" class="b g" onclick="v3BackupShareExercises('file')">💾 ${t('Übungen (.json)', 'Exercises (.json)')}</button>
            <button type="button" class="b g" onclick="v3BackupShareActivities('code')">⚡ ${t('Aktivitäten-Code', 'Activities code')} (${habitsCount})</button>
            <button type="button" class="b g" onclick="v3BackupShareActivities('file')">💾 ${t('Aktivitäten (.json)', 'Activities (.json)')}</button>
          </div>

          <hr style="border:0;border-top:1px solid var(--bd);margin:14px 0">
          <h4 style="margin:0 0 6px">📊 ${t('Verlauf & Excel-Tabelle (CSV)', 'History & Spreadsheet (CSV)')}</h4>
          <div class="r">
            <button type="button" class="b g" onclick="expHist()">📊 ${t('Verlauf (Code & CSV)', 'History (Code & CSV)')}</button>
            <button type="button" class="b g" onclick="v3BackupExportHistoryFile()">💾 ${t('Verlauf (.json)', 'History (.json)')}</button>
          </div>
        </div>
      </details>
    `;
  }

  if (typeof vSet === 'function') {
    const _prevVSetBackup = vSet;
    vSet = function () {
      const html = _prevVSetBackup();
      const tpl = document.createElement('template');
      tpl.innerHTML = html;

      const cards = [...tpl.content.children].filter(x => x.classList && x.classList.contains('c'));
      const backupRegex = /Pläne\s*&\s*Verlauf\s*sichern|Pläne\s*sichern|Backup\s*plans|Verlauf\s*sichern|Backup\s*history/i;
      const matching = cards.filter(c => {
        const heading = c.querySelector(':scope > h3, :scope > details > summary')?.textContent || '';
        return backupRegex.test(heading);
      });

      const targetCard = matching[0];
      const hubHtml = buildUnifiedBackupHubInner();
      if (targetCard) {
        targetCard.innerHTML = hubHtml;
        for (let i = 1; i < matching.length; i++) matching[i].remove();
      } else {
        const card = document.createElement('div');
        card.className = 'c';
        card.innerHTML = hubHtml;
        const privacyCard = cards.find(c => /Datenschutz|Privacy|Impressum|Imprint/i.test(c.textContent || ''));
        if (privacyCard) privacyCard.before(card);
        else tpl.content.appendChild(card);
      }

      return tpl.innerHTML;
    };
  }
})();
