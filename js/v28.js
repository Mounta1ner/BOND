/* Mein Training 2.8: additive fixes; legacy storage key and catalog IDs unchanged. */
(function(){
 'use strict';
 S.exerciseHistory=Array.isArray(S.exerciseHistory)?S.exerciseHistory:[];
 const previousApplyTheme=applyTheme;
 applyTheme=function(){previousApplyTheme();
 const unlocked=typeof window.isBondSupporterUnlocked==='function'?window.isBondSupporterUnlocked():!!S.supporterUnlocked;
 const rawPal=['petrol','gold','orange','pearl','slate'].includes(S.palette)?S.palette:'petrol';
 const palette=(rawPal==='slate'&&!unlocked)?'petrol':rawPal;
 const icon='./assets/icon-'+palette+'-32.png';
 const appIcon='./assets/icon-'+palette+'-192.png';
 const logo=document.getElementById('v28HeaderLogo');if(logo)logo.src=appIcon;
 const favicon=document.querySelector('link[rel="icon"]');if(favicon)favicon.href=icon;
 const touchIcon=document.querySelector('link[rel="apple-touch-icon"]');if(touchIcon)touchIcon.href=appIcon;
 const isDark=S.mode==='dark'||(S.mode!=='light'&&typeof window.matchMedia==='function'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
 const bgHex=isDark?({petrol:'#10151c',gold:'#000000',orange:'#15110e',pearl:'#000000',slate:'#0b0f17'}[palette]):({petrol:'#f6f7f9',gold:'#fffefa',orange:'#fffaf6',pearl:'#f5f2eb',slate:'#f2f4f8'}[palette]);
 const metaTc=document.querySelector('meta[name="theme-color"]');if(metaTc&&bgHex)metaTc.setAttribute('content',bgHex);
 const metaSb=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(metaSb)metaSb.setAttribute('content',isDark?'black-translucent':'default');
 try{window.AndroidBridge?.setSystemBars?.(!isDark,bgHex);}catch(_){}
 try{window.AndroidBridge?.sync?.(JSON.stringify({palette,supporterUnlocked:unlocked}));}catch(_){}
 try{window.v3FocusGuardSyncTheme?.();}catch(_){}
 };
 applyTheme();
 if(typeof window.matchMedia==='function'){try{window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(!S.mode||S.mode==='auto')applyTheme();});}catch(_){}}
 if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',()=>applyTheme(),{once:true});}
 const originalSettings=vSet;
 vSet=function(){let html=originalSettings();if(!html.includes('financeEnabled')&&!html.includes('toggleFinance(this.checked)'))html+=financeSettings();return html;};
 const originalHistory=vHist;
 vHist=function(){const html=originalHistory();const list=S.exerciseHistory.slice(-60).reverse();const rows=list.map(e=>{const val=e.unit==='seconds'&&Number(e.seconds)>0?`${Number(e.seconds)} Sek.`:Number(e.reps)>0?`${Number(e.reps)}×`:'✓';return `<div class="settingsRow" style="font-size:13px"><span style="flex:1">${esc(new Date(e.at).toLocaleString(S.lang==='en'?'en-GB':'de-AT'))} · <b>${esc(e.name)}</b></span><span class="mu">${val}</span></div>`;}).join('');return html+`<div class="c" data-card="dash_exercises" data-label="Absolvierte Einzelübungen"><h3>🏋️ Absolvierte Einzelübungen <span class="bond-count-pill">${S.exerciseHistory.length}</span></h3><div style="margin-top:6px;max-height:260px;overflow:auto">${rows||`<p class="mu" style="margin:4px 0 0;font-size:13px">${S.lang==='en'?'No single exercises logged yet.':'Noch keine Einzelübungen erfasst.'}</p>`}</div></div>`;};
 window.v28TrackExercise=function(id,reps=1){const e=ex(id);if(!e)return;const n=Math.max(1,Math.min(999,Math.round(Number(reps)||1)));S.exerciseHistory.push({id:e.id,name:e.n,reps:n,at:new Date().toISOString()});save();try{navigator.vibrate?.(70)}catch(_){}toast('✓ '+e.n+' erfasst');render();};
   window.v28StartExercise=function(id,reps){const e=ex(id);if(!e)return;const n=Math.max(1,Math.min(999,Math.round(Number(reps)||10)));v27Modal(`<h2>${esc(e.n)}</h2><p>Tippe einmal pro Wiederholung.</p><button class="v27Counter" id="v28Counter" data-id="${esc(e.id)}" data-total="${n}" data-left="${n}" onclick="v28TapExercise()">${n}</button>${typeof window.v3InlineBpmToolbarHtml==='function'&&typeof window.v3IsPaceBpmExercise==='function'&&window.v3IsPaceBpmExercise(e)?window.v3InlineBpmToolbarHtml(e.id):''}<button class="chip v27-modal-close" onclick="v27CloseModal()">Schließen</button>`,false);};
 window.v28TapExercise=function(){const b=document.getElementById('v28Counter');if(!b)return;const n=Math.max(0,Number(b.dataset.left)-1);b.dataset.left=n;b.textContent=n;if(!n){const id=b.dataset.id,total=Number(b.dataset.total);v27CloseModal();v28TrackExercise(id,total);}};
 // Display Make Me Feel It even if v27 rebuilt settings from selected legacy sections.
 // The original FAQ already renders HTML; do not append an array to it.
 const previousFAQ=v27FAQ;
 v27FAQ=function(){
  const html=previousFAQ();
  const detail=v27s('Die Basiswerte bleiben unverändert. Pro Stufe steigen Wiederholungen um 8 %, zeitbasierte Werte um 12 %. Alle zwei Stufen kommt ein Satz hinzu, maximal sechs Sätze. Die Werte werden gerundet.','Base values remain unchanged. Reps increase by 8% per level, time values by 12%. One set is added every two levels, capped at six; values are rounded.');
  return html.replace(/(<summary>Wie funktioniert die Intensität\?<\/summary>\s*<p>)[\s\S]*?(<\/p>)/,(_,start,end)=>start+detail+end).replace(/(<summary>How do intensity levels work\?<\/summary>\s*<p>)[\s\S]*?(<\/p>)/,(_,start,end)=>start+detail+end);
 };
 window.v28StartPlanSet=function(id,reps,day,planId,index){
  const e=ex(id);if(!e)return;
  const n=Math.max(1,Math.min(999,Math.round(Number(reps)||1)));
  v27Modal(`<h2>${esc(e.n)}</h2><p>Satz: Tippe einmal je Wiederholung.</p><button class="v27Counter" id="v28Counter" data-id="${esc(e.id)}" data-total="${n}" data-left="${n}" onclick="v28TapExercise()">${n}</button>${typeof window.v3InlineBpmToolbarHtml==='function'&&typeof window.v3IsPaceBpmExercise==='function'&&window.v3IsPaceBpmExercise(e)?window.v3InlineBpmToolbarHtml(e.id):''}<button class="chip v27-modal-close" onclick="v27CloseModal()">Schließen</button>`,false);
  const b=document.getElementById('v28Counter');b.dataset.day=day;b.dataset.plan=planId;b.dataset.index=index;
 };
 const oldTap=window.v28TapExercise;
 window.v28TapExercise=function(){const b=document.getElementById('v28Counter');if(!b)return;
  const day=b.dataset.day,plan=b.dataset.plan,index=b.dataset.index;
  if(!plan){oldTap();return;}
  const n=Math.max(0,Number(b.dataset.left)-1);b.dataset.left=n;b.textContent=n;
  if(n===0){const id=b.dataset.id,total=Number(b.dataset.total);v27CloseModal();
   S.exerciseHistory.push({id,name:ex(id)?.n||id,reps:total,at:new Date().toISOString(),planId:plan});
   save();tickNext(day,plan,Number(index),Math.max(1,effective(S.plans.find(p=>p.id===plan).items[Number(index)],S.plans.find(p=>p.id===plan)).sets));
   toast('✓ Satz abgeschlossen');try{navigator.vibrate?.(90)}catch(_){}
  }
 };
 window.v28PushStart=function(){const sets=v28PushPlan();if(!sets)return toast('Bitte zuerst Challenge-Ziel festlegen');
  S.v28Push.index=0;save();v28PushNext();
 };
 window.v28PushNext=function(){const sets=v28PushPlan();if(!sets)return;const i=S.v28Push.index||0;
  if(i>=sets.length){S.v28Push.completed++;S.v28Push.events.push({at:new Date().toISOString(),sets});save();v27CloseModal();toast('✓ Trainingseinheit abgeschlossen');render();return;}
  const n=sets[i];v27Modal(`<h2>Liegestütze · Satz ${i+1}/${sets.length}</h2><p>Tippe jede Wiederholung an. Zwischen den Sätzen ausreichend pausieren.</p><button class="v27Counter" id="v28PushCounter" data-left="${n}" onclick="v28PushTap()">${n}</button><button class="chip v27-modal-close" onclick="v27CloseModal()">Training unterbrechen</button>`,false);
 };
 window.v28PushTap=function(){const b=document.getElementById('v28PushCounter');if(!b)return;const n=Math.max(0,Number(b.dataset.left)-1);b.dataset.left=n;b.textContent=n;
  if(n===0){S.v28Push.index++;save();v28PushNext();}
 };
 const oldPlans=vPlans;
vPlans=function(){const html=oldPlans();const sets=(typeof v28PushPlan==='function')?v28PushPlan():null;return html+(sets?`<div class="c"><h3>Liegestütz-Trainingsplan</h3><p>5 Sätze: ${sets.join(' / ')} Wiederholungen. Steigerung nach je 3 abgeschlossenen Einheiten.</p><button class="b" onclick="v28PushStart()">▶ Training starten</button><p class="mu">Pausen nach Bedarf; bei Überlastung abbrechen.</p></div>`:'');};
})();