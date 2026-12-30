import * as T from './vendor/three.module.js';
import { createGloves } from './gloves.js?v=10';
import { createTouchSpin } from './touch-spin.js';
import { createCubeMotion } from './cube-motion.js?v=10';
import { advanceSpin } from './spin.js';
import { createSpinPanel } from './xr-spin-panel.js?v=10';
import { createXRInput } from './xr-input.js?v=10';
import { createFeedback, instructions } from './xr-feedback.js?v=11';
import { createDepthDiagnostic } from './xr-depth.js';

export function createImmersive(renderer, cube, spin, controls) {
  let session = null;
  renderer.setClearColor(0x080e19, 0);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local');
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(50, 1, .01, 100);
  const key = new T.DirectionalLight(0xffffff, 2.7);
  key.position.set(2,4,3);
  const rim = new T.DirectionalLight(0x8488ff, 2);
  rim.position.set(-3,1,-2);
  scene.add(cube, new T.HemisphereLight(0xc8e9ff, 0x223355, 2.1), key, rim);

  const gloves = createGloves(scene);
  const feedback = createFeedback(scene, cube);
  const touch = createTouchSpin(cube, spin), motion = createCubeMotion(cube);
  const viewer = new T.Vector3(), orientation = new T.Quaternion();
  let needsPlacement = true, floorSpace = null, lastTime = null;
  let depth = null;
  let touching = false, nextRefresh = 0;
  const displayedSpin = new T.Vector3();
  function recenter() { needsPlacement = true; }
  const panel = createSpinPanel(scene, () => spin, (axis,value) => {
    spin[axis] = value;
    controls.syncSpin();
  }, recenter);
  const input = createXRInput(gloves, panel, () => renderer.xr.getReferenceSpace(),
    () => !needsPlacement && !touching && motion.canSelect);

  function frameLoop(time, frame) {
    if (!session || !frame || frame.session !== session) return;
    const space = renderer.xr.getReferenceSpace();
    const pose = space && frame.getViewerPose(space);
    if (!pose || session.visibilityState === 'hidden' || session.visibilityState === 'visible-blurred') {
      // A system dialog or a lost viewer pose must not complete a throw.
      motion.update([], viewer, time);
      touch.update([],time);
      depth?.loseTracking();
      lastTime = null;
      return;
    }
    viewer.copy(pose.transform.position);
    orientation.copy(pose.transform.orientation);
    if (needsPlacement) {
      const floor = floorSpace && frame.getPose(floorSpace, space);
      motion.reset(floor?.transform.position.y ?? viewer.y - 1.55);
      depth?.reset(floor?.transform.position.y);
      touch.reset();
      cube.position.set(0, -.10, -.65).applyQuaternion(orientation).add(viewer);
      panel.place(viewer,orientation);
      needsPlacement = false;
    }
    const delta = lastTime === null ? 0 : T.MathUtils.clamp((time-lastTime)/1000, 0, .05);
    lastTime = time;
    const previous = motion.state;
    if (controls.rotating && previous !== 'held' && previous !== 'returning') {
      advanceSpin(cube.quaternion, spin, delta);
    }

    const samples = input.read(frame, space);
    motion.update(samples, viewer, time);
    if (previous !== motion.state) touch.reset();
    const active = motion.canTouch && touch.update(input.tips, time);
    if (active && !controls.rotating) controls.resume();
    // Paint the HTML texture only when needed, and always on a final spin change.
    if (active !== touching || (active && time >= nextRefresh && !spin.equals(displayedSpin))) {
      displayedSpin.copy(spin);
      controls.syncSpin();
      panel.draw();
      nextRefresh = time + 125;
    }
    touching = active;
    feedback.update(motion, samples, touching, orientation);
    const reading = depth?.update(frame, pose, time, motion.state);
    const text = instructions(motion, samples, touching, session.enabledFeatures);
    if (session.domOverlayState) {
      controls.status(text);
      if (reading) feedback.showLabel(reading, viewer, orientation);
    } else {
      feedback.showLabel(text, viewer, orientation, reading);
    }
    input.finish();
    panel.update(frame, space, motion.canSelect ? session.inputSources : []);
    renderer.render(scene, camera);
  }

  function stop() {
    session = null;
    depth = null;
    renderer.setAnimationLoop(null);
    input.attach(null);
    feedback.hide();
    for (const glove of gloves) glove.group.visible = false;
    touch.reset();
    motion.reset();
    panel.hide();
    touching = false;
    floorSpace = lastTime = null;
    controls.syncSpin();
  }
  renderer.xr.addEventListener('sessionend', () => {
    stop();
    controls.exit();
  });
  async function start(mode, requested) {
    scene.background = mode === 'immersive-vr' ? new T.Color(0x080e19) : null;
    depth = controls.diagnoseDepth && mode === 'immersive-ar' ? createDepthDiagnostic(cube) : null;
    needsPlacement = true;
    floorSpace = await requested.requestReferenceSpace('local-floor').catch(() => null);
    session = requested;
    input.attach(requested);
    renderer.setAnimationLoop(frameLoop);
    await renderer.xr.setSession(requested);
  }
  return { start, stop, panel, recenter };
}
