import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, BoxGeometry, Vector3, Quaternion } from '../dist/vendor/three.module.js';
import { TrackedGlove, JOINT_NAMES } from '../dist/gloves.js';
import { createXRInput } from '../dist/xr-input.js';
import { createCubeMotion } from '../dist/cube-motion.js';

function rig(side = 'right') {
  const cube = new Mesh(new BoxGeometry(.25, .25, .25));
  cube.position.set(0, 0, -.65);
  const motion = createCubeMotion(cube);
  const viewer = new Vector3(), glove = new TrackedGlove(null, side);
  const session = new EventTarget();
  const source = { handedness: side, hand: new Map(JOINT_NAMES.map(j => [j,j])) };
  session.inputSources = [source];
  const pose = { point: new Vector3(0, 0, -.50), gap: .075, missing: new Set() };
  const panel = { hits: 0, aimed: false, pointsAt(){ return this.aimed; }, select(){ this.hits++; } };
  const space = {};
  const frame = {
    getPose(target) {return {transform: target};},
    getJointPose(joint) {
      if (pose.missing.has(joint)) return null;
      const position = pose.point.clone();
      if (joint === 'thumb-tip') position.x -= pose.gap/2;
      if (joint === 'index-finger-tip') position.x += pose.gap/2;
      return { transform: { position, orientation: new Quaternion() }, radius: .01 };
    },
  };
  const input = createXRInput([glove], panel, () => space, () => motion.canSelect);
  input.attach(session);
  let now = 0;
  function tick(dt = 16) {
    const samples = input.read(frame, space);
    motion.update(samples, viewer, now += dt);
    input.finish();
    return motion.state;
  }
  function send(...events) {
    for (const type of events) {
      session.dispatchEvent(Object.assign(new Event(type), {inputSource:source,frame}));
    }
  }
  return { cube, motion, source, session, panel, glove, input, pose, tick, send };
}

for (const side of ['left','right']) {
  test(side+' pinch works before skin load and with part of a hand occluded', () => {
    const { cube, motion, pose, glove, tick } = rig(side);
    pose.missing.add('pinky-finger-tip');
    tick();
    assert.ok(motion.focus);
    assert.equal(glove.group.visible, false);
    pose.gap = .029;
    assert.equal(tick(), 'held');
    pose.point.y += .03;
    pose.gap = .039;
    tick();
    assert.ok(Math.abs(cube.position.y-.03)<1e-6);
    pose.gap = .056;
    assert.equal(tick(), 'thrown');
  });
}

test('closing early then approaching grabs without a second pinch', () => {
  const {pose, tick, motion} = rig();
  pose.gap = .017;
  for (const x of [.36,.31,.26,.22]) {
    pose.point.x = x;
    assert.equal(tick(), 'floating');
    assert.equal(motion.pulling, true);
  }
  pose.point.x = .145;
  assert.equal(tick(), 'held');
});

test('a short reach aligned with the cube draws it to the fingers', () => {
  const {pose, tick, cube} = rig();
  pose.point.z = -.32;
  tick();
  pose.gap = .023;
  assert.equal(tick(), 'returning');
  for(let i=0;i<10;i++) tick();
  assert.equal(tick(), 'held');
  assert.ok(Math.abs(cube.position.z + .465) < 1e-6);
});

test('one missing frame and a 105 ms stall preserve the grip without a velocity spike', () => {
  const {pose, tick, cube} = rig();
  pose.gap = .02;
  tick();
  pose.missing.add('thumb-tip');
  assert.equal(tick(), 'held');
  pose.missing.clear();
  pose.point.x = .06;
  assert.equal(tick(89), 'held');
  assert.ok(Math.abs(cube.position.x-.06)<1e-6);
  pose.gap = .07;
  assert.equal(tick(), 'floating');
});

test('persistent tracking loss releases in place without launching', () => {
  const {pose, tick, cube} = rig();
  pose.gap = .022;
  tick();
  pose.point.y += .04;
  tick();
  pose.missing.add('index-finger-tip');
  const p = cube.position.clone();
  for(let i=0;i<15;i++) tick();
  assert.equal(tick(), 'floating');
  assert.ok(cube.position.equals(p));
});

test('device select with wider tips grabs, releases once, and does not click a panel on the way out', () => {
  const {pose, tick, send, panel, source} = rig();
  pose.gap = .038;
  source.targetRaySpace = {position:new Vector3(),orientation:new Quaternion()};
  tick();
  send('selectstart');
  assert.equal(tick(), 'held');
  pose.point.y += .04;
  panel.aimed = true;
  tick();
  pose.gap = .02;
  send('select','selectend');
  assert.equal(tick(), 'thrown');
  assert.equal(tick(), 'thrown');
  assert.equal(panel.hits, 0);
});

test('native cancel after motion cannot throw or click', () => {
  const { tick, send, pose, panel } = rig();
  send('selectstart');
  assert.equal(tick(), 'held');
  pose.point.x = .04;
  tick();
  send('selectend');
  assert.equal(tick(), 'floating');
  assert.equal(panel.hits, 0);
});

test('a pinch begun at the spin panel is reserved through release', () => {
  const {cube, tick, send, pose, panel, source} = rig();
  cube.position.z = -3;
  source.targetRaySpace = {position:new Vector3(),orientation:new Quaternion()};
  panel.aimed = true;
  send('selectstart');
  tick();
  pose.point.z += .16;
  assert.equal(tick(), 'floating');
  send('select','selectend');
  assert.equal(panel.hits, 1);
});

test('a ray can target the cube when it does not overlap the hand silhouette', () => {
  const {motion, pose, tick, source, send} = rig();
  pose.point.x = .32;
  source.targetRaySpace = {position:new Vector3(),orientation:new Quaternion()};
  tick();
  assert.ok(motion.focus);
  send('selectstart');
  assert.equal(tick(), 'returning');
  for(let i=0;i<10;i++) tick();
  assert.equal(tick(), 'held');
});

test('native ray and grip can move and throw when no XRHand is available', () => {
  const {tick, source, send, cube, input, panel} = rig();
  source.hand = null;
  source.targetRaySpace = {position:new Vector3(),orientation:new Quaternion()};
  source.gripSpace = {position:new Vector3(0,0,-.50),orientation:new Quaternion()};
  send('selectstart');
  assert.equal(tick(), 'held');
  source.gripSpace.position.x = .04;
  tick();
  assert.ok(Math.abs(cube.position.x-.04) < 1e-6);
  send('select','selectend');
  assert.equal(tick(), 'thrown');
  input.attach(null);
  send('selectstart','select','selectend');
  assert.equal(panel.hits, 0);
});

test('brief source replacement on the same side preserves a physical grip', () => {
  const {session, source, pose, tick, cube} = rig();
  pose.gap = .022;
  tick();
  session.inputSources = [];
  assert.equal(tick(), 'held');
  session.inputSources = [{...source}];
  pose.point.x = .026;
  assert.equal(tick(), 'held');
  assert.ok(Math.abs(cube.position.x - .026)<1e-6);
  pose.gap = .065;
  tick(30);
  assert.notEqual(tick(), 'held');
});
