/* BOND · Fokus-Schutz & Bildschirmzeit (Stage 3A — Android Native Bridge + Verified Unlock Challenges)
 * - Logical day reset at 04:00 AM local time (prevents reverse bedtime procrastination at midnight)
 * - Staged permissions (PACKAGE_USAGE_STATS for tracking/notifications, SYSTEM_ALERT_WINDOW for persistent lock overlay)
 * - Option A: PIN-protected disable ONLY outside an active lock + Hardcore Mode as permanent Supporter feature
 */
(function () {
  'use strict';

  const RESET_HOUR = 4;
  const MIND_MIN_CHARS = 100;
  const BODY_TAP_MIN_INTERVAL_MS = 350;

  let installedAppsCache = null;
  let lastSummaryCache = null;
  let lastStatusCache = null;
  let lastStatsCache = null;
  let activeBodyTimer = null;
  let pinCooldownTimer = null;
  let pinCooldownSec = 0;
  let discQuoteIdx = 0;
  let pendingEnableAfterPerm = false;
  let lastFocusSnapKey = '';
  let verifiedPinSession = '';
  let verifiedPinUntilMs = 0;

  const DISCIPLINE_QUOTES = [
    {
      de: 'Selbstvertrauen entsteht, wenn du dir selbst ein Versprechen hältst — auch wenn niemand zuschaut.',
      en: 'Self-trust is built when you keep the promises you make to yourself — even when nobody watches.'
    },
    {
      de: 'Jeder Moment, in dem du dich nicht selbst hintergehst, macht deinen Fokus spürbar stärker.',
      en: 'Every moment you don’t cheat your own rules makes your focus noticeably stronger.'
    },
    {
      de: 'Kurze Bequemlichkeit heute kostet dich oft genau die Ruhe und den Stolz, den du eigentlich willst.',
      en: 'Short-term comfort right now often costs the exact calm and pride you actually want.'
    },
    {
      de: 'Disziplin ist keine Strafe — sie ist die Art, wie dein Heute auf dein Morgen aufpasst.',
      en: 'Discipline isn’t punishment — it’s how your present self looks out for your future self.'
    },
    {
      de: 'Frag dich kurz: Möchtest du wirklich abschalten, oder spricht gerade nur die Gewohnheit?',
      en: 'Pause and ask: do you truly want to turn this off, or is it just habit talking?'
    },
    {
      de: 'Echte Freiheit heißt nicht, jedem Impuls nachzugeben — sondern selbst zu entscheiden.',
      en: 'Real freedom isn’t giving in to every impulse — it’s choosing on purpose.'
    }
  ];

  const FOCUS_AWARDS = [
    { days: 1, icon: '🌱', de: 'Erster Fokus-Tag', en: 'First Focus Day' },
    { days: 3, icon: '🔥', de: '3-Tage-Fokus', en: '3-Day Focus' },
    { days: 7, icon: '🛡️', de: '7-Tage-Woche', en: '7-Day Week' },
    { days: 14, icon: '⚡', de: '14-Tage-Dranbleiber', en: '14-Day Builder' },
    { days: 30, icon: '🏆', de: '30-Tage-Meister', en: '30-Day Master' },
    { days: 60, icon: '👑', de: '60-Tage-Unbestechlich', en: '60-Day Unbreakable' },
    { days: 100, icon: '💎', de: '100-Tage-Legende', en: '100-Day Legend' }
  ];

  const FALLBACK_MIND_PROMPTS = [
    {
      title: 'Bewusste Zeitwahl',
      quote: 'Deine Aufmerksamkeit entscheidet darüber, wie sich dein Tag heute anfühlt.',
      question: 'Was willst du jetzt eigentlich erreichen — echte Erholung oder nur kurze Ablenkung? Beschreibe konkret, wie du die nächsten 30 Minuten stattdessen gestalten möchtest.'
    },
    {
      title: 'Auslöser erkennen',
      quote: 'Wer den Griff zum Handy bemerkt, hat schon die halbe Freiheit zurück.',
      question: 'Welcher Gedanke oder welches Gefühl hat dich gerade zu dieser App greifen lassen — und was würde dir im Moment wirklich guttun?'
    },
    {
      title: 'Tagesfokus prüfen',
      quote: 'Nicht alles, was laut blinkt, ist heute wichtig für dich.',
      question: 'Welche eine konkrete Aufgabe oder Kleinigkeit in deinem echten Leben würde sich heute richtig gut anfühlen, wenn du sie gleich erledigst?'
    },
    {
      title: 'Abendruhe schützen',
      quote: 'Jede gesparte Scroll-Phase schenkt dir klareren Kopf und besseren Schlaf.',
      question: 'Wie fühlst du dich normalerweise nach 20 Minuten ziellosem Scrollen — und wie möchtest du dich stattdessen heute um 04:00 Uhr morgen früh erinnern?'
    }
  ];

  const BODY_CHALLENGE_SETS = [
    [
      { id: 'e4', nameDe: 'Liegestütz', nameEn: 'Push-ups', unit: 'reps', target: 10 },
      { id: 'e0', nameDe: 'Kniebeuge', nameEn: 'Squats', unit: 'reps', target: 15 },
      { id: 'e5', nameDe: 'Unterarmstütz', nameEn: 'Plank hold', unit: 'seconds', target: 30 }
    ],
    [
      { id: 'e1', nameDe: 'Ausfallschritt', nameEn: 'Lunges', unit: 'reps', target: 12 },
      { id: 'e3', nameDe: 'Hüftbrücke', nameEn: 'Glute bridge', unit: 'reps', target: 15 },
      { id: 'e6', nameDe: 'Seitstütz', nameEn: 'Side plank', unit: 'seconds', target: 25 }
    ],
    [
      { id: 'e42', nameDe: 'Dead Bug', nameEn: 'Dead Bug', unit: 'reps', target: 12 },
      { id: 'e14', nameDe: 'Rückenheben / Rudern', nameEn: 'Back extension', unit: 'reps', target: 12 },
      { id: 'e5', nameDe: 'Unterarmstütz', nameEn: 'Plank hold', unit: 'seconds', target: 35 }
    ]
  ];

  function isEn() {
    return typeof S === 'object' && S && S.lang === 'en';
  }

  function tx(de, en) {
    return isEn() ? en : de;
  }

  function safeEsc(v) {
    return typeof esc === 'function' ? esc(v == null ? '' : String(v)) : String(v == null ? '' : v);
  }

  function hasBridge() {
    return !!(window.AndroidBridge && typeof window.AndroidBridge.getFocusGuardStatus === 'function');
  }

  function isSupporter() {
    return typeof window.isBondSupporterUnlocked === 'function'
      ? window.isBondSupporterUnlocked()
      : !!(typeof S === 'object' && S && S.supporterUnlocked);
  }

  function isDarkNow() {
    if (typeof S === 'object' && S) {
      if (S.mode === 'dark') return true;
      if (S.mode === 'light') return false;
    }
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function ensureState() {
    if (typeof S !== 'object' || !S) return null;
    if (!S.focusGuard || typeof S.focusGuard !== 'object') {
      S.focusGuard = {};
    }
    const fg = S.focusGuard;
    if (typeof fg.enabled !== 'boolean') fg.enabled = false;
    if (fg.mode !== 'global' && fg.mode !== 'groups') fg.mode = 'global';
    if (fg.actionMode !== 'notify' && fg.actionMode !== 'lock' && fg.actionMode !== 'both') fg.actionMode = 'both';
    fg.globalWarnMinutes = Math.max(0, Math.min(600, Math.round(Number(fg.globalWarnMinutes) || 60)));
    fg.globalLockMinutes = Math.max(0, Math.min(720, Math.round(Number(fg.globalLockMinutes) || 90)));
    fg.bonusMinutes = Math.max(1, Math.min(10, Math.round(Number(fg.bonusMinutes) || 5)));
    fg.maxExtensionsPerDay = Math.max(1, Math.min(5, Math.round(Number(fg.maxExtensionsPerDay) || 1)));
    fg.hardcoreMode = !!fg.hardcoreMode && isSupporter();
    fg.cogRotateIdx = Math.max(0, Math.round(Number(fg.cogRotateIdx) || 0));
    fg.bodySetIdx = Math.max(0, Math.round(Number(fg.bodySetIdx) || 0));
    if (!Array.isArray(fg.globalExcludedPackages)) fg.globalExcludedPackages = [];
    if (!Array.isArray(fg.groups) || !fg.groups.length) {
      fg.groups = [
        { id: 'grp_social', name: 'Social Media', warnMinutes: 20, lockMinutes: 30, packages: [] }
      ];
    }
    return fg;
  }

  function getLogicalResetCountdown(nowMs) {
    const now = new Date(nowMs || Date.now());
    const reset = new Date(now.getTime());
    if (now.getHours() >= RESET_HOUR) reset.setDate(reset.getDate() + 1);
    reset.setHours(RESET_HOUR, 0, 0, 0);
    const diffMin = Math.max(1, Math.floor((reset.getTime() - now.getTime()) / 60000));
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    return isEn()
      ? (h > 0 ? `${h}h ${m}m until 04:00` : `${m}m until 04:00`)
      : (h > 0 ? `${h} Std. ${m} Min. bis 04:00` : `${m} Min. bis 04:00`);
  }

  window.v3FocusGuardGetStatus = function () {
    if (!hasBridge()) return null;
    try {
      const raw = window.AndroidBridge.getFocusGuardStatus();
      lastStatusCache = JSON.parse(raw || '{}');
      return lastStatusCache;
    } catch (_) {
      return lastStatusCache;
    }
  };

  window.v3FocusGuardGetSummary = function () {
    if (!hasBridge()) return null;
    try {
      const raw = window.AndroidBridge.getTodayScreenTimeSummary();
      lastSummaryCache = JSON.parse(raw || '{}');
      return lastSummaryCache;
    } catch (_) {
      return lastSummaryCache;
    }
  };

  window.v3FocusGuardSyncTheme = function () {
    if (!hasBridge() || typeof window.AndroidBridge.syncFocusGuardTheme !== 'function') return;
    try {
      const pal = ['petrol', 'gold', 'orange', 'pearl', 'slate'].includes(S?.palette) ? S.palette : 'petrol';
      const safePal = (pal === 'slate' && !isSupporter()) ? 'petrol' : pal;
      window.AndroidBridge.syncFocusGuardTheme(safePal, isDarkNow(), isEn() ? 'en' : 'de');
    } catch (_) {}
  };

  function getActiveSessionPin() {
    return Date.now() < verifiedPinUntilMs ? verifiedPinSession : '';
  }

  function clearSessionPin() {
    verifiedPinSession = '';
    verifiedPinUntilMs = 0;
  }

  function isHardcoreLocked(st) {
    const cur = st || window.v3FocusGuardGetStatus();
    return !!(cur && cur.hardcoreLockActive);
  }

  window.v3FocusGuardSync = function (pinArg) {
    const fg = ensureState();
    if (!fg || !hasBridge()) return false;
    const pal = ['petrol', 'gold', 'orange', 'pearl', 'slate'].includes(S?.palette) ? S.palette : 'petrol';
    const safePal = (pal === 'slate' && !isSupporter()) ? 'petrol' : pal;
    const payload = {
      enabled: !!fg.enabled,
      mode: fg.mode,
      actionMode: fg.actionMode,
      globalWarnMinutes: fg.globalWarnMinutes,
      globalLockMinutes: fg.globalLockMinutes,
      bonusMinutes: Math.max(1, Math.min(10, fg.bonusMinutes)),
      maxExtensionsPerDay: Math.max(1, Math.min(5, fg.maxExtensionsPerDay)),
      hardcoreMode: !!fg.hardcoreMode && isSupporter(),
      globalExcludedPackages: Array.isArray(fg.globalExcludedPackages) ? fg.globalExcludedPackages : [],
      groups: fg.groups.map(g => ({
        id: String(g.id || 'grp'),
        name: String(g.name || 'App-Gruppe'),
        warnMinutes: Math.max(0, Math.round(Number(g.warnMinutes) || 0)),
        lockMinutes: Math.max(0, Math.round(Number(g.lockMinutes) || 0)),
        packages: Array.isArray(g.packages) ? g.packages : []
      })),
      palette: safePal,
      isDark: isDarkNow(),
      lang: isEn() ? 'en' : 'de'
    };
    try {
      const usePin = pinArg || getActiveSessionPin() || '';
      const ok = (typeof window.AndroidBridge.saveFocusGuardConfigWithPin === 'function')
        ? window.AndroidBridge.saveFocusGuardConfigWithPin(JSON.stringify(payload), usePin)
        : window.AndroidBridge.saveFocusGuardConfig(JSON.stringify(payload));
      if (!ok) {
        try {
          const st = window.v3FocusGuardGetStatus();
          const nCfg = st && st.config;
          if (nCfg && typeof nCfg === 'object') {
            if (typeof nCfg.enabled === 'boolean') fg.enabled = nCfg.enabled;
            if (nCfg.mode === 'global' || nCfg.mode === 'groups') fg.mode = nCfg.mode;
            if (['notify', 'lock', 'both'].includes(nCfg.actionMode)) fg.actionMode = nCfg.actionMode;
            if (Number.isFinite(Number(nCfg.globalWarnMinutes))) fg.globalWarnMinutes = Math.max(0, Math.round(Number(nCfg.globalWarnMinutes)));
            if (Number.isFinite(Number(nCfg.globalLockMinutes))) fg.globalLockMinutes = Math.max(0, Math.round(Number(nCfg.globalLockMinutes)));
            if (Number.isFinite(Number(nCfg.bonusMinutes))) fg.bonusMinutes = Math.max(1, Math.min(10, Math.round(Number(nCfg.bonusMinutes))));
            if (Number.isFinite(Number(nCfg.maxExtensionsPerDay))) fg.maxExtensionsPerDay = Math.max(1, Math.min(5, Math.round(Number(nCfg.maxExtensionsPerDay))));
            if (typeof nCfg.hardcoreMode === 'boolean') fg.hardcoreMode = nCfg.hardcoreMode && isSupporter();
            if (Array.isArray(nCfg.globalExcludedPackages)) fg.globalExcludedPackages = nCfg.globalExcludedPackages;
            if (Array.isArray(nCfg.groups) && nCfg.groups.length) fg.groups = nCfg.groups;
            if (typeof save === 'function') save();
          }
        } catch (_) {}
        return false;
      }
      window.v3FocusGuardSyncTheme();
      return true;
    } catch (_) {
      return false;
    }
  };

  function getInstalledApps() {
    if (Array.isArray(installedAppsCache)) return installedAppsCache;
    if (!hasBridge() || typeof window.AndroidBridge.getInstalledLaunchableApps !== 'function') return [];
    try {
      const parsed = JSON.parse(window.AndroidBridge.getInstalledLaunchableApps() || '[]');
      installedAppsCache = Array.isArray(parsed) ? parsed : [];
      return installedAppsCache;
    } catch (_) {
      return [];
    }
  }

  function ensureNotHardcoreLockedOrWarn() {
    if (isHardcoreLocked()) {
      if (typeof toast === 'function') {
        toast(tx(
          'Hardcore-Modus aktiv: Während einer aktiven Sperre hilft auch der PIN nicht — nur Training oder 04:00 Uhr.',
          'Hardcore Mode active: even PIN cannot bypass an active lock — workout or 04:00 AM only.'
        ));
      }
      return false;
    }
    return true;
  }

  function ensureUnlockedOrWarn() {
    return ensureNotHardcoreLockedOrWarn();
  }

  function requirePinIfNeeded(actionTitle, callback) {
    const fg = ensureState();
    const st = window.v3FocusGuardGetStatus();
    if (isHardcoreLocked(st)) {
      ensureNotHardcoreLockedOrWarn();
      if (typeof render === 'function') render();
      return;
    }
    if (!fg || !fg.enabled || !st?.pinSet) {
      callback('');
      return;
    }
    const cached = getActiveSessionPin();
    if (cached) {
      callback(cached);
      return;
    }
    window.v3FgOpenEditPinModal(actionTitle, callback);
  }

  window.v3FgOpenEditPinModal = function (actionTitle, callback) {
    window._fgPendingPinCb = callback;
    if (typeof v27Modal !== 'function') {
      callback('');
      return;
    }
    discQuoteIdx = Math.floor(Math.random() * DISCIPLINE_QUOTES.length);
    const q = DISCIPLINE_QUOTES[discQuoteIdx];
    v27Modal(`
      <h2 style="margin-bottom:4px">🔐 ${tx('PIN bestätigen', 'Confirm PIN')}</h2>
      <p class="mu" style="font-size:12.5px;margin:0 0 8px">${safeEsc(actionTitle || tx('Änderung an der aktiven Bildschirmzeit', 'Change active Screen Time settings'))}</p>
      <div class="v3-mind-quote" style="margin:6px 0 10px;cursor:pointer" onclick="v3FgCycleDisciplineQuote()">
        <div id="fgDiscQuoteTxt">„${safeEsc(isEn() ? q.en : q.de)}“</div>
      </div>
      <input id="fgEditPinInput" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="margin-bottom:8px;text-align:center;font-size:22px;letter-spacing:8px">
      <div id="fgEditPinErr" style="color:var(--mc);font-size:12.5px;min-height:18px;margin-bottom:8px"></div>
      <div class="r" style="gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3FgConfirmEditPin()">✓ ${tx('Bestätigen', 'Confirm')}</button>
        <button type="button" class="chip" onclick="window._fgPendingPinCb=null;v27CloseModal();render()">${tx('Abbrechen', 'Cancel')}</button>
      </div>
    `, false);
    setTimeout(() => document.getElementById('fgEditPinInput')?.focus(), 100);
  };

  window.v3FgConfirmEditPin = function () {
    const pin = (document.getElementById('fgEditPinInput')?.value || '').trim();
    const err = document.getElementById('fgEditPinErr');
    if (isHardcoreLocked()) {
      if (err) err.textContent = tx('Hardcore-Modus aktiv: PIN hilft während einer Sperre nicht.', 'Hardcore Mode active: PIN cannot bypass a lock.');
      return;
    }
    const ok = hasBridge() && window.AndroidBridge.verifyFocusGuardPin(pin);
    if (!ok) {
      if (err) err.textContent = tx('Falscher PIN.', 'Wrong PIN.');
      return;
    }
    verifiedPinSession = pin;
    verifiedPinUntilMs = Date.now() + 180000;
    const cb = window._fgPendingPinCb;
    window._fgPendingPinCb = null;
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof cb === 'function') cb(pin);
  };

  function persistAndSync(pinArg) {
    if (typeof save === 'function') save();
    window.v3FocusGuardSync(pinArg);
    if (typeof render === 'function') render();
  }

  // --- Settings actions ---
  window.v3FgGetStats = function () {
    if (!hasBridge() || typeof window.AndroidBridge.getFocusGuardStats !== 'function') return null;
    try {
      const raw = window.AndroidBridge.getFocusGuardStats();
      lastStatsCache = JSON.parse(raw || '{}');
      return lastStatsCache;
    } catch (_) {
      return lastStatsCache;
    }
  };

  function enableFocusGuardNow(st) {
    const fg = ensureState();
    if (!fg) return;
    fg.enabled = true;
    pendingEnableAfterPerm = false;
    if (fg.actionMode !== 'lock' && !st?.notifPerm && typeof window.AndroidBridge?.requestNotificationPermission === 'function') {
      try { window.AndroidBridge.requestNotificationPermission(); } catch (_) {}
    }
    persistAndSync();
    if (fg.actionMode !== 'notify' && !st?.overlayPerm) {
      if (typeof toast === 'function') {
        toast(tx(
          '✓ Messung aktiv · Stufe 1. Für das Sperr-Overlay noch „2. Overlay-Recht“ erlauben.',
          '✓ Tracking active · Stage 1. For lock overlay, grant “2. Overlay access”.'
        ));
      }
    } else if (typeof toast === 'function') {
      toast(tx('✓ Bildschirmzeit aktiviert · Reset 04:00 Uhr', '✓ Screen Time enabled · resets 04:00'));
    }
  }

  window.v3FgConfirmFirstLockWarning = function (actionKind, pendingMode) {
    const fg = ensureState();
    if (!fg) return;
    fg.lockWarningAck = true;
    if (typeof save === 'function') save();
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (actionKind === 'mode' && pendingMode) {
      fg.actionMode = pendingMode;
      persistAndSync();
    } else {
      const st = window.v3FocusGuardGetStatus();
      if (!st?.usagePerm) {
        pendingEnableAfterPerm = true;
        if (typeof toast === 'function') {
          toast(tx(
            'Stufe 1: Bitte jetzt „Zugriff auf Nutzungsdaten“ erlauben — Bildschirmzeit aktiviert sich danach automatisch.',
            'Stage 1: Please allow Usage Access — Screen Time will activate automatically afterwards.'
          ));
        }
        try { window.AndroidBridge.openUsageStatsSettings(); } catch (_) {}
        if (typeof render === 'function') render();
      } else {
        enableFocusGuardNow(st);
      }
    }
  };

  window.v3FgOpenFirstLockWarningModal = function (actionKind, pendingMode) {
    if (typeof v27Modal !== 'function') {
      window.v3FgConfirmFirstLockWarning(actionKind, pendingMode);
      return;
    }
    v27Modal(`
      <h2 style="margin-bottom:6px">🛡️ ${tx('Hinweis zur App-Sperre', 'About App Lock')}</h2>
      <p style="font-size:13px;line-height:1.45;margin:0 0 10px">${tx(
        'So funktioniert der Bildschirmzeit-Schutz — je nach gewählter Stufe:',
        'How Screen Time protection works — depending on your chosen level:'
      )}</p>
      <div style="padding:10px 12px;border-radius:12px;background:var(--surface-2);border:1px solid var(--bd);font-size:12.5px;line-height:1.5;margin-bottom:12px">
        <div>• <b>${tx('Ohne PIN:', 'Without PIN:')}</b> ${tx('Bildschirmzeit lässt sich jederzeit abschalten oder auf „Nur Hinweis“ umstellen, um eine Sperre zu lösen.', 'You can turn Screen Time off anytime or switch to “Notify only” to lift a lock.')}</div>
        <div style="margin-top:5px">• <b>${tx('Mit 4-stelligem PIN:', 'With 4-digit PIN:')}</b> ${tx('Abschalten, Umschalten auf „Nur Hinweis“ sowie Änderungen an Zeiten, Modus und App-Gruppen sind durch deinen PIN geschützt — eine aktive Sperre lässt sich nur mit PIN oder Training aufheben.', 'Disabling, switching to “Notify only”, and edits to times, mode, or app groups require your PIN — an active lock can only be lifted with PIN or a workout.')}</div>
        <div style="margin-top:5px">• <b>${tx('Hardcore-Modus · Supporter:', 'Hardcore Mode · Supporter:')}</b> ${tx('Nur im Hardcore-Modus hilft während einer aktiven Sperre <b>auch der PIN nicht</b> — entsperren geht ausschließlich über eine kurze BOND-Übung (max. 10 Min.) oder ab 04:00 Uhr.', 'Only in Hardcore Mode does <b>even your PIN not help</b> during an active lock — unlock strictly via a short BOND workout (max 10 min) or at 04:00 AM.')}</div>
        <div style="margin-top:5px">• <b>${tx('Notfall-Sicherheit:', 'Safety whitelist:')}</b> ${tx('Telefon, Notruf, Android-Einstellungen, Startbildschirm und BOND bleiben immer erreichbar.', 'Phone, emergency, Android Settings, Home screen, and BOND always stay accessible.')}</div>
      </div>
      <div class="r" style="gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3FgConfirmFirstLockWarning('${safeEsc(actionKind)}','${safeEsc(pendingMode || '')}')">✓ ${tx('Verstanden & aktivieren', 'Understood & enable')}</button>
        <button type="button" class="chip" onclick="v27CloseModal();render()">${tx('Abbrechen', 'Cancel')}</button>
      </div>
    `, false);
  };

  window.v3FgToggleEnabled = function (wantOn) {
    const fg = ensureState();
    if (!fg) return;
    const st = window.v3FocusGuardGetStatus();
    if (wantOn) {
      // Always show the protection info popup when enabling Screen Time
      window.v3FgOpenFirstLockWarningModal('enable', '');
      if (typeof render === 'function') render();
      return;
    } else {
      if (!ensureNotHardcoreLockedOrWarn()) {
        if (typeof render === 'function') render();
        return;
      }
      window.v3FgOpenDisableWithPinModal(!!st?.pinSet);
    }
  };

  window.v3FgSetField = function (key, value) {
    const fg = ensureState();
    if (!fg) return;
    const st = window.v3FocusGuardGetStatus();
    if (key === 'hardcoreMode' && value && !isSupporter()) {
      if (typeof render === 'function') render();
      if (typeof window.bondOpenSupporterModal === 'function') window.bondOpenSupporterModal('hardcore');
      return;
    }
    const hcLocked = isHardcoreLocked(st);
    const warnReached = !!(st && st.warnOrLockReached);
    if (key === 'mode' && fg.enabled && value !== fg.mode && warnReached) {
      if (typeof toast === 'function') {
        toast(tx(
          'Moduswechsel gesperrt, sobald heute die Hinweiszeit erreicht wurde · Reset um 04:00 Uhr.',
          'Mode switch locked once today’s warning threshold is reached · Resets at 04:00.'
        ));
      }
      if (typeof render === 'function') render();
      return;
    }
    if (hcLocked) {
      if (key === 'mode' || (key === 'actionMode' && value === 'notify') ||
          (key === 'globalLockMinutes' && (Number(value) === 0 || Number(value) > fg.globalLockMinutes)) ||
          (key === 'bonusMinutes' && Number(value) > fg.bonusMinutes) ||
          (key === 'maxExtensionsPerDay' && Number(value) > fg.maxExtensionsPerDay) ||
          (key === 'hardcoreMode' && !value)) {
        ensureNotHardcoreLockedOrWarn();
        if (typeof render === 'function') render();
        return;
      }
    }
    const protectedKeys = ['mode', 'actionMode', 'globalWarnMinutes', 'globalLockMinutes', 'bonusMinutes', 'maxExtensionsPerDay'];
    const isProtected = fg.enabled && (protectedKeys.includes(key) || (key === 'hardcoreMode' && !value));
    const apply = (pin) => {
      if (key === 'mode') fg.mode = value === 'groups' ? 'groups' : 'global';
      else if (key === 'actionMode') fg.actionMode = ['notify', 'lock', 'both'].includes(value) ? value : 'both';
      else if (key === 'globalWarnMinutes') fg.globalWarnMinutes = Math.max(0, Math.min(600, Math.round(Number(value) || 0)));
      else if (key === 'globalLockMinutes') fg.globalLockMinutes = Math.max(0, Math.min(720, Math.round(Number(value) || 0)));
      else if (key === 'bonusMinutes') fg.bonusMinutes = Math.max(1, Math.min(10, Math.round(Number(value) || 5)));
      else if (key === 'maxExtensionsPerDay') fg.maxExtensionsPerDay = Math.max(1, Math.min(5, Math.round(Number(value) || 1)));
      else if (key === 'hardcoreMode') fg.hardcoreMode = !!value;
      persistAndSync(pin);
    };
    if (isProtected) {
      const labelMap = {
        mode: tx('Überwachungs-Modus ändern', 'Change monitoring mode'),
        actionMode: tx('Reaktion bei Limit ändern', 'Change limit action'),
        globalWarnMinutes: tx('Hinweis-Zeit ändern', 'Change warning time'),
        globalLockMinutes: tx('Sperr-Zeit ändern', 'Change lock time'),
        bonusMinutes: tx('Bonus-Zeitfenster ändern', 'Change bonus time'),
        maxExtensionsPerDay: tx('Max. Freischaltungen ändern', 'Change max unlocks'),
        hardcoreMode: tx('Hardcore-Modus deaktivieren', 'Disable Hardcore Mode')
      };
      requirePinIfNeeded(labelMap[key] || tx('Einstellung ändern', 'Change setting'), apply);
    } else {
      apply('');
    }
  };

  window.v3FgAddGroup = function () {
    const fg = ensureState();
    if (!fg) return;
    const id = 'grp_' + Date.now();
    fg.groups.push({
      id,
      name: tx('Neue Gruppe', 'New group'),
      warnMinutes: 20,
      lockMinutes: 30,
      packages: []
    });
    persistAndSync();
    window.v3FgOpenGroupAppsModal(id);
  };

  window.v3FgDeleteGroup = function (groupId) {
    const fg = ensureState();
    if (!fg) return;
    if (!ensureNotHardcoreLockedOrWarn()) return;
    if (fg.groups.length <= 1) {
      if (typeof toast === 'function') toast(tx('Mindestens eine Gruppe bleibt bestehen.', 'Keep at least one group.'));
      return;
    }
    requirePinIfNeeded(tx('App-Gruppe löschen', 'Delete app group'), (pin) => {
      fg.groups = fg.groups.filter(g => g.id !== groupId);
      persistAndSync(pin);
    });
  };

  window.v3FgUpdateGroup = function (groupId, field, value) {
    const fg = ensureState();
    if (!fg) return;
    const g = fg.groups.find(x => x.id === groupId);
    if (!g) return;
    if (isHardcoreLocked() && field === 'lockMinutes' && (Number(value) === 0 || Number(value) > g.lockMinutes)) {
      ensureNotHardcoreLockedOrWarn();
      if (typeof render === 'function') render();
      return;
    }
    const apply = (pin) => {
      if (field === 'name') g.name = String(value || '').trim().slice(0, 32) || 'App-Gruppe';
      else if (field === 'warnMinutes') g.warnMinutes = Math.max(0, Math.min(600, Math.round(Number(value) || 0)));
      else if (field === 'lockMinutes') g.lockMinutes = Math.max(0, Math.min(720, Math.round(Number(value) || 0)));
      if (typeof save === 'function') save();
      window.v3FocusGuardSync(pin);
      if (typeof render === 'function') render();
    };
    if (fg.enabled && (field === 'warnMinutes' || field === 'lockMinutes')) {
      requirePinIfNeeded(tx('Gruppen-Limit ändern', 'Change group limit'), apply);
    } else {
      apply('');
    }
  };

  window.v3FgOpenGroupAppsModal = function (groupId) {
    const fg = ensureState();
    if (!fg || typeof v27Modal !== 'function') return;
    const g = fg.groups.find(x => x.id === groupId);
    if (!g) return;
    const apps = getInstalledApps();
    const sel = new Set(g.packages || []);
    const hcLocked = isHardcoreLocked();

    window._fgActivePickerGroup = groupId;
    window._fgPickerFilter = '';

    function renderRows(q) {
      const s = String(q || '').toLowerCase().trim();
      const filtered = apps.filter(a => !s || a.label.toLowerCase().includes(s) || a.pkg.toLowerCase().includes(s));
      if (!filtered.length) {
        return `<p class="mu" style="font-size:13px">${apps.length ? tx('Keine Treffer.', 'No matches.') : tx('Keine weiteren Apps gefunden.', 'No launchable apps found.')}</p>`;
      }
      return filtered.map(a => {
        const checked = sel.has(a.pkg);
        return `
          <label class="settingsRow" style="padding:8px 2px;border-bottom:1px solid var(--bd);gap:10px;cursor:${(hcLocked && checked) ? 'not-allowed' : 'pointer'}">
            <input type="checkbox" style="width:20px;height:20px;flex:none" ${checked ? 'checked' : ''} ${(hcLocked && checked) ? 'disabled' : ''} onchange="v3FgToggleAppInGroup('${safeEsc(groupId)}','${safeEsc(a.pkg)}',this.checked)">
            <span style="flex:1;min-width:0">
              <b style="display:block;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${safeEsc(a.label)}</b>
              <small class="mu" style="font-size:11px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${safeEsc(a.pkg)}</small>
            </span>
          </label>`;
      }).join('');
    }

    window.v3FgFilterAppsModal = function (val) {
      const el = document.getElementById('v3FgAppsList');
      if (el) el.innerHTML = renderRows(val);
    };

    v27Modal(`
      <h2 style="margin-bottom:4px">${tx('Apps für', 'Apps for')} „${safeEsc(g.name)}“</h2>
      <p class="mu" style="font-size:12px;margin:0 0 10px">${tx('Systemkritische Apps (Telefon, Notruf, Einstellungen, Play Store, BOND) sind automatisch geschützt und nicht sperrbar.', 'System-critical apps (Phone, Emergency, Settings, Play Store, BOND) are always whitelisted.')}</p>
      <input type="search" placeholder="${tx('App suchen...', 'Search apps...')}" oninput="v3FgFilterAppsModal(this.value)" style="margin-bottom:8px">
      <div id="v3FgAppsList" style="max-height:52vh;overflow:auto">${renderRows('')}</div>
      <button type="button" class="b" style="width:100%;margin-top:12px" onclick="v27CloseModal();render()">${tx('Fertig', 'Done')}</button>
    `, true);
  };

  window.v3FgToggleAppInGroup = function (groupId, pkg, checked) {
    const fg = ensureState();
    if (!fg) return;
    const g = fg.groups.find(x => x.id === groupId);
    if (!g) return;
    if (!checked && isHardcoreLocked()) {
      ensureNotHardcoreLockedOrWarn();
      return;
    }
    const apply = (pin) => {
      const set = new Set(g.packages || []);
      if (checked) set.add(pkg);
      else set.delete(pkg);
      g.packages = [...set];
      if (typeof save === 'function') save();
      window.v3FocusGuardSync(pin);
    };
    if (fg.enabled && !checked) {
      requirePinIfNeeded(tx('App aus Gruppe entfernen', 'Remove app from group'), (pin) => {
        apply(pin);
        window.v3FgOpenGroupAppsModal(groupId);
      });
    } else {
      apply('');
    }
  };

  window.v3FgOpenSetPinModal = function (enableAfter) {
    if (typeof v27Modal !== 'function') return;
    if (!ensureUnlockedOrWarn()) return;
    const pinSet = hasBridge() && window.AndroidBridge.isFocusGuardPinSet();
    v27Modal(`
      <h2 style="margin-bottom:4px">🔐 ${pinSet ? tx('Fokus-PIN ändern', 'Change Focus PIN') : tx('4-stelligen PIN festlegen', 'Set 4-digit PIN')}</h2>
      <p class="mu" style="font-size:12.5px;margin:0 0 12px">${tx(
        'Schützt bei aktiver Bildschirmzeit das Abschalten, Umschalten auf „Nur Hinweis“ sowie Zeiten, Modus und App-Gruppen. Nur im Hardcore-Modus hilft während einer aktiven Sperre auch der PIN nicht.',
        'Protects disabling, switching to “Notify only”, and editing times, mode, or app groups while Screen Time is active. Only in Hardcore Mode does even the PIN not unlock an active lock.'
      )}</p>
      ${pinSet ? `<label style="display:block;font-size:12px;margin-bottom:4px">${tx('Bisheriger PIN', 'Current PIN')}</label><input id="fgOldPin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="margin-bottom:10px;text-align:center;font-size:20px;letter-spacing:8px">` : ''}
      <label style="display:block;font-size:12px;margin-bottom:4px">${tx('Neuer 4-stelliger PIN', 'New 4-digit PIN')}</label>
      <input id="fgNewPin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="margin-bottom:10px;text-align:center;font-size:20px;letter-spacing:8px">
      <label style="display:block;font-size:12px;margin-bottom:4px">${tx('PIN wiederholen', 'Confirm PIN')}</label>
      <input id="fgNewPin2" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="margin-bottom:12px;text-align:center;font-size:20px;letter-spacing:8px">
      <div id="fgPinErr" style="color:var(--mc);font-size:12.5px;min-height:18px;margin-bottom:8px"></div>
      <div class="r" style="gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3FgSavePin(${enableAfter ? 'true' : 'false'})">${tx('PIN speichern', 'Save PIN')}</button>
        <button type="button" class="chip" onclick="v27CloseModal()">${tx('Abbrechen', 'Cancel')}</button>
      </div>
    `, true);
  };

  window.v3FgSavePin = function (enableAfter) {
    const oldPin = document.getElementById('fgOldPin')?.value || '';
    const p1 = (document.getElementById('fgNewPin')?.value || '').trim();
    const p2 = (document.getElementById('fgNewPin2')?.value || '').trim();
    const err = document.getElementById('fgPinErr');
    if (!/^\d{4}$/.test(p1)) {
      if (err) err.textContent = tx('Bitte genau 4 Ziffern eingeben.', 'Please enter exactly 4 digits.');
      return;
    }
    if (p1 !== p2) {
      if (err) err.textContent = tx('Die beiden PINs stimmen nicht überein.', 'The two PINs do not match.');
      return;
    }
    const ok = hasBridge() && window.AndroidBridge.setFocusGuardPin(oldPin, p1);
    if (!ok) {
      if (err) err.textContent = tx('PIN konnte nicht gespeichert werden (alter PIN falsch oder Sperre aktiv).', 'Could not save PIN (wrong current PIN or lock active).');
      return;
    }
    if (enableAfter) {
      const fg = ensureState();
      if (fg) fg.enabled = true;
      persistAndSync();
    }
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof toast === 'function') toast(enableAfter ? tx('✓ PIN gespeichert & Bildschirmzeit aktiviert', '✓ PIN saved & Screen Time enabled') : tx('✓ PIN aktualisiert', '✓ PIN updated'));
    if (typeof render === 'function') render();
  };

  window.v3FgCycleDisciplineQuote = function () {
    discQuoteIdx = (discQuoteIdx + 1) % DISCIPLINE_QUOTES.length;
    const el = document.getElementById('fgDiscQuoteTxt');
    if (el) {
      const q = DISCIPLINE_QUOTES[discQuoteIdx];
      el.textContent = '„' + (isEn() ? q.en : q.de) + '“';
    }
  };

  window.v3FgOpenDisableWithPinModal = function (pinRequired) {
    if (typeof v27Modal !== 'function') return;
    if (!ensureUnlockedOrWarn()) return;
    const needPin = (typeof pinRequired === 'boolean')
      ? pinRequired
      : !!(hasBridge() && window.AndroidBridge.isFocusGuardPinSet());
    const stats = window.v3FgGetStats() || {};
    const curStreak = Number(stats.streakDays) || 0;
    discQuoteIdx = Math.floor(Math.random() * DISCIPLINE_QUOTES.length);
    const q = DISCIPLINE_QUOTES[discQuoteIdx];

    clearInterval(pinCooldownTimer);
    pinCooldownSec = needPin ? 20 : 0;

    v27Modal(`
      <h2 style="margin-bottom:4px">${needPin ? '🔐' : '⏸'} ${tx('Bildschirmzeit abschalten', 'Disable Screen Time')}</h2>
      <div class="v3-mind-quote" style="margin:8px 0 10px;cursor:pointer" onclick="v3FgCycleDisciplineQuote()">
        <div id="fgDiscQuoteTxt">„${safeEsc(isEn() ? q.en : q.de)}“</div>
        <div class="mu" style="font-size:11px;font-weight:400;margin-top:4px">${tx('Tippen für den nächsten Disziplin-Impuls', 'Tap for another discipline prompt')}</div>
      </div>
      ${curStreak > 0 ? `<div style="padding:8px 10px;border-radius:10px;background:color-mix(in srgb,var(--mc) 12%,var(--card));border:1px solid color-mix(in srgb,var(--mc) 35%,transparent);font-size:12px;margin-bottom:10px">
        ⚠️ ${tx(
          `Abschalten setzt deinen aktuellen Streak von <b>${curStreak} ${curStreak === 1 ? 'Tag' : 'Tagen'}</b> auf 0 zurück. Kurze Trainings-Freischaltungen lassen den Streak unberührt.`,
          `Disabling resets your current streak of <b>${curStreak} ${curStreak === 1 ? 'day' : 'days'}</b> to 0. Short workout unlocks never break your streak.`
        )}
      </div>` : ''}
      ${needPin ? `
        <p class="mu" style="font-size:12px;margin:0 0 8px">${tx(
          'Kurze Atempause vor dem Abschalten: Überprüfe in Ruhe, ob du dir selbst treu bleiben möchtest.',
          'Short mindful pause before disabling: check calmly whether you want to stay true to your goal.'
        )}</p>
        <input id="fgDisablePin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="margin-bottom:10px;text-align:center;font-size:22px;letter-spacing:8px">
      ` : `
        <p class="mu" style="font-size:12.5px;margin:0 0 10px">${tx(
          'Kein PIN gesetzt — du kannst Bildschirmzeit außerhalb einer aktiven Sperre direkt abschalten.',
          'No PIN set — you can turn Screen Time off directly outside an active lock.'
        )}</p>
      `}
      <div id="fgDisableErr" style="color:var(--mc);font-size:12.5px;min-height:18px;margin-bottom:8px"></div>
      <div class="r" style="gap:8px">
        <button type="button" id="fgDisableConfirmBtn" class="b" style="flex:1;${needPin ? 'opacity:.55' : ''}" ${needPin ? 'disabled' : ''} onclick="v3FgConfirmDisable(${needPin ? 'true' : 'false'})">${needPin ? tx('Warte 20 Sek.…', 'Wait 20s…') : tx('Komplett abschalten', 'Turn off completely')}</button>
        <button type="button" class="chip" onclick="clearInterval(window._fgPinCd);v27CloseModal()">${tx('Aktiv lassen', 'Keep active')}</button>
      </div>
    `, true);

    if (needPin) {
      pinCooldownTimer = setInterval(() => {
        pinCooldownSec--;
        const btn = document.getElementById('fgDisableConfirmBtn');
        if (!btn) { clearInterval(pinCooldownTimer); return; }
        if (pinCooldownSec <= 0) {
          clearInterval(pinCooldownTimer);
          btn.disabled = false;
          btn.style.opacity = '1';
          btn.textContent = tx('Mit PIN abschalten', 'Disable with PIN');
        } else {
          btn.textContent = tx(`Warte ${pinCooldownSec} Sek.…`, `Wait ${pinCooldownSec}s…`);
        }
      }, 1000);
      window._fgPinCd = pinCooldownTimer;
    }
  };

  window.v3FgConfirmDisable = function (needPin) {
    const pin = needPin ? (document.getElementById('fgDisablePin')?.value || '').trim() : '';
    const err = document.getElementById('fgDisableErr');
    if (isHardcoreLocked()) {
      if (err) err.textContent = tx('Hardcore-Sperre aktiv! Auch der PIN hilft während der Sperre nicht.', 'Hardcore lock active! Even PIN cannot bypass an active lock.');
      return;
    }
    const ok = hasBridge() && window.AndroidBridge.disableFocusGuardWithPin(pin);
    if (!ok) {
      if (err) err.textContent = tx('PIN falsch oder Hardcore-Sperre aktiv.', 'Wrong PIN or Hardcore lock active.');
      return;
    }
    const fg = ensureState();
    if (fg) fg.enabled = false;
    clearSessionPin();
    clearInterval(pinCooldownTimer);
    if (typeof save === 'function') save();
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof toast === 'function') toast(tx('Bildschirmzeit komplett deaktiviert', 'Screen Time turned off'));
    if (typeof render === 'function') render();
  };

  window.v3FgOpenGlobalExcludeModal = function () {
    const fg = ensureState();
    if (!fg || typeof v27Modal !== 'function') return;
    const apps = getInstalledApps();
    const sel = new Set(fg.globalExcludedPackages || []);
    const st = window.v3FocusGuardGetStatus() || {};
    const freezeAdd = !!(fg.enabled && (st.warnOrLockReached || st.hardcoreLockActive));

    function renderRows(q) {
      const s = String(q || '').toLowerCase().trim();
      const filtered = apps.filter(a => !s || a.label.toLowerCase().includes(s) || a.pkg.toLowerCase().includes(s));
      if (!filtered.length) {
        return `<p class="mu" style="font-size:13px">${apps.length ? tx('Keine Treffer.', 'No matches.') : tx('Keine weiteren Apps gefunden.', 'No launchable apps found.')}</p>`;
      }
      return filtered.map(a => {
        const checked = sel.has(a.pkg);
        const disableAdd = freezeAdd && !checked;
        return `
          <label class="settingsRow" style="padding:8px 2px;border-bottom:1px solid var(--bd);gap:10px;cursor:${disableAdd ? 'not-allowed' : 'pointer'}">
            <input type="checkbox" style="width:20px;height:20px;flex:none" ${checked ? 'checked' : ''} ${disableAdd ? 'disabled' : ''} onchange="v3FgToggleGlobalExclude('${safeEsc(a.pkg)}',this.checked)">
            <span style="flex:1;min-width:0">
              <b style="display:block;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${safeEsc(a.label)}</b>
              <small class="mu" style="font-size:11px;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${safeEsc(a.pkg)}</small>
            </span>
          </label>`;
      }).join('');
    }

    window.v3FgFilterGlobalExclude = function (val) {
      const el = document.getElementById('v3FgGlobalExList');
      if (el) el.innerHTML = renderRows(val);
    };

    v27Modal(`
      <h2 style="margin-bottom:4px">🛡️ ${tx('Nie sperren · Ausnahmen', 'Never lock · Exceptions')}</h2>
      <p class="mu" style="font-size:12px;margin:0 0 10px">${freezeAdd
        ? tx('Hinweis-/Sperrzeit heute erreicht: Neue Ausnahmen sind erst nach 04:00 Uhr hinzufügbar.', 'Warning/lock reached today: new exceptions can only be added after 04:00.')
        : tx('Ausgewählte Apps werden bei erreichter Gesamtzeit niemals gesperrt.', 'Selected apps are never blocked when total screen time hits the limit.')}</p>
      <input type="search" placeholder="${tx('App suchen...', 'Search apps...')}" oninput="v3FgFilterGlobalExclude(this.value)" style="margin-bottom:8px">
      <div id="v3FgGlobalExList" style="max-height:52vh;overflow:auto">${renderRows('')}</div>
      <button type="button" class="b" style="width:100%;margin-top:12px" onclick="v27CloseModal();render()">${tx('Fertig', 'Done')}</button>
    `, true);
  };

  window.v3FgToggleGlobalExclude = function (pkg, checked) {
    const fg = ensureState();
    if (!fg) return;
    const st = window.v3FocusGuardGetStatus() || {};
    if (checked && fg.enabled && (st.warnOrLockReached || st.hardcoreLockActive)) {
      if (typeof toast === 'function') toast(tx('Neue Ausnahmen sind ab erreichter Hinweiszeit bis 04:00 Uhr gesperrt.', 'New exceptions are locked once today’s warning threshold is reached.'));
      window.v3FgOpenGlobalExcludeModal();
      return;
    }
    const apply = (pin) => {
      const set = new Set(fg.globalExcludedPackages || []);
      if (checked) set.add(pkg);
      else set.delete(pkg);
      fg.globalExcludedPackages = [...set];
      if (typeof save === 'function') save();
      window.v3FocusGuardSync(pin);
    };
    if (fg.enabled && checked) {
      requirePinIfNeeded(tx('App von Gesamt-Sperre ausnehmen', 'Exempt app from global lock'), (pin) => {
        apply(pin);
        window.v3FgOpenGlobalExcludeModal();
      });
    } else {
      apply('');
    }
  };

  window.v3FgOpenRemovePinModal = function () {
    if (typeof v27Modal !== 'function') return;
    if (!ensureUnlockedOrWarn()) return;
    v27Modal(`
      <h2 style="margin-bottom:4px">🔓 ${tx('PIN entfernen', 'Remove PIN')}</h2>
      <p class="mu" style="font-size:12.5px;margin:0 0 10px">${tx('Gib deinen aktuellen 4-stelligen PIN ein, um den PIN-Schutz zu entfernen.', 'Enter your current 4-digit PIN to remove PIN protection.')}</p>
      <input id="fgRemOldPin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" style="margin-bottom:10px;text-align:center;font-size:22px;letter-spacing:8px">
      <div id="fgRemErr" style="color:var(--mc);font-size:12.5px;min-height:18px;margin-bottom:8px"></div>
      <div class="r" style="gap:8px">
        <button type="button" class="b" style="flex:1" onclick="v3FgConfirmRemovePin()">${tx('PIN entfernen', 'Remove PIN')}</button>
        <button type="button" class="chip" onclick="v27CloseModal()">${tx('Abbrechen', 'Cancel')}</button>
      </div>
    `, true);
  };

  window.v3FgConfirmRemovePin = function () {
    const oldPin = (document.getElementById('fgRemOldPin')?.value || '').trim();
    const err = document.getElementById('fgRemErr');
    const ok = hasBridge() && typeof window.AndroidBridge.clearFocusGuardPin === 'function' && window.AndroidBridge.clearFocusGuardPin(oldPin);
    if (!ok) {
      if (err) err.textContent = tx('PIN falsch oder Sperre aktiv.', 'Wrong PIN or lock active.');
      return;
    }
    if (typeof v27CloseModal === 'function') v27CloseModal();
    if (typeof toast === 'function') toast(tx('PIN entfernt', 'PIN removed'));
    if (typeof render === 'function') render();
  };

  // --- Verified Bonus Grant ---
  function grantVerifiedBonus(sourceLabel) {
    const fg = ensureState();
    const bonusMin = fg ? fg.bonusMinutes : 5;
    if (!hasBridge()) {
      if (typeof toast === 'function') toast(`✓ ${sourceLabel} abgeschlossen (Vorschau)`);
      return true;
    }
    const ok = window.AndroidBridge.grantFocusBonusWindow();
    if (ok) {
      if (typeof toast === 'function') {
        toast(tx(
          `✓ ${sourceLabel} erledigt · +${bonusMin} Min. freigeschaltet`,
          `✓ ${sourceLabel} completed · +${bonusMin} min unlocked`
        ));
      }
      if (typeof render === 'function') render();
      return true;
    }
    if (typeof toast === 'function') {
      toast(tx(
        'Dein heutiges Trainings-Bonuslimit ist bereits aufgebraucht (Reset 04:00 Uhr).',
        'Your daily workout unlock limit is already used up (resets 04:00).'
      ));
    }
    return false;
  }

  // --- Challenge 1: Cognitive (rotating) ---
  window.v3FocusStartCognitiveUnlock = function () {
    const fg = ensureState();
    if (!fg || typeof window.v3CogStartSingleForFocusUnlock !== 'function') {
      if (typeof go === 'function') go('mind');
      return;
    }
    const ids = typeof window.v3CogGetDrillIds === 'function' ? window.v3CogGetDrillIds() : ['stroop'];
    const drillId = ids[fg.cogRotateIdx % ids.length];
    fg.cogRotateIdx = (fg.cogRotateIdx + 1) % Math.max(1, ids.length);
    if (typeof save === 'function') save();
    window.v3CogStartSingleForFocusUnlock(drillId, () => {
      grantVerifiedBonus(tx('Kognitiv-Runde', 'Cognitive drill'));
    });
  };

  // --- Challenge 2: Mind Prompt (>= 100 real characters) ---
  function measureRealText(raw) {
    const trimmed = String(raw || '').trim();
    const collapsed = trimmed.replace(/(.)\1{3,}/g, '$1$1').replace(/\s+/g, ' ');
    const chars = collapsed.length;
    const uniqueChars = new Set(collapsed.replace(/\s+/g, '').toLowerCase()).size;
    const words = collapsed ? collapsed.split(' ').filter(w => w.length >= 2).length : 0;
    const valid = trimmed.length >= MIND_MIN_CHARS && chars >= (MIND_MIN_CHARS - 8) && uniqueChars >= 12 && words >= 12;
    return { chars: trimmed.length, uniqueChars, words, valid };
  }

  window.v3FocusStartMindUnlock = function () {
    if (typeof v27Modal !== 'function') return;
    const rndPrompt = FALLBACK_MIND_PROMPTS[Math.floor(Math.random() * FALLBACK_MIND_PROMPTS.length)];
    const imp = (!isEn() && typeof window.v3GetDailyMindImpulse === 'function')
      ? window.v3GetDailyMindImpulse()
      : null;
    const promptObj = (imp && Math.random() < 0.45 && imp.reflectionQuestion)
      ? {
          title: imp.moduleTitle || 'Mind-Impuls',
          quote: imp.permissionThought || rndPrompt.quote,
          question: imp.reflectionQuestion
        }
      : rndPrompt;

    window._fgMindPromptObj = promptObj;
    v27Modal(`
      <h2 style="margin-bottom:4px">💭 ${tx('Mind-Impuls · Fokus-Freischaltung', 'Mind Prompt · Focus Unlock')}</h2>
      <p class="mu" style="font-size:12px;margin:0 0 8px">${safeEsc(promptObj.title)}</p>
      <div class="v3-mind-quote" style="margin-bottom:8px">„${safeEsc(promptObj.quote)}“</div>
      <div class="v3-mind-question" style="margin-bottom:10px">${safeEsc(promptObj.question)}</div>
      <textarea id="fgMindTxt" rows="5" placeholder="${tx('Schreibe mindestens 100 echte Zeichen (keine Platzhalter)…', 'Write at least 100 genuine characters…')}" oninput="v3FgUpdateMindCounter()"></textarea>
      <div class="r" style="justify-content:space-between;align-items:center;font-size:12px;margin:6px 0 10px">
        <span id="fgMindCount" class="mu">0 / ${MIND_MIN_CHARS} ${tx('Zeichen', 'chars')}</span>
        <span id="fgMindHint" class="mu">${tx('mind. 12 Wörter', 'min. 12 words')}</span>
      </div>
      <div class="r" style="gap:8px">
        <button type="button" id="fgMindSaveBtn" class="b" style="flex:1;opacity:.5" disabled onclick="v3FgSubmitMindUnlock()">${tx('Speichern & freischalten', 'Save & unlock')}</button>
        <button type="button" class="chip" onclick="v27CloseModal()">${tx('Abbrechen', 'Cancel')}</button>
      </div>
    `, true);
  };

  window.v3FgUpdateMindCounter = function () {
    const val = document.getElementById('fgMindTxt')?.value || '';
    const m = measureRealText(val);
    const cnt = document.getElementById('fgMindCount');
    const hint = document.getElementById('fgMindHint');
    const btn = document.getElementById('fgMindSaveBtn');
    if (cnt) {
      cnt.textContent = `${m.chars} / ${MIND_MIN_CHARS} ${tx('Zeichen', 'chars')}`;
      cnt.style.color = m.chars >= MIND_MIN_CHARS ? 'var(--ok)' : 'var(--mu)';
      cnt.style.fontWeight = m.chars >= MIND_MIN_CHARS ? '700' : '400';
    }
    if (hint) {
      hint.textContent = m.valid
        ? tx('✓ Echt & vollständig', '✓ Verified')
        : tx(`${m.words}/12 Wörter · mind. 12 versch. Zeichen`, `${m.words}/12 words · min. 12 distinct chars`);
    }
    if (btn) {
      btn.disabled = !m.valid;
      btn.style.opacity = m.valid ? '1' : '.5';
    }
  };

  window.v3FgSubmitMindUnlock = function () {
    const txt = (document.getElementById('fgMindTxt')?.value || '').trim();
    const m = measureRealText(txt);
    if (!m.valid) {
      if (typeof toast === 'function') toast(tx('Bitte mind. 100 echte Zeichen & 12 Wörter schreiben.', 'Please write at least 100 real characters & 12 words.'));
      return;
    }
    const pObj = window._fgMindPromptObj || FALLBACK_MIND_PROMPTS[0];
    S.mindJournal = Array.isArray(S.mindJournal) ? S.mindJournal : [];
    S.mindJournal.push({
      id: 'mj_fg_' + Date.now(),
      exId: 'focus_guard_reflection',
      name: tx('Fokus-Reflexion: ', 'Focus reflection: ') + (pObj.title || 'Mind'),
      cat: 'Mentales Training',
      at: new Date().toISOString(),
      trigger: pObj.question || '',
      check: '',
      reframe: txt
    });
    if (typeof save === 'function') save();
    if (typeof v27CloseModal === 'function') v27CloseModal();
    grantVerifiedBonus(tx('Mind-Impuls', 'Mind prompt'));
  };

  // --- Challenge 3: 1 of 3 Body Exercises ---
  window.v3FocusStartBodyUnlock = function () {
    if (typeof v27Modal !== 'function') return;
    const fg = ensureState();
    const setIdx = fg ? (fg.bodySetIdx % BODY_CHALLENGE_SETS.length) : 0;
    const set = BODY_CHALLENGE_SETS[setIdx];
    v27Modal(`
      <h2 style="margin-bottom:4px">💪 ${tx('Wähle 1 aus 3 Übungen', 'Pick 1 of 3 exercises')}</h2>
      <p class="mu" style="font-size:12.5px;margin:0 0 12px">${tx(
        'Absolviere eine kurze Übung vollständig, um dein Bonus-Zeitfenster freizuschalten.',
        'Complete one short exercise to earn your bonus time window.'
      )}</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${set.map((item, i) => {
          const e = typeof ex === 'function' ? ex(item.id) : null;
          const lbl = e?.n || (isEn() ? item.nameEn : item.nameDe);
          const figHtml = (e && typeof fig === 'function') ? fig(e, 0, 42) : '';
          const meta = item.unit === 'seconds'
            ? `${item.target} ${tx('Sek. halten', 'sec hold')}`
            : `${item.target} ${tx('Wdh.', 'reps')}`;
          return `
            <button type="button" class="c" style="display:flex;align-items:center;gap:12px;text-align:left;padding:12px;margin:0;cursor:pointer;width:100%" onclick="v3FgRunBodyChoice(${setIdx},${i})">
              ${figHtml}
              <span style="flex:1">
                <b style="display:block;font-size:15px">${safeEsc(lbl)}</b>
                <small class="mu">${meta}</small>
              </span>
              <span style="color:var(--ac);font-weight:800;font-size:18px">▶</span>
            </button>`;
        }).join('')}
      </div>
      <button type="button" class="chip" style="width:100%;margin-top:12px" onclick="v27CloseModal()">${tx('Abbrechen', 'Cancel')}</button>
    `, false);
  };

  window.v3FgRunBodyChoice = function (setIdx, itemIdx) {
    clearInterval(activeBodyTimer);
    const set = BODY_CHALLENGE_SETS[setIdx % BODY_CHALLENGE_SETS.length];
    const item = set[itemIdx] || set[0];
    const e = typeof ex === 'function' ? ex(item.id) : null;
    const lbl = e?.n || (isEn() ? item.nameEn : item.nameDe);
    const figHtml = (e && typeof fig === 'function') ? fig(e, 0, 62) : '';

    if (item.unit === 'seconds') {
      let left = item.target;
      v27Modal(`
        <h2 style="margin-bottom:4px">⏱️ ${safeEsc(lbl)}</h2>
        <div style="display:flex;justify-content:center;margin:8px 0">${figHtml}</div>
        <p class="mu" style="text-align:center;font-size:12.5px">${tx('Halte die Position — Timer pausiert automatisch, wenn du die App verlässt.', 'Hold the position — timer pauses if you leave the app.')}</p>
        <div id="fgHoldDisplay" style="font-size:52px;font-weight:900;text-align:center;color:var(--ac);font-variant-numeric:tabular-nums;margin:10px 0">${left}s</div>
        <button type="button" class="chip" style="width:100%;margin-top:8px" onclick="clearInterval(window._fgBodyT);v27CloseModal()">${tx('Abbrechen', 'Cancel')}</button>
      `, false);
      activeBodyTimer = setInterval(() => {
        if (document.hidden) return;
        const el = document.getElementById('fgHoldDisplay');
        if (!el) { clearInterval(activeBodyTimer); return; }
        left--;
        el.textContent = Math.max(0, left) + 's';
        if (left <= 0) {
          clearInterval(activeBodyTimer);
          v3FgFinishBodyChallenge(item, lbl);
        }
      }, 1000);
      window._fgBodyT = activeBodyTimer;
    } else {
      window._fgRepState = { item, lbl, left: item.target, lastTapMs: 0 };
      v27Modal(`
        <h2 style="margin-bottom:4px">💪 ${safeEsc(lbl)}</h2>
        <div style="display:flex;justify-content:center;margin:6px 0">${figHtml}</div>
        <p class="mu" style="text-align:center;font-size:12.5px">${tx('Tippe nach jeder sauberen Wiederholung (Mindest-Takt 0,35 Sek.).', 'Tap after each clean rep (min. 0.35s cadence).')}</p>
        <button type="button" class="v27Counter" id="fgRepCounter" onclick="v3FgTapBodyRep()">${item.target}</button>
        <div id="fgRepHint" class="mu" style="text-align:center;font-size:12px;min-height:16px;margin-top:6px"></div>
        <button type="button" class="chip" style="width:100%;margin-top:10px" onclick="v27CloseModal()">${tx('Abbrechen', 'Cancel')}</button>
      `, false);
    }
  };

  window.v3FgTapBodyRep = function () {
    const st = window._fgRepState;
    if (!st) return;
    const now = Date.now();
    const hint = document.getElementById('fgRepHint');
    if (now - st.lastTapMs < BODY_TAP_MIN_INTERVAL_MS) {
      if (hint) hint.textContent = tx('Etwas langsamer — sauber ausführen 🙂', 'Slow down slightly — clean reps 🙂');
      return;
    }
    if (hint) hint.textContent = '';
    st.lastTapMs = now;
    st.left = Math.max(0, st.left - 1);
    const btn = document.getElementById('fgRepCounter');
    if (btn) btn.textContent = String(st.left);
    try { navigator.vibrate?.(35); } catch (_) {}
    if (st.left === 0) {
      v3FgFinishBodyChallenge(st.item, st.lbl);
    }
  };

  function v3FgFinishBodyChallenge(item, lbl) {
    const fg = ensureState();
    if (fg) fg.bodySetIdx = (fg.bodySetIdx + 1) % BODY_CHALLENGE_SETS.length;
    S.exerciseHistory = Array.isArray(S.exerciseHistory) ? S.exerciseHistory : [];
    S.exerciseHistory.push({
      id: item.id,
      name: lbl,
      at: new Date().toISOString(),
      unit: item.unit === 'seconds' ? 'seconds' : 'reps',
      reps: item.unit === 'seconds' ? 0 : item.target,
      seconds: item.unit === 'seconds' ? item.target : 0,
      source: 'focus_guard'
    });
    if (typeof save === 'function') save();
    if (typeof v27CloseModal === 'function') v27CloseModal();
    grantVerifiedBonus(lbl);
  }

  // --- Settings HTML Renderer ---
  window.v3RenderFocusGuardSettingsHtml = function () {
    const fg = ensureState();
    if (!fg) return '';

    if (!hasBridge()) {
      return `
        <p class="mu" style="font-size:13px;margin:0;line-height:1.45">${tx(
          '📱 Bildschirmzeit-Messung, App-Gruppen und das hartnäckige Sperr-Overlay sind technisch nur in der nativen <b>Android-App</b> verfügbar. Im Browser/iOS erlaubt das System keinen Zugriff auf andere Apps.',
          '📱 Screen-time tracking, app groups, and persistent lock overlays are only available in the native <b>Android app</b>.'
        )}</p>`;
    }

    const st = window.v3FocusGuardGetStatus() || {};
    const sum = fg.enabled ? (window.v3FocusGuardGetSummary() || {}) : { totalMinutes: 0, groups: [] };
    const stats = window.v3FgGetStats() || {};
    const sup = isSupporter();
    const locked = !!st.activeLock;
    const hcLocked = !!st.hardcoreLockActive;
    const warnReached = !!st.warnOrLockReached;
    const exCount = (fg.globalExcludedPackages || []).length;
    const totalMin = Number(sum.totalMinutes) || 0;
    const needsOverlay = fg.actionMode !== 'notify';
    const resetTxt = getLogicalResetCountdown(Date.now());
    const bonusActive = st.bonusUntilMs && Date.now() < st.bonusUntilMs;
    const bonusLeftMin = bonusActive ? Math.max(1, Math.ceil((st.bonusUntilMs - Date.now()) / 60000)) : 0;
    const streakDays = Number(stats.streakDays) || 0;

    const groupsHtml = fg.groups.map(g => {
      const gSum = (sum.groups || []).find(x => x.id === g.id);
      const usedM = gSum ? gSum.usedMinutes : 0;
      const pkgCount = (g.packages || []).length;
      return `
        <div style="padding:10px;border:1px solid var(--bd);border-radius:12px;background:var(--bg);margin-top:8px">
          <div class="r" style="justify-content:space-between;gap:8px;align-items:center">
            <input type="text" value="${safeEsc(g.name)}" style="flex:1;min-width:110px;font-weight:700" onchange="v3FgUpdateGroup('${safeEsc(g.id)}','name',this.value)">
            <span class="mu" style="font-size:11.5px;white-space:nowrap">${usedM} Min.</span>
            <button type="button" class="chip" style="padding:4px 9px;color:var(--mc)" ${hcLocked ? 'disabled' : ''} onclick="v3FgDeleteGroup('${safeEsc(g.id)}')">✕</button>
          </div>
          <div class="r" style="gap:8px;margin-top:8px;flex-wrap:wrap">
            <label style="flex:1;min-width:110px;font-size:11.5px">${tx('Hinweis ab Min.', 'Notify at min')}
              <input type="number" min="0" max="600" value="${g.warnMinutes}" onchange="v3FgUpdateGroup('${safeEsc(g.id)}','warnMinutes',this.value)">
            </label>
            <label style="flex:1;min-width:110px;font-size:11.5px">${tx('Sperre ab Min.', 'Lock at min')}
              <input type="number" min="0" max="720" value="${g.lockMinutes}" ${hcLocked ? 'disabled' : ''} onchange="v3FgUpdateGroup('${safeEsc(g.id)}','lockMinutes',this.value)">
            </label>
          </div>
          <button type="button" class="chip" style="width:100%;margin-top:8px" onclick="v3FgOpenGroupAppsModal('${safeEsc(g.id)}')">
            ${tx(`Apps auswählen · ${pkgCount} gewählt`, `Choose apps · ${pkgCount} selected`)}
          </button>
        </div>`;
    }).join('');

    const topGroupRowsHtml = (fg.enabled && fg.mode === 'groups')
      ? `<div class="r" style="gap:6px;margin-top:8px;flex-wrap:wrap">${fg.groups.map(g => {
          const gSum = (sum.groups || []).find(x => x.id === g.id);
          const usedM = gSum ? gSum.usedMinutes : 0;
          const limM = fg.actionMode === 'notify' ? (Number(g.warnMinutes) || 0) : (Number(g.lockMinutes) || 0);
          const hit = limM > 0 && usedM >= limM;
          return `<span class="chip ${hit ? 'on' : ''}" style="font-size:11.5px;padding:4px 9px;${hit ? 'background:var(--mc);border-color:var(--mc);color:#fff' : ''}">📂 ${safeEsc(g.name)}: ${usedM}${limM > 0 ? ' / ' + limM : ''} Min.</span>`;
        }).join('')}</div>`
      : '';

    return `
      <div style="padding:10px 12px;border-radius:12px;background:var(--surface-2);border:1px solid ${locked ? 'var(--mc)' : 'var(--bd)'};margin-bottom:10px">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px">
          <div style="flex:1;min-width:0">
            <b style="font-size:14px">${fg.enabled
              ? (fg.mode === 'groups'
                  ? tx(`App-Gruppen aktiv · Gesamt ${totalMin} Min.`, `App groups active · Total ${totalMin} min`)
                  : `${totalMin} Min. ${tx('Bildschirmzeit heute', 'screen time today')}`)
              : tx('Überwachung pausiert', 'Monitoring off')}</b>
            <div class="mu" style="font-size:11.5px">${fg.enabled ? `${tx('Gesamte Bildschirmzeit heute: ', 'Total screen time today: ')}${totalMin} Min. · ${tx('Reset 04:00 Uhr · ', 'Reset 04:00 · ')}${resetTxt}${streakDays > 0 ? ` · 🔥 ${streakDays} ${streakDays === 1 ? tx('Tag', 'day') : tx('Tage', 'days')}` : ''}` : tx('Erst aktiv nach dem Einschalten · kein Hintergrundverbrauch', 'Only runs once enabled · zero background usage while off')}</div>
          </div>
          <span class="chip ${(locked || bonusActive) ? 'on' : ''}" style="font-size:11px;flex:none;${locked && !bonusActive ? 'background:var(--mc);border-color:var(--mc);color:#fff' : ''}">
            ${bonusActive ? tx(`⏳ +${bonusLeftMin} Min.`, `⏳ +${bonusLeftMin}m`) : locked ? tx('🔒 Sperre aktiv', '🔒 Locked') : fg.enabled ? tx('✓ Aktiv', '✓ Active') : tx('Aus', 'Off')}
          </span>
        </div>
        ${topGroupRowsHtml}
      </div>

      <div class="r" style="gap:6px;margin-bottom:10px;flex-wrap:wrap">
        <button type="button" class="chip ${st.usagePerm ? 'on' : ''}" style="flex:1;min-width:140px" onclick="window.AndroidBridge.openUsageStatsSettings()">
          ${st.usagePerm ? '✓ ' : '1. '}${tx('Nutzungsdaten', 'Usage access')}
        </button>
        ${needsOverlay ? `
          <button type="button" class="chip ${st.overlayPerm ? 'on' : ''}" style="flex:1;min-width:140px" onclick="window.AndroidBridge.openOverlaySettings()">
            ${st.overlayPerm ? '✓ ' : '2. '}${tx('Overlay-Recht', 'Overlay access')}
          </button>` : ''}
        ${fg.actionMode !== 'lock' ? `
          <button type="button" class="chip ${st.notifPerm ? 'on' : ''}" style="flex:1;min-width:140px" onclick="window.AndroidBridge.requestNotificationPermission()">
            ${st.notifPerm ? '✓ ' : '3. '}${tx('Benachrichtigungen', 'Notifications')}
          </button>` : ''}
      </div>

      <div class="settingsRow" style="padding:6px 0;border-bottom:1px solid var(--bd)">
        <span style="flex:1">
          <b>${tx('Bildschirmzeit aktivieren', 'Enable Screen Time')}</b>
          <div class="mu" style="font-size:11.5px">${hcLocked
            ? tx('Hardcore-Sperre aktiv — auch mit PIN nicht abschaltbar.', 'Hardcore lock active — even PIN cannot disable it.')
            : st.pinSet
              ? tx('Mit PIN geschützt — Abschalten, „Nur Hinweis“ & Zeitänderungen nur mit PIN.', 'PIN-protected — disabling, “Notify only” & time edits require PIN.')
              : tx('Ohne PIN jederzeit abschaltbar oder auf „Nur Hinweis“ umstellbar.', 'Without PIN, turn off or switch to “Notify only” anytime.')}</div>
        </span>
        <input type="checkbox" style="width:22px;height:22px" ${fg.enabled ? 'checked' : ''} ${hcLocked ? 'disabled' : ''} onchange="v3FgToggleEnabled(this.checked)">
      </div>

      <div style="margin-top:10px">
        <div class="mu" style="font-size:11.5px;font-weight:700;margin-bottom:5px">${tx('Was soll überwacht werden?', 'What should be monitored?')}${fg.enabled && warnReached ? ` · 🔒 ${tx('Moduswechsel bis 04:00 gesperrt', 'Switch locked until 04:00')}` : ''}</div>
        <div class="r" style="gap:6px">
          <button type="button" class="chip ${fg.mode === 'global' ? 'on' : ''}" style="flex:1" ${(hcLocked || (fg.enabled && warnReached && fg.mode !== 'global')) ? 'disabled' : ''} onclick="v3FgSetField('mode','global')">${(fg.enabled && warnReached && fg.mode !== 'global') ? '🔒 ' : ''}${tx('Gesamtzeit', 'Total time')}</button>
          <button type="button" class="chip ${fg.mode === 'groups' ? 'on' : ''}" style="flex:1" ${(hcLocked || (fg.enabled && warnReached && fg.mode !== 'groups')) ? 'disabled' : ''} onclick="v3FgSetField('mode','groups')">${(fg.enabled && warnReached && fg.mode !== 'groups') ? '🔒 ' : ''}${tx('App-Gruppen', 'App groups')}</button>
        </div>
        <div class="mu" style="font-size:11px;margin-top:4px">${tx('Gesamtzeit & App-Gruppen speichern jeweils eigene Minuten-Limits.', 'Total time & App groups each store independent minute limits.')}</div>
      </div>

      <div style="margin-top:10px">
        <div class="mu" style="font-size:11.5px;font-weight:700;margin-bottom:5px">${tx('Reaktion bei Limit', 'Action at limit')}</div>
        <div class="r" style="gap:6px;flex-wrap:wrap">
          <button type="button" class="chip ${fg.actionMode === 'both' ? 'on' : ''}" style="flex:1" onclick="v3FgSetField('actionMode','both')">${tx('Hinweis + Sperre', 'Notify + Lock')}</button>
          <button type="button" class="chip ${fg.actionMode === 'notify' ? 'on' : ''}" style="flex:1" ${hcLocked ? 'disabled' : ''} onclick="v3FgSetField('actionMode','notify')">${tx('Nur Hinweis', 'Notify only')}</button>
          <button type="button" class="chip ${fg.actionMode === 'lock' ? 'on' : ''}" style="flex:1" onclick="v3FgSetField('actionMode','lock')">${tx('Nur Sperre', 'Lock only')}</button>
        </div>
      </div>

      ${fg.mode === 'global' ? `
        <div class="r" style="gap:8px;margin-top:10px">
          <label style="flex:1;font-size:12px">${tx('Hinweis ab Min.', 'Notify at min')}
            <input type="number" min="0" max="600" value="${fg.globalWarnMinutes}" onchange="v3FgSetField('globalWarnMinutes',this.value)">
          </label>
          <label style="flex:1;font-size:12px">${tx('Sperre ab Min.', 'Lock at min')}
            <input type="number" min="0" max="720" value="${fg.globalLockMinutes}" ${hcLocked ? 'disabled' : ''} onchange="v3FgSetField('globalLockMinutes',this.value)">
          </label>
        </div>
        <button type="button" class="chip" style="width:100%;margin-top:8px" onclick="v3FgOpenGlobalExcludeModal()">
          🛡️ ${tx(`Apps ausnehmen · ${exCount} nie sperren`, `Exempt apps · ${exCount} never locked`)}
        </button>` : `
        <div style="margin-top:10px">
          <div class="r" style="justify-content:space-between;align-items:center">
            <b style="font-size:13px">${tx('App-Gruppen', 'App groups')}</b>
            <button type="button" class="chip" onclick="v3FgAddGroup()">+ ${tx('Gruppe', 'Group')}</button>
          </div>
          ${groupsHtml}
        </div>`}

      <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
        <b style="font-size:13px">${tx('Bonus-Fenster gegen Training', 'Bonus window via workout')}</b>
        <div class="r" style="gap:8px;margin-top:6px">
          <label style="flex:1;font-size:12px">${tx('Zeitgewinn · max. 10 Min.', 'Time gained · max 10m')}
            <select ${hcLocked ? 'disabled' : ''} onchange="v3FgSetField('bonusMinutes',this.value)">
              ${[1, 2, 3, 5, 7, 10].map(m => `<option value="${m}" ${fg.bonusMinutes === m ? 'selected' : ''}>+${m} Min.</option>`).join('')}
            </select>
          </label>
          <label style="flex:1;font-size:12px">${tx('Max. Freischaltungen/Tag', 'Max unlocks/day')}
            <select ${hcLocked ? 'disabled' : ''} onchange="v3FgSetField('maxExtensionsPerDay',this.value)">
              ${[1, 2, 3, 5].map(n => `<option value="${n}" ${fg.maxExtensionsPerDay === n ? 'selected' : ''}>${n}× / ${tx('Tag', 'day')}</option>`).join('')}
            </select>
          </label>
        </div>
        <p class="mu" style="font-size:11.5px;margin:6px 0 0">${tx(
          'Herausforderungen: Kognitiv rotierend · Mind-Impuls ab 100 Zeichen · 1 aus 3 Body-Übungen.',
          'Challenges: Rotating cognitive drill · Mind prompt from 100 chars · 1 of 3 body exercises.'
        )}</p>
      </div>

      <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
        <div class="settingsRow" style="padding:4px 0">
          <span style="flex:1">
            <b>${sup ? '🛡️' : '🔒'} ${tx('Hardcore-Modus · Supporter', 'Hardcore Mode · Supporter')}</b>
            <div class="mu" style="font-size:11.5px">${tx(
              sup ? 'Nur im Hardcore-Modus hilft während einer aktiven Sperre auch der PIN nicht — entsperren ausschließlich per Training oder um 04:00 Uhr.' : 'Supporter-Extra: Nur im Hardcore-Modus hilft während einer aktiven Sperre auch der PIN nicht.',
              sup ? 'Only in Hardcore Mode does even your PIN not bypass an active lock — workout or 04:00 AM only.' : 'Supporter extra: only in Hardcore Mode does even your PIN not bypass an active lock.'
            )}</div>
          </span>
          <input type="checkbox" style="width:22px;height:22px" ${fg.hardcoreMode && sup ? 'checked' : ''} ${(hcLocked && fg.hardcoreMode) ? 'disabled' : ''} onchange="v3FgSetField('hardcoreMode',this.checked)">
        </div>
        <div class="r" style="gap:8px;margin-top:10px;flex-wrap:wrap">
          <button type="button" class="chip" style="flex:1" ${hcLocked ? 'disabled' : ''} onclick="v3FgOpenSetPinModal(false)">
            🔐 ${st.pinSet ? tx('PIN ändern', 'Change PIN') : tx('PIN optional festlegen', 'Optional PIN')}
          </button>
          ${st.pinSet ? `<button type="button" class="chip" style="flex:1;color:var(--mc)" ${hcLocked ? 'disabled' : ''} onclick="v3FgOpenRemovePinModal()">🔓 ${tx('PIN entfernen', 'Remove PIN')}</button>` : ''}
          <button type="button" class="chip" style="flex:1" onclick="window.AndroidBridge.previewFocusGuardOverlay()">
            👁️ ${tx('Sperrbildschirm-Vorschau', 'Lock screen preview')}
          </button>
        </div>
        <p class="mu" style="font-size:11px;margin:6px 0 0;line-height:1.4">
          ${tx(
            'Die Vorschau zeigt sofort unverbindlich den Sperrbildschirm, der bei erreichtem App-Limit erscheint — ohne etwas zu sperren.',
            'The preview opens the lock screen that appears at your app limit — without actually locking anything.'
          )}
        </p>
        <p class="mu" style="font-size:11px;margin:6px 0 0;line-height:1.4">
          ${tx(
            'Ohne PIN kannst du Sperren jederzeit lösen. Mit PIN sind Abschalten, „Nur Hinweis“ & Zeiten geschützt. Telefon, Notruf, Einstellungen & Play Store bleiben immer erreichbar.',
            'Without PIN you can lift locks anytime. With PIN, disabling, “Notify only” & limits are protected. Phone, emergency, Settings & Play Store always stay accessible.'
          )}
        </p>
      </div>`;
  };

  // --- Dismissible Home Card ---
  window.v3FgDismissHomeCard = function () {
    if (typeof S !== 'object' || !S) return;
    S.homeVisible = S.homeVisible || {};
    S.homeVisible.focusGuard = false;
    if (typeof save === 'function') save();
    if (typeof toast === 'function') toast(tx('Kachel ausgeblendet — jederzeit im Home-Layout wieder einblendbar.', 'Card hidden — re-enable anytime in Home Layout.'));
    if (typeof render === 'function') render();
  };

  window.v3RenderFocusGuardHomeCard = function () {
    const fg = ensureState();
    if (!fg || !hasBridge()) return '';
    if (S.homeVisible && S.homeVisible.focusGuard === false) return '';

    if (!fg.enabled) {
      return `
        <div class="c" data-card="home_mod_focus_guard" data-module="focusGuard" data-label="${tx('Bildschirmzeit', 'Screen Time')}" style="padding:12px 14px">
          <div class="r" style="justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:nowrap">
            <div style="flex:1;min-width:0">
              <div style="font-weight:800;font-size:14.5px">📱 ${tx('Bildschirmzeit', 'Screen Time')}</div>
              <p class="mu" style="font-size:12px;margin:3px 0 0;line-height:1.4">${tx(
                'Optional: App-Gruppen limitieren, Reset um 04:00 Uhr, und Scroll-Pausen gegen kurze Body- oder Mind-Übungen tauschen.',
                'Optional: limit app groups with a 04:00 reset and swap scrolling for quick Body or Mind resets.'
              )}</p>
            </div>
            <button type="button" class="x" style="min-width:30px;min-height:30px;font-size:14px;flex:none" onclick="v3FgDismissHomeCard()" aria-label="${tx('Ausblenden', 'Hide')}">✕</button>
          </div>
          <div class="r" style="gap:8px;margin-top:9px">
            <button type="button" class="b" style="padding:7px 13px;min-height:36px;font-size:12.5px" onclick="bondOpenSettingsSection('focusGuard')">⚙️ ${tx('Einrichten', 'Set up')}</button>
            <button type="button" class="chip" style="padding:6px 11px;font-size:12px" onclick="v3FgDismissHomeCard()">${tx('Ausblenden', 'Hide')}</button>
          </div>
        </div>`;
    }

    const stats = window.v3FgGetStats() || {};
    const streak = Number(stats.streakDays) || 0;
    const totalMin = Number(stats.totalMinutesToday) || 0;
    const locked = !!stats.activeLock;
    const bonusActive = stats.bonusUntilMs && Date.now() < stats.bonusUntilMs;
    const bonusLeftMin = bonusActive ? Math.max(1, Math.ceil((stats.bonusUntilMs - Date.now()) / 60000)) : 0;
    let homeSubLine = `${totalMin} Min. ${tx('heute', 'today')}`;
    if (fg.mode === 'groups') {
      const sum = window.v3FocusGuardGetSummary() || {};
      const gParts = (sum.groups || []).slice(0, 2).map(g => {
        const lim = fg.actionMode === 'notify' ? Number(g.warnMinutes) : Number(g.lockMinutes);
        return `${g.name} ${g.usedMinutes || 0}${lim > 0 ? '/' + lim : ''}m`;
      });
      if (gParts.length) {
        homeSubLine = `${gParts.join(' · ')} · ${tx('Gesamt', 'Total')} ${totalMin}m`;
      }
    }

    return `
      <div class="c" data-card="home_mod_focus_guard" data-module="focusGuard" data-label="${tx('Bildschirmzeit', 'Screen Time')}" style="padding:10px 12px">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:nowrap">
          <div style="flex:1;min-width:0;cursor:pointer" onclick="S.ui=S.ui||{};S.ui.d282DashOpen=S.ui.d282DashOpen||{};S.ui.d282DashOpen.focusGuard=true;go('hist');setTimeout(()=>document.querySelector('[data-card=&quot;dash_focus_guard&quot;]')?.scrollIntoView({behavior:'smooth',block:'start'}),140)">
            <div style="font-weight:800;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              📱 ${tx('Bildschirmzeit', 'Screen Time')} · 🔥 ${streak} ${streak === 1 ? tx('Tag', 'day') : tx('Tage', 'days')}
            </div>
            <div class="mu" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              ${safeEsc(homeSubLine)} · ${bonusActive ? tx(`⏳ +${bonusLeftMin} Min.`, `⏳ +${bonusLeftMin}m`) : locked ? tx('🔒 Sperre aktiv', '🔒 Locked') : tx('Reset 04:00', 'Reset 04:00')}
            </div>
          </div>
          <div class="r" style="gap:4px;flex-wrap:nowrap;flex:none">
            <button type="button" class="chip" style="padding:5px 9px;font-size:12px" onclick="bondOpenSettingsSection('focusGuard')" aria-label="${tx('Einstellungen', 'Settings')}">⚙️</button>
            <button type="button" class="x" style="min-width:28px;min-height:30px;font-size:13px" onclick="v3FgDismissHomeCard()" aria-label="${tx('Ausblenden', 'Hide')}">✕</button>
          </div>
        </div>
      </div>`;
  };

  // --- Dashboard Card ---
  window.v3RenderFocusGuardDashboardCard = function () {
    const fg = ensureState();
    if (!fg || !hasBridge()) return '';
    const stats = window.v3FgGetStats() || {};
    const streak = Number(stats.streakDays) || 0;
    const best = Number(stats.bestStreakDays) || 0;
    const unlockTotal = Number(stats.workoutUnlocksTotal) || 0;
    const unlockDays = Number(stats.workoutUnlockDaysCount) || 0;
    const pinTotal = Number(stats.pinDisablesTotal) || 0;
    const pinDays = Number(stats.pinDisableDaysCount) || 0;
    const pinSet = !!stats.pinSet;
    const rules = Array.isArray(stats.activeRules) ? stats.activeRules : [];
    const maxAchieved = Math.max(streak, best);
    const nextAward = FOCUS_AWARDS.find(a => maxAchieved < a.days);

    const rulesHtml = rules.length
      ? rules.map(r => {
          const sinceStr = r.activeSinceMs
            ? new Date(r.activeSinceMs).toLocaleDateString(isEn() ? 'en-GB' : 'de-AT')
            : '';
          const limTxt = (r.lockMinutes > 0 && r.warnMinutes > 0)
            ? `${tx('Hinweis', 'Warn')} ${r.warnMinutes}m · ${tx('Sperre', 'Lock')} ${r.lockMinutes}m`
            : r.lockMinutes > 0
              ? `${tx('Sperre', 'Lock')} ${r.lockMinutes}m`
              : `${tx('Hinweis', 'Warn')} ${r.warnMinutes}m`;
          return `
            <div class="settingsRow" style="padding:7px 0;border-bottom:1px solid var(--bd);gap:8px">
              <span style="flex:1;min-width:0">
                <b style="display:block;font-size:13px">${r.kind === 'global' ? '📱 ' : '📂 '}${safeEsc(r.name)}${r.kind === 'group' ? ` <small class="mu">· ${r.appCount} Apps</small>` : ''}</b>
                <small class="mu" style="font-size:11.5px">${tx('Seit', 'Since')} ${sinceStr} · ${r.daysActive} ${r.daysActive === 1 ? tx('Tag', 'day') : tx('Tage', 'days')} · ${limTxt}</small>
              </span>
              <span style="font-size:12px;font-weight:700;white-space:nowrap">${r.usedMinutes || 0} Min.</span>
            </div>`;
        }).join('')
      : `<p class="mu" style="font-size:12.5px;margin:4px 0 0">${tx(
          'Aktuell keine Sperre aktiv. Aktiviere Bildschirmzeit in den Einstellungen, um deinen Streak zu starten.',
          'No active lock right now. Enable Screen Time in Settings to start your streak.'
        )}</p>`;

    const awardsHtml = FOCUS_AWARDS.map(a => {
      const unlocked = maxAchieved >= a.days;
      return `
        <span class="chip ${unlocked ? 'on' : ''}" style="font-size:11.5px;padding:5px 9px;${unlocked ? '' : 'opacity:.48'}">
          ${a.icon} ${a.days} ${tx(a.days === 1 ? 'Tag' : 'Tage', a.days === 1 ? 'day' : 'days')} · ${tx(a.de, a.en)}
        </span>`;
    }).join('');

    return `
      <div class="c" data-card="dash_focus_guard" data-label="${tx('Bildschirmzeit', 'Screen Time')}">
        <div class="r" style="justify-content:space-between;align-items:center;gap:6px">
          <h3 style="margin:0">📱 ${tx('Bildschirmzeit', 'Screen Time')}</h3>
          <button type="button" class="chip" style="padding:4px 10px;font-size:11.5px" onclick="bondOpenSettingsSection('focusGuard')">⚙️ ${tx('Einstellen', 'Settings')}</button>
        </div>

        <div class="d282-stats" style="margin-top:8px">
          <div class="d282-stat">
            <span class="d282-stat-ic">🔥</span>
            <span class="d282-stat-body"><strong>${streak}</strong><small>${tx('Tage Streak', 'Day streak')}</small></span>
          </div>
          <div class="d282-stat">
            <span class="d282-stat-ic">🏆</span>
            <span class="d282-stat-body"><strong>${best}</strong><small>${tx('Beste Serie', 'Best streak')}</small></span>
          </div>
          <div class="d282-stat">
            <span class="d282-stat-ic">💪</span>
            <span class="d282-stat-body"><strong>${unlockTotal}×</strong><small>${tx(`Übung · ${unlockDays} T.`, `Workout · ${unlockDays}d`)}</small></span>
          </div>
          ${(pinSet || pinTotal > 0) ? `
            <div class="d282-stat">
              <span class="d282-stat-ic">🔐</span>
              <span class="d282-stat-body"><strong>${pinTotal}×</strong><small>${tx(`PIN · ${pinDays} T.`, `PIN · ${pinDays}d`)}</small></span>
            </div>` : ''}
        </div>

        <p class="mu" style="font-size:11.5px;margin:8px 0 0;line-height:1.4">
          ${tx(
            'Kurze Trainings-Freischaltungen bis 10 Min. unterbrechen deinen Streak nicht — nur komplettes Abschalten setzt ihn zurück.',
            'Short workout unlocks up to 10 min never break your streak — only turning Screen Time off resets it.'
          )}
        </p>

        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--bd)">
          <div class="r" style="justify-content:space-between;align-items:center;gap:6px">
            <b style="font-size:12.5px">${tx('Aktive Sperren & Laufzeit', 'Active locks & duration')}</b>
            <span class="mu" style="font-size:11.5px;font-weight:700">${tx('Gesamtzeit heute:', 'Total today:')} ${Number(stats.totalMinutesToday) || 0} Min.</span>
          </div>
          <div style="margin-top:4px">${rulesHtml}</div>
        </div>

        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--bd)">
          <div class="r" style="justify-content:space-between;align-items:center;margin-bottom:6px">
            <b style="font-size:12.5px">🏅 ${tx('Awards', 'Awards')}</b>
            ${nextAward ? `<span class="mu" style="font-size:11px">${tx(`Nächster: ${nextAward.days} T. · ${maxAchieved}/${nextAward.days}`, `Next: ${nextAward.days}d · ${maxAchieved}/${nextAward.days}`)}</span>` : `<span class="mu" style="font-size:11px">✓ ${tx('Alle erreicht!', 'All unlocked!')}</span>`}
          </div>
          <div class="r" style="gap:6px;flex-wrap:wrap">${awardsHtml}</div>
        </div>
      </div>`;
  };

  // --- Inject dismissible Home card via vToday wrapper ---
  if (typeof vToday === 'function') {
    const _prevVTodayFg = vToday;
    vToday = function () {
      const html = _prevVTodayFg();
      if (!hasBridge() || (S.homeVisible && S.homeVisible.focusGuard === false)) return html;
      const cardHtml = window.v3RenderFocusGuardHomeCard();
      if (!cardHtml) return html;
      const tpl = document.createElement('template');
      tpl.innerHTML = html;
      if (tpl.content.querySelector('[data-card="home_mod_focus_guard"]')) return html;
      const wrap = document.createElement('template');
      wrap.innerHTML = cardHtml;
      const node = wrap.content.firstElementChild;
      if (!node) return html;
      const anchor = tpl.content.querySelector('[data-card="home_mod_pulse"]')
        || tpl.content.querySelector('section[data-module="plans"]')
        || tpl.content.querySelector('[data-card="home_plans"]');
      if (anchor) anchor.after(node);
      else tpl.content.prepend(node);
      return tpl.innerHTML;
    };
  }

  // --- Compact Mind Tab Card ---
  window.v3RenderFocusGuardMindCard = function () {
    const fg = ensureState();
    if (!fg || !hasBridge()) return '';
    const st = window.v3FocusGuardGetStatus() || {};
    const sum = window.v3FocusGuardGetSummary() || {};
    const totalMin = Number(sum.totalMinutes) || 0;
    const locked = !!st.activeLock;
    const rem = Math.max(0, (Number(sum.maxExtensionsPerDay) || fg.maxExtensionsPerDay) - (Number(sum.extensionsUsed) || 0));

    return `
      <div class="c" style="margin-top:8px;padding:10px 12px">
        <div class="r" style="justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <div style="flex:1;min-width:150px">
            <div style="font-weight:750;font-size:13.5px">📱 ${tx('Bildschirmzeit', 'Screen Time')} ${locked ? '· 🔒' : fg.enabled ? '· ✓' : ''}</div>
            <div class="mu" style="font-size:11.5px">
              ${totalMin} Min. ${tx('heute', 'today')} · ${tx('Reset 04:00', 'reset 04:00')}${fg.enabled ? ` · ${rem}× ${tx('Bonus frei', 'bonus left')}` : ''}
            </div>
          </div>
          <div class="r" style="gap:6px">
            ${locked && rem > 0 ? `<button type="button" class="b" style="padding:6px 10px;min-height:34px;font-size:12px" onclick="v3FocusStartBodyUnlock()">▶ ${tx('Freischalten', 'Unlock')}</button>` : ''}
            <button type="button" class="chip" style="padding:5px 10px;font-size:12px" onclick="bondOpenSettingsSection('focusGuard')">${tx('Einstellen', 'Configure')}</button>
          </div>
        </div>
      </div>`;
  };

  // Auto-enable after returning from Android Usage Access settings & keep permission chips fresh
  window.addEventListener('focus', () => {
    if (!hasBridge()) return;
    const st = window.v3FocusGuardGetStatus();
    if (!st) return;
    if (pendingEnableAfterPerm && st.usagePerm) {
      pendingEnableAfterPerm = false;
      enableFocusGuardNow(st);
      return;
    }
    const fg = ensureState();
    const sum = (fg && fg.enabled) ? window.v3FocusGuardGetSummary() : null;
    const snapKey = [
      st.usagePerm ? 1 : 0,
      st.overlayPerm ? 1 : 0,
      st.notifPerm ? 1 : 0,
      st.activeLock ? 1 : 0,
      st.bonusUntilMs || 0,
      sum?.totalMinutes || 0
    ].join('|');
    if (snapKey !== lastFocusSnapKey) {
      const hadPrev = lastFocusSnapKey !== '';
      lastFocusSnapKey = snapKey;
      const modalOpen = document.getElementById('v27Overlay')?.style.display === 'flex';
      const curTab = typeof tab !== 'undefined' ? tab : '';
      if (hadPrev && !modalOpen && (curTab === 'set' || curTab === 'today' || curTab === 'hist') && typeof render === 'function') {
        render();
      }
    }
  });
})();
