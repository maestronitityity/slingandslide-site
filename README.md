# Sling & Slide website

Public site for the Sling & Slide game, served by GitHub Pages:

- `index.html`: home page (App Store marketing URL). Its pictures and script are in `assets/home/`; the page is put together in the private repo (`store/web/front`), so change it there
- `play/`: the game in the browser, refreshed with `scripts/sync-game.py`
- `privacy.html`: privacy policy (App Store / TestFlight privacy policy URL)
- `support.html`: support page (App Store support URL)

The other pages are plain HTML and CSS (`style.css`), with no build step. The game's code lives in a separate private repo.
