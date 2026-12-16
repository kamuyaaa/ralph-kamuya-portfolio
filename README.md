# Ralph Kamuya — A Visual Portfolio

A story-led portfolio set in a fictional city. Scrolling advances the camera through the chapters, while pointer movement lets visitors look around. Project links and story copy are defined in `src/chapters.js`.

## Run locally

```bash
npm install
npm run dev
```

Vite prints the local preview URL. Use `npm run build` to create the production bundle.

## Story documents

- `STORY_BLUEPRINT.md` records the narrative, chapter order, and content guardrails.
- `VISUAL_INTERACTION_PLAN.md` records the visual direction and camera, sound, accessibility, and performance plan.

The 3D city is built from procedural geometry in `src/JourneyWorld.jsx`. Story and project content lives in `src/chapters.js`.

## Deploy

The site is configured for GitHub Pages. Push to `main` to build and publish through the workflow in `.github/workflows/deploy.yml`.

## Sound credits

Sound is opt-in and uses one streamed recording at a time. The clips require an internet connection:

- Background ambience: “Country Night Noise” by hc, released to the public domain via PDSounds ([source](https://commons.wikimedia.org/wiki/File:Country_night_noise.ogg)).
- Hospital monitor: “Heart Monitor Beep” by samfk360, CC0 ([source](https://commons.wikimedia.org/wiki/File:Heart_Monitor_Beep--freesound.org.mp3)).
- Ambulance: “Ambulance Sounds2” by Demircimehmed, CC BY-SA 4.0 ([source](https://commons.wikimedia.org/wiki/File:Ambulance_Sounds2.wav)).
- Rocket launch: NASA’s “SLS Test Fire” recording ([NASA Historical Sounds](https://www.nasa.gov/historical-sounds/)); NASA media usage guidelines apply.
- Background music: “Wholesome” by Kevin MacLeod, CC BY 4.0 ([source and license](https://commons.wikimedia.org/wiki/File:Wholesome_by_Kevin_MacLeod.ogg)). The score gently builds over the journey and lowers beneath scene recordings.
