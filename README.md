# Two Volt TV

Public home page, privacy policy, and terms of service for Two Volt TV, a private invite-only app (Google Cloud project `two-volt-tv`).

The pages are static. Serve this folder from the root of the host so these paths resolve:

- `/` → `index.html`
- `/privacy` → `privacy/index.html`
- `/terms` → `terms/index.html`
- `/snooze-dash/` → `snooze-dash/index.html` (Brode's Snooze Dash, a game people can open and play)

## Search Console verification

Nothing is verified yet. Add one of the methods below, then republish.

### Meta tag

1. In Google Search Console, add a URL-prefix property for the site origin, for example `https://YOUR-HOST/`.
2. Choose the HTML tag method. Google shows a tag like `<meta name="google-site-verification" content="your-token" />`.
3. Paste that tag on the line after the comment `SEARCH_CONSOLE_META_TAG` in each of these files:
   - `index.html`
   - `privacy/index.html`
   - `terms/index.html`
4. Republish.
5. Click Verify. URL-prefix verification reads the tag on the home page. The copies on `/privacy` and `/terms` are there so a property pointed at one of those URLs can be verified the same way.

### HTML file

1. In Search Console, choose the HTML file method and download the file. The name looks like `google1234567890abcdef.html`.
2. Put that file in the site root, the same directory as `index.html`. Do not rename it and do not put it in a subfolder.
3. Republish.
4. Open `https://YOUR-HOST/google1234567890abcdef.html` and confirm the file is served, then click Verify.

## Contact address

The pages list `rossi.legacy96@gmail.com` as the contact (home page footer, privacy policy, terms of service). Do not add a phone number or a street address to these pages.

## Artwork

Do not replace `assets/logo.webp` (or `assets/logo.png`, `assets/mark.webp`, `assets/og.png`, or the favicon files) with the original source portrait. A third-party mark on the sunglasses was painted out of every image shipped here.

Fonts in `fonts/` are under the SIL Open Font License. See `fonts/OFL.txt`.
