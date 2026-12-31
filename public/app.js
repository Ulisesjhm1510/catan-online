'use strict';

(() => {
  const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];
  const RES_META = {
    wood: {
      label: 'Madera', icon: '🌲', grad: 'url(#terr-wood)', badgeBg: '#166534',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><polygon points="16,3 25,16 19,16 26,25 6,25 13,16 7,16" fill="#4ade80" stroke="#14532d" stroke-width="1.5"/><rect x="14" y="25" width="4" height="4" fill="#92400e"/></svg>`
    },
    brick: {
      label: 'Ladrillo', icon: '🧱', grad: 'url(#terr-brick)', badgeBg: '#9a3412',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><rect x="4" y="8" width="11" height="6" rx="1" fill="#fb923c" stroke="#7c2d12" stroke-width="1.3"/><rect x="17" y="8" width="11" height="6" rx="1" fill="#ea580c" stroke="#7c2d12" stroke-width="1.3"/><rect x="9" y="16" width="14" height="6" rx="1" fill="#f97316" stroke="#7c2d12" stroke-width="1.3"/><rect x="4" y="22" width="10" height="5" rx="1" fill="#c2410c" stroke="#7c2d12" stroke-width="1.3"/><rect x="16" y="22" width="12" height="5" rx="1" fill="#ea580c" stroke="#7c2d12" stroke-width="1.3"/></svg>`
    },
    sheep: {
      label: 'Oveja', icon: '🐑', grad: 'url(#terr-sheep)', badgeBg: '#4d7c0f',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><circle cx="13" cy="17" r="6" fill="#f8fafc"/><circle cx="19" cy="16" r="6" fill="#f8fafc"/><circle cx="16" cy="12" r="5" fill="#f8fafc"/><circle cx="24" cy="15" r="3.5" fill="#334155"/><line x1="11" y1="22" x2="11" y2="27" stroke="#334155" stroke-width="2" stroke-linecap="round"/><line x1="20" y1="22" x2="20" y2="27" stroke="#334155" stroke-width="2" stroke-linecap="round"/></svg>`
    },
    wheat: {
      label: 'Trigo', icon: '🌾', grad: 'url(#terr-wheat)', badgeBg: '#a16207',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path d="M16 28 L16 6" stroke="#fef9c3" stroke-width="2" stroke-linecap="round"/><ellipse cx="12" cy="11" rx="3.5" ry="2" transform="rotate(-35 12 11)" fill="#fef08a"/><ellipse cx="20" cy="11" rx="3.5" ry="2" transform="rotate(35 20 11)" fill="#fef08a"/><ellipse cx="12" cy="17" rx="3.8" ry="2.1" transform="rotate(-35 12 17)" fill="#fde047"/><ellipse cx="20" cy="17" rx="3.8" ry="2.1" transform="rotate(35 20 17)" fill="#fde047"/><ellipse cx="16" cy="7" rx="2.3" ry="3.5" fill="#fef9c3"/></svg>`
    },
    ore: {
      label: 'Piedra', icon: '⛰️', grad: 'url(#terr-ore)', badgeBg: '#475569',
      svg: `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><polygon points="4,26 14,7 22,26" fill="#94a3b8" stroke="#1e293b" stroke-width="1.4"/><polygon points="15,26 22,12 29,26" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.4"/><polygon points="14,7 17,13 14,12 11,13" fill="#f8fafc"/></svg>`
    },
    desert: { label: 'Desierto', icon: '🏜️', grad: 'url(#terr-desert)', badgeBg: '#b45309' },
    gold: { label: 'Oro', icon: '✨', grad: 'url(#terr-gold)', badgeBg: '#b45309' },
    sea: { label: 'Mar', icon: '🌊', grad: 'url(#terr-sea)', badgeBg: '#0369a1' },
    hidden: { label: 'Desconocido', icon: '❓', grad: 'url(#terr-hidden)', badgeBg: '#312e81' }
  };

  const DEV_META = {
    knight: { name: 'Caballero ⚔️', desc: 'Mueve al ladrón (o pirata) y roba 1 carta. Cuenta para Ejército Más Grande.' },
    vp: { name: 'Punto de Victoria ⭐', desc: '+1 PV secreto (se cuenta automáticamente).' },
    road_building: { name: 'Construcción de Caminos 🛣️', desc: 'Construye 2 caminos (o barcos en Navegantes) gratis inmediatamente.' },
    year_of_plenty: { name: 'Año de la Abundancia 🌾', desc: 'Toma 2 recursos cualesquiera de la banca.' },
    monopoly: { name: 'Monopolio 💰', desc: 'Elige un recurso y toma todas las cartas de ese tipo de los demás.' }
  };

  const BUILD_COSTS = {
    road: { wood: 1, brick: 1 },
    ship: { wood: 1, sheep: 1 },
    settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1 },
    city: { wheat: 2, ore: 3 },
    devCard: { sheep: 1, wheat: 1, ore: 1 },
    knight: { sheep: 1, ore: 1 },
    activateKnight: { wheat: 1 }
  };

  // Crisp inline SVG icons (zero emojis across UI & board)
  const UI_ICONS = {
    road: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 L9 5 H15 L19 19 Z" fill="#b45309" stroke="#fef3c7" stroke-width="1.4" stroke-linejoin="round"/><line x1="12" y1="7" x2="12" y2="10" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/><line x1="12" y1="13" x2="12" y2="17" stroke="#fef3c7" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    ship: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16 H21 L18 20 H6 Z" fill="#92400e" stroke="#fef3c7" stroke-width="1.3" stroke-linejoin="round"/><line x1="11" y1="16" x2="11" y2="4" stroke="#fef3c7" stroke-width="1.5"/><path d="M11 5 Q18 9 11 14 Z" fill="#38bdf8" stroke="#fef3c7" stroke-width="1.1"/><path d="M10 7 Q5 10 10 14 Z" fill="#bae6fd"/></svg>`,
    settlement: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3 21,11 18.5,11 18.5,20 5.5,20 5.5,11 3,11" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.4" stroke-linejoin="round"/><rect x="10" y="14" width="4" height="6" rx="1" fill="#451a03"/></svg>`,
    city: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 V11 H9 V6 H11 V8 H13 V6 H15 V8 H17 V6 H19 V20 Z" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.3" stroke-linejoin="round"/><rect x="11" y="14" width="4" height="6" rx="1.5" fill="#451a03"/><rect x="6" y="13" width="2.5" height="3" fill="#451a03"/></svg>`,
    knight: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 L19 6 V12 C19 16.5 16 19.5 12 21 C8 19.5 5 16.5 5 12 V6 Z" fill="#e11d48" stroke="#fecdd3" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 6 V18 M8 10 H16" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    sword: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 4 L20 6 L10 16 L8 14 Z" fill="#fde047" stroke="#fef3c7" stroke-width="1.2"/><path d="M6 12 L12 18 M5 19 L9 15" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/></svg>`,
    bolt: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="13,2 5,13 11,13 10,22 19,10 13,10" fill="#fde047" stroke="#92400e" stroke-width="1.3" stroke-linejoin="round"/></svg>`,
    card: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5" fill="#7c3aed" stroke="#e9d5ff" stroke-width="1.4"/><polygon points="12,7 14,11 18,12 14,13 12,17 10,13 6,12 10,11" fill="#fde68a"/></svg>`,
    star: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3 14.8,9 21,9.6 16.3,13.8 17.7,20 12,16.8 6.3,20 7.7,13.8 3,9.6 9.2,9" fill="#fde047" stroke="#b45309" stroke-width="1.3" stroke-linejoin="round"/></svg>`,
    crown: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 L5 8 L10 12 L12 6 L14 12 L19 8 L21 18 Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
    barbarian: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16 H21 L18 20 H6 Z" fill="#1e293b" stroke="#fda4af" stroke-width="1.3"/><line x1="12" y1="16" x2="12" y2="4" stroke="#fda4af" stroke-width="1.5"/><path d="M12 5 L19 10 L12 14 Z" fill="#be123c" stroke="#fecdd3" stroke-width="1.1"/></svg>`,
    paper: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4 H16 L19 7 V20 H6 Z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.3" stroke-linejoin="round"/><line x1="9" y1="10" x2="16" y2="10" stroke="#0c4a6e" stroke-width="1.5"/><line x1="9" y1="14" x2="15" y2="14" stroke="#0c4a6e" stroke-width="1.5"/></svg>`,
    cloth: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="12" rx="3" fill="#c084fc" stroke="#f3e8ff" stroke-width="1.3"/><path d="M4 11 H20 M10 6 V18 M15 6 V18" stroke="#581c87" stroke-width="1.3"/></svg>`,
    coin: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.4"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#92400e" stroke-width="1.4"/></svg>`,
    island: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18 Q12 11 21 18 Z" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.2"/><path d="M12 14 V7 M12 7 Q16 5 18 8 M12 7 Q8 5 6 8" stroke="#4ade80" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`,
    blind: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#312e81" stroke="#c084fc" stroke-width="1.5"/><path d="M9.5 9.5 C9.5 7.5 14.5 7.5 14.5 9.8 C14.5 11.4 12 11.8 12 13.8" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.3" fill="#fde68a"/></svg>`,
    trade: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9 H18 L14 5 M20 15 H6 L10 19" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    dice: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3" fill="#fffbeb" stroke="#78350f" stroke-width="1.5"/><circle cx="9" cy="9" r="1.5" fill="#0f172a"/><circle cx="15" cy="9" r="1.5" fill="#0f172a"/><circle cx="12" cy="12" r="1.5" fill="#dc2626"/><circle cx="9" cy="15" r="1.5" fill="#0f172a"/><circle cx="15" cy="15" r="1.5" fill="#0f172a"/></svg>`,
    clock: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5 V12 L15 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    trophy: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 H17 V10 C17 13 14.8 15 12 15 C9.2 15 7 13 7 10 Z" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.3"/><path d="M7 6 H4 C4 9 5.5 11 7 11 M17 6 H20 C20 9 18.5 11 17 11" fill="none" stroke="#fbbf24" stroke-width="1.5"/><path d="M12 15 V19 M8 19 H16" stroke="#fef3c7" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    compass: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#0c4a6e" stroke="#38bdf8" stroke-width="1.5"/><polygon points="12,5 14.5,12 12,19 9.5,12" fill="#fbbf24"/><polygon points="12,5 14.5,12 12,12 9.5,12" fill="#f43f5e"/></svg>`,
    fish: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 Q10 5 18 12 Q10 19 4 12 Z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.3"/><polygon points="17,12 22,8 22,16" fill="#0284c7" stroke="#e0f2fe" stroke-width="1.1"/><circle cx="8.5" cy="11" r="1.2" fill="#0f172a"/></svg>`,
    wagon: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15 H20 L18 9 H7 Z" fill="#d97706" stroke="#fef3c7" stroke-width="1.3"/><circle cx="8.5" cy="18" r="2.2" fill="#451a03" stroke="#fde68a" stroke-width="1.2"/><circle cx="16.5" cy="18" r="2.2" fill="#451a03" stroke="#fde68a" stroke-width="1.2"/></svg>`,
    mega: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 21,7.5 21,16.5 12,22 3,16.5 3,7.5" fill="#92400e" stroke="#fde047" stroke-width="1.6"/><path d="M7 15 L8.5 9 L11.5 11.5 L12 7.5 L12.5 11.5 L15.5 9 L17 15 Z" fill="#fde047"/></svg>`,
    anchor: `<svg class="ico-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="none" stroke="#38bdf8" stroke-width="1.7"/><path d="M12 7V19M7 11H17M5 14C5 18 8 19.5 12 19.5C16 19.5 19 18 19 14" fill="none" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/></svg>`
  };

  // 5 Distinct Per-Player Settlement & City SVG Architecture Styles
  const BUILDING_STYLES = [
    { id: 'classic', name: 'Medieval', desc: 'Cabaña de madera y castillo almenado' },
    { id: 'nordic', name: 'Nórdico', desc: 'Casa vikinga y salón del Jarl' },
    { id: 'oriental', name: 'Pagoda', desc: 'Santuario curvo y pagoda imperial' },
    { id: 'desert', name: 'Oasis', desc: 'Cúpula de adobe y palacio del sultán' },
    { id: 'fortress', name: 'Gótico', desc: 'Mansión aguja y catedral fortificada' }
  ];

  function getBuildingInnerSVG(styleId, type, color) {
    const s = styleId || 'classic';
    const hi = 'rgba(255,255,255,0.34)';
    const dark = '#0f172a';
    const win = '#fef08a';

    if (type === 'settlement') {
      if (s === 'nordic') {
        return `
          <polygon points="0,-13 11,4 8,10 -8,10 -11,4" fill="${color}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M -4,-13 L 3,-7 M 4,-13 L -3,-7" stroke="#fde68a" stroke-width="1.7" stroke-linecap="round"/>
          <polygon points="0,-11 9,4 0,4" fill="${hi}"/>
          <rect x="-2.5" y="3" width="5" height="7" rx="1" fill="${dark}"/>
          <circle cx="0" cy="-2" r="2" fill="${win}" stroke="${dark}" stroke-width="0.9"/>
        `;
      }
      if (s === 'oriental') {
        return `
          <rect x="-7.5" y="-1" width="15" height="10.5" rx="1" fill="${color}" stroke="${dark}" stroke-width="1.7"/>
          <path d="M -12,0 Q 0,-4 12,0 L 7,-9 Q 0,-11 -7,-9 Z" fill="${color}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M -11,-1 Q 0,-5 11,-1" fill="none" stroke="#fde68a" stroke-width="1.3"/>
          <rect x="-2.2" y="3" width="4.4" height="6.5" fill="${dark}"/>
          <circle cx="0" cy="-5" r="1.4" fill="${win}"/>
        `;
      }
      if (s === 'desert') {
        return `
          <rect x="-8.5" y="-1" width="17" height="10.5" rx="1.5" fill="${color}" stroke="${dark}" stroke-width="1.8"/>
          <path d="M -6.5,-1 C -6.5,-11 6.5,-11 6.5,-1 Z" fill="${color}" stroke="${dark}" stroke-width="1.8"/>
          <path d="M -4,-2 C -4,-8 0,-9 0,-2 Z" fill="${hi}"/>
          <path d="M -2.5,9.5 V4.5 C -2.5,2 2.5,2 2.5,4.5 V9.5 Z" fill="${dark}"/>
          <line x1="0" y1="-9" x2="0" y2="-12" stroke="#fde68a" stroke-width="1.4" stroke-linecap="round"/>
        `;
      }
      if (s === 'fortress') {
        return `
          <polygon points="0,-13.5 9,-2 7.5,9.5 -7.5,9.5 -9,-2" fill="${color}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
          <polygon points="0,-13.5 5,-2 0,-2" fill="${hi}"/>
          <path d="M -2,9.5 V3.5 L 0,1 L 2,3.5 V9.5 Z" fill="${dark}"/>
          <circle cx="0" cy="-4.5" r="1.6" fill="${win}"/>
        `;
      }
      // classic medieval
      return `
        <polygon points="0,-11.5 10.5,-2 8.5,9.5 -8.5,9.5 -10.5,-2" fill="${color}" stroke="${dark}" stroke-width="1.9" stroke-linejoin="round"/>
        <rect x="4.5" y="-9.5" width="3" height="5" fill="${color}" stroke="${dark}" stroke-width="1.2"/>
        <polygon points="0,-11.5 10,-2 0,-2" fill="${hi}"/>
        <rect x="-2.4" y="3" width="4.8" height="6.5" rx="1" fill="${dark}"/>
        <rect x="-6.2" y="1" width="2.4" height="2.4" fill="${win}"/>
      `;
    }

    // CITY styles
    if (s === 'nordic') {
      return `
        <polygon points="-13,10 -13,-1 -4,-10 5,-1 5,10" fill="${color}" stroke="${dark}" stroke-width="1.9" stroke-linejoin="round"/>
        <polygon points="4,10 4,-6 9,-14 14,-6 14,10" fill="${color}" stroke="${dark}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M -7,-11 L -1,-6 M -1,-11 L -7,-6" stroke="#fde68a" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="-4" cy="1" r="2.3" fill="#fde68a" stroke="${dark}" stroke-width="1"/>
        <rect x="-6" y="5" width="4" height="5" fill="${dark}"/>
        <rect x="7.5" y="-4" width="3" height="4" fill="${win}"/>
      `;
    }
    if (s === 'oriental') {
      return `
        <rect x="-10" y="1" width="20" height="9" fill="${color}" stroke="${dark}" stroke-width="1.8"/>
        <path d="M -14,2 Q 0,-2 14,2 L 9,-4 H-9 Z" fill="${color}" stroke="${dark}" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M -11,-4 Q 0,-7 11,-4 L 6,-10 H-6 Z" fill="${color}" stroke="${dark}" stroke-width="1.7" stroke-linejoin="round"/>
        <path d="M -7,-10 Q 0,-13 7,-10 L 0,-15.5 Z" fill="${color}" stroke="${dark}" stroke-width="1.6" stroke-linejoin="round"/>
        <line x1="0" y1="-15.5" x2="0" y2="-18.5" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="-2.5" y="4" width="5" height="6" fill="${dark}"/>
        <rect x="-7" y="4" width="2.4" height="2.6" fill="${win}"/>
        <rect x="4.6" y="4" width="2.4" height="2.6" fill="${win}"/>
      `;
    }
    if (s === 'desert') {
      return `
        <rect x="-12" y="-1" width="24" height="11" rx="1.5" fill="${color}" stroke="${dark}" stroke-width="1.8"/>
        <rect x="-12" y="-11" width="4.5" height="10" fill="${color}" stroke="${dark}" stroke-width="1.6"/>
        <rect x="7.5" y="-11" width="4.5" height="10" fill="${color}" stroke="${dark}" stroke-width="1.6"/>
        <path d="M -7,-1 C -7,-14 7,-14 7,-1 Z" fill="${color}" stroke="${dark}" stroke-width="1.9"/>
        <path d="M -4,-2 C -4,-10 0,-11 0,-2 Z" fill="${hi}"/>
        <circle cx="0" cy="-13.5" r="1.6" fill="#fde68a"/>
        <path d="M -3,10 V4 C -3,1 3,1 3,4 V10 Z" fill="${dark}"/>
        <circle cx="-9.8" cy="-12.5" r="1.6" fill="#fde68a"/>
        <circle cx="9.8" cy="-12.5" r="1.6" fill="#fde68a"/>
      `;
    }
    if (s === 'fortress') {
      return `
        <polygon points="-12,10 -12,-4 -8.5,-15 -5,-4 -5,10" fill="${color}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="5,10 5,-4 8.5,-15 12,-4 12,10" fill="${color}" stroke="${dark}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="-5.5" y="-5" width="11" height="15" fill="${color}" stroke="${dark}" stroke-width="1.8"/>
        <circle cx="0" cy="-1" r="2.6" fill="${win}" stroke="${dark}" stroke-width="1"/>
        <path d="M -2.6,10 V5 L 0,2.5 L 2.6,5 V10 Z" fill="${dark}"/>
      `;
    }
    // classic medieval castle
    return `
      <polygon points="-12.5,10 -12.5,-3 -4.5,-3 -4.5,-13.5 -2,-13.5 -2,-11 1,-11 1,-13.5 4.5,-13.5 4.5,-11 6.5,-11 6.5,-6 12.5,-6 12.5,10" fill="${color}" stroke="${dark}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="-4.5" y="-11" width="5" height="20" fill="${hi}"/>
      <path d="M -2,10 V4 C -2,1.5 3,1.5 3,4 V10 Z" fill="${dark}"/>
      <rect x="-9.5" y="0" width="2.8" height="3.2" fill="${win}"/>
      <rect x="6.5" y="-2" width="2.8" height="3.2" fill="${win}"/>
    `;
  }

  function renderBuildingPreviewSVG(styleId, type, color = '#ef4444', size = 28) {
    return `<svg viewBox="-17 -20 34 34" width="${size}" height="${size}" aria-hidden="true">${getBuildingInnerSVG(styleId, type, color)}</svg>`;
  }

  function miniCostIcons(costMap) {
    let html = '';
    for (const [r, n] of Object.entries(costMap)) {
      for (let i = 0; i < n; i++) {
        html += `<span class="cost-svg-pip" title="${RES_META[r].label}">${RES_META[r].svg}</span>`;
      }
    }
    return html;
  }

  const TUTORIALS = {
    classic: [
      {
        title: '1. La Isla y tus Recursos 🏝️',
        body: 'Cada hexágono produce un recurso distinto (Madera, Ladrillo, Oveja, Trigo o Piedra) cuando los dados coinciden con su número. Los números 6 y 8 en rojo son los más frecuentes.'
      },
      {
        title: '2. Colocación Inicial (Serpiente) 🏠',
        body: 'Al empezar, cada jugador coloca 2 poblados y 2 caminos en orden ida y vuelta. Tu segundo poblado te regala 1 recurso de cada hexágono adyacente para arrancar.'
      },
      {
        title: '3. Tu Turno y Temporizadores ⏱️',
        body: 'Tienes 5 segundos para tocar los dados animados (o se tiran solos) y 1:30 por turno completo. Si sale 7, quienes tengan más de 7 cartas descartan la mitad y mueves al Ladrón para bloquear un hexágono y robar 1 carta.'
      },
      {
        title: '4. Construir y Comerciar 🤝',
        body: 'Usa tus mazos de recursos para construir Caminos, Poblados (respetando la distancia de 2 vértices), Ciudades (producen x2) o Cartas de Desarrollo. Puedes negociar con otros jugadores, con los Bots o usar tus Puertos (3:1 / 2:1).'
      },
      {
        title: '5. ¡Alcanza la Meta de Victoria! 🏆',
        body: 'Cada Poblado da 1 PV, cada Ciudad 2 PV, el Camino Más Largo (≥5) da +2 PV y el Ejército Más Grande (≥3 caballeros) da +2 PV. ¡El primero en llegar a la meta (10 PV por defecto) gana!'
      }
    ],
    seafarers: [
      {
        title: '1. El Archipiélago de Navegantes ⛵',
        body: 'Todos comienzan en la Gran Isla Principal al oeste, pero cruzando el canal de mar hay 5 islas exteriores ricas en recursos y oro. ¡Deberás construir flotas para cruzar el océano!'
      },
      {
        title: '2. Barcos y Rutas Marítimas 🌊',
        body: 'Un Barco cuesta 1 Madera + 1 Oveja y se coloca en las aristas de mar conectadas a tus poblados costeros u otros barcos. Tus caminos y barcos conectados suman para la Ruta Comercial Más Larga (+2 PV).'
      },
      {
        title: '3. Los Ríos de Oro ✨',
        body: 'Las islas exteriores esconden 3 hexágonos dorados de Río de Oro. Cuando sale su número, ¡puedes elegir libremente el recurso que quieras (2 si tienes ciudad)!'
      },
      {
        title: '4. El Pirata y el Ladrón ☠️',
        body: 'Al sacar 7 o jugar un Caballero, tú decides: toca una casilla de tierra para mover al Ladrón, o toca una casilla de mar para mover al Pirata, bloquear barcos nuevos ahí y robar a un capitán rival.'
      },
      {
        title: '5. Bono de Descubrimiento (+2 PV) 🏆',
        body: 'La primera vez que fundes un poblado en cada isla exterior recibes +2 PV de Descubrimiento automáticamente. La meta estándar de Navegantes es de 12 PV.'
      }
    ],
    knights: [
      {
        title: '1. Tu Ciudad Inicial y Mercancías 🏰',
        body: 'En Ciudades y Guardias, tu 2.ª casa inicial ya nace como Ciudad (2 PV). Tus Ciudades producen 1 Recurso + 1 Mercancía especial: Bosque → Papel (📜 Ciencia), Pasto → Tela (🧶 Comercio) y Montaña → Moneda (🪙 Política).'
      },
      {
        title: '2. Mejoras de Ciudad y Metrópolis 👑',
        body: 'Gasta tus Mercancías en la barra superior para subir Ciencia, Comercio y Política del Nivel 1 al 5. El primero en llegar al Nivel 4 funda una Metrópoli (+2 PV).'
      },
      {
        title: '3. Recluta y Activa Caballeros 🛡️',
        body: 'Recluta un Caballero (1 Oveja + 1 Piedra) en cualquier vértice conectado a tu camino, y actívalo con 1 Trigo (⚡) para que defienda Islas de Comercio.'
      },
      {
        title: '4. ¡Invasión de los Bárbaros! 🏴‍☠️',
        body: 'Con cada tirada de dados, el Barco Bárbaro avanza hacia Islas de Comercio (barra 0→7). Al llegar a 7: si los Caballeros activos ≥ Ciudades totales, ¡gana +1 PV el mayor Defensor! Si no, quien menos defendió pierde 1 Ciudad.'
      },
      {
        title: '5. Conquista los 13 PV 🏆',
        body: 'Combina Ciudades, Metrópolis (+2 PV), Defensor de las Islas (+1 PV) y Camino Más Largo (+2 PV) para alcanzar la meta oficial de 13 PV.'
      }
    ],
    blind: [
      {
        title: '1. Niebla Total al Inicio 🎭',
        body: 'En Islas Ocultas, todos los terrenos y números permanecen completamente ocultos bajo la niebla durante la fase de colocación inicial. ¡Ni siquiera los bots pueden ver qué hay debajo!'
      },
      {
        title: '2. Coloca tus Casas a Ciegas 🏠',
        body: 'Elige tus 2 poblados y 2 caminos iniciales basándote en la posición geométrica (centro para 3 hexágonos, o costa para asegurar puertos visibles 2:1 / 3:1).'
      },
      {
        title: '3. ¡El Gran Descubrimiento! ✨',
        body: 'En el instante en que el último jugador coloca su último camino inicial, toda la niebla se disipa a la vez: se revelan los 19 terrenos, todos los números, el Desierto y recibes los recursos de tu segundo poblado.'
      },
      {
        title: '4. Adapta tu Estrategia',
        body: 'A partir del revelado se juega con las reglas clásicas de Islas de Comercio: usa el comercio con la mesa, los puertos y las cartas de desarrollo para remontar si la suerte te jugó una mala pasada. ¡Meta: 10 PV!'
      }
    ],
    explorers: [
      {
        title: '1. Mares Inexplorados bajo Niebla',
        body: 'Todos comienzan en la isla principal, pero las aguas y tierras lejanas están cubiertas por niebla. Cada vez que construyes un Barco junto a una casilla oculta, la revelas al instante y ganas +1 Recurso o +1 Moneda de Oro.'
      },
      {
        title: '2. Monedas de Oro (Economía Flexible)',
        body: 'Comienzas con 2 Monedas de Oro y ganas más al explorar aguas nuevas o asaltar Guaridas Piratas. En cualquier momento de tu turno puedes gastar 2 Oro en la barra superior para comprar cualquier recurso.'
      },
      {
        title: '3. Guaridas Piratas (+1 PV y +2 Oro)',
        body: 'Las islas exteriores esconden 3 Guaridas Piratas fortificadas. Llega con un barco o poblado adyacente y toca la Guarida con 1 Oveja + 1 Piedra (tripulación) para capturarla y ganar +1 PV y +2 Oro.'
      },
      {
        title: '4. Coloniza el Archipiélago (14 PV)',
        body: 'Combina poblados, ciudades, islas descubiertas (+2 PV cada una), Guaridas Piratas y Ruta Más Larga para alcanzar los 14 PV.'
      }
    ],
    traders: [
      {
        title: '1. Pesca Costera y Mercado de Peces',
        body: 'Cada vez que un poblado o ciudad en la costa produce recursos, también pesca +1 Pez. Gasta tus Peces en la barra superior: 2 Peces quitan al Ladrón, 3 Peces te dan cualquier recurso, 4 Peces un Camino gratis y 5 Peces una Carta de Desarrollo.'
      },
      {
        title: '2. Entregas de Caravanas (+1 PV)',
        body: 'Cada jugador tiene un contrato comercial activo de 2 recursos en la barra superior. Al entregarlo completas una Caravana (+1 PV y +1 Pez extra, hasta 3 entregas = +3 PV).'
      },
      {
        title: '3. Maestro del Puerto (+2 PV)',
        body: 'Cada poblado en un puerto vale 1 punto portuario y cada ciudad en un puerto vale 2 puntos. El primero en alcanzar 3 o más puntos obtiene el trofeo Maestro del Puerto (+2 PV).'
      },
      {
        title: '4. Domina el Comercio (12 PV)',
        body: 'Aprovecha el Mercado de Peces, tus Caravanas y el Maestro del Puerto para alcanzar la meta de 12 PV.'
      }
    ],
    mega: [
      {
        title: '1. ¡La Gran Campaña Todo en Uno!',
        body: 'Gran Archipiélago fusiona Navegantes + Ciudades y Guardias + Exploradores y Piratas + Mercaderes y Bárbaros en un solo tablero oceánico épico.'
      },
      {
        title: '2. Ciudad Inicial, Metrópolis y Bárbaros',
        body: 'Tu 2.ª casa nace como Ciudad: produce Mercancías (Ciencia, Comercio y Política) para fundar Metrópolis (+2 PV) y recluta/activa Caballeros antes de que los Bárbaros lleguen a 7.'
      },
      {
        title: '3. Niebla, Guaridas Piratas y Oro',
        body: 'Navega con barcos hacia los mares ocultos para revelar islas, ganar Oro (2 Oro → cualquier recurso) y asaltar Guaridas Piratas (+1 PV, +2 Oro).'
      },
      {
        title: '4. Mercado de Peces, Caravanas y Puertos',
        body: 'Pesca en las costas para usar el Mercado de Peces (2/3/4/5), cumple contratos de Caravana (+1 PV) y compite por el Maestro del Puerto (+2 PV). ¡Meta épica: 16 PV!'
      }
    ]
  };

  let ws = null;
  let state = { room: null, youId: null, game: null, timers: null };
  let serverClockOffset = 0;
  let buildMode = null;
  let toastTimer = null;
  let victoryShownForTurn = null;
  let selectedHeroMode = 'classic';
  let wasBlindUnrevealed = false;

  // Animation & Tutorial state
  let lastAnimatedRollId = 0;
  let activeHighlightHexIds = new Set();
  let activeGainEvents = [];
  let recentMyGains = {};
  let productionTimer = null;
  let lastSeenChatCount = 0;
  let diceBtnRollInterval = null;
  let activeTutMode = 'classic';
  let activeTutStep = 0;

  let p2pGive = emptyRes();
  let p2pWant = emptyRes();
  let discardSelection = emptyRes();
  let goldPicks = [];

  function emptyRes() {
    return { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
  }

  function hasRes(res, cost) {
    if (!res) return false;
    return Object.entries(cost).every(([k, v]) => (res[k] || 0) >= v);
  }

  function $(id) {
    return document.getElementById(id);
  }

  // Fallback for <dialog closedby="any"> (Modern Web Guidance)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, dialog)) dialog.close();
      });
    }
  }

  for (const id of ['discard-dialog', 'steal-dialog', 'gold-dialog']) {
    $(id).addEventListener('cancel', (e) => e.preventDefault());
  }

  document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = $(btn.getAttribute('data-close-dialog'));
      if (dlg && dlg.open) dlg.close();
    });
  });

  // Mobile Drawer
  function openDrawer() {
    $('right-drawer').classList.add('drawer-open');
    $('drawer-backdrop').classList.remove('hidden');
    $('chat-unread-dot').classList.add('hidden');
  }

  function closeDrawer() {
    $('right-drawer').classList.remove('drawer-open');
    $('drawer-backdrop').classList.add('hidden');
  }

  $('btn-toggle-drawer').addEventListener('click', openDrawer);
  $('btn-close-drawer').addEventListener('click', closeDrawer);
  $('drawer-backdrop').addEventListener('click', closeDrawer);

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  function showLobbyError(msg) {
    const el = $('lobby-error');
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  function clearLobbyError() {
    $('lobby-error').classList.add('hidden');
  }

  // --- Dedicated Per-Mode Tutorials (Strictly Separated by Mode) ---

  const TUTORIAL_META = {
    classic: {
      title: 'Tutorial · Islas Clásico',
      badge: '19 hexágonos · Meta 10 PV',
      icon: UI_ICONS.island,
      costs: [
        { icon: UI_ICONS.road, name: 'Camino (0 PV)', cost: BUILD_COSTS.road },
        { icon: UI_ICONS.settlement, name: 'Poblado (1 PV)', cost: BUILD_COSTS.settlement },
        { icon: UI_ICONS.city, name: 'Ciudad (2 PV)', cost: BUILD_COSTS.city },
        { icon: UI_ICONS.card, name: 'Carta Desarrollo', cost: BUILD_COSTS.devCard }
      ]
    },
    seafarers: {
      title: 'Tutorial · Alta Mar',
      badge: 'Archipiélago 37 hex · Meta 12 PV',
      icon: UI_ICONS.ship,
      costs: [
        { icon: UI_ICONS.ship, name: 'Barco (Mar)', cost: BUILD_COSTS.ship },
        { icon: UI_ICONS.road, name: 'Camino (Tierra)', cost: BUILD_COSTS.road },
        { icon: UI_ICONS.settlement, name: 'Poblado (+2 PV isla)', cost: BUILD_COSTS.settlement },
        { icon: UI_ICONS.city, name: 'Ciudad (x2 Oro)', cost: BUILD_COSTS.city }
      ]
    },
    knights: {
      title: 'Tutorial · Ciudades y Guardias',
      badge: 'Mercancías y Bárbaros · Meta 13 PV',
      icon: UI_ICONS.knight,
      costs: [
        { icon: UI_ICONS.knight, name: 'Reclutar Caballero', cost: BUILD_COSTS.knight },
        { icon: UI_ICONS.bolt, name: 'Activar Caballero', cost: BUILD_COSTS.activateKnight },
        { icon: UI_ICONS.city, name: 'Ciudad (Mercancías)', cost: BUILD_COSTS.city },
        { icon: UI_ICONS.crown, name: 'Metrópoli (+2 PV)', text: 'Mejora Nivel 4' }
      ]
    },
    blind: {
      title: 'Tutorial · Islas Ocultas',
      badge: 'Mapa Oculto bajo Niebla · Meta 10 PV',
      icon: UI_ICONS.blind,
      costs: [
        { icon: UI_ICONS.road, name: 'Camino (0 PV)', cost: BUILD_COSTS.road },
        { icon: UI_ICONS.settlement, name: 'Poblado (1 PV)', cost: BUILD_COSTS.settlement },
        { icon: UI_ICONS.city, name: 'Ciudad (2 PV)', cost: BUILD_COSTS.city },
        { icon: UI_ICONS.card, name: 'Carta Desarrollo', cost: BUILD_COSTS.devCard }
      ]
    },
    explorers: {
      title: 'Tutorial · Corsarios y Rutas',
      badge: 'Niebla, Oro y Guaridas · Meta 14 PV',
      icon: UI_ICONS.compass,
      costs: [
        { icon: UI_ICONS.ship, name: 'Barco (Explora)', cost: BUILD_COSTS.ship },
        { icon: UI_ICONS.barbarian, name: 'Asaltar Guarida (+1 PV)', cost: { sheep: 1, ore: 1 } },
        { icon: UI_ICONS.coin, name: 'Comprar Recurso', text: '2 Monedas de Oro' },
        { icon: UI_ICONS.island, name: 'Nueva Isla', text: '+2 PV Descubrimiento' }
      ]
    },
    traders: {
      title: 'Tutorial · Mercaderes y Pesca',
      badge: 'Peces, Caravanas y Puertos · Meta 12 PV',
      icon: UI_ICONS.wagon,
      costs: [
        { icon: UI_ICONS.fish, name: 'Mercado de Peces', text: '2 Ladrón · 3 Rec · 4 Cam · 5 Carta' },
        { icon: UI_ICONS.wagon, name: 'Caravana (+1 PV)', text: 'Entrega tu contrato (máx. 3)' },
        { icon: UI_ICONS.anchor, name: 'Maestro del Puerto', text: '3+ pts en puertos (+2 PV)' },
        { icon: UI_ICONS.city, name: 'Ciudad (2 PV)', cost: BUILD_COSTS.city }
      ]
    },
    mega: {
      title: 'Tutorial · MEGA CATÁN',
      badge: 'Todas las Expansiones · Meta 16 PV',
      icon: UI_ICONS.mega,
      costs: [
        { icon: UI_ICONS.ship, name: 'Barco (Explora Niebla)', cost: BUILD_COSTS.ship },
        { icon: UI_ICONS.knight, name: 'Caballero / Guarida', cost: BUILD_COSTS.knight },
        { icon: UI_ICONS.fish, name: 'Peces y Oro', text: '2 Oro = 1 Rec · 2/3/4/5 Peces' },
        { icon: UI_ICONS.crown, name: 'Metrópoli y Puertos', text: 'Nv.4 (+2 PV) · Puerto (+2 PV)' }
      ]
    }
  };

  function openTutorial(mode = 'classic') {
    const valid = ['classic', 'seafarers', 'knights', 'blind', 'explorers', 'traders', 'mega'];
    activeTutMode = valid.includes(mode) ? mode : 'classic';
    activeTutStep = 0;
    renderTutorial();
    $('rules-dialog').showModal();
  }

  function renderTutorial() {
    const steps = TUTORIALS[activeTutMode];
    const step = steps[activeTutStep];
    const meta = TUTORIAL_META[activeTutMode] || TUTORIAL_META.classic;

    $('rules-dialog-title').textContent = meta.title;
    $('rules-mode-badge').textContent = meta.badge;
    $('rules-mode-ico').innerHTML = meta.icon;

    $('tutorial-card').innerHTML = `
      <div class="tutorial-step-head">${step.title.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim()}</div>
      <p class="tutorial-step-body">${step.body}</p>
    `;

    $('tutorial-dots').innerHTML = steps
      .map((_, i) => `<span class="tut-dot ${i === activeTutStep ? 'active' : ''}"></span>`)
      .join('');

    $('tutorial-costs-grid').innerHTML = meta.costs
      .map((c) => `
        <div class="cost-item">
          <strong class="ico-inline">${c.icon} ${c.name}</strong>
          <span class="cost-svg-row">${c.cost ? miniCostIcons(c.cost) : c.text}</span>
        </div>
      `)
      .join('');

    $('btn-tut-prev').disabled = activeTutStep === 0;
    $('btn-tut-next').disabled = activeTutStep === steps.length - 1;
  }

  $('btn-tut-prev').addEventListener('click', () => { if (activeTutStep > 0) { activeTutStep--; renderTutorial(); } });
  $('btn-tut-next').addEventListener('click', () => { if (activeTutStep < TUTORIALS[activeTutMode].length - 1) { activeTutStep++; renderTutorial(); } });

  $('btn-lobby-tut-classic').addEventListener('click', () => openTutorial('classic'));
  $('btn-lobby-tut-seafarers').addEventListener('click', () => openTutorial('seafarers'));
  $('btn-lobby-tut-knights').addEventListener('click', () => openTutorial('knights'));
  $('btn-lobby-tut-blind').addEventListener('click', () => openTutorial('blind'));
  $('btn-lobby-tut-explorers').addEventListener('click', () => openTutorial('explorers'));
  $('btn-lobby-tut-traders').addEventListener('click', () => openTutorial('traders'));
  $('btn-lobby-tut-mega').addEventListener('click', () => openTutorial('mega'));
  $('btn-settings-tutorial').addEventListener('click', () => openTutorial(state.room?.settings?.mode || 'classic'));
  $('btn-open-rules').addEventListener('click', () => openTutorial(state.game?.mode || 'classic'));

  function openExpansionResPicker(title, desc, onPick) {
    $('expansion-res-title').textContent = title;
    $('expansion-res-desc').textContent = desc;
    const grid = $('expansion-res-grid');
    grid.innerHTML = '';
    for (const r of RESOURCES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r}`;
      btn.innerHTML = `${RES_META[r].svg}<span class="pick-lbl">${RES_META[r].label}</span>`;
      btn.addEventListener('click', () => {
        $('expansion-res-dialog').close();
        onPick(r);
      });
      grid.appendChild(btn);
    }
    $('expansion-res-dialog').showModal();
  }

  // Populate crisp SVG icons & mini resource SVG costs on all Action Tiles once
  (function initActionTileSVGs() {
    const heads = [
      ['tile-head-road', UI_ICONS.road, 'Camino'],
      ['tile-head-ship', UI_ICONS.ship, 'Barco'],
      ['tile-head-move-ship', UI_ICONS.ship, 'Mover Barco'],
      ['tile-head-settlement', UI_ICONS.settlement, 'Poblado'],
      ['tile-head-city', UI_ICONS.city, 'Ciudad'],
      ['tile-head-knight', UI_ICONS.knight, 'Caballero'],
      ['tile-head-activate', UI_ICONS.bolt, 'Activar'],
      ['tile-head-upgrade-knight', UI_ICONS.knight, 'Subir Cab.'],
      ['tile-head-chase', UI_ICONS.sword, 'Expulsar']
    ];
    for (const [id, ico, label] of heads) {
      const el = $(id);
      if (el) el.innerHTML = `${ico}<strong>${label}</strong>`;
    }
    const devHead = $('tile-head-dev');
    if (devHead) devHead.innerHTML = `${UI_ICONS.card}<strong>Carta (<span id="dev-deck-count">25</span>)</strong>`;

    const costs = [
      ['tile-cost-road', BUILD_COSTS.road],
      ['tile-cost-ship', BUILD_COSTS.ship],
      ['tile-cost-settlement', BUILD_COSTS.settlement],
      ['tile-cost-city', BUILD_COSTS.city],
      ['tile-cost-knight', BUILD_COSTS.knight],
      ['tile-cost-activate', BUILD_COSTS.activateKnight],
      ['tile-cost-upgrade-knight', BUILD_COSTS.knight],
      ['tile-cost-dev', BUILD_COSTS.devCard]
    ];
    for (const [id, costMap] of costs) {
      const el = $(id);
      if (el) el.innerHTML = miniCostIcons(costMap);
    }
  })();

  // --- Per-Player Color & Building Style Picker (Lobby & Live Mid-Game) ---

  const DEFAULT_COLORS = [
    { id: 'red', name: 'Rojo', hex: '#e11d48' },
    { id: 'blue', name: 'Azul', hex: '#3b82f6' },
    { id: 'orange', name: 'Naranja', hex: '#f59e0b' },
    { id: 'emerald', name: 'Verde', hex: '#10b981' },
    { id: 'purple', name: 'Morado', hex: '#a855f7' },
    { id: 'white', name: 'Blanco', hex: '#f1f5f9' }
  ];

  function renderColorPicker(container, activeColorId, players = []) {
    if (!container) return;
    const palette = (state.room && state.room.availableColors) || DEFAULT_COLORS;
    container.innerHTML = '';

    for (const c of palette) {
      const occupant = players.find((p) => p.id !== state.youId && ((p.color && p.color.id === c.id) || p.colorId === c.id));
      const takenByHuman = Boolean(occupant && !occupant.isBot);
      const isSelected = activeColorId === c.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-swatch-btn ${isSelected ? 'selected' : ''}`;
      btn.disabled = takenByHuman;
      btn.setAttribute('aria-checked', String(isSelected));
      btn.title = takenByHuman
        ? `${c.name} (usado por ${occupant.name})`
        : (occupant && occupant.isBot ? `Elegir ${c.name} (intercambia con ${occupant.name})` : `Elegir ${c.name}`);
      btn.innerHTML = `<span class="color-swatch-dot" style="background:${c.hex}"></span><span>${c.name}</span>`;
      btn.addEventListener('click', () => {
        localStorage.setItem('catan_color', c.id);
        send({ type: 'set_color', colorId: c.id });
      });
      container.appendChild(btn);
    }
  }

  function renderStylePicker(container, activeStyle, playerColor) {
    if (!container) return;
    container.innerHTML = '';
    for (const st of BUILDING_STYLES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `style-card ${activeStyle === st.id ? 'selected' : ''}`;
      btn.title = st.desc;
      btn.innerHTML = `
        <div class="style-preview-pair">
          ${renderBuildingPreviewSVG(st.id, 'settlement', playerColor, 26)}
          ${renderBuildingPreviewSVG(st.id, 'city', playerColor, 28)}
        </div>
        <strong class="style-card-name">${st.name}</strong>
      `;
      btn.addEventListener('click', () => {
        localStorage.setItem('catan_style', st.id);
        send({ type: 'set_style', style: st.id });
      });
      container.appendChild(btn);
    }
  }

  $('btn-open-style').addEventListener('click', () => {
    const me = state.game && state.game.players.find((p) => p.id === state.youId);
    if (me) {
      renderColorPicker($('game-color-picker'), me.color.id, state.game.players);
      renderStylePicker($('game-style-picker'), me.style || 'classic', me.color.hex);
    }
    $('style-dialog').showModal();
  });

  // --- WebSocket Connection ---

  function connectWS(onOpenAction) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      if (onOpenAction) onOpenAction();
      return;
    }
    if (ws && ws.readyState === WebSocket.CONNECTING) {
      if (onOpenAction) ws.addEventListener('open', onOpenAction, { once: true });
      return;
    }
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${proto}//${location.host}`);
    ws = socket;

    const connectTimer = setTimeout(() => {
      if (ws === socket && socket.readyState === WebSocket.CONNECTING) {
        try { socket.close(); } catch (_e) {}
        if (!state.room) showLobbyError('No se pudo abrir la conexión en tiempo real (WebSocket). Si usas Opera: desactiva la VPN/bloqueador de anuncios para este sitio y toca de nuevo.');
      }
    }, 7000);

    socket.addEventListener('open', () => {
      clearTimeout(connectTimer);
      if (ws !== socket) return;
      if (onOpenAction) onOpenAction();
    });

    socket.addEventListener('error', () => {
      clearTimeout(connectTimer);
      if (ws !== socket) return;
      if (!state.room) showLobbyError('Tu navegador bloqueó la conexión en tiempo real. Desactiva VPN/bloqueador de anuncios (Opera) para digigames.cloud.run y reintenta.');
    });

    socket.addEventListener('message', (ev) => {
      if (ws !== socket) return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch (_e) { return; }
      if (msg.type === 'error') {
        if (!state.room) {
          if (String(msg.message || '').includes('No existe la sala')) {
            localStorage.removeItem('catan_last_match');
            refreshRejoinButton();
          }
          showLobbyError(msg.message);
        } else showToast(msg.message);
        return;
      }
      if (msg.type === 'joined') {
        sessionStorage.setItem('catan_room', msg.code);
        sessionStorage.setItem('catan_token', msg.token);
        try {
          localStorage.setItem('catan_room', msg.code);
          localStorage.setItem('catan_token', msg.token);
        } catch (_e) {}
        localStorage.removeItem('catan_last_match');
        refreshRejoinButton();
        const url = new URL(location.href);
        url.searchParams.set('room', msg.code);
        history.replaceState(null, '', url.toString());
        clearLobbyError();
        return;
      }
      if (msg.type === 'state') {
        state.room = msg.room;
        state.youId = msg.youId;
        state.game = msg.game;
        state.timers = msg.timers || null;
        if (msg.timers && msg.timers.serverNow) {
          serverClockOffset = msg.timers.serverNow - Date.now();
        }
        if (msg.room && msg.room.chat.length > lastSeenChatCount) {
          if (!$('right-drawer').classList.contains('drawer-open') && lastSeenChatCount > 0) {
            $('chat-unread-dot').classList.remove('hidden');
          }
          lastSeenChatCount = msg.room.chat.length;
        }
        renderAll();
      }
    });

    socket.addEventListener('close', () => {
      clearTimeout(connectTimer);
      if (ws !== socket) return;
      ws = null;
      if (!state.room) showLobbyError('Se cerró la conexión. Si usas Opera, desactiva VPN/bloqueador para este sitio y reintenta.');
      if (state.room) {
        showToast('Conexión perdida. Reconectando...');
        setTimeout(() => {
          const savedCode = sessionStorage.getItem('catan_room') || localStorage.getItem('catan_room');
          const savedToken = sessionStorage.getItem('catan_token') || localStorage.getItem('catan_token');
          if (savedCode && savedToken) {
            connectWS(() => send({ type: 'join_room', code: savedCode, token: savedToken }));
          }
        }, 1800);
      }
    });
  }

  function send(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function sendAction(action, extra = {}) {
    send({ type: 'action', action, ...extra });
  }

  // --- Live Synchronized Timer Ticker (5s dice + 1:30 turn) ---

  function updateTimersUI() {
    const turnPill = $('turn-timer-pill');
    const diceBadge = $('dice-timer-badge');
    const t = state.timers;
    const g = state.game;

    if (!g || g.phase === 'finished' || !t || !t.enabled) {
      turnPill.classList.add('hidden');
      diceBadge.classList.add('hidden');
      return;
    }

    const now = Date.now() + serverClockOffset;

    if (t.turnDeadline) {
      const remSec = Math.max(0, Math.ceil((t.turnDeadline - now) / 1000));
      const m = Math.floor(remSec / 60);
      const s = String(remSec % 60).padStart(2, '0');
      turnPill.innerHTML = `${UI_ICONS.clock} ${m}:${s}`;
      turnPill.classList.remove('hidden', 'warn', 'danger');
      if (remSec <= 10) turnPill.classList.add('danger');
      else if (remSec <= 25) turnPill.classList.add('warn');
      if (g.currentPlayerId === state.youId && remSec === 15) {
        const warnKey = `${g.turnNumber}_15s`;
        if (document.body.dataset.lastWarnKey !== warnKey) {
          document.body.dataset.lastWarnKey = warnKey;
          playTone(620, 0.08, 'sine', 0.045, 0);
          playTone(520, 0.1, 'sine', 0.045, 0.1);
          haptic(22);
        }
      }
    } else {
      turnPill.classList.add('hidden');
    }

    const isMyRoll = g.currentPlayerId === state.youId && g.phase === 'roll';
    if (isMyRoll && t.diceDeadline) {
      const remDice = Math.max(0, Math.ceil((t.diceDeadline - now) / 1000));
      diceBadge.textContent = `${remDice}s`;
      diceBadge.classList.remove('hidden');
      diceBadge.classList.toggle('urgent', remDice <= 2);
    } else {
      diceBadge.classList.add('hidden');
    }
  }

  setInterval(updateTimersUI, 250);

  // --- Hero Mode Selector & Lobby Events ---

  const HERO_MODE_LABELS = {
    classic: 'Crear Partida · Clásico',
    seafarers: 'Crear Partida · Navegantes',
    knights: 'Crear Partida · Caballeros',
    blind: 'Crear Partida · Islas Ocultas',
    explorers: 'Crear Partida · Corsarios y Rutas',
    traders: 'Crear Partida · Mercaderes y Pesca',
    mega: 'Crear Partida · MEGA CATÁN'
  };

  document.querySelectorAll('[data-hero-mode]').forEach((card) => {
    card.addEventListener('click', () => {
      selectedHeroMode = card.getAttribute('data-hero-mode') || 'classic';
      document.querySelectorAll('[data-hero-mode]').forEach((c) => {
        const active = c === card;
        c.classList.toggle('selected', active);
        c.setAttribute('aria-checked', String(active));
      });
      $('btn-create-room').textContent = HERO_MODE_LABELS[selectedHeroMode] || HERO_MODE_LABELS.classic;
    });
  });

  $('btn-create-room').addEventListener('click', () => {
    clearLobbyError();
    const name = $('player-name').value.trim() || 'Jugador 1';
    const style = localStorage.getItem('catan_style') || 'classic';
    const colorId = localStorage.getItem('catan_color') || null;
    connectWS(() => send({ type: 'create_room', name, mode: selectedHeroMode, style, colorId }));
  });

  $('btn-join-room').addEventListener('click', () => {
    clearLobbyError();
    const name = $('player-name').value.trim() || 'Jugador';
    const style = localStorage.getItem('catan_style') || 'classic';
    const colorId = localStorage.getItem('catan_color') || null;
    const code = $('room-code-input').value.trim().toUpperCase();
    if (code.length < 4) return showLobbyError('Ingresa el código de 4 letras de la sala.');
    connectWS(() => send({ type: 'join_room', code, name, style, colorId }));
  });

  function pushSettingsChange(partial) {
    send({ type: 'update_settings', settings: partial });
  }

  $('set-mode').addEventListener('change', (e) => pushSettingsChange({ mode: e.target.value }));
  $('set-vp').addEventListener('change', (e) => pushSettingsChange({ victoryPoints: Number(e.target.value) }));
  $('set-bot-speed').addEventListener('change', (e) => pushSettingsChange({ botDelayMs: Number(e.target.value) }));
  $('set-seafarers-map').addEventListener('change', (e) => pushSettingsChange({ seafarersMap: e.target.value }));
  $('set-gold-count').addEventListener('change', (e) => pushSettingsChange({ goldCount: Number(e.target.value) }));
  $('set-timers').addEventListener('change', (e) => pushSettingsChange({ timersEnabled: e.target.checked }));
  $('set-friendly-robber').addEventListener('change', (e) => pushSettingsChange({ friendlyRobber: e.target.checked }));

  // --- Smooth Map Zoom & Pan Controller (Buttons, Wheel, Drag & Pinch-to-Zoom) ---
  let boardZoom = 1;
  let boardPanX = 0;
  let boardPanY = 0;
  let panDragging = false;
  let panMoved = false;
  let panStartX = 0;
  let panStartY = 0;
  let panOriginX = 0;
  let panOriginY = 0;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;

  function clampBoardPan() {
    const container = $('board-container');
    if (!container) return;
    if (boardZoom <= 1.01) {
      boardPanX = 0;
      boardPanY = 0;
      return;
    }
    const maxX = (container.clientWidth * (boardZoom - 1)) / 2 + 120;
    const maxY = (container.clientHeight * (boardZoom - 1)) / 2 + 120;
    boardPanX = Math.max(-maxX, Math.min(maxX, boardPanX));
    boardPanY = Math.max(-maxY, Math.min(maxY, boardPanY));
  }

  function applyBoardTransform() {
    clampBoardPan();
    const vp = $('board-viewport');
    const container = $('board-container');
    if (vp) {
      vp.style.transform = `translate3d(${boardPanX}px, ${boardPanY}px, 0) scale(${boardZoom})`;
    }
    if (container) {
      container.classList.toggle('is-zoomed', boardZoom > 1.01);
    }
    const pctBtn = $('btn-zoom-reset');
    if (pctBtn) pctBtn.textContent = `${Math.round(boardZoom * 100)}%`;
  }

  function setBoardZoom(nextZoom) {
    boardZoom = Math.max(0.75, Math.min(3.0, Math.round(nextZoom * 100) / 100));
    applyBoardTransform();
  }

  $('btn-zoom-in').addEventListener('click', () => setBoardZoom(boardZoom + 0.25));
  $('btn-zoom-out').addEventListener('click', () => setBoardZoom(boardZoom - 0.25));
  $('btn-zoom-reset').addEventListener('click', () => {
    boardZoom = 1;
    boardPanX = 0;
    boardPanY = 0;
    applyBoardTransform();
  });

  (function initBoardZoomGestures() {
    const container = $('board-container');
    if (!container) return;

    container.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.16 : -0.16;
      setBoardZoom(boardZoom + delta);
    }, { passive: false });

    container.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.zoom-controls')) return;
      if (boardZoom <= 1.01 || e.button !== 0) return;
      panDragging = true;
      panMoved = false;
      panStartX = e.clientX;
      panStartY = e.clientY;
      panOriginX = boardPanX;
      panOriginY = boardPanY;
      container.classList.add('is-panning');
    });

    window.addEventListener('pointermove', (e) => {
      if (!panDragging) return;
      const dx = e.clientX - panStartX;
      const dy = e.clientY - panStartY;
      if (Math.hypot(dx, dy) > 5) panMoved = true;
      if (panMoved) {
        boardPanX = panOriginX + dx;
        boardPanY = panOriginY + dy;
        applyBoardTransform();
      }
    });

    window.addEventListener('pointerup', () => {
      panDragging = false;
      container.classList.remove('is-panning');
      setTimeout(() => { panMoved = false; }, 0);
    });

    // Swallow accidental SVG click right after a drag-pan gesture
    container.addEventListener('click', (e) => {
      if (panMoved) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    // 2-finger pinch-to-zoom on touch screens
    container.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        panDragging = false;
        pinchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartZoom = boardZoom;
      }
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        setBoardZoom(pinchStartZoom * (dist / pinchStartDist));
      }
    }, { passive: false });
  })();

  $('btn-add-bot').addEventListener('click', () => send({ type: 'add_bot' }));
  $('btn-start-game').addEventListener('click', () => send({ type: 'start_game' }));
  $('btn-restart-game').addEventListener('click', () => {
    $('victory-dialog').close();
    send({ type: 'restart_game' });
  });

  function refreshRejoinButton() {
    const btn = $('btn-rejoin-room');
    const lbl = $('btn-rejoin-label');
    if (!btn) return;
    try {
      const saved = JSON.parse(localStorage.getItem('catan_last_match') || 'null');
      if (saved && saved.code && saved.token) {
        if (lbl) lbl.textContent = `Volver a la partida (${saved.code})`;
        btn.classList.remove('hidden');
        return;
      }
    } catch (_e) { /* ignore */ }
    btn.classList.add('hidden');
  }

  function leaveCurrentRoom() {
    const wasActiveGame = Boolean(state.room && state.game && state.game.phase !== 'finished');
    if (wasActiveGame) {
      const code = state.room.code;
      const token = sessionStorage.getItem('catan_token');
      const me = state.room.players.find((p) => p.id === state.youId);
      if (code && token) {
        localStorage.setItem('catan_last_match', JSON.stringify({
          code,
          token,
          name: (me && me.name) || $('player-name').value.trim() || 'Jugador'
        }));
      }
    } else {
      localStorage.removeItem('catan_last_match');
    }

    send({ type: 'leave_room' });
    sessionStorage.removeItem('catan_room');
    sessionStorage.removeItem('catan_token');
    try {
      localStorage.removeItem('catan_room');
      localStorage.removeItem('catan_token');
    } catch (_e) {}
    const url = new URL(location.href);
    url.searchParams.delete('room');
    history.replaceState(null, '', url.pathname + url.search);

    state.room = null;
    state.youId = null;
    state.game = null;
    state.timers = null;
    buildMode = null;
    boardZoom = 1;
    boardPanX = 0;
    boardPanY = 0;
    applyBoardTransform();
    lastAnimatedRollId = 0;
    lastSeenChatCount = 0;
    victoryShownForTurn = -1;
    wasBlindUnrevealed = false;
    isCounterOfferMode = false;
    moveShipFromEdgeId = null;
    delete document.body.dataset.lastBuildSeq;
    delete document.body.dataset.lastTotalTrades;
    delete document.body.dataset.lastMyTurn;
    delete document.body.dataset.lastWarnKey;

    for (const dlg of document.querySelectorAll('dialog[open]')) {
      dlg.close();
    }
    closeDrawer();
    $('game-view').classList.add('hidden');
    $('waiting-panel').classList.add('hidden');
    $('lobby-view').classList.remove('hidden');
    $('entry-panel').classList.remove('hidden');
    refreshRejoinButton();
    showToast(wasActiveGame ? 'Saliste temporalmente. Puedes volver con el botón amarillo.' : 'Saliste de la sala.');
  }

  const rejoinBtn = $('btn-rejoin-room');
  if (rejoinBtn) {
    rejoinBtn.addEventListener('click', () => {
      clearLobbyError();
      try {
        const saved = JSON.parse(localStorage.getItem('catan_last_match') || 'null');
        if (!saved || !saved.code || !saved.token) {
          refreshRejoinButton();
          return;
        }
        connectWS(() => send({ type: 'join_room', code: saved.code, token: saved.token, name: saved.name || 'Jugador' }));
      } catch (_e) {
        localStorage.removeItem('catan_last_match');
        refreshRejoinButton();
      }
    });
  }
  refreshRejoinButton();

  $('btn-leave-lobby').addEventListener('click', leaveCurrentRoom);
  $('btn-victory-leave').addEventListener('click', leaveCurrentRoom);
  $('btn-leave-game').addEventListener('click', () => {
    if (state.game && state.game.phase !== 'finished') {
      $('leave-dialog').showModal();
    } else {
      leaveCurrentRoom();
    }
  });
  $('btn-confirm-leave').addEventListener('click', leaveCurrentRoom);

  function copyInviteLink() {
    if (!state.room) return;
    const url = `${location.origin}/islas?room=${state.room.code}`;
    navigator.clipboard.writeText(url).then(
      () => showToast(`Enlace copiado: sala ${state.room.code}`),
      () => showToast(`Código de sala: ${state.room.code}`)
    );
  }
  $('btn-copy-link').addEventListener('click', copyInviteLink);
  $('btn-copy-game-link').addEventListener('click', copyInviteLink);

  (function initFromUrl() {
    const params = new URLSearchParams(location.search);
    const urlRoom = (params.get('room') || '').toUpperCase();
    const savedRoom = sessionStorage.getItem('catan_room');
    const savedToken = sessionStorage.getItem('catan_token');

    if (urlRoom) $('room-code-input').value = urlRoom;
    if (savedRoom && savedToken && (!urlRoom || urlRoom === savedRoom)) {
      connectWS(() => send({ type: 'join_room', code: savedRoom, token: savedToken }));
    }
  })();

  // --- Sidebar Tabs & Chat ---

  $('tab-log').addEventListener('click', () => {
    $('tab-log').classList.add('active');
    $('tab-chat').classList.remove('active');
    $('panel-log').classList.remove('hidden');
    $('panel-chat').classList.add('hidden');
  });

  $('tab-chat').addEventListener('click', () => {
    $('tab-chat').classList.add('active');
    $('tab-log').classList.remove('active');
    $('panel-chat').classList.remove('hidden');
    $('panel-log').classList.add('hidden');
  });

  $('chat-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('chat-input');
    const text = input.value.trim();
    if (!text) return;
    send({ type: 'chat', text });
    input.value = '';
  });

  const lobbyChatForm = $('lobby-chat-form');
  if (lobbyChatForm) {
    lobbyChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('lobby-chat-input');
      const text = input.value.trim();
      if (!text) return;
      send({ type: 'chat', text });
      input.value = '';
    });
  }

  // --- Action Dock & Animated Dual-Dice Button ---

  let pendingDiceTarget = null;

  function animateDiceButton(finalD1, finalD2) {
    const btn = $('btn-roll-dice');
    const d1El = $('btn-die-1');
    const d2El = $('btn-die-2');
    if (!btn || !d1El || !d2El) return;

    if (finalD1 && finalD2) {
      pendingDiceTarget = { d1: finalD1, d2: finalD2 };
    }

    // If already mid-roll from user click, just let it finish and land on pendingDiceTarget!
    if (diceBtnRollInterval) return;

    btn.classList.remove('is-rolling');
    void btn.offsetWidth;
    btn.classList.add('is-rolling');

    let ticks = 0;
    diceBtnRollInterval = setInterval(() => {
      ticks++;
      renderDieFace(d1El, Math.floor(Math.random() * 6) + 1);
      renderDieFace(d2El, Math.floor(Math.random() * 6) + 1);
      if (ticks >= 6) {
        clearInterval(diceBtnRollInterval);
        diceBtnRollInterval = null;
        const target = pendingDiceTarget || (state.game && state.game.lastDice);
        pendingDiceTarget = null;
        if (target) {
          renderDieFace(d1El, target.d1);
          renderDieFace(d2El, target.d2);
          const totalEl = $('btn-dice-total');
          if (totalEl) {
            totalEl.textContent = target.total ?? (target.d1 + target.d2);
            totalEl.classList.remove('hidden');
          }
        }
        btn.classList.remove('is-rolling');
      }
    }, 65);
  }

  $('btn-roll-dice').addEventListener('click', () => {
    buildMode = null;
    pendingDiceTarget = null;
    animateDiceButton();
    sendAction('roll_dice');
  });

  $('btn-build-road').addEventListener('click', () => {
    buildMode = buildMode === 'road' ? null : 'road';
    renderGame();
  });

  $('btn-build-ship').addEventListener('click', () => {
    buildMode = buildMode === 'ship' ? null : 'ship';
    renderGame();
  });

  $('btn-build-settlement').addEventListener('click', () => {
    buildMode = buildMode === 'settlement' ? null : 'settlement';
    renderGame();
  });

  $('btn-build-city').addEventListener('click', () => {
    buildMode = buildMode === 'city' ? null : 'city';
    renderGame();
  });

  $('btn-recruit-knight').addEventListener('click', () => {
    buildMode = buildMode === 'recruit_knight' ? null : 'recruit_knight';
    renderGame();
  });

  let moveShipFromEdgeId = null;
  let isCounterOfferMode = false;

  $('btn-move-ship').addEventListener('click', () => {
    if (buildMode === 'move_ship_from' || buildMode === 'move_ship_to') {
      buildMode = null;
      moveShipFromEdgeId = null;
    } else {
      buildMode = 'move_ship_from';
      moveShipFromEdgeId = null;
    }
    renderGame();
  });

  $('btn-activate-knight').addEventListener('click', () => {
    buildMode = buildMode === 'activate_knight' ? null : 'activate_knight';
    renderGame();
  });

  $('btn-upgrade-knight').addEventListener('click', () => {
    buildMode = buildMode === 'upgrade_knight' ? null : 'upgrade_knight';
    renderGame();
  });

  const chaseRobberBtn = $('btn-chase-robber');
  if (chaseRobberBtn) {
    chaseRobberBtn.addEventListener('click', () => {
      buildMode = buildMode === 'chase_robber' ? null : 'chase_robber';
      renderGame();
    });
  }

  $('btn-buy-dev').addEventListener('click', () => {
    buildMode = null;
    sendAction('buy_dev_card');
  });

  $('btn-end-turn').addEventListener('click', () => {
    buildMode = null;
    haptic(14);
    sendAction('end_turn');
  });

  // --- Visual Card-Based Trade Dialog (Zero Dropdowns) ---

  let bankGiveSelected = null;
  let bankReceiveSelected = null;

  $('btn-open-trade').addEventListener('click', () => {
    isCounterOfferMode = false;
    buildMode = null;
    p2pGive = emptyRes();
    p2pWant = emptyRes();
    bankGiveSelected = null;
    bankReceiveSelected = null;
    // Default to Player-to-Player tab
    $('trade-tab-player').classList.add('active');
    $('trade-tab-bank').classList.remove('active');
    $('trade-player-panel').classList.remove('hidden');
    $('trade-bank-panel').classList.add('hidden');
    renderTradeModal();
    $('trade-dialog').showModal();
  });

  $('trade-dialog').addEventListener('close', () => {
    isCounterOfferMode = false;
  });

  $('trade-tab-bank').addEventListener('click', () => {
    $('trade-tab-bank').classList.add('active');
    $('trade-tab-player').classList.remove('active');
    $('trade-bank-panel').classList.remove('hidden');
    $('trade-player-panel').classList.add('hidden');
    renderTradeModal();
  });

  $('trade-tab-player').addEventListener('click', () => {
    $('trade-tab-player').classList.add('active');
    $('trade-tab-bank').classList.remove('active');
    $('trade-player-panel').classList.remove('hidden');
    $('trade-bank-panel').classList.add('hidden');
    renderTradeModal();
  });

  $('btn-clear-p2p').addEventListener('click', () => {
    p2pGive = emptyRes();
    p2pWant = emptyRes();
    renderTradeModal();
  });

  function renderTradeTray(container, mapObj) {
    container.innerHTML = '';
    let total = 0;
    for (const r of RESOURCES) {
      for (let i = 0; i < (mapObj[r] || 0); i++) {
        total++;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `trade-chip-card card-${r}`;
        chip.title = `Quitar 1 ${RES_META[r].label}`;
        chip.innerHTML = RES_META[r].svg;
        chip.addEventListener('click', () => {
          mapObj[r] = Math.max(0, mapObj[r] - 1);
          renderTradeModal();
        });
        container.appendChild(chip);
      }
    }
    if (total === 0) {
      container.innerHTML = '<span class="tray-empty-hint">Vacío</span>';
    }
    return total;
  }

  function renderTradeModal() {
    const g = state.game;
    if (!g) return;
    const me = g.players.find((p) => p.id === state.youId);

    // 1. Player-to-Player Trays & Visual Card Pickers
    const giveTotal = renderTradeTray($('p2p-give-tray'), p2pGive);
    const wantTotal = renderTradeTray($('p2p-want-tray'), p2pWant);
    const usedTrades = g.tradeOffersThisTurn || 0;
    const maxTrades = g.maxTradesPerTurn || 3;
    const leftTrades = Math.max(0, maxTrades - usedTrades);
    const sendBtn = $('btn-send-trade-offer');
    if (isCounterOfferMode) {
      sendBtn.textContent = 'Enviar contraoferta';
      sendBtn.disabled = !(giveTotal > 0 && wantTotal > 0);
    } else if (leftTrades === 0) {
      sendBtn.textContent = `Límite alcanzado (${usedTrades}/${maxTrades})`;
      sendBtn.disabled = true;
    } else {
      sendBtn.textContent = `Enviar oferta (${leftTrades}/${maxTrades} rest.)`;
      sendBtn.disabled = !(giveTotal > 0 && wantTotal > 0);
    }

    const givePicker = $('p2p-give-picker');
    givePicker.innerHTML = '';
    for (const r of RESOURCES) {
      const remaining = (me.resources[r] || 0) - (p2pGive[r] || 0);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r}`;
      btn.disabled = remaining <= 0;
      btn.innerHTML = `
        ${RES_META[r].svg}
        <span class="pick-lbl">${RES_META[r].label}</span>
        <span class="trade-avail-pill">${remaining}</span>
      `;
      btn.addEventListener('click', () => {
        if (remaining > 0) {
          p2pGive[r]++;
          renderTradeModal();
        }
      });
      givePicker.appendChild(btn);
    }

    const wantPicker = $('p2p-want-picker');
    wantPicker.innerHTML = '';
    for (const r of RESOURCES) {
      const bankRem = g.bankSupply ? g.bankSupply[r] : 0;
      const othersHold = Math.max(0, 19 - bankRem - (me.resources[r] || 0));
      if (p2pWant[r] > othersHold) p2pWant[r] = othersHold;
      const canAskMore = othersHold > 0 && p2pWant[r] < Math.min(9, othersHold);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r}`;
      btn.disabled = !canAskMore;
      btn.title = othersHold === 0
        ? `Banca llena (19/19) — nadie más tiene ${RES_META[r].label}`
        : `En manos rivales: ${othersHold} · Banca: ${bankRem}/19`;
      btn.innerHTML = `
        ${RES_META[r].svg}
        <span class="pick-lbl">${RES_META[r].label}</span>
        <span class="trade-avail-pill">${othersHold}</span>
      `;
      btn.addEventListener('click', () => {
        if (canAskMore) {
          p2pWant[r]++;
          renderTradeModal();
        }
      });
      wantPicker.appendChild(btn);
    }

    // 2. Bank / Port Visual Card Pickers
    const bankGivePicker = $('bank-give-picker');
    bankGivePicker.innerHTML = '';
    for (const r of RESOURCES) {
      const rate = g.bankRates[r] || 4;
      const have = me.resources[r] || 0;
      const canAfford = have >= rate;
      if (bankGiveSelected === r && !canAfford) bankGiveSelected = null;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r} ${bankGiveSelected === r ? 'selected' : ''}`;
      btn.disabled = !canAfford;
      btn.innerHTML = `
        <span class="trade-rate-pill">${rate}:1</span>
        ${RES_META[r].svg}
        <span class="pick-lbl">${RES_META[r].label}</span>
        <span class="trade-avail-pill">${have}</span>
      `;
      btn.addEventListener('click', () => {
        bankGiveSelected = r;
        if (bankReceiveSelected === r) bankReceiveSelected = null;
        renderTradeModal();
      });
      bankGivePicker.appendChild(btn);
    }

    const bankRecPicker = $('bank-receive-picker');
    bankRecPicker.innerHTML = '';
    for (const r of RESOURCES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `trade-pick-card card-${r} ${bankReceiveSelected === r ? 'selected' : ''}`;
      btn.disabled = bankGiveSelected === r;
      btn.innerHTML = `
        ${RES_META[r].svg}
        <span class="pick-lbl">${RES_META[r].label}</span>
      `;
      btn.addEventListener('click', () => {
        bankReceiveSelected = r;
        renderTradeModal();
      });
      bankRecPicker.appendChild(btn);
    }

    const summaryEl = $('bank-trade-summary');
    const validBank = Boolean(bankGiveSelected && bankReceiveSelected && bankGiveSelected !== bankReceiveSelected);
    $('btn-confirm-bank-trade').disabled = !validBank;
    if (validBank) {
      const rate = g.bankRates[bankGiveSelected] || 4;
      summaryEl.innerHTML = `<span class="ico-inline">Entregas <strong>${rate}</strong> <span class="cost-svg-pip">${RES_META[bankGiveSelected].svg}</span> ${RES_META[bankGiveSelected].label} ➔ Recibes <strong>1</strong> <span class="cost-svg-pip">${RES_META[bankReceiveSelected].svg}</span> ${RES_META[bankReceiveSelected].label}</span>`;
    } else {
      summaryEl.textContent = 'Toca una carta que puedas entregar y luego la carta que deseas recibir.';
    }
  }

  function renderStepperList(container, mapObj, maxFn, onChange) {
    container.innerHTML = '';
    for (const r of RESOURCES) {
      const row = document.createElement('div');
      row.className = 'stepper-row';
      row.innerHTML = `
        <span class="ico-inline"><span class="cost-svg-pip">${RES_META[r].svg}</span> ${RES_META[r].label}</span>
        <div class="stepper-btns">
          <button type="button" data-dir="-1">−</button>
          <strong>${mapObj[r]}</strong>
          <button type="button" data-dir="1">+</button>
        </div>
      `;
      row.querySelectorAll('button').forEach((btn) => {
        btn.addEventListener('click', () => {
          const dir = Number(btn.dataset.dir);
          const next = mapObj[r] + dir;
          if (next < 0 || next > maxFn(r)) return;
          mapObj[r] = next;
          renderStepperList(container, mapObj, maxFn, onChange);
          if (onChange) onChange();
        });
      });
      container.appendChild(row);
    }
  }

  $('btn-confirm-bank-trade').addEventListener('click', () => {
    if (!bankGiveSelected || !bankReceiveSelected) return;
    sendAction('bank_trade', { give: bankGiveSelected, receive: bankReceiveSelected });
    $('trade-dialog').close();
  });

  $('btn-send-trade-offer').addEventListener('click', () => {
    if (isCounterOfferMode) {
      sendAction('counter_trade', { give: p2pGive, want: p2pWant });
      isCounterOfferMode = false;
    } else {
      sendAction('propose_trade', { give: p2pGive, want: p2pWant });
    }
    $('trade-dialog').close();
  });

  // --- Development Cards (Rendered Directly in Hand + Modal Picker for Year of Plenty / Monopoly) ---

  function renderDevDialog() {
    const g = state.game;
    const me = g.players.find((p) => p.id === state.youId);
    const list = $('dev-cards-list');
    const picker = $('dev-extra-picker');
    picker.classList.add('hidden');
    picker.innerHTML = '';
    list.innerHTML = '';

    if (!me.devCards || me.devCards.length === 0) {
      list.innerHTML = '<p class="helper-text">Aún no tienes cartas de desarrollo.</p>';
      return;
    }

    const isMyTurn = g.currentPlayerId === state.youId;
    for (const card of me.devCards) {
      const meta = DEV_META[card.type];
      const canPlay =
        isMyTurn &&
        !g.playedDevCardThisTurn &&
        card.type !== 'vp' &&
        card.boughtTurn < g.turnNumber &&
        (g.phase === 'main' || (g.phase === 'roll' && card.type === 'knight'));

      const row = document.createElement('div');
      row.className = 'dev-card-row';
      row.innerHTML = `
        <div>
          <strong>${meta.name}</strong>
          <div class="helper-text">${meta.desc}</div>
        </div>
      `;
      if (card.type !== 'vp') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-primary btn-sm';
        btn.textContent = card.boughtTurn === g.turnNumber ? 'Próx. turno' : 'Jugar';
        btn.disabled = !canPlay;
        btn.addEventListener('click', () => handlePlayDevCard(card));
        row.appendChild(btn);
      }
      list.appendChild(row);
    }
  }

  function handlePlayDevCard(card) {
    if (card.type === 'knight' || card.type === 'road_building') {
      sendAction('play_dev_card', { cardId: card.id });
      $('dev-dialog').close();
      return;
    }

    const picker = $('dev-extra-picker');
    picker.classList.remove('hidden');
    const resOptions = RESOURCES.map((r) => `<option value="${r}">${RES_META[r].icon} ${RES_META[r].label}</option>`).join('');

    if (card.type === 'year_of_plenty') {
      picker.innerHTML = `
        <strong>Elige 2 recursos gratis:</strong>
        <div style="display:flex;gap:8px;">
          <select id="yop-r1">${resOptions}</select>
          <select id="yop-r2">${resOptions}</select>
        </div>
        <button id="btn-confirm-yop" type="button" class="btn btn-primary btn-sm">Confirmar</button>
      `;
      $('btn-confirm-yop').addEventListener('click', () => {
        sendAction('play_dev_card', {
          cardId: card.id,
          payload: { res1: $('yop-r1').value, res2: $('yop-r2').value }
        });
        $('dev-dialog').close();
      });
    } else if (card.type === 'monopoly') {
      picker.innerHTML = `
        <strong>Elige el recurso a monopolizar:</strong>
        <select id="mono-res">${resOptions}</select>
        <button id="btn-confirm-mono" type="button" class="btn btn-primary btn-sm">Confirmar Monopolio</button>
      `;
      $('btn-confirm-mono').addEventListener('click', () => {
        sendAction('play_dev_card', {
          cardId: card.id,
          payload: { resource: $('mono-res').value }
        });
        $('dev-dialog').close();
      });
    }
  }

  $('btn-confirm-discard').addEventListener('click', () => {
    sendAction('discard', { cards: discardSelection });
    $('discard-dialog').close();
  });

  $('btn-clear-gold').addEventListener('click', () => {
    goldPicks = [];
    updateGoldDialogUI();
  });

  $('btn-confirm-gold').addEventListener('click', () => {
    sendAction('pick_gold', { resources: goldPicks });
    goldPicks = [];
    $('gold-dialog').close();
  });

  function updateGoldDialogUI() {
    const need = state.game?.pendingGoldPicks?.[state.youId] || 0;
    $('gold-required-count').textContent = need;
    $('gold-chosen-list').textContent = goldPicks.length
      ? goldPicks.map((r) => `${RES_META[r].icon} ${RES_META[r].label}`).join(', ')
      : '—';
    $('btn-confirm-gold').disabled = goldPicks.length !== need;
  }

  // --- One-Shot Roll & Resource Gain Animations (Never Replayed on Re-Render) ---

  function triggerRollAnimations(prod) {
    animateDiceButton(prod.dice.d1, prod.dice.d2);
    if (prod.dice.total === 7) {
      playSound('robber');
      haptic([40, 30, 60]);
    } else {
      playSound('dice');
      haptic(18);
    }

    const events = prod.events || [];
    recentMyGains = {};
    for (const ev of events) {
      if (ev.playerId === state.youId && RESOURCES.includes(ev.resource)) {
        recentMyGains[ev.resource] = (recentMyGains[ev.resource] || 0) + ev.amount;
      }
    }

    // Spawn one-shot hex halos & floating gain badges in the independent FX SVG overlay
    const fxSvg = $('catan-fx-overlay');
    const g = state.game;
    if (fxSvg && g) {
      fxSvg.setAttribute('viewBox', g.isMega ? '-425 -320 850 640' : (g.isSeafarers ? '-395 -255 790 510' : '-325 -300 650 600'));
      fxSvg.innerHTML = '';

      for (const hid of (prod.hexIds || [])) {
        const hex = g.hexes[hid];
        if (!hex) continue;
        const pts = hex.vertices.map((vid) => `${g.vertices[vid].x},${g.vertices[vid].y}`).join(' ');
        fxSvg.appendChild(svgEl('polygon', { points: pts, class: 'fx-hex-halo' }));
      }

      const offsetByVertex = {};
      for (const ev of events) {
        const v = g.vertices[ev.vertexId];
        if (!v) continue;
        const idx = offsetByVertex[ev.vertexId] || 0;
        offsetByVertex[ev.vertexId] = idx + 1;

        const px = v.x;
        const py = v.y - 20 - idx * 23;
        const popGrp = svgEl('g', { class: 'svg-gain-pop' });
        popGrp.appendChild(svgEl('rect', {
          x: px - 36, y: py - 11, width: 72, height: 21, rx: 10.5,
          fill: '#0b192b', stroke: ev.playerColor, 'stroke-width': 2
        }));
        const label = svgEl('text', {
          x: px, y: py,
          'text-anchor': 'middle', 'dominant-baseline': 'central',
          fill: '#fef3c7', 'font-size': '11', 'font-weight': '800'
        });
        label.textContent = `+${ev.amount}${RES_META[ev.resource].icon} ${ev.playerName.slice(0, 6)}`;
        popGrp.appendChild(label);
        fxSvg.appendChild(popGrp);
      }
    }

    const banner = $('production-banner');
    if (prod.dice.total === 7) {
      banner.innerHTML = `<span class="prod-chip ico-inline" style="background:rgba(225,29,72,0.34);color:#fecdd3;border-color:rgba(251,113,133,0.55);">${UI_ICONS.dice} 7 · ${UI_ICONS.barbarian} ¡El Ladrón entra en acción!</span>`;
      playRobberSevenFX(g && g.isSeafarers);
    } else if (events.length === 0) {
      banner.innerHTML = `<span class="prod-chip ico-inline">${UI_ICONS.dice} ${prod.dice.total} · Nadie recibe recursos</span>`;
    } else {
      const byPlayer = new Map();
      for (const ev of events) {
        if (!byPlayer.has(ev.playerId)) {
          byPlayer.set(ev.playerId, { name: ev.playerName, color: ev.playerColor, gains: {} });
        }
        const entry = byPlayer.get(ev.playerId);
        entry.gains[ev.resource] = (entry.gains[ev.resource] || 0) + ev.amount;
      }
      const chips = [...byPlayer.values()].map((p) => {
        const resStr = Object.entries(p.gains)
          .map(([r, n]) => `<span class="ico-inline">+${n}<span class="cost-svg-pip">${RES_META[r].svg || ''}</span></span>`)
          .join(' ');
        return `<span class="prod-chip ico-inline"><span class="color-dot" style="background:${p.color}"></span>${escapeHtml(p.name)} ${resStr}</span>`;
      });
      banner.innerHTML = `<span class="prod-chip ico-inline" style="background:rgba(245,158,11,0.28);color:#fde68a;">${UI_ICONS.dice} ${prod.dice.total}</span>${chips.join('')}`;
    }
    banner.classList.remove('hidden');

    clearTimeout(productionTimer);
    productionTimer = setTimeout(() => {
      if (fxSvg) fxSvg.innerHTML = '';
      banner.classList.add('hidden');
    }, 2600);
  }

  let robberFxTimer = null;
  function playRobberSevenFX(isSeafarers) {
    const boardContainer = $('board-container');
    if (!boardContainer) return;
    const old = boardContainer.querySelector('.robber-seven-fx');
    if (old) old.remove();

    const fx = document.createElement('div');
    fx.className = 'robber-seven-fx';
    fx.setAttribute('aria-hidden', 'true');
    fx.innerHTML = `
      <div class="robber-seven-card">
        <div class="robber-seven-badge">
          <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
            <circle cx="32" cy="18" r="11" fill="#0f172a" stroke="#fb7185" stroke-width="2.6"/>
            <path d="M22 16 Q32 10 42 16" fill="none" stroke="#fda4af" stroke-width="2.2" stroke-linecap="round"/>
            <circle cx="28" cy="19" r="1.8" fill="#fef08a"/>
            <circle cx="36" cy="19" r="1.8" fill="#fef08a"/>
            <path d="M16 54 C16 37 22 30 32 30 C42 30 48 37 48 54 Z" fill="#0f172a" stroke="#fb7185" stroke-width="2.6" stroke-linejoin="round"/>
            <path d="M24 34 L32 42 L40 34" fill="none" stroke="#fda4af" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span class="robber-seven-num display-font">7</span>
        </div>
        <div class="robber-seven-title display-font">${isSeafarers ? '¡Ladrón o Pirata!' : '¡El Ladrón!'}</div>
      </div>
    `;
    boardContainer.appendChild(fx);
    boardContainer.classList.remove('board-robber-shake');
    void boardContainer.offsetWidth;
    boardContainer.classList.add('board-robber-shake');

    clearTimeout(robberFxTimer);
    robberFxTimer = setTimeout(() => {
      fx.remove();
      boardContainer.classList.remove('board-robber-shake');
    }, 2200);
  }

  // --- Visual Fanned Card Deck Helpers ---

  function renderMiniFan(count, backClass) {
    if (count <= 0) {
      return `<span class="mini-fan"><span class="mini-card-empty"></span></span><span class="mini-count-pill">0</span>`;
    }
    const visible = Math.min(count, 5);
    let cardsHtml = '';
    for (let i = 0; i < visible; i++) {
      const rot = (i - (visible - 1) / 2) * 5;
      cardsHtml += `<span class="mini-card-back ${backClass}" style="transform:rotate(${rot}deg)"></span>`;
    }
    return `<span class="mini-fan">${cardsHtml}</span><span class="mini-count-pill">${count}</span>`;
  }

  function renderMyCardHand(resources, me = null, g = null, isMyTurn = false) {
    const container = $('my-card-hand');
    container.innerHTML = '';

    for (const r of RESOURCES) {
      const count = resources[r] || 0;
      const meta = RES_META[r];
      const gained = recentMyGains[r] || 0;

      const stack = document.createElement('div');
      stack.className = `card-stack ${count === 0 ? 'empty' : ''} ${gained > 0 ? 'card-gained' : ''}`;
      stack.title = `${meta.label}: ${count}`;

      const backLayers = Math.min(Math.max(count - 1, 0), 4);
      for (let i = backLayers; i >= 1; i--) {
        const layer = document.createElement('div');
        layer.className = `card-layer card-${r}`;
        const offsetX = -i * 2.5;
        const offsetY = -i * 2.2;
        const rot = -i * 2.4;
        layer.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rot}deg)`;
        layer.style.filter = `brightness(${1 - i * 0.1})`;
        stack.appendChild(layer);
      }

      const face = document.createElement('div');
      face.className = `card-face card-${r}`;
      face.innerHTML = `${meta.svg}<span class="card-label">${meta.label}</span>`;
      stack.appendChild(face);

      const badge = document.createElement('span');
      badge.className = 'card-count-badge';
      badge.textContent = count;
      stack.appendChild(badge);

      if (gained > 0) {
        const pop = document.createElement('span');
        pop.className = 'card-gain-float';
        pop.textContent = `+${gained}`;
        stack.appendChild(pop);
      }

      container.appendChild(stack);
    }

    // Cities & Knights / Mega: render Papel (Ciencia), Tela (Comercio) y Moneda (Política) as matching card stacks
    if (g && g.isKnights && me) {
      const divider = document.createElement('div');
      divider.className = 'hand-comm-divider';
      divider.setAttribute('aria-hidden', 'true');
      container.appendChild(divider);

      const hasMyCity = g.vertices.some((v) => v.building && v.building.playerId === state.youId && v.building.type === 'city');
      const commodities = [
        { key: 'paper', label: 'Papel', track: 'Ciencia', icon: UI_ICONS.paper, source: 'Bosque (Ciudad)' },
        { key: 'cloth', label: 'Tela', track: 'Comercio', icon: UI_ICONS.cloth, source: 'Pasto (Ciudad)' },
        { key: 'coin', label: 'Moneda', track: 'Política', icon: UI_ICONS.coin, source: 'Montaña (Ciudad)' }
      ];

      for (const cm of commodities) {
        const count = (me.commodities && me.commodities[cm.key]) || 0;
        const lvl = (me.improvements && me.improvements[cm.key]) || 0;
        const nextCost = lvl + 1;
        const isMetro = g.metropolisOwners && g.metropolisOwners[cm.key] === state.youId;
        const canUpgrade = Boolean(isMyTurn && g.phase === 'main' && hasMyCity && lvl < 5 && count >= nextCost);

        const stack = document.createElement('div');
        stack.className = `card-stack card-comm-stack ${count === 0 ? 'empty' : ''} ${canUpgrade ? 'card-can-upgrade' : ''} ${isMetro ? 'card-metro' : ''}`;
        stack.title = canUpgrade
          ? `Toca para mejorar ${cm.track} a Nv.${lvl + 1} (cuesta ${nextCost} ${cm.label})`
          : `${cm.label} (${cm.track} Nv.${lvl}/5) · Sale de ${cm.source} · Nv.4 otorga Metrópolis (+2 PV)`;

        const backLayers = Math.min(Math.max(count - 1, 0), 4);
        for (let i = backLayers; i >= 1; i--) {
          const layer = document.createElement('div');
          layer.className = `card-layer card-${cm.key}`;
          const offsetX = -i * 2.5;
          const offsetY = -i * 2.2;
          const rot = -i * 2.4;
          layer.style.transform = `translate(${offsetX}px, ${offsetY}px) rotate(${rot}deg)`;
          layer.style.filter = `brightness(${1 - i * 0.1})`;
          stack.appendChild(layer);
        }

        const face = document.createElement('div');
        face.className = `card-face card-${cm.key}`;
        face.innerHTML = `${cm.icon}<span class="card-label">${cm.label}</span>`;
        stack.appendChild(face);

        const lvlBadge = document.createElement('span');
        lvlBadge.className = `card-lvl-badge ${canUpgrade ? 'ready' : ''}`;
        lvlBadge.innerHTML = isMetro ? `👑${lvl}` : `N${lvl}`;
        stack.appendChild(lvlBadge);

        const badge = document.createElement('span');
        badge.className = 'card-count-badge';
        badge.textContent = count;
        stack.appendChild(badge);

        stack.addEventListener('click', () => {
          if (canUpgrade) {
            sendAction('upgrade_city_track', { commodity: cm.key });
          } else {
            const needMsg = lvl >= 5
              ? `${cm.track} ya está al nivel máximo (5).`
              : (!hasMyCity ? 'Necesitas al menos 1 Ciudad.' : `Necesitas ${nextCost} de ${cm.label} en tu turno para subir a Nv.${lvl + 1}.`);
            showToast(`${cm.label} (${cm.track} Nv.${lvl}/5): sale de ${cm.source}. En Nv.4 da Metrópolis (+2 PV). ${needMsg}`);
          }
        });

        container.appendChild(stack);
      }
    }

    // Consume gains immediately so subsequent clicks/renders NEVER replay the bounce or +N float
    recentMyGains = {};
  }

  function renderDieFace(container, value) {
    const pipCoords = {
      1: [[14, 14]],
      2: [[8, 8], [20, 20]],
      3: [[8, 8], [14, 14], [20, 20]],
      4: [[8, 8], [20, 8], [8, 20], [20, 20]],
      5: [[8, 8], [20, 8], [14, 14], [8, 20], [20, 20]],
      6: [[8, 7], [20, 7], [8, 14], [20, 14], [8, 21], [20, 21]]
    };
    const dots = (pipCoords[value] || pipCoords[1])
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="2.8" fill="${value === 1 ? '#dc2626' : '#0f172a'}"/>`)
      .join('');
    container.innerHTML = `<svg viewBox="0 0 28 28" width="26" height="26">${dots}</svg>`;
  }

  // --- Master Render ---

  function renderAll() {
    try { renderAllInner(); } catch (err) {
      console.error('renderAll failed', err);
      try {
        sessionStorage.removeItem('catan_room'); sessionStorage.removeItem('catan_token');
        localStorage.removeItem('catan_room'); localStorage.removeItem('catan_token');
      } catch (_e) {}
      state.room = null; state.game = null;
      const lv = $('lobby-view'), gv = $('game-view');
      if (lv) lv.classList.remove('hidden');
      if (gv) gv.classList.add('hidden');
      const ep = $('entry-panel'), wp = $('waiting-panel');
      if (ep) ep.classList.remove('hidden');
      if (wp) wp.classList.add('hidden');
      showLobbyError('Error al cargar la partida. Crea o une a una sala de nuevo.');
    }
  }

  function renderAllInner() {
    if (!state.room) return;
    if (!state.room.started) {
      $('lobby-view').classList.remove('hidden');
      $('game-view').classList.add('hidden');
      renderLobby();
    } else {
      $('lobby-view').classList.add('hidden');
      $('game-view').classList.remove('hidden');
      renderGame();
    }
    updateTimersUI();
  }

  function renderLobby() {
    $('entry-panel').classList.add('hidden');
    $('waiting-panel').classList.remove('hidden');
    $('lobby-room-code').textContent = state.room.code;
    $('seat-count').textContent = state.room.players.length;

    const amHost = state.room.hostId === state.youId;
    const s = state.room.settings || {};

    // Sync settings controls (host editable, guests read-only)
    $('set-mode').value = s.mode || 'classic';
    $('set-vp').value = String(s.victoryPoints || 10);
    $('set-bot-speed').value = String(s.botDelayMs || 2000);
    $('set-seafarers-map').value = s.seafarersMap || 'random';
    $('set-gold-count').value = String(s.goldCount || 3);
    $('set-timers').checked = Boolean(s.timersEnabled);
    $('set-friendly-robber').checked = Boolean(s.friendlyRobber);

    const isSf = ['seafarers', 'explorers', 'mega'].includes(s.mode || 'classic');
    $('seafarers-map-field').classList.toggle('hidden', !isSf);
    $('seafarers-gold-field').classList.toggle('hidden', !isSf);

    for (const id of ['set-mode', 'set-vp', 'set-bot-speed', 'set-seafarers-map', 'set-gold-count', 'set-timers', 'set-friendly-robber']) {
      $(id).disabled = !amHost;
    }

    const meLobby = state.room.players.find((p) => p.id === state.youId);
    if (meLobby) {
      renderColorPicker($('lobby-color-picker'), meLobby.color.id, state.room.players);
      renderStylePicker($('lobby-style-picker'), meLobby.style || 'classic', meLobby.color.hex);
    }

    const list = $('lobby-player-list');
    list.innerHTML = '';

    for (const p of state.room.players) {
      const styleObj = BUILDING_STYLES.find((st) => st.id === p.style) || BUILDING_STYLES[0];
      const li = document.createElement('li');
      li.className = 'player-seat';
      li.innerHTML = `
        <div class="seat-left">
          <span class="color-dot" style="background:${p.color.hex}"></span>
          <span class="seat-style-mini" title="Estilo ${styleObj.name}">${renderBuildingPreviewSVG(styleObj.id, 'settlement', p.color.hex, 20)}</span>
          <strong>${escapeHtml(p.name)}</strong>
          <span class="badge">${styleObj.name}</span>
          ${p.isHost ? '<span class="badge badge-host">Anfitrión</span>' : ''}
          ${p.isBot ? '<span class="badge">Bot IA</span>' : ''}
          ${p.id === state.youId ? '<span class="badge">Tú</span>' : ''}
        </div>
      `;
      if (amHost && p.isBot) {
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'btn btn-ghost btn-sm';
        rm.textContent = 'Quitar';
        rm.addEventListener('click', () => send({ type: 'remove_bot', botId: p.id }));
        li.appendChild(rm);
      }
      list.appendChild(li);
    }

    for (let empty = state.room.players.length; empty < 4; empty++) {
      const li = document.createElement('li');
      li.className = 'player-seat empty-seat';
      li.innerHTML = `<div class="seat-left"><span>Asiento ${empty + 1} · Esperando colono...</span></div>`;
      list.appendChild(li);
    }

    if (amHost) {
      $('host-controls').classList.remove('hidden');
      $('guest-wait-msg').classList.add('hidden');
      $('btn-add-bot').disabled = state.room.players.length >= 4;
      $('btn-start-game').disabled = state.room.players.length < 3;
    } else {
      $('host-controls').classList.add('hidden');
      $('guest-wait-msg').classList.remove('hidden');
    }

    const lobbyChatList = $('lobby-chat-list');
    if (lobbyChatList) {
      const messages = state.room.chat || [];
      const prevCount = Number(lobbyChatList.dataset.count || 0);
      const nearBottom = lobbyChatList.scrollHeight - lobbyChatList.scrollTop - lobbyChatList.clientHeight < 48;
      if (messages.length === 0) {
        if (lobbyChatList.dataset.count !== '0') {
          lobbyChatList.innerHTML = '<li class="lobby-chat-empty">Aún no hay mensajes. ¡Saluda a la mesa!</li>';
          lobbyChatList.dataset.count = '0';
        }
      } else {
        const html = messages
          .map((m) => {
            const senderPlayer = state.room.players.find((p) => p.id === m.senderId);
            const col = m.senderColor || (senderPlayer && senderPlayer.color && senderPlayer.color.hex) || '#fbbf24';
            return `<li class="chat-item"><span class="chat-sender" style="color:${col}"><span class="chat-sender-dot" style="background:${col}"></span>${escapeHtml(m.sender)}:</span>${escapeHtml(m.text)}</li>`;
          })
          .join('');
        if (lobbyChatList.dataset.lastHtml !== html) {
          lobbyChatList.innerHTML = html;
          lobbyChatList.dataset.lastHtml = html;
          lobbyChatList.dataset.count = String(messages.length);
          if (messages.length > prevCount && (prevCount === 0 || nearBottom)) {
            lobbyChatList.scrollTop = lobbyChatList.scrollHeight;
          }
        }
      }
    }
  }

  function renderGame() {
    const g = state.game;
    if (!g) return;
    const me = g.players.find((p) => p.id === state.youId);
    const current = g.players.find((p) => p.id === g.currentPlayerId);
    const isMyTurn = g.currentPlayerId === state.youId;

    if (!isMyTurn || g.phase !== 'main') {
      buildMode = null;
    }

    // Refresh live style & color dialog if open
    const styleDlg = $('style-dialog');
    if (styleDlg && styleDlg.open && me) {
      renderColorPicker($('game-color-picker'), me.color.id, g.players);
      renderStylePicker($('game-style-picker'), me.style || 'classic', me.color.hex);
    }

    // Detect Islas Ocultas grand reveal transition (unrevealed -> revealed)
    if (g.isBlind && !g.boardRevealed) {
      wasBlindUnrevealed = true;
    } else if (g.isBlind && g.boardRevealed && wasBlindUnrevealed) {
      wasBlindUnrevealed = false;
      showToast('¡La niebla se disipa! Mapa y números revelados.');
      const fxSvg = $('catan-fx-overlay');
      if (fxSvg) {
        fxSvg.setAttribute('viewBox', '-325 -300 650 600');
        fxSvg.innerHTML = '';
        for (const hex of g.hexes) {
          const pts = hex.vertices.map((vid) => `${g.vertices[vid].x},${g.vertices[vid].y}`).join(' ');
          fxSvg.appendChild(svgEl('polygon', { points: pts, class: 'fx-hex-halo' }));
        }
        setTimeout(() => { fxSvg.innerHTML = ''; }, 2200);
      }
    }

    if (g.lastProduction && g.lastProduction.rollId > lastAnimatedRollId) {
      lastAnimatedRollId = g.lastProduction.rollId;
      triggerRollAnimations(g.lastProduction);
    }

    const brandByMode = {
      mega: `${UI_ICONS.mega} Gran Archipiélago`,
      explorers: `${UI_ICONS.compass} Explorers`,
      traders: `${UI_ICONS.wagon} Traders`,
      knights: `${UI_ICONS.knight} Caballeros`,
      seafarers: `${UI_ICONS.ship} Navegantes`,
      blind: `${UI_ICONS.blind} Islas Ocultas`,
      classic: `${UI_ICONS.island} Islas de Comercio`
    };
    $('hud-brand').innerHTML = brandByMode[g.mode] || brandByMode.classic;
    $('hud-room-code').textContent = state.room.code;
    $('hud-turn-banner').innerHTML = isMyTurn ? `${UI_ICONS.star} ¡Tu turno!` : `Turno: ${escapeHtml(current.name)}`;
    $('scoreboard-title').textContent = `Colonos · Meta ${g.victoryTarget} PV`;
    $('award-road-label').innerHTML = g.isSeafarers ? `${UI_ICONS.ship} Ruta Más Larga` : `${UI_ICONS.road} Camino Más Largo`;
    {
      const pp = $('phase-prompt');
      const txt = getPhasePrompt(g, isMyTurn, current);
      pp.textContent = txt;
      pp.classList.toggle('phase-wait', !isMyTurn);
      pp.classList.toggle('hidden-empty', !txt);
    }

    // Toggle expansion-specific controls
    $('btn-build-ship').classList.toggle('hidden', !g.isSeafarers);
    $('btn-move-ship').classList.toggle('hidden', !g.isSeafarers);
    $('btn-recruit-knight').classList.toggle('hidden', !g.isKnights);
    $('btn-activate-knight').classList.toggle('hidden', !g.isKnights);
    $('btn-upgrade-knight').classList.toggle('hidden', !g.isKnights);
    const chaseBtnToggle = $('btn-chase-robber');
    if (chaseBtnToggle) chaseBtnToggle.classList.toggle('hidden', !g.isKnights);
    const mapBarbWidget = $('map-barbarian-widget');
    if (mapBarbWidget) mapBarbWidget.classList.toggle('hidden', !g.isKnights);
    $('award-harbor').classList.toggle('hidden', !g.isTraders);

    // Render Corsarios y Rutas / Mercaderes y Pesca / Mega HUD Bar
    const expBar = $('expansion-hud-bar');
    if (g.isExplorers || g.isTraders) {
      expBar.classList.remove('hidden');
      expBar.innerHTML = '';
      const canAct = isMyTurn && g.phase === 'main';

      if (g.isExplorers) {
        const goldPill = document.createElement('span');
        goldPill.className = 'exp-pill';
        goldPill.title = 'Monedas de Oro ganadas explorando o asaltando guaridas';
        goldPill.innerHTML = `${UI_ICONS.coin} Oro: <strong>${me.goldCoins || 0}</strong>`;
        expBar.appendChild(goldPill);

        const buyGoldBtn = document.createElement('button');
        buyGoldBtn.type = 'button';
        buyGoldBtn.className = 'exp-btn';
        buyGoldBtn.disabled = !(canAct && (me.goldCoins || 0) >= 2);
        buyGoldBtn.innerHTML = `${UI_ICONS.coin} 2 Oro ➔ Recurso`;
        buyGoldBtn.addEventListener('click', () => {
          openExpansionResPicker('Comprar con 2 Oro', 'Gasta 2 Monedas de Oro y elige cualquier recurso:', (res) => {
            sendAction('buy_gold_resource', { resource: res });
          });
        });
        expBar.appendChild(buyGoldBtn);
      }

      if (g.isTraders) {
        const fishCount = me.fish || 0;
        const fishPill = document.createElement('span');
        fishPill.className = 'exp-pill';
        fishPill.title = 'Peces pescados en tus poblados costeros';
        fishPill.innerHTML = `${UI_ICONS.fish} Peces: <strong>${fishCount}</strong>`;
        expBar.appendChild(fishPill);

        const fishActions = [
          { cost: 2, label: '2: Quitar Ladrón', onClick: () => sendAction('spend_fish', { cost: 2 }) },
          {
            cost: 3,
            label: '3: Recurso',
            onClick: () => openExpansionResPicker('Mercado de Peces (3 Peces)', 'Elige 1 recurso gratis:', (res) => {
              sendAction('spend_fish', { cost: 3, payload: { resource: res } });
            })
          },
          { cost: 4, label: '4: Camino', onClick: () => sendAction('spend_fish', { cost: 4 }) },
          { cost: 5, label: '5: Carta', onClick: () => sendAction('spend_fish', { cost: 5 }) }
        ];
        for (const fa of fishActions) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'exp-btn';
          btn.disabled = !(canAct && fishCount >= fa.cost && (fa.cost !== 5 || g.devDeckCount > 0));
          btn.textContent = fa.label;
          btn.addEventListener('click', fa.onClick);
          expBar.appendChild(btn);
        }

        const delivBtn = document.createElement('button');
        delivBtn.type = 'button';
        delivBtn.className = 'exp-btn';
        const contract = me.deliveryContract || {};
        const doneDeliv = (me.deliveries || 0) >= 3;
        delivBtn.disabled = !(canAct && !doneDeliv && hasRes(me.resources, contract));
        delivBtn.title = doneDeliv ? 'Completaste las 3 caravanas (+3 PV)' : 'Entrega los recursos del contrato para ganar +1 PV';
        delivBtn.innerHTML = doneDeliv
          ? `${UI_ICONS.wagon} Caravana 3/3`
          : `${UI_ICONS.wagon} Caravana (${me.deliveries || 0}/3): ${miniCostIcons(contract)}`;
        delivBtn.addEventListener('click', () => sendAction('complete_delivery'));
        expBar.appendChild(delivBtn);
      }
    } else {
      expBar.classList.add('hidden');
    }

    if (g.isKnights) {
      const mapBarb = $('map-barbarian-widget');
      if (mapBarb) {
        const pos = Math.max(0, Math.min(7, Number(g.barbarianPos) || 0));
        let totalCities = 0;
        let activeStrength = 0;
        for (const v of g.vertices) {
          if (v.building && v.building.type === 'city') totalCities++;
          if (v.knight && v.knight.active) activeStrength += (v.knight.level || 1);
        }
        const isSafe = activeStrength >= totalCities;

        // 8 nautical stepping stones (0..6 sea spaces, 7 = island fortress) curving into the island
        const pts = [
          [16, 44], [36, 36], [58, 42], [80, 32],
          [102, 38], [124, 28], [146, 34], [172, 26]
        ];
        const pathD = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p[0]} ${p[1]}`).join(' ');
        const nodesSvg = pts.map(([x, y], idx) => {
          if (idx === 7) {
            return `<g transform="translate(${x},${y})">
              <circle r="11" fill="${pos >= 7 ? '#b91c1c' : '#1e3a5f'}" stroke="#fbbf24" stroke-width="1.6"/>
              <path d="M-5 4V-3H-2V-1H2V-3H5V4Z" fill="#fde68a"/>
            </g>`;
          }
          const passed = idx < pos;
          const active = idx === pos;
          return `<circle cx="${x}" cy="${y}" r="${active ? 6.5 : 4.5}" fill="${passed ? 'rgba(239,68,68,0.55)' : 'rgba(14,116,144,0.75)'}" stroke="${active ? '#fde047' : 'rgba(186,230,253,0.7)'}" stroke-width="${active ? 1.8 : 1.1}"/>`;
        }).join('');
        const [sx, sy] = pts[pos];

        mapBarb.classList.toggle('is-danger-near', pos >= 5);
        mapBarb.innerHTML = `
          <svg class="map-barb-svg" viewBox="0 0 192 58" aria-hidden="true">
            <path d="${pathD}" fill="none" stroke="rgba(186,230,253,0.45)" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/>
            ${nodesSvg}
            <g class="map-barb-ship" transform="translate(${sx - 12},${sy - 18})">
              <path d="M12 2v10" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/>
              <path d="M12 3c4 1.6 5.5 4.2 5.5 7.5H12V3z" fill="#dc2626" stroke="#7f1d1d" stroke-width="0.9"/>
              <path d="M12 4.5l-4 5h4v-5z" fill="#1e293b"/>
              <path d="M3 12h18l-2.6 4.5a1.5 1.5 0 0 1-1.3.8H6.9a1.5 1.5 0 0 1-1.3-.8L3 12z" fill="#92400e" stroke="#451a03" stroke-width="1"/>
            </g>
          </svg>
          <div class="map-barb-meta">
            <span class="map-barb-step">Bárbaros ${pos}/7</span>
            <span class="map-barb-str ${isSafe ? 'safe' : 'danger'}" title="Caballeros activos vs Ciudades">⚔️${activeStrength} / 🏰${totalCities}</span>
          </div>
        `;
      }
    }

    // Single Unified Dice Button (wiggles when it's YOUR turn to roll)
    const isMyRoll = isMyTurn && g.phase === 'roll';
    $('btn-roll-dice').classList.toggle('dice-my-turn', isMyRoll);

    const btnTotalEl = $('btn-dice-total');
    const evDieEl = $('btn-die-event');
    if (evDieEl) {
      evDieEl.classList.toggle('hidden', !g.isKnights);
      if (g.isKnights) {
        const evFace = (g.lastDice && g.lastDice.eventDie) || 'barbarian';
        const evIcon = {
          barbarian: UI_ICONS.barbarian,
          paper: UI_ICONS.paper,
          cloth: UI_ICONS.cloth,
          coin: UI_ICONS.coin
        }[evFace] || UI_ICONS.barbarian;
        evDieEl.innerHTML = evIcon;
        evDieEl.dataset.face = evFace;
      }
    }
    if (g.lastDice) {
      if (!diceBtnRollInterval) {
        renderDieFace($('btn-die-1'), g.lastDice.d1);
        renderDieFace($('btn-die-2'), g.lastDice.d2);
        btnTotalEl.textContent = g.lastDice.total;
        btnTotalEl.classList.remove('hidden');
      }
    } else {
      btnTotalEl.classList.add('hidden');
      if (!diceBtnRollInterval) {
        renderDieFace($('btn-die-1'), 5);
        renderDieFace($('btn-die-2'), 2);
      }
    }

    // Scoreboard + Mobile Strip
    const sb = $('scoreboard');
    const mobileStrip = $('mobile-players-strip');
    sb.innerHTML = '';
    mobileStrip.innerHTML = '';

    for (const p of g.players) {
      const vpText = p.totalVP !== null && p.totalVP !== p.publicVP
        ? `${p.publicVP}(+${p.totalVP - p.publicVP}) PV`
        : `${p.publicVP} PV`;

      const isRoadLeader = g.longestRoadOwner === p.id;
      const roadLen = p.roadLength || 0;
      const roadIco = g.isSeafarers ? UI_ICONS.ship : UI_ICONS.road;

      const card = document.createElement('div');
      card.className = `player-card ${p.id === g.currentPlayerId ? 'active-turn' : ''}`;
      card.innerHTML = `
        <div class="player-card-top">
          <div class="player-name-wrap">
            <span class="color-dot" style="background:${p.color.hex}"></span>
            <span>${escapeHtml(p.name)}${p.id === state.youId ? ' (Tú)' : ''}</span>
          </div>
          <span class="vp-badge">${vpText}</span>
        </div>
        <div class="player-decks-row">
          <span class="mini-fan-group" title="Cartas de recurso">${renderMiniFan(p.resourceCount, 'res-back')}</span>
          <span class="mini-fan-group" title="Cartas de desarrollo">${renderMiniFan(p.devCardCount, 'dev-back')}</span>
          <span class="mini-fan-group ${isRoadLeader ? 'is-road-leader' : ''}" title="${g.isSeafarers ? 'Ruta continua (caminos + barcos)' : 'Caminos seguidos'}${isRoadLeader ? ' · ¡Líder (+2 PV)!' : ' (meta 5+)'}">${roadIco} <strong>${roadLen}</strong></span>
          <span class="mini-fan-group" title="Caballeros">${UI_ICONS.sword} <strong>${p.knightsPlayed}</strong></span>
          ${g.isSeafarers && p.discoveredIslands > 0 ? `<span class="mini-fan-group" title="Islas descubiertas">${UI_ICONS.island}<strong>+${p.discoveredIslands}</strong></span>` : ''}
          ${g.isKnights && p.defenderVP > 0 ? `<span class="mini-fan-group" title="Defensor de las Islas">${UI_ICONS.knight}<strong>+${p.defenderVP}</strong></span>` : ''}
          ${g.isExplorers ? `<span class="mini-fan-group" title="Monedas de Oro">${UI_ICONS.coin}<strong>${p.goldCoins || 0}</strong></span>` : ''}
          ${g.isTraders ? `<span class="mini-fan-group" title="Peces">${UI_ICONS.fish}<strong>${p.fish || 0}</strong></span>` : ''}
        </div>
      `;
      sb.appendChild(card);

      const pill = document.createElement('div');
      pill.className = `mobile-player-pill ${p.id === g.currentPlayerId ? 'active-turn' : ''}`;
      pill.innerHTML = `
        <span class="color-dot" style="background:${p.color.hex}"></span>
        <span>${escapeHtml(p.name)}</span>
        <span class="vp-mini">${vpText}</span>
        <span class="road-mini ${isRoadLeader ? 'is-road-leader' : ''}" title="Caminos seguidos">${roadIco}${roadLen}</span>
        ${renderMiniFan(p.resourceCount, 'res-back')}
      `;
      mobileStrip.appendChild(pill);
    }

    const lrOwner = g.players.find((p) => p.id === g.longestRoadOwner);
    $('award-road-owner').textContent = lrOwner ? `${lrOwner.name} (${g.longestRoadLength})` : 'Nadie (5+)';
    const laOwner = g.players.find((p) => p.id === g.largestArmyOwner);
    $('award-army-owner').textContent = laOwner ? `${laOwner.name} (${g.largestArmySize})` : 'Nadie (3+)';
    const hbOwner = g.players.find((p) => p.id === g.harbormasterOwner);
    $('award-harbor-owner').textContent = hbOwner ? `${hbOwner.name} (${g.harbormasterPoints})` : 'Nadie (3+)';

    renderMyCardHand(me.resources, me, g, isMyTurn);
    renderMyDevHand(me, g, isMyTurn);
    $('dev-deck-count').textContent = g.devDeckCount;

    const piecesEl = $('my-pieces-left');
    if (piecesEl) {
      const rLeft = me.roadsLeft ?? 0;
      const sLeft = me.settlementsLeft ?? 0;
      const cLeft = me.citiesLeft ?? 0;
      const shLeft = me.shipsLeft ?? 0;
      piecesEl.innerHTML = [
        `<span class="piece-left-pill ${rLeft === 0 ? 'is-empty' : ''}" title="Caminos restantes">${UI_ICONS.road}<span>${rLeft}</span></span>`,
        `<span class="piece-left-pill ${sLeft === 0 ? 'is-empty' : ''}" title="Poblados restantes">${UI_ICONS.settlement}<span>${sLeft}</span></span>`,
        `<span class="piece-left-pill ${cLeft === 0 ? 'is-empty' : ''}" title="Ciudades restantes">${UI_ICONS.city}<span>${cLeft}</span></span>`,
        g.isSeafarers ? `<span class="piece-left-pill ${shLeft === 0 ? 'is-empty' : ''}" title="Barcos restantes">${UI_ICONS.ship}<span>${shLeft}</span></span>` : ''
      ].join('');
    }

    if (g.lastBuildHighlight && g.lastBuildHighlight.seq !== Number(document.body.dataset.lastBuildSeq || 0)) {
      if (document.body.dataset.lastBuildSeq) {
        playSound('build');
        if (g.lastBuildHighlight.playerId === state.youId) haptic(16);
      }
      document.body.dataset.lastBuildSeq = String(g.lastBuildHighlight.seq);
    }

    const totalTradesDone = g.players.reduce((s, p) => s + ((p.stats && p.stats.tradesCompleted) || 0), 0);
    if (document.body.dataset.lastTotalTrades !== undefined && totalTradesDone > Number(document.body.dataset.lastTotalTrades)) {
      playSound('trade');
      haptic(18);
    }
    document.body.dataset.lastTotalTrades = String(totalTradesDone);

    const prevTurnKey = document.body.dataset.lastMyTurn;
    const curTurnKey = `${g.turnNumber}_${isMyTurn ? 1 : 0}`;
    if (prevTurnKey && prevTurnKey !== curTurnKey && isMyTurn && g.phase === 'roll') {
      playSound('turn');
      haptic([25, 20, 25]);
    }
    document.body.dataset.lastMyTurn = curTurnKey;

    $('btn-roll-dice').disabled = !isMyRoll;
    $('btn-build-road').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.road) && g.validActions.roads.length > 0);
    $('btn-build-ship').disabled = !(isMyTurn && g.isSeafarers && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.ship) && g.validActions.ships.length > 0);
    $('btn-move-ship').disabled = !(isMyTurn && g.isSeafarers && g.phase === 'main' && (g.validActions.movableShips || []).length > 0 && g.validActions.ships.length > 0);
    $('btn-build-settlement').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.settlement) && g.validActions.settlements.length > 0);
    $('btn-build-city').disabled = !(isMyTurn && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.city) && g.validActions.cities.length > 0);
    $('btn-recruit-knight').disabled = !(isMyTurn && g.isKnights && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.knight) && (g.validActions.knightSpots || []).length > 0);
    $('btn-activate-knight').disabled = !(isMyTurn && g.isKnights && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.activateKnight) && (g.validActions.activateKnights || []).length > 0);
    $('btn-upgrade-knight').disabled = !(isMyTurn && g.isKnights && g.phase === 'main' && hasRes(me.resources, BUILD_COSTS.knight) && (g.validActions.upgradeKnights || []).length > 0);
    const chaseBtn = $('btn-chase-robber');
    if (chaseBtn) {
      chaseBtn.disabled = !(isMyTurn && g.isKnights && g.phase === 'main' && (g.validActions.chaseRobberKnights || []).length > 0);
      chaseBtn.classList.toggle('active-mode', buildMode === 'chase_robber');
    }
    $('btn-buy-dev').disabled = !(isMyTurn && g.phase === 'main' && g.devDeckCount > 0 && hasRes(me.resources, BUILD_COSTS.devCard));
    $('btn-open-trade').disabled = !(isMyTurn && g.phase === 'main');
    $('btn-end-turn').disabled = !(isMyTurn && g.phase === 'main');

    $('btn-build-road').classList.toggle('active-mode', buildMode === 'road');
    $('btn-build-ship').classList.toggle('active-mode', buildMode === 'ship');
    $('btn-move-ship').classList.toggle('active-mode', buildMode === 'move_ship_from' || buildMode === 'move_ship_to');
    $('btn-build-settlement').classList.toggle('active-mode', buildMode === 'settlement');
    $('btn-build-city').classList.toggle('active-mode', buildMode === 'city');
    $('btn-recruit-knight').classList.toggle('active-mode', buildMode === 'recruit_knight');
    $('btn-activate-knight').classList.toggle('active-mode', buildMode === 'activate_knight');
    $('btn-upgrade-knight').classList.toggle('active-mode', buildMode === 'upgrade_knight');

    renderTradeBanner(g, me);

    const logList = $('game-log-list');
    if (logList) {
      const logHtml = g.logs.map((l) => `<li class="log-item log-${l.type}">${escapeHtml(l.text)}</li>`).join('');
      const prevLogCount = Number(logList.dataset.count || 0);
      const logNearBottom = logList.scrollHeight - logList.scrollTop - logList.clientHeight < 48;
      if (logList.dataset.lastHtml !== logHtml) {
        logList.innerHTML = logHtml;
        logList.dataset.lastHtml = logHtml;
        logList.dataset.count = String(g.logs.length);
        if (prevLogCount === 0 || logNearBottom) logList.scrollTop = logList.scrollHeight;
      }
    }

    const chatList = $('chat-list');
    if (chatList) {
      const messages = (state.room && state.room.chat) || [];
      const prevCount = Number(chatList.dataset.count || 0);
      const nearBottom = chatList.scrollHeight - chatList.scrollTop - chatList.clientHeight < 48;
      const chatHtml = messages
        .map((m) => {
          const senderPlayer = g.players.find((p) => p.id === m.senderId);
          const col = m.senderColor || (senderPlayer && senderPlayer.color && senderPlayer.color.hex) || '#fbbf24';
          return `<li class="chat-item"><span class="chat-sender" style="color:${col}"><span class="chat-sender-dot" style="background:${col}"></span>${escapeHtml(m.sender)}:</span>${escapeHtml(m.text)}</li>`;
        })
        .join('');
      if (chatList.dataset.lastHtml !== chatHtml) {
        chatList.innerHTML = chatHtml;
        chatList.dataset.lastHtml = chatHtml;
        chatList.dataset.count = String(messages.length);
        if (messages.length > prevCount && (prevCount === 0 || nearBottom)) {
          chatList.scrollTop = chatList.scrollHeight;
        }
      }
    }

    renderBoardSVG(g, isMyTurn);
    handleForcedModals(g, me, isMyTurn);
    const statsDlg = $('stats-dialog');
    if (statsDlg && statsDlg.open) renderDiceStatsModal();
  }

  function getPhasePrompt(g, isMyTurn, current) {
    if (g.phase === 'finished') {
      const winner = g.players.find((p) => p.id === g.winnerId);
      return `¡${winner ? winner.name : 'Alguien'} ha ganado la partida!`;
    }
    if (g.phase === 'discard') {
      return g.pendingDiscards[state.youId]
        ? `¡Salió 7! Debes descartar ${g.pendingDiscards[state.youId]} cartas.`
        : 'Esperando a que los jugadores descarten cartas...';
    }
    if (g.phase === 'gold_pick') {
      return g.pendingGoldPicks[state.youId]
        ? `¡Río de Oro! Elige ${g.pendingGoldPicks[state.youId]} recurso(s) libre(s).`
        : 'Esperando elección de Río de Oro...';
    }
    if (!isMyTurn) return `Esperando a ${current.name}...`;

    switch (g.phase) {
      case 'setup_settlement': return 'Toca una intersección dorada para tu poblado inicial';
      case 'setup_road': return 'Toca una arista dorada para tu camino inicial';
      case 'roll': return '¡Toca los dados para tirar!';
      case 'move_robber': return g.isSeafarers
        ? 'Toca tierra para mover al Ladrón o mar para mover al Pirata'
        : 'Toca un hexágono para mover al ladrón';
      case 'steal': return 'Elige a qué jugador robar 1 carta';
      case 'road_building': return `Coloca ${g.roadBuildingRemaining} camino(s)/barco(s) gratis`;
      case 'main':
        if (buildMode === 'road') return 'Toca una arista dorada en tierra para construir camino';
        if (buildMode === 'ship') return 'Toca una arista dorada en el mar para construir barco';
        if (buildMode === 'move_ship_from') return 'Paso 1/2: Toca uno de tus barcos abiertos (resaltado) para moverlo';
        if (buildMode === 'move_ship_to') return 'Paso 2/2: Toca una arista azul de mar donde reubicar el barco';
        if (buildMode === 'settlement') return 'Toca un vértice dorado para construir poblado';
        if (buildMode === 'city') return 'Toca uno de tus poblados para mejorarlo a ciudad';
        if (buildMode === 'recruit_knight') return 'Toca un vértice dorado conectado a tu camino para reclutar un Caballero';
        if (buildMode === 'activate_knight') return 'Toca uno de tus Caballeros inactivos para activarlo con 1 Trigo';
        if (buildMode === 'upgrade_knight') return 'Toca uno de tus Caballeros (Nv 1 o 2) para subirlo de nivel (1 Oveja + 1 Piedra)';
        if (buildMode === 'chase_robber') return 'Toca tu Caballero activo junto al Ladrón para expulsarlo (se desactivará)';
        return 'Construye, comercia o termina tu turno';
      default: return '';
    }
  }

  function renderMyDevHand(me, g, isMyTurn) {
    const container = $('my-dev-hand');
    container.innerHTML = '';
    const cards = me.devCards || [];
    if (cards.length === 0) {
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');

    const shortMeta = {
      knight: { ico: UI_ICONS.knight, lbl: 'Caballero' },
      vp: { ico: UI_ICONS.star, lbl: '+1 PV' },
      road_building: { ico: UI_ICONS.road, lbl: '2 Caminos' },
      year_of_plenty: { ico: RES_META.wheat.svg, lbl: 'Abundancia' },
      monopoly: { ico: UI_ICONS.coin, lbl: 'Monopolio' }
    };

    for (const card of cards) {
      const m = shortMeta[card.type] || { ico: UI_ICONS.card, lbl: card.type };
      const isNew = card.boughtTurn === g.turnNumber;
      const canPlay =
        isMyTurn &&
        !g.playedDevCardThisTurn &&
        card.type !== 'vp' &&
        !isNew &&
        (g.phase === 'main' || (g.phase === 'roll' && card.type === 'knight'));

      const el = document.createElement('button');
      el.type = 'button';
      el.className = `dev-hand-card ${card.type === 'vp' ? 'dev-vp' : ''} ${canPlay ? 'playable' : 'locked'}`;
      el.title = `${DEV_META[card.type].name} — ${DEV_META[card.type].desc}`;
      el.innerHTML = `
        <span class="dev-card-ico">${m.ico}</span>
        <span class="dev-card-lbl">${m.lbl}</span>
        ${card.type === 'vp' ? '<span class="dev-card-tag">PV</span>' : (isNew ? '<span class="dev-card-tag">Próx.</span>' : '')}
      `;

      if (canPlay) {
        el.addEventListener('click', () => {
          if (card.type === 'knight' || card.type === 'road_building') {
            sendAction('play_dev_card', { cardId: card.id });
          } else {
            renderDevDialog();
            handlePlayDevCard(card);
            $('dev-dialog').showModal();
          }
        });
      }
      container.appendChild(el);
    }
  }

  function renderInlineMiniCards(resMap) {
    let html = '<span class="banner-cards-inline">';
    for (const r of RESOURCES) {
      for (let i = 0; i < (resMap[r] || 0); i++) {
        html += `<span class="banner-mini-card card-${r}" title="${RES_META[r].label}">${RES_META[r].svg}</span>`;
      }
    }
    return html + '</span>';
  }

  let lastPromptedTradeId = null;

  function playTradeChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const freqs = [587.33, 880]; // D5 -> A5 gentle chime
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + idx * 0.09);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
        gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.09);
        osc.stop(now + idx * 0.09 + 0.25);
      });
    } catch (_e) { /* audio optional */ }
  }

  function renderIncomingBigCards(container, resMap) {
    container.innerHTML = '';
    for (const r of RESOURCES) {
      const count = resMap[r] || 0;
      for (let i = 0; i < count; i++) {
        const chip = document.createElement('div');
        chip.className = `incoming-card-chip card-${r}`;
        chip.innerHTML = `${RES_META[r].svg}<span>${RES_META[r].label}</span>`;
        container.appendChild(chip);
      }
    }
  }

  function openIncomingTradeModal(g, me) {
    const t = g.activeTrade;
    if (!t) return;
    const proposer = g.players.find((p) => p.id === t.fromId);
    const canAccept = hasRes(me.resources, t.want);

    $('incoming-trade-proposer').innerHTML = `
      <span class="color-dot" style="background:${proposer.color.hex}"></span>
      <strong style="color:${proposer.color.hex}">${escapeHtml(proposer.name)}</strong>
      <span>${t.isCounterOffer ? 'te envía una contraoferta:' : 'te propone un intercambio:'}</span>
    `;
    renderIncomingBigCards($('incoming-give-cards'), t.give);
    renderIncomingBigCards($('incoming-want-cards'), t.want);

    const myHandEl = $('incoming-my-hand');
    if (myHandEl) {
      myHandEl.innerHTML = RESOURCES.map((r) => {
        const count = me.resources[r] || 0;
        const needed = (t.want[r] || 0) > 0;
        return `<span class="incoming-hand-chip ${count === 0 ? 'is-zero' : ''} ${needed ? 'is-needed' : ''}" title="${RES_META[r].label}: ${count}">${RES_META[r].svg}<span>${count}</span></span>`;
      }).join('');
    }

    const hintEl = $('incoming-trade-hint');
    if (!canAccept) {
      const missing = RESOURCES
        .filter((r) => (t.want[r] || 0) > (me.resources[r] || 0))
        .map((r) => `${(t.want[r] || 0) - (me.resources[r] || 0)} ${RES_META[r].label}`)
        .join(', ');
      hintEl.textContent = `No tienes suficientes recursos (te falta: ${missing}).`;
      hintEl.classList.remove('hidden');
    } else {
      hintEl.classList.add('hidden');
    }

    $('btn-incoming-accept').disabled = !canAccept;
    const counterBtn = $('btn-incoming-counter');
    if (counterBtn) {
      const canCounter = !t.isCounterOffer && g.currentPlayerId !== state.youId;
      counterBtn.classList.toggle('hidden', !canCounter);
    }
    const dlg = $('incoming-trade-dialog');
    if (!dlg.open) {
      dlg.setAttribute('tabindex', '-1');
      dlg.showModal();
      dlg.focus({ preventScroll: true });
    }
  }

  let tradeAcceptReadyAt = 0;

  $('btn-incoming-accept').addEventListener('click', (e) => {
    if (e && e.detail === 0) return; // Never accept via accidental Space/Enter key
    if (Date.now() < tradeAcceptReadyAt) return; // Anti-misclick cooldown on brand-new offer
    const t = state.game && state.game.activeTrade;
    if (!t) return;
    sendAction('respond_trade', { tradeId: t.id, accept: true });
    $('incoming-trade-dialog').close();
  });

  $('btn-incoming-counter').addEventListener('click', () => {
    const t = state.game && state.game.activeTrade;
    if (!t) return;
    $('incoming-trade-dialog').close();
    isCounterOfferMode = true;
    p2pGive = emptyRes();
    p2pWant = emptyRes();
    $('trade-tab-player').click();
    renderTradeModal();
    $('trade-dialog').showModal();
  });

  $('btn-incoming-decline').addEventListener('click', () => {
    const t = state.game && state.game.activeTrade;
    if (!t) return;
    sendAction('respond_trade', { tradeId: t.id, accept: false });
    $('incoming-trade-dialog').close();
  });

  function renderTradeBanner(g, me) {
    const banner = $('trade-offer-banner');
    const dlg = $('incoming-trade-dialog');

    if (!g.activeTrade) {
      banner.classList.add('hidden');
      banner.classList.remove('trade-needs-action');
      if (dlg && dlg.open) dlg.close();
      lastPromptedTradeId = null;
      return;
    }

    const t = g.activeTrade;
    const isProposer = t.fromId === state.youId;
    const myResp = t.responses[state.youId];
    const isIncomingPending = !isProposer && myResp === 'pending';
    const hasAccepters = isProposer && Object.values(t.responses).includes('accepted');

    banner.classList.remove('hidden');
    banner.classList.toggle('trade-needs-action', isIncomingPending || hasAccepters);

    const proposer = g.players.find((p) => p.id === t.fromId);
    $('trade-offer-text').innerHTML = `
      <span class="color-dot" style="display:inline-block;vertical-align:middle;background:${proposer.color.hex}"></span>
      <strong style="color:${proposer.color.hex}">${escapeHtml(proposer.name)}</strong> ${t.isCounterOffer ? 'contraoferta' : 'ofrece'} ${renderInlineMiniCards(t.give)} por ${renderInlineMiniCards(t.want)}
    `;
    const actions = $('trade-offer-actions');
    actions.innerHTML = '';

    if (isProposer) {
      if (dlg && dlg.open) dlg.close();
      const statusWrap = document.createElement('span');
      statusWrap.className = 'trade-status-pills';
      for (const p of g.players) {
        if (p.id === state.youId) continue;
        const st = t.responses[p.id] || 'pending';
        if (st === 'accepted') {
          const chooseBtn = document.createElement('button');
          chooseBtn.type = 'button';
          chooseBtn.className = 'btn btn-primary btn-sm btn-choose-partner';
          chooseBtn.title = `Cerrar intercambio con ${p.name}`;
          chooseBtn.innerHTML = `<span class="color-dot" style="background:${p.color.hex}"></span> Cerrar con ${escapeHtml(p.name)}`;
          chooseBtn.addEventListener('click', () => sendAction('confirm_trade', { tradeId: t.id, partnerId: p.id }));
          statusWrap.appendChild(chooseBtn);
        } else {
          const pill = document.createElement('span');
          pill.className = `trade-status-pill ${st === 'declined' ? 'declined' : ''}`;
          pill.textContent = `${p.name}: ${st === 'declined' ? 'Rechazó' : 'Esperando...'}`;
          statusWrap.appendChild(pill);
        }
      }
      actions.appendChild(statusWrap);

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-secondary btn-sm';
      cancelBtn.textContent = 'Cancelar';
      cancelBtn.addEventListener('click', () => sendAction('cancel_trade'));
      actions.appendChild(cancelBtn);
    } else if (isIncomingPending) {
      const canAccept = hasRes(me.resources, t.want);

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'btn btn-ghost btn-sm';
      openBtn.textContent = 'Ver oferta';
      openBtn.addEventListener('click', () => openIncomingTradeModal(g, me));
      actions.appendChild(openBtn);

      const acc = document.createElement('button');
      acc.type = 'button';
      acc.className = 'btn btn-primary btn-sm btn-accept-trade';
      acc.textContent = 'Aceptar';
      acc.disabled = !canAccept;
      acc.addEventListener('click', (e) => {
        if (e && e.detail === 0) return; // Never accept via accidental Space/Enter key
        if (Date.now() < tradeAcceptReadyAt) return; // Anti-misclick cooldown on brand-new offer
        sendAction('respond_trade', { tradeId: t.id, accept: true });
      });

      const dec = document.createElement('button');
      dec.type = 'button';
      dec.className = 'btn btn-danger btn-sm';
      dec.textContent = 'Rechazar';
      dec.addEventListener('click', () => sendAction('respond_trade', { tradeId: t.id, accept: false }));

      actions.appendChild(acc);
      actions.appendChild(dec);

      // Notify with chime + pulsing banner + 15s timer (never auto-pop modal over clicks/typing)
      if (lastPromptedTradeId !== t.id) {
        lastPromptedTradeId = t.id;
        tradeAcceptReadyAt = Date.now() + 750;
        playTradeChime();
      } else if (dlg && dlg.open) {
        openIncomingTradeModal(g, me);
      }
    } else if (myResp === 'accepted') {
      if (dlg && dlg.open) dlg.close();
      actions.innerHTML = `<span class="badge badge-accepted">Aceptaste · Esperando a ${escapeHtml(proposer.name)}</span>`;
    } else {
      if (dlg && dlg.open) dlg.close();
      actions.innerHTML = '<span class="badge">Rechazada</span>';
    }
  }

  function handleForcedModals(g, me, isMyTurn) {
    // 1. Discard modal (only shows resources the player actually owns)
    const discDlg = $('discard-dialog');
    const needDiscard = g.phase === 'discard' ? g.pendingDiscards[state.youId] : 0;
    if (needDiscard > 0) {
      if (!discDlg.open) {
        discardSelection = emptyRes();
        $('discard-required-count').textContent = needDiscard;
        $('discard-target-count').textContent = needDiscard;

        const renderDiscardControls = () => {
          const container = $('discard-controls');
          container.innerHTML = '';
          const sum = RESOURCES.reduce((s, r) => s + (discardSelection[r] || 0), 0);
          $('discard-selected-count').textContent = sum;
          $('btn-confirm-discard').disabled = sum !== needDiscard;

          const owned = RESOURCES.filter((r) => (me.resources[r] || 0) > 0);
          for (const r of owned) {
            const have = me.resources[r] || 0;
            const sel = discardSelection[r] || 0;
            const canAdd = sel < have && sum < needDiscard;

            const card = document.createElement('div');
            card.className = `discard-card card-${r} ${sel > 0 ? 'has-selected' : ''}`;
            card.innerHTML = `
              <button type="button" class="discard-card-main" ${canAdd ? '' : 'disabled'} title="Toca para descartar 1 ${RES_META[r].label}">
                <span class="discard-have-pill">Tienes ${have}</span>
                ${RES_META[r].svg}
                <span class="discard-lbl">${RES_META[r].label}</span>
              </button>
              <div class="discard-card-stepper">
                <button type="button" class="discard-step-btn" data-op="minus" ${sel === 0 ? 'disabled' : ''} aria-label="Quitar ${RES_META[r].label}">−</button>
                <strong class="discard-step-val">${sel}</strong>
                <button type="button" class="discard-step-btn" data-op="plus" ${canAdd ? '' : 'disabled'} aria-label="Descartar ${RES_META[r].label}">+</button>
              </div>
            `;

            const mainBtn = card.querySelector('.discard-card-main');
            mainBtn.addEventListener('click', () => {
              if (discardSelection[r] < have && RESOURCES.reduce((s, k) => s + (discardSelection[k] || 0), 0) < needDiscard) {
                discardSelection[r]++;
                renderDiscardControls();
              }
            });
            card.querySelector('[data-op="minus"]').addEventListener('click', () => {
              if (discardSelection[r] > 0) {
                discardSelection[r]--;
                renderDiscardControls();
              }
            });
            card.querySelector('[data-op="plus"]').addEventListener('click', () => {
              if (discardSelection[r] < have && RESOURCES.reduce((s, k) => s + (discardSelection[k] || 0), 0) < needDiscard) {
                discardSelection[r]++;
                renderDiscardControls();
              }
            });
            container.appendChild(card);
          }
        };

        renderDiscardControls();
        discDlg.showModal();
      }
    } else if (discDlg.open) {
      discDlg.close();
    }

    // 2. Gold River picker modal (Alta Mar)
    const goldDlg = $('gold-dialog');
    const needGold = g.phase === 'gold_pick' ? g.pendingGoldPicks[state.youId] : 0;
    if (needGold > 0) {
      if (!goldDlg.open) {
        goldPicks = [];
        const wrap = $('gold-picker-buttons');
        wrap.innerHTML = '';
        for (const r of RESOURCES) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gold-res-btn';
          btn.innerHTML = `${RES_META[r].svg}<span>${RES_META[r].label}</span>`;
          btn.addEventListener('click', () => {
            if (goldPicks.length < needGold) {
              goldPicks.push(r);
              updateGoldDialogUI();
            }
          });
          wrap.appendChild(btn);
        }
        updateGoldDialogUI();
        goldDlg.showModal();
      }
    } else if (goldDlg.open) {
      goldDlg.close();
    }

    // 3. Steal modal
    const stealDlg = $('steal-dialog');
    if (isMyTurn && g.phase === 'steal' && g.stealCandidates.length > 0) {
      const wrap = $('steal-targets');
      wrap.innerHTML = '';
      for (const tid of g.stealCandidates) {
        const target = g.players.find((p) => p.id === tid);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-secondary';
        btn.innerHTML = `<span class="color-dot" style="background:${target.color.hex}"></span> Robar a ${escapeHtml(target.name)} (${target.resourceCount} cartas)`;
        btn.addEventListener('click', () => {
          sendAction('steal', { targetId: tid });
          stealDlg.close();
        });
        wrap.appendChild(btn);
      }
      if (!stealDlg.open) stealDlg.showModal();
    } else if (stealDlg.open) {
      stealDlg.close();
    }

    // 4. Victory modal
    if (g.phase === 'finished' && victoryShownForTurn !== g.turnNumber) {
      victoryShownForTurn = g.turnNumber;
      playSound('victory');
      haptic([35, 30, 50, 30, 80]);
      const winner = g.players.find((p) => p.id === g.winnerId);
      $('victory-winner-text').textContent = `¡${winner.name} conquistó la isla con ${winner.totalVP} Puntos de Victoria!`;
      const sorted = [...g.players].sort((a, b) => (b.totalVP || 0) - (a.totalVP || 0));
      const vsb = $('victory-scoreboard');
      vsb.innerHTML = sorted
        .map((p) => `
          <div class="player-seat">
            <div class="seat-left">
              <span class="color-dot" style="background:${p.color.hex}"></span>
              <strong>${escapeHtml(p.name)}</strong>
            </div>
            <span class="vp-badge">${p.totalVP} PV</span>
          </div>
        `).join('');
      const statsWrap = $('victory-stats-wrap');
      if (statsWrap) {
        statsWrap.innerHTML = `
          <table class="victory-stats-table" aria-label="Estadísticas de la partida">
            <thead>
              <tr><th>Jugador</th><th>Turnos</th><th>Recursos</th><th>Trades</th><th>Robos</th><th>Ruta</th></tr>
            </thead>
            <tbody>
              ${sorted.map((p) => {
                const st = p.stats || {};
                return `<tr>
                  <td><span class="color-dot" style="display:inline-block;margin-right:5px;vertical-align:middle;background:${p.color.hex}"></span>${escapeHtml(p.name)}</td>
                  <td>${st.turns || 0}</td>
                  <td>${st.resourcesProduced || 0}</td>
                  <td>${st.tradesCompleted || 0}</td>
                  <td>${st.stealsMade || 0}</td>
                  <td>${p.roadLength || 0}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        `;
      }
      const amHost = state.room.hostId === state.youId;
      $('btn-restart-game').classList.toggle('hidden', !amHost);
      $('victory-dialog').showModal();
    }
  }

  // --- Deluxe Illustrated SVG Board Renderer (Classic + Alta Mar) ---

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function buildBoardDefs() {
    const defs = svgEl('defs');
    defs.innerHTML = `
      <radialGradient id="sea-ring" cx="50%" cy="45%" r="55%">
        <stop offset="0%" stop-color="#1e6f9f" stop-opacity="0.72"/>
        <stop offset="68%" stop-color="#0f4c75" stop-opacity="0.58"/>
        <stop offset="100%" stop-color="#08243b" stop-opacity="0.25"/>
      </radialGradient>
      <linearGradient id="terr-hidden" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#312e81"/>
        <stop offset="55%" stop-color="#1e1b4b"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
      <linearGradient id="terr-sea" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#0369a1" stop-opacity="0.65"/>
      </linearGradient>
      <linearGradient id="terr-gold" x1="0" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="50%" stop-color="#f59e0b"/>
        <stop offset="100%" stop-color="#b45309"/>
      </linearGradient>
      <linearGradient id="terr-wood" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#2f855a"/>
        <stop offset="55%" stop-color="#1e5c40"/>
        <stop offset="100%" stop-color="#143d2b"/>
      </linearGradient>
      <linearGradient id="terr-brick" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#d96b38"/>
        <stop offset="55%" stop-color="#b44622"/>
        <stop offset="100%" stop-color="#7c2d12"/>
      </linearGradient>
      <linearGradient id="terr-sheep" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#a3e635"/>
        <stop offset="55%" stop-color="#65a30d"/>
        <stop offset="100%" stop-color="#3f6212"/>
      </linearGradient>
      <linearGradient id="terr-wheat" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#fde047"/>
        <stop offset="55%" stop-color="#eab308"/>
        <stop offset="100%" stop-color="#a16207"/>
      </linearGradient>
      <linearGradient id="terr-ore" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#94a3b8"/>
        <stop offset="55%" stop-color="#64748b"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
      <linearGradient id="terr-desert" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#f3d5a5"/>
        <stop offset="55%" stop-color="#d4a373"/>
        <stop offset="100%" stop-color="#a47148"/>
      </linearGradient>
      <radialGradient id="token-parchment" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#fffbeb"/>
        <stop offset="75%" stop-color="#f5e6c4"/>
        <stop offset="100%" stop-color="#dcc18d"/>
      </radialGradient>
    `;
    return defs;
  }

  function drawTerrainArtwork(grp, hex, scale = 1) {
    const x = hex.x;
    const y = hex.y;
    const art = svgEl('g', {
      opacity: '0.94',
      'pointer-events': 'none',
      transform: scale !== 1 ? `translate(${x},${y}) scale(${scale}) translate(${-x},${-y})` : ''
    });

    if (hex.terrain === 'hidden') {
      art.innerHTML += `
        <path d="M ${x - 34} ${y + 12} Q ${x - 10} ${y - 4} ${x + 14} ${y + 12} T ${x + 36} ${y + 8}" fill="none" stroke="#c084fc" stroke-width="2" opacity="0.28"/>
        <path d="M ${x - 28} ${y - 18} Q ${x} ${y - 30} ${x + 28} ${y - 18}" fill="none" stroke="#a5b4fc" stroke-width="1.6" opacity="0.25"/>
        <circle cx="${x}" cy="${y}" r="20" fill="rgba(15, 23, 42, 0.55)" stroke="#c084fc" stroke-width="1.4" stroke-dasharray="3 3"/>
        <text x="${x}" y="${y + 2}" text-anchor="middle" dominant-baseline="central" fill="#fde68a" font-family="Cinzel, Georgia, serif" font-size="24" font-weight="800">?</text>
      `;
    } else if (hex.terrain === 'sea') {
      art.innerHTML += `
        <path d="M ${x - 22} ${y - 6} Q ${x - 11} ${y - 12} ${x} ${y - 6} T ${x + 22} ${y - 6}" fill="none" stroke="#bae6fd" stroke-width="1.6" opacity="0.4"/>
        <path d="M ${x - 16} ${y + 10} Q ${x - 6} ${y + 4} ${x + 4} ${y + 10} T ${x + 20} ${y + 10}" fill="none" stroke="#bae6fd" stroke-width="1.4" opacity="0.32"/>
      `;
    } else if (hex.terrain === 'gold') {
      art.innerHTML += `
        <path d="M ${x - 36} ${y - 8} Q ${x - 8} ${y - 26} ${x + 12} ${y - 8} T ${x + 36} ${y - 12}" fill="none" stroke="#38bdf8" stroke-width="6" stroke-linecap="round" opacity="0.65"/>
        <circle cx="${x - 16}" cy="${y - 22}" r="4.5" fill="#fef08a" stroke="#92400e" stroke-width="1.2"/>
        <circle cx="${x + 18}" cy="${y - 20}" r="5" fill="#fde047" stroke="#92400e" stroke-width="1.2"/>
        <circle cx="${x}" cy="${y - 29}" r="3.5" fill="#fffbeb"/>
      `;
    } else if (hex.terrain === 'wood') {
      const trees = [
        { dx: -22, dy: -15, s: 0.88 }, { dx: 0, dy: -26, s: 1.0 }, { dx: 22, dy: -14, s: 0.88 }
      ];
      for (const t of trees) {
        const tx = x + t.dx, ty = y + t.dy, s = t.s;
        art.innerHTML += `
          <rect x="${tx - 2 * s}" y="${ty + 7 * s}" width="${4 * s}" height="${6 * s}" fill="#5c3a21"/>
          <polygon points="${tx},${ty - 11 * s} ${tx + 10 * s},${ty + 3 * s} ${tx - 10 * s},${ty + 3 * s}" fill="#22c55e" stroke="#0f3d26" stroke-width="1"/>
          <polygon points="${tx},${ty - 5 * s} ${tx + 12 * s},${ty + 9 * s} ${tx - 12 * s},${ty + 9 * s}" fill="#15803d" stroke="#0f3d26" stroke-width="1"/>
        `;
      }
    } else if (hex.terrain === 'brick') {
      art.innerHTML += `
        <path d="M ${x - 38} ${y - 6} Q ${x - 16} ${y - 32} ${x + 8} ${y - 10} T ${x + 38} ${y - 14}" fill="none" stroke="#fed7aa" stroke-width="2" opacity="0.45"/>
        <g transform="translate(${x - 15}, ${y - 32})">
          <rect x="0" y="0" width="13" height="6" rx="1" fill="#f97316" stroke="#431407" stroke-width="1"/>
          <rect x="15" y="0" width="13" height="6" rx="1" fill="#ea580c" stroke="#431407" stroke-width="1"/>
          <rect x="7" y="7" width="14" height="6" rx="1" fill="#fb923c" stroke="#431407" stroke-width="1"/>
        </g>
      `;
    } else if (hex.terrain === 'sheep') {
      art.innerHTML += `<path d="M ${x - 40} ${y - 12} Q ${x - 10} ${y - 30} ${x + 40} ${y - 14}" fill="#bef264" opacity="0.28"/>`;
      for (const sh of [{ dx: -15, dy: -22, flip: 1 }, { dx: 17, dy: -20, flip: -1 }]) {
        const sx = x + sh.dx, sy = y + sh.dy;
        art.innerHTML += `
          <g transform="translate(${sx},${sy}) scale(${sh.flip},1)">
            <circle cx="-3" cy="0" r="4" fill="#ffffff"/><circle cx="2" cy="-1" r="4.3" fill="#f8fafc"/>
            <circle cx="0" cy="-4" r="3.3" fill="#ffffff"/><circle cx="6.2" cy="-1.5" r="2.4" fill="#1e293b"/>
          </g>
        `;
      }
    } else if (hex.terrain === 'wheat') {
      for (const dx of [-20, -7, 7, 20]) {
        const sx = x + dx, sy = y - 16;
        art.innerHTML += `
          <path d="M ${sx} ${sy + 12} L ${sx} ${sy - 9}" stroke="#fef9c3" stroke-width="1.6" stroke-linecap="round"/>
          <ellipse cx="${sx - 3}" cy="${sy - 3}" rx="2.8" ry="1.5" transform="rotate(-35 ${sx - 3} ${sy - 3})" fill="#fef08a"/>
          <ellipse cx="${sx + 3}" cy="${sy - 3}" rx="2.8" ry="1.5" transform="rotate(35 ${sx + 3} ${sy - 3})" fill="#fef08a"/>
        `;
      }
    } else if (hex.terrain === 'ore') {
      art.innerHTML += `
        <polygon points="${x - 34},${y + 4} ${x - 11},${y - 34} ${x + 11},${y + 4}" fill="#475569" stroke="#1e293b" stroke-width="1.4"/>
        <polygon points="${x - 11},${y - 34} ${x - 4},${y - 21} ${x - 11},${y - 24} ${x - 18},${y - 21}" fill="#f8fafc"/>
        <polygon points="${x - 5},${y + 6} ${x + 15},${y - 28} ${x + 36},${y + 6}" fill="#64748b" stroke="#1e293b" stroke-width="1.4"/>
      `;
    } else if (hex.terrain === 'desert') {
      art.innerHTML += `
        <path d="M ${x - 38} ${y + 10} Q ${x - 10} ${y - 12} ${x + 16} ${y + 8} T ${x + 38} ${y + 4}" fill="#c28e5c" opacity="0.55"/>
        <g transform="translate(${x - 16}, ${y - 3})">
          <rect x="-2.5" y="-11" width="5" height="18" rx="2.5" fill="#15803d"/>
          <path d="M -2.5 -4 H -7 V -9" fill="none" stroke="#15803d" stroke-width="3.2" stroke-linecap="round"/>
        </g>
      `;
    }

    grp.appendChild(art);
  }

  function renderBoardSVG(g, isMyTurn) {
    const svg = $('catan-board');
    svg.setAttribute('viewBox', g.isMega ? '-425 -320 850 640' : (g.isSeafarers ? '-395 -255 790 510' : '-325 -300 650 600'));
    svg.innerHTML = '';
    svg.appendChild(buildBoardDefs());

    const artScale = g.isMega ? 0.72 : (g.isSeafarers ? 0.8 : 1);
    const playerColorMap = {};
    const playerStyleMap = {};
    for (const p of g.players) {
      playerColorMap[p.id] = p.color.hex;
      playerStyleMap[p.id] = p.style || 'classic';
    }

    // 1. Ocean Frame (Classic circular sea vs Alta Mar / Mega wide nautical chart frame)
    const oceanLayer = svgEl('g');
    if (g.isSeafarers) {
      const fx = g.isMega ? -410 : -380;
      const fy = g.isMega ? -306 : -242;
      const fw = g.isMega ? 820 : 760;
      const fh = g.isMega ? 612 : 484;
      oceanLayer.appendChild(svgEl('rect', {
        x: fx, y: fy, width: fw, height: fh, rx: 32,
        fill: 'url(#sea-ring)',
        stroke: 'rgba(252, 211, 77, 0.35)',
        'stroke-width': 2.5
      }));
      oceanLayer.appendChild(svgEl('rect', {
        x: fx + 12, y: fy + 12, width: fw - 24, height: fh - 24, rx: 24,
        fill: 'none',
        stroke: 'rgba(186, 230, 253, 0.18)',
        'stroke-width': 1.2,
        'stroke-dasharray': '7 6'
      }));
      // Subtle nautical compass rose in bottom-left ocean corner
      oceanLayer.innerHTML += `
        <g transform="translate(${fx + 46}, ${fy + fh - 48})" opacity="0.28">
          <circle cx="0" cy="0" r="18" fill="none" stroke="#fde68a" stroke-width="1.2"/>
          <polygon points="0,-16 4,-4 16,0 4,4 0,16 -4,4 -16,0 -4,-4" fill="#fde68a"/>
          <circle cx="0" cy="0" r="3" fill="#0b192b"/>
        </g>
      `;
    } else {
      oceanLayer.appendChild(svgEl('circle', {
        cx: 0, cy: 0, r: 292,
        fill: 'url(#sea-ring)',
        stroke: 'rgba(252, 211, 77, 0.25)',
        'stroke-width': 2
      }));
    }
    svg.appendChild(oceanLayer);

    // 2. Illustrated Hexes
    const hexLayer = svgEl('g');
    const canMoveRobber = isMyTurn && g.phase === 'move_robber';
    for (const hex of g.hexes) {
      const canTarget = canMoveRobber && (
        hex.terrain === 'sea' ? (g.isSeafarers && hex.id !== g.pirateHex) : hex.id !== g.robberHex
      );
      const grp = svgEl('g', {
        class: `hex-group ${canTarget ? 'robber-target' : ''}`
      });
      const pts = hex.vertices.map((vid) => `${g.vertices[vid].x},${g.vertices[vid].y}`).join(' ');
      const meta = RES_META[hex.terrain];

      grp.appendChild(svgEl('polygon', {
        points: pts,
        fill: meta.grad,
        class: 'hex-poly',
        style: hex.terrain === 'sea' ? 'stroke: rgba(125,211,252,0.28); stroke-width: 1.5;' : ''
      }));

      drawTerrainArtwork(grp, hex, artScale);

      if (hex.number) {
        const isHot = hex.number === 6 || hex.number === 8;
        const tokR = g.isSeafarers ? 16 : 19.5;
        const tokY = hex.y + (g.isSeafarers ? 10 : 13);
        grp.appendChild(svgEl('circle', { cx: hex.x, cy: tokY, r: tokR, class: 'number-token' }));
        const numText = svgEl('text', {
          x: hex.x, y: tokY - 2.5,
          class: `number-text ${isHot ? 'hot-num' : ''}`,
          style: g.isSeafarers ? 'font-size:14px;' : ''
        });
        numText.textContent = hex.number;
        grp.appendChild(numText);

        const pipsCount = 6 - Math.abs(7 - hex.number);
        const pips = svgEl('text', {
          x: hex.x, y: tokY + 8.5,
          class: `pips-text ${isHot ? 'hot-num' : ''}`
        });
        pips.textContent = '•'.repeat(pipsCount);
        grp.appendChild(pips);
      }

      // Robber Pawn (Land)
      if (hex.id === g.robberHex) {
        const rx = hex.x + (g.isSeafarers ? 17 : 23);
        const ry = hex.y - 4;
        grp.appendChild(svgEl('ellipse', { cx: rx, cy: ry + 13, rx: 9, ry: 4, fill: 'rgba(0,0,0,0.45)' }));
        grp.appendChild(svgEl('path', {
          d: `M ${rx - 9} ${ry + 12} Q ${rx - 7} ${ry - 2} ${rx} ${ry - 5} Q ${rx + 7} ${ry - 2} ${rx + 9} ${ry + 12} Z`,
          fill: '#1e1b4b', stroke: '#f8fafc', 'stroke-width': 1.5
        }));
        grp.appendChild(svgEl('circle', { cx: rx, cy: ry - 10, r: 6.5, fill: '#1e1b4b', stroke: '#f8fafc', 'stroke-width': 1.5 }));
      }

      // Pirate Ship Pawn (Sea - Alta Mar, crisp vector corsair galleon)
      if (g.isSeafarers && hex.id === g.pirateHex) {
        const px = hex.x, py = hex.y;
        const pShip = svgEl('g', { transform: `translate(${px},${py})` });
        pShip.innerHTML = `
          <ellipse cx="0" cy="11" rx="15" ry="4" fill="rgba(0,0,0,0.45)"/>
          <path d="M -15 3 Q 0 6 15 3 L 10 11 H -10 Z" fill="#0f172a" stroke="#f8fafc" stroke-width="1.3" stroke-linejoin="round"/>
          <line x1="12" y1="3" x2="18" y2="-1" stroke="#cbd5e1" stroke-width="1.4" stroke-linecap="round"/>
          <line x1="-1" y1="4" x2="-1" y2="-17" stroke="#e2e8f0" stroke-width="1.6"/>
          <path d="M -1 -15 Q 11 -10 10 -1 Q 3 1 -1 1 Z" fill="#1e293b" stroke="#f8fafc" stroke-width="1.2"/>
          <path d="M -1 -17 L 7 -15 L -1 -13 Z" fill="#e11d48"/>
          <circle cx="4.2" cy="-8.2" r="2.1" fill="#f8fafc"/>
          <line x1="2" y1="-5.2" x2="6.4" y2="-3.4" stroke="#f8fafc" stroke-width="1.1" stroke-linecap="round"/>
          <line x1="6.4" y1="-5.2" x2="2" y2="-3.4" stroke="#f8fafc" stroke-width="1.1" stroke-linecap="round"/>
        `;
        grp.appendChild(pShip);
      }

      // Pirate Lair Fortress (Corsarios y Rutas / Mega)
      if (g.isExplorers && hex.pirateLair) {
        const mePlayer = g.players.find((p) => p.id === state.youId);
        const canRaidLair = isMyTurn && g.phase === 'main' &&
          (g.validActions.pirateLairs || []).includes(hex.id) &&
          hasRes(mePlayer && mePlayer.resources, { sheep: 1, ore: 1 });
        if (canRaidLair) grp.classList.add('lair-target');

        const lx = hex.x - 16, ly = hex.y - 12;
        const lair = svgEl('g', { transform: `translate(${lx},${ly})` });
        const lt = svgEl('title');
        lt.textContent = canRaidLair
          ? 'Guarida Pirata — ¡Toca para asaltar con 1 Oveja + 1 Piedra (+1 PV, +2 Oro)!'
          : 'Guarida Pirata — Acerca un barco y asáltala con 1 Oveja + 1 Piedra (+1 PV, +2 Oro)';
        lair.appendChild(lt);
        lair.innerHTML += `
          ${canRaidLair ? '<circle cx="0" cy="0" r="16" fill="rgba(253,224,71,0.3)" stroke="#fde047" stroke-width="2"/>' : ''}
          <path d="M -9 9 V -4 H -6 V -8 H -3 V -5 H 3 V -8 H 6 V -4 H 9 V 9 Z" fill="#881337" stroke="#fecdd3" stroke-width="1.4" stroke-linejoin="round"/>
          <circle cx="0" cy="1" r="2.6" fill="#fef3c7"/>
          <line x1="-3" y1="5.5" x2="3" y2="5.5" stroke="#fef3c7" stroke-width="1.3" stroke-linecap="round"/>
        `;
        grp.appendChild(lair);

        if (canRaidLair && !canTarget) {
          grp.addEventListener('click', () => sendAction('raid_pirate_lair', { hexId: hex.id }));
        }
      }

      if (canTarget) {
        grp.addEventListener('click', () => sendAction('move_robber', { hexId: hex.id }));
      }
      hexLayer.appendChild(grp);
    }
    svg.appendChild(hexLayer);

    // 3. Deluxe Wooden Harbor Ports (jetties, pilings, vector emblems & 2:1 / 3:1 ribbons)
    const portsLayer = svgEl('g');

    function miniPortIcon(type, cx, cy, s) {
      if (type === '3:1') {
        // Miniature merchant sailboat
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <path d="M -9 3 L 9 3 L 6 8 L -6 8 Z" fill="#b45309" stroke="#fef3c7" stroke-width="0.9"/>
            <line x1="-1" y1="3" x2="-1" y2="-10" stroke="#fef3c7" stroke-width="1.3"/>
            <polygon points="-1,-9 8,1 -1,1" fill="#fffbeb"/>
            <polygon points="-2,-7 -8,1 -2,1" fill="#fde68a"/>
          </g>
        `;
      }
      if (type === 'wood') {
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <rect x="-1.6" y="4" width="3.2" height="4" fill="#78350f"/>
            <polygon points="0,-9 7,0 3,0 8,5 -8,5 -3,0 -7,0" fill="#4ade80" stroke="#14532d" stroke-width="1"/>
          </g>
        `;
      }
      if (type === 'brick') {
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <rect x="-8" y="-5" width="7" height="4" rx="0.8" fill="#fb923c" stroke="#431407" stroke-width="0.9"/>
            <rect x="1" y="-5" width="7" height="4" rx="0.8" fill="#ea580c" stroke="#431407" stroke-width="0.9"/>
            <rect x="-4" y="0" width="8" height="4" rx="0.8" fill="#f97316" stroke="#431407" stroke-width="0.9"/>
            <rect x="-8" y="4" width="7" height="3.5" rx="0.8" fill="#c2410c" stroke="#431407" stroke-width="0.9"/>
            <rect x="1" y="4" width="7" height="3.5" rx="0.8" fill="#ea580c" stroke="#431407" stroke-width="0.9"/>
          </g>
        `;
      }
      if (type === 'sheep') {
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <circle cx="-3" cy="1" r="4" fill="#ffffff"/>
            <circle cx="2" cy="0" r="4.2" fill="#f8fafc"/>
            <circle cx="-0.5" cy="-3" r="3.4" fill="#ffffff"/>
            <circle cx="6.2" cy="-0.8" r="2.4" fill="#1e293b"/>
            <line x1="-3.5" y1="4.5" x2="-3.5" y2="7.5" stroke="#1e293b" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="2.5" y1="4.5" x2="2.5" y2="7.5" stroke="#1e293b" stroke-width="1.4" stroke-linecap="round"/>
          </g>
        `;
      }
      if (type === 'wheat') {
        return `
          <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
            <line x1="0" y1="7" x2="0" y2="-8" stroke="#fef9c3" stroke-width="1.6" stroke-linecap="round"/>
            <ellipse cx="-3.2" cy="-3" rx="3" ry="1.6" transform="rotate(-35 -3.2 -3)" fill="#fef08a"/>
            <ellipse cx="3.2" cy="-3" rx="3" ry="1.6" transform="rotate(35 3.2 -3)" fill="#fef08a"/>
            <ellipse cx="-3.4" cy="2" rx="3" ry="1.6" transform="rotate(-35 -3.4 2)" fill="#fde047"/>
            <ellipse cx="3.4" cy="2" rx="3" ry="1.6" transform="rotate(35 3.4 2)" fill="#fde047"/>
          </g>
        `;
      }
      // ore
      return `
        <g transform="translate(${cx},${cy - 2 * s}) scale(${s})">
          <polygon points="-9,6 -2,-8 5,6" fill="#cbd5e1" stroke="#0f172a" stroke-width="1"/>
          <polygon points="0,6 5,-4 10,6" fill="#94a3b8" stroke="#0f172a" stroke-width="1"/>
          <polygon points="-2,-8 0.5,-3 -2,-4 -4.5,-3" fill="#ffffff"/>
        </g>
      `;
    }

    const portScale = g.isSeafarers ? 0.82 : 1;
    for (const port of g.ports) {
      const v1 = g.vertices[port.v1];
      const v2 = g.vertices[port.v2];
      const ownedByMe =
        (v1.building && v1.building.playerId === state.youId) ||
        (v2.building && v2.building.playerId === state.youId);

      const pGrp = svgEl('g');
      const titleEl = svgEl('title');
      titleEl.textContent = port.type === '3:1'
        ? 'Puerto Genérico (3:1)'
        : `Puerto de ${RES_META[port.type].label} (2:1)`;
      pGrp.appendChild(titleEl);

      // Wooden jetties + shore pilings
      for (const v of [v1, v2]) {
        pGrp.appendChild(svgEl('line', {
          x1: port.x, y1: port.y, x2: v.x, y2: v.y,
          stroke: '#3b210e', 'stroke-width': 6 * portScale, 'stroke-linecap': 'round'
        }));
        pGrp.appendChild(svgEl('line', {
          x1: port.x, y1: port.y, x2: v.x, y2: v.y,
          stroke: '#b07d4f', 'stroke-width': 3.4 * portScale, 'stroke-linecap': 'round'
        }));
        pGrp.appendChild(svgEl('line', {
          x1: port.x, y1: port.y, x2: v.x, y2: v.y,
          stroke: '#e6c298', 'stroke-width': 1.4 * portScale, 'stroke-dasharray': '2.5 3.5'
        }));
        // Wooden pier post near shore vertex
        const postX = v.x + (port.x - v.x) * 0.22;
        const postY = v.y + (port.y - v.y) * 0.22;
        pGrp.appendChild(svgEl('circle', {
          cx: postX, cy: postY, r: 3.2 * portScale,
          fill: '#d4a373', stroke: '#3b210e', 'stroke-width': 1.2
        }));
      }

      const r = 18.5 * portScale;
      // Subtle water ripple ring around harbor
      pGrp.appendChild(svgEl('circle', {
        cx: port.x, cy: port.y, r: r + 4.5,
        fill: ownedByMe ? 'rgba(253, 224, 71, 0.24)' : 'rgba(186, 230, 253, 0.14)',
        stroke: ownedByMe ? '#fde047' : 'rgba(186, 230, 253, 0.3)',
        'stroke-width': ownedByMe ? 1.8 : 1,
        'stroke-dasharray': ownedByMe ? 'none' : '3 3'
      }));

      // Medallion disc
      const bgFill = port.type === '3:1' ? '#1e3a5f' : RES_META[port.type].badgeBg;
      pGrp.appendChild(svgEl('circle', {
        cx: port.x, cy: port.y, r,
        fill: bgFill,
        stroke: ownedByMe ? '#fde047' : '#d4a373',
        'stroke-width': 2.6 * portScale
      }));
      pGrp.appendChild(svgEl('circle', {
        cx: port.x, cy: port.y, r: r - 2.6 * portScale,
        fill: 'none',
        stroke: 'rgba(254, 243, 199, 0.35)',
        'stroke-width': 0.9
      }));

      // Bespoke vector resource / ship icon
      const iconGrp = svgEl('g');
      iconGrp.innerHTML = miniPortIcon(port.type, port.x, port.y - 1 * portScale, 0.88 * portScale);
      pGrp.appendChild(iconGrp);

      // Parchment ratio ribbon pill at bottom of crest ("2:1" or "3:1")
      const pillW = 24 * portScale;
      const pillH = 11.5 * portScale;
      const pillY = port.y + r - 4.5 * portScale;
      pGrp.appendChild(svgEl('rect', {
        x: port.x - pillW / 2,
        y: pillY - pillH / 2,
        width: pillW,
        height: pillH,
        rx: pillH / 2,
        fill: '#fef3c7',
        stroke: '#78350f',
        'stroke-width': 1.2
      }));
      const ratioTxt = svgEl('text', {
        x: port.x,
        y: pillY + 0.5,
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        fill: '#451a03',
        'font-size': 8.8 * portScale,
        'font-weight': '900'
      });
      ratioTxt.textContent = port.type === '3:1' ? '3:1' : '2:1';
      pGrp.appendChild(ratioTxt);

      portsLayer.appendChild(pGrp);
    }
    svg.appendChild(portsLayer);

    // 4. Edges (Roads + Alta Mar Ships + Clickable Slots)
    const edgeLayer = svgEl('g');
    const validRoadSet = new Set();
    const validShipSet = new Set();
    const validMovableShipSet = new Set();
    if (isMyTurn) {
      if (g.phase === 'setup_road') g.validActions.setupRoads.forEach((id) => validRoadSet.add(id));
      else if (g.phase === 'road_building') {
        g.validActions.roads.forEach((id) => validRoadSet.add(id));
        g.validActions.ships.forEach((id) => validShipSet.add(id));
      } else if (g.phase === 'main' && buildMode === 'road') {
        g.validActions.roads.forEach((id) => validRoadSet.add(id));
      } else if (g.phase === 'main' && buildMode === 'ship') {
        g.validActions.ships.forEach((id) => validShipSet.add(id));
      } else if (g.phase === 'main' && buildMode === 'move_ship_from') {
        (g.validActions.movableShips || []).forEach((id) => validMovableShipSet.add(id));
      } else if (g.phase === 'main' && buildMode === 'move_ship_to') {
        g.validActions.ships.forEach((id) => validShipSet.add(id));
      }
    }

    const lastBEdge = g.lastBuildHighlight || null;
    for (const edge of g.edges) {
      const v1 = g.vertices[edge.v1];
      const v2 = g.vertices[edge.v2];

      if (edge.road) {
        // Deluxe 3D beveled stone/timber road aligned along the edge
        const mx = (v1.x + v2.x) / 2;
        const my = (v1.y + v2.y) / 2;
        const dx = v2.x - v1.x;
        const dy = v2.y - v1.y;
        const len = Math.max(18, Math.hypot(dx, dy) - 10);
        const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
        const col = playerColorMap[edge.road];
        const isLastRoad = lastBEdge && lastBEdge.type === 'road' && lastBEdge.id === edge.id;
        const rGrp = svgEl('g', { transform: `translate(${mx},${my}) rotate(${deg})` });
        rGrp.innerHTML = `
          ${isLastRoad ? `<rect x="${-len / 2 - 2}" y="-7.5" width="${len + 4}" height="15" rx="5" fill="none" stroke="#fde047" stroke-width="2.4" class="last-build-pulse"/>` : ''}
          <rect x="${-len / 2}" y="-3.2" width="${len}" height="9.2" rx="3.4" fill="rgba(0,0,0,0.45)"/>
          <rect x="${-len / 2}" y="-4.8" width="${len}" height="9.6" rx="3.4" fill="#0b1322" stroke="#1e293b" stroke-width="0.8"/>
          <rect x="${-len / 2 + 1.4}" y="-3.4" width="${len - 2.8}" height="6.8" rx="2.4" fill="${col}"/>
          <rect x="${-len / 2 + 2.5}" y="-2.6" width="${len - 5}" height="2.2" rx="1" fill="rgba(255,255,255,0.34)"/>
          <line x1="${-len * 0.22}" y1="-3.2" x2="${-len * 0.22}" y2="3.2" stroke="rgba(15,23,42,0.42)" stroke-width="1.1"/>
          <line x1="0" y1="-3.2" x2="0" y2="3.2" stroke="rgba(15,23,42,0.42)" stroke-width="1.1"/>
          <line x1="${len * 0.22}" y1="-3.2" x2="${len * 0.22}" y2="3.2" stroke="rgba(15,23,42,0.42)" stroke-width="1.1"/>
        `;
        edgeLayer.appendChild(rGrp);
      } else if (edge.ship) {
        // Deluxe medieval caravel sailboat along sea route
        const mx = (v1.x + v2.x) / 2;
        const my = (v1.y + v2.y) / 2;
        const col = playerColorMap[edge.ship];
        const sScale = g.isSeafarers ? 0.92 : 1;
        const isMovableTarget = validMovableShipSet.has(edge.id);
        const isSelectedOrigin = buildMode === 'move_ship_to' && moveShipFromEdgeId === edge.id;
        const isLastShip = lastBEdge && lastBEdge.type === 'ship' && lastBEdge.id === edge.id;
        edgeLayer.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: isSelectedOrigin ? '#fde047' : col,
          'stroke-width': isSelectedOrigin ? 4.4 : 3.2,
          'stroke-dasharray': '4 5', opacity: isSelectedOrigin ? '0.95' : '0.68', 'stroke-linecap': 'round'
        }));
        const sGrp = svgEl('g', {
          transform: `translate(${mx},${my}) scale(${sScale})`,
          style: isMovableTarget ? 'cursor:pointer;' : ''
        });
        sGrp.innerHTML = `
          ${isLastShip ? '<circle cx="0" cy="-2" r="18" fill="none" stroke="#fde047" stroke-width="2.5" class="last-build-pulse"/>' : ''}
          ${isMovableTarget ? '<circle cx="0" cy="-2" r="16" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" stroke-width="2.2"/>' : ''}
          ${isSelectedOrigin ? '<circle cx="0" cy="-2" r="16" fill="rgba(253,224,71,0.28)" stroke="#fde047" stroke-width="2.2"/>' : ''}
          <ellipse cx="0" cy="8.5" rx="13" ry="3.2" fill="rgba(186,230,253,0.28)"/>
          <path d="M -12 2.5 Q 0 5.5 12 2.5 L 8.5 8.5 H -8.5 Z" fill="#78350f" stroke="#0f172a" stroke-width="1.3" stroke-linejoin="round"/>
          <path d="M -11 3 Q 0 5.6 11 3" fill="none" stroke="#fde68a" stroke-width="1.1" opacity="0.85"/>
          <line x1="10" y1="2.5" x2="15.5" y2="-1" stroke="#b45309" stroke-width="1.4" stroke-linecap="round"/>
          <line x1="-1" y1="3.5" x2="-1" y2="-14.5" stroke="#fef3c7" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="-6" y1="-10.5" x2="7.5" y2="-10.5" stroke="#fef3c7" stroke-width="1.2" stroke-linecap="round"/>
          <path d="M -1 -12.5 Q 11 -7 9.5 1 Q 3 2.2 -1 1.6 Z" fill="${col}" stroke="#0f172a" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M -1 -12.5 Q 4.5 -7 3.5 1.2 L -1 1.6 Z" fill="rgba(255,255,255,0.25)"/>
          <path d="M -2 -9.5 Q -8.5 -5 -7 1.2 L -2 1.2 Z" fill="${col}" stroke="#0f172a" stroke-width="1" opacity="0.9"/>
          <path d="M -1 -14.5 L 6.5 -13 L -1 -11.5 Z" fill="${col}" stroke="#0f172a" stroke-width="0.8"/>
        `;
        if (isMovableTarget) {
          sGrp.addEventListener('click', () => {
            moveShipFromEdgeId = edge.id;
            buildMode = 'move_ship_to';
            renderGame();
          });
        }
        edgeLayer.appendChild(sGrp);
      } else if (validRoadSet.has(edge.id) || validShipSet.has(edge.id)) {
        const isPureSeaSetup = g.phase === 'setup_road' && g.isSeafarers && edge.isSeaEdge && !edge.isLandEdge;
        const isShipClick = isPureSeaSetup || (validShipSet.has(edge.id) && !validRoadSet.has(edge.id));
        const hitGrp = svgEl('g', { style: 'cursor:pointer;' });
        hitGrp.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          stroke: 'transparent', 'stroke-width': 18, 'stroke-linecap': 'round'
        }));
        hitGrp.appendChild(svgEl('line', {
          x1: v1.x, y1: v1.y, x2: v2.x, y2: v2.y,
          class: 'edge-valid',
          style: isShipClick ? 'stroke: rgba(56, 189, 248, 0.94);' : ''
        }));
        hitGrp.addEventListener('click', () => {
          if (g.phase === 'setup_road') sendAction('place_setup_road', { edgeId: edge.id });
          else if (buildMode === 'move_ship_to' && moveShipFromEdgeId !== null) {
            sendAction('move_ship', { fromEdgeId: moveShipFromEdgeId, toEdgeId: edge.id });
            buildMode = null;
            moveShipFromEdgeId = null;
          } else if (isShipClick || buildMode === 'ship') {
            sendAction('build_ship', { edgeId: edge.id });
            buildMode = null;
          } else {
            sendAction('build_road', { edgeId: edge.id });
            buildMode = null;
          }
        });
        edgeLayer.appendChild(hitGrp);
      }
    }
    svg.appendChild(edgeLayer);

    // 5. Vertices (Customizable Settlements & Cities + Vector Board Knights)
    const vertexLayer = svgEl('g');
    const lastB = g.lastBuildHighlight || null;
    const validVertexSet = new Set();
    const validKnightSpotSet = new Set();
    const validActivateKnightSet = new Set();
    const validUpgradeKnightSet = new Set();
    const validChaseKnightSet = new Set();
    if (isMyTurn) {
      if (g.phase === 'setup_settlement') g.validActions.setupSettlements.forEach((id) => validVertexSet.add(id));
      else if (g.phase === 'main' && buildMode === 'settlement') g.validActions.settlements.forEach((id) => validVertexSet.add(id));
      else if (g.phase === 'main' && buildMode === 'city') g.validActions.cities.forEach((id) => validVertexSet.add(id));
      else if (g.phase === 'main' && buildMode === 'recruit_knight') (g.validActions.knightSpots || []).forEach((id) => validKnightSpotSet.add(id));
      else if (g.phase === 'main' && buildMode === 'activate_knight') (g.validActions.activateKnights || []).forEach((id) => validActivateKnightSet.add(id));
      else if (g.phase === 'main' && buildMode === 'upgrade_knight') (g.validActions.upgradeKnights || []).forEach((id) => validUpgradeKnightSet.add(id));
      else if (g.phase === 'main' && buildMode === 'chase_robber') (g.validActions.chaseRobberKnights || []).forEach((id) => validChaseKnightSet.add(id));
    }

    const bScale = g.isSeafarers ? 0.9 : 1;
    for (const v of g.vertices) {
      if (v.building) {
        const color = playerColorMap[v.building.playerId];
        const styleId = playerStyleMap[v.building.playerId] || 'classic';
        const isUpgradeTarget = validVertexSet.has(v.id);
        const isLastBuiltV = lastB && (lastB.type === 'settlement' || lastB.type === 'city') && lastB.id === v.id;
        const bGrp = svgEl('g', { style: isUpgradeTarget ? 'cursor:pointer;' : '' });

        if (isLastBuiltV) {
          bGrp.appendChild(svgEl('circle', {
            cx: v.x, cy: v.y, r: 19,
            fill: 'none', stroke: '#fde047', 'stroke-width': 2.5,
            class: 'last-build-pulse'
          }));
        }

        if (isUpgradeTarget) {
          bGrp.appendChild(svgEl('circle', {
            cx: v.x, cy: v.y, r: 16,
            fill: 'rgba(253, 224, 71, 0.35)', stroke: '#fde047', 'stroke-width': 2.2
          }));
        }

        bGrp.appendChild(svgEl('ellipse', { cx: v.x, cy: v.y + 9 * bScale, rx: 10.5 * bScale, ry: 3.6 * bScale, fill: 'rgba(0,0,0,0.44)' }));
        const piece = svgEl('g', { transform: `translate(${v.x},${v.y}) scale(${bScale})` });
        piece.innerHTML = getBuildingInnerSVG(styleId, v.building.type, color);
        bGrp.appendChild(piece);

        if (isUpgradeTarget) {
          bGrp.addEventListener('click', () => {
            sendAction('build_city', { vertexId: v.id });
            buildMode = null;
          });
        }
        vertexLayer.appendChild(bGrp);
      } else if (v.knight) {
        const color = playerColorMap[v.knight.playerId];
        const isActivateTarget = validActivateKnightSet.has(v.id);
        const isUpgradeKnightTarget = validUpgradeKnightSet.has(v.id);
        const isChaseTarget = validChaseKnightSet.has(v.id);
        const isInteractive = isActivateTarget || isUpgradeKnightTarget || isChaseTarget;
        const kGrp = svgEl('g', { style: isInteractive ? 'cursor:pointer;' : '' });

        const kTitle = svgEl('title');
        kTitle.textContent = v.knight.active
          ? `Caballero Activo (Fuerza ${v.knight.level})`
          : `Caballero Inactivo (Fuerza ${v.knight.level}) — Actívalo con 1 Trigo`;
        kGrp.appendChild(kTitle);

        if (isInteractive) {
          kGrp.appendChild(svgEl('circle', {
            cx: v.x, cy: v.y, r: 16,
            fill: isChaseTarget ? 'rgba(244, 63, 94, 0.34)' : (isUpgradeKnightTarget ? 'rgba(192, 132, 252, 0.34)' : 'rgba(253, 224, 71, 0.32)'),
            stroke: isChaseTarget ? '#fb7185' : (isUpgradeKnightTarget ? '#c084fc' : '#fde047'),
            'stroke-width': 2.2
          }));
        }

        kGrp.appendChild(svgEl('ellipse', { cx: v.x, cy: v.y + 9.5, rx: 9.5, ry: 3.2, fill: 'rgba(0,0,0,0.45)' }));
        const shield = svgEl('g', { transform: `translate(${v.x},${v.y})`, opacity: v.knight.active ? '1' : '0.78' });
        shield.innerHTML = `
          <path d="M 0,-11 L 9,-7.5 V 0.5 C 9,6 4.8,9.8 0,11.5 C -4.8,9.8 -9,6 -9,0.5 V -7.5 Z"
            fill="${color}" stroke="${v.knight.active ? '#fde047' : '#cbd5e1'}" stroke-width="${v.knight.active ? 2.4 : 1.7}" stroke-linejoin="round"/>
          ${v.knight.active
            ? `<path d="M -4,-5 L 4,4 M 4,-5 L -4,4" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/><circle cx="0" cy="-0.5" r="2" fill="#fffbeb"/>`
            : `<path d="M -4.5,-2 H 4.5 M 0,-6 V 5" stroke="#e2e8f0" stroke-width="1.6" stroke-linecap="round"/>`
          }
          ${v.knight.level > 1
            ? `<circle cx="8" cy="-9" r="5.5" fill="#0f172a" stroke="#fde047" stroke-width="1.2"/><text x="8" y="-8.5" text-anchor="middle" dominant-baseline="central" fill="#fef08a" font-size="7.5" font-weight="900">${v.knight.level}</text>`
            : ''
          }
        `;
        kGrp.appendChild(shield);

        if (isActivateTarget) {
          kGrp.addEventListener('click', () => {
            sendAction('activate_knight', { vertexId: v.id });
            buildMode = null;
          });
        } else if (isUpgradeKnightTarget) {
          kGrp.addEventListener('click', () => {
            sendAction('upgrade_knight', { vertexId: v.id });
            buildMode = null;
          });
        } else if (isChaseTarget) {
          kGrp.addEventListener('click', () => {
            sendAction('chase_robber_knight', { vertexId: v.id });
            buildMode = null;
          });
        }
        vertexLayer.appendChild(kGrp);
      } else if (validVertexSet.has(v.id)) {
        const dot = svgEl('circle', {
          cx: v.x, cy: v.y, r: g.isSeafarers ? 8.5 : 9.5,
          class: 'vertex-valid'
        });
        dot.addEventListener('click', () => {
          if (g.phase === 'setup_settlement') sendAction('place_setup_settlement', { vertexId: v.id });
          else {
            sendAction('build_settlement', { vertexId: v.id });
            buildMode = null;
          }
        });
        vertexLayer.appendChild(dot);
      } else if (validKnightSpotSet.has(v.id)) {
        const kDot = svgEl('circle', {
          cx: v.x, cy: v.y, r: 9.5,
          class: 'vertex-valid',
          style: 'fill: rgba(244, 63, 94, 0.88); stroke: #fde047;'
        });
        kDot.addEventListener('click', () => {
          sendAction('recruit_knight', { vertexId: v.id });
          buildMode = null;
        });
        vertexLayer.appendChild(kDot);
      }
    }
    svg.appendChild(vertexLayer);
  }

  // --- PWA Service Worker & Install App Prompt ---
  let deferredInstallPrompt = null;
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
  const installBtn = $('btn-install-app');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone && installBtn) {
    installBtn.classList.add('hidden');
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    if (installBtn && !isStandalone) installBtn.classList.remove('hidden');
  });
  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        try { await deferredInstallPrompt.userChoice; } catch (_e) { /* ignore */ }
        deferredInstallPrompt = null;
        installBtn.classList.add('hidden');
        return;
      }
      const ua = navigator.userAgent || '';
      const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
      const isAndroid = /Android/i.test(ua);
      const helpText = $('install-help-text');
      const helpSteps = $('install-help-steps');
      const dlg = $('install-help-dialog');
      if (helpText && helpSteps && dlg) {
        if (isIOS) {
          helpText.textContent = 'Para instalar Islas de Comercio en tu iPhone o iPad:';
          helpSteps.innerHTML = [
            'Abre esta página en <strong>Safari</strong>.',
            'Toca el botón <strong>Compartir</strong> (cuadrado con flecha hacia arriba).',
            'Selecciona <strong>“Agregar a pantalla de inicio”</strong> y confirma.'
          ].map((s) => `<li>${s}</li>`).join('');
        } else if (isAndroid) {
          helpText.textContent = 'Para instalar Islas de Comercio en tu Android:';
          helpSteps.innerHTML = [
            'Toca el menú del navegador (<strong>⋮</strong> arriba a la derecha).',
            'Elige <strong>“Instalar app”</strong> o <strong>“Agregar a pantalla principal”</strong>.',
            'Confirma para abrirla en pantalla completa como una app.'
          ].map((s) => `<li>${s}</li>`).join('');
        } else {
          helpText.textContent = 'Para instalar Islas de Comercio en tu computadora:';
          helpSteps.innerHTML = [
            'En Chrome o Edge, haz clic en el ícono de <strong>Instalar</strong> en la barra de direcciones.',
            'También puedes abrir el menú (<strong>⋮</strong>) y elegir <strong>“Instalar Islas de Comercio”</strong>.'
          ].map((s) => `<li>${s}</li>`).join('');
        }
        if (!dlg.open) dlg.showModal();
      } else {
        showToast('Abre el menú del navegador y elige "Instalar app" o "Agregar a pantalla de inicio".');
      }
    });
  }
  window.addEventListener('appinstalled', () => {
    if (installBtn) installBtn.classList.add('hidden');
    showToast('¡Islas de Comercio instalada como App!');
  });

  // --- Web Audio Synthesizer (Zero External Files) & Soft Mobile Haptics ---
  let soundMuted = localStorage.getItem('catan_muted') === '1';
  let audioCtx = null;

  function getAudioCtx() {
    if (soundMuted) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration = 0.09, type = 'triangle', gainVal = 0.06, delay = 0) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(gainVal, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.01);
    } catch (_e) { /* ignore */ }
  }

  function playSound(kind) {
    if (kind === 'dice') {
      playTone(320, 0.05, 'square', 0.035, 0);
      playTone(460, 0.05, 'square', 0.035, 0.06);
      playTone(580, 0.08, 'triangle', 0.05, 0.12);
    } else if (kind === 'build') {
      playTone(260, 0.08, 'triangle', 0.07, 0);
      playTone(390, 0.12, 'triangle', 0.07, 0.07);
    } else if (kind === 'trade') {
      playTone(523, 0.09, 'sine', 0.06, 0);
      playTone(659, 0.14, 'sine', 0.06, 0.08);
    } else if (kind === 'robber') {
      playTone(170, 0.22, 'sawtooth', 0.055, 0);
      playTone(130, 0.28, 'sawtooth', 0.06, 0.14);
    } else if (kind === 'turn') {
      playTone(440, 0.08, 'sine', 0.045, 0);
      playTone(554, 0.11, 'sine', 0.045, 0.07);
    } else if (kind === 'victory') {
      playTone(523, 0.14, 'triangle', 0.07, 0);
      playTone(659, 0.14, 'triangle', 0.07, 0.12);
      playTone(784, 0.16, 'triangle', 0.07, 0.24);
      playTone(1046, 0.36, 'triangle', 0.08, 0.38);
    }
  }

  function haptic(pattern = 18) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_e) { /* ignore */ }
  }

  function syncSoundIcons() {
    const onIco = $('ico-sound-on');
    const offIco = $('ico-sound-off');
    if (onIco) onIco.classList.toggle('hidden', soundMuted);
    if (offIco) offIco.classList.toggle('hidden', !soundMuted);
  }
  syncSoundIcons();

  const soundBtn = $('btn-toggle-sound');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      soundMuted = !soundMuted;
      localStorage.setItem('catan_muted', soundMuted ? '1' : '0');
      syncSoundIcons();
      if (!soundMuted) {
        playTone(520, 0.07, 'sine', 0.05, 0);
        showToast('Sonidos activados');
      } else {
        showToast('Sonidos silenciados');
      }
    });
  }

  // --- Dice Distribution Stats Modal ---
  function renderDiceStatsModal() {
    const g = state.game;
    const grid = $('dice-chart-grid');
    const totalEl = $('stats-total-rolls');
    if (!g || !grid) return;
    const hist = g.diceHistory || {};
    let totalRolls = 0;
    let maxCount = 1;
    for (let n = 2; n <= 12; n++) {
      const c = Number(hist[n] || 0);
      totalRolls += c;
      if (c > maxCount) maxCount = c;
    }
    if (totalEl) totalEl.textContent = `Total de tiradas: ${totalRolls}`;
    grid.innerHTML = '';
    for (let n = 2; n <= 12; n++) {
      const c = Number(hist[n] || 0);
      const pct = totalRolls > 0 ? Math.max(3, Math.round((c / maxCount) * 100)) : 3;
      const cls = n === 7 ? 'is-seven' : ((n === 6 || n === 8) ? 'is-hot' : '');
      const col = document.createElement('div');
      col.className = 'dice-bar-col';
      col.innerHTML = `
        <span class="dice-bar-count">${c}</span>
        <div class="dice-bar-track"><div class="dice-bar-fill ${cls}" style="height:${pct}%"></div></div>
        <span class="dice-bar-num">${n}</span>
      `;
      grid.appendChild(col);
    }
  }

  const openStatsBtn = $('btn-open-stats');
  if (openStatsBtn) {
    openStatsBtn.addEventListener('click', () => {
      renderDiceStatsModal();
      const dlg = $('stats-dialog');
      if (dlg && !dlg.open) dlg.showModal();
    });
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
})();
