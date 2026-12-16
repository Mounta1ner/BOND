(function () {
  if (window.Capacitor || window.AndroidBridge || location.protocol === 'capacitor:') return;

  const HOLDER = 'Marvin Berger';
  const IBAN = 'AT55 1912 0805 2940 8009';

  function isAndroidEnv() {
    return !!(window.Capacitor || window.AndroidBridge || location.protocol === 'capacitor:');
  }

  function showCopiedToast(isEn) {
    if (typeof toast === 'function') {
      toast(isEn ? 'IBAN copied' : 'IBAN kopiert');
    }
  }

  function fallbackCopy(text, isEn) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      ta.style.pointerEvents = 'none';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) showCopiedToast(isEn);
    } catch (_) {}
  }

  function copyIban() {
    const isEn = window.S?.lang === 'en';
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(IBAN).then(
        () => showCopiedToast(isEn),
        () => fallbackCopy(IBAN, isEn)
      );
      return;
    }
    fallbackCopy(IBAN, isEn);
  }

  function renderCard(variant) {
    if (isAndroidEnv()) return '';
    const isEn = window.S?.lang === 'en';
    const holderLabel = isEn ? 'Account holder' : 'Inhaber';
    const btnLabel = isEn ? 'Copy IBAN' : 'IBAN kopieren';

    if (variant === 'imprint') {
      const title = isEn ? 'Support the developer' : 'Spende an Entwickler';
      return (
        `<div style="margin-top:12px;padding:12px;border-radius:12px;border:1px solid var(--bd);background:var(--c2)">` +
          `<div style="font-weight:700;margin-bottom:6px">${title}</div>` +
          `<div class="mu" style="font-size:13px">${holderLabel}: ${HOLDER}</div>` +
          `<div style="margin-top:4px;font-size:13px">IBAN: <code style="user-select:all;font-family:monospace;font-weight:600">${IBAN}</code></div>` +
          `<button type="button" class="b g" style="margin-top:8px" onclick="window.BOND_WEB_SUPPORT&&window.BOND_WEB_SUPPORT.copyIban()">${btnLabel}</button>` +
        `</div>`
      );
    }

    if (variant === 'finance') {
      const intro = isEn
        ? '… or support the developer directly:'
        : '… oder unterstütze den Entwickler direkt bei der Weiterentwicklung von BOND:';
      const note = isEn
        ? '100% voluntary · No automatic transfer is triggered.'
        : '100 % freiwillig · Es wird keine Überweisung automatisch gestartet.';
      return (
        `<div style="margin-top:10px;margin-bottom:10px;padding:12px;border-radius:12px;border:1px solid var(--bd);background:var(--c2)">` +
          `<div style="font-weight:600;margin-bottom:6px">${intro}</div>` +
          `<div class="mu" style="font-size:13px">${holderLabel}: ${HOLDER}</div>` +
          `<div style="margin-top:4px;font-size:13px">IBAN: <code style="user-select:all;font-family:monospace;font-weight:600">${IBAN}</code></div>` +
          `<button type="button" class="b g" style="margin-top:8px" onclick="window.BOND_WEB_SUPPORT&&window.BOND_WEB_SUPPORT.copyIban()">${btnLabel}</button>` +
          `<p class="mu" style="font-size:11px;margin:6px 0 0">${note}</p>` +
        `</div>`
      );
    }

    return '';
  }

  window.BOND_WEB_SUPPORT = {
    holder: HOLDER,
    iban: IBAN,
    copyIban,
    renderCard
  };
})();
