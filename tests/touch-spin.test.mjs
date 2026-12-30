import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, BoxGeometry, Vector3 } from '../dist/vendor/three.module.js';
import { createTouchSpin } from '../dist/touch-spin.js';
import { advanceSpin } from '../dist/spin.js';

function setup(hz = 60) {
  const cube = new Mesh(new BoxGeometry(.25, .25, .25));
  cube.position.set(.7, -.1, -.65);
  const spin = new Vector3(18,45,9);
  const touch = createTouchSpin(cube, spin);
  const tip = { position: new Vector3(), radius: .009 };
  let now = 0;
  function frame(x, y, z, others = []) {
    tip.position.set(x,y,z).add(cube.position);
    now += 1000 / hz;
    const active = touch.update(x == null ? [] : [tip, ...others], now);
    advanceSpin(cube.quaternion, spin, 1/hz);
    return active;
  }
  return { cube, spin, frame, touch };
}

test('near misses preserve spin, rotated faces accept a touch', () => {
  const { frame, cube, spin } = setup();
  cube.rotation.y = Math.PI / 4;
  assert.equal(frame(.13, 0, .13), false);
  assert.deepEqual(spin.toArray(), [18,45,9]);
  assert.equal(frame(0, 0, .18), true);
  assert.equal(spin.length(), 0);
});

test('hold through tremor and lift off centre without restarting', () => {
  const { frame, spin, cube } = setup();
  frame(.07, 0, .133);
  const initial = cube.quaternion.clone();
  for (let i=0; i<40; i++) frame(.07 + .001 * (-1)**i,0,.133);
  assert.ok(cube.quaternion.equals(initial));
  frame(.07,0,.145);
  assert.equal(frame(.07,0,.17),false);
  assert.equal(spin.length(),0);
});

for (const hz of [30,60,90]) {
  test('direction and momentum at ' + hz + ' Hz', () => {
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const { frame, spin, cube } = setup(hz);
      for (let i=0; i<=hz/10; i++) frame(dx*i*.6/hz, dy*i*.6/hz, .131);
      const before = cube.quaternion.clone();
      frame(.06*dx,.06*dy,.2);
      const speed = spin.length();
      assert.ok(speed > 140 && speed < 300, 'flick speed '+speed);
      assert.ok(spin.y*dx - spin.x*dy > 140);
      for(let i=0; i<hz; i++) frame(0,0,.35);
      assert.equal(spin.length(),speed);
      assert.ok(cube.quaternion.angleTo(before) > 1);
    }
  });
}

test('a second finger does not cancel a drag, holding then stops it', () => {
  const { frame, spin, cube } = setup();
  const other = { position: cube.position.clone(), radius: .01 };
  frame(0,0,.13);
  frame(.015,0,.13,[other]);
  assert.ok(spin.y > 0);
  for(let i=0;i<10;i++) frame(.015,0,.13,[other]);
  assert.equal(spin.length(),0);
});

test('tracking loss while dragging stops motion and discards history', () => {
  const { frame, spin } = setup();
  frame(0,0,.13);
  frame(-.02,0,.13);
  assert.ok(spin.y < 0);
  assert.equal(frame(), false);
  assert.equal(spin.length(),0);
  frame(.02,0,.13);
  assert.equal(spin.length(),0);
});

import { readFile } from 'node:fs/promises';
import { GLTFLoader } from '../dist/vendor/addons/loaders/GLTFLoader.js';
import { TrackedGlove, JOINT_NAMES } from '../dist/gloves.js';

for (const side of ['left', 'right']) {
  test(side + ' glove passes tracked tips through to cube contact', async () => {
    const data = await readFile(new URL('../dist/models/hands/' + side + '.glb', import.meta.url));
    const model = await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '');
    const glove = new TrackedGlove(model.scene, side);
    const { touch, cube, spin } = setup();
    const hand = new Map(JOINT_NAMES.map(name => [name, name]));
    const point = cube.position.clone().add(new Vector3(0, 0, .134));
    const frame = { getJointPose: name => ({
      radius: .011, transform: { position: name === 'index-finger-tip' ? point : new Vector3(), orientation: cube.quaternion }
    }) };
    assert.equal(glove.tips.length, 5);
    assert.ok(glove.update(frame, {}, {hand}));
    assert.ok(touch.update(glove.tips, 0));
    assert.equal(spin.length(), 0);
    point.y += .015;
    glove.update(frame, {}, {hand});
    assert.ok(touch.update(glove.tips, 16));
    assert.ok(spin.x < 0);
  });
}
