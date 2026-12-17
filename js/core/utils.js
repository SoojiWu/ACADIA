/* ==========================================================================
   ACADIA CORE UTILITIES — Formatting, DOM Helpers, Vector Icons & Toasts
   ========================================================================== */

window.AcadiaUtils = (function () {
  const ICONS = {
    sparkLogo: `<svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="18" cy="18" r="17" style="fill:var(--wave-accent-lag, #D4D4F0)"/><circle cx="18" cy="18" r="15" style="fill:var(--wave-top, #25284A)"/><circle cx="18" cy="18" r="13.2" style="fill:var(--wave-mid, #4A5086)"/><path d="M18 6.5 C15.8 12.2 13 17.2 9.2 21.2 C12.5 20.5 15 17.1 18 11.2 C21 17.1 23.5 20.5 26.8 21.2 C23 17.2 20.2 12.2 18 6.5 Z" fill="#FFFFFF"/><path d="M18 16.5 L18.7 18.4 L20.6 19.1 L18.7 19.8 L18 21.7 L17.3 19.8 L15.4 19.1 L17.3 18.4 Z" fill="#FFFFFF"/><path d="M11.6 24.4 C13.8 22.4 16.2 22.6 17.8 24.2 L17.8 25.6 C16 24.2 13.7 24.1 11.2 25.1 Z" fill="#E5E6FA"/><path d="M24.4 24.4 C22.2 22.4 19.8 22.6 18.2 24.2 L18.2 25.6 C20 24.2 22.3 24.1 24.8 25.1 Z" fill="#E5E6FA"/><rect x="10.2" y="26.8" width="15.6" height="1.5" rx="0.75" fill="#FFFFFF"/></svg>`,
    sparkle: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>`,
    productivity: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>`,
    bookOpen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
    aiWorkspace: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/></svg>`,
    finance: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v5c0 1.66 3.13 3 7 3s7-1.34 7-3V6"/><path d="M5 11v5c0 1.66 3.13 3 7 3s7-1.34 7-3v-5"/></svg>`,
    research: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><circle cx="11.5" cy="9.5" r="2.5"/><path d="M13.5 11.5L16 14"/></svg>`,
    creativeStudio: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>`,
    palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.75 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9z"/></svg>`,
    studyHub: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    crown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7z"/><path d="M5 20h14"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    chevronDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
    chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
    arrowRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
    arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    flame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 17c1.38 0 2.5-1.12 2.5-2.5 0-1.43-.95-2.3-1.88-3.25-.44-.45-.78-.98-.87-1.75-1.45.8-2.25 2.38-2.25 5z"/><path d="M12 2c.6 3.7 3.8 5.6 5.5 8.2a7.5 7.5 0 1 1-11 0C8.1 7.8 10 6 12 2z"/></svg>`,
    trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
    micOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
    video: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`,
    videoOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
    screenShare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><polyline points="9 10 12 7 15 10"/><line x1="12" y1="7" x2="12" y2="14"/></svg>`,
    phoneOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/></svg>`,
    table: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>`,
    folder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    google: `<svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/><path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z" transform="translate(0 -1.2)"/><path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 20.1 7.4 23 12 23z"/></svg>`,
    microsoft: `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="9.3" height="9.3" rx="1" fill="#F25022"/><rect x="12.7" y="2" width="9.3" height="9.3" rx="1" fill="#7FBA00"/><rect x="2" y="12.7" width="9.3" height="9.3" rx="1" fill="#00A4EF"/><rect x="12.7" y="12.7" width="9.3" height="9.3" rx="1" fill="#FFB900"/></svg>`,
    apple: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"/></svg>`,
    graduationCap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/></svg>`,
    shieldCheck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
    helpCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    document: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
    flashcard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
    checkCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    brush: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="3" width="6" height="6" rx="1.5"/><rect x="9" y="15" width="6" height="6" rx="1.5"/><path d="M6 9v3a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9"/><line x1="12" y1="14" x2="12" y2="15"/></svg>`,
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`
  };

  const AVATAR_PRESETS = [
    { id: 'bunny', label: 'Acadia Scholar', emoji: '🐰', bg: 'linear-gradient(135deg, #6B46B2, #464B80)' },
    { id: 'grad', label: 'Honors Cap', emoji: '🎓', bg: 'linear-gradient(135deg, #464B80, #25284A)' },
    { id: 'star', label: 'Nova Star', emoji: '✨', bg: 'linear-gradient(135deg, #7C52C4, #4D5392)' },
    { id: 'owl', label: 'Night Owl', emoji: '🦉', bg: 'linear-gradient(135deg, #3A3F73, #6B46B2)' },
    { id: 'cat', label: 'Cozy Cat', emoji: '🐱', bg: 'linear-gradient(135deg, #0D9488, #464B80)' },
    { id: 'rocket', label: 'Explorer', emoji: '🚀', bg: 'linear-gradient(135deg, #4A549E, #7C52C4)' },
    { id: 'art', label: 'Studio Muse', emoji: '🎨', bg: 'linear-gradient(135deg, #8B5CF6, #5A389E)' },
    { id: 'leaf', label: 'Botanist', emoji: '🌿', bg: 'linear-gradient(135deg, #15803D, #0D9488)' }
  ];

  const ACADIA_CREST_LIVE_SVG = `
    <svg class="acadia-crest-svg" viewBox="0 0 360 360" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Acadia Official Circular Emblem">
      <defs>
        <radialGradient id="crestField" cx="42%" cy="34%" r="66%">
          <stop offset="0%" stop-color="#5D63A1"/>
          <stop offset="56%" stop-color="#484E85"/>
          <stop offset="100%" stop-color="#383D6D"/>
        </radialGradient>
        <linearGradient id="crestOuterRim" x1="36" y1="24" x2="324" y2="336" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ECECFA"/>
          <stop offset="50%" stop-color="#CFCFEB"/>
          <stop offset="100%" stop-color="#B6B6DC"/>
        </linearGradient>
        <linearGradient id="crestSilver" x1="120" y1="60" x2="240" y2="270" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="68%" stop-color="#F0F1FB"/>
          <stop offset="100%" stop-color="#C9CBEB"/>
        </linearGradient>
        <linearGradient id="crestSilverShade" x1="180" y1="92" x2="180" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="55%" stop-color="#D7D9F4"/>
          <stop offset="100%" stop-color="#B3B6DF"/>
        </linearGradient>
        <radialGradient id="starAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.72"/>
          <stop offset="55%" stop-color="#C8C6F4" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#C8C6F4" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- Outer Frosted Periwinkle-Lavender Ring -->
      <circle class="crest-outer-rim" cx="180" cy="180" r="170" fill="url(#crestOuterRim)"/>

      <!-- Deep Midnight Indigo Inner Ring -->
      <circle cx="180" cy="180" r="152" fill="#25284A"/>

      <!-- Main Slate-Indigo Medallion Field -->
      <circle cx="180" cy="180" r="137" fill="url(#crestField)"/>
      <circle cx="180" cy="180" r="136" stroke="rgba(255,255,255,0.18)" stroke-width="1.6"/>

      <!-- Left Symmetrical Silver-White Laurel Wreath -->
      <g class="crest-laurel-left" fill="url(#crestSilver)">
        <path d="M100 227 C75 198 72 152 97 114" fill="none" stroke="#E4E5F8" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="98" cy="119" rx="11.5" ry="4.2" transform="rotate(-46 98 119)"/>
        <ellipse cx="86" cy="135" rx="11.5" ry="4.2" transform="rotate(-32 86 135)"/>
        <ellipse cx="98" cy="142" rx="10" ry="3.8" transform="rotate(-68 98 142)"/>
        <ellipse cx="78" cy="154" rx="12" ry="4.3" transform="rotate(-16 78 154)"/>
        <ellipse cx="92" cy="162" rx="10.5" ry="3.9" transform="rotate(-54 92 162)"/>
        <ellipse cx="75" cy="175" rx="12" ry="4.3" transform="rotate(-2 75 175)"/>
        <ellipse cx="90" cy="182" rx="10.5" ry="3.9" transform="rotate(-38 90 182)"/>
        <ellipse cx="78" cy="197" rx="11.5" ry="4.2" transform="rotate(14 78 197)"/>
        <ellipse cx="93" cy="202" rx="10" ry="3.8" transform="rotate(-20 93 202)"/>
        <ellipse cx="87" cy="216" rx="10.5" ry="4" transform="rotate(30 87 216)"/>
      </g>

      <!-- Right Symmetrical Silver-White Laurel Wreath -->
      <g class="crest-laurel-right" fill="url(#crestSilver)">
        <path d="M260 227 C285 198 288 152 263 114" fill="none" stroke="#E4E5F8" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="262" cy="119" rx="11.5" ry="4.2" transform="rotate(46 262 119)"/>
        <ellipse cx="274" cy="135" rx="11.5" ry="4.2" transform="rotate(32 274 135)"/>
        <ellipse cx="262" cy="142" rx="10" ry="3.8" transform="rotate(68 262 142)"/>
        <ellipse cx="282" cy="154" rx="12" ry="4.3" transform="rotate(16 282 154)"/>
        <ellipse cx="268" cy="162" rx="10.5" ry="3.9" transform="rotate(54 268 162)"/>
        <ellipse cx="285" cy="175" rx="12" ry="4.3" transform="rotate(2 285 175)"/>
        <ellipse cx="270" cy="182" rx="10.5" ry="3.9" transform="rotate(38 270 182)"/>
        <ellipse cx="282" cy="197" rx="11.5" ry="4.2" transform="rotate(-14 282 197)"/>
        <ellipse cx="267" cy="202" rx="10" ry="3.8" transform="rotate(20 267 202)"/>
        <ellipse cx="273" cy="216" rx="10.5" ry="4" transform="rotate(-30 273 216)"/>
      </g>

      <!-- Sculpted 'A' Academic Peak Arch & Flowing Inner Ribbons -->
      <g class="crest-spire">
        <path d="M180 56 C158 112 132 162 94 202 C125 196 150 166 180 100 C210 166 235 196 266 202 C228 162 202 112 180 56 Z" fill="url(#crestSilver)"/>
        <path d="M180 98 C164 138 148 168 122 192 C144 185 162 158 178 116 Z" fill="url(#crestSilverShade)"/>
        <path d="M180 98 C196 138 212 168 238 192 C216 185 198 158 182 116 Z" fill="url(#crestSilverShade)"/>
        <path d="M178 122 C169 148 162 168 150 183 C164 176 172 158 179 132 Z" fill="#D5D7F4"/>
        <path d="M182 122 C191 148 198 168 210 183 C196 176 188 158 181 132 Z" fill="#D5D7F4"/>
      </g>

      <!-- Guiding 4-Point Spark Star Nestled Inside Arch -->
      <g class="crest-star-top">
        <circle cx="180" cy="176" r="24" fill="url(#starAura)"/>
        <path d="M180 158 L184.2 171.8 L198 176 L184.2 180.2 L180 194 L175.8 180.2 L162 176 L175.8 171.8 Z" fill="#FFFFFF"/>
      </g>

      <!-- Open Sculpted Silver-White Book Above Wordmark -->
      <g class="crest-book">
        <path d="M117 224 C138 202 162 202 178 219 L178 231 C160 218 136 218 111 229 Z" fill="url(#crestSilver)"/>
        <path d="M243 224 C222 202 198 202 182 219 L182 231 C200 218 224 218 249 229 Z" fill="url(#crestSilver)"/>
        <path d="M122 215 C140 202 161 202 177 215" stroke="#454B80" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M238 215 C220 202 199 202 183 215" stroke="#454B80" stroke-width="2.2" stroke-linecap="round"/>
      </g>

      <!-- Twin Architectural Rules + Bold Italic Serif ACADIA Wordmark -->
      <rect x="98" y="236" width="164" height="4" rx="2" fill="#FFFFFF"/>
      <rect x="94" y="242.5" width="172" height="2" rx="1" fill="#DFE0F7"/>

      <text x="180" y="275" text-anchor="middle" fill="#FFFFFF" font-family="Georgia, Cambria, 'Times New Roman', serif" font-size="34" font-weight="700" font-style="italic" letter-spacing="3.2">ACADIA</text>

      <rect x="97" y="283" width="166" height="4" rx="2" fill="#FFFFFF"/>
      <rect x="93" y="289.5" width="174" height="2" rx="1" fill="#DFE0F7"/>

      <!-- Orbiting Interactive Sparkles (appear on close/hover/click) -->
      <g class="crest-sparkles" fill="#EAE9FC">
        <path class="spark-dot s1" d="M132 82 L134 87 L139 89 L134 91 L132 96 L130 91 L125 89 L130 87 Z"/>
        <path class="spark-dot s2" d="M228 82 L230 87 L235 89 L230 91 L228 96 L226 91 L221 89 L226 87 Z"/>
        <path class="spark-dot s3" d="M292 108 L293.8 112.2 L298 114 L293.8 115.8 L292 120 L290.2 115.8 L286 114 L290.2 112.2 Z"/>
      </g>
    </svg>
  `;

  const LIVE_BUNNY_SVG = `
    <svg class="live-bunny-svg" viewBox="0 0 180 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Interactive Acadia Miffy-Style Bunny Mascot">
      <defs>
        <linearGradient id="miffyBookPage" x1="50" y1="120" x2="130" y2="165" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style="stop-color:var(--bg-recessed, #EAE7F7)"/>
          <stop offset="100%" style="stop-color:var(--wave-accent-lag, #CFCDEF)"/>
        </linearGradient>
      </defs>

      <!-- Soft Ground Shadow -->
      <ellipse class="bunny-shadow" cx="90" cy="173" rx="38" ry="5.5" fill="rgba(18, 20, 42, 0.24)"/>

      <g class="bunny-body-group">
        <!-- Iconic Tall Pure-White Miffy Ears (Clean Bold Storybook Outlines) -->
        <g class="bunny-ear-left">
          <path d="M68 68 C65 40, 65 11, 75.5 11 C86 11, 86.5 40, 84 66 Z" fill="#FFFFFF" stroke="#1E2038" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
        </g>
        <g class="bunny-ear-right">
          <path d="M112 68 C115 40, 115 11, 104.5 11 C94 11, 93.5 40, 96 66 Z" fill="#FFFFFF" stroke="#1E2038" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
        </g>

        <!-- Classic Simple Miffy A-Line Storybook Dress (Theme-Reactive) -->
        <path d="M62 158 L69 114 C75 111, 105 111, 111 114 L118 158 C118 162, 62 162, 62 158 Z" style="fill:var(--accent-brand, #6B45B0)" stroke="#1E2038" stroke-width="4.2" stroke-linejoin="round"/>
        <!-- Crisp Minimal Storybook Collar -->
        <path d="M77 115 Q90 123 103 115" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Little White Storybook Shoes -->
        <ellipse cx="77" cy="164" rx="9" ry="5.2" fill="#FFFFFF" stroke="#1E2038" stroke-width="3.8"/>
        <ellipse cx="103" cy="164" rx="9" ry="5.2" fill="#FFFFFF" stroke="#1E2038" stroke-width="3.8"/>

        <!-- Iconic Wide-Oval Pure-White Miffy Head -->
        <g class="bunny-head-group">
          <ellipse cx="90" cy="87" rx="40.5" ry="31" fill="#FFFFFF" stroke="#1E2038" stroke-width="4.2"/>
          <!-- Seamless white bridge where ears meet crown -->
          <path d="M69 65 Q90 59 111 65" fill="none" stroke="#FFFFFF" stroke-width="5.2" stroke-linecap="round"/>

          <!-- Subtle Soft Blush (Gently blooms on hover / close proximity) -->
          <ellipse class="bunny-blush bunny-blush-left" cx="62" cy="94" rx="6.2" ry="3.6" fill="#F4A6C8" opacity="0.22"/>
          <ellipse class="bunny-blush bunny-blush-right" cx="118" cy="94" rx="6.2" ry="3.6" fill="#F4A6C8" opacity="0.22"/>

          <!-- Signature Wide-Spaced Solid Miffy Dot Eyes -->
          <g class="bunny-eyes-open">
            <g class="bunny-eye-socket-l">
              <circle cx="71" cy="86" r="4.6" fill="#1E2038"/>
              <g class="bunny-pupil-left">
                <circle class="bunny-sparkle-dot" cx="72.4" cy="84.6" r="1.4" fill="#FFFFFF" opacity="0"/>
              </g>
              <path class="bunny-eyelid" d="M65 83 Q71 87 77 83 L77 79 L65 79 Z" fill="#FFFFFF" opacity="0"/>
            </g>
            <g class="bunny-eye-socket-r">
              <circle cx="109" cy="86" r="4.6" fill="#1E2038"/>
              <g class="bunny-pupil-right">
                <circle class="bunny-sparkle-dot" cx="110.4" cy="84.6" r="1.4" fill="#FFFFFF" opacity="0"/>
              </g>
              <path class="bunny-eyelid" d="M103 83 Q109 87 115 83 L115 79 L103 79 Z" fill="#FFFFFF" opacity="0"/>
            </g>
          </g>

          <!-- Joyful Happy Hover Eyes (Gentle Minimal Arcs) -->
          <g class="bunny-eyes-happy" opacity="0">
            <path d="M65.5 87.5 Q71 81 76.5 87.5" stroke="#1E2038" stroke-width="3.6" stroke-linecap="round" fill="none"/>
            <path d="M103.5 87.5 Q109 81 114.5 87.5" stroke="#1E2038" stroke-width="3.6" stroke-linecap="round" fill="none"/>
          </g>

          <!-- Iconic Minimal Miffy Cross (x) Nose & Mouth -->
          <path d="M85.2 92 L94.8 98.8 M94.8 92 L85.2 98.8" stroke="#1E2038" stroke-width="3.5" stroke-linecap="round"/>
        </g>

        <!-- Minimal Storybook Open Book Held by Round White Paws (Lifts on Password Focus) -->
        <g class="bunny-book-group">
          <path d="M48 128 L90 135 L132 128 L128 156 L90 163 L52 156 Z" style="fill:var(--accent-academics, #464B80)" stroke="#1E2038" stroke-width="3.6" stroke-linejoin="round"/>
          <path d="M52 124 C66 122, 79 126, 90 132 L90 157 C79 152, 66 149, 55 151 Z" fill="#FFFFFF" stroke="#1E2038" stroke-width="2.8" stroke-linejoin="round"/>
          <path d="M128 124 C114 122, 101 126, 90 132 L90 157 C101 152, 114 149, 125 151 Z" fill="url(#miffyBookPage)" stroke="#1E2038" stroke-width="2.8" stroke-linejoin="round"/>
          <!-- Tiny Star Mark on Page -->
          <path d="M71 135 L72.3 138.7 L76 140 L72.3 141.3 L71 145 L69.7 141.3 L66 140 L69.7 138.7 Z" style="fill:var(--accent-brand, #6B45B0)"/>
          <!-- Clean Round White Miffy Paws -->
          <circle cx="51" cy="141" r="7.6" fill="#FFFFFF" stroke="#1E2038" stroke-width="3.8"/>
          <circle cx="129" cy="141" r="7.6" fill="#FFFFFF" stroke="#1E2038" stroke-width="3.8"/>
        </g>

        <!-- Gentle Sparkle Stars on Hover / Tap -->
        <g class="bunny-hover-sparkles" opacity="0" fill="#FFF8DC">
          <path d="M35 50 L37.4 56.2 L43.6 58.6 L37.4 61 L35 67.2 L32.6 61 L26.4 58.6 L32.6 56.2 Z"/>
          <path d="M147 48 L149 53 L154 55 L149 57 L147 62 L145 57 L140 55 L145 53 Z"/>
        </g>
      </g>
    </svg>
  `;

  const MASCOT_SVG = LIVE_BUNNY_SVG;

  const WELCOME_SCENE_SVG = `
    <svg viewBox="0 0 220 136" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Acadia Study Workspace Illustration">
      <ellipse cx="112" cy="124" rx="88" ry="7" style="fill:var(--track-bg, #E3E0F4)"/>
      <path d="M26 96 L44 96 L41 120 L29 120 Z" fill="#FFFFFF" stroke="#25284A" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="23" y="91" width="24" height="5.5" rx="2.7" style="fill:var(--bg-recessed, #EAE7F7)" stroke="#25284A" stroke-width="2"/>
      <path d="M35 91 C28 79, 26 67, 31 60 C35 69, 36 79, 35 91 Z" style="fill:var(--accent-academics, #4A5086)"/>
      <path d="M35 91 C35 76, 40 62, 47 58 C46 71, 41 81, 35 91 Z" style="fill:var(--accent-brand, #6D45B0)"/>
      <rect x="102" y="102" width="96" height="18" rx="5.5" style="fill:var(--accent-academics, #464B80)" stroke="#25284A" stroke-width="2.4"/>
      <rect x="109" y="105.5" width="82" height="11" rx="3" style="fill:var(--bg-recessed, #EAE9FA)"/>
      <rect x="108" y="84" width="88" height="18" rx="5.5" style="fill:var(--accent-brand, #6D45B0)" stroke="#25284A" stroke-width="2.4"/>
      <rect x="114" y="87.5" width="76" height="11" rx="3" fill="#FFFFFF"/>
      <path d="M172 87.5 L172 102 L177 98.5 L182 102 L182 87.5 Z" style="fill:var(--accent-focus, #9E82D6)"/>
      <g transform="rotate(-3 152 74)">
        <rect x="112" y="67" width="80" height="16.5" rx="5" style="fill:var(--wave-top, #25284A)"/>
        <rect x="118" y="70" width="68" height="10" rx="2.5" style="fill:var(--bg-recessed, #EAE7F7)"/>
      </g>
      <g transform="translate(46, 8) scale(0.6)">
        <path d="M58 68 C55 40, 55 12, 65.5 12 C75.5 12, 76 40, 73.5 66 Z" fill="#FFFFFF" stroke="#1E2038" stroke-width="4.2" stroke-linejoin="round"/>
        <path d="M94 68 C97 40, 97 12, 86.5 12 C76.5 12, 76 40, 78.5 66 Z" fill="#FFFFFF" stroke="#1E2038" stroke-width="4.2" stroke-linejoin="round"/>
        <path d="M50 156 L57 114 C63 111, 89 111, 95 114 L102 156 Z" style="fill:var(--accent-brand, #6B45B0)" stroke="#1E2038" stroke-width="4.2" stroke-linejoin="round"/>
        <ellipse cx="76" cy="86" rx="36" ry="27.5" fill="#FFFFFF" stroke="#1E2038" stroke-width="4.2"/>
        <path d="M58 65 Q76 60 94 65" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
        <circle cx="59" cy="85" r="4.1" fill="#1E2038"/>
        <circle cx="93" cy="85" r="4.1" fill="#1E2038"/>
        <path d="M71.5 90.5 L80.5 96.5 M80.5 90.5 L71.5 96.5" stroke="#1E2038" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M40 128 L76 135 L112 128 L109 154 L76 160 L43 154 Z" style="fill:var(--accent-academics, #464B80)" stroke="#1E2038" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M44 124 C56 122, 66 125, 76 131 L76 155 C66 150, 56 147, 46 149 Z" fill="#FFFFFF" stroke="#1E2038" stroke-width="2.8"/>
        <path d="M108 124 C96 122, 86 125, 76 131 L76 155 C86 150, 96 147, 106 149 Z" style="fill:var(--accent-brand-tint, #DCD9F4)" stroke="#1E2038" stroke-width="2.8"/>
        <circle cx="43" cy="140" r="6.8" fill="#FFFFFF" stroke="#1E2038" stroke-width="3.6"/>
        <circle cx="109" cy="140" r="6.8" fill="#FFFFFF" stroke="#1E2038" stroke-width="3.6"/>
      </g>
      <path d="M194 26 L196 32 L202 34 L196 36 L194 42 L192 36 L186 34 L192 32 Z" style="fill:var(--accent-brand, #6D45B0)"/>
    </svg>
  `;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getIcon(name) {
    return ICONS[name] || ICONS.sparkle;
  }

  function icon(name, size) {
    const px = Number(size) || 16;
    const svg = getIcon(name);
    return `<span style="display:inline-flex;align-items:center;justify-content:center;width:${px}px;height:${px}px;flex-shrink:0;" aria-hidden="true">${svg}</span>`;
  }

  function uid(prefix) {
    return `${prefix || 'id'}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  }

  function hydrateIcons(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-icon]').forEach((el) => {
      el.innerHTML = getIcon(el.getAttribute('data-icon'));
    });
  }

  function formatCurrency(val) {
    const num = Math.round(Number(val) || 0);
    return `${num < 0 ? '−' : ''}₱${Math.abs(num).toLocaleString()}`;
  }

  function formatDateISO(y, m, d) {
    return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  function formatMMSS(sec) {
    const safe = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
  }

  function getGreeting() {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good Morning';
    if (hr < 18) return 'Good Afternoon';
    return 'Good Evening';
  }

  function getCategoryBadgeClass(category) {
    const low = String(category || '').toLowerCase();
    if (low.includes('research') || low.includes('thesis')) return 'badge-milestones';
    if (low.includes('finance') || low.includes('budget')) return 'badge-savings';
    if (low.includes('exam') || low.includes('assign') || low.includes('course')) return 'badge-academics';
    if (low.includes('focus') || low.includes('habit')) return 'badge-focus';
    return 'badge-brand';
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  function showToast(message) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="toast-icon">${getIcon('sparkle')}</span><span>${esc(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 3000);
  }

  function getAvatarPreset(presetId) {
    return AVATAR_PRESETS.find((p) => p.id === presetId) || AVATAR_PRESETS[0];
  }

  return {
    AVATAR_PRESETS,
    ACADIA_CREST_LIVE_SVG,
    LIVE_BUNNY_SVG,
    MASCOT_SVG,
    WELCOME_SCENE_SVG,
    esc,
    getIcon,
    icon,
    uid,
    hydrateIcons,
    formatCurrency,
    formatDateISO,
    formatMMSS,
    getGreeting,
    getCategoryBadgeClass,
    downloadFile,
    showToast,
    getAvatarPreset
  };
})();
