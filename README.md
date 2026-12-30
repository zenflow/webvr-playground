# WebVR Playground

[Play Cube Toss](https://webvr-playground.zenflow87.chatgpt.site/)

An experiment in using your hands to play with a spinning cube in WebXR on Android XR. Open it in Chrome on your glasses or headset. You can also try it on a phone or desktop.

## Requirements

### Current interactions

The wording of these existing requirements is a draft for review.

- **See the cube and your hands.** Start with a rotating cube a few feet in front of you. Show gloves that follow your tracked hands.
- **Control the spin.** Hold a fingertip against the cube to stop it spinning. Flick the cube and it continues to spin in the direction of the flick.
- **Adjust the numbers.** Show the values that define the spin and let the player edit them, including in AR and VR. Keep the controls to one side so they leave the cube clear.
- **Grab and throw.** Pinch the cube to pick it up. Move your hand while holding it, then release during a throw to send the cube in the direction of the swing.
- **Bring it back.** After a throw, pinch and pull toward yourself to bring the cube back within reach. You can grab and throw it again.

### Real-world collisions

**Planned for AR on XREAL Aura.** A person in view can interact with the cube without wearing or holding a device. Only the player wearing the glasses sees the cube.

| Interaction | What the player should see |
| --- | --- |
| Bounce | A thrown cube rebounds when it hits a person or another solid surface in view. |
| Swat | A hand striking the cube sends it in the direction of the swat, including back toward the player. |
| Kick | A foot can send a resting cube across the floor or redirect a moving cube. |

A near miss or a turn of the player's head alone should leave the cube's motion unchanged. Grabbing and pinch-and-pull recall still take priority.

Use only the depth data WebXR supplies for the surroundings. Keep the interactions that work reliably on the glasses. If only broad surfaces register, limit this phase to rebounds. If depth is unavailable or unreliable, keep the existing game playable.

Defer interactions that require the app to process camera images, run computer vision or track the other person's body. This phase excludes catching or throwing by the other person, multiplayer networking and room reconstruction.

## Playing the current version

Choose **Enter AR** or **Enter VR** and allow hand tracking. A ring marks the pinch point between your thumb and index finger. Reach for the cube or line up your fingers with it. Mint means ready, gold means held and violet means returning.

Turn your wrist to rotate the held cube. Release with your hand still to leave it in place. To recall it, pinch in empty space and pull about 9 cm toward yourself within a second. This works in flight and out of view. Keep pinching to catch it, or open early to leave it at the return target.

Use the panel on your right to edit X, Y and Z in degrees per second or **Recenter cube** to place it in front of you again. Use **Exit XR** when available or the browser's exit control.

In the flat preview, drag and release to throw. Choose **Recall cube** to bring it back. With the canvas focused, use the arrow keys to toss and Space to recall.

## Run locally

The files in [dist/](dist/) run as served. No build or package installation is needed. From the repository root, start a local server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:8000/dist/) on the same computer. Use the [local headset instructions](AGENTS.md#test-a-local-build-on-aura) to try unpublished changes on the glasses. The HTTPS link above runs the published version.

See [architecture](ARCHITECTURE.md) for the current design, dependencies and limitations, and [AGENTS.md](AGENTS.md#verification) for verification instructions.
