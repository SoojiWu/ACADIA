/* ==========================================================================
   ACADIA CORE UTILITIES — Formatting, DOM Helpers, Vector Icons & Toasts
   ========================================================================== */

window.AcadiaUtils = (function () {
  const ICONS = {
    sparkLogo: `<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 2.5 L17.3 5.7 L20.5 7 L17.3 8.3 L16 11.5 L14.7 8.3 L11.5 7 L14.7 5.7 Z" fill="#E6C068"/><path d="M16 11.8 C13.5 17 10 20.5 5.5 23.2 L12 23.2 C13.4 19.6 14.8 16.2 16 12.8 C17.2 16.2 18.6 19.6 20 23.2 L26.5 23.2 C22 20.5 18.5 17 16 11.8 Z" fill="currentColor"/><path d="M16 14.2 L13.8 23.2 L18.2 23.2 Z" fill="#E6C068" opacity="0.9"/><path d="M6.5 25.5 H25.5" stroke="#E6C068" stroke-width="1.8" stroke-linecap="round"/><path d="M10.5 28.4 C12.5 27.6 14.5 27.9 16 29 C17.5 27.9 19.5 27.6 21.5 28.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    sparkle: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/></svg>`,
    productivity: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>`,
    bookOpen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
    aiWorkspace: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/></svg>`,
    finance: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="3"/><line x1="2" y1="10" x2="22" y2="10"/><circle cx="16.5" cy="14.5" r="1.5"/></svg>`,
    research: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><circle cx="11.5" cy="9.5" r="2.5"/><path d="M13.5 11.5L16 14"/></svg>`,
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
    mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
    google: `<svg viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"/><path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.2-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z" transform="translate(0 -1.2)"/><path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 20.1 7.4 23 12 23z"/></svg>`,
    microsoft: `<svg viewBox="0 0 24 24"><rect x="2" y="2" width="9.3" height="9.3" rx="1" fill="#F25022"/><rect x="12.7" y="2" width="9.3" height="9.3" rx="1" fill="#7FBA00"/><rect x="2" y="12.7" width="9.3" height="9.3" rx="1" fill="#00A4EF"/><rect x="12.7" y="12.7" width="9.3" height="9.3" rx="1" fill="#FFB900"/></svg>`,
    apple: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.69.24 2.69.24v2.97h-1.52c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"/></svg>`,
    graduationCap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 1.66 2.69 3 6 3s6-1.34 6-3v-5"/></svg>`,
    shieldCheck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`,
    helpCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
  };

  const AVATAR_PRESETS = [
    { id: 'bunny', label: 'Acadia Scholar', emoji: '🐰', bg: 'linear-gradient(135deg, #7C3AED, #3B5BDB)' },
    { id: 'grad', label: 'Honors Cap', emoji: '🎓', bg: 'linear-gradient(135deg, #3B5BDB, #2B144D)' },
    { id: 'star', label: 'Nova Star', emoji: '✨', bg: 'linear-gradient(135deg, #7C3AED, #D96B43)' },
    { id: 'owl', label: 'Night Owl', emoji: '🦉', bg: 'linear-gradient(135deg, #3A1B66, #7C3AED)' },
    { id: 'cat', label: 'Cozy Cat', emoji: '🐱', bg: 'linear-gradient(135deg, #0D9488, #3B5BDB)' },
    { id: 'rocket', label: 'Explorer', emoji: '🚀', bg: 'linear-gradient(135deg, #3B5BDB, #0D9488)' },
    { id: 'art', label: 'Studio Muse', emoji: '🎨', bg: 'linear-gradient(135deg, #D96B43, #7C3AED)' },
    { id: 'leaf', label: 'Botanist', emoji: '🌿', bg: 'linear-gradient(135deg, #15803D, #0D9488)' }
  ];

  const ACADIA_CREST_LIVE_SVG = `
    <svg class="acadia-crest-svg" viewBox="0 0 360 360" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Acadia University Official Crest">
      <defs>
        <linearGradient id="crestPlum" x1="40" y1="20" x2="320" y2="340" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#4A1D76"/>
          <stop offset="55%" stop-color="#3A155E"/>
          <stop offset="100%" stop-color="#270B42"/>
        </linearGradient>
        <linearGradient id="crestGold" x1="60" y1="30" x2="300" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#F4D788"/>
          <stop offset="48%" stop-color="#D4A344"/>
          <stop offset="100%" stop-color="#B17F23"/>
        </linearGradient>
        <linearGradient id="crestGoldSoft" x1="120" y1="250" x2="240" y2="295" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#F0CE7A"/>
          <stop offset="100%" stop-color="#D1A144"/>
        </linearGradient>
        <radialGradient id="crestParchment" cx="50%" cy="44%" r="55%">
          <stop offset="0%" stop-color="#FFFDF8"/>
          <stop offset="100%" stop-color="#F7F0E2"/>
        </radialGradient>
        <radialGradient id="starAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#F4D788" stop-opacity="0.65"/>
          <stop offset="100%" stop-color="#F4D788" stop-opacity="0"/>
        </radialGradient>
      </defs>

      <!-- Outer Scalloped Crest Medallion -->
      <path class="crest-outer-rim"
        d="M180 12
           C204 40 248 44 278 60
           C276 92 296 130 324 148
           C314 176 322 198 340 214
           C314 236 300 264 294 294
           C258 298 220 316 180 348
           C140 316 102 298 66 294
           C60 264 46 236 20 214
           C38 198 46 176 36 148
           C64 130 84 92 82 60
           C112 44 156 40 180 12 Z"
        fill="url(#crestPlum)" stroke="url(#crestGold)" stroke-width="3.5"/>

      <!-- Outer Champagne Gold Trim Band -->
      <path
        d="M180 24
           C201 48 242 53 268 67
           C267 96 285 131 311 148
           C303 173 309 193 325 208
           C302 228 289 254 284 282
           C251 286 216 302 180 331
           C144 302 109 286 76 282
           C71 254 58 228 35 208
           C51 193 57 173 49 148
           C75 131 93 96 92 67
           C118 53 159 48 180 24 Z"
        fill="none" stroke="url(#crestGold)" stroke-width="4.2"/>

      <!-- Inner Royal Plum Channel & Parchment Field -->
      <path
        d="M180 38
           C199 60 236 65 258 77
           C257 103 274 135 297 151
           C290 173 295 191 309 204
           C288 222 276 245 272 270
           C242 274 211 288 180 314
           C149 288 118 274 88 270
           C84 245 72 222 51 204
           C65 191 70 173 63 151
           C86 135 103 103 102 77
           C124 65 161 60 180 38 Z"
        fill="url(#crestParchment)" stroke="url(#crestGold)" stroke-width="3"/>

      <!-- Left Golden Laurel Wreath -->
      <g class="crest-laurel-left" fill="url(#crestGold)">
        <path d="M126 266 C88 232 76 176 108 116" fill="none" stroke="url(#crestGold)" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="109" cy="122" rx="11" ry="4.3" transform="rotate(-48 109 122)"/>
        <ellipse cx="95" cy="138" rx="11" ry="4.3" transform="rotate(-32 95 138)"/>
        <ellipse cx="108" cy="146" rx="10" ry="4" transform="rotate(-68 108 146)"/>
        <ellipse cx="86" cy="158" rx="11.5" ry="4.4" transform="rotate(-18 86 158)"/>
        <ellipse cx="101" cy="167" rx="10.5" ry="4.1" transform="rotate(-54 101 167)"/>
        <ellipse cx="81" cy="180" rx="11.5" ry="4.4" transform="rotate(-4 81 180)"/>
        <ellipse cx="97" cy="189" rx="10.5" ry="4.1" transform="rotate(-38 97 189)"/>
        <ellipse cx="82" cy="204" rx="11.5" ry="4.4" transform="rotate(14 82 204)"/>
        <ellipse cx="98" cy="211" rx="10.5" ry="4.1" transform="rotate(-22 98 211)"/>
        <ellipse cx="89" cy="227" rx="11.5" ry="4.4" transform="rotate(28 89 227)"/>
        <ellipse cx="105" cy="233" rx="10.5" ry="4.1" transform="rotate(-8 105 233)"/>
        <ellipse cx="101" cy="249" rx="11" ry="4.2" transform="rotate(42 101 249)"/>
        <ellipse cx="117" cy="252" rx="10" ry="4" transform="rotate(10 117 252)"/>
      </g>

      <!-- Right Golden Laurel Wreath -->
      <g class="crest-laurel-right" fill="url(#crestGold)">
        <path d="M234 266 C272 232 284 176 252 116" fill="none" stroke="url(#crestGold)" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="251" cy="122" rx="11" ry="4.3" transform="rotate(48 251 122)"/>
        <ellipse cx="265" cy="138" rx="11" ry="4.3" transform="rotate(32 265 138)"/>
        <ellipse cx="252" cy="146" rx="10" ry="4" transform="rotate(68 252 146)"/>
        <ellipse cx="274" cy="158" rx="11.5" ry="4.4" transform="rotate(18 274 158)"/>
        <ellipse cx="259" cy="167" rx="10.5" ry="4.1" transform="rotate(54 259 167)"/>
        <ellipse cx="279" cy="180" rx="11.5" ry="4.4" transform="rotate(4 279 180)"/>
        <ellipse cx="263" cy="189" rx="10.5" ry="4.1" transform="rotate(38 263 189)"/>
        <ellipse cx="278" cy="204" rx="11.5" ry="4.4" transform="rotate(-14 278 204)"/>
        <ellipse cx="262" cy="211" rx="10.5" ry="4.1" transform="rotate(22 262 211)"/>
        <ellipse cx="271" cy="227" rx="11.5" ry="4.4" transform="rotate(-28 271 227)"/>
        <ellipse cx="255" cy="233" rx="10.5" ry="4.1" transform="rotate(8 255 233)"/>
        <ellipse cx="259" cy="249" rx="11" ry="4.2" transform="rotate(-42 259 249)"/>
        <ellipse cx="243" cy="252" rx="10" ry="4" transform="rotate(-10 243 252)"/>
      </g>

      <!-- Top 4-Point Compass North Star (zero-filter radial aura for 60fps) -->
      <g class="crest-star-top">
        <circle cx="180" cy="75" r="24" fill="url(#starAura)"/>
        <path d="M180 54 L184.5 70.5 L201 75 L184.5 79.5 L180 96 L175.5 79.5 L159 75 L175.5 70.5 Z" fill="url(#crestGold)"/>
      </g>

      <!-- Central Gothic Spire / Academic Summit Rays -->
      <g class="crest-spire">
        <path d="M177 96 C158 138 134 168 103 188 L121 188 C144 166 164 137 177 104 Z" fill="url(#crestPlum)"/>
        <path d="M178.5 104 C166 138 152 166 135 188 L153 188 C164 164 173 136 179 109 Z" fill="url(#crestPlum)"/>
        <path d="M180 112 C175 140 170 165 164 188 L196 188 C190 165 185 140 180 112 Z" fill="url(#crestPlum)"/>
        <path d="M181.5 104 C194 138 208 166 225 188 L207 188 C196 164 187 136 181 109 Z" fill="url(#crestPlum)"/>
        <path d="M183 96 C202 138 226 168 257 188 L239 188 C216 166 196 137 183 104 Z" fill="url(#crestPlum)"/>
      </g>

      <!-- Twin Architectural Rules + ACADIA Serif Wordmark -->
      <rect x="108" y="191" width="144" height="2.6" rx="1.3" fill="#3A155E"/>
      <rect x="114" y="196.5" width="132" height="1.7" rx="0.8" fill="#3A155E"/>

      <text x="180" y="226" text-anchor="middle" fill="#3A155E" font-family="Georgia, Cambria, 'Times New Roman', serif" font-size="31" font-weight="700" font-style="italic" letter-spacing="2.4">ACADIA</text>

      <rect x="112" y="233.5" width="136" height="2.6" rx="1.3" fill="#3A155E"/>
      <rect x="118" y="239" width="124" height="1.6" rx="0.8" fill="#3A155E"/>

      <!-- Open Golden Book & Flourishes at Base -->
      <g class="crest-book">
        <path d="M126 277 L141 251 C156 248 171 252 180 261 C189 252 204 248 219 251 L234 277 C214 272 195 275 180 284 C165 275 146 272 126 277 Z" fill="#3A155E"/>
        <path d="M135 271 L145 253 C158 251 171 255 178 264 L178 276 C165 268 150 267 135 271 Z" fill="url(#crestGoldSoft)"/>
        <path d="M225 271 L215 253 C202 251 189 255 182 264 L182 276 C195 268 210 267 225 271 Z" fill="url(#crestGoldSoft)"/>
        <path d="M140 278 C154 274 168 276 178 283" stroke="#FFFDF8" stroke-width="2" stroke-linecap="round"/>
        <path d="M220 278 C206 274 192 276 182 283" stroke="#FFFDF8" stroke-width="2" stroke-linecap="round"/>
        <path d="M142 286 C154 291 164 291 171 289" stroke="url(#crestGold)" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M218 286 C206 291 196 291 189 289" stroke="url(#crestGold)" stroke-width="2.2" stroke-linecap="round"/>
      </g>

      <!-- Bottom 4-Point Compass Star -->
      <g class="crest-star-bottom">
        <path d="M180 296 L183.4 306.6 L194 310 L183.4 313.4 L180 324 L176.6 313.4 L166 310 L176.6 306.6 Z" fill="url(#crestGold)"/>
      </g>

      <!-- Orbiting Interactive Sparkles (appear on close/hover/click) -->
      <g class="crest-sparkles" fill="#F4D788">
        <path class="spark-dot s1" d="M136 68 L138 73 L143 75 L138 77 L136 82 L134 77 L129 75 L134 73 Z"/>
        <path class="spark-dot s2" d="M226 68 L228 73 L233 75 L228 77 L226 82 L224 77 L219 75 L224 73 Z"/>
        <path class="spark-dot s3" d="M292 104 L293.8 108.2 L298 110 L293.8 111.8 L292 116 L290.2 111.8 L286 110 L290.2 108.2 Z"/>
      </g>
    </svg>
  `;

  const LIVE_BUNNY_SVG = `
    <svg class="live-bunny-svg" viewBox="0 0 180 185" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Interactive Acadia Bunny Mascot">
      <defs>
        <linearGradient id="bunnyGold" x1="50" y1="115" x2="130" y2="168" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#F2D27C"/>
          <stop offset="100%" stop-color="#C69538"/>
        </linearGradient>
      </defs>

      <!-- Ground shadow -->
      <ellipse class="bunny-shadow" cx="90" cy="173" rx="46" ry="7" fill="rgba(18, 6, 34, 0.34)"/>

      <g class="bunny-body-group">
        <!-- Left & Right Reactive Ears -->
        <g class="bunny-ear-left">
          <path d="M66 72 C60 42, 60 15, 73 14 C85 13, 87 40, 84 69 Z" fill="#FFFDF9" stroke="#290E43" stroke-width="3.6" stroke-linejoin="round"/>
          <path d="M70 62 C68 42, 68 25, 73.5 24 C78.5 24, 79.5 42, 78.5 61 Z" fill="#F4DFB4"/>
        </g>
        <g class="bunny-ear-right">
          <path d="M114 72 C120 42, 120 15, 107 14 C95 13, 93 40, 96 69 Z" fill="#FFFDF9" stroke="#290E43" stroke-width="3.6" stroke-linejoin="round"/>
          <path d="M110 62 C112 42, 112 25, 106.5 24 C101.5 24, 100.5 42, 101.5 61 Z" fill="#F4DFB4"/>
        </g>

        <!-- Scholar Cape / Body -->
        <path d="M55 156 C55 123, 68 111, 90 111 C112 111, 125 123, 125 156 Z" fill="#5B21B6" stroke="#290E43" stroke-width="3.6" stroke-linejoin="round"/>
        <path d="M74 114 L90 124 L106 114" stroke="url(#bunnyGold)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

        <!-- Head Group -->
        <g class="bunny-head-group">
          <ellipse cx="90" cy="87" rx="39" ry="32.5" fill="#FFFDF9" stroke="#290E43" stroke-width="3.6"/>

          <!-- Cheeks / Blush -->
          <ellipse class="bunny-blush bunny-blush-left" cx="64" cy="94" rx="7.2" ry="4.4" fill="#F5A3B7" opacity="0.55"/>
          <ellipse class="bunny-blush bunny-blush-right" cx="116" cy="94" rx="7.2" ry="4.4" fill="#F5A3B7" opacity="0.55"/>

          <!-- Standard Tracking Eyes -->
          <g class="bunny-eyes-open">
            <g class="bunny-eye-socket-l">
              <circle cx="74.5" cy="84.5" r="5.8" fill="#290E43"/>
              <g class="bunny-pupil-left">
                <circle cx="75.8" cy="83.2" r="2.2" fill="#FFFFFF"/>
                <circle class="bunny-sparkle-dot" cx="72.4" cy="86.5" r="1.4" fill="#F4D788" opacity="0"/>
              </g>
              <path class="bunny-eyelid" d="M68 81 Q74.5 85 81 81 L81 77 L68 77 Z" fill="#FFFDF9" opacity="0"/>
            </g>
            <g class="bunny-eye-socket-r">
              <circle cx="105.5" cy="84.5" r="5.8" fill="#290E43"/>
              <g class="bunny-pupil-right">
                <circle cx="106.8" cy="83.2" r="2.2" fill="#FFFFFF"/>
                <circle class="bunny-sparkle-dot" cx="103.4" cy="86.5" r="1.4" fill="#F4D788" opacity="0"/>
              </g>
              <path class="bunny-eyelid" d="M99 81 Q105.5 85 112 81 L112 77 L99 77 Z" fill="#FFFDF9" opacity="0"/>
            </g>
          </g>

          <!-- Joyful Happy Hover Eyes (^ ^) -->
          <g class="bunny-eyes-happy" opacity="0">
            <path d="M68 86 Q74.5 78 81 86" stroke="#290E43" stroke-width="3.2" stroke-linecap="round" fill="none"/>
            <path d="M99 86 Q105.5 78 112 86" stroke="#290E43" stroke-width="3.2" stroke-linecap="round" fill="none"/>
          </g>

          <!-- Cute Nose & Smile -->
          <path d="M87 92.5 L93 97 M93 92.5 L87 97" stroke="#290E43" stroke-width="2.8" stroke-linecap="round"/>
          <path class="bunny-smile-arc" d="M83 101 Q90 107 97 101" stroke="#290E43" stroke-width="2.4" stroke-linecap="round" fill="none" opacity="0"/>
        </g>

        <!-- Acadia Crest Book Held by Paws (rises on password focus!) -->
        <g class="bunny-book-group">
          <path d="M43 128 L90 136 L137 128 L133 160 L90 167 L47 160 Z" fill="#3A155E" stroke="#290E43" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M47 124 C63 122, 78 126, 90 133 L90 161 C78 155, 63 152, 50 154 Z" fill="#FFFDF8" stroke="#290E43" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M133 124 C117 122, 102 126, 90 133 L90 161 C102 155, 117 152, 130 154 Z" fill="url(#bunnyGold)" stroke="#290E43" stroke-width="2.4" stroke-linejoin="round"/>
          <!-- Tiny Star Emblem on Book -->
          <path d="M69 135 L70.4 139.2 L74.5 140.5 L70.4 141.8 L69 146 L67.6 141.8 L63.5 140.5 L67.6 139.2 Z" fill="#C69538"/>
          <!-- Paws -->
          <ellipse cx="47" cy="142" rx="8.5" ry="6.5" fill="#FFFDF9" stroke="#290E43" stroke-width="3"/>
          <ellipse cx="133" cy="142" rx="8.5" ry="6.5" fill="#FFFDF9" stroke="#290E43" stroke-width="3"/>
        </g>

        <!-- Excited Sparkle Burst on Direct Hover / Click -->
        <g class="bunny-hover-sparkles" opacity="0" fill="#F4D788">
          <path d="M34 52 L36.5 58.5 L43 61 L36.5 63.5 L34 70 L31.5 63.5 L25 61 L31.5 58.5 Z"/>
          <path d="M148 48 L150 53 L155 55 L150 57 L148 62 L146 57 L141 55 L146 53 Z"/>
        </g>
      </g>
    </svg>
  `;

  const MASCOT_SVG = LIVE_BUNNY_SVG;

  const WELCOME_SCENE_SVG = `
    <svg viewBox="0 0 220 136" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Study Illustration">
      <ellipse cx="112" cy="124" rx="88" ry="7" fill="#E6E2F3"/>
      <path d="M26 96 L44 96 L41 120 L29 120 Z" fill="#FFFFFF" stroke="#2B144D" stroke-width="2.4" stroke-linejoin="round"/>
      <rect x="23" y="91" width="24" height="5.5" rx="2.7" fill="#FDF0EB" stroke="#2B144D" stroke-width="2"/>
      <path d="M35 91 C28 79, 26 67, 31 60 C35 69, 36 79, 35 91 Z" fill="#0D9488"/>
      <path d="M35 91 C35 76, 40 62, 47 58 C46 71, 41 81, 35 91 Z" fill="#3B5BDB"/>
      <rect x="102" y="102" width="96" height="18" rx="5.5" fill="#3B5BDB" stroke="#2B144D" stroke-width="2.4"/>
      <rect x="109" y="105.5" width="82" height="11" rx="3" fill="#EDF2FF"/>
      <rect x="108" y="84" width="88" height="18" rx="5.5" fill="#7C3AED" stroke="#2B144D" stroke-width="2.4"/>
      <rect x="114" y="87.5" width="76" height="11" rx="3" fill="#FFFFFF"/>
      <path d="M172 87.5 L172 102 L177 98.5 L182 102 L182 87.5 Z" fill="#D96B43"/>
      <g transform="rotate(-3 152 74)">
        <rect x="112" y="67" width="80" height="16.5" rx="5" fill="#2B144D"/>
        <rect x="118" y="70" width="68" height="10" rx="2.5" fill="#F3EEFF"/>
      </g>
      <g transform="translate(46, 8) scale(0.6)">
        <path d="M55 72 C51 46, 51 22, 62 21 C72 20, 74 44, 72 70 Z" fill="#FFFFFF" stroke="#2B144D" stroke-width="3.8"/>
        <path d="M97 72 C101 46, 101 22, 90 21 C80 20, 78 44, 80 70 Z" fill="#FFFFFF" stroke="#2B144D" stroke-width="3.8"/>
        <path d="M46 154 C46 124, 57 112, 76 112 C95 112, 106 124, 106 154 Z" fill="#7C3AED" stroke="#2B144D" stroke-width="3.8"/>
        <ellipse cx="76" cy="86" rx="34" ry="29" fill="#FFFFFF" stroke="#2B144D" stroke-width="3.8"/>
        <circle cx="63" cy="85" r="3.2" fill="#2B144D"/>
        <circle cx="89" cy="85" r="3.2" fill="#2B144D"/>
        <path d="M72.5 92 L79.5 97 M79.5 92 L72.5 97" stroke="#2B144D" stroke-width="3" stroke-linecap="round"/>
        <path d="M38 128 L76 135 L114 128 L111 155 L76 161 L41 155 Z" fill="#3A1B66" stroke="#2B144D" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M42 124 C54 122, 66 125, 76 132 L76 156 C66 151, 54 148, 44 150 Z" fill="#FFFFFF" stroke="#2B144D" stroke-width="2.6"/>
        <path d="M110 124 C98 122, 86 125, 76 132 L76 156 C86 151, 98 148, 108 150 Z" fill="#F3EEFF" stroke="#2B144D" stroke-width="2.6"/>
      </g>
      <path d="M194 26 L196 32 L202 34 L196 36 L194 42 L192 36 L186 34 L192 32 Z" fill="#D96B43"/>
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
