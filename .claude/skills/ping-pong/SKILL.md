---
name: ping-pong
description: Cum e construita si publicata aplicatia de scor ping pong. Foloseste la orice modificare de reguli, interfata, logo sau publicare.
---

- `score.mjs`: regulile (castigator, serviciu), deduse din lista de puncte; testate cu `node --test`.
- `app.mjs`: interfata si salvarea in localStorage; `points` si `sets` sunt istorice separate. `sw.js`: cache offline; un fisier nou servit se adauga in `FILES`, iar la fiecare publicare creste versiunea `CACHE`.
- Culorile rapide sunt in `PALETTE` din `app.mjs`; culoarea cifrelor (alb sau inchis) se alege automat dupa contrast.
- Efectul de punct este `celebrate` din `app.mjs` (Web Animations) si `.fx` din `style.css`; e oprit la "reduce motion".
- Sunetul este `playPoint` din `app.mjs` (Web Audio, fara fisiere); a doua lovitura (0.43 s) e sincrona cu mingea din `celebrate`.
- Timerul: `state.times` tine `start` si `end` separat pentru puncte si seturi; oprirea se decide in `render`.
- Se foloseste mai ales in landscape: verifica tabela, setarile si fereastra de victorie la 800x296 si 844x390 (cu notch).
- `logo.png` si iconitele se genereaza din `tools/logo-original.jpg` cu `python tools/images.py` (Pillow).
- Publicare: push pe `main` > GitHub Pages. Obligatoriu creste `CACHE` in `sw.js`: aplicatia cauta versiunea noua la fiecare revenire in ea si se reincarca singura (scorul e salvat).
