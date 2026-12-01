/**
 * Bespoke S&S Studio Brand Emblem & CRAFT BLOCK S&S Lockup SVGs
 * Creators: SAYOD AND SUBHON
 */

export function createSSLogoSVG(size = 56): string {
  return `
    <svg width="${size}" height="${size}" viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="S&S Studio Logo">
      <defs>
        <linearGradient id="ssTop" x1="16" y1="8" x2="80" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#6ee7b7"/>
          <stop offset="100%" stop-color="#10b981"/>
        </linearGradient>
        <linearGradient id="ssLeft" x1="12" y1="28" x2="48" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#059669"/>
          <stop offset="100%" stop-color="#064e3b"/>
        </linearGradient>
        <linearGradient id="ssRight" x1="48" y1="28" x2="84" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#047857"/>
          <stop offset="100%" stop-color="#022c22"/>
        </linearGradient>
        <linearGradient id="ssGold" x1="28" y1="30" x2="68" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fde68a"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <!-- Outer Hexagon Voxel Prism -->
      <polygon points="48,6 84,26 84,70 48,90 12,70 12,26" fill="#0d1519" stroke="#34d399" stroke-width="2.5"/>
      <!-- Isometric Block Core -->
      <polygon points="48,14 76,29 48,44 20,29" fill="url(#ssTop)"/>
      <polygon points="20,29 48,44 48,80 20,65" fill="url(#ssLeft)"/>
      <polygon points="76,29 48,44 48,80 76,65" fill="url(#ssRight)"/>
      <!-- Bevel Edges -->
      <polyline points="20,29 48,44 76,29" stroke="#a7f3d0" stroke-width="1.8" fill="none"/>
      <line x1="48" y1="44" x2="48" y2="80" stroke="#6ee7b7" stroke-width="1.6" stroke-opacity="0.7"/>
      <!-- Interlocking S & S Monogram -->
      <text x="48" y="61" text-anchor="middle" font-family="'Chakra Petch', sans-serif" font-weight="700" font-size="22" letter-spacing="1" fill="url(#ssGold)" stroke="#052e16" stroke-width="1.2">S&amp;S</text>
    </svg>
  `;
}

export function createTitleLockupSVG(): string {
  return `
    <div style="display:flex;align-items:center;gap:16px;">
      ${createSSLogoSVG(72)}
      <div style="display:flex;flex-direction:column;align-items:flex-start;line-height:1;">
        <div style="font-family:'Chakra Petch',sans-serif;font-weight:700;font-size:clamp(28px,4vw,44px);letter-spacing:0.06em;color:#f8fafc;text-shadow:0 4px 18px rgba(0,0,0,0.65);">
          CRAFT BLOCK <span style="color:#34d399;">S&amp;S</span>
        </div>
        <div style="margin-top:6px;font-family:'JetBrains Mono',monospace;font-size:12px;letter-spacing:0.18em;color:#fbbf24;text-transform:uppercase;">
          BY SAYOD &amp; SUBHON • INFINITE VOXEL SANDBOX
        </div>
      </div>
    </div>
  `;
}

export const SVG_ICONS = {
  heartFull: `<svg width="16" height="16" viewBox="0 0 24 24" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5"><path d="M12 21s-7.5-4.7-9.6-9.4C.9 8.2 3.1 4.5 6.8 4.5c2.1 0 3.9 1.1 5.2 2.8 1.3-1.7 3.1-2.8 5.2-2.8 3.7 0 5.9 3.7 4.4 7.1C19.5 16.3 12 21 12 21z"/></svg>`,
  heartHalf: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7f1d1d" stroke-width="1.5"><defs><linearGradient id="hh"><stop offset="50%" stop-color="#ef4444"/><stop offset="50%" stop-color="#1e293b"/></linearGradient></defs><path fill="url(#hh)" d="M12 21s-7.5-4.7-9.6-9.4C.9 8.2 3.1 4.5 6.8 4.5c2.1 0 3.9 1.1 5.2 2.8 1.3-1.7 3.1-2.8 5.2-2.8 3.7 0 5.9 3.7 4.4 7.1C19.5 16.3 12 21 12 21z"/></svg>`,
  heartEmpty: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(15,23,42,0.7)" stroke="#475569" stroke-width="1.5"><path d="M12 21s-7.5-4.7-9.6-9.4C.9 8.2 3.1 4.5 6.8 4.5c2.1 0 3.9 1.1 5.2 2.8 1.3-1.7 3.1-2.8 5.2-2.8 3.7 0 5.9 3.7 4.4 7.1C19.5 16.3 12 21 12 21z"/></svg>`,
  hungerFull: `<svg width="16" height="16" viewBox="0 0 24 24" fill="#f59e0b" stroke="#78350f" stroke-width="1.4"><path d="M15.5 3.5c2.8 0 5 2.2 5 5 0 2.1-1.3 4-3.2 4.7L12 18.5l-2.5-2.5 5.3-5.3c-.7-1.9.1-4.1 1.7-5.7-.3-.9.4-1.5 1-1.5zM8.2 15.8l2.5 2.5-3.2 3.2-2.5-2.5 3.2-3.2z"/></svg>`,
  hungerEmpty: `<svg width="16" height="16" viewBox="0 0 24 24" fill="rgba(15,23,42,0.7)" stroke="#475569" stroke-width="1.4"><path d="M15.5 3.5c2.8 0 5 2.2 5 5 0 2.1-1.3 4-3.2 4.7L12 18.5l-2.5-2.5 5.3-5.3c-.7-1.9.1-4.1 1.7-5.7-.3-.9.4-1.5 1-1.5zM8.2 15.8l2.5 2.5-3.2 3.2-2.5-2.5 3.2-3.2z"/></svg>`,
  soundOn: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  soundOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  bag: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>`,
  pause: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
  compass: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#34d399" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="#34d399"/></svg>`,
};
