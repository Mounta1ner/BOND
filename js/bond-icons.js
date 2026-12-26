/* BOND v4.2 optional minimal icon style. Loaded LAST by loader.js.
   Presentation-only: existing navigation handlers, button classes, theme and layout stay intact. */
(function () {
  'use strict';
  if (typeof S === 'undefined' || typeof nav !== 'function' || typeof vSet !== 'function') return;
  S.ui = S.ui || {};
  if (!['classic', 'minimal'].includes(S.ui.bondIconStyle)) S.ui.bondIconStyle = 'classic';

  // Self-contained outline SVGs: no external Lucide library, asset or network dependency.
  const shapes = {
    home: '<path d="m3 10 9-7 9 7"/><path d="M5 9v12h14V9M9 21v-7h6v7"/>',
    plans: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 9h6M9 13h6M9 17h4"/>',
    body: '<path d="m6.5 6.5 11 11M4 9l5-5a1.4 1.4 0 0 0-2-2L2 7a1.4 1.4 0 0 0 2 2Zm13 13 5-5a1.4 1.4 0 0 0-2-2l-5 5a1.4 1.4 0 0 0 2 2ZM7 12l5-5a1.4 1.4 0 0 0-2-2l-5 5a1.4 1.4 0 0 0 2 2Zm7 7 5-5a1.4 1.4 0 0 0-2-2l-5 5a1.4 1.4 0 0 0 2 2Z"/>',
    mind: '<path d="M12 6a3 3 0 0 0-5.6-1.4A4 4 0 0 0 4 11a4 4 0 0 0 2 6.8A3.5 3.5 0 0 0 12 19V6ZM12 6a3 3 0 0 1 5.6-1.4A4 4 0 0 1 20 11a4 4 0 0 1-2 6.8A3.5 3.5 0 0 1 12 19V6Z"/><path d="M7 10c1.6 0 2.5 1 2.5 2.5M17 10c-1.6 0-2.5 1-2.5 2.5"/>',
    dashboard: '<path d="M3 3v18h18M7 17v-3M12 17v-5M17 17v-7"/><path d="m6 10 5-5 4 3 5-5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2M14 14h2M8 18h2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    stats: '<path d="M4 20v-6h4v6M10 20V9h4v11M16 20V4h4v16"/>',
    flame: '<path d="M12 22c-5 0-8-3.4-8-8 0-3.4 2-6.1 5-9-.3 3 1 5 2 5 2-2 3-5 3-8 4 3.5 6 7 6 12 0 4.6-3 8-8 8Z"/><path d="M12 22c-2.4 0-4-1.6-4-4 0-2 1-3.5 3-5 0 2 1 3 2 3 1-1 1-2 1-3 2 2 2 3.5 2 5 0 2.4-1.6 4-4 4Z"/>',
    progress: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
    energy: '<path d="m13 2-9 12h7l-1 8 10-12h-7l0-8Z"/>',
    wind: '<path d="M3 8h11a2.5 2.5 0 1 0-2.5-2.5M2 12h17a2 2 0 1 0-2-2M4 16h10a2.5 2.5 0 1 1-2.5 2.5"/>',
    sprig: '<path d="M4 21C8 16 14 12 19 5M10 15C5 15 4 12 5 8c4 0 6 3 5 7ZM14 11c-1-5 1-8 6-9 1 5-2 8-6 9Zm-4 5c3-4 7-4 11-2-2 4-6 5-11 2Z"/>',
    moon: '<path d="M20.9 13.3A9 9 0 0 1 10.7 3.1a9 9 0 1 0 10.2 10.2Z"/>',
    check: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m7 12 3 3 7-7"/>',
    trophy: '<path d="M7 3h10v7a5 5 0 0 1-10 0V3ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 4v5m-4 1h8"/>',
    skip: '<path d="m5 5 12 7-12 7V5ZM19 5v14"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.5-3.3 1.6 1.6 0 0 1 1.2-2.7H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9Z"/><path d="M7 11h.01M10 7h.01M15 7h.01M18 11h.01"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    save: '<path d="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 3v5h10V3M7 21v-8h10v8"/>',
    package: '<path d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5m-9 5v8M7.5 5.5l9 5"/>',
    scale: '<path d="M12 3v17m-5 1h10M4 7h16M6 7l-3 7h6L6 7Zm12 0-3 7h6l-3-7Z"/>',
    training: '<path d="M3 7v10m4-13v16m10-16v16m4-13v10M3 12h4m0 0h10m0 0h4"/>',
    tools: '<path d="m5 19 7-7m3-5 3 3 3-3a5 5 0 0 1-6 6l-7 7a2 2 0 1 1-3-3l7-7a5 5 0 0 1 6-6l-3 3Z"/>',
    arrows: '<path d="M3 12h18m-14-4-4 4 4 4m10-8 4 4-4 4"/>',
    note: '<path d="M12 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M10 14l1-4 7-7 3 3-7 7-4 1Z"/>',
    movie: '<path d="M3 9h18v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9Zm0 0L2 5l17-4 1 4L3 9Zm4-5 3 3m3-5 3 3m-6 8 5 3-5 3v-6Z"/>',
    import: '<path d="M12 3v11m-4-4 4 4 4-4M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>',
    gear: '<path d="m10 3-.6 2.2-1.5.9-2.2-.6-2 3.5 1.6 1.6v1.8l-1.6 1.6 2 3.5 2.2-.6 1.5.9.6 2.2h4l.6-2.2 1.5-.9 2.2.6 2-3.5-1.6-1.6v-1.8l1.6-1.6-2-3.5-2.2.6-1.5-.9L14 3Z"/><circle cx="12" cy="11.5" r="3"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    run: '<circle cx="15" cy="4.5" r="2"/><path d="m7.5 11.5 3.5-2.5 3 .5 2.5 2.5 2.5-.5M14 9.5 11 14l4.5 1.2-1 5.3M11 14l-3.5 3-3.5-1"/>',
    cycle: '<circle cx="6.5" cy="16.5" r="3.5"/><circle cx="17.5" cy="16.5" r="3.5"/><path d="m10 16.5 2.5-5.5h3.5l1.5 5.5M9.5 9.5h3M15.5 7.5h2"/>',
    walk: '<circle cx="12" cy="5" r="2"/><path d="M12 7v6l-3 7m3-7 3 7M9 11l3-2 3 2"/>',
    nordicWalk: '<circle cx="12" cy="5" r="2"/><path d="M12 7v6l-3 7m3-7 3 7M9 11l3-2 3 2M7 10l-3 11m13-11 3 11"/>',
    nordicSki: '<circle cx="13" cy="5" r="2"/><path d="m9 11 4-2 3 3-3 4 3 3M3 20l18-3M7 10l-3 9"/>',
    medal: '<circle cx="12" cy="14" r="5"/><path d="M9 3h6l-1 6h-4L9 3Z"/>',
    pin: '<path d="M12 18.2s-5.2-5.3-5.2-9.2a5.2 5.2 0 1 1 10.4 0c0 3.9-5.2 9.2-5.2 9.2Z"/><circle cx="12" cy="9" r="2.1"/><path d="M7.5 16.4C5.1 17 3.5 18 3.5 19.1c0 1.6 3.8 2.9 8.5 2.9s8.5-1.3 8.5-2.9c0-1.1-1.6-2.1-4-2.7"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    flag: '<path d="M5 3v18M5 4h11l-2 4 2 4H5"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6ZM9 3v15M15 6v15"/>',
    camera: '<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 6 9.5 4h5L16 6"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 16-5-5L6 20"/>',
    mountain: '<path d="m3 19 6-11 4 6 3-4 5 9H3Z"/>',
    road: '<path d="M8 3 4 21M16 3l4 18M12 5v3M12 11v3M12 17v3"/>',
    star: '<path d="m12 3 2.8 5.6 6.2.9-4.5 4.4 1.1 6.1L12 17l-5.6 3 1.1-6.1L3 9.5l6.2-.9L12 3Z"/>',
    tree: '<path d="m12 3-5 7h3l-4 6h12l-4-6h3L12 3ZM12 16v5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.1 1.3 1.2 2.1h4.6c.1-.8.5-1.6 1.2-2.1A6 6 0 0 0 12 3Z"/>',
    share: '<path d="M12 16V4m-4 4 4-4 4 4M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M4 19h16"/>',
    car: '<path d="M5 11 7 6h10l2 5M3 11h18v6H3v-6ZM6 17v2M18 17v2"/><circle cx="7" cy="14" r="1"/><circle cx="17" cy="14" r="1"/>',
    puzzle: '<path d="M9 4h4v2a2 2 0 1 0 4 0V4h3v5h-2a2 2 0 1 0 0 4h2v7h-6v-2a2 2 0 1 0-4 0v2H4v-7h2a2 2 0 1 0 0-4H4V4h5Z"/>',
    numbers: '<path d="M9 4 7 20M17 4l-2 16M5 9h14M4 15h14"/>',
    sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
    faders: '<path d="M6 4v16M12 4v16M18 4v16"/><path d="M4 9h4M10 15h4M16 11h4"/>',
    traffic: '<rect x="7" y="2" width="10" height="20" rx="5"/><circle cx="12" cy="7" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="17" r="1.5"/>',
    cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5 12 12l8-4.5M12 12v9"/>',
    divide: '<path d="M5 12h14"/><circle cx="12" cy="6.5" r="1.2"/><circle cx="12" cy="17.5" r="1.2"/>',
    ruler: '<path d="M4 20h16L4 4v16ZM8 16h5L8 11v5Z"/>',
    sprout: '<path d="M12 21v-9m0 0C12 7 15 4 20 4c0 5-3 8-8 8Zm0 3C12 10 9 7 4 7c0 5 3 8 8 8Z"/>',
    takeoff: '<path d="M3 20h18M4 15l14-5 2 1-9 5-4 1-3-2Zm7-5L8 5l2.5-.5L15 8"/>',
    plane: '<path d="M12 2v19M12 7l9 6v2l-9-3-9 3v-2l9-6ZM9 19l3-1.5 3 1.5"/>',
    sunglasses: '<path d="M3 10h18M4 10c0 5 2 7 4.5 7S12 15 12 11c0 4 1 6 3.5 6S20 15 20 10M3 10l2-4h2M21 10l-2-4h-2"/>',
    compass: '<circle cx="12" cy="12" r="9"/><polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5"/>',
    rotate: '<path d="M20 11a8 8 0 0 0-14.5-4.5M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5M20 20v-4h-4"/>',
    diamond: '<polygon points="12,3 21,12 12,21 3,12"/>',
    pattern: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><circle cx="17" cy="17" r="3"/>',
    drum: '<ellipse cx="12" cy="8" rx="8" ry="3.5"/><path d="M4 8v7c0 2 3.6 3.5 8 3.5s8-1.5 8-3.5V8M7 3l5 4M17 3l-5 4"/>',
    guitar: '<path d="m14 10 6-6m-2 0h2v2M9.5 9.5a4 4 0 0 0-4 6.5c1.5 2 4 3 6 1.5a4 4 0 0 0 2-6l-4-2Z"/><circle cx="9.5" cy="14.5" r="1"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    joker: '<rect x="5" y="3" width="14" height="18" rx="2"/><polygon points="12,8 14,12 12,16 10,12"/>',
    journal: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4M12 12h4"/>',
    bookOpen: '<path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2V5Zm20 0h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8V5Z"/>',
    books: '<path d="M4 4h4v16H4V4Zm5 2h4v14H9V6Zm5.5-.5 3.8 1-3.3 13.5-3.8-1L14.5 5.5Z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    soundOn: '<path d="M11 5 6 9H3v6h3l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7m3-9.5a8.5 8.5 0 0 1 0 12"/>',
    soundOff: '<path d="M11 5 6 9H3v6h3l5 4V5Zm10 4-6 6m0-6 6 6"/>',
    hourglass: '<path d="M6 3h12M6 21h12M8 3v4c0 2.5 4 4 4 5s-4 2.5-4 5v4M16 3v4c0 2.5-4 4-4 5s4 2.5 4 5v4"/>',
    alert: '<path d="M12 3 2 20h20L12 3Zm0 7v4m0 3.5h.01"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.7 2.7 0 0 1 5.2.8c0 1.8-2.7 2.2-2.7 4m0 3.2h.01"/>',
    unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" stroke="none"/>',
    heart: '<path d="M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9Z"/>',
    shadow: '<g opacity=".38" transform="translate(-3.4,0)"><circle cx="15" cy="4.5" r="1.9"/><path d="m7.5 11.5 3.5-2.5 3 .5 2.5 2.5 2.5-.5M14 9.5 11 14l4.5 1.2-1 5.3M11 14l-3.5 3-3.5-1"/></g><circle cx="15" cy="4.5" r="2"/><path d="m7.5 11.5 3.5-2.5 3 .5 2.5 2.5 2.5-.5M14 9.5 11 14l4.5 1.2-1 5.3M11 14l-3.5 3-3.5-1"/>',
    sax: '<path d="M7 4h2c1.7 0 2.8 1.1 2.8 2.8v8.4a3.1 3.1 0 0 0 6.2 0v-2l2.2-1.4v3.4a5.3 5.3 0 0 1-10.6 0V6.8c0-.6-.4-.9-1.1-.9H7V4Z"/><ellipse cx="19" cy="11.4" rx="2.1" ry="1.2"/>',
    spark: '<path d="M12 3l1.9 5.6L19.5 10l-5.6 1.4L12 17l-1.9-5.6L4.5 10l5.6-1.4L12 3Z"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.3 2.3 4.8-5"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5M3 18l9 5 9-5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    footprints: '<path d="M7.5 13c-1.8 0-3-1.6-3-4 0-3 1.4-5.5 3-5.5 1.8 0 2.5 2 2.2 4.8-.2 2.5-.6 4.7-2.2 4.7ZM7.2 16c1.2 0 2 1 2 2.3S8.4 20.5 7.2 20.5s-2-.9-2-2.2S6 16 7.2 16ZM16.5 11c1.8 0 3-1.6 3-4 0-3-1.4-5.5-3-5.5-1.8 0-2.5 2-2.2 4.8.2 2.5.6 4.7 2.2 4.7ZM16.8 14c-1.2 0-2 1-2 2.3s.8 2.2 2 2.2 2-.9 2-2.2-.8-2.3-2-2.3Z"/>',
    shield: '<path d="M12 3 4.5 6v5.5C4.5 16.4 7.7 20 12 21c4.3-1 7.5-4.6 7.5-9.5V6L12 3Z"/>',
    gradCap: '<path d="m2 9 10-5 10 5-10 5L2 9Zm4 2.5V16c0 1.8 2.7 3 6 3s6-1.2 6-3v-4.5M22 9v6"/>',
    eye: '<path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.8"/>',
    satellite: '<circle cx="12" cy="12" r="2"/><path d="m14.8 9.2 4-4M5.2 18.8l4-4M7.5 6.5l2.5 2.5M14 14l2.5 2.5M4 10a8 8 0 0 1 6-6m10 10a8 8 0 0 1-6 6"/>',
    crown: '<path d="M3 18h18l-1.5-10-4.5 4L12 6l-3 6-4.5-4L3 18Z"/>',
    gem: '<path d="M6 4h12l3 5-9 11L3 9l3-5Zm-3 5h18"/>',
    thought: '<path d="M5 17h14a3 3 0 0 0 .5-5.95A4.5 4.5 0 0 0 11 8a3.8 3.8 0 0 0-5.8 3.2A3 3 0 0 0 5 17Z"/><circle cx="8" cy="20" r="1.2"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6M12 2v3"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-3 0h6"/>',
    tap: '<path d="M9 11V6a2 2 0 1 1 4 0v5m0-1a2 2 0 1 1 4 0v2m0-1a2 2 0 1 1 4 0v3c0 4-3 7-7 7h-2c-3 0-5-2-6.5-4.5L4 14a1.8 1.8 0 0 1 3-2l2 2"/>',
    bellOff: '<path d="M13.7 21a2 2 0 0 1-3.4 0M18 8a6 6 0 0 0-9.3-5M6.3 6.3A6 6 0 0 0 6 8c0 7-3 9-3 9h14M2 2l20 20"/>',
    dot: '<circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/>'
  };
  const glyphs = {'🏠':'home','⌂':'home','📋':'plans','📆':'calendar','📅':'calendar','💪':'body','🧠':'mind','📈':'progress','📊':'stats','🎯':'target','🔥':'flame','⚡':'energy','✅':'check','🏆':'trophy','⏭':'skip','🎨':'palette','🔔':'bell','🔕':'bellOff','📱':'phone','💾':'save','📦':'package','⚖':'scale','🏋':'training','🛠':'tools','↔':'arrows','📝':'note','🎬':'movie','📥':'import','⚙':'gear','🌬':'wind','🌿':'sprig','🌙':'moon','✏':'edit','✎':'edit','🏃':'run','🚴':'cycle','🚶':'walk','🥾':'nordicWalk','⛷':'nordicSki','🎿':'nordicSki','🏅':'medal','📍':'pin','🎵':'music','🏁':'flag','🗺':'map','📸':'camera','📷':'camera','🖼':'image','⛰':'mountain','🛣':'road','⭐':'star','☆':'star','🌟':'star','✨':'spark','🌲':'tree','🗑':'trash','💡':'bulb','📤':'share','⬇':'download','🚗':'car','🧩':'puzzle','🔢':'numbers','🎛':'sliders','🎚':'faders','🚦':'traffic','🧊':'cube','➗':'divide','📐':'ruler','🌱':'sprout','🛫':'takeoff','✈':'plane','🕶':'sunglasses','🧭':'compass','🔄':'rotate','🔷':'diamond','💠':'pattern','🥁':'drum','🎸':'guitar','📂':'folder','⏸':'pause','⏹':'stop','🃏':'joker','📓':'journal','📖':'bookOpen','📚':'books','🔒':'lock','🔐':'lock','🔊':'soundOn','🔇':'soundOff','⏳':'hourglass','⏱':'timer','⚠':'alert','👤':'user','❓':'help','🔓':'unlock','☀':'sun','🌓':'contrast','🫶':'heart','👻':'shadow','👥':'shadow','🎷':'sax','👣':'footprints','🛡':'shield','🎓':'gradCap','👁':'eye','🛰':'satellite','👑':'crown','💎':'gem','💭':'thought','🎙':'mic','👆':'tap','🟢':'dot','🟡':'dot'};
  function svg(name, cls) {
    if (!shapes[name]) return '';
    return '<svg class="bond-min-icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + shapes[name] + '</svg>';
  }
  window.bondSvg = svg;
  function css() {
    if (document.getElementById('bond-minimal-css')) return;
    const style = document.createElement('style');
    style.id = 'bond-minimal-css';
    style.textContent = '.bond-min-icon{width:1em;height:1em;display:inline-block;vertical-align:-.13em;color:inherit;stroke:currentColor;flex-shrink:0}' +
      '#nav .bond-min-icon{width:22px;height:22px;display:block;margin:0 auto;vertical-align:middle}' +
      '.bond-min-preview{display:inline-flex;align-items:center;gap:7px}.bond-min-preview svg{font-size:20px}';
    document.head.appendChild(style);
  }
  const pattern = new RegExp('(' + Object.keys(glyphs).join('|') + ')[\uFE0E\uFE0F]?', 'gu');
  const skip = 'script,style,textarea,option,[contenteditable],svg,[data-bond-icon-choice]';
  function isActivityLabel(text) {
    return /^\s*🎯[\uFE0E\uFE0F]?\s*(?:Aktivität(?:en)?|Activities|Activity)(?![\p{L}\p{N}_])/iu.test(text);
  }
  function replaceActivityLabels(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.parentElement && !node.parentElement.closest(skip) && isActivityLabel(node.parentElement.textContent)) {
        const changed = node.nodeValue.replace(/^(\s*)🎯[\uFE0E\uFE0F]?/u, '$1⚡');
        if (changed !== node.nodeValue) node.nodeValue = changed;
      }
    }
  }
  function isSupporterUnlocked() {
    return typeof window.isBondSupporterUnlocked === 'function'
      ? window.isBondSupporterUnlocked()
      : !!(typeof S === 'object' && S && S.supporterUnlocked);
  }
  function replaceGlyphs(root) {
    if (!root) return;
    if (S.ui.bondIconStyle !== 'minimal' || !isSupporterUnlocked()) {
      root.querySelectorAll('svg[data-bond-original]').forEach(icon => icon.replaceWith(document.createTextNode(icon.getAttribute('data-bond-original'))));
      replaceActivityLabels(root);
      return;
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement || node.parentElement.closest(skip)) continue;
      if (Array.from(node.nodeValue.matchAll(pattern)).length) nodes.push(node);
    }
    for (const node of nodes) {
      const text = node.nodeValue;
      const frag = document.createDocumentFragment();
      let last = 0;
      for (const match of text.matchAll(pattern)) {
        if (match.index > last) frag.appendChild(document.createTextNode(text.slice(last, match.index)));
        const holder = document.createElement('span');
        const activity = match[1] === '🎯' && isActivityLabel(node.parentElement.textContent) && !text.slice(0, match.index).trim();
        const icon = activity ? 'energy' : match[1] === '\u{1F4C8}' && root.id === 'nav' ? 'dashboard' : glyphs[match[1]];
        holder.innerHTML = svg(icon);
        const graphic = holder.firstChild;
        graphic.setAttribute('data-bond-original', activity ? '⚡' : match[0]);
        if (!node.parentElement.closest('#nav,[aria-label],[aria-labelledby]')) {
          graphic.removeAttribute('aria-hidden');
          graphic.setAttribute('role', 'img');
          graphic.setAttribute('aria-label', activity ? '⚡' : match[0]);
        }
        frag.appendChild(graphic);
        last = match.index + match[0].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.replaceWith(frag);
    }
  }
  window.bondSetIconStyle = function (style) {
    if (style === 'minimal' && !isSupporterUnlocked()) {
      if (typeof toast === 'function') {
        toast((typeof S === 'object' && S?.lang === 'en')
          ? '🔒 Can be unlocked by purchasing the Supporter Pack'
          : '🔒 Kann mit Kauf des Supporter-Pakets freigeschaltet werden');
      }
      if (typeof window.bondOpenSupporterModal === 'function') window.bondOpenSupporterModal('minimal');
      return;
    }
    S.ui.bondIconStyle = style === 'minimal' ? 'minimal' : 'classic';
    S.ui.bondIconStyleManual = true;
    save(); render();
  };
  const oldNav = nav;
  nav = function () {
    oldNav.apply(this, arguments);
    css();
    replaceGlyphs(document.getElementById('nav'));
  };
  function iconChoice() {
    const section = document.createElement('div');
    section.dataset.bondIconChoice = 'true';
    const isEn = typeof S === 'object' && S?.lang === 'en';
    const heading = isEn ? 'In-App Icons' : 'In-App-Icons';
    const unlocked = isSupporterUnlocked();
    const activeStyle = (S.ui.bondIconStyle === 'minimal' && unlocked) ? 'minimal' : 'classic';
    const lockTitle = isEn
      ? 'Can be unlocked by purchasing the Supporter Pack'
      : 'Kann mit Kauf des Supporter-Pakets freigeschaltet werden';
    const minimalBtn = unlocked
      ? '<button class="chip ' + (activeStyle === 'minimal' ? 'on' : '') + '" onclick="bondSetIconStyle(\'minimal\')"><span class="bond-min-preview">' + (activeStyle === 'minimal' ? '✓ ' : '') + svg('home') + ' Minimal</span></button>'
      : '<button class="chip is-locked" onclick="bondSetIconStyle(\'minimal\')" title="' + lockTitle + '"><span class="bond-min-preview">🔒 ' + svg('home') + ' Minimal</span></button>';
    section.innerHTML = '<p style="margin-top:12px"><b>' + heading + '</b></p>' +
      '<div class="r"><button class="chip ' + (activeStyle === 'classic' ? 'on' : '') + '" onclick="bondSetIconStyle(\'classic\')">🏠 Classic</button>' +
      minimalBtn + '</div>';
    return section;
  }
  window.bondToggleAppearance = function (opened) {
    window._bondSettingsOpen = window._bondSettingsOpen || {};
    window._bondSettingsOpen.appearance = !!opened;
  };
  const oldSet = vSet;
  vSet = function () {
    const tpl = document.createElement('template');
    tpl.innerHTML = oldSet.apply(this, arguments);
    // Place the preference in the collapsible content, never next to <details>.
    const palette = tpl.content.querySelector('button[onclick^="setPalette("]');
    const mode = tpl.content.querySelector('button[onclick^="setMode("]');
    const theme = tpl.content.querySelector('button[onclick^="setTheme("]');
    const control = palette || mode || theme;
    const card = control?.closest('.c');
    const existing = control?.closest('details') || card?.querySelector(':scope > details');
    if (!tpl.content.querySelector('[data-bond-icon-choice]') && (existing || card)) {
      if (existing) {
        existing.appendChild(iconChoice());
      } else {
        // This app version renders Appearance as a plain card. Make it collapsible.
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        const title = card.querySelector(':scope > h3');
        summary.textContent = title?.textContent.trim() || (S.lang === 'en' ? 'Appearance' : 'Darstellung');
        summary.style.cssText = 'font-weight:700;cursor:pointer';
        if (title) title.remove();
        const content = document.createElement('div');
        content.style.marginTop = '12px';
        while (card.firstChild) content.appendChild(card.firstChild);
        content.appendChild(iconChoice());
        details.append(summary, content);
        if (window._bondSettingsOpen?.appearance) details.setAttribute('open', '');
        details.setAttribute('ontoggle', "bondToggleAppearance(this.open)");
        card.appendChild(details);
      }
    }
    return tpl.innerHTML;
  };
  // Render is called by the loader and on every page switch; keep all other emoji in sync.
  const oldRender = render;
  render = function () {
    const result = oldRender.apply(this, arguments);
    refreshContent();
    return result;
  };
  function refreshContent() {
    ['app', 'v27Overlay', 'v3OutCountdownOverlay', 'v3OutTrackerOverlay', 'v3OutBigMapOverlay', 'v3OutHistMapOverlay', 'v3CogOverlay', 'v3TourOverlay'].forEach(id => replaceGlyphs(document.getElementById(id)));
  }
  css();
  refreshContent();
  // Some in-app controls update via innerHTML without going through render().
  if (typeof MutationObserver === 'function') {
    const watch = new MutationObserver(records => {
      const roots = new Set();
      for (const record of records) {
        const parent = record.target.nodeType === 1 ? record.target : record.target.parentElement;
        const root = parent?.closest('#app,#nav,#v27Overlay,#v3OutCountdownOverlay,#v3OutTrackerOverlay,#v3OutBigMapOverlay,#v3OutHistMapOverlay,#v3CogOverlay,#v3TourOverlay');
        if (!root || parent.closest(skip)) continue;
        if (record.type === 'characterData' || Array.from(record.addedNodes).some(node => node.nodeType === 3 || (node.nodeType === 1 && !node.matches('svg[data-bond-original]')))) roots.add(root);
      }
      roots.forEach(replaceGlyphs);
    });
    const observeRoot = root => { if (root) watch.observe(root, { childList: true, subtree: true, characterData: true }); };
    ['app', 'nav', 'v27Overlay', 'v3OutCountdownOverlay', 'v3OutTrackerOverlay', 'v3OutBigMapOverlay', 'v3OutHistMapOverlay', 'v3CogOverlay', 'v3TourOverlay'].forEach(id => observeRoot(document.getElementById(id)));
    watch.observe(document.body, { childList: true });
    const bodyObserver = new MutationObserver(() => {
      ['v27Overlay', 'v3OutCountdownOverlay', 'v3OutTrackerOverlay', 'v3OutBigMapOverlay', 'v3OutHistMapOverlay', 'v3CogOverlay', 'v3TourOverlay'].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.dataset.bondObserved) {
          el.dataset.bondObserved = '1';
          observeRoot(el);
          replaceGlyphs(el);
        }
      });
    });
    bodyObserver.observe(document.body, { childList: true });
  }
})();
