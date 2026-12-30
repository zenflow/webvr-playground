# WebVR Playground

Cube Toss is a buildless WebXR playground. The entry point is `dist/index.html`. Serve the static directory over HTTPS for a headset. The preview uses a 2D canvas to project the same 3D cube and works without WebGL. Immersive sessions use Three.js and WebGL.

## Play

- In a browser, drag and release to throw. Use **Recall cube** to return it. With the canvas focused, use the arrow keys to toss and Space to recall.
- Choose **Enter AR** or **Enter VR** on an XR device. The 25 cm cube starts 65 cm ahead and 10 cm down. AR keeps the background transparent. VR uses a dark background.
- Bring either hand to the cube or line up the fingers with it. A small ring marks the midpoint between thumb and index finger. Mint means ready, gold means held and violet means returning.
- Pinch to grab, turn your wrist to rotate, then release slowly to place or during a swing to throw. Touching with one fingertip still stops, drags and flicks the spin.
- Pinch in empty space and pull about 9 cm toward yourself within a second to recall, even in flight or out of view. Keep pinching to catch. Opening early leaves the cube at the last return target.
- Use **Recenter cube** on the spin panel or optional DOM overlay to start again from the current viewpoint. Use **Exit XR** or the browser's own controls to leave.

## Input and motion

The hand meshes use all 25 joints. Pinching only needs the thumb and index tips. Raw joint measurements and native select events feed the same grip. The device ray and the line from the viewer through the fingertips both work for the nearby floating cube. For distant throws, the pull gesture works independently of aim. Spin-panel selection is kept separate from grabbing.

The detector closes at 33 mm and reopens above 47 mm unless the runtime reports a native action. A grip survives short dropouts up to 145 ms. Extended tracking loss, cancellation and implausible pose changes release without throwing. An oriented box is used for reach and floor contact. Throws follow gravity and bounce on the XR floor, estimated at 1.55 m below the initial viewer pose if floor tracking is unavailable. Walls and furniture are not tracked.

Angular velocity is constant in world space. The X/Y/Z controls accept signed degrees per second. A fingertip drag uses tangential velocity with a 720°/s limit. The 3D panel to the right supports steps, sliders, exact decimal entry, zero spin and recentering. It renders the HTML form to a texture. A repaint replaces and disposes the previous texture so keypad resizing never resizes immutable GPU storage.

## Verification

Run `node --test tests/*.test.mjs` for motion, input, spin, glove and texture regressions. Serve the repository root locally for the two browser checks.

- `tests/qa-immersive.html` drives the production XR scene with synthetic joint poses, select events and a test renderer. It exercises hand model loading, placement, grip, release, recall, catch, recenter and session cleanup.
- `tests/qa-resize.html` checks the actual HTML panel, simulated rays, keypad resizing, apply, cancel and follow-up edits.

On a headset, verify both hands, early pinch, a slow placement, a moving release, an out-of-view return and a second throw. Check panel selection and exit/re-entry. Automated tests cannot measure hand-tracker accuracy, latency or stereo rendering.

## Dependencies

The site uses vendored Three.js 0.180.0, GLTFLoader, BufferGeometryUtils, hand models from `@webxr-input-profiles/assets` 1.0.20 and `three-html-render` 0.2.1. Licenses are in `dist/vendor/` and `dist/models/hands/`. No CDN requests or installation are required.
