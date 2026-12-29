# matthewsburns.com

Source for [matthewsburns.com](https://matthewsburns.com) — the portfolio and pricing site for Matthew Burns, a web developer based in Pittsburgh, PA, building custom websites for local businesses.

A static site: no build step and no framework. The only JavaScript closes the phone menu and sends the contact form. Node is only needed to run the tests.

## Contents

```
.
├── index.html                 # home: hero, work, pricing summary, process, FAQ, contact form
├── pittsburgh-web-design/     # local landing page
├── pricing/                   # full price list and timelines
├── website-care-hosting/      # hosting prices and terms
├── work/                      # portfolio, plus one folder per case study
├── about/
├── thanks/                    # shown after the form is sent (noindex)
├── 404.html
├── styles.css                 # all styling
├── menu.js                    # closes the phone menu
├── form.js                    # sends the contact form
├── fonts/                     # self-hosted Archivo, with its license
├── media/                     # logo (mark.svg), bridge artwork, icons, share image, headshot; work/ has project screenshots
├── tests/                     # website tests and a small local server
├── .githooks/                 # checks for keys before each commit, runs the tests before every push
├── .github/workflows/         # runs the tests on GitHub, and checks the live site every day
├── CNAME                      # custom domain for GitHub Pages
├── robots.txt
└── sitemap.xml
```

## Tech

- Plain HTML5 + CSS3, plus a few lines of JavaScript for the phone menu (`menu.js`) and contact form (`form.js`)
- Contact form sends through [Web3Forms](https://web3forms.com); `form.js` adds the access key when the form is sent, so simple bots can't copy it from the page. The key is public by design and only sends to one inbox
- Open Graph, Twitter Card and JSON-LD structured data
- Hosted on GitHub Pages with a custom domain via `CNAME`

## Local development

Links start at the site root, so serve the folder instead of opening the files directly. With [Node.js](https://nodejs.org) 24 or newer:

```bash
npm install     # once; also turns on the test before each push
npm start       # preview at http://127.0.0.1:8000
npm test        # run every test
npm run test:live   # compare the live site with the last commit
```

## Tests

`npm test` checks HTML, spelling and the site itself in a real browser, at computer and phone sizes:

- every page loads, fits the screen and has working images, links and navigation
- accessibility (WCAG 2.1 A and AA, the parts a tool can check)
- the quote form sends the right details, rejects bad ones, reports a failed send, sends once on a double click and never runs typed code (the request is caught, so no email is sent)
- every link and question works when clicked, on computer and phone
- security: see below
- titles, descriptions, canonical links, structured data and the sitemap
- the header and footer match on every page, prices agree, and headings use title case

They run before each push from this computer, and a failure stops the push. Uncommitted changes stop it too, so the tests always check what is going live. They run again on GitHub, which emails the owner if something fails. New words the spell-checker doesn't know go in `cspell.json`.

## Security

- **Keys and passwords**: `tests/secrets.js` looks for them, whole or split into pieces, before each commit, before each push (including the whole Git history) and on GitHub. The one allowed key is the Web3Forms key, in pieces, in `form.js`.
- **Content security policy**: a tag at the top of every page lets the browser run only this site's own scripts and send form data only to Web3Forms. To add anything from another site, change the policy on the page and in `tests/security.spec.js`.
- **Page code**: tests fail if a page gains an unknown script, inline code, a frame, hidden characters or a link to a site not on the list in `tests/security.spec.js`.
- **Live site**: `.github/workflows/live.yml` runs after each publish and every morning. It checks that every live file matches this repo, and that the domain, redirects and HTTPS certificate are right. It also checks the test tools for known security holes. GitHub pauses daily checks after 60 days without a commit and emails first.
- **GitHub Actions** are pinned to exact versions and have read-only access.

If a key is ever exposed, replace it with a new one. Removing it from the page is not enough, because it stays in the Git history.

## Deployment

Pushing to the default branch deploys automatically via GitHub Pages. The `CNAME` file points the custom domain (`matthewsburns.com`) at this repo — don't remove it, or the custom domain mapping will break.

## Updating content

- **Header and footer** are repeated in every HTML file. Change them in all of them; a test fails if one is missed.
- **Prices** appear on the home page (cards, form budget list, FAQ and JSON-LD), `pricing/` and `website-care-hosting/`. Keep them in step.
- **Screenshots**: two WebP sizes per project in `media/work/`, 1200x750 and 640x400.
- **Social preview image**: replace `media/og-image.png` (1200×630).
- **New page**: copy an existing one, change the title, description, canonical, `og:` tags and breadcrumb, then add it to `sitemap.xml`.
- Update `<lastmod>` in `sitemap.xml` when a page changes meaningfully.

## Contact

For inquiries about the business itself (not the code): webdev@champsentertainment.com

## License

© 2026 Matthew Burns. All rights reserved — this is a commercial business site, not an open-source project intended for reuse.
