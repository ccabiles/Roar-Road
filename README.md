# Roar Road

A 3D movement game for young children, played in a browser with a laptop camera and microphone.

## Run it

Serve this folder and open it in a desktop browser:

    python3 -m http.server 8000

Then go to http://localhost:8000 and allow the camera and microphone. Opening `index.html` directly from disk will not work.

## Layout

- `index.html`: the page, its styles and on-screen controls
- `js/`: the game, including body tracking, motion detection, voice, sound and the 3D world
- `vendor/`: bundled libraries and the body-tracking model (see `vendor/CREDITS.txt`)
- `favicon.ico`, `apple-touch-icon.png`: the browser tab and iPhone home screen icons
- `icons/`: the drawings those are made from, and a 1024px icon for an app store
- `motion-test.mjs`: simulated-movement checks for motion detection, run with `node motion-test.mjs`
