// v2 feature module (Cleaned Etappe 2 - no string-slicing DOM scraping or conflicting trackHabit)
S.ui = S.ui || {};
window.isBondSupporterUnlocked = function () {
  if (S.supporterUnlocked === true) return true;
  try {
    if (window.AndroidBridge?.isSupporterUnlocked?.()) {
      S.supporterUnlocked = true;
      save();
      return true;
    }
  } catch (_) {}
  return false;
};
S.palette = S.palette || (S.theme === 'dark-gold' ? 'gold' : 'petrol');
if (S.palette === 'slate' && !window.isBondSupporterUnlocked()) {
  S.palette = 'petrol';
}
S.mode = S.mode || (S.theme === 'dark-gold' ? 'dark' : S.theme === 'light' ? 'light' : S.theme === 'dark' ? 'dark' : 'auto');
S.weights = S.weights || [];
S.homeOrder = Array.isArray(S.homeOrder) ? S.homeOrder : ['plans', 'mindImpulse', 'activities', 'bpm', 'weight', 'breath', 'finance'];
if (!S.homeOrder.includes('mindImpulse')) {
  const pi = S.homeOrder.indexOf('plans');
  S.homeOrder.splice(pi >= 0 ? pi + 1 : 0, 0, 'mindImpulse');
}
if (!S.homeOrder.includes('finance')) S.homeOrder.push('finance');
S.homeVisible = S.homeVisible || {};
S.habits.forEach(h => {
  const m = h.mode;
  if (m === 'week') h.mode = 'weekly';
  else if (m === 'any') h.mode = 'anytime';
  else if (!m) h.mode = (h.targetDays && h.targetDays.length ? 'days' : 'anytime');
  h.weeklyTarget = h.weeklyTarget || 3;
});
S.plans.forEach(p => {
  p.name = p.name.replace(/\s*\(Anfänger\)/g, '');
});

function habitSetup() {
  return `<div class="settingsRow"><label>Rhythmus <select id="hm" onchange="document.getElementById('hw').style.display=this.value==='week'?'':'none';document.getElementById('act_days_box').style.display=this.value==='days'?'':'none'">${[['any', 'Jederzeit, beliebig oft'], ['week', 'Ziel pro Woche'], ['days', 'Feste Wochentage']].map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label id="hw" style="display:none">Mal pro Woche <input id="act_week" type="number" min="1" max="30" value="3" style="width:76px"></label></div>`;
}

const _addHabit = addHabit;
addHabit = function (name, miss, done, days) {
  const rawMode = document.getElementById('hm')?.value || window.habitMode || (Array.isArray(days) && days.length ? 'days' : 'anytime');
  const mode = rawMode === 'any' ? 'anytime' : rawMode === 'week' ? 'weekly' : rawMode;
  const target = Math.max(1, +document.getElementById('act_week')?.value || window._actDraftWeek || 3);
  const resolvedDays = mode === 'days' ? (Array.isArray(days) ? days : []) : [];
  const beforeLen = S.habits.length;
  _addHabit(name, miss, done, resolvedDays);
  if (S.habits.length > beforeLen) {
    const h = S.habits[S.habits.length - 1];
    h.mode = mode;
    if (mode === 'days') h.targetDays = resolvedDays.slice();
    h.weeklyTarget = target;
    if (typeof finance281Init === 'function') finance281Init(h, 'habit');
    if (typeof finance281Apply === 'function') finance281Apply(h, 'habit');
    save();
    if (typeof render === 'function') render();
  }
};

window.bondRenderPaletteButtons = function () {
  const isEn = S.lang === 'en';
  const unlocked = window.isBondSupporterUnlocked();
  const lockTitle = isEn
    ? 'Can be unlocked by purchasing the Supporter Pack'
    : 'Kann mit Kauf des Supporter-Pakets freigeschaltet werden';
  const items = [
    ['petrol', 'Petrol', 'bond-pal-petrol'],
    ['gold', 'Schwarz/Gold', 'bond-pal-gold'],
    ['orange', 'Weiß/Orange', 'bond-pal-orange'],
    ['pearl', 'Perlmutt', 'bond-pal-pearl'],
    ['slate', 'Nordic Slate', 'bond-pal-slate']
  ];
  return items.map(([k, v, cls]) => {
    if (k === 'slate' && !unlocked) {
      return `<button class="chip bond-pal-btn ${cls} is-locked" onclick="setPalette('slate')" title="${esc(lockTitle)}">🔒 ${v}</button>`;
    }
    return `<button class="chip bond-pal-btn ${cls} ${S.palette === k ? 'on' : ''}" onclick="setPalette('${k}')">${S.palette === k ? '✓ ' : ''}${v}</button>`;
  }).join('');
};

window.bondRestorePurchases = function () {
  const isEn = S.lang === 'en';
  if (typeof window.AndroidBridge?.restoreBillingPurchases === 'function') {
    toast(isEn ? 'Checking Google Play purchases…' : 'Prüfe Google-Play-Käufe…');
    try { window.AndroidBridge.restoreBillingPurchases(); } catch (_) {}
  } else {
    toast(isEn ? 'Only available in the Android app.' : 'Nur in der Android-App verfügbar.');
  }
};

window.bondOpenSupporterModal = function (featureKey) {
  const isEn = S.lang === 'en';
  const feat = featureKey === 'minimal' ? 'minimal' : featureKey === 'hardcore' ? 'hardcore' : 'slate';
  const title = feat === 'minimal'
    ? (isEn ? 'Minimal Icons' : 'Minimal-Icons')
    : feat === 'hardcore'
      ? (isEn ? 'Hardcore Mode' : 'Hardcore-Modus')
      : 'Nordic Slate';
  const msg = isEn
    ? 'Can be unlocked by purchasing any Supporter Pack.'
    : 'Kann mit Kauf des Supporter-Pakets freigeschaltet werden.';
  const sub = isEn
    ? 'Any of the 3 Supporter Packs permanently unlocks all Supporter extras: the Nordic Slate theme (with athletic Home & Widget icons), Minimal Icons, and the Screen Time Hardcore Mode.'
    : 'Egal welches der 3 Supporter-Pakete du wählst – du schaltest damit dauerhaft alle Supporter-Extras frei: das Theme „Nordic Slate“ (samt sportlichem Home- & Widget-Icon), die Minimal-Icons sowie den Bildschirmzeit Hardcore-Modus.';
  const restoreBtn = window.AndroidBridge?.restoreBillingPurchases
    ? `<button type="button" class="chip" onclick="bondRestorePurchases()">🔄 ${isEn ? 'Restore purchase' : 'Kauf wiederherstellen'}</button>`
    : '';
  const body = `
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:12px">
      <img src="./assets/icon-slate-192.png" alt="BOND Supporter" width="56" height="56" style="border-radius:14px;flex-shrink:0;box-shadow:0 6px 18px rgba(79,70,229,.35)">
      <div>
        <h2 style="margin:0 0 2px">${title}</h2>
        <div class="mu" style="font-size:12.5px">${isEn ? 'BOND Supporter Edition' : 'BOND Supporter-Edition'}</div>
      </div>
    </div>
    <p style="font-weight:700;margin:8px 0 6px">🔒 ${msg}</p>
    <p class="mu" style="font-size:13px;margin:0 0 10px">${sub}</p>
    <div class="bond-billing-box" data-modal-billing="1" style="margin-top:12px"></div>
    <div class="r" style="margin-top:14px;justify-content:space-between">
      ${restoreBtn}
      <button type="button" class="chip v27-modal-close" onclick="v27CloseModal()">${isEn ? 'Close' : 'Schließen'}</button>
    </div>`;
  if (typeof v27Modal === 'function') {
    v27Modal(body, false);
  }
  renderBillingButtons();
  if (!window.BOND_BILLING_PRODUCTS?.length) {
    try { window.AndroidBridge?.queryBillingProducts?.(); } catch (_) {}
  }
};

function setPalette(x) {
  if (x === 'slate' && !window.isBondSupporterUnlocked()) {
    toast(S.lang === 'en'
      ? '🔒 Can be unlocked by purchasing the Supporter Pack'
      : '🔒 Kann mit Kauf des Supporter-Pakets freigeschaltet werden');
    window.bondOpenSupporterModal();
    return;
  }
  if (x === 'slate' && !S.ui?.bondIconStyleManual) {
    S.ui = S.ui || {};
    S.ui.bondIconStyle = 'minimal';
  }
  S.palette = x;
  save();
  applyTheme();
  if (typeof nav === 'function') nav();
  render();
}
function setMode(x) { S.mode = x; S.theme = x; save(); applyTheme(); render(); }

const _settings = vSet;
vSet = function () {
  let h = _settings();
  const box = document.createElement('template');
  box.innerHTML = h;
  const first = box.content.querySelector('.c');
  if (first) first.remove();
  h = box.innerHTML;

  const keys = {
    plans: 'Heute & Trainingsplan',
    mindImpulse: 'Mind-Impuls & Gewohnheits-Reminder',
    activities: 'Aktivitäten & Routinen',
    weight: 'Gewicht erfassen',
    bpm: 'BPM Metronom',
    breath: 'Atemübungen',
    finance: 'Make me feel it'
  };
  const order = [...new Set([...(S.homeOrder || []), ...Object.keys(keys)])];
  S.homeOrder = order;
  const rows = order.map((k, i) => `<div class="settingsRow"><input aria-label="${keys[k] || k} anzeigen" type="checkbox" ${S.homeVisible?.[k] === false ? '' : 'checked'} onchange="S.homeVisible['${k}']=this.checked;save();render()"><b style="flex:1">${keys[k] || k}</b><button class="chip" onclick="moveHome(${i},-1)" aria-label="Hoch">↑</button><button class="chip" onclick="moveHome(${i},1)" aria-label="Runter">↓</button></div>`).join('');

  return `<h2>Einstellungen</h2><div class="c"><h3>Darstellung</h3><div class="r">${[['auto', '🌓 Auto', 'bond-mode-auto'], ['light', '☀️ Hell', 'bond-mode-light'], ['dark', '🌙 Dunkel', 'bond-mode-dark']].map(([k, v, cls]) => `<button class="chip bond-mode-btn ${cls} ${S.mode === k ? 'on' : ''}" onclick="setMode('${k}')">${S.mode === k ? '✓ ' : ''}${v}</button>`).join('')}</div><h3 style="margin-top:14px">Farbschema</h3><div class="r">${window.bondRenderPaletteButtons()}</div></div><div class="c"><h3>Persönliche Daten</h3><label>Körpergröße in cm<input id="bodyHeight" type="number" min="80" max="240" step="1" value="${S.height || ''}" onchange="setHeight(this.value)"></label><p class="mu">Wird für die BMI-Berechnung im Gewichtsverlauf verwendet.</p></div><div class="c"><h3>Home konfigurieren</h3><p class="mu">Jeder Bereich kann ein- oder ausgeblendet und verschoben werden.</p>${rows}</div><div class="c"><h3>Android Widgets</h3><p class="mu">Aktivität für jedes 1×1 Widget direkt beim Hinzufügen auswählen. Für ein anderes Widget dieselbe Kachel erneut hinzufügen.</p></div>` + h.replace(/^<h2>Einstellungen<\/h2>/, '');
};

function setHeight(input) {
  const v = +input;
  if (input && (!Number.isFinite(v) || v < 80 || v > 240)) {
    toast('Größe zwischen 80 und 240 cm eingeben');
    return;
  }
  S.height = v || 0;
  save();
  render();
}

function moveHome(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= S.homeOrder.length) return;
  [S.homeOrder[i], S.homeOrder[j]] = [S.homeOrder[j], S.homeOrder[i]];
  save();
  render();
}

const CURATED = window.FITNESS_CATALOG.plans.curated;
function addCurated(n) {
  const list = window.FITNESS_CATALOG?.plans?.curated || CURATED;
  const t = list[n];
  if (!t) return;
  const names = t[1].split(',');
  const items = names.map(n => {
    let x = EX.find(e => e.n.toLowerCase() === n.toLowerCase()) || EX.find(e => e.n.toLowerCase().includes(n.toLowerCase()));
    return x ? { ex: x.id, sets: isT(x) ? 2 : 3, reps: isT(x) ? 25 : 10, kg: 0 } : null;
  }).filter(Boolean);
  if (!items.length) {
    toast('Keine passenden Übungen gefunden');
    return;
  }
  S.plans.push({ id: 'p' + Date.now(), name: t[0], days: [], pw: 3, items, level: S.defaultPlanLevel || 'Anfänger' });
  save();
  render();
  toast('Plan angelegt');
}

const _edit = vEdit;
vEdit = function () {
  return _edit().replace('</h2>', `</h2><p class="mu">Die Leistungsstufe ändert Sätze und Wdh./Dauer automatisch. Basiswerte sind hier editierbar.</p>`);
};

function tr(key, values = {}) {
  const dict = window.FITNESS_CATALOG?.translations || { de: {}, en: {} };
  const lang = S.lang === 'en' ? 'en' : 'de';
  let text = (dict[lang] && dict[lang][key]) || (dict.de && dict.de[key]) || key;
  return String(text).replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
}
window.tr = tr;
function switchLanguage(code) { S.lang = code === 'en' ? 'en' : 'de'; save(); render(); }
function applyI18N() {
  document.documentElement.lang = S.lang === 'en' ? 'en' : 'de';
  if (typeof window.v3ApplyFullI18N === 'function') {
    window.v3ApplyFullI18N();
  }
}

const _render = render;
render = function () {
  _render();
  applyI18N();
};

function bpmCard() {
  const curStyle = typeof window.v3GetBeatStyle === 'function' ? window.v3GetBeatStyle() : (S.bpmStyle || S.ui?.outdoorBeatStyle || 'classic');
  return `<div class="c bpm-card"><div class="bpm-layout"><div class="bpm-controls"><h3>🥁 BPM · Metronom</h3><label style="display:block;margin:7px 0">Beats/Minute <input type="number" id="bpmVal" style="max-width:112px" min="30" max="240" value="${S.bpm || 100}" onchange="S.bpm=Math.max(30,Math.min(240,+this.value||100));save();if(bpmTimer)bpmStart()"></label><label style="display:block;margin:6px 0">Sound <div class="r" style="gap:5px;flex-wrap:nowrap;margin-top:4px"><select id="homeBpmStyle" style="flex:1;min-width:130px" onchange="if(typeof v3OutdoorSetBeatStyle==='function')v3OutdoorSetBeatStyle(this.value);else{S.bpmStyle=this.value;S.ui=S.ui||{};S.ui.outdoorBeatStyle=this.value;save();if(bpmTimer)bpmStart()}">
    <option value="classic" ${curStyle === 'classic' ? 'selected' : ''}>🔔 Klassisch</option>
    <option value="dnb" ${curStyle === 'dnb' ? 'selected' : ''}>🥁 Drum &amp; Bass</option>
    <option value="rock" ${curStyle === 'rock' ? 'selected' : ''}>🎸 Rock</option>
    <option value="sax" ${curStyle === 'sax' ? 'selected' : ''}>🎷 Saxophon Beat</option>
  </select><button type="button" class="chip" style="padding:6px 10px" onclick="if(typeof v3OutdoorPreviewBeatStyle==='function')v3OutdoorPreviewBeatStyle(document.getElementById('homeBpmStyle')?.value,document.getElementById('bpmVal')?.value)" title="Sound testen">▶</button></div></label><div class="r"><label class="mu"><input type="checkbox" id="bpmSound" ${S.bpmSound !== false ? 'checked' : ''} onchange="S.bpmSound=this.checked;save();if(bpmTimer)bpmStart()"> Ton</label><button class="b" onclick="bpmTimer?bpmStop():bpmStart()" id="bpmBtn">${bpmTimer ? 'Stopp' : 'Start'}</button></div></div><div id="beatCircle">${S.bpm || 100}</div></div></div>`;
}

let bpmTimer = null, bpmNext = 0, audioCtx = null, bpmPulseTimers = [];
function pulseBeatCircle() {
  const el = document.getElementById('beatCircle');
  if (el) { el.textContent = S.bpm; el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse'); setTimeout(() => el.classList.remove('pulse'), 120); }
}
function bpmStop() {
  clearInterval(bpmTimer);
  bpmTimer = null;
  while (bpmPulseTimers.length) clearTimeout(bpmPulseTimers.pop());
  const b = document.getElementById('bpmBtn');
  if (b) b.textContent = 'Start';
}
function bpmStart() {
  bpmStop();
  S.bpm = Math.max(30, Math.min(240, +document.getElementById('inlineBpmVal')?.value || +document.getElementById('bpmVal')?.value || S.bpm || 100));
  save();
  const st = typeof window.v3GetBeatStyle === 'function' ? window.v3GetBeatStyle() : (S.bpmStyle || S.ui?.outdoorBeatStyle || 'classic');
  const useBridge = S.bpmSound !== false && typeof window.v3PlayBeatStep === 'function' && typeof window.v3EnsureBeatAudioCtx === 'function';
  const ctx = useBridge ? window.v3EnsureBeatAudioCtx() : null;
  if (ctx) {
    const subDiv = typeof window.v3BeatSubDiv === 'function' ? window.v3BeatSubDiv(st) : 1;
    const stepSec = 60 / S.bpm / subDiv;
    let nextAudioTime = ctx.currentTime + 0.025;
    let stepIdx = 0;
    function tickAudio() {
      if (nextAudioTime < ctx.currentTime - 0.2) nextAudioTime = ctx.currentTime + 0.025;
      while (nextAudioTime < ctx.currentTime + 0.10) {
        window.v3PlayBeatStep(st, stepIdx, true, nextAudioTime, S.bpm);
        if (stepIdx % subDiv === 0) {
          const delayMs = Math.max(0, Math.round((nextAudioTime - ctx.currentTime) * 1000));
          bpmPulseTimers.push(setTimeout(pulseBeatCircle, delayMs));
        }
        stepIdx++;
        nextAudioTime += stepSec;
      }
    }
    tickAudio();
    bpmTimer = setInterval(tickAudio, 25);
  } else {
    bpmNext = performance.now();
    function tick() { const now = performance.now(); while (now >= bpmNext) { beat(); bpmNext += 60000 / S.bpm; } }
    tick();
    bpmTimer = setInterval(tick, 15);
  }
  const b = document.getElementById('bpmBtn');
  if (b) b.textContent = 'Stopp';
}
window.v3InlineBpmToolbarHtml = function (exId) {
  const e = typeof ex === 'function' && exId ? ex(exId) : null;
  if (!bpmTimer && e && Number(e.bpm) >= 30 && Number(e.bpm) <= 240) {
    S.bpm = Number(e.bpm);
  }
  const curStyle = typeof window.v3GetBeatStyle === 'function' ? window.v3GetBeatStyle() : (S.bpmStyle || S.ui?.outdoorBeatStyle || 'classic');
  const isEn = S.lang === 'en';
  return `<div class="r" style="margin:10px 0 6px;padding:8px 10px;border-radius:12px;background:var(--bg);border:1px solid var(--bd);gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap">
    <button type="button" class="chip ${bpmTimer ? 'on' : ''}" id="inlineBpmBtn" style="padding:6px 11px;font-size:13px" onclick="v3ToggleInlineBpm()">🥁 BPM ${bpmTimer ? (isEn ? 'Stop' : 'Stopp') : 'Start'}</button>
    <input type="number" id="inlineBpmVal" min="30" max="240" value="${S.bpm || 100}" aria-label="BPM" style="width:68px;padding:6px 6px;text-align:center;font-weight:700" onchange="v3ChangeInlineBpm(this.value)">
    <select id="inlineBpmStyle" style="flex:1;min-width:128px;padding:6px 8px;font-size:13px" onchange="if(typeof v3OutdoorSetBeatStyle==='function')v3OutdoorSetBeatStyle(this.value);else{S.bpmStyle=this.value;S.ui=S.ui||{};S.ui.outdoorBeatStyle=this.value;save();if(bpmTimer)bpmStart()}">
      <option value="classic" ${curStyle === 'classic' ? 'selected' : ''}>🔔 ${isEn ? 'Classic' : 'Klassisch'}</option>
      <option value="dnb" ${curStyle === 'dnb' ? 'selected' : ''}>🥁 Drum &amp; Bass</option>
      <option value="rock" ${curStyle === 'rock' ? 'selected' : ''}>🎸 Rock</option>
      <option value="sax" ${curStyle === 'sax' ? 'selected' : ''}>🎷 Saxophon Beat</option>
    </select>
  </div>`;
};
window.v3ToggleInlineBpm = function () {
  if (bpmTimer) bpmStop(); else bpmStart();
  const btn = document.getElementById('inlineBpmBtn');
  if (btn) {
    btn.classList.toggle('on', !!bpmTimer);
    btn.textContent = '🥁 BPM ' + (bpmTimer ? (S.lang === 'en' ? 'Stop' : 'Stopp') : 'Start');
  }
};
window.v3ChangeInlineBpm = function (val) {
  S.bpm = Math.max(30, Math.min(240, +val || 100));
  const homeInp = document.getElementById('bpmVal');
  if (homeInp) homeInp.value = S.bpm;
  save();
  if (bpmTimer) bpmStart();
  const btn = document.getElementById('inlineBpmBtn');
  if (btn) btn.classList.toggle('on', !!bpmTimer);
};
function beat() {
  pulseBeatCircle();
  if (S.bpmSound !== false) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
      o.type = 'triangle';
      o.frequency.setValueAtTime(900, t);
      o.frequency.exponentialRampToValueAtTime(320, t + .06);
      g.gain.setValueAtTime(.16, t);
      g.gain.exponentialRampToValueAtTime(.001, t + .085);
      o.connect(g).connect(audioCtx.destination);
      o.start(t);
      o.stop(t + .09);
    } catch (e) {}
  }
}

function weightQuick() {
  const entry = S.weights.at(-1);
  return `<div class="c"><h3>⚖️ Gewicht</h3><div class="weight-entry"><button class="stepper" aria-label="Gewicht minus 0,1 kg" onclick="weightStep(-0.1)">−</button><input aria-label="Gewicht in Kilogramm" id="weightVal" type="number" min="20" max="400" step="0.1" inputmode="decimal" value="${entry ? entry.kg : ''}"><button class="stepper" aria-label="Gewicht plus 0,1 kg" onclick="weightStep(0.1)">+</button><button class="b weight-save" onclick="addWeight()">Speichern</button></div><p class="mu" style="margin:6px 0 0;font-size:12px">${entry ? 'Letzter Wert: ' + entry.kg.toFixed(1) + ' kg' : 'Noch keine Einträge'}</p></div>`;
}
function weightStep(v) { const el = document.getElementById('weightVal'); if (!el) return; const current = Number(el.value) || S.weights.at(-1)?.kg || 70; el.value = (Math.max(20, Math.min(400, Math.round((current + v) * 10) / 10))).toFixed(1); }
function addWeight() { const val = +document.getElementById('weightVal')?.value; if (!(val >= 20 && val <= 400)) { toast('Gewicht zwischen 20 und 400 kg eingeben'); return; } S.weights.push({ date: new Date().toISOString(), kg: val }); S.weights.sort((a, b) => a.date.localeCompare(b.date)); save(); render(); }
function weightChart() {
  const raw = (S.weights || [])
    .filter(x => x && x.date && Number.isFinite(Number(x.kg)) && Number(x.kg) > 0)
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (raw.length < 2) return '<small class="mu">Nach zwei Einträgen erscheint der Verlauf.</small>';

  const fmtDay = isoStr => `${isoStr.slice(8, 10)}.${isoStr.slice(5, 7)}.`;
  let series = [];
  let modeLabel = '';

  if (raw.length <= 30) {
    series = raw.map(x => {
      const ds = String(x.date).slice(0, 10);
      return { date: ds, label: fmtDay(ds), kg: Number(x.kg) };
    });
  } else if (raw.length <= 120) {
    const groups = new Map();
    raw.forEach(x => {
      const ds = String(x.date).slice(0, 10);
      const d = new Date(ds + 'T12:00:00');
      const diffToMon = (d.getDay() + 6) % 7;
      d.setDate(d.getDate() - diffToMon);
      const wk = d.toISOString().slice(0, 10);
      if (!groups.has(wk)) groups.set(wk, []);
      groups.get(wk).push(Number(x.kg));
    });
    groups.forEach((vals, wk) => {
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      series.push({ date: wk, label: fmtDay(wk), kg: Math.round(avg * 10) / 10 });
    });
    modeLabel = ' · Wochendurchschnitt';
  } else {
    const groups = new Map();
    raw.forEach(x => {
      const ym = String(x.date).slice(0, 7);
      if (!groups.has(ym)) groups.set(ym, []);
      groups.get(ym).push(Number(x.kg));
    });
    groups.forEach((vals, ym) => {
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      series.push({ date: ym, label: `${ym.slice(5, 7)}/${ym.slice(2, 4)}`, kg: Math.round(avg * 10) / 10 });
    });
    modeLabel = ' · Monatsdurchschnitt';
  }

  if (series.length < 2) {
    series = raw.slice(-30).map(x => {
      const ds = String(x.date).slice(0, 10);
      return { date: ds, label: fmtDay(ds), kg: Number(x.kg) };
    });
    modeLabel = '';
  }

  const kgs = series.map(s => s.kg);
  const rawMin = Math.min(...kgs);
  const rawMax = Math.max(...kgs);
  const padKg = Math.max(0.5, (rawMax - rawMin) * 0.18);
  const min = Math.floor((rawMin - padKg) * 10) / 10;
  const max = Math.ceil((rawMax + padKg) * 10) / 10;
  const span = Math.max(0.5, max - min);

  const W = 340, H = 160, padL = 42, padR = 328, padT = 14, padB = 124;
  const plotW = padR - padL, plotH = padB - padT;
  const coords = series.map((s, i) => ({
    x: padL + (i * plotW) / (series.length - 1),
    y: padB - ((s.kg - min) / span) * plotH,
    s
  }));
  const pts = coords.map(c => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPts = `${padL},${padB} ${pts} ${padR},${padB}`;

  let yAxisHtml = '';
  for (let i = 0; i <= 3; i++) {
    const frac = i / 3;
    const y = padB - frac * plotH;
    const val = (min + frac * span).toFixed(1);
    yAxisHtml += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${padR}" y2="${y.toFixed(1)}" stroke="var(--bd)" stroke-dasharray="${i === 0 ? '' : '3 3'}" opacity="${i === 0 ? '1' : '.65'}"/>`;
    yAxisHtml += `<text x="${padL - 5}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--mu)">${val}</text>`;
  }

  const tickCount = Math.min(5, coords.length);
  const tickIndices = [...new Set(Array.from({ length: tickCount }, (_, i) => Math.round((i * (coords.length - 1)) / Math.max(1, tickCount - 1))))];
  const xLabelsHtml = tickIndices.map((idx, pos) => {
    const c = coords[idx];
    const anchor = pos === 0 ? 'start' : pos === tickIndices.length - 1 ? 'end' : 'middle';
    return `<text x="${c.x.toFixed(1)}" y="${padB + 16}" text-anchor="${anchor}" font-size="9.5" fill="var(--mu)">${c.s.label}</text>`;
  }).join('');

  const lastC = coords[coords.length - 1];
  const pillW = 54, pillH = 18;
  const pillX = Math.max(padL, Math.min(padR - pillW, lastC.x - pillW / 2));
  const pillY = Math.max(2, lastC.y - 24);
  const lastPillHtml = `<g><rect x="${pillX.toFixed(1)}" y="${pillY.toFixed(1)}" width="${pillW}" height="${pillH}" rx="9" fill="var(--tx)"/><text x="${(pillX + pillW / 2).toFixed(1)}" y="${(pillY + 12.2).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--bg)">${lastC.s.kg.toFixed(1)} kg</text></g>`;

  return `<svg role="img" aria-label="Gewichtsverlauf" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto"><defs><linearGradient id="bondWtGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--ac)" stop-opacity="0.3"/><stop offset="100%" stop-color="var(--ac)" stop-opacity="0.01"/></linearGradient></defs>${yAxisHtml}<text x="6" y="${padT - 2}" font-size="9" fill="var(--mu)">kg</text><polygon points="${areaPts}" fill="url(#bondWtGrad)"/><polyline points="${pts}" fill="none" stroke="var(--ac)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>${coords.map(c => `<circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${coords.length > 24 ? 2.4 : 3.1}" fill="var(--ac)"><title>${c.s.date}: ${c.s.kg.toFixed(1)} kg</title></circle>`).join('')}<circle cx="${lastC.x.toFixed(1)}" cy="${lastC.y.toFixed(1)}" r="7" fill="var(--ac)" opacity=".22"/><circle cx="${lastC.x.toFixed(1)}" cy="${lastC.y.toFixed(1)}" r="4" fill="var(--ac)" stroke="var(--card)" stroke-width="1.5"/>${lastPillHtml}${xLabelsHtml}</svg><small class="mu">${raw[0].date.slice(0, 10)} bis ${raw.at(-1).date.slice(0, 10)} (${raw.length} Einträge${modeLabel})</small>`;
}

const _hist = vHist;
vHist = function () {
  return `<div class="c"><h3>Gewichtsverlauf</h3>${weightChart()}<div style="max-height:180px;overflow:auto">${S.weights.slice().reverse().map((x) => `<div class="settingsRow"><span style="flex:1">${x.date.slice(0, 10)}</span><b>${x.kg.toFixed(1)} kg</b><button class="chip" onclick="deleteWeight('${x.date}')">✕</button></div>`).join('')}</div></div>` + _hist();
};
function deleteWeight(date) { S.weights = S.weights.filter(x => x.date !== date); save(); render(); }
function breathHint() { return `<div class="c"><h3>🌬️ Atemübungen</h3><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px"><button class="b g" style="padding:8px 4px;font-size:12px;white-space:nowrap" onclick="openBreath('Entspannen')">🌿 Entspannen</button><button class="b g" style="padding:8px 4px;font-size:12px;white-space:nowrap" onclick="openBreath('Fokussieren')">🎯 Fokussieren</button><button class="b g" style="padding:8px 4px;font-size:12px;white-space:nowrap" onclick="openBreath('Runterkommen')">🌙 Runterkommen</button></div></div>`; }
function openBreath(purpose) { cat = 'Atmen'; reg = 'Alle Regionen'; eq = ''; sub = purpose === 'Fokussieren' ? 'Konzentration' : purpose === 'Runterkommen' ? 'Schlaf' : 'Beruhigung'; opn = null; go('lib'); }

function syncWidgets() {
  try {
    if (window.AndroidBridge?.sync) {
      window.AndroidBridge.sync(JSON.stringify({
        habit: S.habits.find(x => x.id === S.widgetHabit)?.name || 'Aktivität',
        habitId: S.widgetHabit || '',
        snapshot: JSON.stringify({ habits: S.habits, habitLog: S.habitLog, penalty: S.penalty }),
        plan: S.plans[0]?.name || 'Kein Plan',
        next: (S.plans[0]?.items || []).map(x => ex(x.ex)?.n).find(Boolean) || 'Training starten'
      }));
    }
  } catch (e) {}
}
window.addEventListener('focus', () => { try { let cmd = window.AndroidBridge?.consumeAction?.(); if (cmd === 'start') go('today'); } catch (e) {} });

S.qi = ((S.qi == null ? -1 : S.qi) + 1) % QUOTES.length;
save();
applyTheme();
// --- Google Play In-App-Käufe (Android Bridge) ---
window.BOND_BILLING_PRODUCTS = [];

window.onAndroidBillingProducts = function (list) {
  window.BOND_BILLING_PRODUCTS = Array.isArray(list) ? list : [];
  renderBillingButtons();
};

function unlockSupporterTheme(activateNow, msgDe, msgEn) {
  S.supporterUnlocked = true;
  if (activateNow) {
    S.palette = 'slate';
    if (!S.ui?.bondIconStyleManual) {
      S.ui = S.ui || {};
      S.ui.bondIconStyle = 'minimal';
    }
  }
  save();
  applyTheme();
  if (activateNow && typeof v27CloseModal === 'function') v27CloseModal();
  if (typeof nav === 'function') nav();
  if (typeof render === 'function') render();
  if (msgDe || msgEn) {
    toast(S.lang === 'en' ? (msgEn || msgDe) : (msgDe || msgEn));
  }
}

window.onAndroidPurchaseSuccess = function (productId) {
  unlockSupporterTheme(
    true,
    '🎉 Vielen Dank! Theme „Nordic Slate“ wurde freigeschaltet & aktiviert.',
    '🎉 Thank you! Theme "Nordic Slate" is now unlocked & active.'
  );
};

window.onAndroidSupporterStatus = function (unlocked) {
  if (unlocked && !S.supporterUnlocked) {
    unlockSupporterTheme(false);
  }
};

window.onAndroidSupporterRestored = function (unlocked) {
  if (unlocked) {
    unlockSupporterTheme(
      true,
      '✓ Supporter-Kauf wiederhergestellt – „Nordic Slate“ ist aktiv!',
      '✓ Supporter purchase restored — "Nordic Slate" is active!'
    );
  } else {
    toast(S.lang === 'en'
      ? 'No previous Supporter purchase found on this Google account.'
      : 'Kein bisheriger Supporter-Kauf auf diesem Google-Konto gefunden.');
  }
};

function isAndroidAppEnv() {
  return !!(
    window.Capacitor ||
    window.AndroidBridge ||
    location.protocol === 'capacitor:' ||
    /BOND-Fitness/i.test(navigator.userAgent || '')
  );
}

function getSupporterPackIcon(productId) {
  const id = String(productId || '').toLowerCase();
  if (id === 'support_small' || /semmel|roll|bun/.test(id)) {
    // 2 Kaisersemmeln (minimal monochrome vector in theme accent color)
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="8.2" cy="13" r="5.2"/>
      <path d="M8.2 7.8c-.6 2-.3 3.8 0 5.2m0 0c-1.8.8-3.2 2.2-4 3.5m4-3.5c1.7.7 3 1.9 3.7 3.2"/>
      <circle cx="15.8" cy="10.2" r="5"/>
      <path d="M15.8 5.2c-.5 1.8-.3 3.4 0 5m0 0c-1.5.7-2.6 1.7-3.3 2.8m3.3-2.8c1.6.7 2.8 1.9 3.5 3.1"/>
    </svg>`;
  }
  if (id === 'support_medium' || /milch|milk|tetra/.test(id)) {
    // 1L Milch-Tetrapak (gable-top carton)
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M7.5 3h9l-1 3.2L18 9.2V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9.2l2.5-3Z"/>
      <path d="M6 9.2h12"/>
      <path d="M12.5 9.2V21"/>
      <path d="M8.5 6.2h7"/>
      <path d="M9.4 13.8c.5-.8 1.1-1.3 1.1-1.3s.6.5 1.1 1.3a1.25 1.25 0 1 1-2.2 0Z"/>
    </svg>`;
  }
  // support_large: 2 Proteinriegel
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="4" y="5.5" width="15" height="6.2" rx="1.6" transform="rotate(-14 11.5 8.6)"/>
    <path d="m4.2 10.2 1.2 4.8m13.2-8.4 1.2 4.8" opacity=".6"/>
    <rect x="4.5" y="13.5" width="15" height="6.2" rx="1.6" transform="rotate(-8 12 16.6)"/>
    <path d="m12.3 14.5-1.1 2h1.6l-1 2.2"/>
  </svg>`;
}

function sortSupporterProducts(list) {
  const rank = { support_small: 1, support_medium: 2, support_large: 3 };
  return list.slice().sort((a, b) => (rank[a?.id] || 99) - (rank[b?.id] || 99));
}

window.bondRenderBottomSupportCardHtml = function () {
  const isEn = S.lang === 'en';
  if (isAndroidAppEnv()) {
    return `<div class="c" id="bondSupportSettingsCard">
      <h3 style="margin:0 0 6px">❤️ ${isEn ? 'Support BOND' : 'BOND unterstützen'}</h3>
      <p class="mu" style="margin:0 0 8px;font-size:13px">${isEn ? 'BOND is ad-free and independently built. Any Supporter Pack permanently unlocks Nordic Slate, Minimal Icons, and the Screen Time Hardcore Mode.' : 'BOND ist werbefrei und in Eigenregie entwickelt. Jedes Supporter-Paket schaltet dauerhaft Nordic Slate, Minimal-Icons und den Hardcore-Modus bei Bildschirmzeit frei.'}</p>
      <div class="bond-billing-box" data-settings-card="1"></div>
      <div style="margin-top:10px">
        <button type="button" class="chip" style="font-size:12px" onclick="bondRestorePurchases()">🔄 ${isEn ? 'Restore purchase' : 'Kauf wiederherstellen'}</button>
      </div>
    </div>`;
  }
  if (typeof window.BOND_WEB_SUPPORT?.renderCard === 'function') {
    const inner = window.BOND_WEB_SUPPORT.renderCard('settings');
    if (inner) return `<div class="c" id="bondSupportSettingsCard">${inner}</div>`;
  }
  return '';
};

window.bondCountCompletedWorkouts = function () {
  let count = 0;
  if (typeof planPct === 'function' && Array.isArray(S.plans)) {
    Object.keys(S.log || {}).forEach(d => {
      S.plans.forEach(p => { if (planPct(p, d) >= 100) count++; });
    });
  }
  count += Array.isArray(S.outdoorSessions) ? S.outdoorSessions.length : 0;
  count += Array.isArray(S.cognitive?.sessions) ? S.cognitive.sessions.length : 0;
  return count;
};

window.bondGoToSupportSection = function () {
  if (typeof v27CloseModal === 'function') v27CloseModal();
  if (typeof go === 'function') go('set');
  setTimeout(() => {
    const el = document.getElementById('bondSupportSettingsCard');
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('bond-support-highlight');
    setTimeout(() => el.classList.remove('bond-support-highlight'), 2200);
  }, 140);
};

window.bondMaybeShowSupporterPrompt = function () {
  try {
    if (window.isBondSupporterUnlocked()) return;
    S.ui = S.ui || {};
    if (S.ui.supporterPrompt5Shown) return;
    if (window.WP && window.WP.active) return;
    const ov = document.getElementById('v27Overlay');
    if (ov && ov.style.display === 'flex') return;
    const total = window.bondCountCompletedWorkouts();
    if (total < 5) return;

    S.ui.supporterPrompt5Shown = true;
    save();

    const isEn = S.lang === 'en';
    const isAndroid = isAndroidAppEnv();
    const html = isAndroid ? `
      <div style="text-align:center;margin-bottom:10px">
        <img src="./assets/icon-slate-192.png" alt="Nordic Slate" width="64" height="64" style="border-radius:16px;box-shadow:0 8px 22px rgba(79,70,229,.35)">
      </div>
      <h2 style="text-align:center;margin:0 0 6px">🏅 ${isEn ? '5 workouts done — awesome!' : '5 Trainings geschafft – stark!'}</h2>
      <p class="mu" style="text-align:center;font-size:13.5px;line-height:1.45;margin:0 0 14px">${isEn ? 'You are building a real habit! BOND stays ad-free and independent. With a small Supporter Pack (starting at 2 rolls) you keep development going and permanently unlock <b>Nordic Slate</b>, <b>Minimal Icons</b> &amp; the <b>Hardcore Mode</b>.' : 'Du bleibst richtig stark dran! BOND bleibt werbefrei und ohne Abo. Mit einem kleinen Supporter-Paket – ab 2 Semmeln – unterstützt du die Weiterentwicklung und schaltest dauerhaft <b>Nordic Slate</b>, <b>Minimal-Icons</b> &amp; den <b>Hardcore-Modus</b> frei.'}</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button type="button" class="b" style="width:100%" onclick="bondGoToSupportSection()">❤️ ${isEn ? 'Support BOND' : 'BOND unterstützen'}</button>
        <button type="button" class="chip" style="width:100%;justify-content:center" onclick="v27CloseModal()">${isEn ? 'Keep training' : 'Weiter trainieren'}</button>
      </div>` : `
      <div style="text-align:center;font-size:40px;margin-bottom:4px">🏅</div>
      <h2 style="text-align:center;margin:0 0 6px">${isEn ? '5 workouts done — awesome!' : '5 Trainings geschafft – stark!'}</h2>
      <p class="mu" style="text-align:center;font-size:13.5px;line-height:1.45;margin:0 0 14px">${isEn ? 'You are building a real habit! BOND is ad-free, private, and built independently. If it helps your daily routine, a voluntary contribution keeps future updates coming.' : 'Du bleibst richtig stark dran! BOND ist werbefrei, ohne Abo und in Eigenregie entwickelt. Wenn dir die App im Alltag hilft, freut sich der Entwickler über eine kleine freiwillige Unterstützung.'}</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button type="button" class="b" style="width:100%" onclick="bondGoToSupportSection()">❤️ ${isEn ? 'Support BOND' : 'Jetzt BOND unterstützen'}</button>
        <button type="button" class="chip" style="width:100%;justify-content:center" onclick="v27CloseModal()">${isEn ? 'Keep training' : 'Weiter trainieren'}</button>
      </div>`;
    if (typeof v27Modal === 'function') v27Modal(html, false);
  } catch (_) {}
};

function renderBillingButtons() {
  const boxes = document.querySelectorAll('.bond-billing-box, #bondBillingBox');
  if (!boxes.length) return;
  const isEn = S.lang === 'en';
  const unlocked = window.isBondSupporterUnlocked();
  const statusLine = unlocked
    ? `<div style="font-size:12.5px;font-weight:700;color:var(--ok);margin:4px 0 8px">✓ ${isEn ? 'Supporter · All Supporter extras unlocked' : 'Supporter · Alle Supporter-Extras freigeschaltet'}</div>`
    : '';
  if (!window.AndroidBridge?.startBillingPurchase) {
    boxes.forEach(box => {
      if (box.dataset.modalBilling || box.dataset.settingsCard) {
        box.innerHTML = statusLine + `<p class="mu" style="font-size:12.5px;margin:0">${isEn ? 'Supporter Packs are available in the Android app via Google Play.' : 'Supporter-Pakete sind in der Android-App über Google Play verfügbar.'}</p>`;
      } else {
        box.innerHTML = statusLine;
      }
    });
    return;
  }
  const sorted = sortSupporterProducts(window.BOND_BILLING_PRODUCTS || []);
  const packSub = {
    support_small: isEn ? 'Small boost · Nordic Slate, Minimal Icons & Hardcore' : 'Kleiner Beitrag · Nordic Slate, Minimal-Icons & Hardcore',
    support_medium: isEn ? 'Strong boost · Nordic Slate, Minimal Icons & Hardcore' : 'Starkes Danke · Nordic Slate, Minimal-Icons & Hardcore',
    support_large: isEn ? 'Power boost · Nordic Slate, Minimal Icons & Hardcore' : 'Power-Support · Nordic Slate, Minimal-Icons & Hardcore'
  };
  const html = sorted.length
    ? `${statusLine}<div class="bond-supporter-grid">${
        sorted.map(p => {
          const cleanTitle = String(p.title || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || p.id;
          return `<button type="button" class="bond-supporter-btn" onclick="window.AndroidBridge.startBillingPurchase('${esc(p.id)}')">
            <span class="bond-supporter-btn-left">
              <span class="bond-supporter-btn-ic">${getSupporterPackIcon(p.id)}</span>
              <span style="min-width:0;flex:1">
                <div class="bond-supporter-btn-title">${esc(cleanTitle)}</div>
                <div class="bond-supporter-btn-sub">${esc(packSub[p.id] || (isEn ? 'Unlocks all Supporter extras' : 'Schaltet alle Supporter-Extras frei'))}</div>
              </span>
            </span>
            <span class="bond-supporter-btn-price">${esc(p.price)}</span>
          </button>`;
        }).join('')
      }</div>`
    : statusLine + `<p class="mu" style="font-size:12.5px;margin:4px 0">${isEn ? 'Loading Supporter Packs from Google Play…' : 'Lade Supporter-Pakete aus Google Play…'}</p>`;
  boxes.forEach(box => {
    box.innerHTML = (sorted.length || box.dataset.modalBilling || box.dataset.settingsCard || unlocked) ? html : '';
  });
}

const _featuresRenderBilling = render;
render = function () {
  _featuresRenderBilling();
  renderBillingButtons();
};

setTimeout(() => {
  try {
    window.AndroidBridge?.queryBillingProducts?.();
  } catch (_) {}
}, 1200);
