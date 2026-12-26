/* BOND Layout Manager: unified Drag & Drop (Touch + Mouse), Full Widget Catalog (+ Add / Hide / Reset), synced with S.homeVisible/S.ui.historyVisible */
(function () {
  'use strict';

  const VIEWS = { today: 'home', hist: 'dash' };

  const HOME_CATALOG = [
    { cardId: 'home_mod_pulse', modKey: 'pulse', label: 'Jeder Schritt zählt', labelEn: 'Every step counts', desc: 'Tagesringe, 7-Tage-Flow, Muskel-Abdeckung & 2–5 Min. Quick-Bites', descEn: 'Daily rings, 7-day flow, muscle coverage & 2–5 min quick bites' },
    { cardId: 'home_mod_focus_guard', modKey: 'focusGuard', label: 'Bildschirmzeit', labelEn: 'Screen Time', desc: 'Streak, Tagesnutzung & Direktzugang zu Bildschirmzeit', descEn: 'Streak, daily usage & shortcut to Screen Time' },
    { cardId: 'home_mod_steps', modKey: 'steps', label: 'Schrittzähler', labelEn: 'Step Counter', desc: 'Tages-Schritte, Kilometer & Direktstart auf Home', descEn: 'Daily steps, distance & quick toggle on Home' },
    { cardId: 'home_plans', modKey: 'plans', label: 'Heutiges Training', labelEn: 'Today’s Workout', desc: 'Fällige Trainingspläne mit Direktstart', descEn: 'Due workout plans with quick start' },
    { cardId: 'home_mod_mindimpulse', modKey: 'mindImpulse', label: 'Mind-Impuls & Routinen', labelEn: 'Mind Impulse & Habits', desc: 'Tagesimpuls, Quick-Check & aktive Mind-Pläne', descEn: 'Daily impulse, quick-check & Mind plans' },
    { cardId: 'home_habits', modKey: 'activities', label: 'Aktivitäten & Routinen', labelEn: 'Activities & Routines', desc: 'Gewohnheiten, Physio- & Outdoor-Routinen abhaken', descEn: 'Check off daily/weekly routines' },
    { cardId: 'home_fav', modKey: 'favorites', label: 'Favoriten', labelEn: 'Favorites', desc: 'Mit ⭐ markierte Übungen & Outdoor-Sportarten', descEn: 'Starred Body, Breath, Mind & Outdoor items' },
    { cardId: 'home_mod_breath', modKey: 'breath', label: 'Atemübungen', labelEn: 'Breathing', desc: 'Schnelleinstieg: Entspannen, Fokussieren, Runterkommen', descEn: 'Relax, Focus, Wind down shortcuts' },
    { cardId: 'home_quote', modKey: 'quote', label: 'Motivationsspruch', labelEn: 'Motivation Quote', desc: 'Wechselnder Tagesimpuls als Karte', descEn: 'Rotating daily motivational quote' },
    { cardId: 'home_mod_weight', modKey: 'weight', label: 'Gewicht', labelEn: 'Weight Entry', desc: 'Kompaktes Eingabefeld für heutiges Gewicht', descEn: 'Compact input to log today’s weight' },
    { cardId: 'home_mod_bpm', modKey: 'bpm', label: 'BPM-Metronom', labelEn: 'BPM Metronome', desc: 'Eigenständiger Taktgeber auf Home', descEn: 'Standalone beat metronome on Home' },
    { cardId: 'home_mod_pause', modKey: 'pause', label: 'Pause-Timer', labelEn: 'Rest Timer', desc: '30s / 60s / 90s Kurz-Timer auf Home', descEn: '30s / 60s / 90s quick countdown buttons' },
    { cardId: 'home_mod_streak', modKey: 'streak', label: 'Serien & Meilensteine', labelEn: 'Streaks & Milestones', desc: 'Aktive Wochenserien & Abzeichen ab 3 Einheiten', descEn: 'Active weekly streaks & milestone badges' },
    { cardId: 'home_mod_challenge', modKey: 'challenge', label: 'Liegestütz-Challenge', labelEn: 'Push-up Challenge', desc: 'Live-Zähler für deine persönliche Bestleistung', descEn: 'Live counter for your push-up record' },
    { cardId: 'home_mod_finance', modKey: 'finance', label: 'Make me feel it', labelEn: 'Make me feel it', desc: 'Offene Summe aus deinen freiwilligen Regeln', descEn: 'Open total from accountability rules' }
  ];

  const DASH_CATALOG = [
    { cardId: 'dash_stats_planned', secKey: 'statsPlanned', label: 'Geplante Aktivitäten', labelEn: 'Planned Activities', desc: 'Tage-Serie, beste Serie & Auslassungen', descEn: 'Streak, best streak & skipped count' },
    { cardId: 'dash_stats_all', secKey: 'statsAll', label: 'Alle Aktivitäten & Übungen', labelEn: 'All Activities & Exercises', desc: 'Gesamtanzahl & letzte 30 Tage', descEn: 'Total completions & last 30 days' },
    { cardId: 'dash_last_training', secKey: 'lastTraining', label: 'Zuletzt trainiert', labelEn: 'Last Workout', desc: 'Zeitstempel der letzten Einheit', descEn: 'Most recent training entry' },
    { cardId: 'dash_chart', secKey: 'chart', label: 'Trainingsentwicklung · 14 Tage', labelEn: 'Training Progress · 14 Days', desc: 'Balkendiagramm Übungen/Wiederholungen', descEn: '14-day exercises/reps chart' },
    { cardId: 'dash_strength', secKey: 'strengthChart', label: 'Kraft- & Leistungsverlauf', labelEn: 'Strength & Performance', desc: '1RM-, Gewichts- und Volumenkurve je Übung', descEn: 'Max weight, 1RM & volume curve per exercise' },
    { cardId: 'dash_outdoor', secKey: 'outdoor', label: 'Outdoor-Aktivitäten', labelEn: 'Outdoor Activities', desc: '4-Wochen-Bilanz, Bestleistungen & Prognosen', descEn: '4-week summary, PRs & forecasts' },
    { cardId: 'dash_cognitive', secKey: 'cognitive', label: 'Kognitiv-Profil', labelEn: 'Cognitive Profile', desc: 'Ränge bis Top Gun Pilot, 4 Kategorien & Score-Trend', descEn: 'Ranks up to Top Gun Pilot, 4 categories & score trend' },
    { cardId: 'dash_focus_guard', secKey: 'focusGuard', label: 'Bildschirmzeit', labelEn: 'Screen Time', desc: 'Aktive Sperren, Streak, Awards & Freischaltungen', descEn: 'Active locks, streak, awards & unlocks' },
    { cardId: 'dash_steps', secKey: 'steps', label: 'Schrittzähler', labelEn: 'Step Counter', desc: 'Verlauf für 14 Tage, 14 Wochen & 14 Monate inkl. Kilometer', descEn: '14-day, 14-week & 14-month step & km chart' },
    { cardId: 'dash_activities', secKey: 'activities', label: 'Aktivitäten & Verlauf', labelEn: 'Activities & History', desc: '14-Tage-Balken, Zeitstempel & CSV-Export', descEn: '14-day bars, timestamps & CSV export' },
    { cardId: 'dash_weight', secKey: 'weight', label: 'Gewichtsverlauf', labelEn: 'Weight Progress', desc: 'Diagramm & Einträge im Dashboard', descEn: 'Weight trend chart & entries' },
    { cardId: 'dash_plans', secKey: 'plans', label: 'Trainingspläne & Wochenziel', labelEn: 'Plans & Weekly Goal', desc: 'Aktuelle Wochenerfüllung deiner Pläne', descEn: 'Current weekly plan completion' },
    { cardId: 'dash_milestones', secKey: 'milestones', label: 'Erfolge & Meilensteine', labelEn: 'Achievements', desc: 'Gesammelte Meilenstein-Abzeichen', descEn: 'Earned milestone badges' },
    { cardId: 'dash_challenge', secKey: 'challenge', label: 'Challenge-Verlauf', labelEn: 'Challenge History', desc: 'Einträge der Liegestütz-Challenge', descEn: 'Push-up challenge entries' },
    { cardId: 'dash_finance', secKey: 'finance', label: 'Make me feel it · Verlauf', labelEn: 'Make me feel it · History', desc: 'Buchungsjournal, Spendenlinks & CSV', descEn: 'Ledger, suggestions & CSV export' },
    { cardId: 'dash_exercises', secKey: 'exercises', label: 'Einzelübungen', labelEn: 'Single Exercises', desc: 'Frei erfasste Einzelübungen & Favoriten', descEn: 'Logged standalone exercises' }
  ];

  let editMode = false;
  let activeView = null;
  let dragState = null;
  let isMounting = false;

  function isEn() {
    return typeof S === 'object' && S && S.lang === 'en';
  }

  function txt(de, en) {
    return isEn() ? en : de;
  }

  function getCurrentTab() {
    if (window.tab) return window.tab;
    try { if (typeof tab !== 'undefined' && tab) return tab; } catch (_) {}
    return 'today';
  }

  function ensureLayout(view) {
    if (!window.S) return { order: [], hidden: [] };
    if (!S.layout || typeof S.layout !== 'object') S.layout = {};
    if (!S.layout[view]) S.layout[view] = { order: [], hidden: [] };
    if (!Array.isArray(S.layout[view].order)) S.layout[view].order = [];
    if (!Array.isArray(S.layout[view].hidden)) S.layout[view].hidden = [];
    return S.layout[view];
  }

  function catalogForView(view) {
    return view === 'home' ? HOME_CATALOG : DASH_CATALOG;
  }

  function resolveCatalogEntry(view, id) {
    return catalogForView(view).find(x => x.cardId === id || x.modKey === id || x.secKey === id) || null;
  }

  function isEntryVisible(view, entry) {
    if (!entry || !window.S) return true;
    if (view === 'home' && entry.modKey) {
      return S.homeVisible?.[entry.modKey] !== false;
    }
    if (view === 'dash' && entry.secKey) {
      return S.ui?.historyVisible?.[entry.secKey] !== false;
    }
    return true;
  }

  function setEntryVisibility(view, id, show) {
    const cfg = ensureLayout(view);
    const entry = resolveCatalogEntry(view, id);
    const cardId = entry ? entry.cardId : id;
    if (show) {
      cfg.hidden = cfg.hidden.filter(x => x !== cardId && x !== id);
      if (!cfg.order.includes(cardId)) cfg.order.push(cardId);
      if (view === 'home' && entry?.modKey) {
        S.homeVisible = S.homeVisible || {};
        S.homeVisible[entry.modKey] = true;
        if (!Array.isArray(S.homeOrder)) S.homeOrder = [];
        if (!S.homeOrder.includes(entry.modKey)) S.homeOrder.push(entry.modKey);
      } else if (view === 'dash' && entry?.secKey) {
        S.ui = S.ui || {};
        S.ui.historyVisible = S.ui.historyVisible || {};
        S.ui.historyVisible[entry.secKey] = true;
        if (!Array.isArray(S.ui.historyOrder)) S.ui.historyOrder = [];
        if (!S.ui.historyOrder.includes(entry.secKey)) S.ui.historyOrder.push(entry.secKey);
      }
    } else {
      if (!cfg.hidden.includes(cardId)) cfg.hidden.push(cardId);
      if (view === 'home' && entry?.modKey) {
        S.homeVisible = S.homeVisible || {};
        S.homeVisible[entry.modKey] = false;
      } else if (view === 'dash' && entry?.secKey) {
        S.ui = S.ui || {};
        S.ui.historyVisible = S.ui.historyVisible || {};
        S.ui.historyVisible[entry.secKey] = false;
      }
    }
    if (typeof window.save === 'function') window.save();
  }

  function injectStyles() {
    if (document.getElementById('bond-layout-css')) return;
    const st = document.createElement('style');
    st.id = 'bond-layout-css';
    st.textContent = `
      .bl-editing > [data-card] {
        position: relative;
        outline: 1.5px dashed var(--ac);
        outline-offset: 2px;
        transition: transform .15s ease;
      }
      .bl-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 7px 10px;
        margin: -6px -6px 10px -6px;
        border-radius: 10px;
        background: var(--ac2);
        border: 1px solid var(--ac);
        user-select: none;
      }
      .bl-handle {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        font-size: 13px;
        font-weight: 700;
        color: var(--tx);
        cursor: grab;
        touch-action: none;
        padding: 4px 2px;
      }
      .bl-handle:active { cursor: grabbing; }
      .bl-hide-btn {
        min-width: 32px;
        min-height: 32px;
        border-radius: 8px;
        border: 1px solid var(--bd);
        background: transparent;
        color: var(--mc);
        font-weight: 700;
        cursor: pointer;
      }
      .bl-dragging {
        opacity: .92;
        box-shadow: 0 14px 32px rgba(0,0,0,.35) !important;
        z-index: 50 !important;
        pointer-events: none;
        transform: scale(1.015);
      }
      .bl-placeholder {
        border: 2px dashed var(--ac);
        border-radius: 14px;
        background: var(--ac2);
        margin: 10px 0;
        opacity: .55;
      }
      .bl-add-box {
        margin-top: 14px;
        padding: 14px;
        border-radius: 14px;
        border: 2px dashed var(--bd);
        background: var(--card);
      }
      .bl-cat-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 0;
        border-bottom: 1px solid var(--bd);
        text-align: left;
      }
      .bl-cat-row:last-child { border-bottom: 0; }
      .bl-footer {
        margin-top: 16px;
        padding-bottom: 8px;
        display: flex;
        justify-content: center;
      }
      .bl-toggle-btn {
        width: 100%;
        justify-content: center;
        font-weight: 700;
        font-size: 13px;
      }
      #bondLayoutDoneFab {
        position: fixed;
        right: 16px;
        bottom: calc(82px + max(env(safe-area-inset-bottom, 0px), var(--safe-area-inset-bottom, 0px)));
        z-index: 35;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 11px 18px;
        border-radius: 999px;
        border: 1.5px solid var(--ac);
        background: var(--ac);
        color: var(--bg);
        font-weight: 800;
        font-size: 14px;
        box-shadow: 0 8px 24px rgba(0,0,0,.32);
        cursor: pointer;
      }
    `;
    document.head.appendChild(st);
  }

  function cleanLabelText(raw) {
    return String(raw || '')
      .replace(/[▶▼▲⋮]/g, '')
      .replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\s]+/u, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function slugifyId(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36);
  }

  function deriveCardLabel(el, fallbackId) {
    if (el.dataset.label) return el.dataset.label;
    const heading = el.querySelector('h3, h4, summary, b, strong');
    if (heading) {
      const cleaned = cleanLabelText(heading.textContent);
      if (cleaned) return cleaned.length > 38 ? cleaned.slice(0, 36) + '…' : cleaned;
    }
    const mod = el.getAttribute('data-module');
    if (mod) return mod;
    return fallbackId;
  }

  function isStaticHeaderOrControl(el) {
    if (!el || el.nodeType !== 1) return true;
    const tag = el.tagName;
    if (tag === 'H1' || tag === 'H2' || tag === 'SCRIPT' || tag === 'STYLE') return true;
    if (el.classList.contains('bl-add-box') || el.classList.contains('bl-footer') || el.classList.contains('bl-placeholder')) return true;
    if (el.id === 'bondLayoutFab' || el.id === 'bondLayoutDoneFab') return true;
    return false;
  }

  function collectAndNormalizeCards(app, view) {
    const directChildren = [...app.children];
    directChildren.forEach(el => {
      if (isStaticHeaderOrControl(el)) return;

      if (el.classList.contains('home-extras')) {
        while (el.firstChild) {
          app.insertBefore(el.firstChild, el);
        }
        el.remove();
        return;
      }

      if (el.tagName === 'SECTION' && el.hasAttribute('data-module')) {
        const modName = el.getAttribute('data-module');
        const innerTagged = [...el.querySelectorAll(':scope > [data-card]')];
        if (innerTagged.length === 1 && el.children.length === 1) {
          const inner = innerTagged[0];
          app.insertBefore(inner, el);
          el.remove();
          return;
        }
        const innerCards = [...el.querySelectorAll(':scope > .c, :scope > [data-card]')];
        if (innerCards.length === 1 && el.children.length === 1) {
          const inner = innerCards[0];
          if (!inner.dataset.card) {
            inner.dataset.card = el.dataset.card || (view + '_mod_' + slugifyId(modName || 'section'));
          }
          if (!inner.dataset.label) {
            const catEntry = resolveCatalogEntry(view, inner.dataset.card);
            inner.dataset.label = el.dataset.label || (catEntry ? txt(catEntry.label, catEntry.labelEn) : deriveCardLabel(inner, modName));
          }
          app.insertBefore(inner, el);
          el.remove();
          return;
        }
        if (innerCards.length > 1) {
          while (el.firstChild) {
            app.insertBefore(el.firstChild, el);
          }
          el.remove();
          return;
        }
        if (!el.dataset.card) {
          el.dataset.card = view + '_mod_' + slugifyId(modName || 'section');
          const catEntry = resolveCatalogEntry(view, el.dataset.card);
          el.dataset.label = catEntry ? txt(catEntry.label, catEntry.labelEn) : deriveCardLabel(el, modName);
        }
      }
    });

    const usedIds = new Set();
    const cards = [];

    [...app.children].forEach(el => {
      if (isStaticHeaderOrControl(el)) return;
      if (!el.textContent.trim() && !el.querySelector('svg, canvas, img, input, button')) return;

      if (!el.dataset.card) {
        const label = deriveCardLabel(el, 'Bereich');
        const baseSlug = slugifyId(label) || 'card';
        let candidate = view + '_' + baseSlug;
        let counter = 2;
        while (usedIds.has(candidate)) {
          candidate = view + '_' + baseSlug + '_' + counter++;
        }
        el.dataset.card = candidate;
        if (!el.dataset.label) el.dataset.label = label;
      } else if (!el.dataset.label) {
        const catEntry = resolveCatalogEntry(view, el.dataset.card);
        el.dataset.label = catEntry ? txt(catEntry.label, catEntry.labelEn) : deriveCardLabel(el, el.dataset.card);
      }

      usedIds.add(el.dataset.card);
      cards.push(el);
    });

    return cards;
  }

  function saveOrderFromDom(app, view) {
    const cfg = ensureLayout(view);
    const visibleIds = [...app.querySelectorAll(':scope > [data-card]')]
      .filter(el => el.style.display !== 'none')
      .map(el => el.dataset.card);
    cfg.order = [...visibleIds, ...cfg.hidden.filter(id => !visibleIds.includes(id))];

    if (view === 'home' && Array.isArray(S.homeOrder)) {
      const mapped = visibleIds
        .map(id => resolveCatalogEntry('home', id)?.modKey)
        .filter(Boolean);
      const rest = S.homeOrder.filter(k => !mapped.includes(k));
      S.homeOrder = [...new Set([...mapped, ...rest])];
    } else if (view === 'dash' && Array.isArray(S.ui?.historyOrder)) {
      const mapped = visibleIds
        .map(id => resolveCatalogEntry('dash', id)?.secKey)
        .filter(Boolean);
      const rest = S.ui.historyOrder.filter(k => !mapped.includes(k));
      S.ui.historyOrder = [...new Set([...mapped, ...rest])];
    }
    if (typeof window.save === 'function') window.save();
  }

  function startDrag(e, card, app, view) {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    const rect = card.getBoundingClientRect();
    const placeholder = document.createElement('div');
    placeholder.className = 'bl-placeholder';
    placeholder.style.height = rect.height + 'px';

    card.parentNode.insertBefore(placeholder, card);
    card.classList.add('bl-dragging');
    card.style.position = 'fixed';
    card.style.left = rect.left + 'px';
    card.style.top = rect.top + 'px';
    card.style.width = rect.width + 'px';
    card.style.margin = '0';

    dragState = {
      card,
      placeholder,
      offsetY: e.clientY - rect.top,
      app,
      view
    };

    try { navigator.vibrate?.(25); } catch (_) {}
    window.addEventListener('pointermove', onDragMove, { passive: false });
    window.addEventListener('pointerup', onDragEnd);
    window.addEventListener('pointercancel', onDragEnd);
  }

  function onDragMove(e) {
    if (!dragState) return;
    e.preventDefault();
    const { card, placeholder, offsetY, app } = dragState;
    card.style.top = (e.clientY - offsetY) + 'px';

    if (e.clientY < 80) window.scrollBy(0, -10);
    else if (e.clientY > window.innerHeight - 100) window.scrollBy(0, 10);

    const siblings = [...app.querySelectorAll(':scope > [data-card]')]
      .filter(el => el !== card && el.style.display !== 'none');

    let inserted = false;
    for (const sib of siblings) {
      const box = sib.getBoundingClientRect();
      if (e.clientY < box.top + box.height / 2) {
        app.insertBefore(placeholder, sib);
        inserted = true;
        break;
      }
    }
    if (!inserted) {
      const tail = app.querySelector('.bl-add-box, .bl-footer');
      if (tail) app.insertBefore(placeholder, tail);
      else app.appendChild(placeholder);
    }
  }

  function onDragEnd() {
    if (!dragState) return;
    const { card, placeholder, app, view } = dragState;
    card.classList.remove('bl-dragging');
    card.style.position = '';
    card.style.left = '';
    card.style.top = '';
    card.style.width = '';
    card.style.margin = '';

    placeholder.parentNode.insertBefore(card, placeholder);
    placeholder.remove();
    dragState = null;

    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onDragEnd);
    window.removeEventListener('pointercancel', onDragEnd);

    saveOrderFromDom(app, view);
  }

  function removeFloatingDoneFab() {
    document.getElementById('bondLayoutFab')?.remove();
    document.getElementById('bondLayoutDoneFab')?.remove();
  }

  function ensureFloatingDoneFab() {
    let fab = document.getElementById('bondLayoutDoneFab');
    if (!fab) {
      fab = document.createElement('button');
      fab.id = 'bondLayoutDoneFab';
      fab.type = 'button';
      fab.textContent = txt('✓ Fertig', '✓ Done');
      fab.onclick = () => window.BONDLayout.setEdit(false);
      document.body.appendChild(fab);
    }
    return fab;
  }

  function isAutoAppearPending(view, entry) {
    if (!entry || !window.S) return false;
    if (view === 'dash') {
      if (entry.cardId === 'dash_cognitive') return !(S.cognitive?.sessions?.length);
      if (entry.cardId === 'dash_outdoor') return !(S.outdoorSessions?.length);
      if (entry.cardId === 'dash_strength') {
        const hasSet = Object.keys(S.setLog || {}).length > 0;
        const hasPlanLog = Object.keys(S.log || {}).some(d => Object.values(S.log[d] || {}).some(m => Object.values(m || {}).some(v => Number(v) > 0)));
        return !hasSet && !hasPlanLog;
      }
      if (entry.cardId === 'dash_activities') return !(S.habits?.length || S.activityEvents?.length);
      if (entry.cardId === 'dash_weight') return !(S.weights?.length);
    }
    if (view === 'home' && entry.cardId === 'home_fav') {
      return !(S.fav?.length || S.outdoorFavs?.length || S.cognitive?.favs?.length);
    }
    return false;
  }

  function getAddableWidgets(view, allCards) {
    const cfg = ensureLayout(view);
    const catalog = catalogForView(view);
    const presentIds = new Set(allCards.filter(c => !cfg.hidden.includes(c.dataset.card) && isEntryVisible(view, resolveCatalogEntry(view, c.dataset.card))).map(c => c.dataset.card));
    const items = [];
    const addedCardIds = new Set();

    catalog.forEach(entry => {
      const isHidden = cfg.hidden.includes(entry.cardId) || !isEntryVisible(view, entry);
      if (isHidden || !presentIds.has(entry.cardId)) {
        // Only offer challenge/finance when applicable or let user add weight/bpm/pause/etc.
        if (entry.modKey === 'challenge' && !S.v27?.challenge) return;
        const pendingFirstActivity = !isHidden && isAutoAppearPending(view, entry);
        let note = '';
        if (entry.modKey === 'finance' && !S.financeEnabled) {
          note = txt('(Unter Einstellungen aktivieren)', '(Enable in Settings)');
        } else if (pendingFirstActivity) {
          if (entry.cardId === 'dash_weight') note = txt('(Erscheint automatisch nach 1. Gewichtseintrag)', '(Appears automatically after 1st weight entry)');
          else if (entry.cardId === 'home_fav') note = txt('(Erscheint sobald ★ markiert)', '(Shows once ★ is starred)');
          else note = txt('(Erscheint automatisch nach 1. Einheit)', '(Appears automatically after 1st session)');
        }
        items.push({
          cardId: entry.cardId,
          label: txt(entry.label, entry.labelEn),
          desc: txt(entry.desc, entry.descEn),
          note,
          pendingFirstActivity
        });
        addedCardIds.add(entry.cardId);
      }
    });

    allCards.forEach(c => {
      if (cfg.hidden.includes(c.dataset.card) && !addedCardIds.has(c.dataset.card)) {
        items.push({
          cardId: c.dataset.card,
          label: c.dataset.label || c.dataset.card,
          desc: txt('Ausgeblendeter Bereich', 'Hidden section'),
          note: '',
          pendingFirstActivity: false
        });
      }
    });
    return items;
  }

  function renderControls(app, view, allCards) {
    app.querySelector('.bl-add-box')?.remove();
    app.querySelector('.bl-footer')?.remove();
    removeFloatingDoneFab();

    if (editMode) {
      const addable = getAddableWidgets(view, allCards);

      const box = document.createElement('div');
      box.className = 'bl-add-box';

      const hdr = document.createElement('div');
      hdr.className = 'r';
      hdr.style.cssText = 'justify-content:space-between;align-items:center;margin-bottom:8px';
      hdr.innerHTML = `
        <span style="font-weight:700;font-size:14px">${txt('+ Bereich / Widget hinzufügen', '+ Add section / widget')}</span>
        <button type="button" class="chip" style="font-size:12px;padding:4px 10px" onclick="window.BONDLayout.resetView('${view}')">↺ ${txt('Standard', 'Reset')}</button>
      `;
      box.appendChild(hdr);

      if (!addable.length) {
        const emptyMsg = document.createElement('div');
        emptyMsg.className = 'mu';
        emptyMsg.style.fontSize = '13px';
        emptyMsg.textContent = txt('Alle verfügbaren Bereiche sind aktiv. Ziehe über ⋮⋮ zum Sortieren oder tippe ✕ zum Ausblenden.', 'All available sections are active. Drag ⋮⋮ to reorder or tap ✕ to hide.');
        box.appendChild(emptyMsg);
      } else {
        const tip = document.createElement('div');
        tip.className = 'mu';
        tip.style.cssText = 'font-size:12px;margin-bottom:8px';
        tip.textContent = txt('Ziehe oben über ⋮⋮ zum Sortieren, tippe ✕ zum Ausblenden oder wähle hier weitere Kacheln:', 'Drag ⋮⋮ above to reorder, tap ✕ to hide, or add any available widget below:');
        box.appendChild(tip);

        addable.forEach(item => {
          const row = document.createElement('div');
          row.className = 'bl-cat-row';
          row.innerHTML = `
            <div style="flex:1;min-width:0">
              <div style="font-weight:600;font-size:13px">${item.label}</div>
              <div class="mu" style="font-size:11px">${item.desc}${item.note ? ' ' + item.note : ''}</div>
            </div>
          `;
          if (item.pendingFirstActivity) {
            const pill = document.createElement('span');
            pill.className = 'pill';
            pill.style.cssText = 'font-size:11px;white-space:nowrap';
            pill.textContent = item.cardId === 'home_fav'
              ? txt('⏳ Sobald ★', '⏳ Once ★')
              : txt('⏳ Nach 1. Einheit', '⏳ After 1st');
            row.appendChild(pill);
          } else {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'b g';
            btn.style.cssText = 'padding:6px 12px;min-height:36px;font-size:12px;white-space:nowrap';
            btn.textContent = '+ ' + txt('Hinzufügen', 'Add');
            btn.onclick = () => {
              setEntryVisibility(view, item.cardId, true);
              const keepEdit = true;
              if (typeof window.render === 'function') {
                editMode = keepEdit;
                window.render();
              } else {
                window.BONDLayout.mount(getCurrentTab());
              }
            };
            row.appendChild(btn);
          }
          box.appendChild(row);
        });
      }
      app.appendChild(box);
      ensureFloatingDoneFab();
    } else {
      const footer = document.createElement('div');
      footer.className = 'bl-footer';
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'b g bl-toggle-btn';
      editBtn.textContent = txt('✏️ Anpassen', '✏️ Customize');
      editBtn.onclick = () => window.BONDLayout.setEdit(true);
      footer.appendChild(editBtn);
      app.appendChild(footer);
    }
  }

  function getOrderedCatalogEntries(view) {
    const cfg = ensureLayout(view);
    const cat = catalogForView(view).filter(e => !(e.modKey === 'challenge' && !S.v27?.challenge));
    let baseOrder = cfg.order.length ? cfg.order : [];
    if (!baseOrder.length && window.S) {
      if (view === 'home' && Array.isArray(S.homeOrder) && S.homeOrder.length) {
        baseOrder = S.homeOrder.map(k => cat.find(e => e.modKey === k)?.cardId).filter(Boolean);
      } else if (view === 'dash' && Array.isArray(S.ui?.historyOrder) && S.ui.historyOrder.length) {
        baseOrder = S.ui.historyOrder.map(k => cat.find(e => e.secKey === k)?.cardId).filter(Boolean);
      }
    }
    const ordered = [];
    baseOrder.forEach(id => {
      const hit = cat.find(e => e.cardId === id);
      if (hit && !ordered.includes(hit)) ordered.push(hit);
    });
    cat.forEach(e => {
      if (!ordered.includes(e)) ordered.push(e);
    });
    return ordered;
  }

  window.v3SettingsToggleCard = function (view, cardId, show) {
    setEntryVisibility(view, cardId, !!show);
    if (typeof window.render === 'function') window.render();
  };

  window.v3SettingsMoveCard = function (view, cardId, delta) {
    if (!window.S) return;
    const cfg = ensureLayout(view);
    const orderedIds = getOrderedCatalogEntries(view).map(e => e.cardId);
    const i = orderedIds.indexOf(cardId);
    const j = i + (Number(delta) || 0);
    if (i < 0 || j < 0 || j >= orderedIds.length) return;
    [orderedIds[i], orderedIds[j]] = [orderedIds[j], orderedIds[i]];
    cfg.order = [...orderedIds, ...cfg.order.filter(id => !orderedIds.includes(id))];
    if (view === 'home') {
      const mapped = orderedIds.map(id => resolveCatalogEntry('home', id)?.modKey).filter(Boolean);
      const rest = Array.isArray(S.homeOrder) ? S.homeOrder.filter(k => !mapped.includes(k)) : [];
      S.homeOrder = [...new Set([...mapped, ...rest])];
    } else if (view === 'dash') {
      S.ui = S.ui || {};
      const mapped = orderedIds.map(id => resolveCatalogEntry('dash', id)?.secKey).filter(Boolean);
      const rest = Array.isArray(S.ui.historyOrder) ? S.ui.historyOrder.filter(k => !mapped.includes(k)) : [];
      S.ui.historyOrder = [...new Set([...mapped, ...rest])];
    }
    if (typeof window.save === 'function') window.save();
    if (typeof window.render === 'function') window.render();
  };

  window.v3SettingsResetLayout = function (view) {
    if (!window.S) return;
    const targetView = view || 'home';
    S.layout = S.layout || {};
    S.layout[targetView] = { order: [], hidden: [] };
    if (targetView === 'home') {
      const defOn = ['pulse', 'plans', 'mindImpulse', 'activities', 'favorites', 'breath', 'quote'];
      const allKeys = ['pulse', 'plans', 'mindImpulse', 'activities', 'favorites', 'breath', 'quote', 'streak', 'challenge', 'weight', 'bpm', 'pause', 'finance'];
      S.homeVisible = S.homeVisible || {};
      allKeys.forEach(k => { S.homeVisible[k] = defOn.includes(k); });
      S.homeOrder = [...allKeys];
    } else {
      S.ui = S.ui || {};
      S.ui.historyVisible = {};
      S.ui.historyOrder = [];
    }
    if (typeof window.save === 'function') window.save();
    if (typeof window.render === 'function') window.render();
    if (typeof toast === 'function') toast(txt('Standard-Layout wiederhergestellt', 'Default layout restored'));
  };

  window.BONDLayout = {
    HOME_CATALOG,
    DASH_CATALOG,
    renderSettingsListHtml(view) {
      const cfg = ensureLayout(view);
      const entries = getOrderedCatalogEntries(view);
      return entries.map((e, idx) => {
        const vis = !cfg.hidden.includes(e.cardId) && isEntryVisible(view, e);
        return `
          <div class="settingsRow" style="padding:6px 0;border-bottom:1px solid var(--bd);gap:6px">
            <label style="flex:1;display:flex;align-items:center;gap:8px;margin:0;cursor:pointer;font-size:13px">
              <input type="checkbox" style="width:auto;margin:0" ${vis ? 'checked' : ''} onchange="v3SettingsToggleCard('${view}','${e.cardId}',this.checked)">
              <span>${txt(e.label, e.labelEn)}</span>
            </label>
            <button type="button" class="chip" style="padding:3px 9px" ${idx === 0 ? 'disabled' : ''} onclick="v3SettingsMoveCard('${view}','${e.cardId}',-1)" aria-label="Hoch">↑</button>
            <button type="button" class="chip" style="padding:3px 9px" ${idx === entries.length - 1 ? 'disabled' : ''} onclick="v3SettingsMoveCard('${view}','${e.cardId}',1)" aria-label="Runter">↓</button>
          </div>`;
      }).join('') + `
        <div style="margin-top:8px;text-align:right">
          <button type="button" class="chip" style="font-size:12px;padding:4px 10px" onclick="v3SettingsResetLayout('${view}')">↺ ${txt('Standard', 'Reset')}</button>
        </div>`;
    },
    mount(currentTab) {
      if (isMounting || dragState) return;
      const tabName = currentTab || getCurrentTab();
      const view = VIEWS[tabName];
      const app = document.getElementById('app');

      if (!view || !app) {
        editMode = false;
        activeView = null;
        removeFloatingDoneFab();
        return;
      }

      isMounting = true;
      try {
        injectStyles();

        if (activeView !== view) {
          editMode = false;
          activeView = view;
        }

        const cards = collectAndNormalizeCards(app, view);
        if (!cards.length && !editMode) {
          app.querySelector('.bl-add-box')?.remove();
          app.querySelector('.bl-footer')?.remove();
          removeFloatingDoneFab();
          return;
        }

        app.classList.toggle('bl-editing', editMode);

        const cfg = ensureLayout(view);
        if (view === 'dash') {
          const obsoleteDashIds = new Set([
            'dash_geplante_aktivitaeten',
            'dash_alle_aktivitaeten_und_uebungen',
            'dash_tage_serie',
            'dash_absolviert_gesamt',
            'dash_card',
            'dash_card_2'
          ]);
          cfg.order = cfg.order.filter(id => !obsoleteDashIds.has(id));
          cfg.hidden = cfg.hidden.filter(id => !obsoleteDashIds.has(id));
          ['dash_stats_all', 'dash_stats_planned'].forEach(topId => {
            if (cards.some(c => c.dataset.card === topId) && !cfg.order.includes(topId)) {
              cfg.order.unshift(topId);
            }
          });
        }
        const map = new Map(cards.map(c => [c.dataset.card, c]));

        cfg.order.forEach(id => {
          const el = map.get(id);
          if (el) app.appendChild(el);
        });
        cards.forEach(c => {
          if (!cfg.order.includes(c.dataset.card)) {
            cfg.order.push(c.dataset.card);
            app.appendChild(c);
          }
        });

        cards.forEach(card => {
          const id = card.dataset.card;
          const catEntry = resolveCatalogEntry(view, id);
          const isHidden = cfg.hidden.includes(id) || !isEntryVisible(view, catEntry);
          card.style.display = isHidden ? 'none' : '';

          card.querySelector(':scope > .bl-bar')?.remove();
          if (editMode && !isHidden) {
            const bar = document.createElement('div');
            bar.className = 'bl-bar';

            const handle = document.createElement('div');
            handle.className = 'bl-handle';
            handle.innerHTML = `<span style="font-size:17px;opacity:.95">⋮⋮</span><span>${card.dataset.label || id}</span>`;
            handle.addEventListener('pointerdown', e => startDrag(e, card, app, view));

            const hideBtn = document.createElement('button');
            hideBtn.type = 'button';
            hideBtn.className = 'bl-hide-btn';
            hideBtn.title = txt('Ausblenden', 'Hide');
            hideBtn.textContent = '✕';
            hideBtn.onclick = () => {
              setEntryVisibility(view, id, false);
              window.BONDLayout.mount(tabName);
            };

            bar.appendChild(handle);
            bar.appendChild(hideBtn);
            card.insertBefore(bar, card.firstChild);
          }
        });

        renderControls(app, view, cards);
      } finally {
        isMounting = false;
      }
    },

    setEdit(val) {
      const savedY = window.scrollY || window.pageYOffset || 0;
      editMode = !!val;
      this.mount(getCurrentTab());
      if (savedY > 0) {
        window.scrollTo(0, savedY);
      }
    },

    toggleEdit() {
      this.setEdit(!editMode);
    },

    resetView(view) {
      if (!window.S) return;
      const targetView = view || activeView || 'home';
      S.layout = S.layout || {};
      S.layout[targetView] = { order: [], hidden: [] };
      if (targetView === 'home') {
        const defOn = ['pulse', 'plans', 'mindImpulse', 'activities', 'favorites', 'breath', 'quote'];
        const allKeys = ['pulse', 'plans', 'mindImpulse', 'activities', 'favorites', 'breath', 'quote', 'streak', 'challenge', 'weight', 'bpm', 'pause', 'finance'];
        S.homeVisible = S.homeVisible || {};
        allKeys.forEach(k => { S.homeVisible[k] = defOn.includes(k); });
        S.homeOrder = [...allKeys];
      } else {
        S.ui = S.ui || {};
        S.ui.historyVisible = {};
      }
      if (typeof window.save === 'function') window.save();
      if (typeof window.render === 'function') {
        editMode = true;
        window.render();
      } else {
        this.mount(getCurrentTab());
      }
      if (typeof toast === 'function') toast(txt('Standard-Layout wiederhergestellt', 'Default layout restored'));
    }
  };

  window.v3LaunchLayoutEdit = function (targetTab) {
    if (typeof go === 'function') go(targetTab || 'today');
    setTimeout(() => {
      if (window.BONDLayout) window.BONDLayout.setEdit(true);
    }, 30);
  };

  if (typeof window.render === 'function' && !window.render._blWrapped) {
    const _origRender = window.render;
    window.render = function () {
      const res = _origRender.apply(this, arguments);
      window.BONDLayout.mount(getCurrentTab());
      return res;
    };
    window.render._blWrapped = true;
    try { render = window.render; } catch (_) {}
  }

  if (document.getElementById('app')) {
    window.BONDLayout.mount(getCurrentTab());
  }
})();
