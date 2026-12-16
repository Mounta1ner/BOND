/* BOND Sport-Einstufungstest (Magazin „So fit sollten Sie sein“ + ACSM/ACE Altersnormen), Plan „Fit für dein Alter“ & Plan „Abnehmen & Fettverbrennung“ */
(function () {
  'use strict';

  // Exakte Werte aus den altersgestaffelten Fitness-Tabellen („mit 20“ bis „mit 70“) + ergänzte Balance-Norm
  const AGE_NORMS = [
    {
      minAge: 14, maxAge: 29, label: 'Mit 20 (14–29 Jahre)',
      gutZuWissen: 'Mithilfe eines aktiven Lebensstils setzt du jetzt den Grundstein, um alle Alltagssituationen kraftvoll zu meistern.',
      pushupStandard: [1, 5, 10],
      pushupModified: [10, 15, 25],
      plank: [60, 90, 120],
      squat: [25, 30, 40],
      burpee: [30, 35, 40],
      step: [40, 50, 60],
      balance: [30, 40, 55],
      rotationOpts: ['Knie sind unter 25° vom Boden entfernt (Schultern & Ellbogen am Boden)', 'Knie sind unter 15° vom Boden entfernt (Schultern & Ellbogen am Boden)', 'Knie berühren den Boden (Schultern & Ellbogen am Boden)'],
      heelsitOpts: ['Oberkörper zurückgebeugt, bis Ellbogen 90° gebeugt', 'Oberkörper zurückgebeugt, bis Ellbogen unter 10 cm vom Boden entfernt', 'Oberkörper zurückgebeugt, bis Ellbogen den Boden berühren']
    },
    {
      minAge: 30, maxAge: 39, label: 'Mit 30 (30–39 Jahre)',
      gutZuWissen: 'Ab dem 30. Lebensjahr lohnt es sich, mit regelmäßigem Sport ein starkes Fundament für dauerhafte Gesundheit zu setzen.',
      pushupStandard: [1, 4, 8],
      pushupModified: [8, 12, 20],
      plank: [40, 60, 90],
      squat: [25, 30, 40],
      burpee: [30, 35, 40],
      step: [40, 50, 60],
      balance: [28, 38, 55],
      rotationOpts: ['Knie sind unter 25° vom Boden entfernt (Schultern & Ellbogen am Boden)', 'Knie sind unter 15° vom Boden entfernt (Schultern & Ellbogen am Boden)', 'Knie berühren den Boden (Schultern & Ellbogen am Boden)'],
      heelsitOpts: ['Oberkörper zurückgebeugt, bis Ellbogen 90° gebeugt', 'Oberkörper zurückgebeugt, bis Ellbogen unter 10 cm vom Boden entfernt', 'Oberkörper zurückgebeugt, bis Ellbogen den Boden berühren']
    },
    {
      minAge: 40, maxAge: 49, label: 'Mit 40 (40–49 Jahre)',
      gutZuWissen: 'Speziell ein gezieltes Kraft- und Rumpftraining, um das Bindegewebe und die Gelenke zu stützen, sollte ab 40 regelmäßig stattfinden.',
      pushupStandard: [0, 3, 5],
      pushupModified: [6, 10, 15],
      plank: [30, 45, 60],
      squat: [15, 20, 25],
      burpee: [20, 25, 30],
      step: [15, 20, 30],
      balance: [25, 35, 50],
      rotationOpts: ['Knie sind unter 45° vom Boden entfernt (Schultern & Ellbogen am Boden)', 'Knie sind unter 35° vom Boden entfernt (Schultern & Ellbogen am Boden)', 'Knie sind unter 15° vom Boden entfernt (Schultern & Ellbogen am Boden)'],
      heelsitOpts: ['Oberkörper zurückgebeugt, bis Ellbogen unter 20 cm vom Boden entfernt', 'Oberkörper zurückgebeugt, bis Ellbogen unter 15 cm vom Boden entfernt', 'Oberkörper zurückgebeugt, bis Ellbogen unter 10 cm vom Boden entfernt']
    },
    {
      minAge: 50, maxAge: 59, label: 'Mit 50 (50–59 Jahre)',
      gutZuWissen: 'Neben Ausdauertraining gehört Krafttraining jetzt fest zu einem gesunden Lebensstil, um Muskelmasse und Kraft zu erhalten.',
      pushupStandard: [0, 1, 3],
      pushupModified: [5, 8, 12],
      plank: [15, 30, 45],
      squat: [10, 15, 20],
      burpee: [15, 20, 25],
      step: [10, 15, 25],
      balance: [20, 30, 45],
      rotationOpts: ['Knie unter 45° vom Boden, Schultern am Boden, Ellbogen leicht angehoben', 'Knie unter 35° vom Boden, Schultern am Boden, Ellbogen leicht angehoben', 'Knie sind unter 25° vom Boden entfernt (Schultern & Ellbogen am Boden)'],
      heelsitOpts: ['Fersensitz, Oberkörper aufrecht', 'Oberkörper zurückgebeugt, bis Ellbogen ca. 100° gebeugt', 'Oberkörper zurückgebeugt, bis Ellbogen ca. 90° gebeugt']
    },
    {
      minAge: 60, maxAge: 69, label: 'Mit 60 (60–69 Jahre)',
      gutZuWissen: 'Ohne gezielte Bewegung lässt die Muskelkraft ab 60 schneller nach – kontinuierliches Training hält Kraft, Balance und Alltagsmobilität hoch.',
      pushupStandard: [0, 0, 1],
      pushupModified: [4, 6, 10],
      plank: [10, 20, 30],
      squat: [5, 10, 15],
      burpee: [10, 15, 20],
      step: [8, 10, 20],
      balance: [12, 20, 35],
      rotationOpts: ['Knie unter 55° vom Boden, Schultern am Boden, Ellbogen leicht angehoben', 'Knie unter 45° vom Boden, Schultern am Boden, Ellbogen leicht angehoben', 'Knie sind unter 35° vom Boden entfernt (Schultern & Ellbogen am Boden)'],
      heelsitOpts: ['Fersensitz locker möglich', 'Fersensitz, Oberkörper aufrecht', 'Oberkörper zurückgebeugt, bis Ellbogen ca. 100° gebeugt']
    },
    {
      minAge: 70, maxAge: 99, label: 'Mit 70+ (ab 70 Jahre)',
      gutZuWissen: 'Kraft- und Gleichgewichtstraining hilft, Alltagsbelastungen sicher zu meistern und lange selbstständig mobil zu bleiben.',
      pushupStandard: [0, 0, 1],
      pushupModified: [3, 5, 8],
      plank: [5, 10, 20],
      squat: [3, 5, 12],
      burpee: [5, 10, 15],
      step: [4, 8, 15],
      balance: [8, 12, 25],
      rotationOpts: ['Knie unter 75° vom Boden, Schultern am Boden, Ellbogen leicht angehoben', 'Knie unter 55° vom Boden, Schultern am Boden, Ellbogen leicht angehoben', 'Knie sind unter 45° vom Boden entfernt (Schultern & Ellbogen am Boden)'],
      heelsitOpts: ['Fersensitz mit leicht nach vorne gebeugtem Oberkörper möglich', 'Fersensitz ohne Beschwerden möglich', 'Fersensitz, Oberkörper aufrecht']
    }
  ];

  const STATIONS = [
    {
      key: 'pushup', exId: 'e4', name: 'Liegestütz', title: '1. Kraft · Liegestütz', unit: 'Wdh.', kind: 'reps', maxCap: 200,
      cueStandard: 'Klassische Liegestütze auf den Zehenspitzen sauber am Stück.',
      cueModified: 'Liegestütze auf den Knien sauber am Stück.'
    },
    {
      key: 'plank', exId: 'e5', name: 'Unterarmstütz (Plank)', title: '2. Rumpf · Plank halten', unit: 'Sek.', kind: 'stopwatch', maxCap: 600,
      cue: 'Auf Unterarmen und Zehenspitzen eine gerade Linie sauber halten.'
    },
    {
      key: 'squat', exId: 'e0', name: 'Kniebeuge', title: '3. Beine · Kniebeugen', unit: 'Wdh.', kind: 'reps', maxCap: 300,
      cue: 'Saubere klassische Kniebeugen am Stück bis zur Ermüdung.'
    },
    {
      key: 'burpee', exId: 'e96', name: 'Burpees (1 Min.)', title: '4. Ganzkörper · Burpees in 1 Min.', unit: 'Wdh./Min', kind: 'countdown60', maxCap: 120,
      cue: 'So viele saubere Burpees wie möglich in 60 Sekunden (ab 60 J. gerne ohne Sprung).'
    },
    {
      key: 'step', exId: 'e9', name: 'Stufentest (1 Min.)', title: '5. Ausdauer · Stufentest in 1 Min.', unit: 'Schritte/Min', kind: 'countdown60', maxCap: 150,
      cue: '60 Sekunden lang zügig auf eine Treppenstufe oder Step auf- und absteigen, volle Stufen zählen.'
    },
    {
      key: 'rotation', exId: 'e24', name: 'Rumpfdrehung', title: '6. Mobilität · Rumpfdrehung (Rückenlage)', unit: 'Stufe', kind: 'choice3',
      cue: 'In Rückenlage Arme zur Seite, angewinkelte Beine langsam seitlich absenken. Wähle den Punkt, den du sauber erreichst:'
    },
    {
      key: 'heelsit', exId: 'e146', name: 'Fersensitz-Dehnung', title: '7. Beweglichkeit · Fersensitz', unit: 'Stufe', kind: 'choice3',
      cue: 'Auf die Fersen setzen und den Oberkörper kontrolliert nach hinten neigen. Wähle deine erreichbare Position:'
    },
    {
      key: 'balance', exId: 'e19', name: 'Einbeinstand (Zusatz)', title: '8. Balance · Einbeinstand', unit: 'Sek.', kind: 'stopwatch', maxCap: 120,
      cue: 'Augen offen, Hände an der Hüfte – sicherer Stand auf einem Bein (bis 60 Sek.).'
    }
  ];

  const REST_BETWEEN_STATIONS_SEC = 180;
  let flow = null;

  function ensureAssessmentState() {
    if (typeof S === 'undefined' || !S) return;
    if (!S.fitnessAssessment || typeof S.fitnessAssessment !== 'object') {
      S.fitnessAssessment = { updatedAt: null, scores: {}, history: [] };
    }
    if (!S.fitnessAssessment.scores || typeof S.fitnessAssessment.scores !== 'object') S.fitnessAssessment.scores = {};
    if (!Array.isArray(S.fitnessAssessment.history)) S.fitnessAssessment.history = [];
    if (S.fitnessRefMode !== 'modified' && S.fitnessRefMode !== 'standard') S.fitnessRefMode = 'standard';
  }

  function normForAge(age) {
    const a = Number(age) || 35;
    return AGE_NORMS.find(b => a >= b.minAge && a <= b.maxAge) || AGE_NORMS[1];
  }

  function thresholdsFor(stationKey, norm, refMode) {
    if (stationKey === 'pushup') return refMode === 'modified' ? norm.pushupModified : norm.pushupStandard;
    if (stationKey === 'rotation' || stationKey === 'heelsit') return [1, 2, 3];
    return norm[stationKey] || [5, 10, 20];
  }

  const DUMBBELL_SVG = '<svg class="bond-min-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:16px;height:16px;display:inline-block;vertical-align:middle;color:var(--ac);flex-shrink:0"><path d="M3 9v6M6 6.5v11M18 6.5v11M21 9v6M6 12h12"/></svg>';

  function dumbbellRatingHtml(tier) {
    const n = tier >= 3 ? 3 : tier === 2 ? 2 : 1;
    return `<span style="display:inline-flex;align-items:center;gap:2px;vertical-align:middle;flex-shrink:0" aria-label="${n} von 3 Hanteln">${DUMBBELL_SVG.repeat(n)}</span>`;
  }

  function evaluateFitness(age, refMode, scores) {
    const norm = normForAge(age);
    const details = [];
    let sumTiers = 0;
    let count = 0;
    let minTier = 3;
    let weakest = null;
    let lowestRatio = Infinity;

    STATIONS.forEach(st => {
      const val = Number(scores?.[st.key]);
      if (!Number.isFinite(val) || val < 0) return;
      if (st.kind === 'choice3' && val < 1) return;
      const [okMin, goodMin, veryGoodMin] = thresholdsFor(st.key, norm, refMode);
      const tier = st.kind === 'choice3'
        ? Math.min(3, Math.max(1, Math.round(val)))
        : (val >= veryGoodMin ? 3 : val >= goodMin ? 2 : 1);
      const ratio = val / Math.max(1, veryGoodMin);
      sumTiers += tier;
      count++;
      if (tier < minTier) minTier = tier;
      if (ratio < lowestRatio) {
        lowestRatio = ratio;
        weakest = { ...st, value: val, tier, okMin, goodMin, veryGoodMin, ratio };
      }
      details.push({ ...st, value: val, tier, okMin, goodMin, veryGoodMin, ratio });
    });

    if (!count) return null;
    const avgTier = Math.round(sumTiers / count);
    // Wenn einzelne Schwachstellen nur 1 Smiley haben, Gesamteinstufung maximal 2/3, um gezielt daran zu arbeiten
    const overallTier = minTier === 1 ? Math.min(2, avgTier) : avgTier;
    const levelMap = { 1: 'Anfänger', 2: 'Amateur', 3: 'Fortgeschritten' };
    const statusLabel = overallTier === 3
      ? 'Sehr gut für dein Alter (3/3 · Ziel Fortgeschritten erreicht)'
      : overallTier === 2
        ? 'Gut · Solide Basis (2/3 · Stufe Amateur)'
        : 'Bitte aufpassen · Einstieg & Aufbau (1/3 · Stufe Anfänger)';

    return {
      age: Number(age) || 35,
      ageLabel: norm.label,
      gutZuWissen: norm.gutZuWissen,
      refMode,
      overallTier,
      recommendedLevel: levelMap[overallTier] || 'Anfänger',
      statusLabel,
      details,
      weakest
    };
  }

  function stopFlowTimers() {
    if (flow?.timerId) {
      clearInterval(flow.timerId);
      flow.timerId = null;
    }
  }

  function fmtTimerSec(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function closeModalClean() {
    stopFlowTimers();
    flow = null;
    if (typeof v27CloseModal === 'function') v27CloseModal();
  }

  function renderSetupView() {
    ensureAssessmentState();
    const ageVal = Number(S.age) || '';
    const refMode = S.fitnessRefMode === 'modified' ? 'modified' : 'standard';
    const prevScores = S.fitnessAssessment.scores || {};

    v27Modal(`
      <h2>🧭 Sport-Einstufungstest</h2>
      <p class="mu" style="margin-top:0">Basiert auf den altersgestaffelten Vorgaben („So fit sollten Sie sein“ · 1–3 Hantel-Bewertung) über Kraft, Rumpf, Ausdauer &amp; Mobilität.</p>
      <div class="r" style="gap:8px;margin-bottom:8px">
        <label style="flex:1">Dein Alter (Pflichtfeld)
          <input id="ftAgeInput" type="number" min="14" max="99" step="1" placeholder="z. B. 35" value="${ageVal}">
        </label>
        <label style="flex:1">Liegestütz-Norm
          <select id="ftRefSelect">
            <option value="standard" ${refMode === 'standard' ? 'selected' : ''}>Klassisch (Zehenspitzen)</option>
            <option value="modified" ${refMode === 'modified' ? 'selected' : ''}>Auf Knien (Modifiziert)</option>
          </select>
        </label>
      </div>
      <div style="margin:10px 0;padding:10px;border-radius:12px;background:var(--bg);border:1px solid var(--bd);max-height:240px;overflow:auto">
        <div style="font-size:13px;font-weight:700;margin-bottom:6px">Test-Stationen auswählen</div>
        ${STATIONS.map(st => {
          const prev = prevScores[st.key];
          const defChecked = st.key !== 'balance'; // 7 Magazin-Tests standardmäßig aktiv, Einbeinstand optional
          return `
            <label class="r" style="align-items:center;gap:8px;margin:5px 0">
              <input type="checkbox" class="ftStationChk" value="${st.key}" ${defChecked ? 'checked' : ''} style="width:auto">
              <span style="flex:1"><b>${esc(st.name)}</b> <span class="mu" style="font-size:11px">(${st.unit})</span></span>
              ${Number.isFinite(Number(prev)) && prev > 0 ? `<span class="pill" style="font-size:11px">Zuletzt: ${prev}</span>` : ''}
            </label>`;
        }).join('')}
      </div>
      <div class="r" style="gap:8px;margin-top:12px">
        <button type="button" class="b" style="flex:1" onclick="v3StartFitnessFlow()">▶ Test starten</button>
        <button type="button" class="chip" onclick="v3CloseFitnessFlow()">Abbrechen</button>
      </div>
    `, false);
  }

  function renderActiveStation() {
    if (!flow) return;
    stopFlowTimers();
    const st = flow.selected[flow.idx];
    const exObj = typeof ex === 'function' ? ex(st.exId) : null;
    const norm = normForAge(S.age);
    const [okMin, goodMin, veryGoodMin] = thresholdsFor(st.key, norm, S.fitnessRefMode);
    const cue = st.key === 'pushup'
      ? (S.fitnessRefMode === 'modified' ? st.cueModified : st.cueStandard)
      : st.cue;
    const prevVal = S.fitnessAssessment?.scores?.[st.key];
    let controlHtml = '';

    if (st.kind === 'stopwatch') {
      controlHtml = `
        <div style="text-align:center;margin:10px 0">
          <div id="ftSwDisplay" style="font-size:38px;font-weight:800;font-variant-numeric:tabular-nums">00:00</div>
          <div class="r" style="justify-content:center;gap:8px;margin-top:8px">
            <button type="button" class="b" id="ftSwBtn" onclick="v3FitnessToggleStopwatch()">▶ Stoppuhr starten</button>
            <button type="button" class="chip" onclick="v3FitnessResetStopwatch()">Reset</button>
          </div>
        </div>
        <label>Erreichte Sekunden<input id="ftValInput" type="number" min="0" max="${st.maxCap}" step="1" value="${Number.isFinite(Number(prevVal)) ? prevVal : ''}"></label>`;
    } else if (st.kind === 'countdown60') {
      controlHtml = `
        <div style="text-align:center;margin:8px 0">
          <div class="r" style="justify-content:center;align-items:center;gap:12px;margin-bottom:6px">
            <span id="ft60Clock" style="font-size:28px;font-weight:800;font-variant-numeric:tabular-nums">01:00</span>
            <button type="button" class="b g" id="ft60Btn" onclick="v3FitnessToggle60s()">▶ 60s Start</button>
          </div>
          <button type="button" class="v27Counter" id="ftTapBtn" onclick="v3FitnessTapRep()" style="height:110px;font-size:48px">${flow.tempCount || 0}</button>
          <div class="r" style="justify-content:center;gap:8px;margin-top:6px">
            <button type="button" class="chip" onclick="v3FitnessTapMinus()">−1</button>
            <span class="mu" style="font-size:12px">Während der 60 Sek. zählen oder unten eintragen</span>
          </div>
        </div>
        <label>Geschaffte Anzahl in 1 Minute<input id="ftValInput" type="number" min="0" max="${st.maxCap}" step="1" value="${flow.tempCount || (Number.isFinite(Number(prevVal)) ? prevVal : '')}" oninput="v3FitnessSyncRep(this.value)"></label>`;
    } else if (st.kind === 'choice3') {
      const opts = st.key === 'rotation' ? norm.rotationOpts : norm.heelsitOpts;
      const curSel = Number(prevVal) >= 1 && Number(prevVal) <= 3 ? Number(prevVal) : 2;
      controlHtml = `
        <div style="display:flex;flex-direction:column;gap:8px;margin:10px 0">
          ${[3, 2, 1].map(tier => `
            <label class="r" style="align-items:flex-start;gap:8px;padding:10px;border-radius:10px;border:1px solid var(--bd);background:var(--bg);margin:0;cursor:pointer">
              <input type="radio" name="ftChoice3" value="${tier}" ${curSel === tier ? 'checked' : ''} style="width:auto;margin-top:3px">
              <span><b>${dumbbellRatingHtml(tier)} (${tier}/3)</b><br><span class="mu" style="font-size:12px">${esc(opts[tier - 1] || '')}</span></span>
            </label>`).join('')}
        </div>`;
    } else {
      controlHtml = `
        <div style="text-align:center;margin:10px 0">
          <button type="button" class="v27Counter" id="ftTapBtn" onclick="v3FitnessTapRep()" style="height:120px;font-size:50px">${flow.tempCount || 0}</button>
          <div class="r" style="justify-content:center;gap:8px;margin-top:6px">
            <button type="button" class="chip" onclick="v3FitnessTapMinus()">−1</button>
            <span class="mu" style="font-size:12px">Antippen oder unten direkt eingeben</span>
          </div>
        </div>
        <label>Geschaffte Wiederholungen<input id="ftValInput" type="number" min="0" max="${st.maxCap}" step="1" value="${flow.tempCount || (Number.isFinite(Number(prevVal)) ? prevVal : '')}" oninput="v3FitnessSyncRep(this.value)"></label>`;
    }

    const goalChipHtml = st.kind === 'choice3'
      ? `${dumbbellRatingHtml(3)} <span>= maximale Position</span>`
      : `${dumbbellRatingHtml(1)} <span>${esc(okMin)}</span> · ${dumbbellRatingHtml(2)} <span>${esc(goodMin)}</span> · ${dumbbellRatingHtml(3)} <span>${esc(veryGoodMin)} ${esc(st.unit)}</span>`;

    v27Modal(`
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="mu" style="font-size:12px">Station ${flow.idx + 1} / ${flow.selected.length}</span>
        <span class="pill" style="font-size:11px;display:inline-flex;align-items:center;gap:4px;flex-wrap:wrap">${goalChipHtml}</span>
      </div>
      <h2 style="margin:6px 0 8px">${esc(st.title)}</h2>
      ${exObj && typeof fig === 'function' ? `<div class="r" style="justify-content:center;gap:12px;margin:4px 0 8px">${fig(exObj, 0, 84)}${fig(exObj, 1, 84)}</div>` : ''}
      <p class="mu" style="font-size:13px;margin:0 0 8px">${esc(cue)}</p>
      ${controlHtml}
      <div class="r" style="gap:8px;margin-top:12px">
        <button type="button" class="b" style="flex:1" onclick="v3FitnessSaveStation()">✓ Ergebnis übernehmen</button>
        <button type="button" class="chip" onclick="v3CloseFitnessFlow()">Beenden</button>
      </div>
    `, false);
  }

  function renderRestScreen() {
    if (!flow) return;
    stopFlowTimers();
    const prevSt = flow.selected[flow.idx - 1];
    const nextSt = flow.selected[flow.idx];
    // Vor reinen Beweglichkeitstests genügen 30 Sek., vor Kraft-/Ausdauerbelastung 3 Min. Erholung
    flow.restLeft = nextSt.kind === 'choice3' || prevSt?.kind === 'choice3' ? 30 : REST_BETWEEN_STATIONS_SEC;

    v27Modal(`
      <h2>⏳ Kurze Erholungspause</h2>
      <p class="mu" style="margin-top:0">${flow.restLeft >= 120 ? '3 Minuten Erholung verhindern Vorermüdung zwischen Muskelausdauer-Tests (ACSM).' : 'Kurz durchatmen, gleich geht es mit der Beweglichkeits-Station weiter.'}</p>
      <div id="ftRestClock" style="font-size:48px;font-weight:800;text-align:center;margin:16px 0;font-variant-numeric:tabular-nums">${fmtTimerSec(flow.restLeft)}</div>
      <div class="mu" style="text-align:center;margin-bottom:14px">Danach folgt: <b>${esc(nextSt.title)}</b></div>
      <div class="r" style="gap:8px">
        <button type="button" class="b g" style="flex:1" onclick="v3FitnessSkipRest()">⏭ Pause überspringen</button>
        <button type="button" class="chip" onclick="v3CloseFitnessFlow()">Abbrechen</button>
      </div>
    `, false);

    flow.timerId = setInterval(() => {
      if (!flow) return;
      flow.restLeft--;
      const el = document.getElementById('ftRestClock');
      if (el) el.textContent = fmtTimerSec(flow.restLeft);
      if (flow.restLeft <= 0) {
        stopFlowTimers();
        renderActiveStation();
      }
    }, 1000);
  }

  function renderResultScreen() {
    ensureAssessmentState();
    const ev = evaluateFitness(S.age, S.fitnessRefMode, S.fitnessAssessment.scores);
    if (!ev) { closeModalClean(); return; }

    const barsHtml = ev.details.map(d => {
      const pct = d.kind === 'choice3'
        ? Math.round((d.value / 3) * 100)
        : Math.min(100, Math.round((d.value / Math.max(1, d.veryGoodMin)) * 100));
      const valTxt = d.kind === 'choice3'
        ? `Stufe ${d.value}/3`
        : `${d.value} / ${d.veryGoodMin} ${d.unit}`;
      return `
        <div style="margin:9px 0">
          <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;font-size:13px">
            <b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.name)}</b>
            <span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap"><b>${esc(valTxt)}</b>${dumbbellRatingHtml(d.tier)}</span>
          </div>
          <div class="bar" style="height:6px;margin-top:4px"><i style="width:${pct}%"></i></div>
        </div>`;
    }).join('');

    const coachTip = ev.overallTier === 3
      ? 'Topfit: Alle getesteten Bereiche erreichen 3 Hanteln („Sehr gut“) für dein Alter!'
      : `Schwachstellen-Fokus: Konzentriere dich besonders auf <b>${esc(ev.weakest?.name || '')}</b>. Der Plan „Fit für dein Alter“ startet bei deinem echten Ist-Stand (~70 %), um dich ohne Überforderung auf Stufe „Fortgeschritten“ (3/3) zu bringen.`;

    v27Modal(`
      <h2>🏆 Sport-Auswertung · ${esc(ev.ageLabel)}</h2>
      <div style="padding:10px 12px;border-radius:12px;background:var(--bg);border:1px solid var(--ac);margin-bottom:10px">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:15px;font-weight:800">${dumbbellRatingHtml(ev.overallTier)}<span>${esc(ev.statusLabel)}</span></div>
        <div class="mu" style="font-size:12px;margin-top:4px">Neue Standard-Stufe für künftige Pläne: <b>${esc(ev.recommendedLevel)}</b> · Ziel: <b>Fortgeschritten (3/3)</b></div>
      </div>
      <div class="mu" style="font-size:12px;margin-bottom:8px;line-height:1.4"><b>Gut zu wissen:</b> ${esc(ev.gutZuWissen)}</div>
      <div style="max-height:220px;overflow:auto;padding-right:2px">${barsHtml}</div>
      <p style="font-size:13px;margin:10px 0;line-height:1.45">${coachTip}</p>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px">
        <button type="button" class="b" style="width:100%" onclick="v3CreateAgeFitPlan()">🎯 Plan „Fit für Alter“</button>
        <button type="button" class="b g" style="width:100%" onclick="v3ApplyFitnessLevelToAllPlans()">⚡ Auf alle Pläne</button>
        <button type="button" class="b g" style="width:100%" onclick="v3CreateWeightLossPlan()">🔥 Abnehm-Plan</button>
        <button type="button" class="chip" style="width:100%;text-align:center" onclick="v3CloseFitnessFlow()">Schließen</button>
      </div>
    `, false);
  }

  window.v3OpenFitnessTest = function () { renderSetupView(); };
  window.v3CloseFitnessFlow = function () { closeModalClean(); };

  window.v3StartFitnessFlow = function () {
    ensureAssessmentState();
    const ageRaw = Number(document.getElementById('ftAgeInput')?.value);
    if (!Number.isFinite(ageRaw) || ageRaw < 14 || ageRaw > 99) {
      if (typeof toast === 'function') toast('Bitte zuerst dein Alter (14–99 Jahre) eingeben');
      return;
    }
    S.age = Math.round(ageRaw);
    S.fitnessRefMode = document.getElementById('ftRefSelect')?.value === 'modified' ? 'modified' : 'standard';

    const checkedKeys = [...document.querySelectorAll('.ftStationChk:checked')].map(x => x.value);
    const selected = STATIONS.filter(st => checkedKeys.includes(st.key));
    if (!selected.length) {
      if (typeof toast === 'function') toast('Bitte mindestens eine Station auswählen');
      return;
    }
    if (typeof save === 'function') save();

    flow = { selected, idx: 0, tempCount: 0, swSec: 0, swRunning: false, cdLeft: 60, cdRunning: false, timerId: null, restLeft: REST_BETWEEN_STATIONS_SEC };
    renderActiveStation();
  };

  window.v3FitnessToggleStopwatch = function () {
    if (!flow) return;
    flow.swRunning = !flow.swRunning;
    const btn = document.getElementById('ftSwBtn');
    if (btn) btn.textContent = flow.swRunning ? '⏸ Pause' : '▶ Weiter';
    stopFlowTimers();
    if (flow.swRunning) {
      flow.timerId = setInterval(() => {
        if (!flow || !flow.swRunning) return;
        flow.swSec++;
        const disp = document.getElementById('ftSwDisplay');
        const inp = document.getElementById('ftValInput');
        if (disp) disp.textContent = fmtTimerSec(flow.swSec);
        if (inp) inp.value = flow.swSec;
      }, 1000);
    }
  };

  window.v3FitnessResetStopwatch = function () {
    if (!flow) return;
    flow.swRunning = false;
    stopFlowTimers();
    flow.swSec = 0;
    const disp = document.getElementById('ftSwDisplay');
    const inp = document.getElementById('ftValInput');
    const btn = document.getElementById('ftSwBtn');
    if (disp) disp.textContent = '00:00';
    if (inp) inp.value = '';
    if (btn) btn.textContent = '▶ Stoppuhr starten';
  };

  window.v3FitnessToggle60s = function () {
    if (!flow) return;
    flow.cdRunning = !flow.cdRunning;
    const btn = document.getElementById('ft60Btn');
    if (btn) btn.textContent = flow.cdRunning ? '⏸ Pause' : '▶ Weiter';
    stopFlowTimers();
    if (flow.cdRunning) {
      flow.timerId = setInterval(() => {
        if (!flow || !flow.cdRunning) return;
        flow.cdLeft = Math.max(0, flow.cdLeft - 1);
        const disp = document.getElementById('ft60Clock');
        if (disp) disp.textContent = fmtTimerSec(flow.cdLeft);
        if (flow.cdLeft <= 0) {
          flow.cdRunning = false;
          stopFlowTimers();
          if (btn) btn.textContent = '✓ Zeit um';
          if (typeof navigator !== 'undefined' && navigator.vibrate) try { navigator.vibrate([120, 80, 120]); } catch (_) {}
          if (typeof toast === 'function') toast('⏱️ 60 Sekunden sind um!');
        }
      }, 1000);
    }
  };

  window.v3FitnessTapRep = function () {
    if (!flow) return;
    flow.tempCount = (flow.tempCount || 0) + 1;
    const b = document.getElementById('ftTapBtn');
    const inp = document.getElementById('ftValInput');
    if (b) b.textContent = flow.tempCount;
    if (inp) inp.value = flow.tempCount;
  };

  window.v3FitnessTapMinus = function () {
    if (!flow) return;
    flow.tempCount = Math.max(0, (flow.tempCount || 0) - 1);
    const b = document.getElementById('ftTapBtn');
    const inp = document.getElementById('ftValInput');
    if (b) b.textContent = flow.tempCount;
    if (inp) inp.value = flow.tempCount;
  };

  window.v3FitnessSyncRep = function (v) {
    if (!flow) return;
    flow.tempCount = Math.max(0, Math.round(Number(v) || 0));
    const b = document.getElementById('ftTapBtn');
    if (b) b.textContent = flow.tempCount;
  };

  window.v3FitnessSaveStation = function () {
    if (!flow) return;
    ensureAssessmentState();
    stopFlowTimers();
    const st = flow.selected[flow.idx];
    let val = 0;
    if (st.kind === 'choice3') {
      const checked = document.querySelector('input[name="ftChoice3"]:checked');
      val = Math.min(3, Math.max(1, Number(checked?.value) || 1));
    } else {
      val = Math.max(0, Math.min(st.maxCap, Math.round(Number(document.getElementById('ftValInput')?.value) || 0)));
    }
    S.fitnessAssessment.scores[st.key] = val;
    S.fitnessAssessment.updatedAt = new Date().toISOString();

    if (val > 0 && st.kind !== 'choice3') {
      S.exerciseHistory = Array.isArray(S.exerciseHistory) ? S.exerciseHistory : [];
      S.exerciseHistory.push({
        id: st.exId,
        name: st.name,
        at: S.fitnessAssessment.updatedAt,
        unit: st.kind === 'stopwatch' ? 'seconds' : 'reps',
        reps: st.kind === 'stopwatch' ? 0 : val,
        seconds: st.kind === 'stopwatch' ? val : 0,
        source: 'fitness_test'
      });
    }

    flow.idx++;
    flow.tempCount = 0;
    flow.swSec = 0;
    flow.swRunning = false;
    flow.cdLeft = 60;
    flow.cdRunning = false;

    if (flow.idx < flow.selected.length) {
      if (typeof save === 'function') save();
      renderRestScreen();
      return;
    }

    const ev = evaluateFitness(S.age, S.fitnessRefMode, S.fitnessAssessment.scores);
    if (ev) {
      S.defaultPlanLevel = ev.recommendedLevel;
      S.fitnessAssessment.history.push({
        at: S.fitnessAssessment.updatedAt,
        age: ev.age,
        refMode: ev.refMode,
        scores: { ...S.fitnessAssessment.scores },
        overallTier: ev.overallTier,
        recommendedLevel: ev.recommendedLevel
      });
      if (S.fitnessAssessment.history.length > 30) S.fitnessAssessment.history = S.fitnessAssessment.history.slice(-30);
    }
    if (typeof save === 'function') save();
    renderResultScreen();
    if (typeof render === 'function') render();
  };

  window.v3ApplyFitnessLevelToAllPlans = function () {
    ensureAssessmentState();
    const ev = S.age ? evaluateFitness(S.age, S.fitnessRefMode, S.fitnessAssessment.scores) : null;
    const targetLevel = ev?.recommendedLevel || S.defaultPlanLevel;
    if (!targetLevel) return;
    S.defaultPlanLevel = targetLevel;
    (S.plans || []).forEach(p => { p.level = targetLevel; });
    if (typeof save === 'function') save();
    closeModalClean();
    if (typeof toast === 'function') toast(`⚡ Stufe „${targetLevel}“ auf alle Pläne angewendet`);
    if (typeof render === 'function') render();
  };

  window.v3FitnessSkipRest = function () {
    if (!flow) return;
    stopFlowTimers();
    renderActiveStation();
  };

  // ---- Adaptiver Trainingsplan „Fit für dein Alter“ ----
  window.v3CreateAgeFitPlan = function () {
    ensureAssessmentState();
    if (!S.age) { renderSetupView(); return; }
    const ev = evaluateFitness(S.age, S.fitnessRefMode, S.fitnessAssessment.scores);
    const level = ev?.recommendedLevel || 'Anfänger';
    const lvlIdx = (typeof PROG_LEVELS !== 'undefined') ? Math.max(0, PROG_LEVELS.indexOf(level)) : 0;
    const setDelta = Math.floor(lvlIdx / 2);
    const repFactor = 1 + 0.08 * lvlIdx;
    const timeFactor = 1 + 0.12 * lvlIdx;
    const sc = S.fitnessAssessment.scores || {};
    const norm = normForAge(S.age);

    const calcBase = (measured, fallback, minVal, ratio, factor) => {
      const m = Number.isFinite(Number(measured)) && Number(measured) > 0 ? Number(measured) : fallback;
      return Math.max(minVal, Math.round((m * ratio) / factor));
    };

    const items = [
      { ex: 'e19', sets: Math.max(1, 2 - setDelta), reps: calcBase(sc.balance, norm.balance[1], 12, 0.72, timeFactor), kg: 0 },
      { ex: 'e4', sets: Math.max(1, 3 - setDelta), reps: calcBase(sc.pushup, thresholdsFor('pushup', norm, S.fitnessRefMode)[1], 4, 0.65, repFactor), kg: 0 },
      { ex: 'e0', sets: Math.max(1, 3 - setDelta), reps: calcBase(sc.squat, norm.squat[1], 8, 0.68, repFactor), kg: 0 },
      { ex: 'e9', sets: Math.max(1, 3 - setDelta), reps: calcBase(sc.step, norm.step[1], 10, 0.55, repFactor), kg: 0 },
      { ex: 'e5', sets: Math.max(1, 3 - setDelta), reps: calcBase(sc.plank, norm.plank[1], 12, 0.68, timeFactor), kg: 0 },
      { ex: 'e96', sets: Math.max(1, 2 - setDelta), reps: calcBase(sc.burpee, norm.burpee[0], 6, 0.38, repFactor), kg: 0 },
      { ex: 'e146', sets: 2, reps: 25, kg: 0 },
      { ex: 'e24', sets: 2, reps: 25, kg: 0 }
    ];

    const existing = (S.plans || []).find(p => p.planType === 'age_fit');
    if (existing) {
      existing.level = level;
      existing.days = [];
      existing.pw = 3;
      existing.items = items;
      if (typeof save === 'function') save();
      closeModalClean();
      if (typeof toast === 'function') toast(`🎯 Plan „Fit für dein Alter“ aktualisiert (Stufe: ${level})`);
      if (typeof go === 'function') go('today');
      return;
    }

    S.plans.push({
      id: 'p' + Date.now(),
      name: 'Fit für dein Alter',
      days: [],
      pw: 3,
      level,
      planType: 'age_fit',
      items
    });
    if (typeof save === 'function') save();
    closeModalClean();
    if (typeof toast === 'function') toast(`🎯 Plan „Fit für dein Alter“ erstellt (Start: ${level})`);
    if (typeof go === 'function') go('today');
  };

  // ---- Vorgefertigtes Programm „Abnehmen & Fettverbrennung“ (unabhängig vom Alter · Zuhause + Outdoor getrennt auf Home) ----
  window.v3CreateWeightLossPlan = function (explicitLevel) {
    ensureAssessmentState();
    const selVal = document.getElementById('wlPlanLvl')?.value;
    const level = explicitLevel || selVal || S.defaultPlanLevel || 'Anfänger';
    const isGentle = level === 'Anfänger';
    const items = [
      { ex: 'e0', sets: 3, reps: isGentle ? 12 : 16, kg: 0 },
      { ex: 'e4', sets: 3, reps: isGentle ? 6 : 10, kg: 0 },
      { ex: 'e9', sets: 3, reps: isGentle ? 12 : 16, kg: 0 },
      { ex: isGentle ? 'e3' : 'e34', sets: 3, reps: isGentle ? 12 : 16, kg: 0 },
      { ex: 'e5', sets: 3, reps: isGentle ? 25 : 40, kg: 0 },
      { ex: 'e96', sets: 2, reps: isGentle ? 6 : 10, kg: 0 }
    ];

    const existingPlan = (S.plans || []).find(p => p.planType === 'weight_loss');
    if (existingPlan) {
      existingPlan.name = 'Abnehmen · Zuhause (Kraft & Stoffwechsel)';
      existingPlan.level = level;
      existingPlan.days = [];
      existingPlan.pw = 3;
      existingPlan.items = items;
    } else {
      S.plans.push({
        id: 'p' + (Date.now() + 1),
        name: 'Abnehmen · Zuhause (Kraft & Stoffwechsel)',
        days: [],
        pw: 3,
        level,
        planType: 'weight_loss',
        items
      });
    }

    // Separate wöchentliche Outdoor-Aktivität auf Home, unabhängig vom Zuhause-Training abhakbar
    S.habits = Array.isArray(S.habits) ? S.habits : [];
    const existingHabit = S.habits.find(h => h && h.weightLossOutdoor);
    if (!existingHabit) {
      const h = {
        id: 'h_wl_out_' + Date.now(),
        name: 'Abnehmen · Outdoor (Zone 2 · 30–45 Min.)',
        mode: 'weekly',
        targetDays: [],
        weeklyTarget: 3,
        weightLossOutdoor: true,
        missedRate: 0,
        doneRate: 0,
        missedCount: 0,
        doneCount: 0,
        createdAt: new Date().toISOString()
      };
      if (typeof finance281Init === 'function') finance281Init(h, 'habit');
      S.habits.push(h);
    }

    if (typeof save === 'function') save();
    closeModalClean();
    if (typeof toast === 'function') toast(`🔥 Abnehm-Programm auf Home angelegt (Kraft Zuhause + Outdoor getrennt)`);
    if (typeof go === 'function') go('today');
  };

  function zone2BannerText() {
    if (typeof window.v3GetHrZones === 'function') {
      const z = window.v3GetHrZones(S?.age)?.zones?.[1];
      if (z?.bpmRange) return `🎯 Zone 2 (${z.bpmRange}) · Ganze Sätze flüssig sprechen`;
    }
    return '🎯 Zone 2 (60–70 %) · Ganze Sätze flüssig sprechen, Gehpausen erlaubt';
  }

  window.v3SetDefaultPlanLevelManual = function (lvl) {
    ensureAssessmentState();
    const valid = (typeof PROG_LEVELS !== 'undefined' && PROG_LEVELS.includes(lvl)) ? lvl : 'Anfänger';
    S.defaultPlanLevel = valid;
    if (typeof save === 'function') save();
    if (typeof toast === 'function') toast(`Standard-Stufe manuell auf „${valid}“ gesetzt`);
    if (typeof render === 'function') render();
  };

  window.v3RenderWeightLossPlanCard = function () {
    ensureAssessmentState();
    const plan = (S.plans || []).find(p => p.planType === 'weight_loss');
    const curLvl = plan ? getPlanLevel(plan) : (S.defaultPlanLevel || 'Anfänger');
    const lvls = (typeof PROG_LEVELS !== 'undefined') ? PROG_LEVELS : ['Anfänger', 'Amateur', 'Fortgeschritten', 'Intensiv'];
    const zHint = zone2BannerText().replace(/'/g, '');
    return `
      <div class="c">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0">🔥 Abnehmen · Fettverbrennung <span class="bond-count-pill">Zuhause &amp; Outdoor</span></h3>
            <p class="mu" style="margin:4px 0 0;font-size:12px">Unabhängig vom Alter nutzbar. Auf <b>Home</b> erscheinen zwei getrennte Punkte: <b>1) 3×/Wo. Kraft &amp; Stoffwechsel Zuhause</b> (Muskelerhalt) und <b>2) 3×/Wo. Outdoor Zone-2</b> („Laufen ohne Schnaufen“, 30–45 Min.) zum separaten Abhaken.</p>
          </div>
        </div>
        <div class="r" style="gap:6px;margin-top:10px;flex-wrap:wrap;align-items:center">
          ${!plan ? `<select id="wlPlanLvl" style="width:auto;min-width:130px">${lvls.map(l => `<option value="${esc(l)}" ${curLvl === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>` : ''}
          ${plan
            ? `<button type="button" class="b" onclick="if(typeof v3OpenPlayer==='function')v3OpenPlayer('${esc(plan.id)}');else go('today')">▶ Zuhause-Plan starten</button>`
            : `<button type="button" class="b" onclick="v3CreateWeightLossPlan()">+ Abnehm-Programm auf Home</button>`}
          ${typeof window.v3OutdoorStartSport === 'function' ? `<button type="button" class="b g" onclick="v3OutdoorStartSport('run',null,null,'${esc(zHint)}')">🏃 Outdoor Zone-2 starten</button>` : ''}
          ${typeof window.v3OutdoorOpenIntervalModal === 'function' ? `<button type="button" class="chip" onclick="v3OutdoorOpenIntervalModal('run',null,{warmupMin:5,highSec:60,lowSec:90,rounds:6,cooldownMin:5,easyBpm:148,fastBpm:168,metronomeOn:true,targetHint:'Fettstoffwechsel-Intervall: zügig statt Sprint (Zone 2–3)'})">🎵 Sanftes Fett-Intervall</button>` : ''}
        </div>
        ${typeof window.v3RenderZonesGuideHtml === 'function' ? window.v3RenderZonesGuideHtml(2, true) : ''}
      </div>`;
  };

  window.v3RenderFitnessBodyCta = function () {
    ensureAssessmentState();
    if (S.fitnessAssessment?.updatedAt) return '';
    return `
      <div class="c" style="margin:6px 0 10px;padding:10px 12px">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <b>🧭 Sport-Einstufungstest</b>
            <div class="mu" style="font-size:12px">Kraft, Rumpf, Ausdauer &amp; Mobilität nach Alters-Norm</div>
          </div>
          <button type="button" class="b" style="padding:7px 12px" onclick="v3OpenFitnessTest()">Test starten</button>
        </div>
      </div>`;
  };

  window.v3RenderAgeFitPlanCard = function () {
    ensureAssessmentState();
    const plan = (S.plans || []).find(p => p.planType === 'age_fit');
    const ev = S.age ? evaluateFitness(S.age, S.fitnessRefMode, S.fitnessAssessment.scores) : null;
    if (!plan && !ev) {
      return `
        <div class="c">
          <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <h3 style="margin:0">🧭 Fit für dein Alter</h3>
              <p class="mu" style="margin:4px 0 0;font-size:12px">Startet bei deinem heutigen Ist-Stand (altersnormierter Einstufungstest) und steigert dich schrittweise bis „Fortgeschritten (Sehr gut 3/3)“.</p>
            </div>
            <button type="button" class="b" onclick="v3OpenFitnessTest()">Einstufungstest starten</button>
          </div>
        </div>`;
    }
    return `
      <div class="c">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div>
            <h3 style="margin:0">🧭 Fit für dein Alter</h3>
            <div class="mu" style="font-size:12px">${ev ? `${dumbbellRatingHtml(ev.overallTier)} ${esc(ev.statusLabel)} · ` : ''}Plan-Stufe: <b>${esc(plan ? getPlanLevel(plan) : (ev?.recommendedLevel || 'Anfänger'))}</b> · Ziel: Fortgeschritten (3/3)</div>
          </div>
          <div class="r" style="gap:6px">
            ${plan ? `<button type="button" class="b" onclick="if(typeof v3OpenPlayer==='function')v3OpenPlayer('${esc(plan.id)}');else go('today')">▶ Starten</button>` : `<button type="button" class="b" onclick="v3CreateAgeFitPlan()">Plan anlegen</button>`}
            <button type="button" class="chip" onclick="v3OpenFitnessTest()">🔄 Neu testen</button>
          </div>
        </div>
      </div>`;
  };

  function buildEverydayFitnessTips(ev, isEn) {
    if (!ev || !Array.isArray(ev.details) || !ev.details.length) return [];
    const weakList = ev.details.filter(d => d.tier === 1);
    const focus = weakList.length
      ? weakList.slice().sort((a, b) => a.ratio - b.ratio).slice(0, 3)
      : ev.details.slice().sort((a, b) => a.ratio - b.ratio).slice(0, 2);

    const tipMap = {
      plank: isEn
        ? 'Core & posture: Actively brace your core before lifting bags, and take a 1-min standing/stretch break every 45–60 min at a desk.'
        : 'Rumpf & Haltung: Spanne beim Heben/Tragen bewusst den Bauch leicht an und unterbrich längeres Sitzen alle 45–60 Min. kurz im Stehen.',
      balance: isEn
        ? 'Ankle & knee stability: Practice 30–45 sec single-leg stance per foot daily (e.g. while brushing teeth) to protect joints and prevent slips.'
        : 'Sprunggelenk & Sturzschutz: Trainiere täglich 30–45 Sek. Einbeinstand pro Seite (z. B. beim Zähneputzen) für stabile Knie und Trittsicherheit.',
      rotation: isEn
        ? 'Spinal mobility: Seated work stiffens the upper back — do 60 sec gentle torso rotation in the morning/evening.'
        : 'Brustwirbelsäule: Langes Sitzen macht den Rücken fest — morgens oder abends 60 Sek. ruhige Rumpfdrehung einbauen.',
      heelsit: isEn
        ? 'Hip & quad flexibility: Regularly open hips and thighs after sitting (short calf/hip stretch) so lower back tension drops.'
        : 'Hüft- & Oberschenkel-Mobilität: Nach dem Sitzen kurz Hüftbeuger & Oberschenkel strecken, das entlastet spürbar den unteren Rücken.',
      squat: isEn
        ? 'Everyday leg power: Take stairs consciously and stand up from chairs driving cleanly through your heels without pushing off with your hands.'
        : 'Alltagskraft Beine: Nimm öfter Treppen statt Lift und steh vom Stuhl sauber über die Beine ohne Abstützen auf.',
      pushup: isEn
        ? 'Shoulder & upper-body stability: Do 2× daily 5–8 clean desk/wall push-ups in screen breaks to open rounded shoulders.'
        : 'Schultergürtel & Stützkraft: 2× täglich 5–8 saubere Tisch-/Wand-Liegestütze in Bildschirmpausen öffnen Brust und Schultern.',
      step: isEn
        ? 'Cardio reserve in daily life: Add 15–20 min brisk walking or cycling errands daily so stairs leave you calm.'
        : 'Herz-Kreislauf-Reserve: Täglich 15–20 Min. zügiges Gehen oder Alltagswege per Rad bauen mühelos Kondition für Treppen auf.',
      burpee: isEn
        ? 'Full-body resilience: Combine quick 10-min movement snacks on busy days rather than staying inactive.'
        : 'Ganzkörper-Belastbarkeit: An vollen Tagen lieber 10 Min. knackige Ganzkörper-Bewegung statt komplett auszulassen.'
    };

    const tips = focus.map(d => tipMap[d.key]).filter(Boolean);
    if (ev.overallTier === 3 && !weakList.length) {
      tips.push(isEn
        ? 'Keep variety high: All tested domains are on level 3/3 — alternate strength, mobility and easy Zone-2 movement.'
        : 'Alltags-Varianz halten: Alle getesteten Bereiche liegen auf 3/3 — wechsle zwischen Kraft, Mobilität und lockerer Ausdauer ab.');
    }
    return [...new Set(tips)];
  }

  window.v3RenderFitnessIchCard = function () {
    ensureAssessmentState();
    const isEn = typeof S === 'object' && S?.lang === 'en';
    const ev = S.age ? evaluateFitness(S.age, S.fitnessRefMode, S.fitnessAssessment.scores) : null;
    const curDefLvl = S.defaultPlanLevel || ev?.recommendedLevel || 'Anfänger';
    const lvls = (typeof PROG_LEVELS !== 'undefined') ? PROG_LEVELS : ['Anfänger', 'Amateur', 'Fortgeschritten', 'Intensiv', 'Intensiv L2', 'Intensiv L3', 'Intensiv L4'];
    const lastDate = S.fitnessAssessment?.updatedAt ? String(S.fitnessAssessment.updatedAt).slice(0, 10) : '';
    const runPlan = S?.outdoorPerfPlans?.run;
    const refMode = S?.fitnessRefMode === 'modified' ? 'modified' : 'standard';
    const hist = Array.isArray(S.fitnessAssessment?.history) ? S.fitnessAssessment.history : [];
    const firstHist = hist.length >= 2 ? hist[0] : null;

    let stationsHtml = '';
    let tipsHtml = '';
    if (ev && ev.details.length) {
      const rows = ev.details.map(d => {
        const pct = d.kind === 'choice3'
          ? Math.round((d.value / 3) * 100)
          : Math.min(100, Math.round((d.value / Math.max(1, d.veryGoodMin)) * 100));
        const valTxt = d.kind === 'choice3'
          ? `${isEn ? 'Level' : 'Stufe'} ${d.value}/3`
          : `${d.value} / ${d.veryGoodMin} ${d.unit}`;
        const prevVal = firstHist?.scores ? Number(firstHist.scores[d.key]) : NaN;
        const delta = Number.isFinite(prevVal) ? Math.round((d.value - prevVal) * 10) / 10 : 0;
        const deltaHtml = Number.isFinite(prevVal) && delta !== 0
          ? `<span class="pill" style="font-size:10px;padding:1px 6px;${delta > 0 ? 'background:rgba(22,163,74,.14);color:var(--ok)' : ''}">${delta > 0 ? '+' : ''}${delta}</span>`
          : '';
        return `
          <div style="margin:7px 0">
            <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;font-size:12px">
              <b style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.name)}</b>
              <span style="display:inline-flex;align-items:center;gap:5px;white-space:nowrap">${deltaHtml}<span>${esc(valTxt)}</span>${dumbbellRatingHtml(d.tier)}</span>
            </div>
            <div class="bar" style="height:5px;margin-top:3px"><i style="width:${pct}%"></i></div>
          </div>`;
      }).join('');

      stationsHtml = ev.details.length > 4
        ? `<details open style="margin-top:8px"><summary class="mu" style="cursor:pointer;font-size:12px;font-weight:700">${isEn ? 'Station breakdown' : 'Stations-Auswertung'} <span class="bond-count-pill">${ev.details.length}</span></summary><div style="margin-top:4px">${rows}</div></details>`
        : `<div style="margin-top:8px">${rows}</div>`;

      const tips = buildEverydayFitnessTips(ev, isEn);
      tipsHtml = `
        <div style="margin-top:10px;padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--bd)">
          <div style="font-size:12px;font-weight:700;margin-bottom:4px">🏡 ${isEn ? 'What to watch out for in everyday life' : 'Worauf du im Alltag achten solltest'}</div>
          <div class="mu" style="font-size:12px;line-height:1.45;margin-bottom:${tips.length ? '6px' : '0'}">${esc(ev.gutZuWissen)}</div>
          ${tips.map(tip => `<div style="font-size:12px;line-height:1.4;margin-top:4px">• ${esc(tip)}</div>`).join('')}
          ${ev.overallTier < 3 ? `<div style="margin-top:8px"><button type="button" class="chip on" style="font-size:12px" onclick="v3CreateAgeFitPlan()">🎯 ${isEn ? 'Create/update "Fit for your age" plan' : 'Plan „Fit für dein Alter“ anlegen'}</button></div>` : ''}
        </div>`;
    }

    const fitOpen = !!(typeof S === 'object' && S?.ui?.ichOpen?.fitness);
    const fitBadge = ev
      ? `${dumbbellRatingHtml(ev.overallTier)} <span>${esc(ev.recommendedLevel)}</span>`
      : `<span>${esc(curDefLvl)}</span>`;
    return `
      <div class="c">
        <details ${fitOpen ? 'open' : ''} ontoggle="S.ui=S.ui||{};S.ui.ichOpen=S.ui.ichOpen||{};S.ui.ichOpen.fitness=this.open;save()">
          <summary style="list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px">
            <span style="font-weight:700;font-size:15px">🧭 ${isEn ? 'Fitness Assessment & Everyday Check' : 'Fitness-Einstufungstest & Alltagscheck'}</span>
            <span class="r" style="gap:6px;flex-wrap:nowrap;flex-shrink:0">
              <span class="chip" style="font-size:11px;padding:2px 8px;display:inline-flex;align-items:center;gap:4px">${fitBadge}</span>
              <span class="mu" style="font-size:12px">▾</span>
            </span>
          </summary>
          <div style="margin-top:10px">
            <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <div class="mu" style="font-size:12px;flex:1;min-width:170px">${ev ? `${dumbbellRatingHtml(ev.overallTier)} ${esc(ev.statusLabel)} (${esc(ev.ageLabel)})${lastDate ? ` · ${lastDate}` : ''}` : (S.age ? (isEn ? `Age: ${S.age} · No assessment done yet` : `Alter: ${S.age} Jahre · Noch kein Sport-Test durchgeführt`) : (isEn ? 'Enter your age above for age-normalized results.' : 'Alter oben eintragen für altersnormierte Auswertung.'))}</div>
              <div class="r" style="gap:6px">
                <button type="button" class="b g" onclick="v3OpenFitnessTest()">${ev ? (isEn ? '🔄 Retest' : '🔄 Sport-Test') : (isEn ? '🧭 Start test' : '🧭 Sport-Test')}</button>
                ${typeof window.v3OutdoorStartSport === 'function' ? `<button type="button" class="chip" onclick="v3OutdoorStartSport('run',null,'run')">🏃 ${isEn ? 'Run test' : 'Lauftest'}</button>` : ''}
              </div>
            </div>
            ${stationsHtml}
            ${tipsHtml}
            ${runPlan?.baselineSpeedKmh ? `<div class="mu" style="font-size:12px;margin-top:8px">🏃 ${isEn ? 'Stored running base:' : 'Hinterlegte Lauf-Basis:'} <b>${Number(runPlan.baselineSpeedKmh).toFixed(1)} km/h</b>${runPlan.baselineLabel ? ` (${esc(runPlan.baselineLabel)})` : ''}</div>` : ''}
            <label style="margin-top:10px;font-size:12px">${isEn ? 'Fitness test reference (Push-ups)' : 'Fitness-Test Referenz (Liegestütz)'}
              <select id="ichFitnessRef" style="margin-top:4px" onchange="if(typeof setFitnessRefMode==='function')setFitnessRefMode(this.value)">
                <option value="standard" ${refMode === 'standard' ? 'selected' : ''}>${isEn ? 'Standard (toes)' : 'Standard (klassisch auf Zehenspitzen)'}</option>
                <option value="modified" ${refMode === 'modified' ? 'selected' : ''}>${isEn ? 'Modified (knees / ACSM women norm)' : 'Modifiziert (Knie-Liegestütz / ACSM Damen-Norm)'}</option>
              </select>
            </label>
            <div class="r" style="gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap">
              <label style="flex:1;min-width:170px;margin:0;font-size:12px">${isEn ? 'Active default intensity level' : 'Aktive Standard-Intensitätsstufe (manuell anpassbar)'}
                <select style="margin-top:4px" onchange="v3SetDefaultPlanLevelManual(this.value)">
                  ${lvls.map(l => `<option value="${esc(l)}" ${curDefLvl === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
                </select>
              </label>
              <button type="button" class="chip" style="margin-top:16px" onclick="v3ApplyFitnessLevelToAllPlans()">⚡ ${isEn ? 'Apply to plans' : 'Auf alle Pläne'}</button>
            </div>
            ${typeof window.v3RenderZonesGuideHtml === 'function' ? window.v3RenderZonesGuideHtml(2, true) : ''}
          </div>
        </details>
      </div>`;
  };
})();
