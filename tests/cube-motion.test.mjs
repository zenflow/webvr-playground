import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, BoxGeometry, Vector3, Quaternion } from '../dist/vendor/three.module.js';
import { createCubeMotion } from '../dist/cube-motion.js';

function glove() {
  return {
    visible: false, rotation: new Quaternion(), point: new Vector3(),
    move(x, y, z, gap = .018) {
      this.visible = true;
      this.point.set(x, y, z);
      this.gap = gap;
    },
  };
}

function setup(hz = 60) {
  const left = glove(), right = glove(), viewer = new Vector3();
  const cube = new Mesh(new BoxGeometry(.25, .25, .25));
  cube.position.set(0, 0, -.65);
  const motion = createCubeMotion(cube);
  let now = 0;
  function tick(count = 1) {
    for (let i = 0; i < count; i++) motion.update([left, right].filter(h => h.visible), viewer, now += 1000 / hz);
    return motion.state;
  }
  function launch() {
    left.move(0, 0, -.52);
    assert.equal(tick(), 'held');
    for (let i = 1; i <= hz / 5; i++) {
      left.move(0, i / hz, -.52 - 2 * i / hz);
      tick();
    }
    left.move(0, .2, -.92, .06);
    assert.equal(tick(), 'thrown');
    assert.equal(motion.canSelect, false);
  }
  return { motion, cube, viewer, left, right, tick, launch };
}

for (const hz of [30, 60, 90]) {
  test('release follows swing, bounces, settles and returns at ' + hz + ' Hz', () => {
    const { launch, cube, right, tick, motion } = setup(hz);
    motion.reset(-1.4);
    launch();
    const release = cube.position.clone();
    tick(hz / 10);
    assert.ok(Math.abs(cube.position.z - release.z + .2) < .01);
    assert.ok(Math.abs(cube.position.y - release.y - .051) < .01);
    let bounced = false;
    for (let i = 0; i < hz * 2; i++) {
      const y = cube.position.y;
      tick();
      if (y < -1 && cube.position.y > y) bounced = true;
      assert.ok(cube.position.y >= -1.275);
    }
    assert.ok(bounced);
    assert.equal(motion.state, 'landed');
    assert.equal(cube.position.y, -1.275);
    cube.rotation.z = Math.PI / 4;
    tick();
    assert.ok(Math.abs(cube.position.y - (-1.4 + .125 * Math.SQRT2)) < 1e-6);
    right.move(0, 0, -.55);
    tick();
    right.move(0, 0, -.43);
    assert.equal(tick(), 'returning');
    assert.equal(motion.canSelect, false);
    right.move(0, 0, -.35);
    assert.equal(tick(hz), 'held');
    assert.ok(Math.abs(cube.position.z + .495) < .001);
    right.move(0, 0, -.35, .07);
    assert.equal(tick(), 'floating');
    assert.equal(motion.canTouch, false);
    tick(hz);
    assert.equal(motion.canTouch, true);
    assert.equal(motion.canSelect, true);
  });
}

test('rotated face grab keeps its offset, follows wrist, and resists a second hand', () => {
  const { cube, left, right, tick } = setup();
  cube.rotation.y = Math.PI / 4;
  left.move(0, 0, -.46);
  assert.equal(tick(), 'held');
  assert.equal(cube.position.z, -.65);
  right.move(.05, 0, -.65);
  for (let i = 1; i <= 10; i++) {
    left.rotation.setFromAxisAngle(new Vector3(0,1,0), i * Math.PI / 20);
    left.move(0, .01 * i, -.46, .033);
    tick();
  }
  assert.ok(cube.position.distanceTo(new Vector3(-.19,.1,-.46)) < 1e-6);
  tick(15);
  left.move(0, .1, -.46, .05);
  assert.equal(tick(), 'floating');
  const placed = cube.position.clone();
  tick(30);
  assert.ok(placed.equals(cube.position));
});

test('recall during flight can be released early without relaunching', () => {
  const { left, launch, tick, cube } = setup();
  launch();
  tick(10);
  left.move(0, 0, -.5);
  tick();
  left.move(0, 0, -.38);
  assert.equal(tick(), 'returning');
  left.move(0, 0, -.25, .06);
  assert.equal(tick(60), 'floating');
  assert.ok(Math.abs(cube.position.z + .525) < .001);
});

test('ordinary panel pinch, sideways drag, short tug and stale pinch do not recall', () => {
  const { left, motion, tick, cube } = setup();
  cube.position.z = -5;
  left.move(0, 0, -.5);
  tick();
  left.move(.25, 0, -.44);
  assert.equal(tick(), 'floating');
  assert.equal(motion.canSelect, true);
  tick(60);
  left.move(.25, 0, -.25);
  assert.equal(tick(), 'floating');
  left.move(.25, 0, -.25, .06);
  tick();
  assert.equal(cube.position.z, -5);
});

test('pull is relative to the viewer even after walking and turning', () => {
  const { right, tick, viewer } = setup();
  viewer.set(2, 1, 1);
  right.move(2.5, 1, 1);
  tick();
  right.move(2.38, 1, 1);
  assert.equal(tick(), 'returning');
});

test('tracking loss, implausible jumps and recentering stop the cube safely', () => {
  for (const type of ['loss','jump','reset']) {
    const { left, tick, motion, cube } = setup();
    left.move(0, 0, -.52);
    tick();
    left.move(.04, 0, -.52);
    tick();
    const before = cube.position.clone();
    if (type === 'jump') left.move(1, 0, -.52);
    else left.visible = false;
    if (type === 'reset') motion.reset();
    assert.equal(tick(60), 'floating');
    assert.ok(before.equals(cube.position));
  }
});

test('recenter cancels a return and discards its destination', () => {
  const { left, tick, motion, cube } = setup();
  cube.position.z = -3;
  left.move(0,0,-.6);
  tick();
  left.move(0,0,-.45);
  assert.equal(tick(), 'returning');
  motion.reset();
  left.visible = false;
  cube.position.z = -.65;
  assert.equal(tick(60), 'floating');
  assert.equal(cube.position.z, -.65);
});

test('a pinch kept closed on the other hand cannot steal a release', () => {
  const {left,right,tick} = setup();
  left.move(0,0,-.52);
  tick();
  right.move(0,0,-.52);
  assert.equal(tick(), 'held');
  left.move(0,0,-.52,.07);
  assert.equal(tick(30), 'floating');
  right.move(0,0,-.52,.07);
  tick();
  right.move(0,0,-.52);
  assert.equal(tick(), 'held');
});

test('a recall from behind stays clear of the viewpoint', () => {
  const {left,tick,cube,viewer} = setup();
  cube.position.set(0,0,1.6);
  left.move(0,0,-.56);
  tick();
  left.move(0,0,-.43);
  assert.equal(tick(),'returning');
  let step = 0;
  for (let i=0;i<45;i++) {
    const p = cube.position.clone();
    tick();
    assert.ok(cube.position.distanceTo(viewer) >= .35);
    step = Math.max(step, p.distanceTo(cube.position));
  }
  assert.equal(tick(), 'held');
  assert.ok(step < .45, 'Largest step '+step);
});

test('flat preview follows a captured pointer even with slow repaints', () => {
  const cube = new Mesh(new BoxGeometry(.25,.25,.25));
  const motion = createCubeMotion(cube,{x:.42,y:.15});
  motion.reset(-.35);
  const viewer=new Vector3(0,0,1.2);
  const pointer={captured:true, point:new Vector3(), rotation:new Quaternion(), gap:0, pressed:true};
  motion.update([pointer], viewer, 0);
  pointer.point.x=.25;
  motion.update([pointer], viewer, 620);
  assert.equal(cube.position.x,.25);
  pointer.gap=Infinity;
  pointer.pressed=false;
  motion.update([pointer],viewer,645);
  assert.equal(motion.state,'floating');
  motion.toss(1.5, 1);
  for(let i=1;i<90;i++) {
    motion.update([],viewer,645+16*i);
    assert.ok(Math.abs(cube.position.x)<=.42 && cube.position.y<=.15);
  }
  motion.returnHome(new Vector3(),2100);
  motion.update([],viewer,2550);
  assert.equal(motion.state,'floating');
  assert.ok(cube.position.length()<1e-6);
});
