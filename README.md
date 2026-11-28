# Pollan Academy website

A one-page bilingual (Vietnamese / English) website for Pollan Academy, an English centre in Vinh Long.

It is plain HTML, CSS and JavaScript with no build step and no framework, so it works on any web host and loads quickly on budget phones (about 25 KB gzipped, plus web fonts).

## Files

| File | What it holds |
|---|---|
| `index.html` | All page content in **Vietnamese** (the default language) |
| `i18n.js` | The **English** version of every text, matched by key |
| `styles.css` | Colours, fonts, layout and animations |
| `main.js` | Language switch, course tabs, booking form, mobile menu |
| `favicon.png` | Browser tab and phone home-screen icon (the penguin) |
| `img/` | Logo mark and photos, each in a small and a large size for phones and computers |

## Preview it

Open `index.html` in a browser, or run a small local server from this folder:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000. Add `?lang=en` to open the English version directly.

## Replace the placeholder content

Done: logo, photos, phone/Zalo `0975 795 446`, map location.

Everything below is sample content and **must be replaced before launch**. Open the site with `?review=1` (for example `index.html?review=1`) and every placeholder is outlined in pink.

- [ ] **Street address**: `123 Phạm Thái Bường, Vĩnh Long` is a placeholder (in `index.html` and the JSON-LD block in `<head>`). The map pin and the directions link already use the centre's real Google Maps location.
- [ ] **Email**: `hello@pollan.edu.vn`
- [ ] **Opening hours**
- [ ] **Facebook and Zalo links** in the footer
- [ ] **Course details**: class sizes, timetables, length, and fees for all four courses
- [ ] **Teachers**: names, credentials, and photos (see below)
- [ ] **Photo permission**: the site shows photos of students. Make sure their parents have agreed.
- [ ] **Testimonials**: use real quotes, with the people's permission
- [ ] **FAQ answers**: check that the make-up class, monthly payment and 5% discount policies are correct
- [ ] **Score commitment**: the IELTS course promises a free repeat course if a student misses their target. Remove it if the centre doesn't offer this.

When you change a Vietnamese text in `index.html`, change the matching key in `i18n.js` too. The `data-i18n="..."` attribute shows which key it is.

### Adding teacher photos

Replace the letter inside each `<span class="avatar">` with an image:

```html
<img class="avatar" src="images/thao.webp" alt="" width="400" height="500" loading="lazy">
```

Use portrait photos (4:5), saved as WebP at about 800×1000 px.

## Make the booking form send somewhere

Right now the form runs in **demo mode**: it shows the success message but only saves the booking in the visitor's own browser. To receive bookings, set `data-endpoint` on the `<form id="booking-form">` tag to a URL that accepts a JSON POST. Two easy options:

1. **Formspree** (no code): create a form at formspree.io and paste its URL, for example `data-endpoint="https://formspree.io/f/xxxxxxx"`. New bookings then arrive by email.
2. **Google Sheets**: create a Google Apps Script web app that appends the JSON fields to a sheet, deploy it, and paste the web app URL.

The form sends `name`, `phone` (normalised to `0xxxxxxxxx`), `course`, `age`, `time`, `note`, `lang` and `submittedAt`.

## Publishing

Upload the whole folder (including `img/`) to any static host: Netlify, Vercel, Cloudflare Pages, GitHub Pages, or ordinary shared hosting. Then:

- point your domain at it (for example `pollan.edu.vn`)
- change `og:image` in `<head>` to the full address of the hero photo (for example `https://pollan.edu.vn/img/hero-1400.webp`) so links show a picture on Facebook and Zalo

## Design notes

- **Colours**: white and the logo greens only. Penguin green `#153F27` (text, dark sections), sprout green `#1A7D3D` (buttons, links), light greens `#5DAE72`, `#A8DDB5`, `#D7EEDD`, `#EAF4EC`, and white `#FFFFFF`. All text meets WCAG AA contrast.
- **Fonts**: Bricolage Grotesque for headings, Be Vietnam Pro for text. Both fully support Vietnamese.
- **Motion**: one entrance moment on load (the headline rises in, the pollen sun and river appear), the headline flips between languages when the visitor switches, and the journey line draws once as it scrolls into view. Everything else stays still. All motion turns off when the device's "reduce motion" setting is on, and the whole page works without JavaScript.
- **Accessibility**: keyboard-friendly tabs and menu, visible focus, a skip link, form errors next to each field plus a summary, and buttons at least 44 px tall.
