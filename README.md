# Brode's Snooze Dash

A tiny bedtime flyer, sponsored by [sleeptest.com](https://www.sleeptest.com). Brode, in a blue cap, puffs his way across a darkening bedroom, through stacks of pillows, blankets, mugs, clocks, bears, and lamps. Every 25 points a bed shows up with a little zzz bonus.

The cap and shirt are SleepTest blue and carry the SleepTest pulse mark.

## Share

Anyone can play at [https://antonior-eng.github.io/snooze-dash/](https://antonior-eng.github.io/snooze-dash/).

That page is the built game, in its own folder on the GitHub Pages site. The Two Volt TV home, privacy, and terms pages are separate. Each player's best score and mute setting stay in their own browser.

To publish a new build, run `npm run build` and replace `snooze-dash/index.html` in [antonior-eng/antonior-eng.github.io](https://github.com/antonior-eng/antonior-eng.github.io).

## Play locally

```bash
npm install
npm run dev
```

Open the local URL Vite prints. Tap, click, or press Space to puff upward. M toggles mute.

## Offline file

```bash
npm run build
```

`dist/index.html` is one self-contained file (script, styles, and font inlined). Open it directly in a browser.

Best score and mute are stored in `localStorage` on this device.
