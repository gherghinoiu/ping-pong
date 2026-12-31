---
name: ping-pong
description: Cum e construita si publicata aplicatia de scor ping pong. Foloseste la orice modificare de reguli, interfata, logo sau publicare.
---

- `score.mjs`: regulile (castigator, serviciu), deduse din lista de puncte; testate cu `node --test`.
- `app.mjs`: interfata si salvarea in localStorage. `sw.js`: cache offline; un fisier nou servit se adauga in `FILES`.
- `logo.png` si iconitele se genereaza din `tools/logo-original.jpg` cu `python tools/images.py` (Pillow).
- Publicare: push pe `main` > GitHub Pages. Telefoanele vad versiunea noua la a doua deschidere.
