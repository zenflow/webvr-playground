import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Matrix4, Mesh, PerspectiveCamera, Quaternion, Vector3 } from '../dist/vendor/three.module.js';
import { createDepthDiagnostic } from '../dist/xr-depth.js';

function setup() {
  const cube = new Mesh(new BoxGeometry(.25, .25, .25));
  cube.position.z = -1;
  const diagnostic = createDepthDiagnostic(cube);
  const camera = new PerspectiveCamera(90, 1, .01, 100);
  const view = { projectionMatrix: camera.projectionMatrix.elements, transform: { matrix: camera.matrix.elements } };
  const pose = { views: [view], transform: { orientation: camera.quaternion } };
  const depth = { width: 160, height: 160, getDepthInMeters: () => 1 };
  const frame = { session: { enabledFeatures: ['depth-sensing'] }, getDepthInformation: () => depth };
  let time = 0;
  function tick(state = 'floating', dt = 16) {
    camera.updateMatrix();
    return diagnostic.update(frame, pose, time += dt, state);
  }
  return { cube, camera, frame, pose, depth, diagnostic, tick };
}

test('one contact across both views and repeated frames, with no change to the cube', () => {
  const { cube, pose, tick, depth } = setup();
  pose.views.push({ ...pose.views[0], transform: { matrix: new Matrix4().makeTranslation(.06,0,0).elements } });
  assert.match(tick(), /160×160 · Contact 1/);
  assert.match(tick(), /Contact 1/);
  depth.getDepthInMeters = () => .87;
  assert.match(tick(), /clear · 1/);
  depth.getDepthInMeters = () => 1.13;
  assert.match(tick(), /clear · 1/);
  depth.getDepthInMeters = () => 1;
  assert.match(tick(), /Contact 2/);
  assert.deepEqual(cube.position, new Vector3(0,0,-1));
  assert.ok(cube.quaternion.equals(new Quaternion()));
});

test('uses normalized top-left view coordinates, asymmetric projection and the rotated box', () => {
  const { cube, depth, camera, tick } = setup();
  camera.position.set(.1, -.1, 0);
  camera.projectionMatrix.elements[8] = .2;
  cube.position.set(.5,.3,-1);
  // A patch 15–20 cm to the right of the cube centre is outside an unrotated face.
  depth.getDepthInMeters = (u,v) => u > .675 && u < .7 && Math.abs(v - .3) < .04 ? 1 : 2;
  assert.match(tick(), /clear/);
  cube.rotation.y = Math.PI / 4;
  assert.match(tick(), /Contact/);
  cube.position.z = 1;
  tick(); // The swept path still includes the last visible position.
  assert.match(tick(), /out of view/);
});

test('a throw crossing a wall between frames counts, without mistaking cube motion for a swat', () => {
  const { cube, tick } = setup();
  cube.position.z = -.8;
  assert.match(tick('thrown'), /clear/);
  cube.position.z = -1.2;
  assert.match(tick('thrown'), /Contact 1 · –/);
  assert.match(tick('thrown'), /clear · 1/);
});

test('a repeated stray reading cannot create a contact across eyes or sweep steps', () => {
  const { cube, depth, pose, tick } = setup();
  pose.views.push({...pose.views[0]});
  depth.getDepthInMeters = (u,v) => u === .5 && v === .5 ? 1 : 2;
  assert.match(tick(), /clear · 0/);
  cube.position.z = -1.1;
  assert.match(tick('thrown'), /clear · 0/);
});

test('missing depth, invalid samples, lost tracking and gestures break the sweep', () => {
  const { cube, frame, depth, diagnostic, tick } = setup();
  const read = frame.getDepthInformation;
  for (const interrupt of [
    () => { frame.getDepthInformation = undefined; assert.match(tick(), /unavailable/); },
    () => { frame.getDepthInformation = () => null; assert.match(tick(), /no frame/); },
    () => { frame.getDepthInformation = () => { throw Error(); }; assert.match(tick(), /no frame/); },
    () => { depth.getDepthInMeters = () => NaN; assert.match(tick(), /no samples/); },
    () => diagnostic.loseTracking(),
    () => diagnostic.reset(),
    () => assert.match(tick('held'), /paused/),
    () => assert.match(tick('returning'), /paused/),
  ]) {
    diagnostic.reset();
    cube.position.z = -.8;
    tick();
    interrupt();
    frame.getDepthInformation = read;
    depth.getDepthInMeters = () => 1;
    cube.position.z = -1.2;
    assert.match(tick(), /clear · 0/);
    cube.position.z = -1;
    assert.match(tick(), /Contact 1/);
  }
});

test('only repeated motion establishes direction, including toward the wearer', () => {
  const { depth, tick, diagnostic } = setup();
  for (const sign of [1,-1]) {
    diagnostic.reset();
    let x = -.08 * sign;
    depth.getDepthInMeters = u => Math.abs((u - .5) * 2 - x) < .045 ? 1 : 2;
    assert.match(tick(), /Contact 1 · –/);
    x = 0;
    assert.match(tick(), /Contact 1 · –/);
    tick();
    x = .08 * sign;
    assert.match(tick(), sign === 1 ? /right/ : /left/);
  }
  diagnostic.reset();
  for (const z of [1.08, 1.04, 1]) {
    depth.getDepthInMeters = () => z;
    tick();
  }
  assert.match(tick(), /toward you/);
  assert.match(tick('floating', 150), /Contact 2 · –/);
});

test('head turns across a fixed wall do not report motion even as the contact leaves view', () => {
  const { camera, depth, tick } = setup();
  camera.fov = 50;
  camera.updateProjectionMatrix();
  for (const yaw of [-.24, -.14, -.05, .05, .14, .24, .30, .36, .40, .44]) {
    camera.rotation.y = yaw;
    // Intersect each eye ray with the stationary world plane z = -1.
    depth.getDepthInMeters = u => 1 / (Math.cos(yaw) + (2*u-1) * Math.sin(yaw) / camera.projectionMatrix.elements[0]);
    assert.match(tick(), /Contact 1 · –/);
  }
});

test('a known floor beneath a landed cube is clear until a shoe passes above it', () => {
  const { camera, cube, depth, tick, diagnostic } = setup();
  camera.rotation.x = -Math.PI / 2;
  cube.position.set(0, -1.425, 0);
  diagnostic.reset(-1.55);
  depth.getDepthInMeters = () => 1.54;
  assert.match(tick('landed'), /clear · 0/);
  for (const x of [-.08, 0, .08]) {
    depth.getDepthInMeters = u => Math.abs((u - .5) * 2 * 1.425 - x) < .05 ? 1.45 : 1.54;
    tick('landed');
  }
  assert.match(tick('landed'), /Contact 1 · right/);
});
