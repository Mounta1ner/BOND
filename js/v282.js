/* Mein Training 2.8.2 - Dashboard and favorites, additive, no storage migration */
(function(){
S.exerciseHistory=Array.isArray(S.exerciseHistory)?S.exerciseHistory:[];
S.activityEvents=Array.isArray(S.activityEvents)?S.activityEvents:[];
S.ui=S.ui||{};
const day=d=>iso(new Date(d));
const shift=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return iso(x)};
const today=()=>iso();
const getHistory=()=>S.exerciseHistory.filter(x=>x.at&&x.id);
const workoutEvents=()=>getHistory().map(x=>({date:day(x.at),at:x.at,name:x.name||ex(x.id)?.n||'Übung',reps:Number(x.reps)||0,seconds:Number(x.seconds)||0,unit:x.unit||((Number(x.reps)||0)>0?'reps':'completion'),source:x.planId?'plan':'favorite',rawSource:x.source||'',id:x.id}));
const habitEvents=()=>S.activityEvents.filter(x=>x.at).map(x=>({...x,date:day(x.at)}));
function bornTs(item){const m=String(item?.id||'').match(/^[a-z]+(\d{10,})/);return m?Number(m[1]):0;}
function plannedOn(d){const weekday=wd(new Date(d+'T12:00:00')),endOfDay=new Date(d+'T23:59:59').getTime();
  const plans=(S.plans||[]).filter(p=>Array.isArray(p.days)&&p.days.includes(weekday)&&bornTs(p)<=endOfDay);
  const habits=(S.habits||[]).filter(h=>(h.mode==='days'||h.mode==='daily')&&(h.mode==='daily'||(Array.isArray(h.targetDays)&&h.targetDays.includes(weekday)))&&bornTs(h)<=endOfDay);
  return {plans,habits};}
function isComplete(d){const x=plannedOn(d);const due=x.plans.length+x.habits.length;
  return {due,done:x.plans.filter(p=>planPct(p,d)>=100).length+x.habits.filter(h=>habitCountOn(d,h.id)>0).length};}
function hasAnyActivityOn(d){
  if(Object.values(S.log?.[d]||{}).some(m=>Object.values(m||{}).some(v=>Number(v)>0)))return true;
  if(Object.values(S.habitLog?.[d]||{}).some(v=>v===true||Number(v)>0))return true;
  return false;
}
function dashboardStats(){let run=0,best=0,miss=0,started=false;const now=today();
  for(let i=364;i>=0;i--){const d=shift(now,-i),x=isComplete(d),prot=typeof window.v3IsDateProtected==='function'&&window.v3IsDateProtected(d);
    if(x.due===0){
      if(started||hasAnyActivityOn(d)){started=true;run++;best=Math.max(best,run);}
      continue;
    }
    if(x.done===x.due){started=true;run++;best=Math.max(best,run);}
    else if(prot){if(started){run++;best=Math.max(best,run);}}
    else if(i>0){miss+=x.due-x.done;run=0;started=false;}
  }
  const recent=shift(now,-29);
  const planCount=Object.keys(S.log||{}).reduce((n,d)=>n+S.plans.reduce((v,p)=>v+p.items.reduce((k,it,i)=>k+Math.min(Number((S.log[d]?.[p.id]||{})[i])||0,effective(it,p).sets),0),0),0);
  const total=planCount+getHistory().filter(x=>!x.planId).length+habitEvents().filter(x=>x.type==='done').length;
  const lastMonth=habitEvents().filter(x=>x.type==='done'&&day(x.at)>=recent).length+getHistory().filter(x=>day(x.at)>=recent&&!x.planId).length+
    Object.keys(S.log||{}).filter(d=>d>=recent).reduce((n,d)=>n+S.plans.reduce((v,p)=>v+p.items.reduce((k,it,i)=>k+(Number((S.log[d]?.[p.id]||{})[i])||0),0),0),0);
  return {run,best,miss,total,lastMonth};}
function statTile(icon,value,label){return `<div class="d282-stat"><span class="d282-stat-ic">${icon}</span><span class="d282-stat-body"><strong>${value}</strong><small>${label}</small></span></div>`;}
function lastTraining(){const events=workoutEvents().sort((a,b)=>b.at.localeCompare(a.at));const e=events[0];
  if(e)return `${new Date(e.at).toLocaleDateString('de-AT')} · ${esc(e.name)}`;
  const dates=Object.keys(S.log||{}).filter(d=>S.plans.some(p=>planPct(p,d)>0)).sort().reverse();return dates.length?`${new Date(dates[0]+'T12:00:00').toLocaleDateString('de-AT')} · Trainingsplan`:'Noch kein Training erfasst';}
function activityType(id){const h=S.habits.find(x=>x.id===id);return h?.finance281?.type||'neutral'}
function activityColor(t){return t==='positive'?'#22a447':t==='negative'?'#dc3545':'#278bd4'}
function isMindWorkoutEv(x){
  if(!x)return false;
  if(x.rawSource==='cognitive'||String(x.id||'').startsWith('cog_'))return true;
  const exObj=typeof ex==='function'?ex(x.id):null;
  return !!(exObj&&typeof window.v3IsMindOrBreath==='function'&&window.v3IsMindOrBreath(exObj));
}
function isMindHabitEv(x){
  const h=(S.habits||[]).find(y=>y.id===x?.habitId);
  return !!(h&&(h.mindExId||h.mindPlanId||/mind|tapping|atmen|breath|medit/i.test(h.name||'')));
}
function chart(){
  const mode=S.ui.d282Mode||'exercises',dom=S.ui.d282Domain||'all',show=!!S.ui.d282Activities,days=Array.from({length:14},(_,i)=>shift(today(),i-13));
  const matchDomW=x=>dom==='all'||(dom==='mind'?isMindWorkoutEv(x):!isMindWorkoutEv(x));
  const matchDomH=x=>dom==='all'||(dom==='mind'?isMindHabitEv(x):!isMindHabitEv(x));
  const workouts=workoutEvents().filter(matchDomW),habits=habitEvents().filter(x=>x.type==='done'&&matchDomH(x));
  const values=days.map(d=>workouts.filter(x=>x.date===d).reduce((n,x)=>n+(mode==='reps'?(x.unit==='reps'?x.reps:0):1),0));
  const act=days.map(d=>habits.filter(x=>x.date===d));const max=Math.max(1,...values,...(show&&mode==='exercises'?act.map(a=>a.length):[0]));
  const total14=values.reduce((a,b)=>a+b,0);
  const todayStr=today();
  const bars=days.map((d,i)=>{const val=values[i];const h=val>0?Math.max(8,Math.round(val/max*108)):4;
    const actBars=show&&mode==='exercises'?['positive','negative','neutral'].map(t=>{const n=act[i].filter(x=>activityType(x.habitId)===t).length;return n>0?`<span class="d282-bar" style="height:${Math.max(6,Math.round(n/max*108))}px;background:${activityColor(t)}"></span>`:''}).join(''):'';
    return `<button class="d282-day ${d===todayStr?'is-today':''}" onclick="d282Day('${d}')" aria-label="${d}: ${val}"><span class="d282-columns"><span class="d282-bar ${val===0?'is-zero':''}" style="height:${h}px"></span>${actBars}</span><small>${d.slice(8)}</small></button>`}).join('');
  const activityRow=show&&mode==='reps'?`<div class="d282-activity-row">${days.map((d,i)=>`<button onclick="d282Day('${d}')" class="d282-day"><span>${act[i].map(x=>`<i style="background:${activityColor(activityType(x.habitId))}"></i>`).join('')}</span><small>${d.slice(8)}</small></button>`).join('')}</div>`:'';
  const isOpen=S.ui.d282ChartOpen!==false;
  return `<div class="c" data-card="dash_chart" data-label="Trainingsentwicklung (14 Tage)">
    <details ${isOpen?'open':''} ontoggle="S.ui.d282ChartOpen=this.open;save()">
      <summary style="cursor:pointer;list-style:none">
        <div class="r" style="justify-content:space-between;align-items:center;gap:6px">
          <h3 style="margin:0">📊 Trainingsentwicklung <span class="bond-count-pill">14 Tage</span></h3>
          <span class="r" style="gap:6px;flex-wrap:nowrap"><span class="mu" style="font-size:12px">${total14} ${mode==='reps'?'Wdh.':'Üb.'}</span><span class="bond-collapse-ic" aria-hidden="true"></span></span>
        </div>
      </summary>
      <div style="margin-top:8px">
        <div class="r" style="gap:6px;margin-bottom:6px;flex-wrap:wrap">
          <button type="button" class="chip ${dom==='all'?'on':''}" style="padding:4px 10px;font-size:12px" onclick="d282Domain('all')">Alle</button>
          <button type="button" class="chip ${dom==='body'?'on':''}" style="padding:4px 10px;font-size:12px" onclick="d282Domain('body')">💪 Body</button>
          <button type="button" class="chip ${dom==='mind'?'on':''}" style="padding:4px 10px;font-size:12px" onclick="d282Domain('mind')">🧠 Mind</button>
        </div>
        <div class="d282-switch">
          <button class="chip ${mode==='reps'?'on':''}" onclick="d282Mode('reps')">Wiederholungen</button>
          <button class="chip ${mode==='exercises'?'on':''}" onclick="d282Mode('exercises')">Übungen</button>
        </div>
        <label class="settingsRow" style="margin:4px 0"><input type="checkbox" ${show?'checked':''} onchange="d282Activities(this.checked)"> Aktivitäten anzeigen</label>
        <div class="d282-chart">${bars}</div>${activityRow}
        <p class="mu" style="font-size:12px;margin:4px 0 0">Akzent: Übungen · Grün: positiv · Rot: negativ · Blau: neutral. Tag antippen für Details.</p>
      </div>
    </details>
  </div>`;
}
window.d282Mode=x=>{S.ui.d282Mode=x;save();render()};window.d282Domain=x=>{S.ui.d282Domain=x;save();render()};window.d282Activities=x=>{S.ui.d282Activities=x;save();render()};
window.d282Day=d=>{const w=workoutEvents().filter(x=>x.date===d),a=habitEvents().filter(x=>x.date===d);
  const rows=[...w.map(x=>`${esc(x.name)} · ${x.unit==='reps'?x.reps+' Wdh.':x.unit==='seconds'?x.seconds+' Sek.':'1 Einheit'}`),...a.map(x=>`${esc(x.name)} · ${x.type==='done'?'Erledigt':'Ausgelassen'}`)];
  v27Modal(`<h2>${new Date(d+'T12:00:00').toLocaleDateString('de-AT')}</h2>${rows.map(x=>`<div class="settingsRow">${x}</div>`).join('')||'<p>Keine Einträge</p>'}`);};
function renderUnifiedActivitiesCard(){
  const events=habitEvents();
  if(!(S.habits&&S.habits.length)&&!events.length)return '';
  const list=(S.habits||[]).map(h=>{
    const rows=events.filter(x=>x.habitId===h.id).sort((a,b)=>b.at.localeCompare(a.at));
    const fCfg=typeof finance281Init==='function'?finance281Init(h,'habit'):(h.finance281||{type:'neutral'});
    const isMonetary=!!S.financeEnabled&&(fCfg.type==='positive'||fCfg.type==='negative');
    const moneyTotal=isMonetary?(S.financeLedger||[]).filter(x=>x.targetId===h.id&&x.category==='Aktivität').reduce((s,x)=>s+x.cents,0)/100:0;
    const doneCnt=Number(h.doneCount)||rows.filter(x=>x.type==='done').length;
    const missCnt=Number(h.missedCount)||0;
    const missPart=(h.mode!=='anytime'&&missCnt>0)?` · <span style="color:var(--mc)">✗ ${missCnt}×</span>`:'';
    const euroPart=isMonetary?` · <span style="color:var(--ac);font-weight:700">${money(moneyTotal)}</span>`:'';
    return `<details style="border-bottom:1px solid var(--bd);padding:4px 0">
      <summary style="padding:8px 0;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
        <span><b>${esc(h.name)}</b></span>
        <span style="font-size:12px"><span style="color:var(--ok)">✓ ${doneCnt}×</span>${missPart}${euroPart}</span>
      </summary>
      <div style="padding:4px 0 10px">
        ${activityBarChart(h.id)}
        ${isMonetary?`<div class="r" style="justify-content:space-between;font-size:12px;margin-top:6px;padding:6px 8px;border-radius:8px;background:var(--bg)"><span>${fCfg.type==='positive'?'Positiv (bei Auslassen)':'Negativ (bei Erledigt)'}: ${money(fCfg.amount||0)}</span><b>Offen / Gebucht: ${money(moneyTotal)}</b></div>`:''}
        <div class="r" style="margin:8px 0;justify-content:space-between;align-items:center">
          <small class="mu">${rows.length} Zeitstempel</small>
          <button type="button" class="b g" style="font-size:11px;padding:4px 10px;min-height:32px" onclick="resetHabitStats('${esc(h.id)}')">🔄 Zähler zurücksetzen</button>
        </div>
        <div class="fin-list">${rows.slice(0,30).map(x=>`<div class="settingsRow" style="border-bottom:1px solid var(--bd);margin:0;padding:5px 0;font-size:12px"><span style="flex:1">${new Date(x.at).toLocaleString('de-AT')}</span><span>${x.type==='done'?'✓ Erledigt':'✗ Ausgelassen'}${x.source==='widget'?' · Widget':''}</span></div>`).join('')||'<p class="mu">Noch keine Einträge mit Zeitstempel.</p>'}</div>
      </div>
    </details>`;
  }).join('');
  return `<div class="c" data-card="dash_activities" data-label="Aktivitäten & Verlauf">
    <div class="r" style="justify-content:space-between;align-items:center;margin-bottom:4px">
      <h3 style="margin:0">⚡ Aktivitäten &amp; Verlauf</h3>
      ${(S.habits||[]).length?`<button type="button" class="chip" style="padding:5px 10px;font-size:12px" onclick="exportActivityHistory()">📥 CSV</button>`:''}
    </div>
    ${list||'<p class="mu">Noch keine Aktivitäten angelegt.</p>'}
  </div>`;
}
const oldHistory=vHist;
vHist=function(){const s=dashboardStats();const baseSections=oldHistory();
  return `<h2>Dashboard</h2><div class="c d282-compact-card" data-card="dash_stats_planned" data-label="Geplante Aktivitäten"><h3>Geplante Aktivitäten</h3><div class="d282-stats">${statTile('🔥',s.run,'Tage Serie')}${statTile('🏆',s.best,'Beste Serie')}${statTile('⏭️',s.miss,'Ausgelassen')}</div></div><div class="c d282-compact-card" data-card="dash_stats_all" data-label="Alle Aktivitäten und Übungen"><h3>Alle Aktivitäten und Übungen</h3><div class="d282-stats">${statTile('✅',s.total,'Gesamt')}${statTile('📅',s.lastMonth,'Letzte 30 Tage')}</div></div><p class="mu" style="margin:6px 2px" data-card="dash_last_training" data-label="Zuletzt trainiert">💪 Zuletzt trainiert: ${lastTraining()}</p>${chart()}${baseSections}`;};
// nav() is rendered by v3_mind.js
const oldFAQ=v27FAQ;v27FAQ=function(){return oldFAQ()+`<details><summary>${tr('faqHowDashboardCounts')}</summary><p>${tr('faqHowDashboardCountsDesc')}</p></details>`};
// Favorite quick action: one completed session, no invented repetition count.
window.d282Quick=id=>{const e=ex(id);if(!e)return;S.exerciseHistory.push({id,name:e.n,at:new Date().toISOString(),unit:'completion',reps:0,source:'favorite'});save();toast('✓ '+e.n+' erfasst');render()};
window.d282Start=id=>{const e=ex(id);if(!e)return;if(e.br){brOpen(id);return;}S.ui.d282Current={id,kind:unit(e)==='Wdh.'?'reps':'seconds',count:0,elapsed:0,running:false};d282CounterView();};
let timer=null;
function d282CounterView(){const c=S.ui.d282Current;if(!c)return;const e=ex(c.id);v27Modal(`<h2>${esc(e?.n||'Übung')}</h2><p>${c.kind==='reps'?'Wiederholungen':'Zeit'} erfassen</p><button class="v27Counter" onclick="d282Tap()" id="d282Counter">${c.kind==='reps'?c.count:d282Time(c.elapsed)}</button>${typeof window.v3InlineBpmToolbarHtml==='function'&&typeof window.v3IsPaceBpmExercise==='function'&&window.v3IsPaceBpmExercise(e)?window.v3InlineBpmToolbarHtml(c.id):''}<div class="r" style="margin-top:14px"><button class="chip" onclick="d282Minus()">−1</button>${c.kind==='seconds'?`<button class="chip" onclick="d282Toggle()">${c.running?'Pause':'▶ Start'}</button>`:''}<button class="b" onclick="d282Save()">✓ Speichern</button><button class="chip" onclick="d282Cancel()">Schließen</button></div>`,false)}
function d282Time(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
window.d282Tap=()=>{const c=S.ui.d282Current;if(!c)return;if(c.kind==='reps'){c.count++;document.getElementById('d282Counter').textContent=c.count;}else d282Toggle();};
window.d282Minus=()=>{const c=S.ui.d282Current;if(!c)return;if(c.kind==='reps')c.count=Math.max(0,c.count-1);else c.elapsed=Math.max(0,c.elapsed-1);d282CounterView()};
window.d282Toggle=()=>{const c=S.ui.d282Current;if(!c)return;c.running=!c.running;clearInterval(timer);if(c.running)timer=setInterval(()=>{c.elapsed++;const b=document.getElementById('d282Counter');if(b)b.textContent=d282Time(c.elapsed)},1000);d282CounterView()};
window.d282Cancel=()=>{clearInterval(timer);S.ui.d282Current=null;v27CloseModal()};
window.d282Save=()=>{const c=S.ui.d282Current;if(!c)return;clearInterval(timer);if((c.kind==='reps'?c.count:c.elapsed)<=0)return toast('Noch keine Wiederholung oder Zeit erfasst');const e=ex(c.id);S.exerciseHistory.push({id:c.id,name:e.n,at:new Date().toISOString(),unit:c.kind,reps:c.kind==='reps'?c.count:0,seconds:c.kind==='seconds'?c.elapsed:0,source:'favorite'});S.ui.d282Current=null;save();v27CloseModal();toast('✓ Gespeichert');render()};
// Override only favorite buttons, preserving existing favorite descriptions.
const oldFav=favHtml;favHtml=function(){let html=oldFav();return html.replace(/onclick="brOpen\('([^']+)'\)"/g,(_,id)=>`onclick="d282Start('${id}')"`).replace(/onclick="v28StartExercise\('([^']+)'\)"/g,(_,id)=>`onclick="d282Quick('${id}')"`).replace(/(<button class="b"[^>]*onclick="d282Quick\('([^']+)'\)"[^>]*>)([^<]*)(<\/button>)/g,(_,open,id,label,close)=>`${open}✓ Tracken${close}<button class="b g" onclick="d282Start('${id}')">▶ Start</button>`)};

// One authoritative Settings layout; no nested legacy Home/History configuration.
S.ui=S.ui||{};
const d282SectionLabels={statsPlanned:'Geplante Aktivitäten',statsAll:'Alle Aktivitäten und Übungen',lastTraining:'Zuletzt trainiert',chart:'Trainingsentwicklung',strengthChart:'Kraft- & Leistungsverlauf',plans:'Trainingspläne',outdoor:'Outdoor-Aktivitäten',cognitive:'Kognitiv-Profil',steps:'Schrittzähler',focusGuard:'Bildschirmzeit',activities:'Aktivitäten',weight:'Gewichtsverlauf',challenge:'Challenge',milestones:'Erfolge',finance:'Make me feel it',exercises:'Einzelübungen',other:'Weitere Bereiche'};
const d282DefaultOrder=Object.keys(d282SectionLabels);
function d282HistoryOrder(){const saved=Array.isArray(S.ui.historyOrder)?S.ui.historyOrder.filter(k=>Object.prototype.hasOwnProperty.call(d282SectionLabels,k)):[];S.ui.historyOrder=[...new Set([...saved,...d282DefaultOrder])];return S.ui.historyOrder;}
window.d282MoveHistory=function(i,delta){const order=d282HistoryOrder(),j=i+delta;if(j<0||j>=order.length)return;[order[i],order[j]]=[order[j],order[i]];save();render();};
window.d282ToggleHistory=function(key,enabled){S.ui.historyVisible=S.ui.historyVisible||{};S.ui.historyVisible[key]=enabled;save();render();};
window._bondSettingsOpen=window._bondSettingsOpen||{};
window.d282ToggleSettings=function(key,opened){window._bondSettingsOpen=window._bondSettingsOpen||{};window._bondSettingsOpen[key]=!!opened;};
window.bondOpenSettingsSection=function(key){
  window._bondSettingsOpen=window._bondSettingsOpen||{};
  window._bondSettingsOpen[key]=true;
  if(typeof go==='function')go('set');
  setTimeout(()=>{
    const card=document.querySelector(`[data-settings-key="${key}"]`);
    if(!card)return;
    const det=card.querySelector('details');
    if(det)det.open=true;
    try{card.scrollIntoView({behavior:'smooth',block:'start'});}catch(_){}
  },150);
};
function d282SettingsCard(label,html,key,collapsible){
  if(!collapsible)return `<div class="c" data-settings-key="${key}"><h3>${label}</h3>${html}</div>`;
  const open=window._bondSettingsOpen?.[key]?'open':'';
  return `<div class="c" data-settings-key="${key}"><details ${open} ontoggle="d282ToggleSettings('${key}',this.open)"><summary style="font-weight:700;cursor:pointer">${label}</summary><div style="margin-top:12px">${html}</div></details></div>`;
}
const _resolveSetLabel=(key,de,en)=>{
  if(typeof t==='function'){const v=t(key);if(v&&v!==key)return v;}
  if(typeof tr==='function'){const v=tr(key);if(v&&v!==key)return v;}
  return S.lang==='en'?en:de;
};
const d282SettingsBefore=vSet;
function renderHabitManagerSettingsHtml(){
 const list=(S.habits||[]);
 const modeLbl=h=>{
  const m=typeof normalizeHabitMode==='function'?normalizeHabitMode(h):(h.mode||'anytime');
  return m==='anytime'?'⚡ Jederzeit':m==='weekly'?('🔄 '+(h.weeklyTarget||3)+'×/Woche'):(Array.isArray(h.targetDays)&&h.targetDays.length&&h.targetDays.length<7?h.targetDays.map(d=>DAYS[d]).join(', '):'Täglich');
 };
 return `
  <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
   <div class="r" style="justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
    <h4 style="margin:0">🎯 Aktivitäten &amp; Routinen <span class="bond-count-pill">${list.length}</span></h4>
    <button type="button" class="chip" onclick="chAct=true;go('today')">+ Neu auf Home</button>
   </div>
   <p class="mu" style="font-size:12px;margin:0 0 8px">Bearbeiten oder Löschen von Aktivitäten liegt hier, damit Home im Alltag übersichtlich bleibt.</p>
   ${list.length?list.map(h=>`
    <div class="settingsRow" style="padding:6px 0;border-bottom:1px solid var(--bd);gap:6px">
     <span style="flex:1;min-width:120px"><b>${esc(h.name)}</b> <small class="mu">· ${modeLbl(h)}</small></span>
     <button type="button" class="chip" style="padding:4px 10px" onclick="editHabit('${esc(h.id)}')" title="Bearbeiten">✎</button>
     <button type="button" class="chip" style="padding:4px 10px;color:var(--mc)" onclick="delHabit('${esc(h.id)}')" title="Löschen">✕</button>
    </div>`).join(''):'<p class="mu" style="font-size:12px;margin:0">Noch keine Aktivitäten angelegt.</p>'}
  </div>`;
}
vSet=function(){
 const tpl=document.createElement('template');tpl.innerHTML=d282SettingsBefore();
 const cards=[...tpl.content.children].filter(x=>x.classList?.contains('c'));
 const used=new Set();
 function take(re){const x=cards.find(c=>!used.has(c)&&re.test(c.querySelector(':scope > h3')?.textContent||''));if(x)used.add(x);return x;}
 function body(c){if(!c)return '';const t=c.cloneNode(true);t.querySelector(':scope > h3')?.remove();return t.innerHTML;}
 const appearance=take(/^(Darstellung|Appearance)$/i);
 take(/Home konfigurieren|Configure home/i);
 take(/Persönliche Daten|Personal settings/i);
 const notify=take(/Lokale Benachrichtigungen|Local notifications/i);
 const training=take(/^Training$|^Workout$/i);
 const faq=take(/^FAQ$/i);
 const privacy=take(/Datenschutz|Privacy/i);
 const calendar=take(/Kalender-Erinnerung|Calendar reminder/i);
 const plans=take(/Pläne sichern|Backup plans/i);
 const historyBackup=take(/Verlauf sichern|Backup history/i);
 const widgets=take(/Native Android Widgets?/i);
 const finance=take(/Make me feel it/i);
 const homeOrderHtml=typeof window.BONDLayout?.renderSettingsListHtml==='function'?window.BONDLayout.renderSettingsListHtml('home'):'';
 const dashOrderHtml=typeof window.BONDLayout?.renderSettingsListHtml==='function'?window.BONDLayout.renderSettingsListHtml('dash'):'';
 const pauseHtml=typeof window.v3RenderPauseTimerSettingsHtml==='function'?window.v3RenderPauseTimerSettingsHtml():'';
 const voiceHtml=typeof window.BondVoice?.renderSettingsHtml==='function'?window.BondVoice.renderSettingsHtml():'';
 const outdoorAudioHtml=typeof window.v3RenderOutdoorAudioSettingsHtml==='function'?window.v3RenderOutdoorAudioSettingsHtml():'';
 const beatHtml=typeof window.v3RenderBeatStyleSettingsHtml==='function'?window.v3RenderBeatStyleSettingsHtml():'';
 const gpxHtml=typeof window.v3RenderGpxSettingsHtml==='function'?window.v3RenderGpxSettingsHtml():'';
 const focusGuardHtml=typeof window.v3RenderFocusGuardSettingsHtml==='function'?window.v3RenderFocusGuardSettingsHtml():'';
 const stepsHtml=typeof window.v3RenderStepsSettingsHtml==='function'?window.v3RenderStepsSettingsHtml():'';
 const tourFaqHtml=typeof window.v3RenderTourFaqSectionHtml==='function'?window.v3RenderTourFaqSectionHtml():'';
 const habitHtml=renderHabitManagerSettingsHtml();
 const legacyTrainingBody=body(training);
 const trainingHubInner=pauseHtml+voiceHtml+outdoorAudioHtml+beatHtml+gpxHtml+habitHtml+(legacyTrainingBody?`<div style="margin-top:10px">${legacyTrainingBody}</div>`:'');
 const result=[
 d282SettingsCard('🎨 '+tr('appearanceAndLang'),body(appearance), 'appearance',true),
 d282SettingsCard(S.lang==='en'?'🏠 Home Order':'🏠 Home-Reihung',homeOrderHtml,'homeOrderCtrl',true),
 d282SettingsCard(S.lang==='en'?'📈 Dashboard Order':'📈 Dashboard-Reihung',dashOrderHtml,'dashOrderCtrl',true),
 d282SettingsCard(S.lang==='en'?'🏋️ Training, Outdoor Audio & Routines':'🏋️ Training, Outdoor-Audio & Routinen',trainingHubInner,'training',true),
 d282SettingsCard('❓ FAQ',tourFaqHtml+body(faq),'faq',true),
 d282SettingsCard('€ Make me feel it',body(finance),'finance',true),
 focusGuardHtml?d282SettingsCard(S.lang==='en'?'📱 Screen Time':'📱 Bildschirmzeit',focusGuardHtml,'focusGuard',true):'',
 stepsHtml?d282SettingsCard(S.lang==='en'?'👣 Step Counter':'👣 Schrittzähler',stepsHtml,'steps',true):'',
 notify?d282SettingsCard(notify.querySelector(':scope > h3')?.textContent?.trim()||(S.lang==='en'?'🔔 Local notifications':'🔔 Lokale Benachrichtigungen'),body(notify),'notify',true):'',
 calendar?d282SettingsCard('📅 '+(calendar.querySelector(':scope > h3')?.textContent?.trim()||(S.lang==='en'?'Calendar reminder':'Kalender-Erinnerung')),body(calendar),'calendar',true):'',
 plans?.outerHTML||'',historyBackup?.outerHTML||'',
 widgets?d282SettingsCard('📱 '+(widgets.querySelector(':scope > h3')?.textContent?.trim()||'Native Android Widgets'),body(widgets),'widgets',true):'',
 privacy?d282SettingsCard('🔒 '+(S.lang==='en'?'Privacy & Imprint':'Datenschutz & Impressum'),body(privacy),'privacy',true):''
 ];
 for(const c of cards){
  if(used.has(c)||/Home|Verlauf.*Reihung|History.*order/i.test(c.querySelector(':scope > h3')?.textContent||''))continue;
  if(c.querySelector(':scope > details')){result.push(c.outerHTML);continue;}
  const hTxt=c.querySelector(':scope > h3')?.textContent?.trim()||'Einstellungen';
  const k='extra_'+hTxt.toLowerCase().replace(/[^a-z0-9]+/g,'_').slice(0,24);
  result.push(d282SettingsCard(hTxt,body(c),k,true));
 }
 return `<h2>${v27Text('settings')}</h2>`+result.join('')+(typeof window.bondRenderBottomSupportCardHtml==='function'?window.bondRenderBottomSupportCardHtml():'');
};
window.d282ToggleDashCard=function(key,opened){
 S.ui.d282DashOpen=S.ui.d282DashOpen||{};
 S.ui.d282DashOpen[key]=!!opened;
 save();
};
window.d282WrapDashCard=function(html,key){
 if(!html)return html;
 const tpl=document.createElement('template');
 tpl.innerHTML=html;
 [...tpl.content.children].forEach((el,idx)=>{
  if(!el||!el.classList)return;
  if(!(el.classList.contains('c')||el.classList.contains('d282-stats-group')))return;
  if(el.querySelector(':scope > details'))return;
  const directH3=el.querySelector(':scope > h3');
  const rowH3=!directH3?el.querySelector(':scope > .r > h3'):null;
  const hEl=directH3||rowH3;
  const title=(hEl?.textContent||'').trim()||el.getAttribute('data-label')||d282SectionLabels[key]||'Bereich';
  if(directH3)directH3.remove();
  else if(rowH3){
   const row=rowH3.parentElement;
   rowH3.remove();
   if(row&&!row.children.length&&!row.textContent.trim())row.remove();
  }
  const storeKey=idx===0?key:`${key}_${idx}`;
  const cardOpen=S.ui?.d282DashOpen?.[storeKey]!==false;
  const details=document.createElement('details');
  if(cardOpen)details.setAttribute('open','');
  details.setAttribute('ontoggle',`d282ToggleDashCard('${storeKey}',this.open)`);
  const summary=document.createElement('summary');
  summary.style.cssText='cursor:pointer;list-style:none';
  summary.innerHTML=`<div class="r" style="justify-content:space-between;align-items:center;gap:6px"><h3 style="margin:0;font-size:16px">${esc(title)}</h3><span class="bond-collapse-ic" aria-hidden="true"></span></div>`;
  const inner=document.createElement('div');
  inner.style.marginTop='8px';
  while(el.firstChild)inner.appendChild(el.firstChild);
  details.append(summary,inner);
  el.appendChild(details);
 });
 return tpl.innerHTML;
};
// The dashboard is grouped by actual top-level nodes, including the heading that owns each stats row.
const d282HistoryBefore=vHist;
vHist=function(){
 const tpl=document.createElement('template');tpl.innerHTML=d282HistoryBefore();
 const groups={};let statsContext=null;
 const put=(key,html)=>{(groups[key]||(groups[key]=[])).push(html)};
 for(const node of [...tpl.content.children]){
  const title=(node.querySelector?.(':scope > h3, :scope > details > summary')?.textContent||'').toLowerCase();
  const text=(node.textContent||'').trim();
  if(node.tagName==='H2'){if(!groups._title)put('_title',node.outerHTML);continue;}
  if(node.dataset?.card==='dash_stats_planned'){put('statsPlanned',node.outerHTML);continue;}
  if(node.dataset?.card==='dash_stats_all'){put('statsAll',node.outerHTML);continue;}
  if(node.tagName==='H3'&&/geplante aktivitäten/i.test(text)){statsContext='statsPlanned';put('statsPlanned',node.outerHTML);continue;}
  if(node.tagName==='H3'&&/alle aktivitäten und übungen/i.test(text)){statsContext='statsAll';put('statsAll',node.outerHTML);continue;}
  if(node.dataset?.card==='dash_habits'||/aktivitäten\s*(&|und|,)?\s*(gewohnheiten|zeitstempel|verlauf|historie)/i.test(title)||title==='⚡ aktivitäten'){continue;}
  let key='other';
  if(node.classList?.contains('d282-stats'))key=statsContext||'statsAll';
  else if(node.classList?.contains('mu')&&/zuletzt trainiert/i.test(text))key='lastTraining';
  else if(/trainingsentwicklung/i.test(title))key='chart';
  else if(/kraft-?\s*&\s*leistungsverlauf|strength/i.test(title))key='strengthChart';
  else if(/gewicht/i.test(title))key='weight';
  else if(/challenge|liegestütz/i.test(title))key='challenge';
  else if(/erfolge|meilensteine/i.test(title))key='milestones';
  else if(/make me feel it|finanz/i.test(title))key='finance';
  else if(/einzelübungen/i.test(title)||node.dataset?.card==='dash_exercises')key='exercises';
  else if(/trainingsplan|diese woche/i.test(title))key='plans';
  put(key,node.outerHTML);
 }
 groups.activities=[renderUnifiedActivitiesCard()];
 if(typeof window.v3RenderOutdoorDashboardCard==='function')groups.outdoor=[window.v3RenderOutdoorDashboardCard()];
 if(typeof window.v3RenderCognitiveDashboardCard==='function')groups.cognitive=[window.v3RenderCognitiveDashboardCard()];
 if(typeof window.v3RenderFocusGuardDashboardCard==='function'){const fgCard=window.v3RenderFocusGuardDashboardCard();if(fgCard)groups.focusGuard=[fgCard];}
 if(typeof window.v3RenderStepsDashboardCard==='function'){const stCard=window.v3RenderStepsDashboardCard();if(stCard)groups.steps=[stCard];}
 if(Array.isArray(groups.weight) && groups.weight.length > 1) groups.weight = [groups.weight[groups.weight.length - 1]];
 if(Array.isArray(groups.weight) && !(S.weights && S.weights.length)) groups.weight = [];
 if(Array.isArray(groups.finance) && !S.financeEnabled) groups.finance = [];
 if(Array.isArray(groups.finance) && groups.finance.length > 1) groups.finance = [groups.finance[0]];
 const visible=S.ui.historyVisible||{};
 const order=d282HistoryOrder();
 const renderGroup=k=>(groups[k]||[]).map((h,i)=>window.d282WrapDashCard(h,i===0?k:`${k}_${i}`)).join('');
 return (groups._title||[]).join('')+order.filter(k=>visible[k]!==false).map(renderGroup).join('')+Object.keys(groups).filter(k=>k!=='_title'&&!order.includes(k)).map(renderGroup).join('');
};
})();
