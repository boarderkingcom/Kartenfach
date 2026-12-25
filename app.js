'use strict';
/* Kartenfach – Kunden- und Bonuskarten als Web-App.
   Alle Daten bleiben lokal auf dem Gerät (IndexedDB). */

// ---------- Barcode-Formate ----------
const FORMATS = [
  { id: 'code128', label: 'Code 128 (Buchstaben & Zahlen, jede Länge)', bcid: 'code128', linear: true },
  { id: 'ean13', label: 'EAN-13 (13 Ziffern)', bcid: 'ean13', linear: true },
  { id: 'ean8', label: 'EAN-8 (8 Ziffern)', bcid: 'ean8', linear: true },
  { id: 'upca', label: 'UPC-A (12 Ziffern)', bcid: 'upca', linear: true },
  { id: 'upce', label: 'UPC-E (8 Ziffern, kurz)', bcid: 'upce', linear: true },
  { id: 'code39', label: 'Code 39', bcid: 'code39', linear: true },
  { id: 'code93', label: 'Code 93', bcid: 'code93', linear: true },
  { id: 'itf', label: 'ITF / 2 aus 5 (gerade Ziffernzahl)', bcid: 'interleaved2of5', linear: true },
  { id: 'codabar', label: 'Codabar', bcid: 'rationalizedCodabar', linear: true },
  { id: 'qr', label: 'QR-Code', bcid: 'qrcode', linear: false },
  { id: 'datamatrix', label: 'Data Matrix', bcid: 'datamatrix', linear: false },
  { id: 'pdf417', label: 'PDF417', bcid: 'pdf417', linear: false, wide: true },
  { id: 'aztec', label: 'Aztec', bcid: 'azteccode', linear: false },
  { id: 'none', label: 'Kein Barcode (nur Nummer/Foto)' }
];
const fmt = id => FORMATS.find(f => f.id === id) || FORMATS[0];

const SUGGESTIONS = [
  ['Payback', '#0046AA'], ['DeutschlandCard', '#E3000F'], ['IKEA Family', '#0058A3'],
  ['Lidl Plus', '#0050AA'], ['dm', '#002D72'], ['Rossmann', '#C8102E'], ['REWE', '#CC071E'],
  ['Kaufland', '#E10915'], ['Bio Company', '#5B8C2A'], ['Alnatura', '#7AA33A'],
  ['Decathlon', '#0082C3'], ['Douglas', '#1A1A1A'], ['Edeka', '#1C4E9D'], ['ADAC', '#FFCC00']
];
// Bekannte Karten für die Namenserkennung in Screenshots: [Anzeigename, Farbe, Suchmuster]
const BRANDS = [
  ...SUGGESTIONS.map(([n, c]) => [n, c]),
  // Katalog Deutschland & Österreich (Farbe nur als Vorschlag, lässt sich ändern)
  ['Penny', '#CD1719'], ['Netto', '#FFE500'], ['Netto Marken-Discount', '#FFE500'], ['Aldi Nord', '#00005F'], ['Aldi Süd', '#00005F'], ['Aldi', '#00005F'],
  ['Norma', '#E2001A'], ['Globus', '#004B93'], ['Marktkauf', '#1C4E9D'], ['famila', '#E30613'], ['Hit', '#E30613'],
  ['tegut', '#E30613'], ['Müller', '#F37021'], ['Budni', '#1A3F8F'], ["denn's", '#7AB51D'], ['Basic', '#7AB51D'],
  ['Thalia', '#E2001A'], ['Hugendubel', '#E8362A'], ['Weltbild', '#E2001A'], ['Tchibo', '#1E3A6E'], ['Galeria', '#1A1A1A'],
  ['Breuninger', '#1A1A1A'], ['KaDeWe', '#1A1A1A'], ['Peek & Cloppenburg', '#1A1A1A'], ['Engelhorn', '#1A1A1A'],
  ['H&M', '#E50010'], ['C&A', '#1A1A1A'], ['Esprit', '#1A1A1A'], ['s.Oliver', '#1A1A1A'], ['Tom Tailor', '#0A2240'],
  ['Takko', '#E30613'], ['KiK', '#E30613'], ['NKD', '#E30613'], ["Ernsting's family", '#E4007C'], ['TK Maxx', '#C8102E'],
  ['Depot', '#1A1A1A'], ['Butlers', '#B5121B'], ['Action', '#0050A0'], ['Woolworth', '#E30613'], ['TEDi', '#003F8A'],
  ['Thomas Philipps', '#E30613'], ['Poco', '#E30613'], ['Roller', '#E30613'], ['Höffner', '#E30613'], ['XXXLutz', '#E30613'],
  ['porta', '#E30613'], ['Möbel Kraft', '#E30613'], ['JYSK', '#143C8C'], ['Dehner', '#00843D'], ['Pflanzen-Kölle', '#00843D'],
  ['OBI', '#FF7E21'], ['Bauhaus', '#E30613'], ['Hornbach', '#F7941D'], ['toom', '#E2001A'], ['Hagebau', '#E30613'],
  ['Hellweg', '#0065A4'], ['Globus Baumarkt', '#004B93'], ['Fressnapf', '#008A43'], ['Das Futterhaus', '#E2001A'],
  ['Deichmann', '#00843D'], ['Görtz', '#1A1A1A'], ['Snipes', '#1A1A1A'], ['Intersport', '#003399'], ['SportScheck', '#E30613'],
  ['Sport 2000', '#E30613'], ['Globetrotter', '#1B4524'], ['Jack Wolfskin', '#F7A600'], ['Louis', '#D52B1E'], ['Polo Motorrad', '#E30613'],
  ['MediaMarkt', '#DF0000'], ['Saturn', '#F68B1F'], ['Expert', '#E30613'], ['Euronics', '#003D7C'], ['Conrad', '#0072BC'],
  ['Fielmann', '#1A1A1A'], ['Apollo', '#004B93'], ['Rituals', '#1A1A1A'], ['LEGO', '#E3000B'], ['Smyths Toys', '#003D7C'],
  ['Miles & More', '#0A1D3D'], ['BahnBonus', '#EC0016'], ['Shell', '#FBCE07'], ['Aral', '#0055A4'], ['Esso', '#E30613'],
  ['TotalEnergies', '#E30613'], ['JET', '#FFDD00'], ['HEM', '#E30613'], ['Starbucks', '#00704A'], ['Flaconi', '#1A1A1A'],
  ['Lidl', '#0050AA'], ['IKEA', '#0058A3'], ['Payback', '#0046AA'],
  // Österreich
  ['jö Bonus Club', '#FFD200'], ['BILLA', '#FFE500'], ['BILLA PLUS', '#E30613'], ['BIPA', '#E4007C'], ['SPAR', '#E30613'],
  ['INTERSPAR', '#E30613'], ['EUROSPAR', '#E30613'], ['Hofer', '#00005F'], ['Penny Österreich', '#CD1719'], ['MPREIS', '#E30613'],
  ['Unimarkt', '#E30613'], ['Lagerhaus', '#00843D'], ['Libro', '#E30613'], ['Pagro', '#E30613'], ['Hervis', '#E30613'],
  ['Hartlauer', '#E30613'], ['Möbelix', '#E30613'], ['kika', '#E30613'], ['Leiner', '#E30613'], ['Interio', '#1A1A1A'],
  ['Humanic', '#1A1A1A'], ['Fussl', '#003D7C'], ['Kastner & Öhler', '#1A1A1A'], ['Gerngross', '#1A1A1A'], ['ÖAMTC', '#FFD200'],
  ['OMV', '#004B93'], ['ÖBB Vorteilscard', '#E2002A'], ['Thalia Österreich', '#E2001A'], ['Zgonc', '#E30613'], ['Quester', '#E30613']
];
/** Shop-Katalog ohne doppelte Einträge, für die Suche beim Hinzufügen. */
const CATALOG = [...new Map(BRANDS.map(b => [b[0].toLowerCase(), b])).values()];
const norm = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
function catalogMatches(q, max = 12) {
  const n = norm(q);
  if (!n) return SUGGESTIONS;
  const starts = [], contains = [];
  for (const b of CATALOG) {
    const k = norm(b[0]);
    if (k === n) continue;
    if (k.startsWith(n)) starts.push(b); else if (k.includes(n)) contains.push(b);
  }
  return [...starts, ...contains].slice(0, max);
}
const suggestedColor = name => {
  const n = String(name ?? '').trim().toLowerCase();
  if (!n) return null;
  const hit = BRANDS.find(([s]) => s.toLowerCase() === n) ||
    BRANDS.find(([s]) => n.length > 2 && (s.toLowerCase().startsWith(n) || n.startsWith(s.toLowerCase())));
  return hit ? hit[1] : null;
};

/** Sucht einen bekannten Kartennamen im erkannten Text. */
function findBrand(text) {
  const t = ' ' + (text || '').toLowerCase().replace(/\s+/g, ' ') + ' ';
  // längere Namen zuerst, damit „Lidl Plus“ vor „Lidl“ gewinnt
  const sorted = [...BRANDS].sort((a, b) => b[0].length - a[0].length);
  for (const [name] of sorted) {
    const n = name.toLowerCase();
    const re = new RegExp('(^|[^a-zäöüß])' + n.replace(/[.*+?^${}()|[\]\\&']/g, m => m === '&' ? '\\s*&\\s*' : '\\' + m) + '([^a-zäöüß]|$)');
    if (re.test(t)) return name;
  }
  return null;
}

// ---------- Hilfsfunktionen ----------
const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const textValue = (value, fallback = '') => typeof value === 'string' ? value : fallback;
const safeId = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(value) ? value : null;
const safeImageUrl = value => typeof value === 'string' &&
  /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : null;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

function textColor(hex) {
  const v = parseInt(hexColor(hex).replace('#', ''), 16);
  const r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.65 ? '#000' : '#fff';
}

function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), ms);
}

function distance(a, b) {
  const R = 6371000, rad = x => x * Math.PI / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// ---------- Einstellungen ----------
const settings = {
  get viewMode() { return localStorage.getItem('kf.view') || 'grid'; },
  set viewMode(v) { localStorage.setItem('kf.view', v); },
  get autoOpen() { return localStorage.getItem('kf.autoOpen') !== '0'; },
  set autoOpen(v) { localStorage.setItem('kf.autoOpen', v ? '1' : '0'); },
  get lastBackup() { return +localStorage.getItem('kf.lastBackup') || 0; },
  set lastBackup(v) { localStorage.setItem('kf.lastBackup', String(v)); },
  get backupSnooze() { return +localStorage.getItem('kf.backupSnooze') || 0; },
  set backupSnooze(v) { localStorage.setItem('kf.backupSnooze', String(v)); },
  get hideInstall() { return localStorage.getItem('kf.hideInstall') === '1'; },
  set hideInstall(v) { localStorage.setItem('kf.hideInstall', v ? '1' : '0'); }
};

// ---------- Datenbank (IndexedDB) ----------
const db = {
  _db: null,
  open() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('kartenfach', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('cards', { keyPath: 'id' });
      req.onsuccess = () => { this._db = req.result; resolve(); };
      req.onerror = () => reject(req.error);
    });
  },
  _tx(mode) { return this._db.transaction('cards', mode).objectStore('cards'); },
  all() {
    return new Promise((resolve, reject) => {
      const req = this._tx('readonly').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  },
  put(card) {
    return new Promise((resolve, reject) => {
      const req = this._tx('readwrite').put(card);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  },
  remove(id) {
    return new Promise((resolve, reject) => {
      const req = this._tx('readwrite').delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }
};

const state = { cards: [], search: '', nearby: [], here: null, autoOpened: false };

function newCard(data = {}) {
  const c = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const name = textValue(c.name);
  const card = {
    id: safeId(c.id) || uid(),
    name,
    number: textValue(c.number),
    label: textValue(c.label),
    format: FORMATS.some(f => f.id === c.format) ? c.format : 'code128',
    color: hexColor(c.color, suggestedColor(name) || '#0A84FF'),
    notes: textValue(c.notes),
    design: typeof c.design === 'string' && Object.prototype.hasOwnProperty.call(MOTIF_NAMES, c.design) ? c.design : 'auto',
    front: safeImageUrl(c.front),
    back: safeImageUrl(c.back),
    favorite: c.favorite === true,
    archived: c.archived === true,
    useCount: Number.isFinite(c.useCount) && c.useCount >= 0 ? c.useCount : 0,
    lastUsed: Number.isFinite(c.lastUsed) && c.lastUsed >= 0 ? c.lastUsed : 0,
    stores: Array.isArray(c.stores) ? c.stores.filter(s => s && typeof s === 'object' && !Array.isArray(s) &&
      Number.isFinite(s.lat) && Number.isFinite(s.lon)).map(s => ({ lat: s.lat, lon: s.lon, name: textValue(s.name) })) : [],
    createdAt: Number.isFinite(c.createdAt) && c.createdAt >= 0 ? c.createdAt : Date.now(),
    palette: Array.isArray(c.palette) ? c.palette.filter(isHexColor).slice(0, 3) : null
  };
  if (c._noCode === true) card._noCode = true;
  if (c._fromText === true) card._fromText = true;
  return card;
}
async function saveCard(card) {
  const i = state.cards.findIndex(c => c.id === card.id);
  if (i >= 0) state.cards[i] = card; else state.cards.push(card);
  await db.put(card);
}
async function deleteCard(id) {
  state.cards = state.cards.filter(c => c.id !== id);
  await db.remove(id);
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Verkleinert ein Bild (Datei oder URL) und gibt eine JPEG-Data-URL zurück. */
async function imageToDataURL(fileOrUrl, max = 1400, quality = 0.78) {
  const url = typeof fileOrUrl === 'string' ? fileOrUrl : URL.createObjectURL(fileOrUrl);
  try {
    const img = await loadImage(url);
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', quality);
  } finally {
    if (typeof fileOrUrl !== 'string') URL.revokeObjectURL(url);
  }
}

// ---------- Prüfziffern ----------
/** GTIN-Prüfziffer (EAN-8, EAN-13, UPC-A) stimmt? */
function gtinValid(n) {
  if (!/^\d{8}$|^\d{12,13}$/.test(n)) return false;
  const d = n.split('').map(Number), check = d.pop();
  const sum = d.reverse().reduce((a, v, i) => a + v * (i % 2 ? 1 : 3), 0);
  return (10 - sum % 10) % 10 === check;
}

/** UPC-E (8 Ziffern) zu UPC-A (12 Ziffern) ausklappen. */
function upceToUpca(e) {
  if (!/^[01]\d{7}$/.test(e)) return null;
  const [ns, d1, d2, d3, d4, d5, d6, c] = e;
  let body;
  if ('012'.includes(d6)) body = d1 + d2 + d6 + '0000' + d3 + d4 + d5;
  else if (d6 === '3') body = d1 + d2 + d3 + '00000' + d4 + d5;
  else if (d6 === '4') body = d1 + d2 + d3 + d4 + '00000' + d5;
  else body = d1 + d2 + d3 + d4 + d5 + '0000' + d6;
  return ns + body + c;
}
/** UPC-A (12 Ziffern) wieder zu UPC-E zusammenfalten, wenn das geht. */
function upcaToUpce(a) {
  if (!/^[01]\d{11}$/.test(a)) return null;
  const m = a.slice(1, 6), p = a.slice(6, 11), ns = a[0], c = a[11];
  const cands = [];
  if (/^\d\d[012]00$/.test(m) && /^00\d{3}$/.test(p)) cands.push(m.slice(0, 2) + p.slice(2) + m[2]);
  if (/^\d{3}00$/.test(m) && /^000\d\d$/.test(p)) cands.push(m.slice(0, 3) + p.slice(3) + '3');
  if (/^\d{4}0$/.test(m) && /^0000\d$/.test(p)) cands.push(m.slice(0, 4) + p[4] + '4');
  if (/^0000[5-9]$/.test(p)) cands.push(m + p[4]);
  return cands.map(x => ns + x + c).find(e => upceToUpca(e) === a) || null;
}

/** Schlägt anhand der Nummer den wahrscheinlichsten Barcode-Typ vor (nur bei gültiger Prüfziffer EAN/UPC). */
function guessFormat(number) {
  const n = (number || '').replace(/[\s-]/g, '');
  if (/^\d{13}$/.test(n) && gtinValid(n)) return 'ean13';
  if (/^\d{8}$/.test(n) && gtinValid(n)) return 'ean8';
  if (/^\d{12}$/.test(n) && gtinValid(n) && !/^0{3}/.test(n)) return 'upca';
  return 'code128';
}

// ---------- Barcode zeichnen ----------
const CODE39_STD = /^[0-9A-Z \-.$\/+%]*$/;
function prepareText(number, format) {
  let t = (number || '').trim();
  if (['ean13', 'ean8', 'upca', 'upce', 'itf'].includes(format)) t = t.replace(/[\s-]/g, '');
  if (format === 'itf' && t.length % 2 === 1) t = '0' + t;
  if (format === 'codabar') {
    t = t.toUpperCase();
    if (!/^[A-D].*[A-D]$/.test(t)) t = 'A' + t + 'A';
  }
  return t;
}

/** bwip-Optionen für eine Karte; wirft, wenn die Nummer nicht zum Typ passt. */
function barcodeOptions(number, format) {
  const f = fmt(format);
  const text = prepareText(number, format);
  const o = { bcid: f.bcid, text };
  if (format === 'code93') o.includecheck = true;            // Code 93 braucht immer seine 2 Prüfzeichen
  if (format === 'code39' && !CODE39_STD.test(text)) o.bcid = 'code39ext'; // Kleinbuchstaben & Sonderzeichen
  if (f.linear) { o.height = 18; o.paddingwidth = 10; o.paddingheight = 2; }
  else o.padding = 4;
  return o;
}

/** Zeichnet den Barcode in ein Canvas. Gibt false zurück, wenn die Nummer nicht passt. */
function drawBarcode(canvas, number, format, scale = 3) {
  const f = fmt(format);
  if (!f.bcid || !number) return false;
  try {
    bwipjs.toCanvas(canvas, { ...barcodeOptions(number, format), scale });
    return true;
  } catch (e) {
    return false;
  }
}

/** Zeichnet scharf: ganze Gerätepixel pro Strich/Modul, damit die Kasse gleichmäßige Balken sieht. */
function drawBarcodeSharp(canvas, number, format, cssWidth) {
  if (!drawBarcode(canvas, number, format, 1)) return false;
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.max(1, Math.floor(cssWidth * dpr / canvas.width));
  const f = fmt(format);
  bwipjs.toCanvas(canvas, { ...barcodeOptions(number, format), scale, scaleY: f.linear ? Math.max(1, Math.round(scale / 2)) : scale });
  canvas.style.width = canvas.width / dpr + 'px';
  canvas.style.height = f.linear ? '130px' : canvas.height / dpr + 'px';
  return true;
}

// ---------- Barcode erkennen (zxing-cpp als WebAssembly) ----------
const ZXW = window.ZXingWASM;
ZXW?.prepareZXingModule({
  overrides: { locateFile: (path, prefix) => path.endsWith('.wasm') ? new URL('vendor/zxing-wasm/' + path, location.href).href : prefix + path }
});
const WASM_MAP = {
  Code128: 'code128', EAN13: 'ean13', EAN8: 'ean8', UPCA: 'upca', UPCE: 'upce', Code39: 'code39', Code39Std: 'code39',
  Code39Ext: 'code39', Code93: 'code93', ITF: 'itf', ITF14: 'itf', Codabar: 'codabar', QRCode: 'qr', QRCodeModel2: 'qr',
  MicroQRCode: 'qr', RMQRCode: 'qr', DataMatrix: 'datamatrix', PDF417: 'pdf417', CompactPDF417: 'pdf417', Aztec: 'aztec', AztecCode: 'aztec'
};
const READ_OPTS = { formats: [], tryHarder: true, tryRotate: true, tryInvert: true, tryDownscale: true, maxNumberOfSymbols: 4, textMode: 'Plain' };

/** Ergebnis des Lesers in Kartendaten umwandeln (Typ so, dass er beim Anzeigen wieder genauso aussieht). */
function resultToCode(r) {
  let number = r.text, format = WASM_MAP[r.format];
  if (!format) format = r.symbology && /^(QR|DataMatrix|Aztec|PDF417|MaxiCode)/i.test(r.format) ? 'qr' : 'code128';
  if (format === 'upce' && /^\d{12,13}$/.test(number)) {
    const a = number.length === 13 ? number.slice(1) : number;
    const e = upcaToUpce(a);
    if (e) number = e; else { number = a; format = 'upca'; }
  }
  // EAN-13 mit führender 0 ist ein UPC-A (gleiches Strichbild) – als UPC-A mit 12 Ziffern ablegen
  if (format === 'ean13' && /^0\d{12}$/.test(number)) { number = number.slice(1); format = 'upca'; }
  if (format === 'upca' && /^0\d{12}$/.test(number)) number = number.slice(1);
  return { number, format };
}

/** Die Bildpunkte eines Bildes/Canvas als ImageData (verkleinert auf max Pixel). */
function toImageData(img, max = 2000, rect = [0, 0, 1, 1]) {
  const w0 = img.naturalWidth || img.videoWidth || img.width, h0 = img.naturalHeight || img.videoHeight || img.height;
  const sw = w0 * rect[2], sh = h0 * rect[3];
  const s = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.round(sw * s); c.height = Math.round(sh * s);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, w0 * rect[0], h0 * rect[1], sw, sh, 0, 0, c.width, c.height);
  return ctx.getImageData(0, 0, c.width, c.height);
}

/** Farben umkehren (für helle Codes auf dunklem Grund, die der Leser bei Strichcodes sonst übersieht). */
function invertImageData(data) {
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = 255 - d[i]; d[i + 1] = 255 - d[i + 1]; d[i + 2] = 255 - d[i + 2]; }
  return data;
}

/** Größter gefundener Code gewinnt (kleine Codes im Hintergrund stören nicht). */
function bestResult(results) {
  const area = r => { const p = r.position; if (!p) return 0;
    return Math.abs((p.topRight.x - p.topLeft.x) * (p.bottomLeft.y - p.topLeft.y)) + Math.hypot(p.topRight.x - p.topLeft.x, p.topRight.y - p.topLeft.y); };
  return results.filter(r => r.isValid !== false && r.text).sort((a, b) => area(b) - area(a))[0] || null;
}

/** Sucht einen Barcode auf einem Foto/Screenshot (ganzes Bild in zwei Größen, dann Ausschnitte). */
async function detectInImage(file) {
  if (!ZXW) return null;
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const attempts = [
      [2000, [0, 0, 1, 1]], [1000, [0, 0, 1, 1]],
      [1600, [0, 0.15, 1, 0.5]], [1600, [0, 0.35, 1, 0.5]], [1600, [0, 0.5, 1, 0.5]], [1600, [0, 0, 1, 0.5]],
      [2600, [0.05, 0.25, 0.9, 0.5]]
    ];
    attempts.push([2000, [0, 0, 1, 1], true]); // zuletzt: helle Striche auf dunklem Grund (Dunkelmodus)
    for (const [max, rect, invert] of attempts) {
      try {
        const data = toImageData(img, max, rect);
        if (invert) invertImageData(data);
        const best = bestResult(await ZXW.readBarcodes(data, READ_OPTS));
        if (best) return resultToCode(best);
      } catch (e) { /* nächster Versuch */ }
    }
    return null;
  } catch (e) {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---------- Texterkennung (Kartenname, Nummer) ----------
let ocrWorkerPromise = null;
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const sc = document.createElement('script');
    sc.src = src; sc.onload = resolve; sc.onerror = reject;
    document.head.appendChild(sc);
  });
}
function getOCR() {
  if (!ocrWorkerPromise) {
    const base = new URL('vendor/ocr/', location.href).href;
    ocrWorkerPromise = (async () => {
      if (!window.Tesseract) await loadScript('vendor/ocr/tesseract.min.js');
      return Tesseract.createWorker('deu', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true });
    })().catch(e => { ocrWorkerPromise = null; throw e; });
  }
  return ocrWorkerPromise;
}

/** Graustufen + invertiert, damit helle Schrift auf dunklem Grund lesbar wird. */
async function invertedGray(url) {
  const img = await loadImage(url);
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, c.width, c.height), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    const g = 255 - (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
    px[i] = px[i + 1] = px[i + 2] = g;
  }
  ctx.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
}

const UI_WORDS = /^details?$|klarna|kundenkarte|mitgliedskarte|bonuskarte|treuekarte|karte anzeigen|karten|teilen|bearbeiten|fertig|zurück|wallet|barcode|nummer|helligkeit|scannen|hinzufügen|einstellungen|^lte$|^5g$|%|@|www\.|https?:/i;

/** Liest Text aus dem Bild und leitet Kartenname und angezeigte Kundennummer ab. */
async function readCardText(file) {
  try {
    const worker = await getOCR();
    const url = await imageToDataURL(file, 1400, 0.9);
    const width = (await loadImage(url)).naturalWidth || 1;
    // Zweimal lesen: normal und invertiert (weiße Schrift auf farbiger Karte)
    const results = [await worker.recognize(url), await worker.recognize(await invertedGray(url))];
    const text = results.map(r => r.data.text || '').join('\n');
    const lines = results.flatMap(r => (r.data.lines || []).map(l => {
      // Logo links (kleines Symbol) und Knöpfe wie „Details“ entfernen
      let words = (l.words || []).filter(w => w.text.trim() && !UI_WORDS.test(w.text.trim()));
      const right = words.filter(w => w.bbox.x0 > width * 0.19);
      if (right.length && right.length < words.length && words.some(w => w.bbox.x0 < width * 0.18)) {
        const left = words.filter(w => w.bbox.x0 < width * 0.18);
        // linkes Wort nur behalten, wenn es direkt anschließt (kein Logo-Abstand)
        if (left.every(w => right[0].bbox.x0 - w.bbox.x1 > width * 0.03)) words = right;
      }
      return {
        text: (words.length ? words.map(w => w.text).join(' ') : l.text).trim().replace(/\s+/g, ' '),
        raw: l.text.trim(), h: l.bbox.y1 - l.bbox.y0, y: l.bbox.y0,
        conf: words.length ? words.reduce((a, w) => a + w.confidence, 0) / words.length : l.confidence
      };
    }));
    const imgH = Math.max(1, ...lines.map(l => l.y + l.h));

    let name = findBrand(text);
    if (!name) {
      const cand = lines.filter(l => l.conf > 50 && /[a-zäöüßčřšžéèáàóòúíñ]{2,}/i.test(l.text) && l.text.length <= 40 &&
        !UI_WORDS.test(l.text) && !/^\d{1,2}[:.]\d{2}/.test(l.text) && (l.text.match(/\d/g) || []).length < 4 &&
        l.y < imgH * 0.6);
      // Oberste passende Zeile (Kopf der Karte), bei Gleichstand die größere Schrift
      cand.sort((a, b) => (a.y - b.y) || (b.h - a.h));
      name = cand[0]?.text.replace(/[^\p{L}\p{N} &'+.-]/gu, '').trim() || '';
    }

    // Angezeigte Kundennummer: unterste Zeile mit Ziffern (z. B. „285 966 606 501“ oder „XUFX 4K5R“)
    const numLines = lines.filter(l => /\d/.test(l.raw) && /^[A-Z0-9][A-Z0-9 .\/-]{3,}$/i.test(l.raw) &&
      l.raw.replace(/[^A-Z0-9]/gi, '').length >= 5 && !/^\d{1,2}[:.]\d{2}/.test(l.raw));
    numLines.sort((a, b) => b.y - a.y);
    const label = numLines[0]?.raw || '';
    return { name, label, number: label.replace(/[^A-Z0-9]/gi, '') };
  } catch (e) {
    return { name: '', label: '', number: '' };
  }
}

/** Kartenfarbe aus dem Kopfbereich des Screenshots lesen (erste kräftige Farbe von oben). */
async function sampleColor(file) {
  try {
    const url = await imageToDataURL(file, 300, 0.9);
    const img = await loadImage(url);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
    const px = (x, y) => ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data;
    const isColor = ([r, g, b]) => Math.max(r, g, b) >= 40 && Math.min(r, g, b) <= 225;
    let top = -1;
    for (let y = Math.round(c.height * 0.02); y < c.height * 0.45; y += 2) {
      if (isColor(px(c.width * 0.5, y))) { top = y; break; }
    }
    if (top < 0) return null;
    // Häufigste Farbe im Kopfband (Text und Logo fallen so heraus)
    const counts = new Map();
    for (let y = top + 2; y < top + c.height * 0.08; y += 2) {
      for (let x = c.width * 0.2; x < c.width * 0.95; x += 3) {
        const [r, g, b] = px(x, y);
        if (!isColor([r, g, b])) continue;
        const key = [r, g, b].map(v => v >> 3).join(',');
        const e = counts.get(key) || { n: 0, r: 0, g: 0, b: 0 };
        e.n++; e.r += r; e.g += g; e.b += b; counts.set(key, e);
      }
    }
    const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
    if (best) return '#' + [best.r, best.g, best.b].map(v => Math.round(v / best.n).toString(16).padStart(2, '0')).join('');
  } catch (e) {}
  return null;
}

/** Barcode + Text aus einem Screenshot zusammenführen. */
async function analyzeScreenshot(file) {
  const [code, info, color] = await Promise.all([detectInImage(file), readCardText(file), sampleColor(file)]);
  const number = code?.number || info.number || '';
  const format = code?.format || (info.number ? guessFormat(info.number) : 'none');
  return { name: info.name, number, format, label: info.label, color, fromBarcode: !!code, fromText: !code && !!info.number };
}

/** Kamera-Scanner im Vollbild. Liest laufend Bilder der Kamera; Strichcodes zählen erst, wenn sie zweimal gleich gelesen wurden. */
function openScanner(hint = 'Barcode in den Rahmen halten') {
  return new Promise(resolve => {
    if (!ZXW || !navigator.mediaDevices?.getUserMedia) {
      toast('Kamera-Scanner wird hier nicht unterstützt.');
      return resolve(null);
    }
    const el = document.createElement('div');
    el.className = 'scanner';
    el.innerHTML = `<video playsinline muted autoplay></video><div class="frame"></div>
      <div class="bar"><div>${esc(hint)}</div><button type="button">Abbrechen</button></div>`;
    document.body.appendChild(el);
    const video = el.querySelector('video');
    let done = false, stream = null, last = null, round = 0;
    const finish = res => {
      if (done) return; done = true;
      stream?.getTracks().forEach(t => t.stop());
      el.remove();
      resolve(res);
    };
    el.querySelector('button').onclick = () => finish(null);
    const loop = async () => {
      if (done) return;
      if (video.readyState >= 2 && video.videoWidth) {
        try {
          // Abwechselnd die Bildmitte (schnell, scharf) und das ganze Bild lesen
          const rect = round++ % 2 ? [0, 0, 1, 1] : [0.1, 0.25, 0.8, 0.5];
          const data = toImageData(video, 1280, rect);
          if (round % 6 === 5) invertImageData(data); // ab und zu: helle Striche auf dunklem Display
          const best = bestResult(await ZXW.readBarcodes(data, { ...READ_OPTS, maxNumberOfSymbols: 1 }));
          if (best) {
            const code = resultToCode(best);
            const linear = fmt(code.format).linear;
            if (!linear || (last && last.number === code.number && last.format === code.format)) {
              if (navigator.vibrate) navigator.vibrate(60);
              return finish(code);
            }
            last = code;
          }
        } catch (e) { /* weiter */ }
      }
      requestAnimationFrame(loop);
    };
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      .then(s => {
        stream = s;
        if (done) return s.getTracks().forEach(t => t.stop());
        video.srcObject = s;
        video.play().catch(() => {});
        loop();
      })
      .catch(() => {
        toast('Kein Kamerazugriff. Bitte in den Einstellungen erlauben.', 3500);
        finish(null);
      });
  });
}

function pickFiles({ multiple = false } = {}) {
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*'; input.multiple = multiple;
    input.onchange = () => resolve([...(input.files || [])]);
    input.click();
  });
}

// ---------- Teilen per Link ----------
const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function encodeShare(cards) {
  const payload = { v: 1, cards: cards.map(c => ({ n: c.name, k: c.number, l: c.label || undefined, f: c.format, c: c.color, o: c.notes || undefined,
    d: c.design && c.design !== 'auto' ? c.design : undefined, p: c.palette?.length ? c.palette : undefined })) };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  if (window.CompressionStream) {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    let bin = ''; for (const b of buf) bin += String.fromCharCode(b);
    return 'z' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  return 'j' + b64url(bytes);
}

async function decodeShare(code) {
  const kind = code[0], bytes = fromB64url(code.slice(1));
  let text;
  if (kind === 'z') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    text = await new Response(stream).text();
  } else {
    text = new TextDecoder().decode(bytes);
  }
  const data = JSON.parse(text);
  if (!data || !Array.isArray(data.cards)) throw new Error('Invalid share');
  return data.cards.map(c => {
    if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('Invalid card');
    return newCard({ name: c.n || 'Karte', number: c.k || '', label: c.l || '', format: c.f || 'code128', color: c.c, notes: c.o || '',
      design: c.d || 'auto', palette: Array.isArray(c.p) ? c.p : undefined });
  });
}

async function shareCards(cards) {
  if (!cards.length) return toast('Keine Karten ausgewählt.');
  const code = await encodeShare(cards);
  const url = location.origin + location.pathname + '#import=' + code;
  const title = cards.length === 1 ? `Kundenkarte: ${cards[0].name}` : `${cards.length} Kundenkarten`;
  if (navigator.share) {
    try { await navigator.share({ title, text: `${title} für Kartenfach – Link antippen zum Übernehmen:`, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  await navigator.clipboard?.writeText(url);
  toast('Link kopiert – jetzt in WhatsApp oder Nachrichten einfügen.', 3000);
}

/** Zeigt Karten als QR-Code, den ein anderes Handy mit Kartenfach scannt.
    Viele Karten werden auf mehrere QR-Codes verteilt, damit die Kamera sie sicher lesen kann. */
async function showShareQR(cards) {
  if (!cards.length) return toast('Keine Karten ausgewählt.');
  const base = location.origin + location.pathname + '#import=';
  const parts = [];
  let cur = [];
  for (const c of cards) {
    const test = [...cur, c];
    if (cur.length && (base + await encodeShare(test)).length > 900) { parts.push(cur); cur = [c]; }
    else cur = test;
  }
  if (cur.length) parts.push(cur);
  const urls = await Promise.all(parts.map(async p => base + await encodeShare(p)));
  const body = document.createElement('div');
  let i = 0;
  const draw = () => {
    const canvas = document.createElement('canvas');
    try { bwipjs.toCanvas(canvas, { bcid: 'qrcode', text: urls[i], scale: 4, eclevel: 'L', paddingwidth: 2, paddingheight: 2 }); }
    catch (e) { body.innerHTML = '<p class="hint" style="margin:0 6px">Dieser QR-Code konnte nicht erstellt werden. Bitte als Link schicken.</p>'; return; }
    const n = parts[i].length;
    body.innerHTML = `<div class="qr-box"></div>
      <p class="hint" style="margin:14px 6px 6px;text-align:center">${parts.length > 1 ? `<b>QR-Code ${i + 1} von ${parts.length}</b> · ` : ''}${n === 1 ? esc(parts[i][0].name) : n + ' Karten'}</p>
      ${parts.length > 1 ? `<div style="display:flex;gap:10px"><button class="btn secondary" id="qr-prev" ${i === 0 ? 'disabled' : ''}>‹ Zurück</button><button class="btn primary" id="qr-next" ${i === parts.length - 1 ? 'disabled' : ''}>Nächster ›</button></div>
        <p class="hint" style="margin:10px 6px 0">Nach jedem Übernehmen auf dem anderen Handy erneut „QR-Code scannen“ wählen und hier „Nächster“ tippen.</p>` : ''}
      <p class="hint" style="margin:12px 6px 0">Auf dem anderen iPhone: <b>Kartenfach öffnen → ＋ → Karten empfangen → QR-Code scannen</b>.</p>`;
    body.querySelector('.qr-box').appendChild(canvas);
    $('#qr-prev', body)?.addEventListener('click', () => { i--; draw(); });
    $('#qr-next', body)?.addEventListener('click', () => { i++; draw(); });
  };
  draw();
  keepAwake(true);
  openSheet({ title: 'Per QR-Code übertragen', left: 'Fertig', body, onClose: () => { if (!history.state?.card) keepAwake(false); } });
}

function extractImportCode(text) {
  const m = /#import=([A-Za-z0-9_-]+)/.exec(text || '');
  return m ? m[1] : null;
}

// ---------- Sicherung ----------
async function exportBackup() {
  const blob = new Blob([JSON.stringify({ kartenfach: 1, exportedAt: new Date().toISOString(), cards: state.cards })], { type: 'application/json' });
  const name = `Kartenfach-Sicherung-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Kartenfach-Sicherung' }); backupDone(); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  backupDone();
}

function backupDone() {
  settings.lastBackup = Date.now();
  toast('Sicherung erstellt ✓');
  if (!history.state?.card && !$('.sheet-backdrop')) renderList();
}

const DAY = 864e5;
/** Monatliche Erinnerung: 30 Tage nach der letzten Sicherung (bzw. der ersten Karte), „Später“ = 7 Tage Ruhe. */
function backupDue() {
  const cards = state.cards;
  if (!cards.length) return false;
  const ref = settings.lastBackup || Math.min(...cards.map(c => c.createdAt || Date.now()));
  if (Date.now() - ref < 30 * DAY) return false;
  return Date.now() - settings.backupSnooze > 7 * DAY;
}
function lastBackupText() {
  const t = settings.lastBackup;
  if (!t) return 'noch nie';
  const d = Math.floor((Date.now() - t) / DAY);
  return d === 0 ? 'heute' : d === 1 ? 'gestern' : `vor ${d} Tagen`;
}

function cardsFromBackup(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.cards) ||
    (data.kartenfach !== undefined && data.kartenfach !== 1)) throw new Error('Invalid backup');
  return data.cards.map(c => {
    if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('Invalid card');
    return newCard({ ...c, id: uid() });
  });
}

function importBackupFile() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = 'application/json,.json';
  input.onchange = async () => {
    const file = input.files?.[0]; if (!file) return;
    try {
      const cards = cardsFromBackup(JSON.parse(await file.text()));
      openImportReview(cards, { title: 'Sicherung laden' });
    } catch (e) { toast('Die Datei ist keine Kartenfach-Sicherung.'); }
  };
  input.click();
}

// ---------- Ansichten ----------
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) {}
}

const activeCards = () => state.cards.filter(c => !c.archived);

function sortedCards() {
  const q = state.search.trim().toLowerCase();
  return activeCards()
    .filter(c => !q || c.name.toLowerCase().includes(q) || (c.number || '').toLowerCase().includes(q) || (c.label || '').replace(/\s/g, '').toLowerCase().includes(q.replace(/\s/g, '')))
    .sort((a, b) => a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }));
}

/** Oben: VIP-Karten (immer), dann die meistgenutzten – zusammen mindestens 4 Plätze. */
function topCards() {
  const vip = activeCards().filter(c => c.favorite)
    .sort((a, b) => (b.useCount - a.useCount) || a.name.localeCompare(b.name, 'de'));
  const used = activeCards().filter(c => !c.favorite && c.useCount > 0)
    .sort((a, b) => (b.useCount - a.useCount) || (b.lastUsed - a.lastUsed));
  return [...vip, ...used].slice(0, Math.max(4, vip.length));
}

/** Karte im Wallet-Stapel: oben Name, unten Nummer – im Stapel sieht man nur den Kopf. */
function walletCardHTML(c) {
  const front = safeImageUrl(c.front);
  const photo = front && fmt(c.format).id === 'none';
  const style = photo ? `background-color:${hexColor(c.color)};background-image:linear-gradient(rgba(0,0,0,.35),transparent 40%,rgba(0,0,0,.45)),url('${front}');color:#fff`
    : designStyle(c).style;
  const right = (c.favorite ? '<span class="vip">VIP</span>' : '') + (c.stores?.length ? '<span class="pin">📍</span>' : '');
  const num = c.label || (c.number ? formatNumber(c.number) : '');
  return `<button class="wcard${photo ? ' photo' : ''}" data-open="${esc(c.id)}" data-swipe="${esc(c.id)}" style="${style}">
    <span class="whead"><span class="name">${esc(c.name)}</span><span class="wright">${right}</span></span>
    <span class="wfoot">${esc(num)}</span></button>`;
}
const cardsHTML = (list, extra = '') => settings.viewMode === 'list'
  ? `<div class="grid list" ${extra}>${list.map(tileHTML).join('')}</div>`
  : `<div class="stack" ${extra}>${list.map(walletCardHTML).join('')}</div>`;

function tileHTML(c) {
  const front = safeImageUrl(c.front);
  const photo = front && fmt(c.format).id === 'none';
  const style = photo ? `background-color:${hexColor(c.color)};background-image:url('${front}');color:#fff` : designStyle(c).style;
  const badges = (c.favorite ? '<span class="vip">VIP</span>' : '') + (c.stores?.length ? ' 📍' : '');
  return `<button class="tile${photo ? ' photo' : ''}" data-open="${esc(c.id)}" data-swipe="${esc(c.id)}" style="${style}">
    <span class="badges">${badges}</span><span class="name">${esc(c.name)}</span></button>`;
}

function renderList() {
  keepAwake(false);
  const app = $('#app');
  const cards = sortedCards();
  const active = activeCards();
  const archivedCount = state.cards.length - active.length;
  const top = !state.search && (active.length > 4 || active.some(c => c.favorite)) ? topCards() : [];
  const showInstall = isIOS() && !isStandalone() && !settings.hideInstall;
  app.innerHTML = `
    <header class="top">
      <div class="top-row">
        <h1>Kartenfach</h1>
        <button class="icon-btn" id="menu" aria-label="Menü">⚙︎</button>
        <button class="icon-btn filled" id="add" aria-label="Karte hinzufügen">+</button>
      </div>
      ${active.length ? `<input class="search" id="search" type="search" placeholder="Karte suchen" value="${esc(state.search)}" autocomplete="off">` : ''}
    </header>
    <main>
      ${showInstall ? `<div class="group"><div class="row"><span class="lbl" style="font-size:15px">📲 <b>Auf den Home-Bildschirm legen:</b> unten auf <b>Teilen</b> tippen, dann <b>„Zum Home-Bildschirm“</b>. Dann startet Kartenfach wie eine App.</span><button class="link-btn" id="hide-install">OK</button></div></div>` : ''}
      ${backupDue() ? `<div class="group banner"><div class="row" style="display:block">
          <b>💾 Zeit für eine Sicherung</b><br><span style="color:var(--muted);font-size:15px">Letzte Sicherung: ${lastBackupText()}. Deine Karten liegen nur auf diesem iPhone. Speichere die Sicherung z.&nbsp;B. in iCloud Drive.</span>
          <div style="display:flex;gap:10px;margin-top:10px"><button class="btn primary" id="backup-now" style="margin:0">Jetzt sichern</button><button class="btn secondary" id="backup-later" style="margin:0">Später</button></div>
        </div></div>` : ''}
      ${state.nearby.length && !state.search ? `<div class="near"><div class="section-title">📍 Du bist gerade hier</div>${cardsHTML(state.nearby)}</div>` : ''}
      ${top.length ? `<div class="section-title">${top.some(c => c.favorite) ? 'VIP & meistgenutzt' : 'Meistgenutzt'}</div>${cardsHTML(top, 'style="margin-bottom:18px"')}` : ''}
      ${active.length ? `${top.length ? '<div class="section-title">Alle Karten (A–Z)</div>' : ''}${cardsHTML(cards)}
        ${!cards.length ? '<p class="empty">Keine Karte gefunden.</p>' : ''}
        <p class="tip" style="margin-top:18px">Tipp: Karte nach <b>links</b> wischen = VIP oben fixieren · nach <b>rechts</b> = archivieren oder löschen</p>
        ${archivedCount ? `<button class="btn secondary" id="open-archive" style="margin-top:14px">🗄 Archiv (${archivedCount})</button>` : ''}` : `
        <div class="empty"><div class="big">💳</div><h3>Noch keine Karten</h3>
          <p>Scanne den Barcode deiner Kundenkarte, lies ihn aus einem Foto oder tippe die Nummer ein.</p>
          <button class="btn primary" id="first">Erste Karte hinzufügen</button>
          <button class="btn secondary" id="bulk-empty">Aus Screenshots importieren (z.&nbsp;B. Klarna)</button>
        </div>`}
    </main>`;

  app.querySelectorAll('[data-open]').forEach(b => {
    b.onclick = () => { if (!b._swiped) openCard(b.dataset.open, { from: b }); };
    bindSwipe(b);
  });
  $('#open-archive')?.addEventListener('click', openArchive);
  $('#backup-now')?.addEventListener('click', exportBackup);
  $('#backup-later')?.addEventListener('click', () => { settings.backupSnooze = Date.now(); renderList(); toast('Ich erinnere dich in einer Woche wieder.'); });
  $('#add').onclick = openAddMenu;
  $('#menu').onclick = openSettingsMenu;
  $('#first')?.addEventListener('click', () => openEditor(null));
  $('#bulk-empty')?.addEventListener('click', bulkImport);
  $('#hide-install')?.addEventListener('click', () => { settings.hideInstall = true; renderList(); });
  const s = $('#search');
  if (s) s.oninput = () => {
    state.search = s.value;
    const pos = s.selectionStart;
    renderList();
    const n = $('#search'); n.focus(); n.setSelectionRange(pos, pos);
  };
}

// ---------- Wischgesten ----------
/** Links wischen: VIP an/aus. Rechts wischen: archivieren oder löschen. */
function bindSwipe(el) {
  let x0 = 0, y0 = 0, dx = 0, active = false, horizontal = null;
  const reset = () => { el.style.transition = 'transform .2s'; el.style.transform = ''; el.removeAttribute('data-hint'); };
  el.addEventListener('touchstart', e => {
    const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; active = true; horizontal = null;
    el._swiped = false; el.style.transition = 'none';
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!active) return;
    const t = e.touches[0]; dx = t.clientX - x0; const dy = t.clientY - y0;
    if (horizontal === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) horizontal = Math.abs(dx) > Math.abs(dy);
    if (!horizontal) return;
    e.preventDefault();
    el.style.transform = `translateX(${Math.max(-110, Math.min(110, dx))}px)`;
    el.setAttribute('data-hint', dx < -50 ? 'vip' : dx > 50 ? 'remove' : '');
  }, { passive: false });
  const end = () => {
    if (!active) return; active = false;
    const card = state.cards.find(c => c.id === el.dataset.swipe);
    if (horizontal && Math.abs(dx) > 70 && card) {
      el._swiped = true; setTimeout(() => (el._swiped = false), 400);
      if (navigator.vibrate) navigator.vibrate(30);
      reset();
      if (dx < 0) toggleVip(card); else openRemoveSheet(card);
    } else reset();
  };
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
}

async function toggleVip(card) {
  card.favorite = !card.favorite;
  await saveCard(card);
  renderList();
  toast(card.favorite ? `⭐ ${card.name} ist jetzt VIP und steht oben` : `${card.name} ist kein VIP mehr`);
}

function openRemoveSheet(card) {
  const s = openSheet({ title: card.name, left: 'Abbrechen', body: `
    <div class="group menu">
      <button class="row action" data-r="archive">🗄 Archivieren <span style="color:var(--muted);font-size:14px;margin-left:auto">ausblenden, wiederherstellbar</span></button>
      <button class="row action" data-r="delete" style="color:var(--danger)">🗑 Endgültig löschen</button>
    </div>` });
  s.body.querySelector('[data-r="archive"]').onclick = async () => {
    card.archived = true; card.favorite = false; await saveCard(card); s.close(); renderList();
    toast(`${card.name} archiviert – wiederherstellen unten unter „Archiv“`, 3500);
  };
  s.body.querySelector('[data-r="delete"]').onclick = async () => {
    if (!confirm(`„${card.name}“ endgültig löschen? Das kann nicht rückgängig gemacht werden.`)) return;
    await deleteCard(card.id); s.close(); renderList(); toast(`${card.name} gelöscht`);
  };
}

function openArchive() {
  const list = state.cards.filter(c => c.archived).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const body = document.createElement('div');
  const draw = () => {
    const items = state.cards.filter(c => c.archived).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    body.innerHTML = items.length ? `<div class="group">${items.map(c => `<div class="row">
        <span class="thumb" style="background:${hexColor(c.color)};width:46px;height:30px"></span>
        <span class="lbl">${esc(c.name)}</span>
        <button class="link-btn" data-restore="${esc(c.id)}" style="min-width:0">Zurückholen</button>
        <button class="link-btn" data-del="${esc(c.id)}" style="min-width:0;color:var(--danger)">Löschen</button></div>`).join('')}</div>
      <p class="hint">Archivierte Karten sind ausgeblendet, bleiben aber gespeichert.</p>` : '<p class="hint" style="margin:0 6px">Das Archiv ist leer.</p>';
    body.querySelectorAll('[data-restore]').forEach(b => (b.onclick = async () => {
      const c = state.cards.find(x => x.id === b.dataset.restore); c.archived = false; await saveCard(c); draw(); renderList(); toast(`${c.name} ist zurück`);
    }));
    body.querySelectorAll('[data-del]').forEach(b => (b.onclick = async () => {
      const c = state.cards.find(x => x.id === b.dataset.del);
      if (!confirm(`„${c.name}“ endgültig löschen?`)) return;
      await deleteCard(c.id); draw(); renderList();
    }));
  };
  draw();
  openSheet({ title: `Archiv (${list.length})`, left: 'Fertig', body });
}

/** Weicher Übergang (Karte fliegt nach oben und klappt auf), wo der Browser es kann. */
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function morph(fromEl, update, toSelector) {
  if (!document.startViewTransition || reduceMotion() || !fromEl) return update();
  fromEl.style.viewTransitionName = 'kf-card';
  const t = document.startViewTransition(() => {
    fromEl.style.viewTransitionName = '';
    update();
    const to = toSelector && $(toSelector);
    if (to) to.style.viewTransitionName = 'kf-card';
  });
  t.finished.finally(() => document.querySelectorAll('[style*="view-transition-name"]').forEach(e => (e.style.viewTransitionName = '')));
}

async function openCard(id, { push = true, from = null } = {}) {
  const card = state.cards.find(c => c.id === id);
  if (!card) return renderList();
  card.useCount = (card.useCount || 0) + 1;
  card.lastUsed = Date.now();
  saveCard(card);
  if (push) history.pushState({ card: id }, '', '#karte');
  morph(from, () => renderCard(card), '.face');
}

function renderCard(card) {
  keepAwake(true);
  const f = fmt(card.format);
  const front = safeImageUrl(card.front);
  const back = safeImageUrl(card.back);
  const { style: faceStyle, fg } = designStyle(card);
  const app = $('#app');
  app.innerHTML = `
    <div class="show">
      <header class="top"><div class="top-row">
        <button class="link-btn" id="back">‹ Karten</button>
        <h2></h2>
        <button class="link-btn" id="edit" style="text-align:right">Bearbeiten</button>
      </div></header>
      <div class="face" data-id="${esc(card.id)}" style="${faceStyle}">
        <div class="title">${esc(card.name)} ${card.favorite ? '<span class="vip">VIP</span>' : ''}</div>
        <div id="code-slot" style="width:100%"></div>
        ${card.number ? `<div class="number">${esc(card.label || formatNumber(card.number))}</div>
          <button class="chip-btn" id="copy" style="color:${fg}">Nummer kopieren</button>` : ''}
      </div>
      <p class="tip">Kasse scannt nicht? Strichcode antippen (groß) und Helligkeit im Kontrollzentrum hochdrehen.</p>
      ${front || back ? `<div class="section-title" style="margin:14px 20px 6px">Fotos</div><div class="photos">
        ${front ? `<img src="${front}" data-view="front" alt="Vorderseite">` : ''}
        ${back ? `<img src="${back}" data-view="back" alt="Rückseite">` : ''}</div>` : ''}
      ${card.notes ? `<main><div class="section-title">Notizen</div><div class="group"><div class="row" style="white-space:pre-wrap">${esc(card.notes)}</div></div></main>` : ''}
      <main>
        <div class="section-title">Filialen</div>
        <div class="group">
          ${(card.stores || []).map((s, i) => `<div class="row"><span class="lbl">📍 ${esc(s.name)}</span><button class="link-btn" data-del-store="${i}" style="color:var(--danger);min-width:0">Entfernen</button></div>`).join('')}
          <button class="row action" id="add-store">＋ Aktuellen Standort als Filiale merken</button>
        </div>
        <p class="hint">Öffnest du Kartenfach in einer gemerkten Filiale, geht diese Karte automatisch auf.</p>
        <div class="group">
          <button class="row action" id="fav">${card.favorite ? '☆ VIP entfernen' : '⭐ Als VIP oben fixieren'}</button>
          <button class="row action" id="share">↗︎ Karte teilen (Familie, Freunde)</button>
          <button class="row action" id="qr">▦ Per QR-Code an ein anderes Handy</button>
          <button class="row action" id="widget">📲 Als Widget oder Symbol auf den Startbildschirm</button>
          <button class="row action" id="archive">🗄 ${card.archived ? 'Aus dem Archiv zurückholen' : 'Archivieren'}</button>
        </div>
      </main>
    </div>`;

  fillCode($('#code-slot'), card);

  $('#back').onclick = () => history.back();
  $('#edit').onclick = () => openEditor(card);
  $('#copy')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText((card.label || card.number).replace(/\s+/g, '')); toast('Nummer kopiert'); } catch (e) {}
  });
  app.querySelectorAll('[data-view]').forEach(img => (img.onclick = () => openViewer(card[img.dataset.view])));
  app.querySelectorAll('[data-del-store]').forEach(b => (b.onclick = async () => {
    card.stores.splice(+b.dataset.delStore, 1);
    await saveCard(card); renderCard(card);
  }));
  $('#add-store').onclick = () => {
    if (!navigator.geolocation) return toast('Standort wird hier nicht unterstützt.');
    toast('Standort wird ermittelt …', 4000);
    navigator.geolocation.getCurrentPosition(async pos => {
      const name = `${card.name} – ${new Date().toLocaleDateString('de-DE')}`;
      card.stores = card.stores || [];
      card.stores.push({ lat: pos.coords.latitude, lon: pos.coords.longitude, name });
      await saveCard(card); renderCard(card); toast('Filiale gemerkt 📍');
    }, () => toast('Kein Standortzugriff. Bitte in den Einstellungen erlauben.', 3500),
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  };
  $('#fav').onclick = async () => { card.favorite = !card.favorite; await saveCard(card); renderCard(card); };
  $('#share').onclick = () => shareCards([card]);
  $('#qr').onclick = () => showShareQR([card]);
  $('#widget').onclick = () => openWidgetHelp(card);
  $('#archive').onclick = async () => {
    card.archived = !card.archived; if (card.archived) card.favorite = false;
    await saveCard(card); toast(card.archived ? `${card.name} archiviert` : `${card.name} ist zurück`);
    history.back();
  };
  window.scrollTo(0, 0);
}

/** Direktlink, der die Karte sofort zeigt – enthält die Kartendaten selbst, braucht also keinen Speicher. */
async function cardLink(card) {
  return location.origin + location.pathname + '#zeige=' + await encodeShare([card]);
}

async function openWidgetHelp(card) {
  const url = await cardLink(card);
  const body = document.createElement('div');
  body.innerHTML = `<p class="hint" style="margin:0 6px 14px">Ein Tipp auf das Widget oder Symbol öffnet sofort <b>${esc(card.name)}</b> mit Barcode. So geht es mit der Kurzbefehle-App (ist auf jedem iPhone):</p>
    <div class="group steps">
      <div class="row"><span class="num">1</span><span class="lbl">Unten auf <b>„Link kopieren“</b> tippen.</span></div>
      <div class="row"><span class="num">2</span><span class="lbl"><b>Kurzbefehle</b> öffnen → <b>＋</b> → Aktion <b>„URL öffnen“</b> suchen → Link einfügen.</span></div>
      <div class="row"><span class="num">3</span><span class="lbl">Oben den Namen tippen, z.&nbsp;B. „${esc(card.name)}“, und ein Symbol wählen.</span></div>
      <div class="row"><span class="num">4</span><span class="lbl"><b>Widget:</b> Startbildschirm gedrückt halten → <b>Bearbeiten → Widget hinzufügen → Kurzbefehle</b>.<br><b>Oder Symbol:</b> im Kurzbefehl <b>Teilen → Zum Home-Bildschirm</b>.</span></div>
    </div>
    <button class="btn primary" id="copy-link">Link kopieren</button>
    <p class="hint" style="margin-top:12px">Der Link enthält Name und Nummer der Karte. Gib ihn nur an Leute weiter, die die Karte nutzen dürfen.</p>`;
  openSheet({ title: 'Widget & Startbildschirm', left: 'Fertig', body });
  $('#copy-link', body).onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast('Link kopiert ✓ – jetzt in Kurzbefehle einfügen', 3000); }
    catch (e) { prompt('Link kopieren:', url); }
  };
}

/** Schnellansicht für einen Direktlink (#zeige=…), z. B. aus einem Kurzbefehl-Widget. */
function renderQuick(card) {
  keepAwake(true);
  const { style: faceStyle } = designStyle(card);
  $('#app').innerHTML = `<div class="show">
      <header class="top"><div class="top-row">
        <button class="link-btn" id="all">‹ Alle Karten</button><h2></h2><span style="min-width:64px"></span>
      </div></header>
      <div class="face" style="${faceStyle}">
        <div class="title">${esc(card.name)}</div>
        <div id="code-slot" style="width:100%"></div>
        ${card.number ? `<div class="number">${esc(card.label || formatNumber(card.number))}</div>` : ''}
      </div>
      <p class="tip">Kasse scannt nicht? Strichcode antippen (groß) und Helligkeit im Kontrollzentrum hochdrehen.</p>
      <main><button class="btn secondary" id="save-quick">In Kartenfach speichern</button></main>
    </div>`;
  fillCode($('#code-slot'), card);
  $('#all').onclick = () => { history.replaceState(null, '', location.pathname); renderList(); };
  $('#save-quick').onclick = async () => {
    if (findExisting(card)) return toast('Diese Karte ist schon gespeichert.');
    await saveCard(card); toast('Karte gespeichert ✓');
    history.replaceState(null, '', location.pathname); renderList();
  };
}

/** Barcode (oder Foto) in den Platz auf der Karte zeichnen. */
function fillCode(slot, card) {
  const f = fmt(card.format);
  if (f.bcid && card.number) {
    const box = document.createElement('div');
    box.className = 'barcode-box ' + (f.linear ? 'linear' : (f.wide ? '' : 'square'));
    const canvas = document.createElement('canvas');
    box.appendChild(canvas);
    slot.appendChild(box);
    const inner = box.clientWidth - 32; // Innenabstand der weißen Fläche
    const width = f.linear || f.wide ? inner : Math.min(inner, 250);
    if (!drawBarcodeSharp(canvas, card.number, card.format, width > 50 ? width : 300)) {
      box.remove();
      slot.innerHTML = `<div class="warn">⚠︎ Für diese Nummer kann kein ${esc(f.label)} erzeugt werden. Bitte unter „Bearbeiten“ den Barcode-Typ prüfen.</div>`;
      return;
    }
    box.title = 'Antippen: groß für die Kasse';
    box.onclick = () => openScanMode(card);
    selfCheck(canvas, card).then(ok => {
      if (ok === false && box.isConnected) box.insertAdjacentHTML('afterend',
        `<div class="warn">⚠︎ Dieser Strichcode ließ sich beim Selbsttest nicht fehlerfrei zurücklesen. Bitte unter „Bearbeiten“ Nummer und Barcode-Typ mit der echten Karte vergleichen.</div>`);
    });
  } else if (safeImageUrl(card.front)) {
    slot.innerHTML = `<img src="${safeImageUrl(card.front)}" alt="" style="width:100%;border-radius:12px" data-view="front">`;
  }
}

/** Liest den gezeichneten Code selbst wieder ein: true = stimmt, false = Fehler, null = nicht prüfbar. */
async function selfCheck(canvas, card) {
  if (!ZXW) return null;
  try {
    const want = prepareText(card.number, card.format);
    const res = bestResult(await ZXW.readBarcodes(toImageData(canvas, 4000), READ_OPTS));
    if (!res) return false;
    const got = resultToCode(res);
    const sameFormat = got.format === card.format || (card.format === 'upca' && got.format === 'ean13');
    // EAN/UPC ohne Prüfziffer: bwip ergänzt sie, dann reicht der Anfang
    const sameText = got.number === want || got.number.replace(/^0/, '') === want.replace(/^0/, '') ||
      (/^(ean13|ean8|upca)$/.test(card.format) && !gtinValid(want) && got.number.startsWith(want));
    return sameFormat && sameText;
  } catch (e) { return null; }
}

/** Kassen-Ansicht: weißer Vollbildschirm, Code so groß wie sinnvoll, Bildschirm bleibt an. */
function openScanMode(card) {
  const f = fmt(card.format);
  const v = document.createElement('div');
  v.className = 'scanmode';
  v.innerHTML = `<div class="scan-name">${esc(card.name)}</div><div class="scan-code"></div>
    ${card.number ? `<div class="scan-number">${esc(card.label || formatNumber(card.number))}</div>` : ''}
    <div class="scan-hint">Tipp: Helligkeit ganz hoch · Antippen zum Schließen</div>`;
  document.body.appendChild(v);
  const canvas = document.createElement('canvas');
  v.querySelector('.scan-code').appendChild(canvas);
  const dpr = window.devicePixelRatio || 1;
  const vw = Math.min(window.innerWidth, document.documentElement.clientWidth || 9999);
  if (!drawBarcode(canvas, card.number, card.format, 1)) { v.remove(); return; }
  // ganze Gerätepixel pro Modul; Ruhezone kommt aus bwip (paddingwidth) plus weißem Rand
  const target = f.linear || f.wide ? vw - 16 : Math.min(vw - 48, window.innerHeight * 0.5);
  const scale = Math.max(1, Math.floor(target * dpr / canvas.width));
  bwipjs.toCanvas(canvas, { ...barcodeOptions(card.number, card.format), scale });
  canvas.style.width = canvas.width / dpr + 'px';
  canvas.style.height = f.linear ? Math.min(220, Math.round(window.innerHeight * 0.3)) + 'px' : canvas.height / dpr + 'px';
  keepAwake(true);
  v.onclick = () => v.remove();
}

function formatNumber(n) {
  return /^\d{9,}$/.test(n) ? n.replace(/(\d{4})(?=\d)/g, '$1 ') : n;
}

function openViewer(src) {
  const url = safeImageUrl(src);
  if (!url) return;
  const v = document.createElement('div');
  v.className = 'viewer';
  v.innerHTML = `<img src="${url}" alt=""><button aria-label="Schließen">✕</button>`;
  v.onclick = () => v.remove();
  document.body.appendChild(v);
}

// ---------- Sheets ----------
function openSheet({ title, left = 'Abbrechen', right = null, body, onRight, onClose }) {
  const root = $('#sheet-root');
  const back = document.createElement('div');
  back.className = 'sheet-backdrop';
  back.innerHTML = `<div class="sheet" role="dialog"><header>
      <button class="link-btn" data-left>${esc(left)}</button><h2>${esc(title)}</h2>
      ${right ? `<button class="link-btn bold" data-right style="text-align:right">${esc(right)}</button>` : '<span style="min-width:64px"></span>'}
    </header><div class="body"></div></div>`;
  const content = back.querySelector('.body');
  if (typeof body === 'string') content.innerHTML = body; else content.appendChild(body);
  const close = () => { back.remove(); onClose?.(); };
  back.querySelector('[data-left]').onclick = close;
  back.addEventListener('click', e => { if (e.target === back) close(); });
  if (right) back.querySelector('[data-right]').onclick = () => onRight?.(close);
  root.appendChild(back);
  return { el: back, body: content, close, rightBtn: back.querySelector('[data-right]') };
}

function openAddMenu() {
  const s = openSheet({ title: 'Hinzufügen', left: 'Schließen', body: `<div class="group menu">
      <button class="row action" data-a="scan">📷 Barcode scannen</button>
      <button class="row action" data-a="photo">🖼 Barcode aus Foto oder Screenshot</button>
      <button class="row action" data-a="manual">⌨︎ Nummer eintippen</button>
    </div><div class="group menu">
      <button class="row action" data-a="bulk">🗂 Mehrere Karten aus Screenshots (z.&nbsp;B. Klarna)</button>
      <button class="row action" data-a="receive">📥 Karten empfangen (QR-Code oder Link)</button>
    </div>` });
  s.body.querySelectorAll('[data-a]').forEach(b => (b.onclick = async () => {
    const a = b.dataset.a; s.close();
    if (a === 'manual') return openEditor(null);
    if (a === 'bulk') return bulkImport();
    if (a === 'receive') return openReceive();
    if (a === 'scan') {
      const code = await openScanner();
      if (code) openEditor(null, { number: code.number, format: code.format });
    }
    if (a === 'photo') {
      const [file] = await pickFiles();
      if (!file) return;
      toast('Barcode und Name werden gelesen …', 6000);
      const info = await analyzeScreenshot(file);
      const front = await imageToDataURL(file);
      if (!info.number) toast('Kein Barcode gefunden – bitte Nummer eintippen.', 3500);
      else if (info.fromText) toast('Nummer aus dem Text gelesen – bitte prüfen.', 3500);
      openEditor(null, { name: info.name, number: info.number, label: info.label, format: info.number ? info.format : 'none', front, color: info.color || suggestedColor(info.name) || '#0A84FF' });
    }
  }));
}

function openSettingsMenu() {
  const s = openSheet({ title: 'Einstellungen', left: 'Fertig', body: `
    <div class="group">
      <label class="row"><span class="lbl">In der Filiale Karte automatisch öffnen</span><input type="checkbox" class="switch" id="auto" ${settings.autoOpen ? 'checked' : ''}></label>
      <label class="row"><span class="lbl">Schmale Liste statt Kartenstapel</span><input type="checkbox" class="switch" id="listmode" ${settings.viewMode === 'list' ? 'checked' : ''}></label>
    </div>
    <div class="section-title">Teilen</div>
    <div class="group">
      <button class="row action" id="share-all">↗︎ Karten an Familie schicken …</button>
      <button class="row action" id="receive">📥 Geteilte Karten empfangen</button>
    </div>
    <div class="group"><button class="row action" id="archive-open">🗄 Archiv (${state.cards.filter(c => c.archived).length})</button></div>
    <div class="section-title">Sicherung</div>
    <div class="group">
      <button class="row action" id="backup">💾 Sicherung exportieren (mit Fotos)</button>
      <button class="row action" id="restore">📂 Sicherung laden</button>
    </div>
    <p class="hint" style="margin-top:-8px">Letzte Sicherung: <b>${lastBackupText()}</b>. Deine Karten liegen nur auf diesem iPhone. Kartenfach erinnert dich einmal im Monat an eine Sicherung, z.&nbsp;B. in iCloud Drive.</p>
    <p class="hint">${state.cards.length} Karten gespeichert · Kartenfach Web 1.11</p>` });
  $('#auto', s.body).onchange = e => (settings.autoOpen = e.target.checked);
  $('#listmode', s.body).onchange = e => { settings.viewMode = e.target.checked ? 'list' : 'grid'; renderList(); };
  $('#share-all', s.body).onclick = () => { s.close(); openSharePicker(); };
  $('#receive', s.body).onclick = () => { s.close(); openReceive(); };
  $('#backup', s.body).onclick = exportBackup;
  $('#archive-open', s.body).onclick = () => { s.close(); openArchive(); };
  $('#restore', s.body).onclick = () => { s.close(); importBackupFile(); };
}

function openSharePicker() {
  const body = document.createElement('div');
  body.innerHTML = `<p class="hint" style="margin:0 6px 12px">Wähle die Karten aus. Danach zeigst du sie als QR-Code oder schickst einen Link. Fotos werden nicht mitgeschickt.</p>
    <div class="group">${sortedCards().map(c => `<label class="row"><input type="checkbox" class="switch" value="${esc(c.id)}" checked><span class="lbl">${esc(c.name)}</span></label>`).join('')}</div>
    <div class="sticky-actions"><button class="btn primary" id="as-qr">QR-Code zeigen (Handy daneben)</button>
    <button class="btn secondary" id="as-link">Als Link schicken (WhatsApp, Nachrichten)</button></div>`;
  const s = openSheet({ title: 'Karten teilen', body });
  const chosen = () => { const ids = [...body.querySelectorAll('input:checked')].map(i => i.value); return state.cards.filter(c => ids.includes(c.id)); };
  $('#as-qr', body).onclick = () => { const c = chosen(); s.close(); showShareQR(c); };
  $('#as-link', body).onclick = () => { const c = chosen(); s.close(); shareCards(c); };
}

function openReceive() {
  const body = document.createElement('div');
  body.innerHTML = `<button class="btn primary" id="scan-qr" style="margin:0 0 18px">📷 QR-Code vom anderen Handy scannen</button>
    <p class="hint" style="margin:0 6px 12px">Oder per Link bekommen? Link gedrückt halten, „Link kopieren“ wählen und hier einfügen.</p>
    <div class="group"><div class="row"><textarea id="link" placeholder="Link hier einfügen"></textarea></div></div>
    <button class="btn secondary" id="paste">Aus Zwischenablage einfügen</button>`;
  const s = openSheet({ title: 'Karten empfangen', right: 'Weiter', body, onRight: async close => {
    const code = extractImportCode($('#link', body).value);
    if (!code) return toast('Das ist kein Kartenfach-Link.');
    try { const cards = await decodeShare(code); close(); openImportReview(cards, { title: 'Karten übernehmen' }); }
    catch (e) { toast('Der Link ist beschädigt oder unvollständig.'); }
  } });
  $('#scan-qr', body).onclick = async () => {
    const res = await openScanner('QR-Code vom anderen Handy in den Rahmen halten');
    if (!res) return;
    const code = extractImportCode(res.number);
    if (!code) return toast('Das ist kein Kartenfach-QR-Code.');
    try { const cards = await decodeShare(code); s.close(); openImportReview(cards, { title: 'Karten übernehmen' }); }
    catch (e) { toast('Der QR-Code ist unvollständig.'); }
  };
  $('#paste', body).onclick = async () => {
    try { $('#link', body).value = await navigator.clipboard.readText(); s.rightBtn.click(); }
    catch (e) { toast('Bitte den Link manuell einfügen.'); }
  };
}

// ---------- Bearbeiten ----------
function openEditor(card, preset = {}) {
  const isNew = !card;
  const d = isNew ? newCard(preset) : newCard(card);
  const body = document.createElement('div');
  // Bei Scan/Foto ist der Typ bekannt; beim Eintippen wird er automatisch vorgeschlagen.
  let formatTouched = !!preset.number || !isNew;

  const render = () => {
    const f = fmt(d.format);
    body.innerHTML = `
      <div class="group">
        <div class="row"><input id="name" placeholder="Shop suchen oder Name eingeben" value="${esc(d.name)}" style="font-weight:600"></div>
        <div class="chips" id="chips"></div>
        <label class="row"><span class="lbl">Farbe / Unternehmensfarbe</span><input type="color" id="color" value="${esc(d.color)}"></label>
        <div class="row" style="display:block;padding-bottom:6px"><span class="lbl">Design</span>
          <div class="designs" id="designs"></div></div>
      </div>
      <div class="section-title">Barcode</div>
      <div class="group">
        <button class="row action" id="scan">📷 Barcode mit Kamera scannen</button>
        <button class="row action" id="fromphoto">🖼 Barcode aus Foto oder Screenshot lesen</button>
        <div class="row"><input id="number" class="mono" placeholder="Barcode-Inhalt / Kartennummer" value="${esc(d.number)}" autocapitalize="characters" autocorrect="off" spellcheck="false"></div>
        <div class="row"><input id="label" class="mono" placeholder="Angezeigte Kundennummer (optional)" value="${esc(d.label || '')}" autocorrect="off" spellcheck="false"></div>
        <label class="row"><span class="lbl nowrap">Barcode-Typ</span><select id="format">
          ${FORMATS.map(x => `<option value="${x.id}" ${x.id === d.format ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select></label>
        <div id="prev"></div>
      </div>
      <p class="hint">Am einfachsten: scannen. Nummer und Typ werden dann automatisch übernommen.</p>
      <div class="section-title">Fotos der Karte</div>
      <div class="group">
        ${['front', 'back'].map(side => {
          const src = safeImageUrl(d[side]);
          return `<div class="row">
          ${src ? `<img class="thumb" src="${src}" alt="">` : '<span class="thumb"></span>'}
          <span class="lbl">${side === 'front' ? 'Vorderseite' : 'Rückseite'}</span>
          <button class="link-btn" data-photo="${side}" style="min-width:0">${src ? 'Ändern' : 'Hinzufügen'}</button>
          ${src ? `<button class="link-btn" data-rm="${side}" style="min-width:0;color:var(--danger)">✕</button>` : ''}
        </div>`;
        }).join('')}
      </div>
      <div class="section-title">Notizen</div>
      <div class="group"><div class="row"><textarea id="notes" placeholder="z. B. PIN, Kundennummer, Hinweise">${esc(d.notes)}</textarea></div></div>
      ${!isNew ? '<button class="btn danger" id="delete">Karte löschen</button>' : ''}`;
    updatePreview();
    drawChips();
    drawDesigns();
    bind();
  };

  // Design-Auswahl: kleine Vorschau-Karten, Auswahl wird sofort gezeigt
  const drawDesigns = () => {
    const box = $('#designs', body); if (!box) return;
    const cur = d.design || 'auto';
    box.innerHTML = Object.keys(MOTIF_NAMES).map(id => {
      const prev = designStyle({ ...d, design: id }).style;
      return `<button class="dpick${id === cur ? ' on' : ''}" data-design="${id}" aria-pressed="${id === cur}">
        <span class="dcard" style="${prev}">${esc((d.name || 'K').trim().slice(0, 1).toUpperCase())}</span><span class="dname">${MOTIF_NAMES[id]}</span></button>`;
    }).join('');
    box.querySelectorAll('[data-design]').forEach(b => (b.onclick = () => { d.design = b.dataset.design; drawDesigns(); }));
  };
  const refreshPalette = async () => {
    d.palette = d.front ? await extractPalette(d.front) : [];
    drawDesigns();
  };

  // Shop-Katalog: beim Tippen passende Shops vorschlagen (Name + Farbe)
  const drawChips = () => {
    const box = $('#chips', body); if (!box) return;
    const list = catalogMatches(d.name);
    box.innerHTML = list.map(([n, c]) => `<button class="chip" data-sug="${esc(n)}" style="background:${c};color:${textColor(c)}">${esc(n)}</button>`).join('');
    box.querySelectorAll('[data-sug]').forEach(b => (b.onclick = () => {
      sync(); d.name = b.dataset.sug; d.color = suggestedColor(d.name) || d.color; d.design = 'auto'; render();
      if (!d.number) $('#number', body)?.focus();
    }));
  };

  const updatePreview = () => {
    const prev = $('#prev', body), f = fmt(d.format);
    prev.innerHTML = '';
    if (!d.number || !f.bcid) return;
    const c = document.createElement('canvas');
    if (drawBarcode(c, d.number, d.format, 2)) { const p = document.createElement('div'); p.className = 'preview'; p.appendChild(c); prev.appendChild(p); }
    else {
      prev.innerHTML = `<div class="row err"><span class="lbl">Diese Nummer passt nicht zu ${esc(f.label)}.</span>
        <button class="link-btn" id="use128" style="min-width:0">Code 128 nehmen</button></div>`;
      $('#use128', body).onclick = () => { formatTouched = true; d.format = 'code128'; $('#format', body).value = 'code128'; updatePreview(); };
    }
  };

  const sync = () => {
    d.name = $('#name', body).value;
    d.number = $('#number', body).value.trim();
    d.format = $('#format', body).value;
    d.color = $('#color', body).value;
    d.notes = $('#notes', body).value;
    d.label = $('#label', body).value.trim();
  };

  const bind = () => {
    $('#number', body).oninput = () => {
      d.number = $('#number', body).value.trim();
      if (!formatTouched) { d.format = guessFormat(d.number); $('#format', body).value = d.format; }
      updatePreview();
    };
    $('#format', body).onchange = () => { formatTouched = true; d.format = $('#format', body).value; updatePreview(); };
    $('#name', body).onchange = () => {
      d.name = $('#name', body).value;
      const c = suggestedColor(d.name); if (c && (isNew || d.color === '#0A84FF')) { d.color = c; $('#color', body).value = c; }
      drawDesigns();
    };
    $('#color', body).oninput = () => { d.color = $('#color', body).value; drawDesigns(); };
    $('#name', body).oninput = () => { d.name = $('#name', body).value; drawChips(); };
    $('#scan', body).onclick = async () => {
      sync(); const code = await openScanner();
      if (code) { d.number = code.number; d.format = code.format; formatTouched = true; render(); toast('Barcode erkannt ✓'); }
    };
    $('#fromphoto', body).onclick = async () => {
      sync(); const [file] = await pickFiles(); if (!file) return;
      toast('Barcode wird gesucht …');
      const code = await detectInImage(file);
      if (code) { d.number = code.number; d.format = code.format; formatTouched = true; if (!d.front) d.front = await imageToDataURL(file); render(); toast('Barcode erkannt ✓'); }
      else toast('Kein Barcode gefunden. Versuche ein schärferes Bild oder tippe die Nummer ein.', 3500);
    };
    body.querySelectorAll('[data-photo]').forEach(b => (b.onclick = async () => {
      sync(); const [file] = await pickFiles(); if (!file) return;
      d[b.dataset.photo] = await imageToDataURL(file);
      if (b.dataset.photo === 'front') refreshPalette();
      if (!d.number) { const code = await detectInImage(file); if (code) { d.number = code.number; d.format = code.format; formatTouched = true; toast('Barcode auf dem Foto erkannt ✓'); } }
      render();
    }));
    body.querySelectorAll('[data-rm]').forEach(b => (b.onclick = () => { sync(); d[b.dataset.rm] = null; render(); }));
    $('#delete', body)?.addEventListener('click', async () => {
      if (!confirm(`„${d.name}“ wirklich löschen?`)) return;
      await deleteCard(d.id); sheet.close(); history.replaceState(null, '', location.pathname); renderList();
    });
  };

  const sheet = openSheet({ title: isNew ? 'Neue Karte' : 'Karte bearbeiten', right: 'Sichern', body, onRight: async close => {
    sync();
    if (!d.name.trim()) { toast('Bitte einen Namen eingeben.'); $('#name', body).focus(); return; }
    d.name = d.name.trim();
    if (d.front && !d.palette) d.palette = await extractPalette(d.front);
    await saveCard(d);
    close();
    if (isNew) { renderList(); toast('Karte gespeichert ✓'); }
    else renderCard(d);
  } });
  render();
}

// ---------- Sammel-Import ----------
async function bulkImport() {
  const files = await pickFiles({ multiple: true });
  if (!files.length) return;
  const body = document.createElement('div');
  body.innerHTML = `<div class="spinner"></div><p class="hint" style="text-align:center;margin:0" id="prog">Texterkennung wird geladen …</p>`;
  const s = openSheet({ title: 'Screenshots lesen', body });
  const cards = [];
  for (const [i, file] of files.entries()) {
    const p = $('#prog', body); if (p) p.textContent = `Karte ${i + 1} von ${files.length}: Barcode und Name werden gelesen …`;
    const info = await analyzeScreenshot(file);
    const front = await imageToDataURL(file);
    cards.push(newCard({
      name: info.name, number: info.number, format: info.format, label: info.label, front,
      color: info.color || suggestedColor(info.name) || '#0A84FF',
      _noCode: !info.number, _fromText: info.fromText
    }));
  }
  s.close();
  openImportReview(cards, { title: `${cards.length} Screenshots`, needNames: true });
}

/** Vergleichsschlüssel: nur Buchstaben/Ziffern, ohne führende Nullen. */
const cardKey = v => (v || '').replace(/[^a-z0-9]/gi, '').toUpperCase().replace(/^0+/, '');

/** Findet eine bereits gespeicherte Karte mit gleicher Nummer (Barcode oder angezeigte Nummer). */
function findExisting(card, pool = state.cards) {
  const keys = [cardKey(card.number), cardKey(card.label)].filter(k => k.length >= 4);
  if (!keys.length) return null;
  return pool.find(c => [cardKey(c.number), cardKey(c.label)].some(k => k && keys.includes(k))) || null;
}

function openImportReview(cards, { title, needNames = false }) {
  // Schon vorhandene Karten (und doppelte Screenshots) überspringen
  const skipped = [], fresh = [];
  for (const c of cards) {
    const hit = findExisting(c) || findExisting(c, fresh);
    if (hit) skipped.push({ card: c, existing: hit }); else fresh.push(c);
  }
  const skippedHTML = skipped.length ? `<div class="group" style="margin-bottom:14px"><div class="row" style="display:block;font-size:15px">
      <b>${skipped.length} ${skipped.length === 1 ? 'Karte ist' : 'Karten sind'} schon vorhanden und ${skipped.length === 1 ? 'wird' : 'werden'} übersprungen:</b><br>
      <span style="color:var(--muted)">${skipped.map(x => esc(x.existing.name || x.card.name || 'Karte') + (x.existing.archived ? ' (im Archiv)' : '')).join(', ')}</span></div></div>` : '';
  if (!fresh.length) {
    openSheet({ title, left: 'OK', body: `${skippedHTML}<p class="hint" style="margin:0 6px">Es gibt keine neuen Karten zum Übernehmen.</p>` });
    return;
  }
  cards = fresh;
  const items = cards.map(c => ({ card: c, include: true, dup: false }));
  const body = document.createElement('div');
  body.innerHTML = `${skippedHTML}
    <p class="hint" style="margin:0 6px 12px">${needNames ? 'Name, Nummer und Barcode-Typ wurden automatisch erkannt. Bitte kurz prüfen und bei Bedarf korrigieren.' : 'Prüfe die Karten und tippe auf „Übernehmen“.'}</p>
    <datalist id="sug">${CATALOG.map(([n]) => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="group">${items.map((it, i) => `
      <div class="import-item">
        <input type="checkbox" class="switch" data-inc="${i}" ${it.include ? 'checked' : ''}>
        ${safeImageUrl(it.card.front) ? `<img class="thumb" src="${safeImageUrl(it.card.front)}" alt="">` : `<span class="thumb" style="background:${hexColor(it.card.color)}"></span>`}
        <div class="fields">
          <input data-name="${i}" list="sug" placeholder="Name der Karte" value="${esc(it.card.name)}">
          <input data-num="${i}" class="mono" placeholder="Barcode-Inhalt" value="${esc(it.card.number)}" autocorrect="off" spellcheck="false">
          <input data-label="${i}" class="mono" placeholder="Angezeigte Kundennummer" value="${esc(it.card.label || '')}" autocorrect="off" spellcheck="false">
          <select data-fmt="${i}">${FORMATS.map(x => `<option value="${x.id}" ${x.id === it.card.format ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>
          <div class="import-code" data-code="${i}"></div>
          <div class="meta">${it.card._fromText ? 'Nummer aus dem Text gelesen – bitte prüfen.' : (it.card.number ? '' : 'Kein Barcode erkannt – Nummer eintippen oder als Foto-Karte speichern.')}
            ${it.dup ? '<br><b>Schon vorhanden</b>' : ''}</div>
        </div>
      </div>`).join('')}</div>`;
  const drawPreview = i => {
    const slot = body.querySelector(`[data-code="${i}"]`);
    const num = body.querySelector(`[data-num="${i}"]`).value.trim();
    const f = body.querySelector(`[data-fmt="${i}"]`).value;
    slot.innerHTML = '';
    if (!num || !fmt(f).bcid) return;
    const c = document.createElement('canvas');
    if (drawBarcode(c, num, f, 2)) { slot.className = 'import-code preview'; slot.appendChild(c); }
    else { slot.className = 'import-code err'; slot.textContent = 'Nummer passt nicht zum Barcode-Typ.'; }
  };
  items.forEach((it, i) => {
    const num = body.querySelector(`[data-num="${i}"]`), sel = body.querySelector(`[data-fmt="${i}"]`);
    let touched = !it.card._fromText && !!it.card.number;
    num.oninput = () => { if (!touched) sel.value = guessFormat(num.value); drawPreview(i); };
    sel.onchange = () => { touched = true; drawPreview(i); };
    const name = body.querySelector(`[data-name="${i}"]`);
    drawPreview(i);
  });
  openSheet({ title, right: 'Übernehmen', body, onRight: async close => {
    let n = 0;
    for (const [i, it] of items.entries()) {
      if (!body.querySelector(`[data-inc="${i}"]`).checked) continue;
      const card = it.card;
      card.name = body.querySelector(`[data-name="${i}"]`).value.trim() || card.name || `Karte ${i + 1}`;
      card.number = body.querySelector(`[data-num="${i}"]`).value.trim();
      card.label = body.querySelector(`[data-label="${i}"]`).value.trim();
      card.format = card.number ? body.querySelector(`[data-fmt="${i}"]`).value : 'none';
      delete card._noCode; delete card._fromText;
      if (!card.color || card.color === '#0A84FF') { const c = suggestedColor(card.name); if (c) card.color = c; }
      await saveCard(card); n++;
    }
    close(); renderList();
    toast(`${n} Karte${n === 1 ? '' : 'n'} übernommen ✓` + (skipped.length ? ` · ${skipped.length} schon vorhanden, übersprungen` : ''), 3500);
  } });
}

// ---------- In der Filiale automatisch öffnen ----------
function checkNearby() {
  if (!navigator.geolocation || !state.cards.some(c => c.stores?.length)) return;
  navigator.geolocation.getCurrentPosition(pos => {
    const here = { lat: pos.coords.latitude, lon: pos.coords.longitude };
    state.here = here;
    state.nearby = activeCards().filter(c => (c.stores || []).some(s => distance(here, s) < 200));
    const onList = !history.state?.card && !$('.sheet-backdrop');
    if (settings.autoOpen && !state.autoOpened && state.nearby.length === 1 && onList) {
      state.autoOpened = true;
      openCard(state.nearby[0].id);
    } else if (onList) renderList();
  }, () => {}, { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 });
}

// ---------- Start ----------
window.addEventListener('popstate', () => {
  const id = history.state?.card;
  if (id) { const c = state.cards.find(x => x.id === id); if (c) return renderCard(c); }
  const face = $('.show .face'), shownId = face?.dataset.id;
  if (face && shownId) morph(face, renderList, `[data-open="${shownId}"]`);
  else renderList();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (history.state?.card) keepAwake(true);
    state.autoOpened = false;
    checkNearby();
  }
});

async function handleIncomingLink() {
  const show = /#zeige=([A-Za-z0-9_-]+)/.exec(location.hash);
  if (show) {
    try {
      const [card] = await decodeShare(show[1]);
      const existing = findExisting(card);
      history.replaceState(null, '', location.pathname);
      if (existing) openCard(existing.id);
      else renderQuick(card);
    } catch (e) { toast('Der Link ist beschädigt oder unvollständig.'); }
    return true;
  }
  const code = extractImportCode(location.hash);
  if (!code) return;
  history.replaceState(null, '', location.pathname);
  try {
    const cards = await decodeShare(code);
    openImportReview(cards, { title: 'Geteilte Karten' });
    if (isIOS() && !isStandalone()) {
      toast('Nutzt du Kartenfach vom Home-Bildschirm? Dann dort „Karten empfangen“ wählen und den Link einfügen.', 6000);
    }
  } catch (e) { toast('Der Link ist beschädigt oder unvollständig.'); }
}

(async function start() {
  try {
    await db.open();
    state.cards = (await db.all())
      .filter(c => c && typeof c === 'object' && !Array.isArray(c))
      .map(c => newCard(c));
  } catch (e) {
    $('#app').innerHTML = '<div class="empty"><h3>Speicher nicht verfügbar</h3><p>Bitte Kartenfach nicht im privaten Modus öffnen.</p></div>';
    return;
  }
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  history.replaceState(null, '', location.pathname + location.hash);
  if (!/#zeige=/.test(location.hash)) renderList();
  await handleIncomingLink();
  checkNearby();
  addPalettes();
})();

/** Einmalig: Logo-Farben aus vorhandenen Kartenfotos lesen (für Karten ohne bekannte Marke). */
async function addPalettes() {
  const todo = state.cards.filter(c => safeImageUrl(c.front) && !c.palette && !brandStyle(c.name));
  if (!todo.length) return;
  for (const c of todo) { c.palette = await extractPalette(c.front); await db.put(c); }
  if (!history.state?.card && !$('.sheet-backdrop')) renderList();
}
