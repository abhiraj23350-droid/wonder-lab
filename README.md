# Wonder Lab! 🔬

An explorable with four playgrounds you can spin, touch and test. Every chapter has a guess, an experiment, three star missions and a "why did that happen?" explanation. All chapters are open from the start.

| Chapter | What you do |
|---|---|
| 🧠 Brain | Spin a 3D hologram brain, touch its 7 parts (4 lobes, cerebellum, brainstem and the hidden hippocampus in X-ray mode), and slide the age to see how brain weight grows from newborn to senior. |
| ❤️ Heart | Watch a beating 3D heart, touch chambers, valves and vessels, follow blue (low oxygen) and red (oxygen-rich) blood, switch on the electric signal (SA node, AV node, Purkinje fibres), watch the ECG, and exercise to see how the brainstem speeds the heart up. |
| 🐜 Ant Highways | Draw walls and watch ants find the shortest path using only smell trails. |
| 🌈 Rainbows | Trace a sunbeam through a raindrop and find out why rainbows sit at about 42°. |

## Built with
Plain HTML, CSS and JavaScript with the Canvas API. No frameworks, no build step, no libraries. The 3D holograms use a small home-made 3D engine (`js/holo.js`): shapes are clouds of dots that are rotated and projected to 2D with a simple perspective formula. The only outside file is the Fredoka font from Google Fonts. All art is drawn with code (no AI-generated images or audio, and the optional heartbeat sound is synthesised in the browser).

## Run it
Open `index.html` in a browser. To host it, push the folder to GitHub and turn on GitHub Pages.

## Files
- `index.html`, `style.css`: page and look
- `js/core.js`: page switching, sliders, stars, confetti
- `js/holo.js`: the 3D hologram engine
- `js/brain.js`, `js/heart.js`: the two body chapters (data and facts at the top of each file)
- `js/ants.js` (with `js/antsim.js`), `js/rainbow.js` (with `js/raymath.js`): the other two chapters

## About the numbers
Organ weights, heart rates and blood volumes are rounded averages and differ between people (for example adult men's brains and hearts are a little heavier than women's on average). Individual parts of the brain and heart are not weighed separately by age in medicine, so each part shows an adult approximation or a wall thickness instead.

## Credits and science
- Anatomy facts: standard physiology and anatomy textbook values, rounded.
- Taxi driver hippocampus study: Maguire et al., 2000.
- Rainbow physics: Snell's law and the refractive index of water for each colour.
- Ants: ant colony optimisation (Dorigo).
