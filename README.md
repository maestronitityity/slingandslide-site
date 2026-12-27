# Sling & Slide website

Public site for the Sling & Slide game, served by GitHub Pages:

- `index.html`: home page (App Store marketing URL). Its pictures and script are in `assets/home/`; the page is put together in the private repo (`store/web/front`), so change it there
- `blog/`: one article per update, with its pictures in `assets/blog/`. Also made in the private repo (`store/web/blog`)
- `play/`: the game in the browser, refreshed with `scripts/sync-game.py`. `play/web.js` (sign-in, shop, keyboard) and `play/fullscreen.js` (full screen on every device, explained at its top) belong to the website only
- `shop-api/`: the server behind the website and the apps (shop, sign-in, online saves, rankings), a Cloudflare Worker. `guard.js` has its protections. Players in Australia buy from the game itself; elsewhere Stripe's Link sells (Managed Payments) and pays the sales tax, in the countries listed in `worker.js`. A change goes live only when someone runs Actions > Deploy shop API, first as "test copy", then as "live". Actions > Rankings tools shows waiting results and can hide or rename a player
- `privacy.html`: privacy policy (App Store / TestFlight privacy policy URL)
- `support.html`: support page (App Store support URL)
- the text file with the long name: lets us tell search engines about new pages (IndexNow)

The other pages are plain HTML and CSS (`style.css`), with no build step. The game's code lives in a separate private repo.

The main branch can't be deleted or force-pushed (Settings > Rules > Protect main). The domain is verified for GitHub Pages: its TXT record `_github-pages-challenge-…` at GoDaddy has to stay.
