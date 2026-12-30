# Générateur de QR Code — Sory.dev

Générateur de QR codes **100 % local**, inspiré du mini-projet `@formations8` (HTML/CSS/JS vanilla).
Aucun serveur, aucune inscription, aucune donnée envoyée : tout se passe dans le navigateur.

## Fonctionnalités

- **Aperçu instantané** : le QR code se génère pendant la saisie (lien, texte, e-mail, téléphone, Wi-Fi…), sans appel à une API externe.
- **Téléchargements** : PNG haute résolution (~1024 px) et SVG vectoriel, prêts pour l'impression.
- **Copie** de l'image dans le presse-papiers en un clic.
- **Personnalisation** : couleur du code et du fond, avec alerte si le contraste est trop faible pour un scan fiable.
- **Correction d'erreur** réglable (L / M / Q / H).
- **Bilingue FR / EN** avec mémorisation de la langue.
- **UTF-8 complet** : accents et emojis sont correctement encodés.
- **Responsive & accessible** : mobile, tablette, desktop, navigation clavier, lecteurs d'écran, `prefers-reduced-motion`.

## Structure

```
qr-code-generator/
├── index.html          # Page unique
├── style.css           # Styles (thème sombre + dégradé d'origine)
├── script.js           # Génération, exports, i18n
└── vendor/
    ├── qrcode.js       # qrcode-generator 1.4.4 (MIT) — génération locale
    └── LICENSE
```

## Lancer en local

Ouvrir directement `index.html`, ou servir le dossier :

```bash
npx serve .
```

## Déploiement

Site statique : compatible avec n'importe quel hébergeur (Vercel, Netlify, GitHub Pages…).

## Crédits

- Librairie QR : [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase (licence MIT, voir `vendor/LICENSE`).
- Design et développement : [Sory Bakayoko — Sory.dev](https://sory-bakayoko.vercel.app/).
