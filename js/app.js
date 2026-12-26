// Format: Name|Alias1,Alias2|Kategorie|Material|Beschreibung|Start|Ende
const EX = (window.FITNESS_CATALOG && Array.isArray(window.FITNESS_CATALOG.exercises)) ? window.FITNESS_CATALOG.exercises : [];
const isM=e=>!!e&&(e.sub==="Ausdauer"||!!e.br);const unit=e=>isM(e)?"Min.":isT(e)?"Sek.":"Wdh.";
const DAYS=["Mo","Di","Mi","Do","Fr","Sa","So"];

// --- INITIAL STATE ---
let S = { custom: [], plans: [], log: {}, habits: [], habitLog: {}, fav: [], penalty: { enabled: false, balance: 0.0 }, ui: { actCompact: false }, lang: "de", theme: "auto" };
try {
  const t = localStorage.getItem("trainingsplan-v1");
  if (t) {
    const parsed = JSON.parse(t);
    S = Object.assign(S, parsed);
    if (!S.habits) S.habits = [];
    if (!S.habitLog) S.habitLog = {};
    if (!S.fav) S.fav = [];
    if (!S.penalty) S.penalty = { enabled: false, balance: 0.0 };
    if (!S.ui) S.ui = { actCompact: false };
  }
} catch(e) {}
window.S = S;

function save(){try{localStorage.setItem("trainingsplan-v1",JSON.stringify(S))}catch(e){toast("Speichern im Browser nicht möglich (Speicher voll?).")}}

// Navigation & Back-Button
let navHistory = [];
function go(t, pushHist = true) {
  if (pushHist && tab !== t) navHistory.push(tab);
  tab = t;
  ed = null;
  const bb = document.getElementById("navBackBtn");
  if (bb) bb.style.display = (tab !== "today" || navHistory.length > 0) ? "inline-flex" : "none";
  render();
  if (typeof window.bondScrollTop === "function") window.bondScrollTop();
  else { try { window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; } catch (_) {} }
}
function appBack() {
  if (ed) { ed = null; render(); return; }
  if (rm) { rm = null; render(); return; }
  if (cf) { cf = false; render(); return; }
  if (opn) { opn = null; render(); return; }
  if (typeof chAct !== "undefined" && chAct) { chAct = false; render(); return; }
  if (navHistory.length > 0) {
    const prev = navHistory.pop();
    go(prev, false);
  } else {
    go("today", false);
  }
}

// Touch-optimiertes Einklappen von Übungsbeschreibungen
function closeDet(id) {
  if (opn === id) opn = null;
  tdo[id] = false;
  render();
}

// Progressions-Stufen
const PROG_LEVELS = ["Anfänger", "Amateur", "Fortgeschritten", "Intensiv", "Intensiv L2", "Intensiv L3", "Intensiv L4"];
const PUSHUP_GOALS = { "Anfänger": 20, "Amateur": 30, "Fortgeschritten": 40, "Intensiv": 50, "Intensiv L2": 65, "Intensiv L3": 80, "Intensiv L4": 100 };
function buildPushupWave(base, weights, minVal) {
  return weights.map(w => Math.max(minVal, Math.round(base * w)));
}
function pushupTargetsForSession(sessionIdx, goal) {
  const s = Math.max(1, Math.min(18, sessionIdx));
  let repsPerSet;
  if (s <= 3) repsPerSet = buildPushupWave(goal * (0.16 + 0.04 * (s - 1)), [1.05, 0.85, 0.85, 0.65, 1.25], 2);
  else if (s <= 6) repsPerSet = buildPushupWave(goal * (0.28 + 0.04 * (s - 4)), [1.05, 0.85, 0.85, 0.65, 1.25], 3);
  else if (s <= 9) repsPerSet = buildPushupWave(goal * (0.40 + 0.04 * (s - 7)), [1.05, 0.85, 0.75, 1.25], 4);
  else if (s <= 12) repsPerSet = buildPushupWave(goal * (0.52 + 0.04 * (s - 10)), [1.05, 0.85, 0.75, 1.25], 5);
  else if (s <= 15) repsPerSet = buildPushupWave(goal * (0.66 + 0.04 * (s - 13)), [1.00, 0.80, 1.18], 6);
  else if (s === 16) repsPerSet = [Math.max(8, Math.round(goal * 0.84)), Math.max(6, Math.round(goal * 0.68))];
  else if (s === 17) repsPerSet = [Math.max(6, Math.round(goal * 0.56)), Math.max(5, Math.round(goal * 0.44))];
  else repsPerSet = [goal];
  const avgReps = Math.max(1, Math.round(repsPerSet.reduce((a, b) => a + b, 0) / repsPerSet.length));
  return { sets: repsPerSet.length, reps: avgReps, repsPerSet };
}
window.pushupTargetsForSession = pushupTargetsForSession;
window.v3GetPushupPlanStatus = function (p) {
  const goal = PUSHUP_GOALS[getPlanLevel(p)] || 50;
  const todayStr = iso();
  let completed = 0;
  Object.keys(S.log || {}).sort().forEach(d => {
    if (d >= todayStr) return;
    const entry = S.log[d] && S.log[d][p.id];
    if (!entry) return;
    const reqSets = pushupTargetsForSession(completed + 1, goal).sets;
    if ((Number(entry[0]) || 0) >= reqSets) completed++;
  });
  const sessionNum = Math.min(18, completed + 1);
  const tgt = pushupTargetsForSession(sessionNum, goal);
  return {
    goal,
    completedSessions: completed,
    sessionNum,
    totalSessions: 18,
    weekNum: Math.min(6, Math.ceil(sessionNum / 3)),
    sets: tgt.sets,
    reps: tgt.reps,
    repsPerSet: tgt.repsPerSet,
    isFinalTest: sessionNum === 18
  };
};
function effective(it, p) {
  if (p && p.challengeType === "pushup" && it && it.ex === "e4") {
    const st = window.v3GetPushupPlanStatus(p);
    return { ...it, sets: st.sets, reps: st.reps, repsPerSet: st.repsPerSet };
  }
  const lvl = Math.max(0, PROG_LEVELS.indexOf(getPlanLevel(p)));
  const e = ex(it.ex), timed = e && (isT(e) || isM(e));
  const sets = Math.min(6, Math.max(1, (+it.sets || 1) + Math.floor(lvl / 2)));
  const reps = Math.max(1, Math.round((+it.reps || 1) * (timed ? (1 + 0.12 * lvl) : (1 + 0.08 * lvl))));
  return { ...it, sets, reps };
}
function getPlanLevel(p) { return p.level || "Anfänger"; }
function setPlanLevel(pid, lvl) {
  const p = S.plans.find(x => x.id === pid);
  if (!p) return;
  p.level = lvl;
  p.levelCompletions = 0;
  save();
  render();
  toast(p.name + ": Stufe auf " + lvl + " geändert");
}
function planRecentDoneCount(p) {
  let count = 0;
  const now = new Date();
  for (let k = 0; k < 14; k++) {
    const d = new Date(now);
    d.setDate(now.getDate() - k);
    if (planPct(p, iso(d)) >= 100) count++;
  }
  return count;
}
function levelUpPlan(pid) {
  const p = S.plans.find(x => x.id === pid);
  if (!p) return;
  const curIdx = PROG_LEVELS.indexOf(getPlanLevel(p));
  if (curIdx < PROG_LEVELS.length - 1) {
    p.level = PROG_LEVELS[curIdx + 1];
    save();
    render();
    toast("🎉 " + p.name + " auf Stufe " + p.level + " erhöht!");
  }
}

// Aktivitäten / Gewohnheiten Tracking
let chAct = false;
function trackHabitLegacy(id, isDone) {
  const h = S.habits.find(x => x.id === id);
  if (!h) return;
  const dt = iso(new Date());
  S.habitLog[dt] = S.habitLog[dt] || {};
  const prev = S.habitLog[dt][id];
  if (prev === isDone) {
    delete S.habitLog[dt][id];
    if (isDone) h.doneCount = Math.max(0, (h.doneCount || 1) - 1);
    else h.missedCount = Math.max(0, (h.missedCount || 1) - 1);
  } else {
    S.habitLog[dt][id] = isDone;
    if (isDone) {
      h.doneCount = (h.doneCount || 0) + 1;
      if (S.penalty.enabled && h.penaltyDone) S.penalty.balance += (+h.penaltyDone || 0);
    } else {
      h.missedCount = (h.missedCount || 0) + 1;
      if (S.penalty.enabled && h.penaltyMiss) S.penalty.balance += (+h.penaltyMiss || 0);
    }
  }
  save();
  render();
}
function addHabit(name, missRate, doneRate, days) {
  if (!name.trim()) { toast("Bitte einen Namen für die Aktivität angeben."); return; }
  const mode = window.habitMode || "days";
  const weeklyVal = Math.max(1, Math.min(14, +document.getElementById("act_week")?.value || window._actDraftWeek || 3));
  const newH = {
    mode,
    weeklyTarget: mode === "weekly" ? weeklyVal : 0,
    id: "h" + Date.now(),
    name: name.trim(),
    targetDays: mode === "days" ? (Array.isArray(days) ? days : []) : [],
    doneCount: 0,
    missedCount: 0,
    penaltyMiss: +missRate || 1.0,
    penaltyDone: +doneRate || 0.0
  };
  S.habits.push(newH);
  chAct = false;
  window._actDraftName = "";
  window._actDraftWeek = 3;
  save();
  render();
  toast("Aktivität '" + newH.name + "' angelegt.");
}
function delHabit(id) {
  if (confirm("Möchtest du diese Aktivität wirklich löschen?")) {
    S.habits = S.habits.filter(x => x.id !== id);
    save();
    render();
    toast("Aktivität gelöscht.");
  }
}
function normalizeHabitMode(hb) {
  if (!hb) return "days";
  if (hb.mode === "any" || hb.mode === "anytime") return "anytime";
  if (hb.mode === "week" || hb.mode === "weekly") return "weekly";
  return "days";
}
window.ehSetMode = function (mode) {
  window._ehMode = mode;
  document.querySelectorAll(".eh-mode-chip").forEach(btn => btn.classList.toggle("on", btn.dataset.m === mode));
  const dBox = document.getElementById("eh_days_wrap");
  const wBox = document.getElementById("eh_week_wrap");
  if (dBox) dBox.style.display = mode === "days" ? "" : "none";
  if (wBox) wBox.style.display = mode === "weekly" ? "" : "none";
};
window.editHabit = function (id) {
  const hb = (S.habits || []).find(x => x.id === id);
  if (!hb || typeof v27Modal !== "function") return;
  const mode = normalizeHabitMode(hb);
  window._ehMode = mode;
  const days = hb.mode === "daily" ? [0, 1, 2, 3, 4, 5, 6] : (Array.isArray(hb.targetDays) ? hb.targetDays : []);
  const isMind = !!(hb.isMindHabit || String(hb.name || "").startsWith("🧠"));
  v27Modal(`
    <h2 style="margin-top:0">✏️ Aktivität bearbeiten</h2>
    <label class="mu">Name<input id="eh_name" value="${esc(hb.name)}"></label>
    ${isMind ? `<label class="mu">Vollständiger Mind-Satz<textarea id="eh_full" rows="3">${esc(hb.fullText || hb.name.replace(/^🧠\s*/, ""))}</textarea></label>` : ""}
    <div style="margin-top:10px">
      <div class="mu" style="margin-bottom:6px">Häufigkeit</div>
      <div class="r" style="gap:6px">
        <button type="button" class="chip eh-mode-chip ${mode === "days" ? "on" : ""}" data-m="days" onclick="ehSetMode('days')">📅 Wochentage</button>
        <button type="button" class="chip eh-mode-chip ${mode === "weekly" ? "on" : ""}" data-m="weekly" onclick="ehSetMode('weekly')">🔄 X× pro Woche</button>
        <button type="button" class="chip eh-mode-chip ${mode === "anytime" ? "on" : ""}" data-m="anytime" onclick="ehSetMode('anytime')">⚡ Jederzeit</button>
      </div>
    </div>
    <div id="eh_days_wrap" style="margin-top:10px;display:${mode === "days" ? "" : "none"}">
      <div class="r" id="eh_days_box">${DAYS.map((d, i) => `<button type="button" class="chip ${days.includes(i) ? "on" : ""}" data-d="${i}" onclick="this.classList.toggle('on')">${d}</button>`).join("")}</div>
    </div>
    <div id="eh_week_wrap" style="margin-top:10px;display:${mode === "weekly" ? "" : "none"}">
      <label class="mu">Ziel pro Woche<input id="eh_week" type="number" min="1" max="14" value="${hb.weeklyTarget || 3}" style="width:90px"></label>
    </div>
    <div class="r" style="margin-top:14px">
      <button type="button" class="b" onclick="saveEditedHabit('${esc(hb.id)}')">✓ Speichern</button>
    </div>
  `);
};
window.saveEditedHabit = function (id) {
  const hb = (S.habits || []).find(x => x.id === id);
  if (!hb) return;
  const name = (document.getElementById("eh_name")?.value || "").trim();
  if (!name) { toast("Bitte einen Namen eingeben."); return; }
  const mode = window._ehMode || "days";
  hb.name = name;
  const fullEl = document.getElementById("eh_full");
  if (fullEl) hb.fullText = fullEl.value.trim();
  hb.mode = mode;
  if (mode === "days") {
    hb.targetDays = [...document.querySelectorAll("#eh_days_box .chip.on")].map(b => +b.dataset.d);
    hb.weeklyTarget = 0;
  } else if (mode === "weekly") {
    hb.targetDays = [];
    hb.weeklyTarget = Math.max(1, Math.min(14, +document.getElementById("eh_week")?.value || 3));
  } else {
    hb.targetDays = [];
    hb.weeklyTarget = 0;
  }
  save();
  if (typeof v27CloseModal === "function") v27CloseModal();
  render();
  toast("✓ Aktivität aktualisiert");
};
window.v3AddHabitMindJournal = function (id) {
  const hb = (S.habits || []).find(x => x.id === id);
  const inp = document.getElementById("hm_note_" + id);
  const txt = (inp?.value || "").trim();
  if (!hb || !txt) { toast("Bitte einen kurzen Gedanken eingeben."); return; }
  S.mindJournal = Array.isArray(S.mindJournal) ? S.mindJournal : [];
  S.mindJournal.push({
    id: "mj_" + Date.now(),
    exId: hb.mindExId || "mind_habit",
    name: hb.name,
    cat: "Mentales Training",
    at: new Date().toISOString(),
    trigger: hb.fullText || hb.name,
    check: "",
    reframe: txt
  });
  if (inp) inp.value = "";
  save();
  toast("📓 Im Mental-Logbuch gespeichert!");
};
function resetHabitStats(id) {
  const h = S.habits.find(x => x.id === id);
  if (!h) return;
  if (confirm("Statistik für '" + h.name + "' wirklich auf 0 zurücksetzen?")) {
    h.doneCount = 0;
    h.missedCount = 0;
    save();
    render();
    toast("Statistik zurückgesetzt.");
  }
}

// Make Me Feel It Spendenfunktion
function resetPenalty() {
  if (confirm("Hast du den Betrag von " + (S.penalty.balance||0).toFixed(2) + " € gespendet und möchtest das Konto auf 0,00 € zurücksetzen?")) {
    S.penalty.balance = 0.0;
    save();
    render();
    toast("Konto auf 0,00 € zurückgesetzt – vielen Dank für deine Spende! ❤️");
  }
}

// Erweiterte Statistik für Verlauf
function statsExt() {
  let total = 0, lastMonth = 0, missed = 0;
  const now = new Date();
  const thirtyDays = new Date(now.getTime() - 30 * 864e5);
  Object.keys(S.log).forEach(d => {
    const dt = new Date(d + "T12:00:00");
    S.plans.forEach(p => {
      if (planPct(p, d) >= 100) {
        total++;
        if (dt >= thirtyDays && dt <= now) lastMonth++;
      }
    });
  });
  const fixed = S.plans.filter(p => p.days && p.days.length);
  for (let k = 1; k <= 45; k++) {
    const d = new Date(now);
    d.setDate(now.getDate() - k);
    const dateStr = iso(d);
    const w = wd(d);
    fixed.forEach(p => {
      if (p.days.includes(w) && planPct(p, dateStr) < 100) missed++;
    });
  }
  return { total, lastMonth, missed, run: stats().run, best: stats().best };
}

const esc=s=>String(s??"").replace(/[&<>"]/g,c=>"&"+({"&":"amp","<":"lt",">":"gt",'"':"quot"}[c])+";");
const all=()=>EX.concat(S.custom);
const ex=id=>all().find(x=>x.id===id);
const iso=window.iso=d=>{d=d||new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
if (typeof window._today !== "function") {
  window._today = function (d) { return iso(d || new Date()); };
}
const wd=d=>(d.getDay()+6)%7;
let tab="today",ed=null,q="",eq="",cat="Alle",opn=null,cf=false;

function planPct(p,date){const l=(S.log[date]||{})[p.id]||{};let t=0,d=0;p.items.forEach((it,i)=>{const x=effective(it,p),n=+x.sets;t+=n;d+=Math.min(n,l[i]||0)});return t?Math.round(d/t*100):0}
window.v3IsPlanDueOnDate = function (p, dtStr) {
  if (!p) return false;
  if (p.intro && !p.rhythm && (!p.days || !p.days.length)) {
    p.rhythm = "every2days";
  }
  const todayStr = iso();
  if (p.rhythm === "every2days") {
    if (planPct(p, dtStr) > 0) return true;
    const prevDone = Object.keys(S.log || {})
      .filter(d => d < dtStr && planPct(p, d) >= 100)
      .sort()
      .pop();
    if (!prevDone) {
      if (dtStr <= todayStr) return true;
      const diff0 = Math.round((new Date(dtStr + "T12:00:00") - new Date(todayStr + "T12:00:00")) / 864e5);
      return diff0 >= 0 && (diff0 % 2 === 0);
    }
    const diff = Math.round((new Date(dtStr + "T12:00:00") - new Date(prevDone + "T12:00:00")) / 864e5);
    if (dtStr <= todayStr) return diff >= 2;
    return diff >= 2 && (diff % 2 === 0);
  }
  if (Array.isArray(p.days) && p.days.length > 0) {
    const w = wd(new Date(dtStr + "T12:00:00"));
    return p.days.includes(w);
  }
  return !!(p.flexAlways || weekDone(p, new Date(dtStr + "T12:00:00")) < (p.pw || 1) || planPct(p, dtStr) > 0);
};
window.setPlanRhythmMode = function (pid, mode) {
  const p = S.plans.find(x => x.id === pid);
  if (!p) return;
  if (mode === "every2days") {
    p.rhythm = "every2days";
    p.days = [];
  } else if (mode === "week") {
    p.rhythm = "week";
    p.days = [];
    p.pw = Math.max(1, Math.min(7, Number(p.pw) || 3));
  } else {
    p.rhythm = "days";
    if (!Array.isArray(p.days) || !p.days.length) p.days = [0, 2, 4];
  }
  save();
  render();
};
window.togglePlanDayInline = function (pid, dayIdx) {
  const p = S.plans.find(x => x.id === pid);
  if (!p) return;
  p.rhythm = "days";
  p.days = Array.isArray(p.days) ? p.days : [];
  p.days = p.days.includes(dayIdx) ? p.days.filter(d => d !== dayIdx) : p.days.concat(dayIdx).sort((a, b) => a - b);
  if (!p.days.length) {
    p.rhythm = "week";
    p.pw = p.pw || 1;
  }
  save();
  render();
};
window.stepPlanPwInline = function (pid, delta) {
  const p = S.plans.find(x => x.id === pid);
  if (!p) return;
  p.rhythm = "week";
  p.days = [];
  p.pw = Math.max(1, Math.min(7, (Number(p.pw) || 1) + delta));
  save();
  render();
};
function nav(){document.getElementById("nav").innerHTML=[["today","Home","⌂"],["plans","Pläne","📋"],["lib","Übungen","💪"],["hist","Verlauf","📈"]].map(([k,v,i])=>`<button class="${tab===k?"on":""}" onclick="go('${k}')"><span style="font-size:24px;display:block;line-height:1.15">${i}</span>${v}</button>`).join("")}
// go() navigation is defined above; preserve history and back button.
function render(){nav();const a=document.getElementById("app");a.innerHTML=({today:vToday,plans:vPlans,lib:vLib,hist:vHist,set:vSet,ich:()=>typeof window.vIch==="function"?window.vIch():""}[tab]||vToday)();if(tab==="lib"&&cf){cvInit("cvS");cvInit("cvE")}if(tab==="hist")try{cntUp()}catch(e){}window.tab=tab;if(window.BONDLayout)window.BONDLayout.mount(tab);}

function vToday(){
 const now=new Date(),dt=iso(now),w=wd(now);
 const ps=S.plans.filter(p=>typeof window.v3IsPlanDueOnDate==='function'?window.v3IsPlanDueOnDate(p,dt):(p.days.length?p.days.includes(w):(p.flexAlways||weekDone(p)<(p.pw||1)||planPct(p,dt)>0)));
 let h="";

 // 1. Vorschlag zur Stufenerhöhung (Progression)
 ps.forEach(p=>{
   if(planRecentDoneCount(p)>=3 && PROG_LEVELS.indexOf(getPlanLevel(p)) < PROG_LEVELS.length-1){
     const nextLvl = PROG_LEVELS[PROG_LEVELS.indexOf(getPlanLevel(p))+1];
     h+=`<div class="c" style="border:1.5px solid var(--mc);background:linear-gradient(135deg,var(--card),var(--ac2))"><div class="r" style="justify-content:space-between"><b>⭐ Stufen-Erhöhung empfohlen!</b><span class="chip on" style="font-size:11px">${getPlanLevel(p)} ➔ ${nextLvl}</span></div><p class="mu" style="font-size:13px;margin:4px 0 8px">Du hast „${esc(p.name)}“ in den letzten 2 Wochen mehrfach gemeistert. Bereit für die nächste Stufe?</p><button class="b" onclick="levelUpPlan('${p.id}')">Auf Stufe „${nextLvl}“ erhöhen</button></div>`;
   }
 });

 // 2. Heutiger Plan (einklappbar)
 h+=`<div data-card="home_plans" data-label="Heutiges Training">`;
 if(!S.plans.length){
   h+=`<div class="c" style="text-align:center;padding:16px 12px"><p style="font-weight:600;margin-bottom:4px">Noch keine Pläne zugewiesen</p><p class="mu" style="font-size:13px;margin-bottom:12px">Wähle einen der vorbereiteten Standardpläne (z. B. Büro-Fit, Bauch-Beine-Po, Läufer) oder erstelle deinen eigenen Plan.</p><button class="b" onclick="go('plans')">📋 Zu den Plänen & Vorlagen</button></div>`;
 } else if(!ps.length){
   h+=`<div class="c mu">Für heute ist kein Training fällig. Du hast ${S.plans.length} aktive Pläne.</div>`;
 } else {
   ps.forEach(p=>{const l=((S.log[dt]||{})[p.id])||{};const pc=planPct(p,dt);
    const isCol = S.ui["planCol_"+p.id] !== undefined ? !!S.ui["planCol_"+p.id] : (p.items.length > 3);
    h+=`<div class="c" data-plan-id="${esc(p.id)}">
      <div class="r" style="cursor:pointer;justify-content:space-between;align-items:center;user-select:none;gap:8px" onclick="S.ui['planCol_${p.id}']=${!isCol};save();render()">
        <h3 style="margin:0;flex:1;min-width:0">${esc(p.name)}</h3>
        <span class="mu" style="font-size:12px;white-space:nowrap">${pc>=100?"✓ 100%":pc+"%"} · ${p.items.length} Üb.</span>
        <span class="bond-collapse-ic ${isCol?"":"open"}" aria-hidden="true"></span>
      </div>
      <div class="r v3-plan-ctrl-row" style="margin-top:6px;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center">
        <select aria-label="Leistungsstufe" style="flex:1;min-width:130px;max-width:190px;padding:6px 8px;height:40px;min-height:40px;font-size:13px" onchange="setPlanLevel('${p.id}',this.value)">${PROG_LEVELS.map(l=>`<option ${getPlanLevel(p)===l?"selected":""}>${l}</option>`).join("")}</select>
      </div>
      <div class="bar" style="margin-top:6px;height:6px"><i style="width:${pc}%"></i></div>
      ${p.challengeType==="pushup" ? (()=>{const st=window.v3GetPushupPlanStatus(p);return`<div class="mu" style="margin-top:4px;font-size:12px">🎯 Ziel: <b>${st.goal} am Stück</b> · ${st.isFinalTest?"🏆 Finaltag (Einheit 18/18)":`Einheit ${st.sessionNum}/18 (Woche ${st.weekNum})`}</div>`})() : ""}
      ${p.rhythm==="every2days" ? `<div class="mu" style="margin-top:4px;font-size:12px">📆 Jeden 2. Tag · 1 Tag Pause${(p.intro||p.rhythm==="every2days")?` · Aufstieg in ${Math.max(1,3-(Number(p.levelCompletions)||0))}×`:""}</div>` : p.days.length?"":(()=>{const d=weekDone(p),n=p.pw||1;return`<div class="mu" style="margin-top:4px;font-size:12px">📆 Woche: ${"●".repeat(Math.min(d,n))}${"○".repeat(Math.max(0,n-d))} <b>${d}/${n}</b>${d>=n?" · 🎉 Ziel erreicht":" · noch "+(n-d)}</div>`})()}
      
      <div style="${isCol?"display:none":""};margin-top:10px">
    `;
    p.items.forEach((it,i)=>{const e=ex(it.ex);if(!e)return;const dn=l[i]||0;it=effective(it,p);const wave=Array.isArray(it.repsPerSet)&&it.repsPerSet.length===it.sets?it.repsPerSet:null;
     h+=`<div style="margin-top:12px;padding-top:8px;border-top:1px solid var(--bd)"><div class="r" style="justify-content:space-between"><b style="cursor:pointer" onclick="tg('${p.id}_${i}')">${esc(e.n)} ${tdo[p.id+"_"+i]?"▲":"▼"}</b> <span class="mu" style="font-size:13px">${wave&&wave.length>1?wave.join(' – '):`${it.sets} × ${it.reps}`}${unit(e)!=="Wdh."?" "+unit(e):""}${+it.kg?" · "+it.kg+" kg":""}</span></div><div class="r v3-set-action-row" style="margin-top:6px;flex-wrap:nowrap;align-items:center;gap:6px;overflow-x:auto">`;
     for(let s=1;s<=it.sets;s++){const sLbl=wave?wave[s-1]:s;h+=`<button class="set ${dn>=s?"on":""}" title="${wave?`Satz ${s}: ${sLbl} Wdh.`:`Satz ${s}`}" onclick="tick('${dt}','${p.id}',${i},${s})">${sLbl}</button>`;}
     h+=`${e.br?`<button class="b v3-act-btn" title="${it.reps} Min. Atmen" aria-label="Atmen ${it.reps} Min." onclick="brOpen('${e.id}',${it.reps},'${dt}','${p.id}',${i})">🌬️ ${it.reps}m</button>`:unit(e)==="Wdh."?`<button class="b g v3-act-btn v3-icon-btn" title="Satz-Zähler starten" aria-label="Satz-Zähler starten" onclick="v28StartPlanSet('${e.id}',${it.reps},'${dt}','${p.id}',${i})">▶</button>`:unit(e)!=="Wdh."?`<button class="b g v3-act-btn" title="Timer starten" aria-label="Timer starten" onclick="holdT('${dt}','${p.id}',${i})">▶ ${it.reps}${unit(e)==="Min."?"m":"s"}</button>`:""}</div>${tdo[p.id+"_"+i]?`<div class="c" style="background:var(--bg)">${detTxt(e)}<div style="margin-top:10px;text-align:right"><button class="b g" style="min-height:44px;padding:6px 14px;border-radius:8px" onclick="closeDet('${p.id}_${i}')">▲ Beschreibung einklappen</button></div></div>`:""}</div>`});
    h+=`</div></div>`});
 }
 h+=`</div>`;

 // 3. Aktivitäten & Routinen (Tracking, Erstellen, Kompakt vs. Ausgeklappt)
 const habitsDue = (S.habits||[]);
 const habitLogToday = S.habitLog[dt] || {};
 const dueCount = habitsDue.length;
 const doneHabitCount = habitsDue.filter(hb=>(habitLogToday[hb.id]===true || (+habitLogToday[hb.id]||0)>0)).length;

 h+=`<div class="c" data-card="home_habits" data-label="Aktivitäten & Routinen">
   <div class="r" style="justify-content:space-between;align-items:center">
     <div><h3>🎯 Aktivitäten & Routinen</h3><span class="mu" style="font-size:12px">${dueCount ? (doneHabitCount + " von " + dueCount + " heute erledigt") : "Noch keine Aktivitäten angelegt"}</span></div>
     <div class="r" style="gap:6px">
       <button class="b g" style="font-size:12px;padding:4px 10px;min-height:36px" onclick="chAct=!chAct;render()">+ Neu</button>
       ${dueCount ? `<button class="chip ${S.ui.actCompact?"":"on"}" style="font-size:12px;padding:4px 10px;min-height:36px" onclick="S.ui.actCompact=!S.ui.actCompact;save();render()">${S.ui.actCompact?"Kompakt ▼":"Alle ▲"}</button>` : ""}
     </div>
   </div>
 `;

 if(typeof chAct !== "undefined" && chAct){
   const hMode = window.habitMode || "days";
   h+=`<div class="c" style="background:var(--bg);margin-top:10px">
     <h4 style="margin:0 0 6px">Neue Aktivität erstellen</h4>
     <input id="act_name" value="${esc(window._actDraftName||"")}" oninput="window._actDraftName=this.value" placeholder="z. B. 2.5L Wasser trinken, 10 Min Physio, 7000 Schritte">
     <div class="r" style="margin-top:8px;gap:6px">
       <button type="button" class="chip ${hMode==="days"?"on":""}" onclick="window.habitMode='days';render()">📅 Wochentage</button>
       <button type="button" class="chip ${hMode==="weekly"?"on":""}" onclick="window.habitMode='weekly';render()">🔄 X× pro Woche</button>
       <button type="button" class="chip ${hMode==="anytime"?"on":""}" onclick="window.habitMode='anytime';render()">⚡ Jederzeit</button>
     </div>
     ${hMode==="days" ? `<div class="r" style="margin-top:8px">
       <span class="mu" style="font-size:13px">Wochentage:</span>
       <div class="r" id="act_days_box">${DAYS.map((d,i)=>`<button type="button" class="chip on" data-d="${i}" onclick="this.classList.toggle('on')">${d}</button>`).join("")}</div>
     </div>` : hMode==="weekly" ? `<div class="r" style="margin-top:8px;align-items:center;gap:8px">
       <span class="mu" style="font-size:13px">Ziel:</span>
       <input id="act_week" type="number" min="1" max="14" value="${window._actDraftWeek||3}" oninput="window._actDraftWeek=+this.value||1" style="width:72px">
       <span class="mu" style="font-size:13px">× pro Woche</span>
     </div>` : `<div class="mu" style="margin-top:8px;font-size:12px">⚡ Jederzeit ausführbar – beliebig oft abhakbar, ohne feste Pflicht-Tage.</div>`}
     <div class="r" style="margin-top:10px">
       <button class="b" onclick="const m=window.habitMode||'days';const days=m==='days'?[...document.querySelectorAll('#act_days_box .chip.on')].map(b=>+b.dataset.d):[];addHabit(document.getElementById('act_name').value, 0, 0, days)">Aktivität speichern</button>
       <button class="b g" onclick="chAct=false;window._actDraftName='';render()">Abbrechen</button>
     </div>
   </div>`;
 }

 if(S.habits.length){
  h+=`<div style="margin-top:8px">`;
  if(!habitsDue.length){
   h+=`<div class="mu" style="font-size:13px">Für heute sind keine Aktivitäten geplant (${S.habits.length} insgesamt angelegt).</div>`;
  } else if(S.ui.actCompact){
   h+=`<div class="r" style="gap:6px;flex-wrap:wrap">`+habitsDue.map(hb=>{
     const isD = habitLogToday[hb.id]===true || (+habitLogToday[hb.id]||0)>0;
     return `<button class="chip ${isD?"on":""}" style="min-height:38px;font-size:13px" onclick="trackHabit('${hb.id}', true)">${isD?"✓ ":"○ "}${esc(hb.name)} ${+habitLogToday[hb.id]||0}×</button>`;
   }).join("")+`</div>`;
 } else {
   h+=habitsDue.map(hb=>{
     const isD = habitLogToday[hb.id]===true || (+habitLogToday[hb.id]||0)>0;
     const normMode = normalizeHabitMode(hb);
     const modeTxt = normMode==="anytime" ? "⚡ Jederzeit" : normMode==="weekly" ? ("🔄 "+(hb.weeklyTarget||3)+"×/Woche") : (Array.isArray(hb.targetDays)&&hb.targetDays.length && hb.targetDays.length<7 ? hb.targetDays.map(d=>DAYS[d]).join(", ") : "Täglich");
     const isMind = !!(hb.isMindHabit || String(hb.name||"").startsWith("🧠"));
     const isOpen = !!tdo["hm_"+hb.id];
     return `<div style="margin-top:8px;padding:6px 0;border-bottom:1px solid var(--bd)">
       <div class="r" style="align-items:center;gap:6px">
         <span style="flex:1;min-width:140px">
           <b>${esc(hb.name)}</b> <small class="mu" style="font-size:11px">· ${modeTxt}</small>
           ${isMind ? `<button type="button" class="chip" style="padding:2px 8px;font-size:11px;margin-left:4px" onclick="tg('hm_${esc(hb.id)}')">${isOpen?"▲ Weniger":"▾ Text & Logbuch"}</button>` : ""}
           <br><span class="mu" style="font-size:12px">✓ ${hb.doneCount||0}× absolviert${normMode==="anytime"?"":(" · ✗ "+(hb.missedCount||0)+"× ausgelassen")}</span>
         </span>
         <div class="r" style="gap:4px">
           ${hb.weightLossOutdoor && typeof window.v3OutdoorStartSport === "function" ? `<button type="button" class="b" style="min-height:40px;padding:6px 10px;font-size:13px" onclick="v3OutdoorStartSport('run')"><svg class="bond-gps-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 2.2a6.1 6.1 0 0 0-6.1 6.1c0 4.2 5.1 9.4 5.7 10a.55.55 0 0 0 .8 0c.6-.6 5.7-5.8 5.7-10A6.1 6.1 0 0 0 12 2.2Zm0 8.5a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8Z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M7.2 16.5C4.8 17.1 3.3 18 3.3 19.2c0 1.6 3.9 2.8 8.7 2.8s8.7-1.2 8.7-2.8c0-1.2-1.5-2.1-3.9-2.7"/></svg>Start</button>` : ""}
           <button class="b ${isD?"":"g"}" style="min-height:40px;padding:6px 12px;font-size:13px" onclick="trackHabit('${hb.id}', true)">${isD?"✓ Noch einmal":"Abhaken"}</button>
         </div>
       </div>
       ${isMind && isOpen ? `<div class="c" style="background:var(--bg);margin:8px 0 2px;padding:10px">
         <div style="font-size:13px;font-weight:600;color:var(--ac);margin-bottom:8px">„${esc(hb.fullText || hb.name.replace(/^🧠\s*/,""))}“</div>
         <div class="r" style="gap:6px;flex-wrap:nowrap">
           <input id="hm_note_${esc(hb.id)}" style="flex:1;font-size:13px;padding:7px 10px" placeholder="Gedanke für dein Mental-Logbuch...">
           <button type="button" class="b g" style="padding:7px 12px;min-height:38px;font-size:12px;white-space:nowrap" onclick="v3AddHabitMindJournal('${esc(hb.id)}')">📓 Notieren</button>
         </div>
       </div>` : ""}
     </div>`;
   }).join("");
  }
  h+=`</div>`;
 }
 h+=`</div>`;

 h+=doneWeekHtml()+quoteHtml()+favHtml();

 return h;
}
function tick(dt,pid,i,s){S.log[dt]=S.log[dt]||{};const l=S.log[dt][pid]=S.log[dt][pid]||{},p=S.plans.find(x=>x.id===pid),was=p?planPct(p,dt):0;l[i]=(l[i]||0)>=s?s-1:s;save();render();if(p&&was<100&&planPct(p,dt)>=100){toast("Plan geschafft für heute – stark! 💪");try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}}}

function vPlans(){
 if(ed)return vEdit();
 const voiceBtn=typeof window.BondVoice?.toggleBtnHtml==='function'?window.BondVoice.toggleBtnHtml({compact:true}):'';
 let h=`<h2>Meine Pläne</h2><div class="r" style="align-items:center"><button class="b" onclick="newPlan()">+ Neuer Plan</button><button class="b g" onclick="imp()">Plan importieren</button>${voiceBtn}</div>`;
 S.plans.forEach(p=>{
  if(p.intro&&!p.rhythm&&(!p.days||!p.days.length))p.rhythm="every2days";
  const optOpen=!!(S.ui?.planOptOpen?.[p.id])||cdel===p.id;
  const rMode=p.rhythm==="every2days"?"every2days":(p.days&&p.days.length?"days":"week");
  const rText=rMode==="every2days"?"Jeden 2. Tag · 1 Tag Pause":(rMode==="days"?p.days.map(d=>DAYS[d]).join(", "):p.pw+"×/Woche flexibel");
  const pencilSvg='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>';
  h+=`<div class="c" style="padding:12px 13px" data-plan-item-id="${esc(p.id)}">
   <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
    ${miniBodyMap(p.items)}
    <div style="flex:1;min-width:0">
     <div style="font-weight:750;font-size:15.5px;line-height:1.25">${esc(p.name)}</div>
     <div class="mu" style="font-size:12px;margin-top:2px">${rText} · ${p.items.length} Üb.</div>
    </div>
    <select style="width:auto;padding:4px 8px;min-height:34px;font-size:12px;flex-shrink:0" onchange="setPlanLevel('${p.id}', this.value)">${PROG_LEVELS.map(l=>`<option value="${l}" ${getPlanLevel(p)===l?"selected":""}>${l}</option>`).join("")}</select>
   </div>
   <div class="r" style="gap:6px;margin-top:9px;align-items:center">
    <button class="b" style="padding:6px 13px;min-height:38px;font-size:13px" onclick="if(typeof v3OpenPlayer==='function')v3OpenPlayer('${p.id}');else go('today')">▶ Starten</button>
    <button type="button" class="b g" style="padding:0;width:40px;min-width:40px;height:38px;min-height:38px;display:inline-flex;align-items:center;justify-content:center" onclick="editPlan('${p.id}')" aria-label="Plan bearbeiten" title="Plan bearbeiten">${pencilSvg}</button>
    <button type="button" class="chip ${optOpen?'on':''}" style="padding:6px 11px;min-height:38px;font-size:12.5px;margin-left:auto" onclick="S.ui=S.ui||{};S.ui.planOptOpen=S.ui.planOptOpen||{};S.ui.planOptOpen['${p.id}']=!S.ui.planOptOpen['${p.id}'];render()">Details ${optOpen?'▴':'▾'}</button>
   </div>
   ${optOpen?`<div style="margin-top:9px;padding-top:9px;border-top:1px solid var(--bd)">
    <div style="margin-bottom:10px">
     <div class="mu" style="font-size:12px;font-weight:700;margin-bottom:6px">Wann &amp; wie oft üben?</div>
     <div class="r" style="gap:6px">
      <button type="button" class="chip ${rMode==='days'?'on':''}" style="padding:6px 10px;font-size:12px" onclick="setPlanRhythmMode('${p.id}','days')">Feste Tage</button>
      <button type="button" class="chip ${rMode==='week'?'on':''}" style="padding:6px 10px;font-size:12px" onclick="setPlanRhythmMode('${p.id}','week')">Mal / Woche</button>
      <button type="button" class="chip ${rMode==='every2days'?'on':''}" style="padding:6px 10px;font-size:12px" onclick="setPlanRhythmMode('${p.id}','every2days')">Jeden 2. Tag</button>
     </div>
     ${rMode==='days'?`<div class="r" style="gap:5px;margin-top:7px">${DAYS.map((d,i)=>`<button type="button" class="chip ${(p.days||[]).includes(i)?'on':''}" style="padding:5px 9px;font-size:12px" onclick="togglePlanDayInline('${p.id}',${i})">${d}</button>`).join("")}</div>`:rMode==='week'?`<div class="r" style="gap:8px;margin-top:7px;align-items:center"><button type="button" class="chip" style="padding:4px 12px" onclick="stepPlanPwInline('${p.id}',-1)">−</button><b>${p.pw||1}× pro Woche flexibel</b><button type="button" class="chip" style="padding:4px 12px" onclick="stepPlanPwInline('${p.id}',1)">+</button></div>`:`<p class="mu" style="font-size:12px;margin:6px 0 0">Immer 1 Ruhetag Abstand nach jeder erledigten Einheit.${(p.intro||p.rhythm==='every2days')?` Nächster Stufenaufstieg nach ${Math.max(1,3-(Number(p.levelCompletions)||0))} weiteren Abschlüssen.`:''}</p>`}
    </div>
    ${bodyMap(p.items)}
    <div class="r" style="margin-top:8px">
     <button class="b g" onclick="share('${p.id}')">Teilen</button>
     ${typeof v3DuplicatePlan==='function'?`<button class="b g" onclick="v3DuplicatePlan('${p.id}')">📋 Kopie</button>`:''}
     ${typeof v3OpenPlanExportModal==='function'?`<button class="b g" onclick="v3OpenPlanExportModal('${p.id}')">🖼️ Druck</button>`:''}
     ${cdel===p.id?`<button class="b" style="background:#dc2626;color:#fff" onclick="delPlan('${p.id}')">Wirklich löschen</button><button class="b g" onclick="cdel=null;render()">Abbrechen</button>`:`<button class="x" onclick="delPlan('${p.id}')" title="Löschen">🗑</button>`}
    </div>
   </div>`:''}
  </div>`;
 });
 const CUR=(window.FITNESS_CATALOG && window.FITNESS_CATALOG.plans && Array.isArray(window.FITNESS_CATALOG.plans.curated))?window.FITNESS_CATALOG.plans.curated:[];
 const TPL=getTpl();
 const curCards=CUR.map((t,i)=>{
  const names=String(t[1]||'').split(',').map(x=>x.trim()).filter(Boolean);
  const mapItems=names.map(nm=>{const found=EX.find(e=>e.n.toLowerCase()===nm.toLowerCase())||EX.find(e=>e.n.toLowerCase().includes(nm.toLowerCase()));return found?{ex:found.id}:null;}).filter(Boolean);
  return `<div class="c" style="margin:8px 0">
   <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
    <div style="flex:1;min-width:160px"><b>${esc(t[0])}</b><div class="mu" style="font-size:11px;margin-top:2px">3×/Woche (flexibel) · ${names.length} Übungen</div></div>
    <button type="button" class="b g" onclick="if(typeof addCurated==='function')addCurated(${i})">+ Übernehmen</button>
   </div>
   <details style="margin-top:6px"><summary class="mu" style="cursor:pointer;font-size:12px">Übungen &amp; Muskelkarte ansehen</summary><div style="margin-top:6px"><p class="mu" style="font-size:12px">${esc(names.join(', '))}</p>${bodyMap(mapItems)}</div></details>
  </div>`;
 }).join('');
 h+=`<div class="c" style="margin-top:14px"><details ${window._bondPlansOpen?.curated?'open':''} ontoggle="window._bondPlansOpen=window._bondPlansOpen||{};window._bondPlansOpen.curated=this.open"><summary style="font-weight:700;cursor:pointer;line-height:1.35">📚 Kuratierte Plan-Vorlagen <span class="bond-count-pill">${TPL.length+CUR.length}</span><div class="mu" style="font-weight:400;font-size:12px;margin-top:3px">Fertige Trainingspläne (z. B. Büro-Fit, Rücken, Läufer, Dehnen) zum Übernehmen.</div></summary><div style="margin-top:10px"><p class="mu" style="margin-top:0;font-size:12px">Vorlage übernehmen und Tage, Sätze oder Gewichte jederzeit frei anpassen.</p>`+TPL.map((t,i)=>`<div class="c" style="margin:8px 0">
  <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
   <div style="flex:1;min-width:160px"><b>${esc(t[0])}</b><div class="mu" style="font-size:12px">${esc(t[3])}</div><div class="mu" style="font-size:11px;margin-top:2px">${t[1].split(",").map(d=>DAYS[d]).join(", ")} · ${t[2].split(";").length} Übungen</div></div>
   <button class="b g" onclick="addTpl(${i})">+ Übernehmen</button>
  </div>
  <details style="margin-top:6px"><summary class="mu" style="cursor:pointer;font-size:12px">Übungen &amp; Muskelkarte ansehen</summary><div style="margin-top:6px"><p class="mu" style="font-size:12px">${esc(t[2].split(";").map(s=>s.split(",")[0]).join(", "))}</p>${bodyMap(t[2].split(";").map(s=>({ex:(EX.find(x=>x.n===s.split(",")[0])||{}).id})))}</div></details>
 </div>`).join("")+curCards+`</div></details></div>`;
 return h}
const isT=e=>!!e&&(e.c==="Dehnung"||["Unterarmstütz","Seitstütz","Wandsitzen","Einbeinstand","Tandemstand","Standwaage","Storchstand","Kissen-Balance","Hoher Stütz","Zehenstand halten","Flamingo-Stand","Tiefe Hocke halten","Wandstütz","Nacken-Isometrie","Greifkraft-Training","Kurzer Fuß","Copenhagen Plank","Split Squat Hold","Push-Up Hold","5-Sekunden-Brücke","Hollow Body Hold","Wall Handstand","L-Sit"].includes(e.n));
const getTpl=()=>(window.FITNESS_CATALOG && window.FITNESS_CATALOG.plans && Array.isArray(window.FITNESS_CATALOG.plans.templates)) ? window.FITNESS_CATALOG.plans.templates : [];
function addTpl(i){const t=getTpl()[i];if(!t)return;const items=t[2].split(";").map(s=>{const[n,a,b,c]=s.split(",");const e=EX.find(x=>x.n===n);return e?{ex:e.id,sets:+a,reps:+b,kg:+c}:null}).filter(Boolean);const d=t[1].split(",").map(Number);S.plans.push({id:"p"+Date.now()+i,name:t[0].replace(/\s*\(Anfänger\)/g,""),days:d,pw:d.length,items,level:S.defaultPlanLevel||"Anfänger"});save();toast(t[0]+" übernommen");render()}
let tdo={},cdel=null,reg="Alle Regionen",sub="Alle";function tg(k){tdo[k]=!tdo[k];render()}
function detTxt(e){return`<div class="r" style="margin-top:4px">${fig(e,0,110)}${fig(e,1,110)}</div><p class="mu" style="font-size:13px;margin:6px 0 0">${legend(e)}</p><p>${esc(e.d||"")}</p>${e.s?`<p><b>Start:</b> ${esc(e.s)}<br><b>Ende:</b> ${esc(e.e)}</p>`:""}<details style="margin:8px 0"><summary style="font-weight:600;cursor:pointer;color:var(--ac)">📖 Details, Anleitung & Hinweise</summary><div style="margin-top:6px">${e.l?`<p><b>Genauere Anleitung:</b> ${esc(e.l)}</p>`:""}${e.r?`<p><b>Schonend & aufbauend:</b> ${esc(e.r)}</p>`:""}${e.g?`<p><b>Gut bei / Ziel:</b> ${esc(e.g)}</p>`:""}${e.x?`<p><b>Eher nicht machen bei:</b> ${esc(e.x)}</p>`:""}</div></details>${ytHtml(e)}<a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.n+" Übung Anleitung")}">▶ Videos auf YouTube suchen</a>`}
const REG={"Nacken":/Nack|Halswirbel/,"Schulter":/Schulter|Rotatoren/,"Arm/Hand":/Arm|Bizeps|Trizeps|Handgelenk|Unterarm|Ellbogen|Greifkraft|Tennisarm/,"Rücken":/Rücken|Wirbelsäule|Haltung/,"Rumpf/Bauch":/Rumpf|Bauch/,"Hüfte/Gesäß":/Hüft|Gesäß|Leiste|Becken/,"Knie/Oberschenkel":/Knie|Oberschenkel|Beinkraft/,"Wade/Fuß":/Wade|Fuß|Sprunggelenk|Achilles|Zehen/,"Ganzkörper":/Ganzkörper|Ausdauer|Aufwärmen|Koordination/};
const inReg=(e,r)=>r==="Alle Regionen"||(REG[r]?REG[r].test((e.n||"")+" "+(e.g||"")):true);
function cpId(i){const t=document.getElementById(i);t.focus();t.select();t.setSelectionRange(0,t.value.length);const ok=()=>toast("Kopiert"),fb=()=>{try{document.execCommand("copy")?ok():toast("Bitte den markierten Text manuell kopieren")}catch(e){toast("Bitte den markierten Text manuell kopieren")}};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t.value).then(ok,fb);else fb()}
function expHist(){const rows=["Datum;Plan;Übung;Sätze erledigt;Sätze geplant;Wdh./Sek.;kg;Erfüllung %"];
Object.keys(S.log).sort().forEach(d=>S.plans.forEach(p=>{const l=(S.log[d]||{})[p.id];if(!l)return;p.items.forEach((it,i)=>{const e=ex(it.ex),dn=Math.min(+it.sets,l[i]||0);if(dn)rows.push([d,p.name,e?e.n:"?",dn,it.sets,it.reps,it.kg,Math.round(dn/it.sets*100)].join(";"))})}));
const cu=S.custom.map(c=>({...c,img:undefined,draw:undefined})),code=btoa(unescape(encodeURIComponent(JSON.stringify({log:S.log,plans:S.plans,cu}))));
document.getElementById("app").innerHTML=`<h2>Verlauf exportieren</h2><div class="c"><h3>Tabelle · Excel &amp; Notizen</h3><p class="mu">Spalten durch Semikolon getrennt. Kopieren und in Excel oder eine Tabelle einfügen. Es werden nur Einträge mit erledigten Sätzen aufgelistet.</p><textarea rows="8" id="csv" readonly>${esc(rows.join("\n"))}</textarea><div class="r" style="margin-top:8px"><button class="b" onclick="cpId('csv')">Tabelle kopieren</button></div></div><div class="c"><h3>Sicherungscode</h3><p class="mu">Enthält Verlauf, Pläne und eigene Übungen (ohne Fotos). Auf einem anderen Gerät unter „Verlauf importieren“ einfügen.</p><textarea rows="4" id="cd" readonly>${code}</textarea><div class="r" style="margin-top:8px"><button class="b" onclick="cpId('cd')">Code kopieren</button></div></div><button class="b g" onclick="render()">Zurück</button>`}
function impHist(){document.getElementById("app").innerHTML=`<h2>Verlauf importieren</h2><div class="c"><p class="mu">Der Code fügt Verlauf, fehlende Pläne und eigene Übungen hinzu. Vorhandene Einträge bleiben erhalten, bei Doppelungen zählt der höhere Wert.</p><textarea rows="6" id="cd" placeholder="Code hier einfügen"></textarea><div class="r" style="margin-top:8px"><button class="b" onclick="doImpH()">Importieren</button><button class="b g" onclick="render()">Abbrechen</button></div></div>`}
function doImpH(){try{const o=JSON.parse(decodeURIComponent(escape(atob(document.getElementById("cd").value.trim()))));(o.cu||[]).forEach(c=>{if(!S.custom.some(x=>x.id===c.id))S.custom.push(c)});(o.plans||[]).forEach(p=>{if(!S.plans.some(x=>x.id===p.id))S.plans.push(p)});Object.keys(o.log||{}).forEach(d=>{S.log[d]=S.log[d]||{};Object.keys(o.log[d]).forEach(pid=>{const a=S.log[d][pid]=S.log[d][pid]||{},b=o.log[d][pid];Object.keys(b).forEach(i=>{a[i]=Math.max(a[i]||0,b[i])})})});save();toast("Verlauf importiert");go("hist")}catch(e){toast("Der Code ist ungültig.")}}
function miniBodyMap(items){
const cnt={};Object.keys(REG).forEach(r=>{if(r==="Ganzkörper")return;cnt[r]=items.filter(it=>{const e=ex(it.ex);return e&&inReg(e,r)}).length});
const fo=n=>n?Math.min(1,.4+.2*n):.82,fc=n=>n?"var(--ac)":"var(--bd)";
const sh=(r,x,y,w,h,rx)=>{const n=cnt[r]||0;return`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fc(n)}" fill-opacity="${fo(n)}"/>`};
const ci=(r,x,y,rr)=>{const n=cnt[r]||0;return`<circle cx="${x}" cy="${y}" r="${rr}" fill="${fc(n)}" fill-opacity="${fo(n)}"/>`};
const body=(cx,back)=>`<g transform="translate(${cx} 0)"><circle cx="0" cy="10" r="8" fill="var(--bd)" fill-opacity=".82"/>${sh("Nacken",-3,17,6,6,2)}${sh(back?"Rücken":"Rumpf/Bauch",-12,24,24,30,5)}${ci("Schulter",-14,27,6)}${ci("Schulter",14,27,6)}${sh("Arm/Hand",-25,32,7,28,3)}${sh("Arm/Hand",18,32,7,28,3)}${sh("Hüfte/Gesäß",-12,54,24,11,4)}${sh("Knie/Oberschenkel",-12,66,11,22,4)}${sh("Knie/Oberschenkel",1,66,11,22,4)}${sh("Wade/Fuß",-11,89,9,19,4)}${sh("Wade/Fuß",2,89,9,19,4)}</g>`;
return`<svg viewBox="0 0 140 110" width="58" height="46" style="flex:none" aria-hidden="true">${body(35,0)}${body(105,1)}</svg>`}
function bodyMap(items){
const cnt={};Object.keys(REG).forEach(r=>{if(r==="Ganzkörper")return;cnt[r]=items.filter(it=>{const e=ex(it.ex);return e&&inReg(e,r)}).length});
const fo=n=>n?Math.min(1,.35+.2*n):.8,fc=n=>n?"var(--ac)":"var(--bd)";
const sh=(r,x,y,w,h,rx)=>{const n=cnt[r]||0;return`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fc(n)}" fill-opacity="${fo(n)}"/>`};
const ci=(r,x,y,rr)=>{const n=cnt[r]||0;return`<circle cx="${x}" cy="${y}" r="${rr}" fill="${fc(n)}" fill-opacity="${fo(n)}"/>`};
const body=(cx,back)=>`<g transform="translate(${cx} 0)"><circle cx="0" cy="10" r="8" fill="var(--bd)" fill-opacity=".8"/>${sh("Nacken",-3,17,6,6,2)}${sh(back?"Rücken":"Rumpf/Bauch",-12,24,24,30,5)}${ci("Schulter",-14,27,6)}${ci("Schulter",14,27,6)}${sh("Arm/Hand",-25,32,7,28,3)}${sh("Arm/Hand",18,32,7,28,3)}${sh("Hüfte/Gesäß",-12,54,24,11,4)}${sh("Knie/Oberschenkel",-12,66,11,22,4)}${sh("Knie/Oberschenkel",1,66,11,22,4)}${sh("Wade/Fuß",-11,89,9,19,4)}${sh("Wade/Fuß",2,89,9,19,4)}</g>`;
const txt=Object.keys(cnt).filter(r=>cnt[r]).sort((a,b)=>cnt[b]-cnt[a]).map(r=>cnt[r]>1?r+" "+cnt[r]+"×":r).join(" · ");
return`<div class="r" style="margin-top:8px;flex-wrap:nowrap;align-items:flex-start"><svg viewBox="0 0 140 110" width="106" height="84" style="flex:none">${body(35,0)}${body(105,1)}</svg><div class="mu" style="font-size:12.5px"><b>Angesprochen:</b> ${txt||"–"}<br><span style="font-size:11px">Links Vorderseite, rechts Rückseite. Je dunkler, desto mehr Übungen.</span></div></div>`}
let tm=null,tmi=null,AC=null;
function tmBar(){let b=document.getElementById("tmr");if(!b){b=document.createElement("div");b.id="tmr";b.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px)));background:var(--ac);color:var(--bg);padding:6px 8px 6px 16px;border-radius:12px;z-index:8;display:none;gap:8px;align-items:center;font-weight:700;white-space:nowrap";b.innerHTML='<span id="tmt"></span><button class="x" style="color:var(--bg);min-width:36px;min-height:36px" onclick="tmStop()">✕</button>';document.body.appendChild(b)}return b}
function tmTick(){if(!tm)return;const r=Math.ceil((tm.end-Date.now())/1000);if(r<=0){const a=tm.auto,l=tm.label;tmStop();beep();toast(l+": Zeit abgelaufen");if(a)a();return}tmBar().style.display="flex";document.getElementById("tmt").textContent=tm.label+": "+r+" s"}
function tmStart(s,label,auto){tmStop();try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume&&AC.resume()}catch(e){}tm={end:Date.now()+s*1000,label,auto};tmi=setInterval(tmTick,250);tmTick()}
function tmStop(){clearInterval(tmi);tmi=null;tm=null;const b=document.getElementById("tmr");if(b)b.style.display="none"}
function beep(){try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}try{if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);o.frequency.value=880;g.gain.value=.15;o.start();setTimeout(()=>o.stop(),350)}catch(e){}}
function holdT(dt,pid,i){const p=S.plans.find(x=>x.id===pid),it=p&&effective(p.items[i],p),e=it&&ex(it.ex);if(!e)return;tmStart(unit(e)==="Min."?+it.reps*60:+it.reps,e.n,()=>tickNext(dt,pid,i,+it.sets))}
function tickNext(dt,pid,i,max){S.log[dt]=S.log[dt]||{};const l=S.log[dt][pid]=S.log[dt][pid]||{},p=S.plans.find(x=>x.id===pid),was=p?planPct(p,dt):0;if((l[i]||0)<max){l[i]=(l[i]||0)+1;save();if(tab==="today")render();if(p&&was<100&&planPct(p,dt)>=100)toast("Plan geschafft für heute – stark! 💪")}}
let rm=null;
function remOpen(pid){const p=S.plans.find(x=>x.id===pid);if(!p)return;const d=new Date();d.setDate(d.getDate()+56);const D={1:[2],2:[1,4],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]};rm={pid,days:p.days.length?p.days.slice():(D[p.pw]||[0,2,4]).slice(),time:"18:00",dur:45,pre:10,mode:"count",count:12,until:iso(d)};remView()}
function rmDay(i){rm.days=rm.days.includes(i)?rm.days.filter(x=>x!==i):rm.days.concat(i).sort();remView()}
function remView(){const p=S.plans.find(x=>x.id===rm.pid);if(!p){rm=null;render();return}
document.getElementById("app").innerHTML=`<h2>Erinnerung im Kalender</h2><div class="c"><b>${esc(p.name)}</b><p class="mu">Erstellt eine Kalenderdatei mit wiederkehrenden Terminen. Nach dem Öffnen fragt dein Handy, ob die Termine hinzugefügt werden sollen. Danach erinnert dich der Kalender, auch wenn die App geschlossen ist.</p><p class="mu">Wochentage</p><div class="r">${DAYS.map((d,i)=>`<button class="chip ${rm.days.includes(i)?"on":""}" onclick="rmDay(${i})">${d}</button>`).join("")}</div><p class="mu">Uhrzeit</p><input type="time" value="${rm.time}" oninput="rm.time=this.value"><p class="mu">Dauer</p><select onchange="rm.dur=+this.value">${[15,30,45,60,90].map(v=>`<option value="${v}" ${rm.dur===v?"selected":""}>${v} Min.</option>`).join("")}</select><p class="mu">Erinnerung</p><select onchange="rm.pre=+this.value">${[[0,"Zur Startzeit"],[10,"10 Min. vorher"],[30,"30 Min. vorher"],[60,"1 Std. vorher"],[120,"2 Std. vorher"]].map(([v,l])=>`<option value="${v}" ${rm.pre===v?"selected":""}>${l}</option>`).join("")}</select><p class="mu">Die Termine enden</p><div class="r"><button class="chip ${rm.mode==="count"?"on":""}" onclick="rm.mode='count';remView()">nach Anzahl</button><button class="chip ${rm.mode==="until"?"on":""}" onclick="rm.mode='until';remView()">an einem Datum</button></div>${rm.mode==="count"?`<p class="mu">Anzahl Termine insgesamt</p><input type="number" min="1" max="200" value="${rm.count}" oninput="rm.count=+this.value||1">`:`<p class="mu">Letzter Tag</p><input type="date" value="${rm.until}" oninput="rm.until=this.value">`}</div><div class="r"><button class="b" onclick="makeIcs()">Kalenderdatei erstellen</button><button class="b g" onclick="rm=null;render()">Abbrechen</button></div>`}
function makeIcs(){const p=S.plans.find(x=>x.id===rm.pid);if(!p)return;
if(!rm.days.length){toast("Bitte mindestens einen Wochentag wählen.");return}
if(!/^\d\d:\d\d$/.test(rm.time||"")){toast("Bitte eine Uhrzeit wählen.");return}
const [hh,mm]=rm.time.split(":").map(Number),now=new Date(),pad=n=>String(n).padStart(2,"0");let d=new Date(now.getFullYear(),now.getMonth(),now.getDate(),hh,mm);
for(let k=0;k<9&&(!rm.days.includes(wd(d))||d<=now);k++)d.setDate(d.getDate()+1);
const f=x=>x.getFullYear()+pad(x.getMonth()+1)+pad(x.getDate())+"T"+pad(x.getHours())+pad(x.getMinutes())+pad(x.getSeconds());
let rule="FREQ=WEEKLY;BYDAY="+rm.days.map(i=>["MO","TU","WE","TH","FR","SA","SU"][i]).join(",");
if(rm.mode==="until"){var ruleG=null;const u=new Date((rm.until||"")+"T23:59:59");if(isNaN(u)||u<d){toast("Das Enddatum liegt vor dem ersten Termin ("+d.toLocaleDateString("de-AT")+").");return}rule+=";UNTIL="+f(u);ruleG=rule.split(";UNTIL=")[0]+";UNTIL="+u.toISOString().replace(/[-:]/g,"").split(".")[0]+"Z"}else rule+=";COUNT="+Math.max(1,Math.min(200,rm.count||1));
const end=new Date(d.getTime()+rm.dur*60000),q=t=>String(t).replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n");
const desc=p.items.map(it=>{const e=ex(it.ex);return "• "+(e?e.n:"?")+" "+it.sets+" × "+it.reps+(e&&unit(e)!=="Wdh."?" "+unit(e):"")+(+it.kg?" · "+it.kg+" kg":"")}).join("\n");
const L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//BOND//DE","CALSCALE:GREGORIAN","METHOD:PUBLISH","BEGIN:VEVENT","UID:"+p.id+"-"+Date.now()+"@bond-training","DTSTAMP:"+new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,""),"DTSTART:"+f(d),"DTEND:"+f(end),"RRULE:"+rule,"SUMMARY:"+q("Training: "+p.name),"DESCRIPTION:"+q(desc),"BEGIN:VALARM","TRIGGER:"+(rm.pre?"-PT"+rm.pre+"M":"PT0S"),"ACTION:DISPLAY","DESCRIPTION:"+q("Training: "+p.name),"END:VALARM","END:VEVENT","END:VCALENDAR"];
const fold=l=>{let o="";while(l.length>60){o+=l.slice(0,60)+"\r\n ";l=l.slice(60)}return o+l},txt=L.map(fold).join("\r\n")+"\r\n",fn="BOND-"+p.name.replace(/[^A-Za-z0-9äöüÄÖÜß-]+/g,"-")+".ics";
window._lastIcsExport={fn,txt};
window.shareLastIcs=async function(){const d=window._lastIcsExport;if(!d)return;const dl=()=>{try{const b=new Blob([d.txt],{type:"text/calendar;charset=utf-8"}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=d.fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},4000)}catch(e){}};try{if(navigator.share){const f=new File([d.txt],d.fn,{type:"text/calendar;charset=utf-8"});if(!navigator.canShare||navigator.canShare({files:[f]})){await navigator.share({files:[f],title:d.fn});return;}}}catch(err){if(err&&err.name==="AbortError")return;}dl();};
const isIosIcs=/iPad|iPhone|iPod/i.test(navigator.userAgent||"")||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
if(isIosIcs&&navigator.share){window.shareLastIcs();}else{try{const b=new Blob([txt],{type:"text/calendar;charset=utf-8"}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=fn;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},4000)}catch(e){}}
const first=d.toLocaleDateString("de-AT",{weekday:"long",day:"numeric",month:"long"})+" um "+rm.time+" Uhr",tz=(Intl.DateTimeFormat().resolvedOptions().timeZone)||"Europe/Vienna",gcal="https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent("Training: "+p.name)+"&dates="+f(d)+"/"+f(end)+"&details="+encodeURIComponent(desc)+"&recur="+encodeURIComponent("RRULE:"+(typeof ruleG==="string"?ruleG:rule))+"&ctz="+encodeURIComponent(tz);
document.getElementById("app").innerHTML=`<h2>Kalenderdatei erstellt</h2><div class="c"><p>Erster Termin: <b>${esc(first)}</b>, danach jeweils ${rm.days.map(i=>DAYS[i]).join(", ")}, ${rm.mode==="count"?rm.count+" Termine insgesamt":"bis "+new Date(rm.until+"T12:00").toLocaleDateString("de-AT")}.</p><p class="mu"><b>iPhone:</b> Tippe nach dem Download (oder über „Kalenderdatei teilen / öffnen“) auf die Datei und wähle „Alle hinzufügen“.<br><b>Android:</b> Öffne die heruntergeladene Datei (Benachrichtigung oder Downloads) mit dem Google Kalender.</p><button type="button" class="b" style="margin-top:6px" onclick="shareLastIcs()">📅 Kalenderdatei teilen / öffnen</button></div><div class="c"><h3>Direkt in Google Kalender</h3><p class="mu">Alternative ohne Datei: öffnet Google Kalender mit dem fertig ausgefüllten wiederkehrenden Termin. Die Erinnerung stellst du dort im Termin ein.</p><a class="b" style="display:inline-block;text-decoration:none" target="_blank" rel="noopener" href="${gcal}">📅 In Google Kalender öffnen</a></div><div class="c"><h3>Hat kein Download gestartet?</h3><p class="mu">Dann kopiere den Text, speichere ihn in einer Textdatei mit der Endung .ics und öffne diese. In manchen Vorschauen und eingebetteten Ansichten sind Downloads gesperrt, auf deiner eigenen Adresse (GitHub) funktionieren sie.</p><textarea rows="5" id="ics" readonly>${esc(txt)}</textarea><div class="r" style="margin-top:8px"><button class="b" onclick="cpId('ics')">Text kopieren</button></div></div><button class="b g" onclick="rm=null;render()">Fertig</button>`}
function setTheme(k){if(k==='dark-gold'){S.palette='gold';S.mode='dark'}else{S.mode=k;S.theme=k}save();applyTheme();render()}
function vSet(){
 const t=S.theme||"auto";
 return `<h2>Einstellungen</h2>
 <div class="c">
   <h3>Darstellung & Design</h3>
   <div class="r">${[["auto","🌓 Auto"],["light","☀️ Hell"],["dark","🌙 Dunkel"],["dark-gold","✨ Schwarz / Gold"]].map(([k,l])=>`<button class="chip ${t===k?"on":""}" onclick="setTheme('${k}')">${l}</button>`).join("")}</div>
   <p class="mu">„Schwarz / Gold“ bietet ein edles OLED-Tiefschwarz mit warmen Gold-Akzenten.</p>
 </div>

 <div class="c">
   <h3>Sprache / Language</h3>
   <div class="r">
     <button class="chip ${S.lang==='de'?'on':''}" onclick="switchLanguage('de')">🇩🇪 Deutsch</button>
     <button class="chip ${S.lang==='en'?'on':''}" onclick="switchLanguage('en')">🇬🇧 English</button>
   </div>
 </div>

 <div class="c">
   <h3>Kalender-Erinnerung</h3>
   <p class="mu">Erstellt wiederkehrende Kalendertermine mit Erinnerung, die du direkt im Kalender deines Handys übernimmst.</p>
   ${S.plans.length?S.plans.map(p=>`<div class="r" style="margin-top:8px"><span style="flex:1">${esc(p.name)}</span><button class="b g" onclick="remOpen('${p.id}')">📅 Termine (.ics)</button></div>`).join(""):`<p class="mu">Lege zuerst einen Plan an.</p>`}
 </div>

 <div class="c">
   <h3>Pläne sichern & übertragen</h3>
   <div class="r"><button class="b g" onclick="expPlans()">Alle Pläne exportieren</button><button class="b g" onclick="imp()">Pläne importieren</button></div>
 </div>

 <div class="c">
   <h3>Verlauf sichern</h3>
   <div class="r"><button class="b g" onclick="expHist()">Verlauf exportieren</button><button class="b g" onclick="impHist()">Verlauf importieren</button></div>
 </div>`;
}

function expPlans(){const cu=S.custom.map(c=>({...c,img:undefined,draw:undefined})),code=btoa(unescape(encodeURIComponent(JSON.stringify({plans:S.plans,cu}))));
const txt=S.plans.map(p=>p.name+" ("+(p.days.length?p.days.map(d=>DAYS[d]).join(", "):p.pw+"× pro Woche")+")\n"+p.items.map(it=>{const e=ex(it.ex);return "  • "+(e?e.n:"?")+": "+it.sets+" × "+it.reps+(e&&unit(e)!=="Wdh."?" "+unit(e):"")+(+it.kg?" · "+it.kg+" kg":"")}).join("\n")).join("\n\n");
document.getElementById("app").innerHTML=`<h2>Pläne exportieren</h2><div class="c"><h3>Sicherungscode</h3><p class="mu">Enthält alle Pläne und eigene Übungen (ohne Fotos und Zeichnungen). Auf einem anderen Gerät unter „Pläne importieren“ einfügen.</p><textarea rows="4" id="cd" readonly>${code}</textarea><div class="r" style="margin-top:8px"><button class="b" onclick="cpId('cd')">Code kopieren</button></div></div><div class="c"><h3>Als Text</h3><p class="mu">Zum Ausdrucken oder Weitergeben, z. B. an die Therapeutin oder den Therapeuten.</p><textarea rows="8" id="ptx" readonly>${esc(txt)}</textarea><div class="r" style="margin-top:8px"><button class="b" onclick="cpId('ptx')">Text kopieren</button></div></div><button class="b g" onclick="render()">Zurück</button>`}
function cvInit(id){const c=document.getElementById(id);if(!c)return;const x=c.getContext("2d");x.lineWidth=6;x.lineCap="round";x.lineJoin="round";x.strokeStyle="#f97316";let dr=false;const pt=ev=>{const r=c.getBoundingClientRect();return[(ev.clientX-r.left)*c.width/r.width,(ev.clientY-r.top)*c.height/r.height]};
c.onpointerdown=ev=>{ev.preventDefault();dr=true;try{c.setPointerCapture(ev.pointerId)}catch(e){}const[a,b]=pt(ev);x.beginPath();x.moveTo(a,b);x.lineTo(a+.1,b+.1);x.stroke();x.beginPath();x.moveTo(a,b);c.dataset.dirty="1"};
c.onpointermove=ev=>{if(!dr)return;const[a,b]=pt(ev);x.lineTo(a,b);x.stroke();x.beginPath();x.moveTo(a,b)};c.onpointerup=c.onpointercancel=()=>{dr=false}}
function cvClear(id){const c=document.getElementById(id);if(!c)return;c.getContext("2d").clearRect(0,0,c.width,c.height);c.dataset.dirty=""}
const QUOTES=[["Auch der längste Weg beginnt mit dem ersten Schritt.","Laozi"],["Steter Tropfen höhlt den Stein.","Sprichwort"],["Übung macht den Meister.","Sprichwort"],["Stärke entsteht nicht aus dem Gewinnen. Deine Kämpfe entwickeln deine Stärken.","Arnold Schwarzenegger"],["Erfolg ist nicht immer eine Frage der Größe, sondern eine Frage der Beständigkeit.","Dwayne Johnson"],["Wünsche dir kein einfaches Leben, wünsche dir die Kraft, ein schwieriges zu meistern.","Bruce Lee"],["Ich habe jede Minute des Trainings gehasst, aber ich sagte: ‚Gib nicht auf. Leide jetzt und lebe den Rest deines Lebens als Champion.","Muhammad Ali"],["Es kommt im Leben nicht darauf an, wie viel du austeilst, sondern darauf, wie viel du einstecken kannst und trotzdem weitergehst.","Rocky Balboa"],["Ein gesunder Geist wohnt in einem gesunden Körper.","Juvenal"],["Nicht weil es schwer ist, wagen wir es nicht, sondern weil wir es nicht wagen, ist es schwer.","Seneca"],["Der Anfang ist die Hälfte des Ganzen.","Aristoteles zugeschrieben"],["Gehen ist die beste Medizin.","Hippokrates zugeschrieben"],["Die beste Zeit, einen Baum zu pflanzen, war vor 20 Jahren. Die zweitbeste ist jetzt.","Sprichwort"],["Wer rastet, der rostet.","Sprichwort"],["Der Weg ist das Ziel.","Sprichwort"]];
function quoteHtml(){const q=QUOTES[(S.qi||0)%QUOTES.length];return`<div class="c" data-card="home_quote" data-label="Zitat" style="text-align:center;background:linear-gradient(160deg,var(--ac2),var(--card))"><div style="font-size:15px;font-style:italic">„${esc(q[0])}“</div><div class="mu" style="font-size:12px;margin-top:6px">${esc(q[1])}</div></div>`}
function stats(){let total=0;Object.keys(S.log).forEach(d=>S.plans.forEach(p=>{if(planPct(p,d)>=100)total++}));
const fixed=S.plans.filter(p=>p.days.length),born=p=>+String(p.id).slice(1,14)||0,now=new Date();now.setHours(12,0,0,0);let run=0,best=0;const first=fixed.length?Math.min(...fixed.map(born)):Date.now(),n=Math.min(400,Math.max(0,Math.ceil((now.getTime()-first)/864e5)));
for(let k=n;k>=0;k--){const d=new Date(now);d.setDate(now.getDate()-k);const end=new Date(d);end.setHours(23,59,59);const pl=fixed.filter(p=>p.days.includes(wd(d))&&born(p)<=end.getTime());if(!pl.length)continue;const ok=pl.every(p=>planPct(p,iso(d))>=100);if(k===0&&!ok)continue;if(ok){run++;best=Math.max(best,run)}else run=0}
return{total,run,best}}
function statsHtml(){const s=stats(),c=(n,l,i)=>`<div class="c" style="flex:1;min-width:90px;text-align:center;padding:10px 6px"><div style="font-size:22px">${i}</div><div style="font-size:26px;font-weight:800" data-n="${n}">${n}</div><div class="mu" style="font-size:12px">${l}</div></div>`;
return`<div class="r" style="flex-wrap:nowrap;gap:8px">${c(s.run,"Serie laut Plan","🔥")}${c(s.best,"Beste Serie","🏆")}${c(s.total,"Trainings gesamt","✅")}</div>${S.plans.some(p=>!p.days.length)?`<div class="c" style="padding:10px;text-align:center">📆 Wochenserie: <b data-n="${weekStreak()}">${weekStreak()}</b> Wochen in Folge Wochenziel erreicht</div>`:""}<details style="margin:2px 0 6px"><summary class="mu" style="font-size:11px;cursor:pointer">ℹ️ Wie wird die Serie gezählt?</summary><p class="mu" style="font-size:12px;margin:4px 0 0">Serie: aufeinanderfolgende geplante Trainingstage, an denen alle Pläne mit festen Wochentagen erledigt wurden (ein noch offener heutiger Tag unterbricht sie nicht).</p></details>`}
function cntUp(){document.querySelectorAll("[data-n]").forEach(el=>{const t=+el.dataset.n,t0=performance.now(),st=now=>{const p=Math.min(1,(now-t0)/700);el.textContent=Math.round(t*p);if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)})}
const subOk=e=>sub==="Alle"||(cat!=="Fitnessstudio"&&cat!=="Atmen")||(cat==="Atmen"?(e.sub||"").indexOf(sub)>=0:e.sub===sub);
function isFav(id){return(S.fav||[]).includes(id)}
function togFav(id){S.fav=isFav(id)?S.fav.filter(x=>x!==id):(S.fav||[]).concat(id);save();render();toast(isFav(id)?"Als Favorit gemerkt – erscheint unter „Home“":"Favorit entfernt")}
function favHtml(){
  const f=(S.fav||[]).map(ex).filter(Boolean);
  if(!f.length) return '';
  return `<div class="c" data-card="home_fav" data-label="Favoriten">
    <h3>⭐ Meine Favoriten</h3>
    <p class="mu" style="font-size:12px;margin:2px 0 8px">Absolviere einzelne Übungen direkt per Fingertipp (Zeit/Wdh):</p>
    ${f.map(e=>`
      <div class="r" style="margin-top:8px;padding:6px 0;border-bottom:1px solid var(--bd);align-items:center">
        <span style="flex:1"><b>${esc(e.n)}</b><br><span class="mu" style="font-size:12px">${esc(e.c)}${e.br?" · "+e.br.min+" Min.":""}</span></span>
        <div class="r" style="gap:6px">
          ${e.br ? `<button class="b" style="min-height:38px;padding:4px 10px;font-size:13px" onclick="brOpen('${e.id}')">🌬️ Start</button>` : `<button class="b" style="min-height:38px;padding:4px 10px;font-size:13px" onclick="v28StartExercise('${e.id}')">✓ Tracken</button>`}
          <button class="b g" style="min-height:38px;padding:4px 8px;font-size:13px" onclick="tg('fav_${e.id}')">Info</button>
          <button class="x" style="font-size:14px;min-width:32px" onclick="togFav('${e.id}')" title="Aus Favoriten entfernen">✕</button>
        </div>
      </div>
      ${tdo["fav_"+e.id]?`<div class="c" style="background:var(--bg)">${detTxt(e)}<div style="margin-top:10px;text-align:right"><button class="b g" style="min-height:44px;padding:6px 14px;border-radius:8px" onclick="closeDet('fav_${e.id}')">▲ Beschreibung einklappen</button></div></div>`:""}
    `).join("")}
  </div>`;
}
let BR=null;const BRC={E:"var(--ac)",e:"var(--ac)",A:"var(--mc)",H:"var(--mu)"};
function orbSvg(i){const r=i==="0"?9:17;return`<svg viewBox="0 0 48 48" width="100%" height="100%"><circle cx="24" cy="24" r="21" fill="none" stroke="var(--bd)" stroke-width="1.5"/><circle cx="24" cy="24" r="${r+4}" fill="var(--ac)" opacity=".2"/><circle cx="24" cy="24" r="${r}" fill="var(--ac)" opacity=".9"/></svg>`}
function brPh(p){let lv=.55;const sip=p.indexOf("e")>=0;return p.split(" ").map(x=>{const k=x[0],a=lv;if(k==="E")lv=sip?.88:1;else if(k==="e")lv=1;else if(k==="A")lv=.55;return{k,s:+x.slice(1),a,b:lv,l:k==="E"?"Einatmen":k==="e"?"Nachatmen":k==="A"?"Ausatmen":(lv>.7?"Halten":"Pause")}})}
function brFmt(ms){const s=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")}
function handleBreathVoiceCommand(cmd){if(!BR)return;if(cmd==="next"){if(BR.state==="pause")brPause();else brClose(Boolean(BR.onComplete));}else if(cmd==="pause"){if(BR.state==="run")brPause()}else if(cmd==="resume"){if(BR.state==="idle")brStart();else if(BR.state==="pause")brPause()}}
function brOpen(id,min,dt,pid,ix,opts){const e=ex(id);if(!e||!e.br)return;brClose(false);const customSec=opts&&Number(opts.durationSec)>0?Number(opts.durationSec):0;const totalMs=customSec?customSec*1000:(min||e.br.min)*60000;BR={e,min:min||e.br.min,totalMs,customSec,onComplete:opts?.onComplete||null,_cbFired:false,ph:brPh(e.br.p),state:"idle",el:0,last:0,i:-1,dt,pid,ix};const o=document.createElement("div");o.id="brov";o.style.cssText="position:fixed;top:0;left:0;right:0;bottom:0;z-index:9998;background:var(--bg);overflow:auto;-webkit-overflow-scrolling:touch";document.body.appendChild(o);window.BondVoice&&window.BondVoice.start&&window.BondVoice.start(handleBreathVoiceCommand,"br");if(opts&&opts.autoStart){brStart();}else{brView();}}
function brClose(runCb){window.BondVoice&&window.BondVoice.stop&&window.BondVoice.stop("br");const cb=runCb&&BR&&!BR._cbFired?BR.onComplete:null;if(BR&&cb)BR._cbFired=true;try{BR&&BR.wl&&BR.wl.release&&BR.wl.release().catch(()=>{})}catch(e){}BR=null;const o=document.getElementById("brov");if(o)o.remove();if(typeof cb==="function")cb();}
function brView(){const o=document.getElementById("brov");if(!o||!BR)return;const e=BR.e,st=BR.state,pat=BR.ph.map(x=>x.l+" "+x.s+" s").join(" · ");
const ctl=st==="idle"?`${BR.customSec?`<div class="mu" style="margin-bottom:10px">${BR.customSec} Sek. geführter Atem-Reset</div>`:`<div class="r" style="justify-content:center">${[1,2,3,5,10,15].map(m=>`<button class="chip ${BR.min===m?"on":""}" onclick="BR.min=${m};BR.totalMs=${m}*60000;brView()">${m} Min.</button>`).join("")}</div>`}<div class="r" style="justify-content:center;margin-top:10px"><button class="chip ${S.brCue===false?"":"on"}" onclick="S.brCue=S.brCue===false;save();brView()">🔔 Signal ${S.brCue===false?"aus":"an"}</button></div><div class="r" style="justify-content:center;margin-top:12px"><button class="b" style="font-size:18px;padding:14px 40px" onclick="brStart()">▶ Start</button>${BR.onComplete?`<button class="b g" onclick="brClose(true)">Überspringen →</button>`:""}</div>`:st==="done"?`<div class="r" style="justify-content:center"><button class="b" onclick="brClose(true)">${BR.onComplete?"✓ Weiter":"Fertig"}</button></div>`:`<div class="r" style="justify-content:center"><button class="b" onclick="brPause()">${st==="run"?"⏸ Pause":"▶ Weiter"}</button><button class="b g" onclick="brClose(${BR.onComplete?"true":"false"})">${BR.onComplete?"Überspringen":"Beenden"}</button></div>`;
o.innerHTML=`<div style="max-width:520px;margin:0 auto;padding:max(14px,max(env(safe-area-inset-top,0px),var(--safe-area-inset-top,0px))) 16px 32px;text-align:center"><div class="r" style="justify-content:space-between;flex-wrap:nowrap"><b style="font-size:18px;text-align:left">${esc(e.n)}</b><div class="r" style="gap:6px;flex-wrap:nowrap">${window.BondVoice&&window.BondVoice.toggleBtnHtml?window.BondVoice.toggleBtnHtml({compact:true}):""}<button class="x" onclick="brClose(false)" aria-label="Schließen">✕</button></div></div><div class="mu">${esc(e.g.split(",").slice(0,3).join(", "))}</div><svg viewBox="0 0 300 300" style="width:min(82vw,340px);height:auto;display:block;margin:6px auto"><circle cx="150" cy="150" r="132" fill="none" stroke="var(--bd)" stroke-width="8"/><circle id="brArc" cx="150" cy="150" r="132" fill="none" stroke="var(--ac)" stroke-width="8" stroke-linecap="round" stroke-dasharray="829.4" stroke-dashoffset="829.4" transform="rotate(-90 150 150)"/><circle id="brGlow" cx="150" cy="150" r="72" fill="var(--ac)" opacity=".2"/><circle id="brOrb" cx="150" cy="150" r="58" fill="var(--ac)" opacity=".92"/><text id="brLbl" x="150" y="142" text-anchor="middle" font-size="17" font-weight="700" fill="#fff" stroke="rgba(0,0,0,.28)" stroke-width="3" paint-order="stroke">${st==="done"?"Geschafft":"Bereit"}</text><text id="brCnt" x="150" y="184" text-anchor="middle" font-size="44" font-weight="800" fill="#fff" stroke="rgba(0,0,0,.28)" stroke-width="3" paint-order="stroke"></text></svg><div id="brHint" class="mu" style="min-height:20px"></div><div id="brRem" style="font-size:30px;font-weight:800;margin-top:4px">${brFmt(BR.totalMs-BR.el)}</div><div class="bar" style="margin:8px 0"><i id="brBar" style="width:${Math.min(100,BR.el*100/Math.max(1,BR.totalMs))}%"></i></div><div id="brCy" class="mu" style="margin-bottom:12px"></div>${ctl}<p class="mu" style="margin-top:16px;font-size:13px"><b>Rhythmus:</b> ${pat}</p>${st==="idle"?`<p class="mu" style="font-size:13px">${esc(e.d)}</p><p class="mu" style="font-size:12px"><b>Eher nicht bei:</b> ${esc(e.x)}</p>`:""}</div>`}
function brDraw(){if(!BR)return;const q=n=>document.getElementById(n);if(!q("brOrb"))return;const cyc=BR.ph.reduce((a,x)=>a+x.s,0)*1000;let t=BR.el%cyc,i=0;while(i<BR.ph.length-1&&t>=BR.ph[i].s*1000){t-=BR.ph[i].s*1000;i++}
const ph=BR.ph[i],pr=t/(ph.s*1000),lv=ph.a+(ph.b-ph.a)*(.5-.5*Math.cos(Math.PI*pr)),r=105*lv,col=BRC[ph.k],hi=BR.e.br.hi;
q("brOrb").setAttribute("r",r);q("brGlow").setAttribute("r",r+14);q("brOrb").setAttribute("fill",col);q("brGlow").setAttribute("fill",col);q("brArc").setAttribute("stroke-dashoffset",829.4*(1-pr));q("brArc").setAttribute("stroke",col);
q("brLbl").textContent=ph.l;q("brCnt").textContent=Math.ceil(ph.s-t/1000);q("brHint").textContent=ph.k==="A"?(hi[1]||""):(ph.k==="E"||ph.k==="e")?(hi[0]||""):"";
q("brRem").textContent=brFmt(BR.totalMs-BR.el);q("brBar").style.width=Math.min(100,BR.el*100/Math.max(1,BR.totalMs))+"%";q("brCy").textContent="Atemzug "+(Math.floor(BR.el/cyc)+1);return i}
function brCue(k){if(S.brCue===false)return;try{navigator.vibrate&&navigator.vibrate(k==="A"?[80]:k==="H"?[30]:[50])}catch(e){}try{if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type="sine";o.frequency.value=k==="A"?392:k==="H"?330:523;g.gain.value=.001;o.connect(g);g.connect(AC.destination);g.gain.exponentialRampToValueAtTime(.12,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.start();o.stop(t+.4)}catch(e){}}
function brStart(){BR.state="run";BR.el=0;BR.i=-1;BR.last=performance.now();try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume&&AC.resume()}catch(e){}try{if(navigator.wakeLock)navigator.wakeLock.request("screen").then(w=>{if(BR)BR.wl=w}).catch(()=>{})}catch(e){}brView();requestAnimationFrame(brLoop)}
function brPause(){if(BR.state==="run"){BR.state="pause"}else{BR.state="run";BR.last=performance.now();requestAnimationFrame(brLoop)}brView();brDraw()}
function brLoop(){if(!BR||BR.state!=="run")return;const n=performance.now();BR.el+=n-BR.last;BR.last=n;if(BR.el>=BR.totalMs){BR.el=BR.totalMs;brFinish();return}const i=brDraw();if(i!==BR.i){BR.i=i;brCue(BR.ph[i].k)}requestAnimationFrame(brLoop)}
function brFinish(){window.BondVoice&&window.BondVoice.stop&&window.BondVoice.stop("br");BR.state="done";try{BR.wl&&BR.wl.release&&BR.wl.release().catch(()=>{})}catch(e){}brView();brCue("A");try{navigator.vibrate&&navigator.vibrate([150,80,150])}catch(e){}if(BR.pid){const p=S.plans.find(x=>x.id===BR.pid);if(p&&p.items[BR.ix])tickNext(BR.dt,BR.pid,BR.ix,+effective(p.items[BR.ix],p).sets)}}
const ADD6_RAW=`Laufen|Joggen,Jogging,Dauerlauf,Running,Laufen im Freien,Ausdauerlauf|Fitnessstudio|Laufschuhe|Starte mit 5 Minuten zügigem Gehen. Laufe dann in einem Tempo, bei dem du dich noch in ganzen Sätzen unterhalten kannst. Als Anfänger wechselst du zwischen Laufen und Gehen und verlängerst die Laufphasen langsam. Zum Schluss 5 Minuten locker gehen und leicht dehnen.|Aufrecht stehen, Blick nach vorn, Schultern locker|Lockerer, gleichmäßiger Laufschritt|Ausdauer, Herz-Kreislauf, Stressabbau, Stimmung, Gewichtskontrolle, Oberschenkel, Wade, Fuß, Hüfte, Knochen, Abnehmen|Akute Schmerzen oder Verletzungen an Knie, Schienbein, Achillessehne, Fuß oder Hüfte; Fieber oder Infekt; bekannte Herz-Kreislauf-Erkrankungen, starkes Übergewicht oder lange Trainingspause: vorher ärztlich abklären; bei stechendem Schmerz sofort abbrechen; nicht bei Glatteis oder schlechter Sicht|28,7,26,13,24,26,17,34,11,36,21,19,24,24;M24 26L31 31L29 38M26 13L31 19L35 15|28,7,26,13,24,26,31,31,29,38,31,19,35,15;M24 26L18 34L11 36M26 13L21 19L24 24|Worauf du beim richtigen Laufen achtest. Haltung: aufrecht, der Blick geht 20 bis 30 Meter nach vorn, Schultern locker und tief, der Oberkörper ist leicht nach vorn geneigt (aus den Fußgelenken, nicht aus der Hüfte). Arme: im Ellbogen etwa im rechten Winkel gebeugt, locker neben dem Körper vor und zurück, die Hände entspannt. Schritt: lieber kurze, schnelle Schritte als weites Ausgreifen. Der Fuß landet möglichst unter dem Körper, nicht weit davor. Ob Ferse oder Mittelfuß ist weniger wichtig als eine weiche, leise Landung. Tempo: gerade so schnell, dass du dich noch unterhalten kannst, besonders am Anfang. Aufbau: Wechsle als Anfänger zwischen Gehen und Laufen und verlängere die Laufphasen von Woche zu Woche, zum Beispiel von 2 Minuten bis hin zu 30 Minuten am Stück. Plane 2 bis 3 Einheiten pro Woche mit Ruhetagen dazwischen. Steigere nicht Umfang und Tempo gleichzeitig, als grobe Faustregel höchstens etwa 10 % mehr pro Woche. Schuhe und Boden: passende Laufschuhe aus dem Fachhandel, Wald- und Feldwege sind gelenkschonender als Asphalt. Schmerz: Muskelkater ist normal, stechende Schmerzen in Gelenken oder Sehnen nicht. Dann pausieren und bei anhaltenden Beschwerden abklären lassen.|Ausdauer`;
ADD6_RAW.split("\n").forEach(l=>{const[n,al,c,m,d,s,e2,g,x,fa,fb,t,sub]=l.split("|");EX.push({id:"e"+EX.length,n,al:al.split(","),c,m,d,s,e:e2,g,x,l:t||"",sub:sub||"",fig:[drawFig(fa),drawFig(fb)]})});
EX.find(e=>e.n==="Laufen").yt={id:"XQ0hB29DMpo",t:"Joggen: Meine 5 Tipps zum Einstieg ins Lauftraining (ARD Gesund, Dr. Julia Fischer)"};
function ytHtml(e){return e.yt?`<div style="margin:8px 0"><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${e.yt.id}">▶ Video: ${esc(e.yt.t)}</a> <button class="chip" onclick="ytPlay('${e.id}')">Hier abspielen</button><div id="yt_${e.id}"></div></div>`:""}
function ytPlay(id){const e=ex(id),d=document.getElementById("yt_"+id);if(!e||!d)return;d.innerHTML='<div style="position:relative;padding-top:56.25%;margin-top:8px"><iframe src="https://www.youtube-nocookie.com/embed/'+e.yt.id+'" title="Video" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;border-radius:12px" allow="encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div><p class="mu" style="font-size:12px">Startet das Video nicht, öffne es über den Link.</p>'}
function weekDone(p,ref){const r=ref||new Date(),m=new Date(r.getFullYear(),r.getMonth(),r.getDate()-wd(r));let n=0;for(let i=0;i<7;i++){const d=new Date(m);d.setDate(m.getDate()+i);if(planPct(p,iso(d))>=100)n++}return n}
function doneWeekHtml(){const dt=iso(),l=S.plans.filter(p=>!p.days.length&&weekDone(p)>=(p.pw||1)&&planPct(p,dt)<=0).map(p=>p.name);return l.length?`<div class="mu" style="font-size:13px;margin:6px 0">✅ Wochenziel erreicht: ${l.map(esc).join(", ")}</div>`:""}
function weekStreak(){const fl=S.plans.filter(p=>!p.days.length);if(!fl.length)return 0;const born=p=>+String(p.id).slice(1,14)||0;let n=0;const now=new Date();for(let k=0;k<60;k++){const r=new Date(now.getFullYear(),now.getMonth(),now.getDate()-7*k),end=new Date(r.getFullYear(),r.getMonth(),r.getDate()-wd(r)+6,23,59,59),pl=fl.filter(p=>born(p)<=end.getTime());if(!pl.length)break;if(pl.every(p=>weekDone(p,r)>=(p.pw||1)))n++;else if(k>0)break}return n}
function toast(m){const d=document.createElement("div");d.textContent=m;d.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:calc(150px + max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px)));background:var(--tx);color:var(--bg);padding:10px 16px;border-radius:10px;z-index:10050;max-width:90%;box-shadow:0 6px 20px rgba(0,0,0,.3);font-weight:600";document.body.appendChild(d);setTimeout(()=>d.remove(),2600)}
function addToPlan(id){const v=document.getElementById("ap_"+id).value,e=ex(id),t=isT(e),it={ex:id,sets:isM(e)?1:t?2:3,reps:e&&e.br?e.br.min:isM(e)?15:t?30:10,kg:0};let m;if(v==="new"){const n="Neuer Plan "+(S.plans.length+1);S.plans.push({id:"p"+Date.now(),name:n,days:[],pw:3,items:[it]});m="„"+n+"“ angelegt (unter Pläne umbenennbar)"}else{const p=S.plans.find(x=>x.id===v);if(!p)return;p.items.push(it);m="Zu „"+p.name+"“ hinzugefügt"}save();toast(m);render()}
function newPlan(){ed={id:"p"+Date.now(),name:"",days:[],pw:3,items:[],mode:"days"};q="";render()}
function editPlan(id){ed=JSON.parse(JSON.stringify(S.plans.find(p=>p.id===id)));ed.mode=ed.days.length?"days":"week";q="";render()}
function delPlan(id){if(cdel!==id){cdel=id;render();return}cdel=null;S.plans=S.plans.filter(p=>p.id!==id);save();toast("Plan gelöscht");render()}
function vEdit(){
 const res=q?all().filter(m).slice(0,8):[];
 function m(e){return v281Search(e,q)}
 let h=`<h2>${S.plans.some(p=>p.id===ed.id)?"Plan bearbeiten":"Neuer Plan"}</h2><div class="c"><label class="mu">Name</label><input value="${esc(ed.name)}" oninput="ed.name=this.value" placeholder="z. B. Knie-Aufbau"><p class="mu" style="font-size:12px;margin:8px 0 0">Trainingstage &amp; Häufigkeit stellst du direkt auf der Plankarte unter „Details“ ein.</p></div>
 <div class="c"><div class="r" style="justify-content:space-between"><b>Leistungsstufe</b><select style="width:auto;max-width:210px" onchange="ed.level=this.value;render()">${PROG_LEVELS.map(l=>`<option ${getPlanLevel(ed)===l?'selected':''}>${l}</option>`).join('')}</select></div><p class="mu" style="font-size:12px">Die Grundwerte bleiben editierbar. Die wirksamen Sätze und Wiederholungen werden darunter angezeigt.</p></div>
 <div class="c"><b>Übungen im Plan</b>`;
 ed.items.forEach((it,i)=>{const e=ex(it.ex);h+=`<div class="r" style="margin-top:8px"><span style="flex:1 1 100%"><b>${esc(e?e.n:"?")}</b></span>
 <input class="n" type="number" min="1" value="${it.sets}" oninput="ed.items[${i}].sets=+this.value||1" title="Sets"><span class="mu">Sets</span>
 <input class="n" type="number" min="1" value="${it.reps}" oninput="ed.items[${i}].reps=+this.value||1" title="Wdh."><span class="mu">${unit(e)}</span>
 <span class="effective-dose">→ ${effective(it,ed).sets} × ${effective(it,ed).reps} ${unit(e)} </span>
 <input class="n" type="number" min="0" step="0.5" value="${it.kg}" oninput="ed.items[${i}].kg=+this.value||0" title="kg"><span class="mu">kg</span><button class="x" onclick="ed.items.splice(${i},1);render()">✕</button></div>`});
 h+=`${ed.items.length?bodyMap(ed.items):""}</div><div class="c"><b>Übung hinzufügen</b><input placeholder="Suchen (z. B. Squat, Plank, Brücke)" value="${esc(q)}" oninput="q=this.value;rs(this)">
 <div id="res">${resHtml(res)}</div></div><div class="r"><button class="b" onclick="savePlan()">Speichern</button><button class="b g" onclick="ed=null;render()">Abbrechen</button></div>`;
 return h}
function resHtml(r){return r.map(e=>`<div class="r" style="margin-top:6px"><span style="flex:1">${esc(e.n)} <span class="mu">${esc(e.c)}</span></span><button class="b g" onclick="addIt('${e.id}')">+</button></div>`).join("")}
function rs(inp){const s=String(inp?.value ?? inp ?? q ?? "").toLowerCase();q=s;document.getElementById("res").innerHTML=resHtml(s?all().filter(e=>v281Search(e,s)).slice(0,8):[]);}
function tgl(i){ed.days=ed.days.includes(i)?ed.days.filter(x=>x!==i):ed.days.concat(i).sort();render()}
function addIt(id){ed.items.push({ex:id,sets:3,reps:10,kg:0});q="";render()}
function savePlan(){if(!ed.name.trim()){toast("Bitte einen Namen eingeben.");return}if(!ed.items.length){toast("Bitte mindestens eine Übung hinzufügen.");return}
 if(ed.rhythm==="every2days"){ed.days=[];}else if(ed.mode==="week"||(!ed.days||!ed.days.length)){ed.days=[];ed.pw=Math.max(1,Math.min(7,ed.pw||3));}delete ed.mode;const i=S.plans.findIndex(p=>p.id===ed.id);if(i>=0)S.plans[i]=ed;else S.plans.push(ed);save();ed=null;render()}

function share(id){const p=S.plans.find(x=>x.id===id);const cu=S.custom.filter(c=>p.items.some(i=>i.ex===c.id)).map(c=>({...c,img:undefined,draw:undefined}));
 const code=btoa(unescape(encodeURIComponent(JSON.stringify({p,cu}))));
 const a=document.getElementById("app");a.innerHTML=`<h2>Plan teilen</h2><div class="c"><p>Schicke diesen Code an die andere Person. Sie fügt ihn unter „Plan importieren“ ein.</p><textarea rows="6" id="cd" readonly>${code}</textarea><div class="r" style="margin-top:8px"><button class="b" onclick="cp()">Code kopieren</button><button class="b g" onclick="render()">Zurück</button></div></div>`}
function cp(){cpId("cd")}
function imp(){document.getElementById("app").innerHTML=`<h2>Plan importieren</h2><div class="c"><textarea rows="6" id="cd" placeholder="Code hier einfügen"></textarea><div class="r" style="margin-top:8px"><button class="b" onclick="doImp()">Importieren</button><button class="b g" onclick="render()">Abbrechen</button></div></div>`}
function doImp(){try{const o=JSON.parse(decodeURIComponent(escape(atob(document.getElementById("cd").value.trim()))));
 o.cu.forEach(c=>{if(!S.custom.some(x=>x.id===c.id))S.custom.push(c)});(o.plans||[o.p]).forEach((p,i)=>{p.id="p"+Date.now()+i;S.plans.push(p)});save();go("plans")}catch(e){toast("Der Code ist ungültig.")}}

// Version 2.8.1: One search field; retain all existing category/region buttons.
function v281Normalize(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').toLowerCase()}
function v281Search(e,text){const fields=[e.n,...(Array.isArray(e.al)?e.al:[e.al]),e.c,e.sub,e.m,e.d,e.s,e.e,e.l,e.g,e.r,e.x];
 const region=Object.keys(REG).filter(k=>inReg(e,k)).join(' ');
 const hay=v281Normalize(fields.filter(Boolean).join(' ')+' '+region);
 return v281Normalize(text).trim().split(/\s+/).every(term=>hay.includes(term));}
function vLib(){
 const s=eq.toLowerCase();
 const list=all().filter(e=>(cat==="Alle"||e.c===cat)&&subOk(e)&&inReg(e,reg)&&(!s||v281Search(e,s)));
 let h=`<h2>Übungen</h2><input placeholder="Suchen: Name, Beschwerde oder Ziel (z. B. Squat, Knie, Rücken, Balance)" value="${esc(eq)}" oninput="eq=this.value;lib2()"><div class="r sc" style="margin:8px 0">${["Alle","Kraft","Rumpf","Gleichgewicht","Mobilisation","Dehnung","Schnelligkeit","Fitnessstudio","Atmen","Eigene"].map(c=>`<button class="chip ${cat===c?"on":""}" onclick="cat='${c}';sub='Alle';render()">${c}</button>`).join("")}</div>
 ${(cat==="Fitnessstudio"||cat==="Atmen")?`<div class="r sc" style="margin:0 0 8px">${(cat==="Atmen"?["Alle","Beruhigung","Konzentration","Energie","Schlaf"]:["Alle","Ausdauer","Krafttraining"]).map(s=>`<button class="chip ${sub===s?"on":""}" onclick="sub='${s}';render()">${s}</button>`).join("")}</div>`:""}<div class="r sc" style="margin:0 0 8px"><span class="mu" style="flex:none">Körperregion:</span>${["Alle Regionen",...Object.keys(REG)].map(r=>`<button class="chip ${reg===r?"on":""}" onclick="reg='${r}';render()">${r}</button>`).join("")}</div><button class="b g" onclick="cf=!cf;render()">+ Eigene Übung</button>${cf?cForm():""}<div id="ll">${libList(list)}</div>`;return h}
function lib2(){const s=eq.toLowerCase();document.getElementById("ll").innerHTML=libList(all().filter(e=>(cat==="Alle"||e.c===cat)&&subOk(e)&&inReg(e,reg)&&(!s||v281Search(e,s))))}
function libList(l){if(!l.length)return`<div class="c mu">Nichts gefunden.</div>`;return l.map(e=>{const o=opn===e.id;
 return`<div class="c bond-lib-card"><div class="r" onclick="opn=opn==='${e.id}'?null:'${e.id}';render()" style="cursor:pointer;flex-wrap:nowrap">${fig(e,0,46)}${fig(e,1,46)}<div style="flex:1;min-width:0"><h3>${esc(e.n)}${e.br?` <small style="font-size:11px;color:var(--ac)">· ${esc((e.sub||'').replace(/Beruhigung/g,'Entspannen').replace(/Konzentration/g,'Fokussieren').replace(/Schlaf/g,'Runterkommen'))}</small>`:''}</h3><div class="mu" style="font-size:12.5px">${esc(e.c)} · ${esc(e.m||"–")}</div></div><span class="bond-lib-chevron ${o?'open':''}" aria-hidden="true"></span></div>
 ${o?`<div class="r" style="margin-top:8px">${fig(e,0,110)}${fig(e,1,110)}</div><p class="mu" style="font-size:13px;margin:6px 0 0">${legend(e)}</p><p>${esc(e.d||"")}</p>${e.s?`<p><b>Start:</b> ${esc(e.s)}<br><b>Ende:</b> ${esc(e.e)}</p>`:""}<details style="margin:8px 0"><summary style="font-weight:600;cursor:pointer;color:var(--ac)">📖 Details, Anleitung & Hinweise</summary><div style="margin-top:6px">${e.l?`<p><b>Genauere Anleitung:</b> ${esc(e.l)}</p>`:""}${e.r?`<p><b>Schonend & aufbauend:</b> ${esc(e.r)}</p>`:""}${e.g?`<p><b>Gut bei / Ziel:</b> ${esc(e.g)}</p>`:""}${e.x?`<p><b>Eher nicht machen bei:</b> ${esc(e.x)}</p><p class="mu">Allgemeine Hinweise, sie ersetzen keine Anweisung deiner Therapeutin, deines Therapeuten oder deines Arztes.</p>`:""}${e.al.filter(Boolean).length?`<p class="mu">Auch bekannt als: ${esc(e.al.join(", "))}</p>`:""}</div></details>
 <div class="r" style="margin:8px 0">${e.br?`<button class="b" onclick="brOpen('${e.id}')">▶ Atemübung starten</button>`:""}<button class="chip" onclick="togFav('${e.id}')">${isFav(e.id)?"★ Favorit":"☆ Als Favorit"}</button>${typeof window.v3IsPaceBpmExercise==="function"&&window.v3IsPaceBpmExercise(e)?`<button type="button" class="chip" onclick="if(typeof v3OpenBpmModal==='function')v3OpenBpmModal('${e.id}')">🥁 BPM</button>`:""}</div>
 <div class="r" style="margin:8px 0"><select id="ap_${e.id}" style="flex:1;min-width:140px">${S.plans.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join("")}<option value="new">+ Neuer Plan</option></select><button class="b" onclick="addToPlan('${e.id}')">Zu Plan hinzufügen</button></div>
 ${ytHtml(e)}<a target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.n+" Übung Anleitung")}">▶ Videos auf YouTube suchen</a>
 ${e.id[0]==="c"?`<div><button class="x" onclick="delEx('${e.id}')">🗑 Eigene Übung löschen</button></div>`:""}`:""}</div>`}).join("")}
function drawFig(s){return s}
function figSvg(s,e){
const p=s.split(";"),[hx,hy,sx,sy,px,py,kx,ky,fx,fy,ex,ey,wx,wy]=p[0].split(",").map(Number),t=(e.n||"")+" "+(e.g||""),A=r=>REG[r]&&REG[r].test(t),
leg=A("Knie/Oberschenkel"),calf=A("Wade/Fuß"),hip=A("Hüfte/Gesäß"),arm=A("Arm/Hand"),sho=A("Schulter"),trk=A("Rumpf/Bauch")||A("Rücken"),nk=A("Nacken");
const L=(a,b,c,d,w,bw,on,o)=>{const col=on?"var(--muscle)":"var(--bb)",k=f=>[a+(c-a)*f,b+(d-b)*f],m1=k(.22),m2=k(.78);return`<g stroke="${col}" stroke-linecap="round" opacity="${o||1}"><path d="M${a} ${b}L${c} ${d}" stroke-width="${w}"/><path d="M${m1[0]} ${m1[1]}L${m2[0]} ${m2[1]}" stroke-width="${bw}"/></g>`};
let x="",th="";
(p[1]||"").split("M").filter(Boolean).forEach(sub=>{const q=[...sub.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(m=>[+m[1],+m[2]]);
if(/[QZ]/.test(sub)||q.length<3){th+=`<path d="M${sub}" fill="${/Z/.test(sub)?"var(--bd)":"none"}" stroke="var(--mu)" stroke-width="1.3" opacity=".7"/>`;return}
const a=Math.hypot(q[0][0]-sx,q[0][1]-sy)<Math.hypot(q[0][0]-px,q[0][1]-py);
for(let i=0;i<q.length-1;i++){const[u,v]=q[i],[u2,v2]=q[i+1];x+=a?L(u,v,u2,v2,i?2:2.4,i?2.6:3.4,arm,.8):L(u,v,u2,v2,i?(i>1?2:2.8):3.6,i?(i>1?2:3.8):5.2,i>1?false:(i?calf:leg),.8)}});
x+=L(px,py,kx,ky,3.6,5.2,leg)+L(kx,ky,fx,fy,2.8,3.8,calf)+L(sx,sy,px,py,5,6.6,trk)+L(hx,hy,sx,sy,2,2,nk)+L(sx,sy,ex,ey,2.4,3.4,arm)+L(ex,ey,wx,wy,2,2.6,arm);
x+=`<circle cx="${px}" cy="${py}" r="2.8" fill="${hip?"var(--muscle)":"var(--bb)"}"/><circle cx="${sx}" cy="${sy}" r="2.7" fill="${sho?"var(--muscle)":"var(--bb)"}"/><circle cx="${hx}" cy="${hy}" r="3.2" fill="var(--bb)"/>`;
if(p[2]==="d")x+=`<circle cx="${wx}" cy="${wy}" r="2.6" fill="var(--tx)"/>`;
return`<svg viewBox="0 0 48 48" width="100%" height="100%" fill="none" stroke-linecap="round"><path d="M2 44.6H46" stroke="var(--bd)" stroke-width="1.2"/>${th}${x}</svg>`}
function legend(e){const t=(e.n||"")+" "+(e.g||""),r=Object.keys(REG).filter(k=>k!=="Ganzkörper"&&REG[k].test(t));return r.length?"<span style='color:var(--muscle)'>●</span> Beansprucht: "+r.join(", "):""}
function applyTheme(){const t=S.theme,r=document.documentElement;r.setAttribute("data-theme",t||"auto");r.setAttribute("data-palette",S.palette||"petrol");r.setAttribute("data-mode",S.mode||"auto");const b=document.getElementById("thb");if(b)b.textContent=t==="light"?"☀️ Hell":t==="dark"?"🌙 Dunkel":"🌓 Auto"}
function theme(){S.theme=S.theme==="light"?"dark":S.theme==="dark"?"auto":"light";save();applyTheme()}
function fig(e,w,z){const c=e.fig&&e.fig[w];return`<div class="fg" style="width:${z}px;height:${z}px">${c?(c.slice(0,2)==="BR"?orbSvg(c[2]):figSvg(c,e)):(e.draw&&e.draw[w]?`<img src="${e.draw[w]}" alt="" style="width:100%;height:100%;object-fit:contain">`:e.img&&!w?`<img src="${e.img}" alt="" style="width:100%;height:100%;object-fit:cover">`:`<svg viewBox="0 0 40 40" width="${z*0.5}" height="${z*0.5}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".35"><circle cx="20" cy="8" r="4"/><path d="M20 12v12M20 16l-8 6M20 16l8 6M20 24l-6 12M20 24l6 12"/></svg>`)}${z>60?`<span class="mu fl">${w?"Ende":"Start"}</span>`:""}</div>`}
function cForm(){return`<div class="c"><label class="mu">Name</label><input id="cn"><label class="mu">Beschreibung</label><textarea id="cd2" rows="3"></textarea><label class="mu">Foto</label><input type="file" id="cf" accept="image/*"><label class="mu">Start- und Endposition zeichnen (mit dem Finger)</label><div class="r" style="flex-wrap:nowrap;align-items:flex-start"><div style="flex:1"><div class="mu">Start</div><canvas id="cvS" class="cv" width="240" height="240"></canvas><button class="chip" style="margin-top:6px" onclick="cvClear('cvS')">Löschen</button></div><div style="flex:1"><div class="mu">Ende</div><canvas id="cvE" class="cv" width="240" height="240"></canvas><button class="chip" style="margin-top:6px" onclick="cvClear('cvE')">Löschen</button></div></div><div class="r" style="margin-top:8px"><button class="b" onclick="addEx()">Speichern</button></div></div>`}
function addEx(){const n=document.getElementById("cn").value.trim();if(!n){toast("Bitte einen Namen eingeben.");return}
 const d=document.getElementById("cd2").value,f=document.getElementById("cf").files[0],ds=["cvS","cvE"].map(id=>{const c=document.getElementById(id);return c&&c.dataset.dirty?c.toDataURL("image/png"):""});
 const fin=img=>{S.custom.push({id:"c"+Date.now(),n,al:[],c:"Eigene",m:"",d,s:"",e:"",img,draw:ds.some(Boolean)?ds:undefined});save();cf=false;cat="Eigene";render()};
 if(!f)return fin();const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,500/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=im.width*k;c.height=im.height*k;c.getContext("2d").drawImage(im,0,0,c.width,c.height);fin(c.toDataURL("image/jpeg",.7))};im.src=r.result};r.readAsDataURL(f)}
function delEx(id){if(cdel!==id){cdel=id;toast("Zum Löschen noch einmal tippen");return}cdel=null;S.custom=S.custom.filter(c=>c.id!==id);save();render()}

function vHist(){
 const now=new Date();
 let h=`<h2>Verlauf & Statistiken</h2>`;

 h+=`<div class="c" data-card="dash_habits" data-label="Aktivitäten Verlauf"><h3>🎯 Aktivitäten & Gewohnheiten Verlauf</h3>`;
 if(!S.habits || !S.habits.length){
   h+=`<div class="mu">Noch keine Aktivitäten angelegt. Lege unter „Home“ Aktivitäten an.</div>`;
 } else {
   S.habits.forEach(hb=>{
     h+=`<div style="margin-top:10px;padding-bottom:10px;border-bottom:1px solid var(--bd)">
       <div class="r" style="justify-content:space-between;align-items:center">
         <b>${esc(hb.name)}</b>
         <button class="b g" style="font-size:11px;padding:3px 8px;min-height:30px" onclick="resetHabitStats('${hb.id}')">🔄 Zähler zurücksetzen</button>
       </div>
       <div class="r" style="margin-top:6px;gap:16px;font-size:13px">
         <span style="color:var(--ok)">✓ Absolviert: <b>${hb.doneCount||0}×</b></span>
         <span style="color:var(--mc)">✗ Ausgelassen: <b>${hb.missedCount||0}×</b></span>
       </div>
     </div>`;
   });
 }
 h+=`</div>`;

 const mon=new Date(now);mon.setDate(now.getDate()-wd(now));
 h+=`<div class="c" data-card="dash_week" data-label="Diese Woche"><h3>Diese Woche</h3>`;
 if(!S.plans.length)h+=`<div class="mu">Noch keine Pläne zugewiesen.</div>`;
 S.plans.forEach(p=>{const tgt=p.days.length||p.pw||1;let done=0;for(let i=0;i<7;i++){const d=new Date(mon);d.setDate(mon.getDate()+i);if(planPct(p,iso(d))>0)done++}
  const pc=Math.min(100,Math.round(done/tgt*100));h+=`<div style="margin-top:10px"><div class="dash-bar-head"><span><b>${esc(p.name)}</b> <span class="dash-lvl-chip">${getPlanLevel(p)}</span></span><span class="mu" style="font-size:12px">${done} von ${tgt} · ${pc}%</span></div><div class="bar" style="height:7px"><i style="width:${pc}%"></i></div></div>`});
 h+=`</div>`;

 const ds=Object.keys(S.log).sort().reverse();
 h+=`<div data-card="dash_log" data-label="Tagesverlauf">`;
 if(!ds.length)h+=`<div class="c mu">Sobald du Sets abhakst, erscheinen sie hier.</div>`;
 ds.forEach(d=>{const rows=S.plans.filter(p=>planPct(p,d)>0);if(!rows.length)return;
  h+=`<div class="c"><b>${new Date(d+"T12:00").toLocaleDateString("de-AT",{weekday:"short",day:"numeric",month:"short",year:"numeric"})}</b>`;
  rows.forEach(p=>{const pc=planPct(p,d);h+=`<div style="margin-top:8px"><div class="dash-bar-head"><span>${esc(p.name)} <span class="dash-lvl-chip">${getPlanLevel(p)}</span></span><span class="mu" style="font-size:12px">${pc}%</span></div><div class="bar" style="height:7px"><i style="width:${pc}%"></i></div></div>`});h+=`</div>`});
 h+=`</div>`;
 return h}
