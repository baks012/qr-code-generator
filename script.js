/* ==========================================================
   Générateur de QR Code — JavaScript Vanilla (ES6+)
   100 % local : génération via vendor/qrcode.js (MIT)
   ========================================================== */
'use strict';

/* ---------- Utilitaires ---------- */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } }
};
const QUIET = 4;        // marge blanche (en modules) autour du QR
const PNG_SIZE = 1024;  // côté cible de l'export PNG

// Encodage UTF-8 (accents, emojis…) au lieu du mode par défaut qui tronque à 8 bits
if (window.qrcode) window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];

/* ---------- Traductions FR / EN ---------- */
const I18N = {
  fr: {
    meta_title: 'Générateur de QR Code — Sory.dev',
    aria_lang: 'Langue', eyebrow: 'Gratuit · Sans inscription · 100 % local',
    title: 'Générateur de QR Code',
    subtitle: 'Collez un lien ou saisissez un texte\u00A0: votre QR code se crée instantanément, directement dans votre navigateur.',
    label: 'Lien ou texte', placeholder: 'https://exemple.com ou votre texte…', clear: 'Effacer',
    ecc: "Correction d'erreur", ecc_l: 'Faible (7 %)', ecc_m: 'Standard (15 %)', ecc_q: 'Élevée (25 %)', ecc_h: 'Maximale (30 %)',
    fg: 'Couleur du code', bg: 'Couleur de fond',
    hint_contrast: "Contraste faible\u00A0: le QR code risque d'être difficile à scanner.",
    empty: 'Votre QR code apparaîtra ici',
    dl_png: 'Télécharger PNG', dl_svg: 'SVG', copy: "Copier l'image",
    status_png: 'Image PNG téléchargée.', status_svg: 'Fichier SVG téléchargé.',
    status_copy: 'Image copiée dans le presse-papiers.', status_copy_fail: 'Copie non prise en charge par ce navigateur.',
    err_long: "Ce contenu est trop long pour un QR code. Raccourcissez-le ou baissez la correction d'erreur.",
    err_unavailable: "Générateur indisponible\u00A0: le script QR n'a pas pu être chargé.",
    aria_qr: 'QR code généré',
    foot_privacy: 'Vos données restent sur votre appareil.', foot_by: 'Créé par'
  },
  en: {
    meta_title: 'QR Code Generator — Sory.dev',
    aria_lang: 'Language', eyebrow: 'Free · No sign-up · 100% local',
    title: 'QR Code Generator',
    subtitle: 'Paste a link or type any text: your QR code is generated instantly, right in your browser.',
    label: 'Link or text', placeholder: 'https://example.com or your text…', clear: 'Clear',
    ecc: 'Error correction', ecc_l: 'Low (7%)', ecc_m: 'Standard (15%)', ecc_q: 'High (25%)', ecc_h: 'Maximum (30%)',
    fg: 'Code color', bg: 'Background color',
    hint_contrast: 'Low contrast: the QR code may be hard to scan.',
    empty: 'Your QR code will appear here',
    dl_png: 'Download PNG', dl_svg: 'SVG', copy: 'Copy image',
    status_png: 'PNG image downloaded.', status_svg: 'SVG file downloaded.',
    status_copy: 'Image copied to the clipboard.', status_copy_fail: 'Copy is not supported in this browser.',
    err_long: 'This content is too long for a QR code. Shorten it or lower the error correction.',
    err_unavailable: 'Generator unavailable: the QR script could not be loaded.',
    aria_qr: 'Generated QR code',
    foot_privacy: 'Your data stays on your device.', foot_by: 'Created by'
  }
};

let lang = 'fr';
const t = k => I18N[lang][k] ?? k;

function applyLang(l) {
  lang = l === 'en' ? 'en' : 'fr';
  const d = I18N[lang];
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { const k = d[el.dataset.i18n]; if (k) el.textContent = k; });
  $$('[data-i18n-ph]').forEach(el => { const k = d[el.dataset.i18nPh]; if (k) el.setAttribute('placeholder', k); });
  $$('[data-i18n-aria]').forEach(el => { const k = d[el.dataset.i18nAria]; if (k) el.setAttribute('aria-label', k); });
  $$('#langBtn [data-l]').forEach(s => s.classList.toggle('on', s.dataset.l === lang));
  document.title = d.meta_title;
  store.set('qr_lang', lang);
  sync(); // rafraîchit l'aperçu, l'aria-label du QR et le message de statut dans la bonne langue
}

function initLang() {
  const saved = store.get('qr_lang');
  const nav = (navigator.language || 'fr').slice(0, 2).toLowerCase();
  applyLang(saved || (nav === 'en' ? 'en' : 'fr'));
  $('#langBtn').addEventListener('click', () => applyLang(lang === 'fr' ? 'en' : 'fr'));
}

/* ---------- Génération du QR ---------- */
let qr = null;          // instance qrcode courante (null si aucun QR valide)
let statusTimer = 0;

function buildQr(text, ecc) {
  const q = window.qrcode(0, ecc); // type 0 = version automatique
  q.addData(text);
  q.make();
  return q;
}

// SVG minimal : un rect de fond + un seul path pour les modules sombres
function qrSvg(q, fg, bg, size) {
  const n = q.getModuleCount(), total = n + QUIET * 2;
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (q.isDark(r, c)) d += `M${c + QUIET} ${r + QUIET}h1v1h-1z`;
    }
  }
  const dim = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}"${dim} shape-rendering="crispEdges" role="img" aria-label="${t('aria_qr')}"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}

function contrastRatio(a, b) {
  const lum = hex => {
    const [r, g, bl] = [1, 3, 5]
      .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const la = lum(a), lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function setStatus(msg, isErr) {
  const el = $('#status');
  clearTimeout(statusTimer);
  el.textContent = msg || '';
  el.classList.toggle('err', !!isErr);
  if (msg && !isErr) statusTimer = setTimeout(() => { el.textContent = ''; }, 3000);
}

// Recalcule l'état complet (aperçu, boutons, messages) depuis le formulaire
function sync() {
  const input = $('#qrInput');
  const text = input.value.trim();
  const fg = $('#fg').value, bg = $('#bg').value, ecc = $('#ecc').value;
  const preview = $('#preview'), empty = $('#emptyState'), box = $('#qrBox');
  const btns = [$('#pngBtn'), $('#svgBtn'), $('#copyBtn')];

  $('#clearBtn').hidden = !input.value;
  $('#hint').hidden = contrastRatio(fg, bg) >= 3;

  const showEmpty = () => {
    qr = null;
    empty.hidden = false; box.hidden = true; box.innerHTML = '';
    preview.classList.remove('has-qr'); preview.style.background = '';
    btns.forEach(b => { b.disabled = true; });
  };

  if (!text || !window.qrcode) {
    showEmpty();
    setStatus(text ? t('err_unavailable') : '', true);
    return;
  }
  try {
    qr = buildQr(text, ecc);
  } catch {
    showEmpty();
    setStatus(t('err_long'), true);
    return;
  }
  box.innerHTML = qrSvg(qr, fg, bg);
  empty.hidden = true; box.hidden = false;
  preview.classList.add('has-qr');
  preview.style.background = bg;
  btns.forEach(b => { b.disabled = false; });
  setStatus('');
}

/* ---------- Exports ---------- */
function renderCanvas(q, fg, bg, target = PNG_SIZE) {
  const n = q.getModuleCount(), total = n + QUIET * 2;
  const scale = Math.max(1, Math.floor(target / total));
  const size = total * scale;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = fg;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (q.isDark(r, c)) ctx.fillRect((c + QUIET) * scale, (r + QUIET) * scale, scale, scale);
    }
  }
  return cv;
}

function pngBlob(q, fg, bg, target) {
  return new Promise(resolve => renderCanvas(q, fg, bg, target).toBlob(resolve, 'image/png'));
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ---------- Formulaire & actions ---------- */
function initGenerator() {
  const input = $('#qrInput');
  let timer = 0;

  input.addEventListener('input', () => {
    $('#clearBtn').hidden = !input.value;
    clearTimeout(timer);
    timer = setTimeout(sync, 140);
  });
  $('#clearBtn').addEventListener('click', () => {
    input.value = '';
    clearTimeout(timer);
    sync();
    input.focus();
  });
  $('#ecc').addEventListener('change', sync);
  $('#fg').addEventListener('input', sync);
  $('#bg').addEventListener('input', sync);

  $('#pngBtn').addEventListener('click', async () => {
    if (!qr) return;
    const blob = await pngBlob(qr, $('#fg').value, $('#bg').value);
    if (!blob) return;
    download(blob, 'qr-code.png');
    setStatus(t('status_png'));
  });

  $('#svgBtn').addEventListener('click', () => {
    if (!qr) return;
    const svg = qrSvg(qr, $('#fg').value, $('#bg').value, PNG_SIZE);
    download(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'qr-code.svg');
    setStatus(t('status_svg'));
  });

  const copyBtn = $('#copyBtn');
  if (!navigator.clipboard || !window.ClipboardItem) copyBtn.hidden = true;
  copyBtn.addEventListener('click', async () => {
    if (!qr) return;
    try {
      const blob = await pngBlob(qr, $('#fg').value, $('#bg').value, 512);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setStatus(t('status_copy'));
    } catch {
      setStatus(t('status_copy_fail'), true);
    }
  });

  sync();
}

document.addEventListener('DOMContentLoaded', () => {
  initLang();
  initGenerator();
});
