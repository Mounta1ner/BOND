/* BOND · Interaktive Live-Touren (ohne statische Screenshots)
 * - 60-Sek.-Kurz-Überblick optional direkt beim ersten Start („Los geht’s“)
 * - 6 thematische Spezial-Touren gesondert eingeklappt in Einstellungen → FAQ
 * - Einmaliger, wegklickbarer Tour-Hinweis beim ersten Besuch von Outdoor
 * - Komplette Zweisprachigkeit (de / en) ohne unnötige Klammern
 */
(function () {
  'use strict';

  let activeTour = null; // { id, idx }
  let highlightedEl = null;

  function isEn() {
    return typeof S === 'object' && S && S.lang === 'en';
  }

  function tx(de, en) {
    return isEn() ? en : de;
  }

  function safeEsc(v) {
    return typeof esc === 'function' ? esc(v == null ? '' : String(v)) : String(v == null ? '' : v);
  }

  function ensureTourState() {
    if (typeof S !== 'object' || !S) return;
    S.ui = S.ui || {};
    if (!S.ui.toursSeen || typeof S.ui.toursSeen !== 'object') S.ui.toursSeen = {};
  }

  function injectCss() {
    if (document.getElementById('bond-tour-css')) return;
    const st = document.createElement('style');
    st.id = 'bond-tour-css';
    st.textContent = `
      .bond-tour-spotlight {
        outline: 2.5px solid var(--ac) !important;
        outline-offset: 4px;
        border-radius: 14px;
        box-shadow: 0 0 0 6px color-mix(in srgb, var(--ac) 22%, transparent) !important;
        position: relative;
        z-index: 10018;
        transition: box-shadow .22s ease, outline-color .22s ease;
      }
      #v3TourOverlay {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 10020;
        padding: 12px 14px calc(14px + max(env(safe-area-inset-bottom, 0px), var(--safe-area-inset-bottom, 0px)));
        pointer-events: none;
        display: flex;
        justify-content: center;
      }
      .bond-tour-card {
        pointer-events: auto;
        width: 100%;
        max-width: 480px;
        background: var(--card);
        color: var(--tx);
        border: 1.5px solid var(--ac);
        border-radius: 18px;
        padding: 14px 15px;
        box-shadow: 0 14px 40px rgba(0, 0, 0, .34);
      }
      .bond-tour-progress {
        height: 4px;
        border-radius: 999px;
        background: var(--bd);
        overflow: hidden;
        margin: 8px 0 10px;
      }
      .bond-tour-progress > i {
        display: block;
        height: 100%;
        background: var(--ac);
        transition: width .2s ease;
      }
    `;
    document.head.appendChild(st);
  }

  function clearSpotlight() {
    if (highlightedEl) {
      highlightedEl.classList.remove('bond-tour-spotlight');
      highlightedEl = null;
    }
    document.querySelectorAll('.bond-tour-spotlight').forEach(el => el.classList.remove('bond-tour-spotlight'));
  }

  function navigateForStep(step) {
    if (!step) return;
    if (step.setup) {
      try { step.setup(); } catch (_) {}
    }
    if (step.tab && typeof go === 'function') {
      go(step.tab);
    } else if (typeof render === 'function') {
      render();
    }
  }

  const TOURS = [
    {
      id: 'start',
      icon: '🌟',
      titleDe: 'Schnell-Überblick · 60 Sek.',
      titleEn: 'Quick Overview · 60 sec',
      descDe: 'Alle wichtigen Highlights von BOND in 7 kurzen Schritten',
      descEn: 'All major BOND highlights in 7 short steps',
      steps: [
        {
          tab: 'today',
          selector: '[data-card="home_mod_pulse"]',
          titleDe: 'Home, Aktivitäten & Schritte',
          titleEn: 'Home, activities & steps',
          bodyDe: 'Hier findest du „Jeder Schritt zählt“, deine täglichen Aktivitäten & Routinen sowie den optionalen Schrittzähler. Über „Anpassen“ ganz unten ordnest du Home und genauso das Dashboard frei.',
          bodyEn: 'See “Every step counts”, daily activities & routines, and the optional step counter. Use “Customize” at the bottom to reorder Home and Dashboard freely.'
        },
        {
          tab: 'plans',
          setup: () => { S.ui = S.ui || {}; S.ui.planDomain = 'body'; },
          selector: '#app h2',
          titleDe: 'Trainingspläne, Sprache & Übungseditor',
          titleEn: 'Workout plans, voice & editor',
          bodyDe: 'Wähle kuratierte Pläne oder baue eigene mit 7 Leistungsstufen samt Steigerungs-Vorschlag. Im Player steuerst du per Sprachbefehl („Weiter“, „Pause“) und BPM-Takt; eigene Übungen samt Foto/Skizze erstellst du im Body-Katalog oder im Übungskatalog Studio.',
          bodyEn: 'Pick curated plans or build your own across 7 levels with smart upgrades. Control the player with voice (“Next”, “Pause”) and BPM pacing; create custom exercises with photos or sketches in Body or Exercise Studio.'
        },
        {
          tab: 'lib',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'body';
            if (typeof cat !== 'undefined') cat = 'Outdoor';
          },
          selector: '#app h3',
          titleDe: 'Outdoor GPS · Ghost, Intervall & Laufplan',
          titleEn: 'Outdoor GPS · Ghost, Intervals & Plan',
          bodyDe: 'Tritt gegen den Ghost-Pacer oder deine Zielzeit an, nutze Intervalltraining mit BPM-Beat im Hintergrund und erstelle einen Lauf- oder Radplan mit konkretem Zieldatum und Zielzeit.',
          bodyEn: 'Race Ghost Pacer or your target time, run intervals with a background BPM beat, and build a Running or Cycling plan with a concrete target date and goal time.'
        },
        {
          tab: 'mind',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'mind';
            if (typeof cat !== 'undefined') cat = 'Alle';
          },
          selector: '#app h2',
          titleDe: 'Mind · Einstiegstest, Quick-Check & Denkfehler',
          titleEn: 'Mind · Driver test, Quick-Check & traps',
          bodyDe: 'Starte mit dem Einstiegs-Test oder dem Situations-Quick-Check. Entschärfe Denkfehler mit Praxis-Drills, nutze 2-Min.-Tapping, Atmen und die 11 Kognitiv-Übungen für deinen Alltag.',
          bodyEn: 'Start with the driver test or Quick-Check. Reframe thinking traps with practical drills, plus 2-min tapping, breathing resets, and 11 cognitive drills.'
        },
        {
          tab: 'hist',
          selector: '#app h2',
          titleDe: 'Dashboard & Verlauf',
          titleEn: 'Dashboard & history',
          bodyDe: 'Verfolge Serien, Kraft- & Trainingsentwicklung, Schritte über 14 Tage/Wochen/Monate, Outdoor, Kognitiv-Profil und Bildschirmzeit-Awards übersichtlich an einem Ort.',
          bodyEn: 'Track streaks, strength & workout progress, 14-day/week/month steps, Outdoor, Cognitive profile, and Screen Time awards all in one place.'
        },
        {
          tab: 'set',
          setup: () => {
            window._bondSettingsOpen = window._bondSettingsOpen || {};
            window._bondSettingsOpen.focusGuard = true;
          },
          selector: '[data-settings-key="focusGuard"]',
          titleDe: 'Bildschirmzeit & Sperre',
          titleEn: 'Screen Time & App Lock',
          bodyDe: 'Optional & nur aktiv, wenn eingeschaltet: Limitiere App-Gruppen mit Reset um 04:00 Uhr. Entschärfe Sperren per kurzer Body-, Mind- oder Kognitiv-Übung, optional mit PIN oder superschwerem Hardcore-Modus.',
          bodyEn: 'Optional and only runs once enabled: cap app groups with a 04:00 AM reset. Unlock via a short Body, Mind, or Cognitive drill, optional PIN, or strict Hardcore Mode.'
        },
        {
          tab: 'ich',
          selector: '#app h2',
          titleDe: 'Ich-Profil, Make me feel it, Widgets & Backup',
          titleEn: 'Me profile, Make me feel it, Widgets & Backup',
          bodyDe: 'Hinterlege Alter, Größe & Gewicht im Ich-Tab. In den Einstellungen findest du Make me feel it, native Android-Widgets für Body, Mind & Bildschirmzeit sowie dein Komplett-Backup zum Mitnehmen.',
          bodyEn: 'Save age, height & weight in Me. In Settings you’ll find Make me feel it, native Android widgets for Body, Mind & Screen Time, plus portable full backups.'
        }
      ],
      doneActionLabelDe: 'Outdoor-Tour starten',
      doneActionLabelEn: 'Start Outdoor tour',
      doneAction: () => window.v3TourStart('outdoor')
    },
    {
      id: 'home_dash',
      icon: '🏠',
      titleDe: 'Home, Aktivitäten, Dashboard & Widgets',
      titleEn: 'Home, activities, Dashboard & Widgets',
      descDe: 'Kacheln sortieren, Routinen, Schrittzähler & Widgets nutzen',
      descEn: 'Reorder cards, routines, steps & native Android widgets',
      steps: [
        {
          tab: 'today',
          selector: '[data-card="home_mod_pulse"]',
          titleDe: 'Jeder Schritt zählt',
          titleEn: 'Every step counts',
          bodyDe: 'Dein täglicher Kompass für Body, Mind & Routinen. Kurze 1–4-Min.-Happen halten deine Woche auch an vollen Tagen lebendig.',
          bodyEn: 'Your daily compass for Body, Mind & routines. Quick 1–4 min bites keep your week alive even on busy days.'
        },
        {
          tab: 'today',
          selector: '[data-card="home_habits"]',
          titleDe: 'Aktivitäten & Routinen',
          titleEn: 'Activities & routines',
          bodyDe: 'Hake tägliche oder wöchentliche Gewohnheiten direkt auf Home ab — etwa Wasser trinken, Spaziergang oder Dehnen. Verwalten und Bearbeiten geht zentral in den Einstellungen.',
          bodyEn: 'Check off daily or weekly habits right on Home — like water, walks, or stretching. Edit or manage them centrally in Settings.'
        },
        {
          tab: 'today',
          selector: '[data-card="home_mod_steps"], .bl-toggle-btn',
          titleDe: 'Schrittzähler & Home anpassen',
          titleEn: 'Step counter & customize Home',
          bodyDe: 'Der optionale Schrittzähler nutzt Androids Hardware-Sensor und GPS-Schrittlänge. Ganz unten auf Home sortierst oder blendest du jede Kachel per „Anpassen“ frei aus.',
          bodyEn: 'The optional step counter uses Android’s hardware sensor and GPS stride length. Tap “Customize” at the bottom to reorder or hide any card.'
        },
        {
          tab: 'hist',
          selector: '.bl-toggle-btn',
          titleDe: 'Dashboard & Grafiken',
          titleEn: 'Dashboard & charts',
          bodyDe: 'Alle Auswertungen für Training, Schritte über 14 Tage/Wochen/Monate, Outdoor, Kognitiv, Aktivitäten und Bildschirmzeit — genauso frei anpassbar über „Anpassen“.',
          bodyEn: 'Charts for workouts, 14-day/week/month steps, Outdoor, Cognitive, activities, and Screen Time — equally customizable with “Customize”.'
        },
        {
          tab: 'set',
          setup: () => {
            window._bondSettingsOpen = window._bondSettingsOpen || {};
            window._bondSettingsOpen.widgets = true;
          },
          selector: '[data-settings-key="widgets"]',
          titleDe: 'Native Android-Widgets',
          titleEn: 'Native Android widgets',
          bodyDe: 'Füge dir auf dem Homescreen Widgets für Body 4×2, Mind 4×2 mit Impuls-Wechsel & direkter Notiz, Aktivität 1×1 und den Bildschirmzeit-Streak 2×1 hinzu.',
          bodyEn: 'Add Home screen widgets for Body 4×2, Mind 4×2 with cycling prompts & quick notes, Activity 1×1, and Screen Time Streak 2×1.'
        }
      ],
      doneActionLabelDe: 'Zum Dashboard',
      doneActionLabelEn: 'Open Dashboard',
      doneAction: () => { if (typeof go === 'function') go('hist'); }
    },
    {
      id: 'plans_body',
      icon: '🏋️',
      titleDe: 'Pläne, Editor, Stufen & Sprache',
      titleEn: 'Plans, editor, levels & voice',
      descDe: 'Kuratierte Pläne, Übungseditor, Steigerungen & Sprachbefehle',
      descEn: 'Curated plans, exercise editor, upgrades & voice commands',
      steps: [
        {
          tab: 'plans',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.planDomain = 'body';
            window._bondPlansOpen = window._bondPlansOpen || {};
            window._bondPlansOpen.goals = true;
          },
          selector: 'details[ontoggle*="goals"]',
          titleDe: 'Kuratierte Pläne & Zielprogramme',
          titleEn: 'Curated plans & goal programs',
          bodyDe: 'Hier liegen fertige Aufbaupläne wie Fit für dein Alter, Abnehmen, 6-Wochen-Liegestütze und Lauf- oder Radpläne. Du kannst sie mit einem Tipp übernehmen und flexibel planen.',
          bodyEn: 'Pick ready-made programs like Fit for your age, Weight loss, 6-week push-ups, and Running/Cycling plans with one tap.'
        },
        {
          tab: 'lib',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'body';
            if (typeof cat !== 'undefined') cat = 'Alle';
          },
          selector: '#app input',
          titleDe: 'Einzel- & Halte-Übungen ergänzen',
          titleEn: 'Add single & hold exercises',
          bodyDe: 'Suche nach Übungen, Beschwerden oder Halte-Positionen wie Unterarmstütz. Öffne eine Übung und füge sie mit „+ Zu Plan“ in jeden Plan ein — Halte-Übungen starten automatisch mit Timer.',
          bodyEn: 'Search exercises or hold positions like plank. Open any entry and tap “+ To plan” — hold exercises automatically run with a countdown timer.'
        },
        {
          tab: 'lib',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'body';
            if (typeof cat !== 'undefined') cat = 'Alle';
          },
          selector: 'button[onclick*="cf=!cf"]',
          titleDe: 'Übungseditor & Übungskatalog Studio',
          titleEn: 'Exercise editor & Catalog Studio',
          bodyDe: 'Lege hier eigene Übungen samt Foto oder Skizze an. Für größere Anpassungen am gesamten Katalog gibt es zusätzlich das Übungskatalog Studio in den Einstellungen.',
          bodyEn: 'Create custom exercises with photos or sketches here. For broader catalog edits, open Exercise Catalog Studio in Settings.'
        },
        {
          tab: 'plans',
          setup: () => { S.ui = S.ui || {}; S.ui.planDomain = 'body'; },
          selector: '#app h2',
          titleDe: '7 Leistungsstufen & Steigerungs-Vorschlag',
          titleEn: '7 intensity levels & smart upgrades',
          bodyDe: 'Jeder Plan skaliert automatisch über 7 Stufen von Anfänger bis Intensiv L4. Nach Abschluss gibst du kurz an, wie es sich angefühlt hat — nach mehreren runden Einheiten schlägt BOND automatisch die nächste Stufe vor.',
          bodyEn: 'Every plan scales cleanly across 7 levels from Beginner to Intense L4. Rate how each session felt — after steady completions, BOND suggests moving up automatically.'
        },
        {
          tab: 'set',
          setup: () => {
            window._bondSettingsOpen = window._bondSettingsOpen || {};
            window._bondSettingsOpen.training = true;
          },
          selector: '[data-settings-key="training"]',
          titleDe: 'BPM-Takt & Sprachbefehle',
          titleEn: 'BPM beat & voice commands',
          bodyDe: 'Steuere den Workout-Player freihändig per Sprachbefehl mit „Weiter“, „Pause“ und „Start“. Zusätzlich stellst du hier Pausentimer und den globalen BPM-Taktgeber mit 4 Sound-Stilen ein.',
          bodyEn: 'Control the workout player hands-free with voice commands like “Next”, “Pause”, and “Start”. Configure rest timers and the global BPM beat with 4 sound styles right here.'
        }
      ],
      doneActionLabelDe: 'Pläne öffnen',
      doneActionLabelEn: 'Open Plans',
      doneAction: () => { if (typeof go === 'function') go('plans'); }
    },
    {
      id: 'outdoor',
      icon: '🏃',
      titleDe: 'Outdoor GPS · Ghost, Intervall & Laufplan',
      titleEn: 'Outdoor GPS · Ghost, Intervals & Plan',
      descDe: 'Ghost-Pacer, Zielzeit, Intervall-BPM & Laufplan mit Zielsetzung',
      descEn: 'Ghost Pacer, target time, interval BPM & goal-based plans',
      steps: [
        {
          tab: 'lib',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'body';
            if (typeof cat !== 'undefined') cat = 'Outdoor';
          },
          selector: 'button[onclick*="v3OutdoorOpenGhostModal"]',
          titleDe: 'Ghost-Pacer & Zielzeit',
          titleEn: 'Ghost Pacer & target time',
          bodyDe: 'Setze eine konkrete Zieldistanz & Zielzeit, wähle einen deiner letzten 8 Läufe oder trete automatisch gegen deinen Schnitt an. Sprachansagen melden Vorsprung, Rückstand und Ziel-Prognose live.',
          bodyEn: 'Set a target distance and time, pick any of your last 8 sessions, or race your rolling average. Voice cues call out lead, lag, and projected finish live.'
        },
        {
          tab: 'lib',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'body';
            if (typeof cat !== 'undefined') cat = 'Outdoor';
          },
          selector: 'button[onclick*="v3OutdoorOpenIntervalModal"]',
          titleDe: 'Intervalltraining mit BPM-Beat',
          titleEn: 'Intervals with background BPM',
          bodyDe: 'Plane schnelle Abschnitte und lockere Pausen. Ein passender BPM-Takt läuft im Hintergrund mit, damit du deinen Rhythmus hältst, ohne ständig aufs Handy zu schauen.',
          bodyEn: 'Structure fast efforts and easy recoveries. A matched BPM beat runs in the background so you hold your cadence without checking your phone.'
        },
        {
          tab: 'lib',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'body';
            if (typeof cat !== 'undefined') cat = 'Outdoor';
          },
          selector: 'button[onclick*="v3OutdoorOpenPerfPlanModal"], #app h3',
          titleDe: 'Lauf- & Radplan mit Zielsetzung',
          titleEn: 'Running & Cycling goal plans',
          bodyDe: 'Gib deine Wunschdistanz, Zielzeit und dein Zieldatum ein. BOND erstellt dir einen realistischen Plan aus Grundlage, Intervallen und Tempoeinheiten — direkt von Home aus startbar.',
          bodyEn: 'Enter target distance, time, and date. BOND builds a realistic plan of base, interval, and tempo sessions ready to launch right from Home.'
        },
        {
          tab: 'lib',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'body';
            if (typeof cat !== 'undefined') cat = 'Outdoor';
          },
          selector: '#app h3',
          titleDe: 'Live-Tracking, Splits & GPX',
          titleEn: 'Live tracking, splits & GPX',
          bodyDe: 'Speichere deine Touren lokal mit Karte, Höhenmetern, Kilometer-Splits, Schrittlänge und GPX-Export — ohne Cloud-Konto.',
          bodyEn: 'Save every route locally with map, elevation, km splits, stride length, and GPX export — no cloud account needed.'
        }
      ],
      doneActionLabelDe: 'Outdoor öffnen',
      doneActionLabelEn: 'Open Outdoor',
      doneAction: () => {
        S.ui = S.ui || {};
        S.ui.libDomain = 'body';
        if (typeof cat !== 'undefined') cat = 'Outdoor';
        if (typeof go === 'function') go('lib');
      }
    },
    {
      id: 'mind_cog',
      icon: '🧠',
      titleDe: 'Mind, Denkfehler, Tapping & Kognitiv',
      titleEn: 'Mind, traps, tapping & Cognitive',
      descDe: 'Einstiegs-Test, Quick-Check, Denkfehler & Kognitiv für Home',
      descEn: 'Driver test, quick-check, thinking traps & Cognitive on Home',
      steps: [
        {
          tab: 'mind',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'mind';
            if (typeof cat !== 'undefined') cat = 'Alle';
          },
          selector: 'button[onclick*="v3OpenQuickCheckModal"]',
          titleDe: 'Situations-Quick-Check & Einstiegs-Test',
          titleEn: 'Quick-Check & Driver test',
          bodyDe: 'Bei akutem Stress startet der Quick-Check direkt mit Beruhigung und klarem Leitsatz. Der Einstiegs-Test erkennt deine typischen Antreiber und schlägt passende Übungen vor.',
          bodyEn: 'When stressed, Quick-Check starts with grounding and a clear guiding thought. The Driver test identifies patterns and recommends tailored drills.'
        },
        {
          tab: 'mind',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'mind';
            if (typeof cat !== 'undefined') cat = 'Alle';
            window._bondMindOpen = window._bondMindOpen || {};
            window._bondMindOpen.modules = true;
          },
          selector: 'details[ontoggle*="modules"]',
          titleDe: 'Denkfehler, Wissens-Module & Praxis-Drills',
          titleEn: 'Thinking traps, modules & drills',
          bodyDe: 'Entlarve Katastrophisieren, Gedankenlesen oder Schwarz-Weiß-Denken mit geführten 3-Schritt-Drills und 14 kompakten Modulen für Abgrenzung, Fokus und schwierige Gespräche.',
          bodyEn: 'Spot catastrophizing, mind reading, or all-or-nothing thinking with guided 3-step drills and 14 focused modules for boundaries, focus, and tough talks.'
        },
        {
          tab: 'mind',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'mind';
            if (typeof cat !== 'undefined') cat = 'Alle';
            window._bondMindOpen = window._bondMindOpen || {};
            window._bondMindOpen.tap = true;
          },
          selector: 'details[ontoggle*="tap"]',
          titleDe: 'Nervensystem-Reset Tapping & Atmen',
          titleEn: 'Tapping reset & breathing',
          bodyDe: 'Das 2-Minuten-Klopfprotokoll reguliert Anspannung spürbar herunter oder fokussiert dich vor dem Training. Unter der Kategorie „Atmen“ findest du geführte Atem-Sessions.',
          bodyEn: 'The 2-minute rhythmic tapping guide lowers stress fast or sharpens pre-workout focus. Find guided breathing sessions under the Breathing filter.'
        },
        {
          tab: 'mind',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.libDomain = 'mind';
            if (typeof cat !== 'undefined') cat = 'Alle';
            window._bondMindOpen = window._bondMindOpen || {};
            window._bondMindOpen.cog = true;
          },
          selector: 'details[ontoggle*="cog"]',
          titleDe: 'Kognitiv-Training für Home auswählen',
          titleEn: 'Pin Cognitive mix to Home',
          bodyDe: 'Trainiere Gedächtnis, Konzentration, Raumorientierung & Logik in 11 Übungen bis Rang „Top Gun Pilot“. Mit „+ Auf Home aktivieren“ erscheint dein täglicher Mix direkt auf der Startseite.',
          bodyEn: 'Train memory, focus, spatial thinking & logic across 11 drills up to “Top Gun Pilot”. Tap “+ Activate on Home” to schedule your daily mix on Home.'
        }
      ],
      doneActionLabelDe: 'Tapping testen',
      doneActionLabelEn: 'Try Tapping',
      doneAction: () => {
        if (typeof window.v3OpenTappingSession === 'function') window.v3OpenTappingSession('calm');
      }
    },
    {
      id: 'profile_guard',
      icon: '🛡️',
      titleDe: 'Ich-Profil, Make me feel it, Sperre & Backup',
      titleEn: 'Me profile, Make me feel it, Lock & Backup',
      descDe: 'Körperdaten, Joker, Konsequenz-Konto, App-Sperre & Backup',
      descEn: 'Body stats, jokers, accountability, app lock & backup',
      steps: [
        {
          tab: 'ich',
          selector: '#app h2',
          titleDe: 'Ich-Tab · Gewicht, Alter & Größe',
          titleEn: 'Me tab · Weight, age & height',
          bodyDe: 'Trage hier Alter, Größe und Gewicht ein. BOND berechnet damit automatisch passende Schrittziele, Schrittlängen, Kalorien, BMI und persönliche Pulszonen.',
          bodyEn: 'Log age, height, and weight here. BOND automatically tailors step goals, stride length, calories, BMI, and personal heart-rate zones.'
        },
        {
          tab: 'ich',
          setup: () => {
            S.ui = S.ui || {};
            S.ui.ichOpen = S.ui.ichOpen || {};
            S.ui.ichOpen.pause = true;
          },
          selector: 'details[ontoggle*="pause"]',
          titleDe: 'Urlaubsmodus & Serien-Joker',
          titleEn: 'Pause mode & streak jokers',
          bodyDe: 'Krank oder im Urlaub? Schütze deinen Streak fair mit dem Pausiermodus oder nutze bis zu 2 monatliche Serien-Joker für einzelne Aussetzer.',
          bodyEn: 'Sick or traveling? Protect your streak fairly with Pause mode or use up to 2 monthly streak jokers for occasional off days.'
        },
        {
          tab: 'set',
          setup: () => {
            window._bondSettingsOpen = window._bondSettingsOpen || {};
            window._bondSettingsOpen.finance = true;
          },
          selector: '[data-settings-key="finance"]',
          titleDe: 'Make me feel it',
          titleEn: 'Make me feel it',
          bodyDe: 'Optionales Konsequenz-Konto: Hinterlege kleine Euro-Beträge für erledigte oder ausgelassene Ziele, damit Dranbleiben auch im Kopf spürbar wird — rein lokal als Übersicht.',
          bodyEn: 'Optional accountability ledger: assign small amounts to completed or skipped goals to make consistency tangible — tracked 100% locally.'
        },
        {
          tab: 'set',
          setup: () => {
            window._bondSettingsOpen = window._bondSettingsOpen || {};
            window._bondSettingsOpen.focusGuard = true;
          },
          selector: '[data-settings-key="focusGuard"]',
          titleDe: 'Bildschirmzeit & Sperre',
          titleEn: 'Screen Time & App Lock',
          bodyDe: 'Wähle App-Gruppen oder Gesamtzeit mit Reset um 04:00 Uhr. Schalte Limits mit optionalem PIN oder Hardcore-Modus ab — gegen eine kurze Übung gewinnst du max. 10 Min. frei.',
          bodyEn: 'Limit app groups or total time with a 04:00 AM reset. Protect limits with optional PIN or Hardcore Mode — earn up to 10 extra min via a short exercise.'
        },
        {
          tab: 'set',
          selector: 'details[ontoggle*="backup"], [data-card="set_backup"], #app',
          titleDe: 'Daten speichern & mitnehmen',
          titleEn: 'Save & carry your data',
          bodyDe: 'Alles liegt rein lokal auf deinem Gerät ohne Konto. Über „Komplett-Backup .json“ nimmst du alle Verläufe, Pläne, Routen und Fotos jederzeit sicher auf ein neues Handy mit.',
          bodyEn: 'Everything stays 100% local with no account required. Export a full .json backup anytime to move all logs, plans, routes, and photos to a new phone.'
        }
      ],
      doneActionLabelDe: 'Bildschirmzeit öffnen',
      doneActionLabelEn: 'Open Screen Time',
      doneAction: () => {
        if (typeof window.bondOpenSettingsSection === 'function') window.bondOpenSettingsSection('focusGuard');
        else if (typeof go === 'function') go('set');
      }
    }
  ];

  function renderTourCard() {
    if (!activeTour) return;
    const tour = TOURS.find(t => t.id === activeTour.id);
    if (!tour) { window.v3TourClose(); return; }
    const step = tour.steps[activeTour.idx];
    if (!step) { window.v3TourClose(); return; }

    injectCss();
    clearSpotlight();

    setTimeout(() => {
      if (!activeTour || activeTour.id !== tour.id) return;
      let target = null;
      if (step.selector) {
        for (const sel of step.selector.split(',')) {
          const found = document.querySelector(sel.trim());
          if (found) { target = found; break; }
        }
      }
      if (target) {
        highlightedEl = target;
        target.classList.add('bond-tour-spotlight');
        try {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (_) {}
      }
    }, 110);

    let ov = document.getElementById('v3TourOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'v3TourOverlay';
      document.body.appendChild(ov);
    }

    const total = tour.steps.length;
    const cur = activeTour.idx + 1;
    const pct = Math.round((cur / total) * 100);
    const isLast = cur >= total;

    ov.innerHTML = `
      <div class="bond-tour-card" role="dialog" aria-label="${safeEsc(isEn() ? tour.titleEn : tour.titleDe)}">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:nowrap">
          <div style="font-size:11.5px;font-weight:800;color:var(--ac);text-transform:uppercase;letter-spacing:.04em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${tour.icon} ${safeEsc(isEn() ? tour.titleEn : tour.titleDe)} · ${cur}/${total}
          </div>
          <button type="button" class="x" style="min-width:28px;min-height:28px;font-size:14px;flex:none" onclick="v3TourClose()" aria-label="${tx('Schließen', 'Close')}">✕</button>
        </div>
        <div class="bond-tour-progress"><i style="width:${pct}%"></i></div>
        <div style="font-weight:800;font-size:15.5px;line-height:1.25">${safeEsc(isEn() ? step.titleEn : step.titleDe)}</div>
        <p style="font-size:13px;line-height:1.45;margin:6px 0 12px;color:var(--tx)">${safeEsc(isEn() ? step.bodyEn : step.bodyDe)}</p>
        <div class="r" style="gap:8px;flex-wrap:wrap">
          ${activeTour.idx > 0
            ? `<button type="button" class="chip" onclick="v3TourPrev()">← ${tx('Zurück', 'Back')}</button>`
            : `<button type="button" class="chip" onclick="v3TourClose()">${tx('Beenden', 'Close')}</button>`}
          ${isLast && tour.doneAction
            ? `<button type="button" class="b g" style="flex:1;min-height:38px;font-size:12.5px" onclick="v3TourAction()">${safeEsc(isEn() ? tour.doneActionLabelEn : tour.doneActionLabelDe)}</button>`
            : ''}
          <button type="button" class="b" style="flex:1;min-height:38px;font-size:13px" onclick="${isLast ? 'v3TourClose()' : 'v3TourNext()'}">
            ${isLast ? ('✓ ' + tx('Fertig', 'Done')) : (tx('Weiter', 'Next') + ' →')}
          </button>
        </div>
      </div>`;
  }

  window.v3TourStart = function (tourId) {
    const tour = TOURS.find(t => t.id === tourId) || TOURS[0];
    if (!tour) return;
    activeTour = { id: tour.id, idx: 0 };
    navigateForStep(tour.steps[0]);
    renderTourCard();
  };

  window.v3TourNext = function () {
    if (!activeTour) return;
    const tour = TOURS.find(t => t.id === activeTour.id);
    if (!tour) { window.v3TourClose(); return; }
    if (activeTour.idx + 1 >= tour.steps.length) {
      window.v3TourClose();
      return;
    }
    activeTour.idx++;
    navigateForStep(tour.steps[activeTour.idx]);
    renderTourCard();
  };

  window.v3TourPrev = function () {
    if (!activeTour || activeTour.idx <= 0) return;
    const tour = TOURS.find(t => t.id === activeTour.id);
    if (!tour) return;
    activeTour.idx--;
    navigateForStep(tour.steps[activeTour.idx]);
    renderTourCard();
  };

  window.v3TourAction = function () {
    if (!activeTour) return;
    const tour = TOURS.find(t => t.id === activeTour.id);
    window.v3TourClose();
    if (tour && typeof tour.doneAction === 'function') {
      setTimeout(() => tour.doneAction(), 120);
    }
  };

  window.v3TourClose = function () {
    if (activeTour) {
      ensureTourState();
      S.ui.toursSeen[activeTour.id] = true;
      if (typeof save === 'function') save();
    }
    activeTour = null;
    clearSpotlight();
    document.getElementById('v3TourOverlay')?.remove();
  };

  // --- Separate collapsed section inside FAQ card ---
  window.v3RenderTourFaqSectionHtml = function () {
    ensureTourState();
    const seen = S?.ui?.toursSeen || {};
    const isOpen = !!window._bondSettingsOpen?.faqTours;
    return `
      <details ${isOpen ? 'open' : ''} ontoggle="window._bondSettingsOpen=window._bondSettingsOpen||{};window._bondSettingsOpen.faqTours=this.open" style="margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--bd)">
        <summary style="font-weight:750;cursor:pointer;color:var(--ac)">🎓 ${tx('Interaktive Touren', 'Interactive tours')}</summary>
        <div style="margin-top:8px;display:flex;flex-direction:column;gap:7px">
          <p class="mu" style="font-size:12px;margin:0 0 2px">${tx(
            'Führt dich live zu den wichtigsten Funktionen — ohne Screenshots, jederzeit abbrechbar.',
            'Guides you live to key features — no screenshots, cancel anytime.'
          )}</p>
          ${TOURS.map(t => `
            <button type="button" class="chip" style="display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;padding:9px 11px" onclick="v3TourStart('${t.id}')">
              <span style="flex:1;min-width:0">
                <b style="display:block;font-size:13px">${t.icon} ${safeEsc(isEn() ? t.titleEn : t.titleDe)}</b>
                <small class="mu" style="display:block;font-size:11.5px;font-weight:400;line-height:1.3">${safeEsc(isEn() ? t.descEn : t.descDe)}</small>
              </span>
              <span style="font-size:11.5px;font-weight:700;color:${seen[t.id] ? 'var(--ok)' : 'var(--ac)'};white-space:nowrap">${seen[t.id] ? ('✓ ' + tx('Gesehen', 'Seen')) : (tx('Start', 'Start') + ' →')}</span>
            </button>`).join('')}
        </div>
      </details>`;
  };

  // --- One-time dismissible tip inside Outdoor Hub ---
  window.v3DismissOutdoorTourTip = function () {
    ensureTourState();
    S.ui.outdoorTourTipDismissed = true;
    if (typeof save === 'function') save();
    if (typeof render === 'function') render();
  };

  window.v3RenderOutdoorTourTipHtml = function () {
    ensureTourState();
    if (S?.ui?.outdoorTourTipDismissed || S?.ui?.toursSeen?.outdoor) return '';
    return `
      <div class="v3-out-ios-tip" style="margin:8px 0 4px;align-items:center">
        <span style="flex:1;font-size:12px">🎓 ${tx(
          'Neu bei Outdoor? Kurze Tour zu Ghost, Intervall & Laufplänen:',
          'New to Outdoor? Quick tour of Ghost, Intervals & goal plans:'
        )}</span>
        <div class="r" style="gap:5px;flex-wrap:nowrap;flex-shrink:0">
          <button type="button" class="b" style="padding:5px 10px;min-height:30px;font-size:11.5px" onclick="v3TourStart('outdoor')">${tx('Start', 'Start')}</button>
          <button type="button" class="chip" style="padding:3px 7px;font-size:11px" onclick="v3DismissOutdoorTourTip()" aria-label="${tx('Ausblenden', 'Hide')}">✕</button>
        </div>
      </div>`;
  };
})();
