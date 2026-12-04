# ngonaroid.github.io

Landing page **Ngonaroid Digital Store**, a PPOB (Payment Point Online Bank) business in Indonesia.
It uses a cyberpunk theme that switches between day and night automatically by the visitor's local time.

## Structure

```text
index.html            # main page
assets/css/style.css  # day/night themes, layout, animations
assets/js/main.js     # theme engine, skyline, effects, demo, profit calculator
assets/img/favicon.svg
.nojekyll             # stop GitHub Pages from processing the site with Jekyll
CNAME                 # custom domain (ngonaro.id)
```

There is no build step. Everything is static HTML, CSS and JS.

## Settings

Edit the `CONFIG` object at the top of `assets/js/main.js`:

| Key | Purpose |
| --- | --- |
| `whatsapp` | Admin WhatsApp number (format `628xxxxxxxxxx`) |
| `waMessage` | Opening message when a visitor starts a chat |
| `dayStart` / `nightStart` | Hours when the day and night themes start (default 06 and 18) |

Visitors can also switch the theme by hand with the **AUTO / SIANG / MALAM** button in the navigation bar. Their choice is saved in their browser.

## Run locally

```bash
python -m http.server 8000
# open http://localhost:8000
```

## Publish to GitHub Pages

1. Push to the `main` branch of the `ngonar/ngonaroid.github.io` repository.
2. In **Settings → Pages**, choose *Deploy from a branch* → `main` / `(root)`.
3. The site is served on the custom domain in `CNAME`: **https://ngonaro.id**
   (set the DNS records at your domain registrar as described in the GitHub Pages docs).
