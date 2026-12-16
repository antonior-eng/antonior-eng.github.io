# Brode's Snooze Dash

A tiny bedtime flyer, sponsored by [sleeptest.com](https://www.sleeptest.com). Brode, in a blue cap, puffs his way across a darkening bedroom, through stacks of pillows, blankets, mugs, clocks, bears, and lamps. Every 25 points a bed shows up with a little zzz bonus.

The cap and shirt are SleepTest blue and carry the SleepTest pulse mark.

## Share

Anyone can play at [https://antonior-eng.github.io/snooze-dash/](https://antonior-eng.github.io/snooze-dash/).

That page is the built game, in its own folder on the GitHub Pages site. The Two Volt TV home, privacy, and terms pages are separate. Each player's best score, mute setting, and nickname stay in their own browser.

Shared scores (a nickname and a number) live in the game's Postgres database on Grok Build. The Pages page sends them to that API. If the API is down, the game still plays and keeps the best score on the device.

To publish a new build, run `npm run build` and replace `snooze-dash/index.html` in [antonior-eng/antonior-eng.github.io](https://github.com/antonior-eng/antonior-eng.github.io).

## Play locally

```bash
npm install
npm run dev:api
npm run dev
```

Open the local URL Vite prints. Tap, click, or press Space to puff upward. M toggles mute. The dev server proxies `/api` to the scores API on port 3000. Without that API, the game still plays and the leaderboard says it is offline.

## Build

```bash
npm run build
```

Vite writes one self-contained `generated/index.html` (script, styles, and font inlined), then Next builds the scores API. For the GitHub Pages copy, set `VITE_SCORES_ORIGIN` to the API origin so score calls leave the Pages site. Best score, mute, and nickname stay in `localStorage` on the device.
