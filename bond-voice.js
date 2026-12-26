/* BOND – Optionale Sprachsteuerung für laufende Trainings (Android Native + Web Speech API) */
(function () {
  'use strict';

  const STORAGE_KEY = 'bond_voice_enabled';
  const COOLDOWN_MS = 950;
  const CMD_PATTERNS = [
    { cmd: 'next', re: /(?:^|[\s,.;:!?])(weiter|nächste|naechste|fertig|satz fertig|next|done)(?:$|[\s,.;:!?])/i, labelDe: 'Weiter', labelEn: 'Next' },
    { cmd: 'pause', re: /(?:^|[\s,.;:!?])(pause|break|stopp|stop|halt|warten)(?:$|[\s,.;:!?])/i, labelDe: 'Pause', labelEn: 'Pause' },
    { cmd: 'resume', re: /(?:^|[\s,.;:!?])(start|weiter gehts|los|go|fortsetzen|resume)(?:$|[\s,.;:!?])/i, labelDe: 'Fortsetzen', labelEn: 'Resume' }
  ];

  let sessions = []; // [{ id, cb }] – oberster Eintrag hat Priorität
  let listening = false;
  let lastCmdAt = 0;
  let recognition = null;
  let restartTimer = 0;
  let permResolver = null;
  let permTimer = 0;

  function langCode() {
    return (typeof window.S === 'object' && window.S && window.S.lang === 'en') ? 'en-US' : 'de-DE';
  }

  function txt(de, en) {
    return (typeof window.S === 'object' && window.S && window.S.lang === 'en') ? en : de;
  }

  function showToast(msg) {
    try {
      if (typeof window.toast === 'function') window.toast(msg);
    } catch (_) {}
  }

  function ensureVoiceCss() {
    if (document.getElementById('bond-voice-css')) return;
    const st = document.createElement('style');
    st.id = 'bond-voice-css';
    st.textContent = `
      @keyframes bondMicPulse {
        0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ac) 35%, transparent); }
        50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--ac) 0%, transparent); }
      }
      .bond-voice-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--ac) 16%, transparent);
        color: var(--ac);
        border: 1px solid color-mix(in srgb, var(--ac) 45%, transparent);
        flex-shrink: 0;
        animation: bondMicPulse 2.2s ease-in-out infinite;
      }
      .bond-voice-badge svg {
        width: 15px;
        height: 15px;
        display: block;
      }
    `;
    (document.head || document.documentElement).appendChild(st);
  }

  function parseCommand(rawText) {
    const clean = String(rawText || '').trim();
    if (!clean) return null;
    for (let i = 0; i < CMD_PATTERNS.length; i++) {
      if (CMD_PATTERNS[i].re.test(clean)) return CMD_PATTERNS[i];
    }
    return null;
  }

  function handleRecognizedText(rawText) {
    if (!sessions.length) return;
    const match = parseCommand(rawText);
    if (!match) return;
    const now = Date.now();
    if (now - lastCmdAt < COOLDOWN_MS) return;
    lastCmdAt = now;

    const top = sessions[sessions.length - 1];
    if (!top || typeof top.cb !== 'function') return;
    showToast('🎙️ ' + (langCode() === 'en-US' ? match.labelEn : match.labelDe));
    try {
      top.cb(match.cmd, rawText);
    } catch (err) {
      try { console.warn('[BondVoice] callback error:', err); } catch (_) {}
    }
  }

  function isNative() {
    return !!(
      window.AndroidBridge &&
      typeof window.AndroidBridge.startVoiceListening === 'function' &&
      typeof window.AndroidBridge.requestMicPermission === 'function'
    );
  }

  function isSupported() {
    if (isNative()) {
      if (typeof window.AndroidBridge.isVoiceSupported === 'function') {
        try { return !!window.AndroidBridge.isVoiceSupported(); } catch (_) { return true; }
      }
      return true;
    }
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function isEnabled() {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function setEnabled(val) {
    try {
      localStorage.setItem(STORAGE_KEY, val ? '1' : '0');
    } catch (_) {}
  }

  function resolvePendingPerm(granted) {
    if (permTimer) {
      clearTimeout(permTimer);
      permTimer = 0;
    }
    if (typeof permResolver === 'function') {
      const fn = permResolver;
      permResolver = null;
      fn(!!granted);
    }
  }

  window.onBondMicPermissionResult = function (granted) {
    resolvePendingPerm(!!granted);
  };

  window.onBondVoiceResult = function (text) {
    handleRecognizedText(text);
  };

  function requestPermission() {
    if (isNative()) {
      return new Promise(resolve => {
        resolvePendingPerm(false);
        permResolver = resolve;
        permTimer = setTimeout(() => resolvePendingPerm(false), 30000);
        try {
          window.AndroidBridge.requestMicPermission();
        } catch (_) {
          resolvePendingPerm(false);
        }
      });
    }

    if (!isSupported()) return Promise.resolve(false);
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      return Promise.resolve(true);
    }
    return navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => {
        try {
          stream.getTracks().forEach(t => t.stop());
        } catch (_) {}
        return true;
      })
      .catch(() => false);
  }

  function stopWebRecognition() {
    if (restartTimer) {
      clearTimeout(restartTimer);
      restartTimer = 0;
    }
    if (recognition) {
      const r = recognition;
      recognition = null;
      try { r.onresult = null; } catch (_) {}
      try { r.onerror = null; } catch (_) {}
      try { r.onend = null; } catch (_) {}
      try { r.stop(); } catch (_) {}
      try { r.abort(); } catch (_) {}
    }
  }

  function startWebRecognition() {
    stopWebRecognition();
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec || !listening || !sessions.length) return;

    try {
      const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      recognition = new Rec();
      recognition.continuous = !isIOS; // iOS Safari friert bei continuous=true ein; onend startet nahtlos neu
      recognition.interimResults = true;
      recognition.maxAlternatives = 2;
      recognition.lang = langCode();

      recognition.onresult = function (ev) {
        if (!ev || !ev.results) return;
        const startIdx = typeof ev.resultIndex === 'number' ? ev.resultIndex : 0;
        for (let i = startIdx; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (!res) continue;
          for (let a = 0; a < res.length; a++) {
            const tr = res[a] && res[a].transcript;
            if (tr && parseCommand(tr)) {
              handleRecognizedText(tr);
              return;
            }
          }
        }
      };

      recognition.onerror = function (ev) {
        const err = ev && ev.error ? String(ev.error) : '';
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          setEnabled(false);
          stopAllInternal();
          showToast(txt('Mikrofon-Berechtigung verweigert – Sprachsteuerung deaktiviert.', 'Microphone permission denied – voice control disabled.'));
        }
      };

      recognition.onend = function () {
        recognition = null;
        if (listening && sessions.length > 0 && isEnabled()) {
          if (restartTimer) clearTimeout(restartTimer);
          restartTimer = setTimeout(() => {
            restartTimer = 0;
            if (listening && sessions.length > 0 && isEnabled()) {
              startWebRecognition();
            }
          }, 280);
        }
      };

      recognition.start();
    } catch (_) {
      recognition = null;
    }
  }

  function startEngineIfNeeded() {
    if (listening || !sessions.length) return;
    listening = true;
    if (isNative()) {
      try {
        if (typeof window.AndroidBridge.startVoiceListeningWithLang === 'function') {
          window.AndroidBridge.startVoiceListeningWithLang(langCode());
        } else {
          window.AndroidBridge.startVoiceListening();
        }
      } catch (_) { listening = false; }
    } else {
      startWebRecognition();
    }
  }

  function stopAllInternal() {
    sessions = [];
    listening = false;
    stopWebRecognition();
    if (isNative()) {
      try { window.AndroidBridge.stopVoiceListening(); } catch (_) {}
    }
  }

  function start(onCommandCallback, sessionId) {
    if (typeof onCommandCallback !== 'function') return false;
    const sid = String(sessionId || 'default');
    sessions = sessions.filter(s => s.id !== sid);
    sessions.push({ id: sid, cb: onCommandCallback });
    if (!isEnabled() || !isSupported()) return false;
    startEngineIfNeeded();
    return listening;
  }

  function stop(sessionId) {
    if (sessionId !== undefined && sessionId !== null) {
      const sid = String(sessionId);
      sessions = sessions.filter(s => s.id !== sid);
      if (sessions.length > 0) return;
    }
    stopAllInternal();
  }

  function micBadgeHtml() {
    if (!isEnabled() || !isSupported()) return '';
    ensureVoiceCss();
    const title = txt('Sprachsteuerung aktiv (Weiter / Pause / Start)', 'Voice control active (Next / Pause / Start)');
    return `<span class="bond-voice-badge" title="${title}" aria-label="${title}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg></span>`;
  }

  function renderSettingsHtml() {
    const supported = isSupported();
    const enabled = supported && isEnabled();
    const title = txt('🎙️ Sprachsteuerung im Training', '🎙️ Voice control during workouts');
    const hint = txt(
      'Steuere laufende Trainings per Sprache („Weiter“, „Next“, „Pause“, „Break“, „Stopp“, „Start“, „Go“, „Fortsetzen“). Nach einer Pause setzt auch „Weiter“ fort. Mikrofon ist nur während aktiver Trainings an.',
      'Control active workouts by voice (“Next”, “Weiter”, “Pause”, “Break”, “Stop”, “Start”, “Go”, “Fortsetzen”). Saying “Next” while paused also resumes. Microphone is only active during workouts.'
    );
    const unsupportedNote = !supported
      ? `<div class="mu" style="font-size:12px;color:var(--mc);margin-top:4px">${txt('Browser nicht unterstützt', 'Browser not supported')}</div>`
      : '';
    return `
      <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--bd)">
        <label class="settingsRow" style="align-items:flex-start;gap:10px;cursor:${supported ? 'pointer' : 'not-allowed'};${supported ? '' : 'opacity:.6'}">
          <input type="checkbox" id="bondVoiceToggle" ${enabled ? 'checked' : ''} ${supported ? '' : 'disabled'} onchange="window.BondVoice&&window.BondVoice.onSettingsToggle(this)">
          <span style="flex:1">
            <b>${title}</b>
            <div class="mu" style="font-size:12px;margin-top:3px;line-height:1.4">${hint}</div>
            ${unsupportedNote}
          </span>
        </label>
      </div>
    `;
  }

  function onSettingsToggle(inputEl) {
    if (!inputEl) return;
    if (!inputEl.checked) {
      setEnabled(false);
      stopAllInternal();
      showToast(txt('Sprachsteuerung deaktiviert', 'Voice control disabled'));
      return;
    }
    if (!isSupported()) {
      inputEl.checked = false;
      setEnabled(false);
      showToast(txt('Browser nicht unterstützt', 'Browser not supported'));
      return;
    }
    inputEl.disabled = true;
    requestPermission().then(granted => {
      inputEl.disabled = false;
      if (granted) {
        setEnabled(true);
        inputEl.checked = true;
        showToast(txt('🎙️ Sprachsteuerung aktiviert', '🎙️ Voice control enabled'));
      } else {
        setEnabled(false);
        inputEl.checked = false;
        showToast(txt('Mikrofon-Berechtigung erforderlich – Sprachsteuerung bleibt aus.', 'Microphone permission required – voice control stays off.'));
      }
    });
  }

  function refreshActiveViews() {
    try {
      if (window.WP && window.WP.active && typeof window.v3RenderPlayer === 'function') window.v3RenderPlayer();
      if (typeof window.render === 'function') window.render();
    } catch (_) {}
  }

  function toggleBtnHtml(opts) {
    if (!isSupported()) return '';
    ensureVoiceCss();
    const enabled = isEnabled();
    const compact = !!(opts && opts.compact);
    const micSvg = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
    const label = enabled ? txt('Sprache an', 'Voice on') : txt('Sprache', 'Voice');
    const title = enabled
      ? txt('Sprachsteuerung aktiv – Weiter / Pause / Start (tippen zum Ausschalten)', 'Voice control active – Next / Pause / Start (tap to turn off)')
      : txt('Sprachsteuerung aktivieren – Weiter / Pause / Start', 'Enable voice control – Next / Pause / Start');
    return `<button type="button" class="chip bond-voice-toggle ${enabled ? 'on' : ''}" onclick="window.BondVoice&&window.BondVoice.toggleDirect()" title="${title}" aria-label="${title}" aria-pressed="${enabled ? 'true' : 'false'}">${micSvg}${compact ? '' : `<span>${label}</span>`}</button>`;
  }

  function toggleDirect() {
    if (!isSupported()) {
      showToast(txt('Sprachsteuerung wird auf diesem Gerät nicht unterstützt.', 'Voice control is not supported on this device.'));
      return;
    }
    if (isEnabled()) {
      setEnabled(false);
      listening = false;
      stopWebRecognition();
      if (isNative()) {
        try { window.AndroidBridge.stopVoiceListening(); } catch (_) {}
      }
      showToast(txt('Sprachsteuerung deaktiviert', 'Voice control disabled'));
      refreshActiveViews();
      return;
    }
    requestPermission().then(granted => {
      if (granted) {
        setEnabled(true);
        if (sessions.length > 0) startEngineIfNeeded();
        showToast(txt('🎙️ Sprachbefehle aktiv: „Weiter“, „Pause“, „Start“', '🎙️ Voice active: say "Next", "Pause", "Resume"'));
      } else {
        setEnabled(false);
        showToast(txt('Mikrofon-Berechtigung erforderlich – Sprachsteuerung bleibt aus.', 'Microphone permission required – voice control stays off.'));
      }
      refreshActiveViews();
    });
  }

  window.BondVoice = {
    isNative,
    isSupported,
    isEnabled,
    setEnabled,
    isActive: () => listening && sessions.length > 0,
    requestPermission,
    start,
    stop,
    micBadgeHtml,
    toggleBtnHtml,
    toggleDirect,
    renderSettingsHtml,
    onSettingsToggle
  };
})();
