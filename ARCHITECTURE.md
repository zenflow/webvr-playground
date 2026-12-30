# Cube Toss architecture

The [requirements](README.md#requirements) describe what players should be able to do. The details below describe the current implementation. Distances, timing and colour choices are tuning values.

## Rendering and input

[app.js](dist/app.js) shares one Three.js cube and spin vector between the 2D canvas preview and the immersive WebGL scene. The preview projects the cube without requiring WebGL. AR keeps the background transparent. VR uses a dark background.

[xr-scene.js](dist/xr-scene.js) places the 25 cm cube 65 cm ahead and 10 cm down from the viewer on entry or recenter. It then uses local XR space so moving your head leaves the cube in the room.

[xr-input.js](dist/xr-input.js) combines native select events and thumb-to-index distance into one grip per hand. Pinching needs only the two tips. The glove mesh needs all 25 joints, so partial tracking or a loading model can hide a glove while input still works. A controller can supply a grip and ray. Panel selection and cube gestures share input, so a release must not also press a button.

## Motion

[cube-motion.js](dist/cube-motion.js) handles floating, held, thrown, landed and returning states. Three.js supplies vectors, quaternions, rays and boxes. The app handles motion directly, without a separate physics engine.

- Grip uses a 33 mm close threshold and a 47 mm reopen threshold unless a native action takes precedence. Contact uses the rotated cube. A ray or visual alignment can bring a nearby floating cube to the fingers.
- A held cube keeps its offset from the hand. Brief tracking gaps have 145 ms of grace. Cancellation, prolonged loss or an implausible jump releases the cube without a throw.
- A moving release uses recent hand velocity. Flight applies gravity and damped bounces against one floor plane. The fallback floor is 1.55 m below the initial or recentered viewpoint. Only the preview has walls. The XR scene has no room geometry or bystander tracking.
- A pull of 8.5 cm toward the viewer within one second starts a return. A sustained pinch catches it. A return from behind curves around the viewer.

[spin.js](dist/spin.js) integrates constant world-space angular velocity. [touch-spin.js](dist/touch-spin.js) turns tangential fingertip motion into spin, capped at 720°/s. The first touching fingertip controls a drag. Lifting allows coasting. Losing tracking stops the drag.

## In-world controls

[xr-spin-panel.js](dist/xr-spin-panel.js) renders an HTML form to a texture and maps XR rays to the controls. Steps, sliders, decimal entry and zero spin work without a system keyboard or DOM overlay. The keypad changes the form's size. Each repaint snapshots the canvas and replaces and disposes the previous texture to avoid resizing immutable GPU storage.

## Bundled dependencies

[Three.js 0.180.0](dist/vendor/THREE-LICENSE.txt) includes GLTFLoader and BufferGeometryUtils with local imports. The [hand models](dist/models/hands/LICENSE.md) come from `@webxr-input-profiles/assets` 1.0.20. The panel uses [three-html-render 0.2.1](dist/vendor/three-html-render/LICENSE) and its [dependency notices](dist/vendor/three-html-render/dependencies.txt). These assets ship locally so play requires no CDN.
