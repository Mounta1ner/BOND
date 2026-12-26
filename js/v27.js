/* Mein Training 2.7: additive functionality; legacy data stays under trainingsplan-v1. */
const V27_DEFAULT_ORDER=['pulse','plans','activities','favorites','pause','quote','weight','bpm','breath','challenge','streak','finance'];
S.v27=S.v27||{};
S.v27.notifications=S.v27.notifications||{training:false,activities:false,weekly:false,streak:false,liveStatus:false,motivation:false,time:'18:00'};
if(S.v27.notifications.motivation===undefined)S.v27.notifications.motivation=false;
const v27PrevMot=S.v27.motivation||{};
const v27DefMotChannel=v27PrevMot.channel||(v27PrevMot.startPopup===false?(S.v27.notifications.motivation?'notif':'off'):(S.v27.notifications.motivation?'both':'app'));
S.v27.motivation=Object.assign({channel:v27DefMotChannel,intensity:'normal',focus:'auto',startPopup:(v27DefMotChannel==='app'||v27DefMotChannel==='both'),celebratePopups:true,lastImpulseDate:''},v27PrevMot);
S.v27.notifications.motivation=(S.v27.motivation.channel==='notif'||S.v27.motivation.channel==='both');
S.v27.badges=S.v27.badges||[];
S.v27.challenge=S.v27.challenge||null;
S.v27.challengeEvents=S.v27.challengeEvents||[];
S.v27.onboarded=Boolean(S.v27.onboarded);
S.v27.restSeconds=S.v27.restSeconds||45;
S.v27.restOn=S.v27.restOn!==false;
const v27EffectiveOriginal=effective;effective=function(it,p){if(!p?.intro)return v27EffectiveOriginal(it,p);const baseLvl=Number.isFinite(p.introBaseLvl)?p.introBaseLvl:0;const curLvl=Math.max(0,PROG_LEVELS.indexOf(getPlanLevel(p)));const delta=Math.max(0,curLvl-baseLvl);const e=ex(it.ex),timed=e&&(isT(e)||isM(e));const sets=Math.min(6,Math.max(1,(+it.sets||1)+Math.floor(delta/2)));const reps=Math.max(1,Math.round((+it.reps||1)*(timed?(1+0.15*delta):(1+0.12*delta))));return{...it,sets,reps}};
// Expand home order without changing the existing arrangement, never delete saved preferences.
S.homeOrder=[...new Set([...(S.homeOrder||[]),...V27_DEFAULT_ORDER])];
// Only initialize the default for a fresh installation; never overwrite user choices.
if(!S.homeDefaults281){
 const existing=!!(S.v27?.onboarded || S.plans.length || S.habits.length || S.fav.length || Object.keys(S.log||{}).length || S.weights?.length || Object.keys(S.homeVisible||{}).length);
 if(!existing){S.homeVisible=S.homeVisible||{};
  const defOn=['pulse','plans','mindImpulse','activities','favorites','breath','quote'];
  for(const k of V27_DEFAULT_ORDER)S.homeVisible[k]=defOn.includes(k);
  S.homeVisible.mindImpulse=true;
  S.ui=S.ui||{};if(S.ui.pulseCollapsed===undefined)S.ui.pulseCollapsed=false;
  S.homeOrder=[...defOn,...V27_DEFAULT_ORDER.filter(k=>!defOn.includes(k))];
 }
 S.homeDefaults281=true;save();
}
// One-time cleanup: hide rarely used Home utility cards (bpm, pause, weight) by default once while letting users re-add via "Anpassen".
if(!S.homeDefaults32){
 S.homeVisible=S.homeVisible||{};
 ['bpm','pause','weight'].forEach(k=>{S.homeVisible[k]=false;});
 if(S.layout?.home){
  S.layout.home.hidden=[...new Set([...(S.layout.home.hidden||[]),'home_mod_bpm','home_mod_pause','home_mod_weight'])];
 }
 S.homeDefaults32=true;save();
}
// One-time activation of Daily Pulse & Quick Bites at position 0 without altering existing hidden items.
if(!S.homeDefaults462){
 S.homeVisible=S.homeVisible||{};
 if(S.homeVisible.pulse===undefined)S.homeVisible.pulse=true;
 S.homeOrder=['pulse',...(S.homeOrder||[]).filter(k=>k!=='pulse')];
 if(S.layout?.home&&Array.isArray(S.layout.home.order)){
  S.layout.home.order=['home_mod_pulse',...S.layout.home.order.filter(x=>x!=='home_mod_pulse')];
 }
 S.homeDefaults462=true;save();
}

const V27_QUOTES=[
 ['Der beste Zeitpunkt zum Starten ist jetzt.','Motivation'],
 ['Es ist egal, wie schnell du gehst, solange du nicht stehen bleibst.','Motivation'],
 ['Der Wille ist der Anfang von allem.','Motivation'],
 ['Just do it.','Motivation'],
 ['Wir müssen uns alle zwischen zwei Dingen entscheiden: Dem Schmerz der Disziplin oder dem Schmerz des Bedauerns.','Motivation']
];
const _today = window._today = (typeof today === 'function' ? today : () => '');
for(const q of V27_QUOTES)if(!QUOTES.some(x=>x[0]===q[0]))QUOTES.push(q);
const v27s=(de,en)=>S.lang==='en'?en:de;
function v27Text(k){return tr(k)}
function v27Save(){save();syncWidgets()}
function v27Clip(html){const t=document.createElement('template');t.innerHTML=html;return t}
const v27OriginalToday=typeof vToday==='function'?vToday:()=>'';
function v27HomeParts(){ // Extract rendered blocks cleanly via data-module or fallback parser.
 const t=v27Clip(v27OriginalToday());const chunks={plans:[],mindImpulse:[],activities:[],favorites:[],pause:[],quote:[]};let context='plans';
 for(const child of [...t.content.children]){
  const mod=child.getAttribute?.('data-module');
  if(mod && Object.prototype.hasOwnProperty.call(chunks,mod)){
   chunks[mod].push(child.innerHTML);
   continue;
  }
  if(child.classList?.contains('home-extras'))continue;
  const title=(child.querySelector('h3')?.textContent||'').toLowerCase(),body=child.textContent||'';
  if(child.tagName==='H2'&&body.trim().startsWith('Home'))continue;
  if(child.classList.contains('sc')&&body.includes('Pause-Timer'))context='pause';
  else if(title.includes('aktivitäten & routinen'))context='activities';
  else if(title.includes('favoriten')||body.includes('Als Favorit'))context='favorites';
  else if(child.classList.contains('c')&&/text-align:\s*center/.test(child.getAttribute('style')||'')&&(!title||title.includes('spruch')))context='quote';
  else if(context==='pause')context='plans';
  chunks[context].push(child.outerHTML);
  if(context==='activities')context='plans';
 }
 return Object.fromEntries(Object.entries(chunks).map(([k,v])=>[k,v.join('')]));
}
function v27BadgeCard(){const records=S.plans.filter(p=>v27CompletionCount(p.id)>=3).map(p=>({p,streak:v27Streak(p)}));const active=records.filter(x=>x.streak>=1);
 const hab=S.habits.filter(h=>(h.doneCount||0)>=3);
 if(!active.length&&!hab.length)return '';
 return `<div class="c"><h3>🔥 ${v27s('Trainingsserien & Meilensteine','Training streaks & milestones')}</h3>${active.map(({p,streak})=>`<div class="settingsRow"><b style="flex:1">${esc(p.name)}</b><span>🔥 ${streak} ${v27s('Wochen','weeks')}</span></div>`).join('')}${hab.map(h=>`<span class="chip" style="display:inline-block;margin:3px">⭐ ${esc(h.name)} · ${h.doneCount||0}×</span>`).join('')}</div>`;
}
function v27CompletionCount(pid){return Object.keys(S.log||{}).filter(d=>{const p=S.plans.find(x=>x.id===pid);return p&&planPct(p,d)>=100}).length}
function v27Streak(p){let streak=0;const now=new Date();now.setHours(12,0,0,0);const base=new Date(now);base.setDate(base.getDate()-wd(base));
 let allComplete=0;
 for(let k=0;k<52;k++){const start=new Date(base);start.setDate(start.getDate()-7*k);const end=new Date(start);end.setDate(end.getDate()+6);let done=0;
 for(let i=0;i<7;i++){const d=new Date(start);d.setDate(start.getDate()+i);if(planPct(p,iso(d))>=100)done++}
 const required=p.days?.length?p.days.length:(+p.pw||1);
 if(done>=required){streak++;allComplete+=done}else if(k===0)continue;else break;
 }return streak;
}
function v27ChallengeGoal(){const c=S.v27.challenge;if(!c)return 0;return Math.min(c.goal,Math.max([5,10,15][c.level]||5,((c.best||0)+[2,4,6][c.level])))}
function v27ChallengeCard(){const c=S.v27.challenge;if(!c)return '';
 const p=Math.min(100,Math.round(100*(c.best||0)/c.goal));return `<div class="c"><h3>💪 ${v27s('Liegestütz-Challenge','Push-up challenge')}</h3><div class="r"><b>${c.best||0} / ${c.goal}</b><span class="mu">${p}%</span></div><div class="bar"><i style="width:${p}%"></i></div><p class="mu">${v27s('Nächste Einheit','Next session')}: <b>${v27ChallengeGoal()}</b> · ${v27s('Persönlicher Rekord','Personal best')}: <b>${c.best||0}</b></p><button class="b" onclick="v27Counter()">▶ ${v27s('Challenge starten','Start challenge')}</button> <button class="chip" onclick="v27ConfigureChallenge()">✎</button> <button class="chip" onclick="v27DeleteChallenge()">✕</button></div>`}
function v27Home(){const blocks=v27HomeParts();const outPlansHtml=typeof window.v3OutdoorRenderHomePerfPlanCard==='function'?window.v3OutdoorRenderHomePerfPlanCard():'';if(outPlansHtml)blocks.plans=(blocks.plans||'')+outPlansHtml;const cards={...blocks,pulse:typeof window.v3RenderHomePulseCard==='function'?window.v3RenderHomePulseCard():'',mindImpulse:typeof window.v3RenderHomeMindSlot==='function'?window.v3RenderHomeMindSlot():(blocks.mindImpulse||''),weight:weightQuick(),bpm:bpmCard(),breath:breathHint(),streak:v27BadgeCard(),challenge:v27ChallengeCard(),finance:typeof financeHome==='function'?financeHome():''};
 // Keep favorites available whenever body, outdoor, OR cognitive favorites exist.
 const hasFavs=(S.fav||[]).length||(S.outdoorFavs||[]).length||(S.cognitive?.favs||[]).length;
 cards.favorites=hasFavs?(typeof window.favHtml==='function'?window.favHtml():favHtml()):'';cards.quote=quoteHtml();
 cards.pause=`<div class="c"><h3>⏳ ${v27Text('pause')}</h3><div class="r">${[30,60,90].map(n=>`<button class="chip" onclick="tmStart(${n},'Pause')">${n}s</button>`).join('')}</div></div>`;
 return S.homeOrder.filter(k=>S.homeVisible?.[k]!==false).map(k=>!cards[k]?'':`<section data-module="${k}" data-card="home_mod_${k.toLowerCase()}" class="home-section">${cards[k]}</section>`).join('');
}
vToday=v27Home;
// Consistent labels even in legacy navigation after each render.
const v27OldNav=nav;
nav=function(){v27OldNav();const btns=document.querySelectorAll('#nav button');const labels=[['home','🏠'],['plans','📋'],['exercises','💪'],['history','📈']];btns.forEach((b,i)=>{if(!labels[i])return;b.innerHTML=`<span style="font-size:24px;display:block;line-height:1.15">${labels[i][1]}</span>${v27Text(labels[i][0])}`;});};
// Header/footer is now outside Home; page-imprint only in Settings.
const v27OldSet=vSet;
vSet=function(){const t=v27Clip(v27OldSet());const legacy=[...t.content.querySelectorAll('.c')].filter(e=>/Kalender-Erinnerung|Pläne sichern|Verlauf sichern/.test(e.querySelector('h3')?.textContent||'')).map(x=>x.outerHTML).join('');
 const titles={pulse:v27s('Jeder Schritt zählt','Every step counts'),plans:v27Text('workout'),activities:v27Text('activities'),favorites:v27Text('favorites'),pause:v27Text('pause'),quote:'Motivationsspruch',weight:v27Text('weight'),bpm:'BPM',breath:v27Text('breathing'),challenge:'Liegestütz-Challenge',streak:'Streaks',finance:'Make me feel it'};
 const order=S.homeOrder.map((k,i)=>`<div class="settingsRow"><label style="flex:1"><input type="checkbox" ${S.homeVisible?.[k]===false?'':'checked'} onchange="S.homeVisible['${k}']=this.checked;v27Save();render()"> ${titles[k]||esc(k)}</label><button class="chip" onclick="moveHome(${i},-1)">↑</button><button class="chip" onclick="moveHome(${i},1)">↓</button></div>`).join('');
 return `<h2>${v27Text('settings')}</h2><div class="c"><h3>${v27s('Darstellung','Appearance')}</h3><div class="r">${[['auto','🌓 Auto','bond-mode-auto'],['light','☀️ '+v27Text('light'),'bond-mode-light'],['dark','🌙 '+v27Text('dark'),'bond-mode-dark']].map(([k,v,cls])=>`<button class="chip bond-mode-btn ${cls} ${S.mode===k?'on':''}" onclick="setMode('${k}')">${S.mode===k?'✓ ':''}${v}</button>`).join('')}</div><p>${v27s('Farbschema','Color palette')}</p><div class="r">${typeof window.bondRenderPaletteButtons==='function'?window.bondRenderPaletteButtons():[['petrol','Petrol','bond-pal-petrol'],['gold','Schwarz/Gold','bond-pal-gold'],['orange','Weiß/Orange','bond-pal-orange'],['pearl','Perlmutt','bond-pal-pearl'],['slate','Nordic Slate','bond-pal-slate']].map(([k,v,cls])=>`<button class="chip bond-pal-btn ${cls} ${S.palette===k?'on':''}" onclick="setPalette('${k}')">${S.palette===k?'✓ ':''}${v}</button>`).join('')}</div><h3 style="margin-top:12px">${v27Text('language')}</h3><button class="chip" onclick="switchLanguage('de')">Deutsch</button> <button class="chip" onclick="switchLanguage('en')">English</button></div>
 <div class="c"><h3>${v27Text('homeConfig')}</h3>${order}</div><div class="c"><h3>${v27s('Persönliche Daten','Personal settings')}</h3><label>${v27Text('weightHistory')} / ${v27s('Körpergröße in cm','Height in cm')}<input type="number" min="80" max="240" value="${S.height||''}" onchange="setHeight(this.value)"></label></div>
 ${v27NotificationSettings()}
 <div class="c"><h3>FAQ</h3>${v27FAQ()}</div><div class="c"><h3>${v27Text('privacy')}</h3><details><summary>${v27s('Datenschutzhinweise anzeigen','Read privacy information')}</summary>${v27Privacy()}</details><h3 style="margin-top:14px">${v27s('Impressum','Imprint')}</h3><p>Marvin Berger · <a href="mailto:mounta1ner.development@gmail.com">mounta1ner.development@gmail.com</a></p><p class="mu" style="font-size:12px;margin-top:6px">${v27s('Diese App wurde in Eigenregie entwickelt: Besprich am besten mit einem Coach oder Physiotherapeuten, welche Übungen für dich gut sind – hier kannst du sie anschließend sauber organisieren.<br>Allgemeines Fitness- & Trainingsprogramm auf eigene Verantwortung. Keine medizinische Beratung, Diagnose oder Therapie. Bei Beschwerden, Vorerkrankungen oder Schmerzen bitte vorab ärztlich oder physiotherapeutisch abklären.','This app was developed independently: discuss with a coach or physiotherapist which exercises are good for you – you can then organize them neatly here.<br>General fitness & training program at your own responsibility. No medical advice, diagnosis, or therapy. If you have complaints, pre-existing conditions, or pain, please consult a doctor or physiotherapist beforehand.')}</p></div>${legacy}<div class="c"><h3>Native Android Widgets</h3><p class="mu">${v27s('Beim Hinzufügen jedes 1×1-Widgets kannst du eine eigene Aktivität auswählen. Die App zuvor einmal öffnen.','Choose a different activity for each 1×1 widget when adding it. Open the app once first.')}</p></div>`;
};
function v27FAQ(){
  const overviewRows = [
    [v27s('Home (Heute)','Home (Today)'), v27s('Fällige Pläne, direktes Satz-Tracking („Letztes Mal“ & Satz-Werte), Mind-Impuls, Aktivitäten, Favoriten & Drag-&-Drop-Layout („✏️ Anpassen“)','Due workout plans, inline set tracking ("Last time" & set values), daily Mind impulse, activities, favorites & drag-and-drop layout ("✏️ Customize")')],
    [v27s('Trainingspläne & Player','Workout plans & Player'), v27s('Eigene Pläne & Vorlagen, 7 Intensitätsstufen, Vollbild-Player, optionale Sprachsteuerung (Weiter/Pause/Start), Pausentimer, RPE-Feedback & Bild-/Druck-Export','Custom plans & templates, 7 intensity levels, fullscreen player, optional voice control (Next/Pause/Start), rest timer, RPE feedback & image/print export')],
    [v27s('Ziel- & Spezialprogramme','Goal & special programs'), v27s('Fit für dein Alter, Abnehmen (Zuhause + Outdoor getrennt), 6-Wochen Liegestütz-Zielplan, Dehnen nach dem Laufen sowie Lauf- & Rad-Leistungspläne','Fit for your age, Weight loss (Home + Outdoor split), 6-week Push-up goal plan, Post-run stretching, plus Running & Cycling performance plans')],
    [v27s('Body & Einstufungstest','Body & Fitness test'), v27s('153+ Übungen mit Start/Ende-Figuren, Schonend- & Aufbau-Hinweisen, Indikations-Suche, eigenen Übungen (Foto/Skizze) & altersbasiertem Sport-Einstufungstest','153+ exercises with start/end figures, gentle & building notes, positive indication search, custom exercises (photo/sketch) & age-based fitness test')],
    [v27s('Outdoor & GPS','Outdoor & GPS'), v27s('Laufen, Rad, Gehen, Nordic Walking, Skiing & eigene Sportarten mit Live-Karte, Ghost-Pacer, Smart-Intervallen, konfigurierbaren Live-Feldern, Zonen 1–5, Audio-Ansagen & Foto-Karte','Running, cycling, walking, Nordic walking, skiing & custom sports with live map, Ghost Pacer, Smart Intervals, customizable live fields, Zones 1–5, voice cues & photo share card')],
    [v27s('Mind, Kognitiv, Tapping & Atmung','Mind, Cognitive, Tapping & Breath'), v27s('Situations-Quick-Check, 3-Schritt-Coach, Klartext-Impulse, Antreiber-Test, 14 Wissens-Module, Mind-Pläne, Kognitiv-Training (bis Top Gun Pilot), Tapping & Atem-Player','Situation quick-check, 3-step coach, plain-talk impulses, driver test, 14 modules, Mind plans, Cognitive training (up to Top Gun Pilot), tapping & breath player')],
    [v27s('Aktivitäten & Serien-Schutz','Activities & Streak protection'), v27s('Tägliche, wochentagsgebundene, wöchentliche oder jederzeitige Routinen, 2 monatliche Serien-Joker & Urlaubs-/Pausiermodus','Daily, weekday, weekly, or anytime routines, 2 monthly streak jokers & vacation/pause mode')],
    [v27s('Menü „Ich“','Menu "Me"'), v27s('Körpergröße, Alter, BMI, Gewicht erfassen, aggregierter Gewichtsverlauf, Fitness-Einstufung, Standard-Stufe & persönliche Puls-Zonen','Height, age, BMI, weight logging, auto-aggregated weight chart, fitness rating, default plan level & personal heart-rate zones')],
    [v27s('Dashboard','Dashboard'), v27s('Serien, 14-Tage-Entwicklung, Kraft-/1RM-Kurven, 4-Wochen-Outdoor-Bilanz & Rekorde, Aktivitäts-Zeitstempel & Erfolge','Streaks, 14-day progress, strength/1RM curves, 4-week Outdoor summary & PRs, activity timestamps & achievements')],
    [v27s('Make me feel it','Make me feel it'), v27s('Freiwillige Betragsregeln für Spenden oder eigenes Sparkonto inkl. CSV-Export – rein lokal ohne automatische Zahlung','Optional euro rules for donations or personal savings incl. CSV export — 100% local with no automatic payments')],
    [v27s('Bildschirmzeit','Screen Time'), v27s('Optionale App-Gruppen & Sperren mit Reset um 04:00 Uhr, Freischalten bis 10 Min. gegen kurze Übung, Streak, Awards & 2×1-Widget · nur Android','Optional app groups & locks with 04:00 AM reset, unlock up to 10 min via a short workout, streak, awards & 2×1 widget · Android only')],
    [v27s('Schrittzähler','Step Counter'), v27s('Optionaler Hardware-Schrittzähler ohne neue Berechtigung, Kilometer aus GPS-Gehen oder Körpergröße, 14-Tage/Wochen/Monats-Grafik & Ziel-Vorschlag','Optional hardware step counter with no new permission, km via GPS walks or height, 14-day/week/month chart & tailored goal suggestion')],
    [v27s('Widgets, Erinnerungen & Backup','Widgets, Reminders & Backup'), v27s('4×2 Body-/Mind-Widgets, 1×1 Aktivitäts-Widgets, 2×1 Bildschirmzeit-Widget, lokale 14-Tage-Erinnerungen, Kalender-Export .ics & Komplett-Backup','4×2 Body/Mind widgets, 1×1 activity widgets, 2×1 Screen Time widget, local 14-day reminders, calendar export .ics & full backup')]
  ];

  const overview = `
    <details>
      <summary>${v27s('🧭 Was kann diese App?','🧭 What can this app do?')}</summary>
      <table style="width:100%;text-align:left;border-collapse:collapse;font-size:13px;margin-top:6px">
        <thead>
          <tr style="border-bottom:1px solid var(--bd)"><th scope="col" style="padding:6px 8px 6px 0">${v27s('Bereich','Area')}</th><th scope="col" style="padding:6px 0">${v27s('Funktionen','Features')}</th></tr>
        </thead>
        <tbody>
          ${overviewRows.map(([g,f])=>`<tr style="border-bottom:1px solid var(--bd)"><th scope="row" style="padding:7px 8px 7px 0;vertical-align:top;white-space:nowrap">${esc(g)}</th><td style="padding:7px 0">${esc(f)}</td></tr>`).join('')}
        </tbody>
      </table>
    </details>`;

  const guides = [
    [
      v27s('📋 Wie funktionieren Trainingspläne, Intensitätsstufen & automatische Steigerung?','📋 How do workout plans, intensity levels & smart progression work?'),
      v27s(
        `<p><b>1. Feste Tage vs. Flexibles Wochenziel:</b> Beim Anlegen oder Bearbeiten eines Plans wählst du entweder feste Wochentage (z. B. Mo/Mi/Fr – nur an diesen Tagen auf Home fällig) oder ein flexibles Wochenziel (z. B. 3× pro Woche – erscheint täglich auf Home, bis alle Wochen-Einheiten erledigt sind).</p>
         <p><b>2. Die 7 Intensitätsstufen:</b> Von <i>Anfänger</i> über <i>Amateur</i> und <i>Fortgeschritten</i> bis <i>Intensiv L4</i> skaliert BOND automatisch die wirksamen Sätze und Wiederholungen/Sekunden. Deine im Plan gespeicherten Basiswerte bleiben dabei geschützt, sodass du jederzeit stufenlos hoch- oder herunterschalten kannst.</p>
         <p><b>3. Tageswerte & Arbeitsgewicht:</b> Über <i>✎ Satz-Werte</i> auf Home (oder direkt im Vollbild-Workout-Player) kannst du Wiederholungen und Kilogramm satzgenau für heute anpassen und dein Arbeitsgewicht per Klick als neuen Plan-Standard sichern.</p>
         <p><b>4. Sprachsteuerung & Belastungs-Feedback (RPE):</b> Unter <i>Einstellungen → Training, Outdoor-Audio &amp; Routinen</i> aktivierst du optional die freihändige Sprachsteuerung (<i>„Weiter“ / „Next“</i>, <i>„Pause“ / „Break“</i>, <i>„Start“</i>). Nach Abschluss eines Plans meldet dein Feedback (<i>🟢 Zu leicht</i> bis <i>🔴 Beschwerden</i>), wann eine Stufe höher oder eine gelenkschonende Reduktion sinnvoll ist.</p>`,
        `<p><b>1. Fixed days vs. flexible weekly target:</b> Choose specific weekdays (due on Home on those days) or a flexible weekly goal (e.g., 3×/week — shown on Home until your weekly target is met).</p>
         <p><b>2. The 7 intensity levels:</b> Switching between <i>Beginner</i> through <i>Intense L4</i> dynamically scales effective sets and reps/seconds while keeping your underlying base plan values intact.</p>
         <p><b>3. Daily set values & working weight:</b> Tap <i>✎ Set values</i> on Home (or adjust inside the fullscreen player) to log exact reps and kg per set and optionally save kg as your plan default.</p>
         <p><b>4. Voice control & RPE feedback:</b> Optionally enable hands-free voice control (<i>"Next"</i>, <i>"Pause" / "Break"</i>, <i>"Start"</i>) under <i>Settings → Training, Outdoor Audio &amp; Routines</i>. Post-workout RPE feedback guides safe progression or deloads.</p>`
      )
    ],
    [
      v27s('🎯 Wie funktionieren Sport-Einstufungstest, „Fit für dein Alter“ & „Abnehmen“?','🎯 How do the Fitness Assessment, "Fit for your age" & "Weight loss" work?'),
      v27s(
        `<p><b>Sport-Einstufungstest & Alter:</b> Unter <i>Ich</i> (oben rechts) oder direkt im Test hinterlegst du dein Alter und wählst bei Liegestützen zwischen klassischer Ausführung oder Knie-Variante. Der Test führt dich mit Pausen durch 7 altersnormierte Übungen (Kraft, Ausdauer, Beweglichkeit) und bewertet jede Station mit 1 bis 3 Hantel-Symbolen. Daraus leitet BOND deine <b>Standard-Intensitätsstufe</b> für neue Pläne ab (unter <i>Ich</i> jederzeit manuell änderbar oder neu testbar).</p>
         <p><b>Plan „Fit für dein Alter“:</b> Erstellt aus deinem Testergebnis einen individuellen Aufbauplan. Damit dich der Einstieg nicht überfordert, startet das Trainingsvolumen bei rund 70 % deiner aktuellen Bestleistung und führt dich schrittweise an die 3-Hantel-Werte („Sehr gut“) deiner Altersgruppe heran.</p>
         <p><b>Programm „Abnehmen (Zuhause + Outdoor)“:</b> Funktioniert auch ohne Alterseingabe und legt bewusst <b>zwei getrennte Einträge</b> auf Home an: einen muskelaktiven Heim-Trainingsplan (<i>Abnehmen · Zuhause</i>) und eine separate Ausdauer-Aktivität (<i>Abnehmen · Outdoor</i>), damit du Kraft und Cardio flexibel an verschiedenen Tagen erledigen kannst.</p>
         <p><b>6-Wochen Liegestütz-Zielplan:</b> Baut über 18 flexible Einheiten (3×/Woche) systematisch auf dein Ziel von 20 bis 100 Liegestützen am Stück auf.</p>`,
        `<p><b>Fitness Test & Age:</b> Enter your age under <i>Me</i> (top right) or inside the test. Complete up to 7 age-normed stations rated with 1–3 dumbbells. BOND sets your global default plan level automatically (adjustable anytime under <i>Me</i>).</p>
         <p><b>"Fit for your age" plan:</b> Builds a tailored plan starting around 70% of your tested max so you progress safely toward the 3-dumbbell benchmark for your age bracket.</p>
         <p><b>"Weight loss (Home + Outdoor)" program:</b> Works without age entry and creates <b>two separate Home items</b> — an indoor strength circuit and a separate Zone-2 outdoor routine — so you can complete them independently.</p>
         <p><b>6-Week Push-Up Goal Plan:</b> Progresses across 18 flexible sessions (3×/week) toward 20–100 unbroken push-ups.</p>`
      )
    ],
    [
      v27s('🏃 Outdoor-Tracking, Puls-Zonen (Zone 1–5) & Intervalle verstehen','🏃 Understanding Outdoor tracking, Heart-Rate Zones (1–5) & Intervals'),
      v27s(
         `<p><b>GPS, Hintergrund-Tracking &amp; GPX-Routen:</b> Unter <i>Body → Outdoor</i> zeichnest du Laufen, Radfahren, Gehen, Nordic Walking, Skiing oder eigene Sportarten auf. Beim Skiing werden Lift-/Gondelfahrten automatisch pausiert und als Luftlinie markiert. In der Android-App läuft das GPS dank Vordergrund-Dienst auch bei ausgeschaltetem Display weiter. Unterhalb von „GPS starten“ kannst du eine importierte GPX-Route als blaue Leitlinie auf der Karte auswählen (Verwaltung auch unter <i>Einstellungen → Training</i>). Bei Fußsportarten pausiert BOND ab <b>&gt; 25 km/h automatisch</b>.</p>
         <p><b>🌙 Spar-Dimmer &amp; Touch-Sperre:</b> Der <i>Spar-Dimmer</i> dunkelt Bildschirm und Live-Karte ab, um Akku zu sparen. Über die eigene Taste <b>🔒 Sperren</b> aktivierst du separat bei Bedarf eine transparente Touchscreen-Sperre gegen versehentliche Eingaben (Entsperren über den Schieberegler unten).</p>
         <p><b>Zone 2 &amp; Puls-Zonen 1–5:</b> Wenn dein Alter hinterlegt ist, berechnet BOND unter <i>Ich</i> und <i>Outdoor</i> deine persönlichen Puls-Zonen. Auch ohne Pulsuhr gilt für <b>Zone 2 (Fettstoffwechsel &amp; Grundlagenausdauer)</b> der <i>Sprechtest</i>: Du solltest währenddessen noch ganze Sätze ruhig sprechen können.</p>
         <p><b>Live-Felder anpassen (⚙️), Dehnen &amp; Foto-Karte:</b> Im laufenden Training wählst du über <b>⚙️</b> genau aus, welche Werte angezeigt werden, in welcher Reihenfolge und welche Kachel über 2 Spalten hervorgehoben wird. Nach dem Lauf kannst du direkt über den Button <i>Dehnen</i> ein abgestimmtes 6-Minuten-Dehnprogramm starten (auch als Plan speicherbar) und die kompakte Lauf-Übersicht inkl. Foto-Karte speichern oder teilen.</p>`,
        `<p><b>GPS, steps & auto-pause:</b> Track running, cycling, walking, Nordic walking, skiing, or custom sports under <i>Body → Outdoor</i>. Foot sports auto-pause above <b>25 km/h</b> to prevent accidental car distance.</p>
         <p><b>🌙 Dim Mode &amp; Touch Lock:</b> Activating the dimmer darkens screen and map to save battery; use the separate <b>🔒 Lock</b> button whenever you want the slide-to-unlock touchscreen shield.</p>
         <p><b>Zone 2 & HR Zones 1–5:</b> With your age saved, BOND calculates your personal heart-rate zones under <i>Me</i> and <i>Outdoor</i>. Without a heart-rate monitor, use the <i>talk test</i> for Zone 2: you should be able to speak in full sentences comfortably.</p>
         <p><b>Custom live view (⚙️), Post-run stretch &amp; Photo card:</b> Tap <b>⚙️</b> during tracking to toggle, reorder, or widen KPI tiles. After finishing, start the tailored 6-minute post-run stretch directly (or keep it as a plan) and export/share the compact summary card.</p>`
      )
    ],
    [
      v27s('⏱️ Ghost-Pacer & Smart-Intervalltraining: Was wird berücksichtigt & wie nutze ich es?','⏱️ Ghost Pacer & Smart Intervals: What is used & how to get the most out of it?'),
      v27s(
        `<p><b>1. Wie arbeitet der Ghost-Pacer?</b> Du hast drei Möglichkeiten: (a) eigene <i>Zieldistanz &amp; Zielzeit</i> setzen, (b) eine Einheit aus deinen <i>letzten 8 Läufen/Fahrten</i> auswählen oder (c) ohne manuelle Vorgabe automatisch gegen den <b>Ø deiner letzten 8 Einheiten</b> dieser Sportart antreten. BOND berechnet deinen Vorsprung/Rückstand in Sekunden &amp; Metern sowie die Zielzeit-Prognose auf Basis deines geglätteten <b>20-Sekunden-Pace-Schnitts</b> – so verfälschen einzelne GPS-Sprünge nichts. Du kannst den Ghost auch erst während eines laufenden Trainings über die Schatten-Taste zuschalten oder ändern.</p>
         <p><b>2. Was berücksichtigt das Smart-Intervalltraining?</b> Beim Start schlägt BOND automatisch ein passendes Intervall-Tempo vor: Hast du einen <i>Ziel-Plan</i>, orientiert sich die Vorgabe an deinem Zieltempo (inkl. schrittweiser Gewöhnung). Ohne Ziel-Plan wertet BOND ab ca. <b>3–4 erfassten Einheiten</b> deine persönliche Durchschnitts- und Bestpace aus; davor dient deine <i>Fitness-Stufe</i> als sinnvoller Richtwert. Während jeder schnellen Phase misst ein eigener <b>Intervall-Ghost</b> exakt deinen Vorsprung oder Rückstand für dieses Intervall.</p>
         <p><b>3. Audio-Ansagen &amp; BPM-Beat optimal nutzen:</b> Aktiviere bei Intervallen die Sprachansage (<i>„Intervall Start X min/km“</i>, kurzes <i>Tempo-Coaching</i> in der Intervallmitte &amp; <i>„Intervall Pause – locker laufen“</i>) sowie den BPM-Beat – er passt sich automatisch an jede gewählte BPM-Frequenz an (4 globale Sounds inkl. <i>Saxophon Beat</i>). Beim freien Lauf meldet der Ghost alle 1 km (Rad: 2 km) sowie bei Führungswechseln (max. 1× pro Minute, gleich auf innerhalb ±10 s), ob du vorne, gleich auf oder hinten liegst. Alle Audio-Ansagen steuerst du zentral unter <i>Einstellungen → Training, Outdoor-Audio &amp; Routinen</i> oder per 🔊-Chip direkt im Tracker.</p>`,
        `<p><b>1. How Ghost Pacer works:</b> Compete against (a) a custom target distance &amp; time, (b) any of your <i>last 8 sessions</i>, or (c) automatically against the <b>average of your last 8 sessions</b>. Lead/lag in seconds &amp; meters and finish projection use your smoothed <b>20-second pace average</b> so single GPS glitches do not skew results. Ghost can be enabled or changed mid-workout anytime.</p>
         <p><b>2. How Smart Intervals choose targets:</b> If you follow a <i>Goal Plan</i>, interval pace derives from your goal speed. Otherwise, BOND uses your own history once <b>3–4 sessions</b> of that sport are logged (before that, your <i>fitness level</i> provides safe defaults). Each fast block includes a dedicated live <b>Interval Ghost</b>.</p>
         <p><b>3. Voice cues &amp; velocity-matched BPM:</b> Audio prompts announce phase starts, mid-interval pace coaching, and recovery jogs, while the optional BPM cadence beat adapts dynamically to any configured BPM (4 global sounds incl. <i>Saxophone Beat</i>). For regular runs, Ghost updates every 1 km (cycling: 2 km) and on lead changes (max once per minute, even within ±10 s). Configure everything under <i>Settings → Training, Outdoor Audio &amp; Routines</i> or toggle live in the tracker.</p>`
      )
    ],
    [
      v27s('🧠 Wie nutze ich Mind-Training, Kognitiv-Übungen & Tapping im Alltag?','🧠 How do I use Mind training, Cognitive drills & Tapping daily?'),
      v27s(
        `<p><b>Situations-Quick-Check, 3-Schritt-Drills &amp; Klartext-Impulse:</b> Wenn dich akut etwas stresst oder blockiert, starte den <i>⚡ Quick-Check</i>. Bei hoher Anspannung (ab 7/10) schaltet BOND zuerst 40 Sekunden Atem-Beruhigung vor. Danach helfen dir klare Baukästen (z. B. <i>Beobachtung–Wirkung–Wunsch</i> für Gespräche oder <i>WOOP</i> für Gewohnheiten), einen konkreten Leitsatz zu formulieren und auf Wunsch direkt auf Home anzupinnen. Im täglichen <i>Mind-Impuls</i> findest du zusätzlich kompakte <b>Klartext-Impulse</b> mit konkreter Reflexionsfrage.</p>
         <p><b>Nervensystem-Reset (Tapping):</b> Unter <i>Mind → Nervensystem-Reset (Tapping)</i> führt dich ein nüchternes 2-Minuten-Klopfprotokoll über 9 Körperpunkte (mit sanftem Takt-Pulsieren, Ton oder Vibration) – ideal zum schnellen Runterfahren von Stress oder zum Fokussieren vor dem Training.</p>
         <p><b>Antreiber-Check, Wissens-Module &amp; 21–30 Tage Pläne:</b> Der Antreiber-Check zeigt deine typischen Stressmuster und markiert passende Wissens-Module sowie mehrwöchige Mikro-Gewohnheitspläne mit ★ Empfohlen.</p>
         <p><b>🧩 Kognitiv-Training (11 Übungen in 4 Kategorien):</b> Unter <i>Mind → Kognitiv</i> trainierst du <b>Gedächtnis</b> (<i>Zahlen-Spanne Audio/Visuell</i>, <i>Cockpit-Anzeigen</i>, <i>Symbol-Sequenz</i>), <b>Konzentration</b> (<i>Form/Farbe Go/No-Go</i>, <i>Stroop-Farbfokus</i>, <i>Dual-Task: Pegel &amp; Rechnen</i>), <b>Raumorientierung</b> (<i>3D-Würfelfalten</i>, <i>Mentale Rotation &amp; Kompass</i>) und <b>Logik &amp; Rechnen</b> (<i>Schnellrechnen</i>, <i>Textaufgaben &amp; Einheiten</i>, <i>Zahlen- &amp; Musterreihen</i>).</p>
         <p><b>Ablauf, Vorab-Hinweise &amp; Ränge:</b> Vor jeder Übung (auch zwischen Stationen im Mix) erscheint ein kompakter stufenabhängiger Hinweis, was gleich zu tun ist – erst mit <i>▶ Los geht’s / Weiter</i> startet die Aufgabe. Du kannst Einzelübungen, ganze Kategorien oder den <i>Standard-Mix (~5–7 Min.)</i> / <i>Kurz-Mix (~3–4 Min.)</i> starten und als Daily-Brain-Plan auf Home aktivieren. Bei ≥ 85 % in zwei Durchgängen steigt die Übungsstufe automatisch bis zu den Rängen <b>✈️ Pilotentauglich</b> und <b>🕶️ Top Gun Pilot</b>. Kategorie-Karten im Dashboard erscheinen automatisch nach deiner ersten Einheit.</p>`,
        `<p><b>Quick-Check & 3-Step Drills:</b> Enter a stressful situation and tension level (1–10). At high tension (7+/10), BOND starts with a 40s breathing reset, then guides you to a concrete guiding sentence you can practice or pin to Home.</p>
         <p><b>Nervous-System Reset (Tapping):</b> A grounded 2-minute rhythmic tapping guide across 9 body points under <i>Mind</i> to downregulate stress or sharpen focus before training.</p>
         <p><b>Driver Check, Modules & 21–30 Day Plans:</b> Identify inner stress drivers to get personalized recommendations across 14 modules and multi-week Mind habit plans.</p>
         <p><b>🧩 Cognitive Training (11 exercises across 4 categories):</b> Practice Memory (<i>Digit Span</i>, <i>Cockpit Gauges</i>, <i>Symbol Sequence</i>), Focus (<i>Go/No-Go</i>, <i>Stroop</i>, <i>Dual-Task</i>), Spatial (<i>Cube Folding</i>, <i>Mental Rotation &amp; Compass</i>), and Logic/Math (<i>Speed Math</i>, <i>Word Problems</i>, <i>Number &amp; Pattern Series</i>). Every drill shows a compact level-aware briefing before timers start, supports single runs or Standard/Short mixes, levels up automatically (2× ≥ 85%) up to <b>✈️ Pilotentauglich</b> &amp; <b>🕶️ Top Gun Pilot</b>, and unlocks Dashboard stats automatically after your first session.</p>`
      )
    ],
    [
      v27s('✨ Wie individualisiere ich Home, Dashboard, Favoriten & eigene Inhalte?','✨ How do I customize Home, Dashboard, Favorites & custom content?'),
      v27s(
        `<p><b>Home &amp; Dashboard frei umbauen („✏️ Anpassen“):</b> Tippe ganz unten auf <i>Home</i> oder im <i>Dashboard</i> auf <b>✏️ Anpassen</b>. Über die Anfasser (<b>⋮⋮</b>) ziehst du Kacheln per Drag &amp; Drop an deine Wunschposition, blendest nicht benötigte Bereiche mit <b>✕</b> aus und fügst verfügbare Widgets (z. B. Gewicht-Schnelleingabe, BPM-Metronom, Pause-Timer) unten über <i>+ Bereich / Widget hinzufügen</i> jederzeit hinzu.</p>
         <p><b>Favoriten-Schnellstart (⭐):</b> Markiere einzelne Body-, Atem-, Mind- oder Outdoor-Übungen im Katalog mit <b>☆</b>. Sie erscheinen gesammelt in deiner Favoriten-Kachel auf Home für sofortiges Tracken oder Starten.</p>
         <p><b>Eigene Übungen &amp; Aktivitäten:</b> Im Body-Katalog legst du eigene Übungen (inkl. eigenem Foto oder Skizze) an – Online-Katalog-Updates fügen nur neue offizielle Übungen hinzu. Aktivitäten legst du auf Home über <i>+ Neu</i> an; zum nachträglichen Bearbeiten, Löschen oder Einstellen des Pause-Timers öffnest du <i>Einstellungen → Training, Outdoor-Audio &amp; Routinen</i>.</p>
         <p><b>Serien-Joker &amp; Pausier-/Urlaubsmodus:</b> Unter <i>Ich</i> findest du deinen Urlaubs-/Pausiermodus sowie bis zu 2 monatliche Serien-Joker, um einzelne Aussetzer fair abzusichern.</p>`,
        `<p><b>Customize Home & Dashboard ("✏️ Customize"):</b> Tap <b>✏️ Customize</b> at the bottom of <i>Home</i> or <i>Dashboard</i> to drag &amp; drop cards (<b>⋮⋮</b>), hide sections (<b>✕</b>), or re-add hidden cards anytime.</p>
         <p><b>Favorites quick-start (⭐):</b> Star any Body, Breathing, Mind, or Outdoor item so it appears on Home for 1-tap tracking.</p>
         <p><b>Custom exercises & activities:</b> Create custom exercises with photos or drawings (protected during catalog updates) and flexible daily, weekly, or anytime habits.</p>
         <p><b>Jokers & Pause mode:</b> Up to 2 monthly jokers protect your streak, and Pause/Vacation mode freezes scheduled targets during illness or travel.</p>`
      )
    ],
    [
      v27s('💶 Wie funktioniert Make me feel it?','💶 How does Make me feel it work?'),
      v27s(
        `<p>Setze dir unter <i>Einstellungen → € Make me feel it</i> einen freiwilligen finanziellen Anreiz pro Trainingsplan oder Aktivität:</p>
         <p>• <b>Positiv:</b> Betrag wird gebucht, wenn du einen geplanten Tag verpasst oder auf „Auslassen“ tippst.<br>• <b>Negativ:</b> Betrag wird sofort beim Abhaken gebucht (ideal für Gewohnheiten, die du reduzieren möchtest).<br>• <b>Neutral:</b> Keine Buchung.</p>
         <p>Im Dashboard siehst du den offenen Stand, kannst Buchungen als CSV exportieren und als beglichen zurücksetzen (für eine freiwillige Spende oder die Überweisung auf ein eigenes Sparkonto für Körper &amp; Geist). BOND löst niemals selbst Zahlungen aus.</p>`,
        `<p>Set an optional financial incentive per plan or activity under <i>Settings → € Make me feel it</i>:</p>
         <p>• <b>Positive:</b> Books the euro amount when a scheduled session is missed or skipped.<br>• <b>Negative:</b> Books the amount when checked off (for habits you want to reduce).<br>• <b>Neutral:</b> Nothing recorded.</p>
         <p>Track, export as CSV, and settle your open balance in Dashboard (for a voluntary charity donation or your own personal development savings account). BOND never initiates payments.</p>`
      )
    ],
    [
      v27s('🔔 Wie funktionieren Erinnerungen, Kalender (.ics) & Android-Widgets?','🔔 How do reminders, calendar (.ics) & Android widgets work?'),
      v27s(
        `<p><b>Lokale Benachrichtigungen & Kalender:</b> In der Android-App lassen sich Erinnerungen für Trainingstage, Aktivitäten, Wochenziele und Serien aktivieren (lokal für 14 Tage im Voraus geplant, ohne Cloud-Push). Alternativ erstellt der <i>.ics-Export</i> wiederkehrende Termine für Apple Kalender oder Google Kalender.</p>
         <p><b>Native Android-Widgets:</b> Auf dem Android-Homescreen stehen ein <b>4×2 Body-Widget</b>, ein <b>4×2 Mind-Widget</b> sowie beliebig viele <b>1×1 Aktivitäts-Widgets</b> (pro Widget eigene Aktivität wählbar, direktes Abhaken ohne App-Öffnung) bereit. Bitte die App vor dem Hinzufügen einmal öffnen.</p>`,
        `<p><b>Local notifications & Calendar:</b> Enable Android reminders locally for the next 14 days without push servers, or export recurring <i>.ics</i> events to Apple/Google Calendar.</p>
         <p><b>Native Android widgets:</b> Add the <b>4×2 Body widget</b>, <b>4×2 Mind widget</b>, or multiple <b>1×1 Activity widgets</b> (each bound to its own habit for 1-tap logging right from your homescreen).</p>`
      )
    ],
    [
      v27s('📱 iPhone / iOS: Als Web-App auf dem Home-Bildschirm nutzen','📱 iPhone / iOS: Using BOND as a Home-Screen Web App'),
      v27s(
        `<p><b>Installation &amp; Offline-Nutzung:</b> Öffne BOND in Safari, tippe auf <i>Teilen → Zum Home-Bildschirm</i>. Alle Trainings-, Mind- und Kognitiv-Module funktionieren danach auch ohne Internetverbindung im Vollbildmodus.</p>
         <p><b>App-Icon nach Farbschema (iOS-Besonderheit):</b> BOND hinterlegt automatisch das App-Icon des aktuell gewählten Farbschemas (<i>Petrol</i>, <i>Schwarz/Gold</i>, <i>Weiß/Orange</i>, <i>Perlmutt</i>, <i>Nordic Slate</i>). Wähle deshalb <b>vor</b> dem Hinzufügen zum Home-Bildschirm dein Wunsch-Design – iOS friert dieses Icon beim Anlegen dauerhaft auf dem Home-Bildschirm ein (ein späterer Icon-Wechsel erfordert kurzes erneutes Hinzufügen; vorher zur Sicherheit ein Backup speichern).</p>
         <p><b>Outdoor-GPS &amp; Spar-Dimmer auf dem iPhone:</b> iOS stoppt Web-GPS bei gesperrtem Bildschirm. Nutze unterwegs den <b>🌙 Spar-Dimmer</b> zum Abdunkeln und bei Bedarf separat die Taste <b>🔒 Sperren</b> für den Taschen-Touchschutz.</p>
         <p><b>Erinnerungen, Exporte &amp; Widgets:</b> Termine lassen sich per <i>.ics</i> direkt über das iOS-Teilen-Menü in Apple Kalender übernehmen; Foto-Karten, GPX und CSV öffnen ebenfalls das iOS-Teilen-Menü („Bild sichern“ / „In Dateien sichern“). iOS-Homescreen-Widgets werden bei reinen Web-Apps systembedingt nicht unterstützt.</p>`,
        `<p><b>Install &amp; Offline:</b> Open BOND in Safari and tap <i>Share → Add to Home Screen</i>. All workout, Mind, and Cognitive modules work offline fullscreen.</p>
         <p><b>Theme App Icon on iOS:</b> BOND dynamically sets the <code>apple-touch-icon</code> to your currently active color palette (<i>Petrol</i>, <i>Gold</i>, <i>Orange</i>, <i>Pearl</i>, <i>Nordic Slate</i>). Choose your preferred theme <b>before</b> adding to Home Screen, as iOS freezes the icon when the shortcut is created.</p>
         <p><b>Outdoor GPS &amp; Dimmer Lock:</b> iOS pauses web GPS when the screen locks. Enable <b>🌙 Dim Mode</b> to save battery and use the separate <b>🔒 Lock</b> button for pocket protection.</p>
         <p><b>Reminders, Exports &amp; Widgets:</b> Calendar reminders (<i>.ics</i>), Photo cards, GPX, and CSV open directly in the iOS Share Sheet. Home-screen widgets are only supported on native Android.</p>`
      )
    ],
    [
      v27s('💾 Wie sichere ich meine Daten oder ziehe auf ein neues Smartphone um?','💾 How do I back up my data or move to a new phone?'),
      v27s(
        `<p>Öffne <i>Einstellungen → Datensicherung, Export &amp; Gerätewechsel</i>. Für einen Smartphone-Wechsel empfiehlt sich <b>Komplett-Backup teilen / Als Datei speichern (.json)</b>: Darin sind sämtliche Verläufe, Pläne, Outdoor-Routen, Mind-Logbücher, Körperwerte sowie Fotos/Zeichnungen eigener Übungen enthalten.</p>
         <p>Auf dem neuen Gerät wählst du <b>Datei importieren (.json)</b> (oder fügst einen Backup-Code ein) und entscheidest in der Vorschau zwischen <i>Komplett ersetzen</i> (1:1-Umzug) oder <i>Zusammenführen</i> (ergänzt fehlende Daten ohne Datenverlust).</p>`,
        `<p>Open <i>Settings → Backup, Export &amp; Device Transfer</i>. For switching phones, use <b>Share full backup / Save to file (.json)</b>, which includes all logs, plans, Outdoor sessions, Mind journals, body metrics, and custom exercise photos/drawings.</p>
         <p>On the target device, choose <b>Import file (.json)</b> (or paste a code) and pick either <i>Replace all</i> (exact 1:1 handover) or <i>Merge</i> (combines records without losing local entries).</p>`
      )
    ]
  ];

  return overview + guides.map(([title, bodyHtml]) => `<details><summary>${esc(title)}</summary><div style="margin-top:6px;font-size:13px;line-height:1.5">${bodyHtml}</div></details>`).join('');
}
function v27Privacy(){return `<p>${v27s('Trainingseinheiten, Aktivitäten, Gewicht und Einstellungen werden lokal im Browser- oder App-Speicher des Geräts gespeichert. Die App benötigt kein Benutzerkonto und sendet keine dieser Aufzeichnungen an einen eigenen Server.','Exercises, activity, weight and settings are stored locally in the device browser or app storage. No account or own backend is required.')}</p><p>${v27s('Wenn du einen Sicherungscode, Export oder Link selbst kopierst, weiterleitest oder öffnest, bestimmst du Empfänger und Absicherung. Externe Seiten können eigene Datenverarbeitungen vornehmen.','If you copy or share an export or open a link, you control destination and security. External sites may process data under their own terms.')}</p><p>${v27s('Löschen der App-Daten entfernt lokal gespeicherte Aufzeichnungen. Optionale lokale Android-Benachrichtigungen werden erst nach Zustimmung aktiviert.','Clearing app data removes local records. Optional Android notifications are enabled only by permission.')}</p>`}
function v27ThemeNotifColor(){
 const p=typeof S==='object'&&S?S.palette:'petrol';
 const sup=typeof window.isBondSupporterUnlocked==='function'?window.isBondSupporterUnlocked():!!(typeof S==='object'&&S&&S.supporterUnlocked);
 if(p==='gold')return '#D4A743';
 if(p==='orange')return '#F97316';
 if(p==='pearl')return '#3F3F46';
 if(p==='slate'&&sup)return '#6366F1';
 return '#0F766E';
}
function v27BuildImpulseSuggestion(dayIdx,due,focus){
 const plans=due?.duePlans||[];
 const habits=due?.dueHabits||[];
 const f=focus||'auto';
 const goalDays=Number(S.v27?.habitGoalDays)||0;
 const startStr=S.v27?.habitStartDate||'';
 let phaseTag='';
 if(goalDays>0&&startStr){
  const startMs=new Date(startStr+'T12:00:00').getTime();
  const curDay=Math.max(1,Math.floor((Date.now()-startMs)/86400000)+1+(Number(dayIdx)||0));
  if(curDay<=goalDays)phaseTag=v27s(` · Tag ${curDay}/${goalDays}`,` · Day ${curDay}/${goalDays}`);
 }
 let pick=f;
 if(pick==='auto'){
  const cycle=plans.length?['training','cognitive','mind']:['cognitive','mind','training'];
  pick=cycle[Math.abs(Number(dayIdx)||0)%cycle.length];
 }
 if(pick==='training'){
  const p=plans[0]||(S.plans||[])[0];
  if(p){
   const pct=Number(p.pct)||0;
   const title=pct>0?v27s(`Noch offen: ${p.name}`,`Still open: ${p.name}`):v27s(`Heute fällig: ${p.name}`,`Due today: ${p.name}`);
   const body=(pct>0?`${pct}% ${v27s('erledigt','done')} · `:'')+(p.nextExText||v27s('Kurz starten und dranbleiben.','Start quick and keep moving.'))+phaseTag;
   const action=p.isMind?(p.action||'open_mind_plan'):(p.kind==='outdoor_plan'?'open_outdoor_plan':'start_body_plan_direct');
   return {
    kind:'training',
    title,
    body,
    btnLabel:p.isMind?`🧠 ${p.name}`:`▶ ${p.name}`,
    action,
    targetId:p.targetId||p.id,
    planId:p.planId||p.id
   };
  }
  if(habits[0]){
   return {
    kind:'training',
    title:v27s(`Heute fällig: ${habits[0].name}`,`Due today: ${habits[0].name}`),
    body:v27s('Tippen, um deine Aktivität abzuhaken.','Tap to log your activity.')+phaseTag,
    btnLabel:`🎯 ${habits[0].name}`,
    action:'open_body_activities',
    targetId:habits[0].id||'',
    planId:''
   };
  }
  return {
   kind:'cognitive',
   title:v27s('🧩 Kognitiv-Kurz-Mix · ~3 Min.','🧩 Cognitive Short Mix · ~3 min'),
   body:v27s('Kurze Runde für Fokus, Gedächtnis &amp; Reaktion.','Quick round for focus, memory &amp; reaction.')+phaseTag,
   btnLabel:v27s('🧩 Kognitiv Kurz-Mix','🧩 Cognitive Short Mix'),
   action:'open_cognitive_short',
   targetId:''
  };
 }
 if(pick==='cognitive'){
  return {
   kind:'cognitive',
   title:v27s('🧩 Fokus-Check · ~3 Min.','🧩 Focus Check · ~3 min'),
   body:v27s('Kurze Runde für Gedächtnis, Konzentration oder Raumorientierung.','Quick round for memory, focus, or spatial orientation.')+phaseTag,
   btnLabel:v27s('🧩 Kognitiv Kurz-Mix','🧩 Cognitive Short Mix'),
   action:'open_cognitive_short',
   targetId:''
  };
 }
 return {
  kind:'mind',
  title:v27s('🌬️ 1 Min. Atem-Reset','🌬️ 1-Min Breath Reset'),
  body:v27s('60 Sekunden bewusstes Atmen senken Stress und bringen Fokus.','60 seconds of guided breathing lowers tension and restores focus.')+phaseTag,
  btnLabel:v27s('🌬️ 1 Min. Atmen starten','🌬️ Start 1 min breathing'),
  action:'open_breath_quick',
  targetId:''
 };
}
window.v27SaveMotivationSettings=async function(){
 S.v27.motivation=S.v27.motivation||{};
 const ch=document.getElementById('v27MotChannel')?.value||'app';
 const inten=document.getElementById('v27MotIntensity')?.value||'normal';
 const foc=document.getElementById('v27MotFocus')?.value||'auto';
 const cel=document.getElementById('v27MotCelebrate')?.checked!==false;
 S.v27.motivation.channel=ch;
 S.v27.motivation.intensity=inten;
 S.v27.motivation.focus=foc;
 S.v27.motivation.startPopup=(ch==='app'||ch==='both');
 S.v27.motivation.celebratePopups=cel;
 S.v27.notifications=S.v27.notifications||{};
 S.v27.notifications.motivation=(ch==='notif'||ch==='both');
 v27Save();
 await v27ScheduleNotifications();
 toast(v27s('Motivations-Einstellungen gespeichert','Motivation settings saved'));
 render();
};
function v27NotificationSettings(){const n=S.v27.notifications,mot=S.v27.motivation||{channel:'app',intensity:'normal',focus:'auto',startPopup:true,celebratePopups:true};
 const ch=mot.channel||(mot.startPopup===false?(n.motivation?'notif':'off'):(n.motivation?'both':'app'));
 const options=[
  ['liveStatus',v27s('Offenes Training und Tagesziel','Open workout and daily goal')],
  ['training',v27s('Heute geplantes Training','Today’s planned workout')],
  ['activities',v27s('Aktivitäten','Activities')],
  ['weekly',v27s('Wochenziele','Weekly goals')]
 ];
 const [remH,remM]=(n.time||'18:00').split(':').map(Number);
 const motH=Math.min(21,(Number.isFinite(remH)?remH:18)+2);
 const motM=(motH===21&&((Number.isFinite(remH)?remH:18)+2)>21)?0:(Number.isFinite(remM)?remM:0);
 const motTimeTxt=`${String(motH).padStart(2,'0')}:${String(motM).padStart(2,'0')}`;
 return `<div class="c"><h3>🔔 ${v27s('Lokale Benachrichtigungen','Local notifications')}</h3><p class="mu">${v27s('Erinnerungen nennen fällige Pläne &amp; Aktivitäten direkt beim Namen. Ein Tipp öffnet einzelne Punkte sofort startbereit.','Reminders name due plans &amp; activities directly. Tapping a single item opens it ready to start.')}</p>${options.map(([k,title])=>`<label class="settingsRow" style="flex-wrap:nowrap;align-items:flex-start;gap:10px;padding:6px 0"><input type="checkbox" style="width:20px;height:20px;flex:none;margin-top:1px" data-reminder="${k}" ${n[k]?'checked':''}><span style="flex:1;min-width:0;line-height:1.35">${title}</span></label>`).join('')}<label>${v27s('Uhrzeit','Time')}<input type="time" id="v27ReminderTime" value="${n.time||'18:00'}"></label><button class="b" onclick="v27ApplyReminders()">${v27Text('save')}</button><div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)"><h4 style="margin:0 0 6px">✨ ${v27s('Start-Impuls &amp; Motivation','Start Impulse &amp; Motivation')}</h4><p class="mu" style="font-size:12px;margin:0 0 8px">${v27s(`Als Notification 2 Std. nach deiner Erinnerungszeit, spätestens um 21:00 Uhr · aktuell ${motTimeTxt} Uhr.`,`As a notification 2h after your reminder time, 21:00 latest · currently ${motTimeTxt}.`)}</p><label style="display:block;margin:6px 0">${v27s('Anzeige-Kanal','Delivery channel')}<select id="v27MotChannel" onchange="v27SaveMotivationSettings()"><option value="off" ${ch==='off'?'selected':''}>${v27s('Aus','Off')}</option><option value="app" ${ch==='app'?'selected':''}>${v27s('Nur in der App','In-app only')}</option><option value="notif" ${ch==='notif'?'selected':''}>${v27s('Nur als Notification','Notifications only')}</option><option value="both" ${ch==='both'?'selected':''}>${v27s('In der App &amp; als Notification','In-app &amp; Notifications')}</option></select></label><div class="r" style="gap:8px;margin-top:6px"><label style="flex:1;min-width:140px">${v27s('Intensität','Intensity')}<select id="v27MotIntensity" onchange="v27SaveMotivationSettings()"><option value="gentle" ${mot.intensity==='gentle'?'selected':''}>${v27s('Sanft · alle 3 Tage','Gentle · every 3 days')}</option><option value="normal" ${(mot.intensity||'normal')==='normal'?'selected':''}>${v27s('Ausgewogen · alle 2 Tage','Balanced · every 2 days')}</option><option value="active" ${mot.intensity==='active'?'selected':''}>${v27s('Aktiv · täglich','Active · daily')}</option></select></label><label style="flex:1;min-width:140px">${v27s('Vorschlags-Thema','Suggested topics')}<select id="v27MotFocus" onchange="v27SaveMotivationSettings()"><option value="auto" ${(mot.focus||'auto')==='auto'?'selected':''}>${v27s('Gemischt','Mixed')}</option><option value="training" ${mot.focus==='training'?'selected':''}>${v27s('Training / Pläne','Training / Plans')}</option><option value="cognitive" ${mot.focus==='cognitive'?'selected':''}>${v27s('Kognitiv','Cognitive')}</option><option value="mind" ${mot.focus==='mind'?'selected':''}>${v27s('Mind &amp; Atmen','Mind &amp; Breathing')}</option></select></label></div><label class="settingsRow" style="margin-top:8px;flex-wrap:nowrap;align-items:flex-start;gap:10px"><input id="v27MotCelebrate" type="checkbox" style="width:20px;height:20px;flex:none;margin-top:1px" ${mot.celebratePopups!==false?'checked':''} onchange="v27SaveMotivationSettings()"><span style="flex:1;min-width:0;line-height:1.35">${v27s('Erfolgs-Pop-ups nach abgeschlossenen Trainings &amp; Meilensteinen','Completion &amp; milestone pop-ups')}</span></label></div></div>`}
let _v27SchedBusy=false,_v27SchedPending=false,_v27NotifListenerBound=false;
async function v27ScheduleNotifications(){
 const plugin=window.Capacitor?.Plugins?.LocalNotifications;if(!plugin)return;
 if(_v27SchedBusy){_v27SchedPending=true;return;}
 _v27SchedBusy=true;
 try{
  if(!_v27NotifListenerBound&&typeof plugin.addListener==='function'){
   _v27NotifListenerBound=true;
   try{
    plugin.addListener('localNotificationActionPerformed',ev=>{
     const extra=ev?.notification?.extra||{};
     if(extra.notifKind==='weekly'){S.v27=S.v27||{};S.v27.weeklyHandledDate=iso();v27Save();}
    });
   }catch(_){}
  }
  const n=S.v27.notifications,mot=S.v27.motivation||{};
  const motNotifOn=(mot.channel==='notif'||mot.channel==='both'||n.motivation===true)&&mot.channel!=='off'&&mot.channel!=='app';
  const active=['training','activities','weekly'].some(k=>n[k])||motNotifOn;
  if(active){
   let perm=await plugin.checkPermissions();
   if(perm.display!=='granted'){
    perm=await plugin.requestPermissions();
    if(perm.display!=='granted'){toast(v27s('Bitte Android-Benachrichtigungen erlauben.','Please allow Android notifications.'));return;}
   }
  }
  const existing=await plugin.getPending();
  const owned=(existing?.notifications||[]).filter(x=>x.id>=27000&&x.id<27500);
  if(owned.length)await plugin.cancel({notifications:owned.map(x=>({id:x.id}))});

  // Clean up already-delivered tray notifications when today's items are finished
  const todayKey=iso();
  const dueNow=typeof window.v3GetDueItemsForDate==='function'?window.v3GetDueItemsForDate(new Date()):{dueHabits:[],duePlans:[],openWeeklyItems:[],doneWeeklyToday:false};
  const hasDoneAnythingToday=(() => {
   const pl=(S.log||{})[todayKey]||{};
   if(Object.values(pl).some(m=>Object.values(m||{}).some(v=>Number(v)>0)))return true;
   const hl=(S.habitLog||{})[todayKey]||{};
   if(Object.values(hl).some(v=>v===true||Number(v)>0))return true;
   if((S.exerciseHistory||[]).some(x=>x?.at&&String(x.at).slice(0,10)===todayKey))return true;
   if((S.outdoorSessions||[]).some(s=>String(s?.startedAt||s?.date||'').slice(0,10)===todayKey))return true;
   if((S.cognitive?.sessions||[]).some(c=>c?.at&&String(c.at).slice(0,10)===todayKey))return true;
   if((S.mindJournal||[]).some(m=>m?.at&&String(m.at).slice(0,10)===todayKey))return true;
   return false;
  })();
  try{
   if(typeof plugin.getDeliveredNotifications==='function'&&typeof plugin.removeDeliveredNotifications==='function'){
    const del=await plugin.getDeliveredNotifications();
    const toRemove=(del?.notifications||[]).filter(x=>{
     const id=Number(x.id);
     if(id>=27000&&id<27100)return !n.training||!dueNow.duePlans.length;
     if(id>=27100&&id<27200)return !n.activities||!dueNow.dueHabits.length;
     if(id>=27200&&id<27300)return !n.weekly||!dueNow.openWeeklyItems.length||dueNow.doneWeeklyToday||S.v27?.weeklyHandledDate===todayKey;
     if(id>=27300&&id<27400)return !motNotifOn||hasDoneAnythingToday;
     return false;
    });
    if(toRemove.length)await plugin.removeDeliveredNotifications({notifications:toRemove.map(x=>({id:x.id}))});
   }
  }catch(_){}

  if(!active)return;
  const [rawH,rawM]=(n.time||'18:00').split(':').map(Number);
  const h=Number.isFinite(rawH)?rawH:18,m=Number.isFinite(rawM)?rawM:0;
  const motH=Math.min(21,h+2),motM=(motH===21&&h+2>21)?0:m;
  const iconColor=v27ThemeNotifColor();
  const list=[];
  const addItem=(id,at,title,body,extra,largeBody)=>{
   const item={id,title,body,schedule:{at},smallIcon:'ic_stat_training',iconColor};
   if(largeBody)item.largeBody=largeBody;
   if(extra)item.extra=extra;
   list.push(item);
  };
  const now=new Date();
  for(let d=0;d<14;d++){
   const dayBase=new Date();dayBase.setDate(dayBase.getDate()+d);
   const due=typeof window.v3GetDueItemsForDate==='function'?window.v3GetDueItemsForDate(dayBase):{dueHabits:[],duePlans:[],openWeeklyItems:[],doneWeeklyToday:false};

   // 1. Heute geplantes Training (27000..27099)
   if(n.training&&due.duePlans.length){
    const at=new Date(dayBase);at.setHours(h,m,0,0);
    if(at>now){
     const firstP=due.duePlans[0];
     let title,detail,action,targetId,planId;
     if(due.duePlans.length===1){
      const started=Number(firstP.pct)>0;
      title=started?v27s(`Noch offen: ${firstP.name}`,`Still open: ${firstP.name}`):v27s(`Heute fällig: ${firstP.name}`,`Due today: ${firstP.name}`);
      detail=started
       ?`${Math.round(firstP.pct)}% · ${firstP.nextExText||v27s('Tippen zum Fortsetzen','Tap to continue')}`
       :(firstP.nextExText||v27s('Tippen zum Starten','Tap to start'));
      action=firstP.isMind?(firstP.action||'open_mind_plan'):(firstP.kind==='outdoor_plan'?'open_outdoor_plan':'start_body_plan_direct');
      targetId=firstP.targetId||firstP.id||'';
      planId=firstP.planId||firstP.id||'';
     }else{
      const names=due.duePlans.slice(0,4).map(x=>x.name).join(', ')+(due.duePlans.length>4?` +${due.duePlans.length-4}`:'');
      title=v27s(`${due.duePlans.length} Trainings fällig`,`${due.duePlans.length} workouts due`);
      detail=names;
      action='open_home';
      targetId='';
      planId='';
     }
     addItem(27000+d,at,title,detail,{bondWidgetAction:action,targetId,planId,notifKind:'training'},detail);
    }
   }

   // 2. Aktivitäten (27100..27199) — fires independently +20s offset
   if(n.activities&&due.dueHabits.length){
    const at=new Date(dayBase);at.setHours(h,m,20,0);
    if(at>now){
     const names=due.dueHabits.slice(0,5).map(x=>x.name).join(', ')+(due.dueHabits.length>5?` +${due.dueHabits.length-5}`:'');
     const title=due.dueHabits.length===1
      ?v27s(`Heute fällig: ${due.dueHabits[0].name}`,`Due today: ${due.dueHabits[0].name}`)
      :v27s(`${due.dueHabits.length} Aktivitäten fällig`,`${due.dueHabits.length} activities due`);
     addItem(27100+d,at,title,names,{bondWidgetAction:'open_body_activities',targetId:due.dueHabits[0].id||'',notifKind:'activities'},names);
    }
   }

   // 3. Wochenziele (27200..27299) — every day when open weekly items remain & not done/handled today
   if(n.weekly&&due.openWeeklyItems.length&&!(d===0&&(due.doneWeeklyToday||S.v27?.weeklyHandledDate===todayKey))){
    const at=new Date(dayBase);at.setHours(h,m,40,0);
    if(at>now){
     const wTxt=due.openWeeklyItems.slice(0,4).join(', ')+(due.openWeeklyItems.length>4?` +${due.openWeeklyItems.length-4}`:'');
     addItem(27200+d,at,v27s('Wochenziele offen','Weekly goals open'),wTxt,{bondWidgetAction:'open_home',targetId:'',notifKind:'weekly'},wTxt);
    }
   }

   // 4. Start-Impuls Motivation (27300..27399) — +2h after reminder time, capped at 21:00
   const motStep=mot.intensity==='active'?1:(mot.intensity==='gentle'?3:2);
   if(motNotifOn&&(d%motStep===0)&&!(d===0&&hasDoneAnythingToday)){
    const atMot=new Date(dayBase);atMot.setHours(motH,motM,0,0);
    if(atMot>now){
     const sug=v27BuildImpulseSuggestion(d,due,mot.focus||'auto');
     const plainBody=sug.body.replace(/&amp;/g,'&');
     const plainTitle=sug.title.replace(/&amp;/g,'&');
     addItem(27300+d,atMot,plainTitle,plainBody,{bondWidgetAction:sug.action,targetId:sug.targetId||'',planId:sug.planId||'',notifKind:'motivation'},plainBody);
    }
   }
  }
  if(list.length)await plugin.schedule({notifications:list});
 }catch(e){console.warn('Local notifications',e);toast(v27s('Android-Erinnerung konnte nicht geplant werden.','Could not schedule native reminder.'))}
 finally{
  _v27SchedBusy=false;
  if(_v27SchedPending){_v27SchedPending=false;v27ScheduleNotifications();}
 }
}
// First run welcomes only truly new installations; an existing v2.6 local state is not overwritten.
window._v27WelcomeRemOn=false;
window._v27WelcomeHabitDays=66;
window.v27SetWelcomeHabitDays=function(days){
 window._v27WelcomeHabitDays=days===21?21:66;
 S.v27=S.v27||{};
 S.v27.habitGoalDays=window._v27WelcomeHabitDays;
 const b21=document.getElementById('v27Habit21Btn');
 const b66=document.getElementById('v27Habit66Btn');
 if(b21)b21.className='chip'+(window._v27WelcomeHabitDays===21?' on':'');
 if(b66)b66.className='chip'+(window._v27WelcomeHabitDays===66?' on':'');
 v27Save();
};
window.v27ToggleWelcomeReminder=async function(){
 window._v27WelcomeRemOn=!window._v27WelcomeRemOn;
 const btn=document.getElementById('v27WelcomeNotifBtn');
 const timeEl=document.getElementById('v27WelcomeTime');
 const timeVal=timeEl?.value||'18:00';
 if(window._v27WelcomeRemOn){
  S.v27.notifications=S.v27.notifications||{};
  S.v27.notifications.time=timeVal;
  S.v27.notifications.training=true;
  S.v27.notifications.activities=true;
  S.v27.notifications.motivation=true;
  S.v27.habitGoalDays=window._v27WelcomeHabitDays||66;
  S.v27.habitStartDate=S.v27.habitStartDate||iso();
  S.v27.motivation=Object.assign(S.v27.motivation||{},{channel:'both',intensity:'active',startPopup:true});
  try{window.AndroidBridge?.requestNotificationPermission?.();}catch(_){}
  if(btn){btn.className='b';btn.textContent=`✓ ${v27s('Erinnerung aktiv','Reminder active')} · ${S.v27.habitGoalDays} ${v27s('Tage','days')}`;}
  await v27ScheduleNotifications();
  const isNative=!!(window.AndroidBridge||window.Capacitor?.Plugins?.LocalNotifications);
  toast(isNative?v27s(`🔔 Erinnerung um ${timeVal} Uhr aktiviert · ${S.v27.habitGoalDays} Tage`,`🔔 Reminder set for ${timeVal} · ${S.v27.habitGoalDays} days`):v27s('✨ Täglicher Start-Impuls aktiviert','✨ Daily start impulse enabled'));
 }else{
  S.v27.notifications.training=false;
  S.v27.notifications.activities=false;
  S.v27.notifications.motivation=false;
  S.v27.motivation=Object.assign(S.v27.motivation||{},{channel:'app',startPopup:true});
  if(btn){btn.className='b g';btn.textContent='🔔 '+v27s('Erinnerung aktivieren','Enable reminder');}
  await v27ScheduleNotifications();
 }
 v27Save();
};
function v27Welcome(){let hasHistory=S.plans.length||S.habits.length||S.fav.length||Object.keys(S.log).length||S.weights.length;
 if(hasHistory){S.v27.onboarded=true;v27Save();return}
 window._v27WelcomeRemOn=false;
 window._v27WelcomeHabitDays=66;
 v27Modal(`
  <h2>${v27s('Gut, dass du hier bist!','Glad you are here!')}</h2>
  <div class="bond-pulse-card" style="padding:12px 13px;border-radius:16px;margin:8px 0 12px">
   <div style="font-weight:800;font-size:14.5px;margin-bottom:4px">✨ ${v27s('Jeder Schritt zählt · Tägliche Routine','Every step counts · Daily habit')}</div>
   <p class="mu" style="font-size:12px;line-height:1.42;margin:0 0 8px">${v27s('Studien (u. a. UCL / Lally et al.) zeigen: Nach rund 21 Tagen spürst du den ersten festen Rhythmus, nach durchschnittlich 66 Tagen wird eine Gewohnheit automatisch. Mit kleinen 1–4-Min.-Schritten gibt es kaum Ausreden – perfekt zum Dranbleiben.','Research (UCL / Lally et al.) shows: ~21 days builds your first steady rhythm, while ~66 days on average makes a habit automatic. Tiny 1–4 min steps leave almost no room for excuses.')}</p>
   <div class="r" style="gap:6px;margin-bottom:8px">
    <button type="button" id="v27Habit21Btn" class="chip" style="flex:1;font-size:12px;padding:6px 8px" onclick="v27SetWelcomeHabitDays(21)">${v27s('21 Tage · Start-Etappe','21 days · First milestone')}</button>
    <button type="button" id="v27Habit66Btn" class="chip on" style="flex:1;font-size:12px;padding:6px 8px" onclick="v27SetWelcomeHabitDays(66)">${v27s('66 Tage · Empfohlen ★','66 days · Recommended ★')}</button>
   </div>
   <div class="r" style="gap:8px;flex-wrap:nowrap;align-items:center">
    <input type="time" id="v27WelcomeTime" value="${S.v27?.notifications?.time||'18:00'}" style="width:auto;min-width:102px;padding:7px 9px;min-height:40px" onchange="if(window._v27WelcomeRemOn){S.v27.notifications.time=this.value;v27Save();v27ScheduleNotifications();}">
    <button type="button" id="v27WelcomeNotifBtn" class="b g" style="flex:1;min-height:40px;padding:7px 10px;font-size:12.5px" onclick="v27ToggleWelcomeReminder()">🔔 ${v27s('Erinnerung aktivieren','Enable reminder')}</button>
   </div>
  </div>
  <p style="font-weight:700;font-size:13.5px;margin:8px 0 6px">${v27s('Dein erster Schritt · Start-Level wählen','Your first step · Choose starting level')}</p>
  <select id="v27IntroLevel"><option value="0">${v27s('Anfänger','Beginner')} · 5 × / 15 s</option><option value="1">${v27s('Fortgeschritten','Intermediate')} · 10 × / 30 s</option><option value="2">${v27s('Intensiv','Intense')} · 15 × / 50 s</option></select>
  <p class="mu" style="font-size:12px;margin:5px 0 0">${v27s('Liegestütze & Abfahrtshocke · heute & jeden 2. Tag','Push-ups & ski squat · today & every 2nd day')}</p>
  <p class="mu" style="font-size:11.5px;line-height:1.4;margin:10px 0 12px;padding:8px 10px;border-radius:10px;background:var(--surface-2);border:1px solid var(--bd)">${v27s('Hinweis: Keine medizinisch geprüfte App und keine medizinische Beratung – Training auf eigene Verantwortung. Bei gesundheitlichen Herausforderungen bitte vorab mit Ärztin/Arzt, Physio oder Coach besprechen.','Note: Not a medically certified app or medical advice — train at your own responsibility. Please consult a doctor, physio, or coach beforehand if you have health challenges.')}</p>
  <button class="b" style="width:100%" onclick="v27StartOnboarding(false)">${v27s('Los geht’s','Let’s go')}</button>
  <button type="button" class="b g" style="width:100%;margin-top:8px" onclick="v27StartOnboarding(true)">✨ ${v27s('Kurz-Tour starten · 60 Sek.','Start quick tour · 60 sec')}</button>`,false)
}
function v27StartOnboarding(launchTour){const idx=+document.getElementById('v27IntroLevel')?.value||0,levels=[0,2,3],puid='p'+Date.now();const push=ex('e4');
 let ski=all().find(x=>/Abfahrtshocke|Wandsitzen/.test(x.n));if(!ski){ski={id:'c_intro_ski',n:'Abfahrtshocke',al:['Ski squat hold'],c:'Dehnung',m:'Wand',d:'In sicherem Stand in die Abfahrtshocke sinken und kurz halten.',s:'Aufrecht',e:'Abfahrtshocke halten',g:'Beinkraft',x:'Bei Kniebeschwerden Belastung reduzieren',fig:['24,7,24,13,24,27,24,36,24,44,24,20,24,27','24,12,24,18,24,32,32,34,32,44,24,25,24,32']};S.custom.push(ski)}
 const timeVal=document.getElementById('v27WelcomeTime')?.value;if(timeVal){S.v27.notifications=S.v27.notifications||{};S.v27.notifications.time=timeVal;}
 S.v27.habitGoalDays=window._v27WelcomeHabitDays||66;S.v27.habitStartDate=S.v27.habitStartDate||iso();
 const p={id:puid,name:v27s('Dein erster Schritt','Your first step'),days:[],pw:1,rhythm:'every2days',introBaseLvl:levels[idx],levelCompletions:0,level:PROG_LEVELS[levels[idx]],items:[{ex:'e4',sets:1,reps:[5,10,15][idx],kg:0},{ex:ski.id,sets:1,reps:[15,30,50][idx],kg:0}],intro:true};S.plans.push(p);S.homeVisible=S.homeVisible||{};S.homeVisible.pulse=true;S.homeOrder=['pulse',...(S.homeOrder||[]).filter(k=>k!=='pulse')];S.ui=S.ui||{};S.ui.pulseCollapsed=false;S.v27.onboarded=true;S.v27.introPlan=puid;v27Save();v27CloseModal();go('today');if(launchTour)setTimeout(()=>window.v3TourStart?.('start'),240);}
// Achievements on reaching 100% are emitted once for each plan and local date.
function v27Milestone(kind,id,n){for(const goal of [3,5,10,25,50])if(n===goal){const key=kind+':'+id+':'+goal;if(S.v27.badges.some(x=>x.key===key))return;S.v27.badges.push({key,at:new Date().toISOString(),name:'⭐ '+goal+' '+v27s('Abschlüsse','completions')});v27Save();v27Toast(v27s('⭐ Neuer Meilenstein!','⭐ New milestone!'))}}
function v27Toast(t){toast(t)}
let V27_DONE_RAF=0;
function v27Celebrate(t){if(S.v27?.motivation?.celebratePopups===false){v27Toast('🏆 '+t);setTimeout(()=>window.bondMaybeShowSupporterPrompt?.(),420);return;}window._bondCheckSupporterAfterModal=true;clearTimeout(V27_DONE_RAF);V27_DONE_RAF=setTimeout(()=>v27Modal(`<h2>🏆 ${v27s('Geschafft!','Completed!')}</h2><p>${esc(t)}</p><button class="b" onclick="v27CloseModal()">${v27s('Weiter','Continue')}</button>`,false),90)}
window.v27StartBreathQuick=function(){v27CloseModal();const brEx=(typeof all==='function'?all():[]).find(x=>x&&x.br);if(brEx&&typeof brOpen==='function'){brOpen(brEx.id,1);}else if(typeof go==='function'){go('mind');}};
window.v27DisableStartPopup=function(){S.v27.motivation=S.v27.motivation||{};S.v27.motivation.startPopup=false;S.v27.motivation.channel=(S.v27.motivation.channel==='both')?'notif':'off';S.v27.notifications=S.v27.notifications||{};S.v27.notifications.motivation=(S.v27.motivation.channel==='notif');v27Save();v27CloseModal();v27Toast(v27s('In-App Start-Impulse deaktiviert (unter Einstellungen → Benachrichtigungen anpassbar).','In-app start impulses turned off (adjustable under Settings → Notifications).'));};
window.v27MaybeShowStartImpulse=function(){
 try{
  if(!S?.v27?.onboarded)return;
  const mot=S.v27?.motivation||{};
  const ch=mot.channel||(mot.startPopup===false?'off':'app');
  if(ch!=='app'&&ch!=='both')return;
  if(mot.startPopup===false)return;
  if(typeof window.v3GetPauseModeStatus==='function'&&window.v3GetPauseModeStatus()?.active)return;
  const existingModal=document.getElementById('v27Overlay');
  if(existingModal&&existingModal.style.display==='flex')return;
  const todayKey=typeof iso==='function'?iso():new Date().toISOString().slice(0,10);
  if(mot.lastImpulseDate===todayKey)return;
  const due=typeof window.v3GetDueItemsForDate==='function'?window.v3GetDueItemsForDate(new Date()):{dueHabits:[],duePlans:[]};
  const anyPlanLoggedToday=Object.values(S.log?.[todayKey]||{}).some(e=>e&&Object.values(e).some(v=>Number(v)>0));
  const anyHabitLoggedToday=Object.values(S.habitLog?.[todayKey]||{}).some(v=>Number(v)>0);
  const anyOutdoorToday=(S.outdoorSessions||[]).some(s=>(s.date||s.startedAt||'').slice(0,10)===todayKey);
  if(anyPlanLoggedToday||anyHabitLoggedToday||anyOutdoorToday)return;
  const allDates=[...Object.keys(S.log||{}),...Object.keys(S.habitLog||{}),...(S.outdoorSessions||[]).map(s=>(s.date||s.startedAt||'').slice(0,10))].filter(d=>d&&d<todayKey).sort();
  const lastDate=allDates.length?allDates[allDates.length-1]:'';
  const daysAway=lastDate?Math.round((new Date(todayKey+'T12:00:00')-new Date(lastDate+'T12:00:00'))/864e5):0;
  const daysSinceImpulse=mot.lastImpulseDate?Math.round((new Date(todayKey+'T12:00:00')-new Date(mot.lastImpulseDate+'T12:00:00'))/864e5):99;
  if(mot.intensity==='gentle'&&daysAway<3&&daysSinceImpulse<3)return;
  const runStreak=typeof stats==='function'?(stats().run||0):0;
  const sug=v27BuildImpulseSuggestion(new Date().getDate(),due,mot.focus||'auto');
  let title,sub;
  if(daysAway>=3){
   title=v27s('Willkommen zurück!','Welcome back!');
   sub=v27s(`Schon ${daysAway} Tage Pause – kein Problem. 2 Minuten reichen für einen entspannten Wiedereinstieg.`,`${daysAway} days away — no pressure. 2 minutes are enough for a fresh restart.`);
  }else if(runStreak>=2&&(due.duePlans.length||due.dueHabits.length)){
   title=v27s(`🔥 ${runStreak}-Tage-Serie schützen`,`🔥 Protect your ${runStreak}-day streak`);
   sub=sug.body;
  }else{
   title=sug.title;
   sub=sug.body;
  }
  const firstPlan=due.duePlans[0];
  const planBtn=firstPlan?(firstPlan.isMind&&typeof window.v3OpenMindPlan==='function'?`<button type="button" class="b ${sug.kind==='training'?'':'g'}" onclick="v27CloseModal();v3OpenMindPlan('${esc(firstPlan.id)}')">🧠 ${esc(firstPlan.name)}</button>`:`<button type="button" class="b ${sug.kind==='training'?'':'g'}" onclick="v27CloseModal();if(typeof v3OpenPlayer==='function')v3OpenPlayer('${esc(firstPlan.id)}');else go('today')">▶ ${esc(firstPlan.name)}</button>`):'';
  const cogBtn=`<button type="button" class="b ${sug.kind==='cognitive'?'':'g'}" onclick="v27CloseModal();if(typeof v3CogStartMode==='function')v3CogStartMode('mix','short');else go('mind')">🧩 ${v27s('Kognitiv Kurz-Mix (~3 Min.)','Cognitive Short Mix (~3 min)')}</button>`;
  const breathBtn=`<button type="button" class="b ${sug.kind==='mind'?'':'g'}" onclick="v27StartBreathQuick()">🌬️ ${v27s('1 Min. Atmen starten','Start 1 min breathing')}</button>`;
  const orderedBtns=sug.kind==='cognitive'?[cogBtn,breathBtn,planBtn]:sug.kind==='mind'?[breathBtn,cogBtn,planBtn]:[planBtn,cogBtn,breathBtn];
  S.v27.motivation=Object.assign({channel:'app',intensity:'normal',focus:'auto',startPopup:true,celebratePopups:true},S.v27.motivation||{});
  S.v27.motivation.lastImpulseDate=todayKey;
  v27Save();
  v27Modal(`<h2>${title}</h2><p class="mu">${sub}</p><div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">${orderedBtns.join('')}</div><div class="r" style="justify-content:space-between;margin-top:14px;gap:8px"><button type="button" class="chip" onclick="v27CloseModal()">${v27s('Später','Later')}</button><button type="button" class="chip" style="font-size:12px" onclick="v27DisableStartPopup()">🔕 ${v27s('In-App Start-Pop-ups aus','Turn off start pop-ups')}</button></div>`,false);
 }catch(_){}
};
const v27Tick=tick, v27TickNext=tickNext;
window.v3UndoAutoLevelUp=function(pid,prevLvl){const p=S.plans.find(x=>x.id===pid);if(!p)return;p.level=prevLvl;p.levelCompletions=0;window._v27LastAutoLevelUp=null;save();v27CloseModal();render();toast(v27s(`Stufe bleibt auf „${prevLvl}“`,`Staying on "${prevLvl}"`));};
function v27OnPlanProgress(dt,pid,before){const p=S.plans.find(x=>x.id===pid);if(!p)return;
 const after=planPct(p,dt),pctCount=v27CompletionCount(pid);
 if(before<100&&after>=100){
  v27Milestone('plan',pid,pctCount);
  if(p.intro||p.rhythm==='every2days'){
   p.levelCompletions=(Number(p.levelCompletions)||0)+1;
   if(p.levelCompletions>=3){
    const curIdx=PROG_LEVELS.indexOf(getPlanLevel(p));
    if(curIdx>=0&&curIdx<PROG_LEVELS.length-1){
     const prevLvl=PROG_LEVELS[curIdx];
     p.level=PROG_LEVELS[curIdx+1];
     p.levelCompletions=0;
     window._v27LastAutoLevelUp={pid:p.id,from:prevLvl,to:p.level,dt};
     save();
     toast(v27s(`🎉 3× geschafft! „${p.name}“ steigt auf Stufe „${p.level}“!`,`🎉 3 completions! "${p.name}" leveled up to "${p.level}"!`));
    }else{save();}
   }else{save();}
  }
  v27Celebrate(v27s('Plan abgeschlossen: ','Workout complete: ')+p.name);
 }
}
tick=function(dt,pid,i,n){const p=S.plans.find(x=>x.id===pid),before=p?planPct(p,dt):0;const old=((S.log[dt]||{})[pid]||{})[i]||0;
 v27Tick(dt,pid,i,n);v27OnPlanProgress(dt,pid,before);
 const effectiveIt=p&&p.items[i]?effective(p.items[i],p):null;
 if(p&&S.v27.restOn&&(old<n)&&n<=effectiveIt?.sets&&planPct(p,dt)<100){tmStart(S.v27.restSeconds,'Pause',()=>{v27GoSound()})}
};
tickNext=function(dt,pid,i,max){const p=S.plans.find(x=>x.id===pid),before=p?planPct(p,dt):0;v27TickNext(dt,pid,i,max);v27OnPlanProgress(dt,pid,before);
 if(p&&S.v27.restOn&&planPct(p,dt)<100)tmStart(S.v27.restSeconds,'Pause',()=>{v27GoSound()});};
function v27GoSound(){try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(610,AC.currentTime);o.frequency.setValueAtTime(900,AC.currentTime+.12);g.gain.value=.17;o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+.3)}catch(e){}}
const v27OldTmTick=tmTick;
tmTick=function(){const was=tm?.end&&tm.end-Date.now()<=0;v27OldTmTick();if(was)v27GoSound()};
const v27TrackHabit=trackHabit;
trackHabit=function(id,done){v27TrackHabit(id,done);const h=S.habits.find(x=>x.id===id);if(h&&done){v27Milestone('habit',id,h.doneCount||0)};};
function v27SyncModalKeyboardPadding(){
 const ov=document.getElementById('v27Overlay');
 if(!ov||ov.style.display!=='flex')return;
 const ae=document.activeElement;
 const isInput=!!(ae&&ov.contains(ae)&&/^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName));
 const vvH=window.visualViewport?window.visualViewport.height:window.innerHeight;
 const diff=Math.max(0,Math.round(window.innerHeight-vvH));
 if(isInput||diff>100){
  const pad=Math.max(diff+36,isInput?Math.round(window.innerHeight*0.44):0);
  ov.style.paddingBottom=pad+'px';
  if(isInput){setTimeout(()=>{try{ae.scrollIntoView({behavior:'smooth',block:'center'});}catch(_){}},60);}
 }else{
  ov.style.paddingBottom='';
 }
}
function v27BindOverlayKeyboard(node){
 if(!node||node.dataset.kbBound)return;
 node.dataset.kbBound='1';
 node.addEventListener('focusin',()=>setTimeout(v27SyncModalKeyboardPadding,80));
 node.addEventListener('focusout',()=>setTimeout(v27SyncModalKeyboardPadding,180));
 if(window.visualViewport&&!window._v27VvBound){
  window._v27VvBound=true;
  window.visualViewport.addEventListener('resize',v27SyncModalKeyboardPadding);
 }
}
function v27Modal(html,closable=true){let node=document.getElementById('v27Overlay');if(!node){node=document.createElement('div');node.id='v27Overlay';document.body.appendChild(node)}v27BindOverlayKeyboard(node);node.innerHTML=`<div class="v27Modal">${html}${closable?`<button class="chip v27-modal-close" onclick="v27CloseModal()">✕ ${v27Text('close')}</button>`:''}</div>`;node.style.display='flex';node.style.paddingBottom='';node.scrollTop=0}
function v27CloseModal(){const n=document.getElementById('v27Overlay');if(n){n.style.display='none';n.style.paddingBottom='';}if(window._bondCheckSupporterAfterModal){window._bondCheckSupporterAfterModal=false;setTimeout(()=>window.bondMaybeShowSupporterPrompt?.(),380);}}
function v27ConfigureChallenge(){const c=S.v27.challenge;v27Modal(`<h2>${v27s('Liegestütz-Challenge','Push-up challenge')}</h2><label>${v27s('Ziel Wiederholungen','Target repetitions')}<input id="v27Goal" type="number" min="5" max="500" value="${c?.goal||50}"></label><label>${v27Text('level')}<select id="v27Level">${[0,1,2].map(i=>`<option value="${i}" ${c?.level===i?'selected':''}>${[v27s('Anfänger','Beginner'),v27s('Fortgeschritten','Intermediate'),v27s('Intensiv','Intense')][i]}</option>`).join('')}</select></label><p class="mu">${v27s('Schrittweise um +2 / +4 / +6 Wiederholungen steigern, je nach Startlevel.','Progress by +2 / +4 / +6 reps based on level.')}</p><button class="b" onclick="v27SaveChallenge()">${v27Text('save')}</button>`)}
function v27SaveChallenge(){const goal=+document.getElementById('v27Goal')?.value,level=+document.getElementById('v27Level')?.value||0;if(!Number.isInteger(goal)||goal<5||goal>500)return toast('Ziel: 5–500');S.v27.challenge={goal,level,best:S.v27.challenge?.best||0};v27Save();v27CloseModal();render()}
function v27DeleteChallenge(){if(!confirm(v27s('Challenge entfernen?','Delete challenge?')))return;S.v27.challenge=null;v27Save();render()}
function v27Counter(){const c=S.v27.challenge;if(!c)return;let left=v27ChallengeGoal();v27Modal(`<h2>${v27s('Tippe pro Liegestütz einmal','Tap once per push-up')}</h2><button class="v27Counter" id="v27CountButton" onclick="v27CountTap()">${left}</button><button style="margin-top:18px" class="chip" onclick="v27CloseModal()">${v27s('Schließen','Close')}</button>`,false);document.getElementById('v27CountButton').dataset.left=left;document.getElementById('v27CountButton').dataset.total=left}
function v27CountTap(){const btn=document.getElementById('v27CountButton');let left=+btn.dataset.left-1;if(left<0)return;btn.dataset.left=left;btn.textContent=left;if(left===0){const c=S.v27.challenge,n=+btn.dataset.total;c.best=Math.max(c.best||0,n);S.v27.challengeEvents.push({at:new Date().toISOString(),count:n});if(n>=c.goal){S.v27.badges.push({key:'challenge:'+Date.now(),at:new Date().toISOString(),name:'🏆 Push-up Challenge'})}v27Save();v27Celebrate(v27s('Liegestütze geschafft: ','Push-ups completed: ')+n);}}
// Preserve the original history and append the new ordering: activities, weight, finance collapsible.
const v27OriginalHistory=_hist;
vHist=function(){const old=v27OriginalHistory();const weights=`<div class="c" data-card="dash_weight" data-label="Gewichtsverlauf"><h3>${v27Text('weightHistory')}</h3>${weightChart()}<div style="max-height:160px;overflow:auto">${S.weights.slice().reverse().map(w=>`<div class="settingsRow">${esc(w.date.slice(0,10))} · <b>${(+w.kg).toFixed(1)} kg</b></div>`).join('')}</div><p class="mu">${v27s('BMI ist ein Richtwert; Muskelmasse wird nicht berücksichtigt.','BMI is only a rough estimate and does not account for muscle mass.')}</p></div>`;
 const finOpen = (typeof remainingMoney === 'function' && typeof money === 'function') ? money(remainingMoney()) : '0,00 €';
 const finInner = typeof window.financeHistoryInner === 'function' ? window.financeHistoryInner() : financeHistory();
 const finance = S.financeEnabled ? `<div class="c" data-card="dash_finance" data-label="Make me feel it"><details><summary><b>€ Make me feel it · ${finOpen} offen</b></summary><div style="margin-top:10px">${finInner}</div></details></div>` : '';
 const challenge=S.v27.challenge?`<div class="c" data-card="dash_challenge" data-label="Challenge-Verlauf"><h3>💪 Challenge · ${v27Text('history')}</h3>${S.v27.challengeEvents.slice(-30).reverse().map(x=>`<div class="settingsRow">${new Date(x.at).toLocaleString(S.lang==='en'?'en-GB':'de-AT')} · ${x.count}×</div>`).join('')}</div>`:'';
 const milestones=S.v27.badges.length?`<div class="c" data-card="dash_milestones" data-label="Erfolge"><h3>🏆 ${v27s('Erfolge','Achievements')}</h3>${S.v27.badges.map(x=>`<span class="chip" style="display:inline-block;margin:3px">${esc(x.name)}</span>`).join('')}</div>`:'';
 return old+activityHistory()+weights+challenge+milestones+finance;
};
window.v3RenderPauseTimerSettingsHtml=function(){
 return `
  <h4 style="margin:0 0 6px">⏳ ${v27s('Pause-Timer · Automatische Satzpause','Rest timer · Automatic set rest')}</h4>
  <label class="settingsRow"><input type="checkbox" ${S.v27.restOn?'checked':''} onchange="S.v27.restOn=this.checked;v27Save()"> ${v27s('Automatische Pause nach Satz/Übung','Automatic rest after set/exercise')}</label>
  <div class="r" style="gap:6px;margin:8px 0">
   ${[30,45,60,90].map(sec=>`<button type="button" class="chip ${Number(S.v27.restSeconds)===sec?'on':''}" onclick="S.v27.restSeconds=${sec};v27Save();render()">${sec} s</button>`).join('')}
  </div>
  <label class="mu">${v27s('Eigene Pausendauer in Sekunden','Custom rest length in seconds')}<input type="number" min="5" max="300" value="${S.v27.restSeconds}" onchange="S.v27.restSeconds=Math.max(5,Math.min(300,+this.value||45));v27Save()"></label>`;
};
// Push-Up Goal Plan (6 weeks, 18 sessions) & Pause-Timer at bottom of Pläne tab.
window.v27PushupPreviewString=function(g){
 if(typeof pushupTargetsForSession==='function'){
  const s1=pushupTargetsForSession(1,g).repsPerSet.join('-');
  const s7=pushupTargetsForSession(7,g).repsPerSet.join('-');
  return `6 Wochen (3×/Woche · 18 Einheiten): Start mit <b>${s1}</b> → Woche 3: <b>${s7}</b> → Finaltag: <b>1×${g} am Stück</b>.`;
 }
 return `6 Wochen (3×/Woche · 18 Einheiten): Start mit Welle → Finaltag: <b>1×${g} am Stück</b>.`;
};
window.v27UpdatePushupPreview=function(lvl){
 const goals=(typeof PUSHUP_GOALS!=='undefined')?PUSHUP_GOALS:{'Anfänger':20,'Amateur':30,'Fortgeschritten':40,'Intensiv':50,'Intensiv L2':65,'Intensiv L3':80,'Intensiv L4':100};
 const g=goals[lvl]||50;
 const el=document.getElementById('v27PushupPreviewTxt');
 if(el)el.innerHTML=v27PushupPreviewString(g);
};
window.v27AddPushupPlan=function(){
 const lvl=document.getElementById('v27PushupGoalLvl')?.value||'Intensiv';
 const goals=(typeof PUSHUP_GOALS!=='undefined')?PUSHUP_GOALS:{'Anfänger':20,'Amateur':30,'Fortgeschritten':40,'Intensiv':50,'Intensiv L2':65,'Intensiv L3':80,'Intensiv L4':100};
 const g=goals[lvl]||50;
 const existing=S.plans.find(p=>p.challengeType==='pushup');
 if(existing){existing.level=lvl;existing.days=[];existing.pw=3;save();render();toast(`💪 Ziel auf ${g} Liegestütze am Stück angepasst`);return;}
 S.plans.push({
  id:'p'+Date.now(),
  name:'Liegestütz-Zielplan',
  days:[],
  pw:3,
  level:lvl,
  challengeType:'pushup',
  items:[{ex:'e4',sets:5,reps:Math.max(3,Math.round(g*0.16)),kg:0}]
 });
 save();
 render();
 toast(`💪 Liegestütz-Zielplan (Ziel: ${g} am Stück) angelegt!`);
};
function v27MigratePushupPlan(){
 let changed=false;
 (S.plans||[]).forEach(p=>{
  if(p&&p.challengeType==='pushup'&&Array.isArray(p.days)&&p.days.length===3&&p.days[0]===0&&p.days[1]===2&&p.days[2]===4){
   p.days=[];p.pw=3;changed=true;
  }
 });
 if(changed)save();
}
v27MigratePushupPlan();
const v27Plans=vPlans;
vPlans=function(){
 v27MigratePushupPlan();
 const existing=S.plans.find(p=>p.challengeType==='pushup');
 const goals=(typeof PUSHUP_GOALS!=='undefined')?PUSHUP_GOALS:{'Anfänger':20,'Amateur':30,'Fortgeschritten':40,'Intensiv':50,'Intensiv L2':65,'Intensiv L3':80,'Intensiv L4':100};
 const curLvl=existing?getPlanLevel(existing):(window._v27PushupLvl||'Intensiv');
 const curGoal=goals[curLvl]||50;
 const st=existing&&typeof window.v3GetPushupPlanStatus==='function'?window.v3GetPushupPlanStatus(existing):null;
 const pushupCard=existing&&st?`
  <div class="c">
   <h3>💪 Liegestütz-Zielplan <span class="bond-count-pill">6 Wochen</span></h3>
   <p class="mu" style="margin:4px 0 8px">Aktuelles Ziel: <b>${st.goal} am Stück</b> · ${st.isFinalTest?'🏆 Finaltag (Einheit 18/18)':`Einheit ${st.sessionNum}/18 (Woche ${st.weekNum})`}</p>
   <div class="r" style="gap:8px;align-items:center;flex-wrap:wrap">
    <select style="flex:1;max-width:210px" onchange="setPlanLevel('${esc(existing.id)}',this.value)">${Object.keys(goals).map(l=>`<option value="${l}" ${curLvl===l?'selected':''}>${l} · ${goals[l]} am Stück</option>`).join('')}</select>
    <button type="button" class="b" onclick="if(typeof v3OpenPlayer==='function')v3OpenPlayer('${esc(existing.id)}');else go('today')">▶ Training starten</button>
    <button type="button" class="b g" onclick="go('today')">▶ Auf Home öffnen</button>
   </div>
  </div>`:`
  <div class="c">
   <h3>💪 Liegestütz-Zielplan <span class="bond-count-pill">6 Wochen</span></h3>
   <p class="mu" style="margin:4px 0 8px">Wähle dein Ziel für Liegestütze am Stück. Der Trainingsplan steigert Sätze &amp; Wiederholungen über 18 Einheiten bis zum Finaltag.</p>
   <select id="v27PushupGoalLvl" onchange="window._v27PushupLvl=this.value;v27UpdatePushupPreview(this.value)">
    ${Object.keys(goals).map(l=>`<option value="${l}" ${curLvl===l?'selected':''}>${l} · Ziel: ${goals[l]} am Stück</option>`).join('')}
   </select>
   <div id="v27PushupPreviewTxt" class="mu" style="font-size:12px;margin:8px 0">${v27PushupPreviewString(curGoal)}</div>
   <button type="button" class="b" onclick="v27AddPushupPlan()">+ Als 6-Wochen-Trainingsplan übernehmen</button>
  </div>`;
 const ageFitCard=(typeof window.v3RenderAgeFitPlanCard==='function')?window.v3RenderAgeFitPlanCard():'';
 const weightLossCard=(typeof window.v3RenderWeightLossPlanCard==='function')?window.v3RenderWeightLossPlanCard():'';
 const runPlanCard=(typeof window.v3OutdoorRenderRunPlanCard==='function')?window.v3OutdoorRenderRunPlanCard():'';
 const goalsSection=`
  <div class="c" style="margin-top:14px">
   <details ${window._bondPlansOpen?.goals?'open':''} ontoggle="window._bondPlansOpen=window._bondPlansOpen||{};window._bondPlansOpen.goals=this.open">
    <summary style="font-weight:700;cursor:pointer;line-height:1.35">🎯 ${v27s('Ziel- & Spezialprogramme','Goal & special programs')}<div class="mu" style="font-weight:400;font-size:12px;margin-top:3px">${v27s('Geführte Aufbauprogramme für konkrete Ziele: Fit für dein Alter, Abnehmen, 6-Wochen-Liegestütze & Lauf-/Rad-Pläne.','Guided goal programs: Fit for your age, Weight loss, 6-week push-ups & Running/Cycling plans.')}</div></summary>
    <div style="margin-top:10px">${ageFitCard}${weightLossCard}${pushupCard}${runPlanCard}</div>
   </details>
  </div>`;
 return v27Plans()+goalsSection;
};
const v27RenderFinal=render;
render=function(){v27RenderFinal();document.title='BOND';if(tab==='set')document.querySelectorAll('#app details').forEach(x=>x.classList.add('v27Details'))};
// Native widget queue consumes actual events. Existing legacy event map remains valid.
function v27WidgetSync(){try{window.AndroidBridge?.sync?.(JSON.stringify({habits:S.habits,plans:S.plans,palette:S.palette,theme:S.mode}))}catch(e){}}
const v27SavedSync=syncWidgets;
syncWidgets=function(){v27SavedSync();v27WidgetSync()};
function v27ResumeWidgets(){try{importWidgetEvents()}catch(e){console.warn(e)}}
window.addEventListener('focus',()=>{v27ResumeWidgets();v27WidgetSync();v27ScheduleNotifications()});
setTimeout(()=>{v27WidgetSync();v27ResumeWidgets();v27ScheduleNotifications();if(!S.v27.onboarded)v27Welcome();render()},160);
v27Save();render();
