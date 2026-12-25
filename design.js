'use strict';
/* Kartendesigns (1.10): Jede Karte bekommt ein eigenes Motiv, abgeleitet aus den Farben und der
   Formensprache des Firmenlogos. Es werden KEINE Logos oder Markenbilder verwendet, nur Farben und
   einfache Formen (Kreise, Bänder, Wellen …), als SVG gezeichnet: offline, gestochen scharf.
   Der Strichcode selbst bleibt immer schwarz auf weißer Fläche und wird hiervon nicht berührt. */

// Motive im Koordinatensystem einer Karte (160 × 100). a, b = Akzentfarben.
const MOTIFS = {
  disc: (a, b) => `<circle cx="132" cy="58" r="34" fill="${a}" stroke="${b}" stroke-width="5"/>`,
  oval: (a, b) => `<ellipse cx="118" cy="56" rx="54" ry="30" fill="${a}"/><ellipse cx="118" cy="56" rx="54" ry="30" fill="none" stroke="${b}" stroke-opacity=".5" stroke-width="2"/>`,
  wave: (a, b) => `<path d="M84 100 C108 92 122 56 160 36 V100Z" fill="${a}"/><path d="M112 100 C130 92 142 74 160 66 V100Z" fill="${b}"/>`,
  rings: (a) => [22, 36, 50, 64, 78].map((r, i) => `<circle cx="146" cy="16" r="${r}" fill="none" stroke="${a}" stroke-width="5" stroke-opacity="${(0.5 - i * 0.08).toFixed(2)}"/>`).join(''),
  stripes: (a, b, c) => `<path d="M116 0h14L100 100H86Z" fill="${a}"/><path d="M136 0h14L120 100H106Z" fill="${b}"/><path d="M156 0h14L140 100H126Z" fill="${c || a}" fill-opacity="${c ? 1 : .55}"/>`,
  split: (a, b) => `<path d="M124 0H160V100H96Z" fill="${a}"/><path d="M120 0h4L96 100h-4Z" fill="${b}"/>`,
  chevron: (a) => [0, 1, 2].map(i => `<path d="M${96 + i * 20} 14 L${124 + i * 20} 50 L${96 + i * 20} 86" fill="none" stroke="${a}" stroke-width="9" stroke-linejoin="miter" stroke-opacity="${(0.35 + i * 0.25).toFixed(2)}"/>`).join(''),
  sun: (a, b) => {
    let s = '';
    for (let i = 0; i < 9; i++) {
      const t1 = Math.PI * (1 + i / 9 * 0.5 + 0.004), t2 = t1 + Math.PI * 0.5 / 18;
      const p = t => `${(160 + 88 * Math.cos(t)).toFixed(1)} ${(100 + 88 * Math.sin(t)).toFixed(1)}`;
      s += `<path d="M160 100 L${p(t1)} L${p(t2)}Z" fill="${a}" fill-opacity=".4"/>`;
    }
    return s + `<circle cx="160" cy="100" r="34" fill="${b}"/>`;
  },
  grid: (a) => {
    let s = '';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) {
      const o = ((x + y) % 3 === 0 ? 0.9 : (x * 7 + y * 3) % 5 / 10 + 0.15).toFixed(2);
      s += `<rect x="${86 + x * 15}" y="${12 + y * 15}" width="12" height="12" rx="2" fill="${a}" fill-opacity="${o}"/>`;
    }
    return s;
  },
  dots: (a) => {
    let s = '';
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const cx = 96 + x * 14 + (y % 2) * 7, cy = 10 + y * 20;
      s += `<circle cx="${cx}" cy="${cy}" r="5" fill="${a}" fill-opacity="${(0.25 + x * 0.15).toFixed(2)}"/>`;
    }
    return s;
  },
  orbit: (a, b) => `<circle cx="126" cy="50" r="22" fill="${b}"/><ellipse cx="126" cy="50" rx="44" ry="11" fill="none" stroke="${a}" stroke-width="5" transform="rotate(-18 126 50)"/>`,
  glow: (a, b) => `<circle cx="140" cy="14" r="70" fill="url(#ga)"/><circle cx="60" cy="110" r="80" fill="url(#gb)"/>`
};
const MOTIF_NAMES = { auto: 'Automatisch', plain: 'Schlicht', disc: 'Kreis', oval: 'Oval', wave: 'Welle', rings: 'Ringe', stripes: 'Streifen',
  split: 'Schräg', chevron: 'Pfeile', sun: 'Strahlen', grid: 'Raster', dots: 'Punkte', orbit: 'Planet', glow: 'Leuchten' };

// Markenstil: [Grundfarbe, Akzent 1, Akzent 2, Motiv, (Akzent 3)] – Farben aus dem jeweiligen Logo.
const BRAND_STYLE = {
  'payback': ['#0046AA', '#FFFFFF', '#00A0E1', 'rings'],
  'deutschlandcard': ['#E3000F', '#0B2D6B', '#FFFFFF', 'split'],
  'ikea family': ['#0058A3', '#FFDB00', '#0058A3', 'oval'],
  'ikea': ['#0058A3', '#FFDB00', '#0058A3', 'oval'],
  'lidl plus': ['#0050AA', '#FFF000', '#E60A14', 'disc'],
  'lidl': ['#0050AA', '#FFF000', '#E60A14', 'disc'],
  'dm': ['#002D72', '#FFC800', '#E2001A', 'wave'],
  'rossmann': ['#C8102E', '#FFFFFF', '#8E0B20', 'stripes'],
  'rewe': ['#CC071E', '#FFFFFF', '#E8414F', 'glow'],
  'kaufland': ['#E10915', '#FFFFFF', '#FFFFFF', 'grid'],
  'edeka': ['#1C4E9D', '#FFD400', '#FFFFFF', 'wave'],
  'marktkauf': ['#1C4E9D', '#FFD400', '#E30613', 'split'],
  'adac': ['#FFCC00', '#1A1A1A', '#1A1A1A', 'chevron'],
  'penny': ['#CD1719', '#FFE500', '#FFFFFF', 'disc'],
  'penny österreich': ['#CD1719', '#FFE500', '#FFFFFF', 'disc'],
  'netto': ['#FFE500', '#E30613', '#1A1A1A', 'disc'],
  'netto marken-discount': ['#FFE500', '#E30613', '#FFE500', 'disc'],
  'aldi nord': ['#00005F', '#00B2E3', '#F39200', 'stripes', '#FFD500'],
  'aldi süd': ['#00005F', '#00B2E3', '#F39200', 'stripes', '#FFD500'],
  'aldi': ['#00005F', '#00B2E3', '#F39200', 'stripes', '#FFD500'],
  'hofer': ['#00005F', '#00B2E3', '#F39200', 'stripes', '#FFD500'],
  'norma': ['#E2001A', '#FFFFFF', '#1A1A1A', 'split'],
  'globus': ['#004B93', '#F7A600', '#FFFFFF', 'orbit'],
  'müller': ['#F37021', '#FFFFFF', '#E2001A', 'wave'],
  'budni': ['#1A3F8F', '#E30613', '#FFFFFF', 'split'],
  "denn's": ['#7AB51D', '#FFFFFF', '#3E6B12', 'glow'],
  'alnatura': ['#7AA33A', '#FFFFFF', '#E6C200', 'wave'],
  'bio company': ['#5B8C2A', '#FFFFFF', '#A6CE39', 'dots'],
  'tchibo': ['#1E3A6E', '#F5B300', '#FFFFFF', 'orbit'],
  'decathlon': ['#0082C3', '#FFFFFF', '#7AFFA6', 'wave'],
  'douglas': ['#1A1A1A', '#9BDCD2', '#5E6BFF', 'glow'],
  'flaconi': ['#1A1A1A', '#F7B5C8', '#FFFFFF', 'glow'],
  'h&m': ['#E50010', '#FFFFFF', '#FF6B6B', 'glow'],
  'deichmann': ['#00843D', '#FFFFFF', '#00A651', 'stripes'],
  'fressnapf': ['#008A43', '#FFD500', '#FFFFFF', 'dots'],
  'obi': ['#FF7E21', '#FFFFFF', '#E35B00', 'chevron'],
  'bauhaus': ['#E30613', '#FFFFFF', '#1A1A1A', 'split'],
  'hornbach': ['#F7941D', '#1A1A1A', '#FFFFFF', 'chevron'],
  'toom': ['#E2001A', '#FFFFFF', '#7AB51D', 'grid'],
  'hagebau': ['#E30613', '#FFFFFF', '#004B93', 'split'],
  'mediamarkt': ['#DF0000', '#1A1A1A', '#FFFFFF', 'split'],
  'saturn': ['#F68B1F', '#1A1A1A', '#FFFFFF', 'orbit'],
  'intersport': ['#003399', '#E30613', '#FFFFFF', 'split'],
  'sportscheck': ['#E30613', '#FFFFFF', '#1A1A1A', 'chevron'],
  'shell': ['#FBCE07', '#DD1D21', '#DD1D21', 'sun'],
  'aral': ['#0055A4', '#FFFFFF', '#4FA3E0', 'glow'],
  'esso': ['#E30613', '#003D7C', '#FFFFFF', 'oval'],
  'jet': ['#FFDD00', '#003D7C', '#E30613', 'chevron'],
  'omv': ['#004B93', '#8DC63F', '#FFFFFF', 'wave'],
  'starbucks': ['#00704A', '#FFFFFF', '#1E3932', 'rings'],
  'miles & more': ['#0A1D3D', '#C8A45A', '#2A4A8A', 'glow'],
  'bahnbonus': ['#EC0016', '#FFFFFF', '#1A1A1A', 'chevron'],
  'öbb vorteilscard': ['#E2002A', '#FFFFFF', '#1A1A1A', 'chevron'],
  'lego': ['#E3000B', '#FFD500', '#FFFFFF', 'dots'],
  'thalia': ['#E2001A', '#FFFFFF', '#1A1A1A', 'stripes'],
  'galeria': ['#1A1A1A', '#FFFFFF', '#7A7A7A', 'glow'],
  'action': ['#0050A0', '#E30613', '#FFFFFF', 'split'],
  'tedi': ['#003F8A', '#FFD500', '#E30613', 'dots'],
  'jysk': ['#143C8C', '#FFFFFF', '#4D79C7', 'rings'],
  'conrad': ['#0072BC', '#FFFFFF', '#F39200', 'grid'],
  'fielmann': ['#1A1A1A', '#FFFFFF', '#7A7A7A', 'rings'],
  'apollo': ['#004B93', '#FFFFFF', '#E30613', 'orbit'],
  'jö bonus club': ['#FFD200', '#E4007C', '#1A1A1A', 'dots'],
  'billa': ['#FFE500', '#E30613', '#1A1A1A', 'oval'],
  'billa plus': ['#E30613', '#FFE500', '#FFFFFF', 'oval'],
  'bipa': ['#E4007C', '#FFFFFF', '#FF6FB5', 'dots'],
  'spar': ['#E30613', '#00843D', '#FFFFFF', 'split'],
  'interspar': ['#E30613', '#00843D', '#FFFFFF', 'split'],
  'eurospar': ['#E30613', '#00843D', '#FFFFFF', 'split'],
  'öamtc': ['#FFD200', '#1A1A1A', '#1A1A1A', 'chevron'],
  'mpreis': ['#E30613', '#FFFFFF', '#1A1A1A', 'grid'],
  'lagerhaus': ['#00843D', '#FFD500', '#FFFFFF', 'stripes'],
  'hervis': ['#E30613', '#FFFFFF', '#1A1A1A', 'chevron']
};

// ---------- Farbhilfen ----------
const isHexColor = value => typeof value === 'string' && /^#(?:[0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(value);
const hexColor = (value, fallback = '#0A84FF') => {
  if (!isHexColor(value)) return fallback;
  const h = value.slice(1);
  return '#' + (h.length === 3 ? h.replace(/./g, c => c + c) : h);
};
const hexRgb = h => { const v = parseInt(hexColor(h).replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const rgbHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (h1, h2, t) => { const a = hexRgb(h1), b = hexRgb(h2); return rgbHex(...a.map((v, i) => v + (b[i] - v) * t)); };
const lum = h => { const [r, g, b] = hexRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
const colorDist = (h1, h2) => { const a = hexRgb(h1), b = hexRgb(h2); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
const hashStr = s => { let h = 2166136261; for (const ch of s || '') h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const svgEsc = s => String(s).replace(/[^#0-9A-Fa-f]/g, '');

/** Bekannte Marke zum Kartennamen (wie bei der Farbvorschlag-Suche). */
function brandStyle(name) {
  const n = typeof name === 'string' ? name.trim().toLowerCase() : '';
  if (!n) return null;
  if (BRAND_STYLE[n]) return BRAND_STYLE[n];
  const keys = Object.keys(BRAND_STYLE).sort((a, b) => b.length - a.length);
  const k = keys.find(k => n.length > 1 && (n.startsWith(k + ' ') || n === k)) ||
    keys.find(k => n.length > 2 && (k.startsWith(n) || n.startsWith(k)));
  return k ? BRAND_STYLE[k] : null;
}

/** Fertiges Design einer Karte: Grundfarbe, Textfarbe, Motiv, Akzente. */
function cardDesign(card) {
  const base = hexColor(card.color);
  const fg = textColor(base);
  const choice = card.design === 'plain' || (typeof card.design === 'string' && Object.prototype.hasOwnProperty.call(MOTIFS, card.design)) ? card.design : 'auto';
  if (choice === 'plain') return { base, fg, motif: null };
  const brand = brandStyle(card.name);
  // Markenfarben nur übernehmen, wenn die Kartenfarbe noch zur Marke passt (sonst hat jemand bewusst umgefärbt)
  const brandFits = brand && colorDist(brand[0], base) < 60;
  let a, b, c, motif;
  if (brandFits) { [, a, b, motif, c] = brand; }
  else {
    const pal = (Array.isArray(card.palette) ? card.palette : []).filter(p => isHexColor(p) && colorDist(p, base) > 70);
    const soft = lum(base) > 0.65 ? mix(base, '#000000', 0.22) : mix(base, '#FFFFFF', 0.28);
    a = pal[0] || soft;
    b = pal[1] || (lum(base) > 0.65 ? mix(base, '#000000', 0.4) : mix(base, '#000000', 0.3));
    const list = ['glow', 'wave', 'rings', 'stripes', 'split', 'dots', 'chevron', 'orbit', 'grid'];
    motif = list[hashStr(norm(card.name)) % list.length];
  }
  if (choice !== 'auto' && MOTIFS[choice]) motif = choice;
  return { base, fg, motif, a, b, c };
}

/** SVG-Hintergrund als data-URL (ohne feste Größe: füllt jede Karte, Motiv bleibt rechts oben verankert). */
function designSVG(d) {
  const base = svgEsc(d.base), dark = mix(d.base, '#000000', 0.18), light = mix(d.base, '#FFFFFF', 0.08);
  const a = svgEsc(d.a), b = svgEsc(d.b), c = d.c ? svgEsc(d.c) : '';
  const art = MOTIFS[d.motif](a, b, c);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">` +
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>` +
    `<radialGradient id="ga"><stop offset="0" stop-color="${a}" stop-opacity=".75"/><stop offset="1" stop-color="${a}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="gb"><stop offset="0" stop-color="${b}" stop-opacity=".7"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="100%" height="100%" fill="url(#bg)"/>` +
    `<svg width="100%" height="100%" viewBox="0 0 160 100" preserveAspectRatio="xMaxYMin meet" overflow="hidden">${art}</svg></svg>`;
  return `url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}')`;
}

/** Inline-Stil für Kartenflächen (Stapel, Kacheln, Kartenansicht). */
function designStyle(card) {
  const d = cardDesign(card);
  const shade = d.fg === '#fff' ? 'text-shadow:0 1px 3px rgba(0,0,0,.35);' : 'text-shadow:0 1px 2px rgba(255,255,255,.35);';
  if (!d.motif) return { style: `background-color:${esc(d.base)};color:${d.fg}`, fg: d.fg };
  const sheen = 'linear-gradient(155deg, rgba(255,255,255,.16), rgba(255,255,255,0) 45%, rgba(0,0,0,.08))';
  return { style: `background-color:${esc(d.base)};background-image:${sheen},${designSVG(d)};background-size:100% 100%;color:${d.fg};${shade}`, fg: d.fg };
}

/** Zwei prägende Farben aus dem Kartenfoto (z. B. Logo-Farben), für Karten ohne bekannte Marke. */
async function extractPalette(src) {
  try {
    const img = await loadImage(src);
    const w = 64, h = Math.max(1, Math.round(64 * img.naturalHeight / img.naturalWidth));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data, counts = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mx - mn < 40 || mx < 50) continue; // Grau, Weiß, Schwarz auslassen: es zählen kräftige Farben
      const key = (r >> 5) + ',' + (g >> 5) + ',' + (b >> 5);
      const e = counts.get(key) || [0, 0, 0, 0]; e[0]++; e[1] += r; e[2] += g; e[3] += b; counts.set(key, e);
    }
    const out = [];
    for (const [n, r, g, b] of [...counts.values()].sort((x, y) => y[0] - x[0])) {
      if (n < w * h * 0.01) break;
      const hex = rgbHex(r / n, g / n, b / n);
      if (out.every(o => colorDist(o, hex) > 80)) out.push(hex);
      if (out.length === 3) break;
    }
    return out;
  } catch (e) { return []; }
}
