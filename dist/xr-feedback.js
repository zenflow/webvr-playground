import * as T from './vendor/three.module.js';

const BLUE = 0x99daff, READY = 0x63ffda, HELD = 0xffce6a, RETURN = 0xb2a1ff;

// Visible with or without the optional DOM overlay. The reticle is drawn even
// when the pinch point has passed just inside the opaque cube.
export function createFeedback(scene, cube) {
  const edges = new T.LineSegments(new T.EdgesGeometry(cube.geometry),
    new T.LineBasicMaterial({ color: BLUE, transparent: true }));
  cube.add(edges);
  const reticles = Array.from({length: 2}, () => {
    const ring = new T.Mesh(new T.RingGeometry(.0085, .011, 32), new T.MeshBasicMaterial({
      color: READY, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    }));
    ring.renderOrder = 20;
    ring.visible = false;
    scene.add(ring);
    return ring;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const label = new T.Mesh(new T.PlaneGeometry(.62, .058), new T.MeshBasicMaterial({
    map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  }));
  label.visible = false;
  label.renderOrder = 19;
  scene.add(label);
  let previous = '';

  function showLabel(text, viewer, orientation, reading) {
    label.visible = !!text;
    if (!text) return;
    const message = reading ? reading + '\n' + text : text;
    if (message !== previous) {
      previous = message;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = '500 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const width = Math.min(1020, Math.max(ctx.measureText(text).width, reading ? ctx.measureText(reading).width : 0) + 68);
      ctx.fillStyle = 'rgba(7, 16, 35, .88)';
      ctx.beginPath();
      ctx.roundRect(512 - width / 2, reading ? 0 : 11, width, reading ? 96 : 74, 37);
      ctx.fill();
      ctx.fillStyle = 'white';
      if (reading) ctx.fillText(reading, 512, 29, 950);
      ctx.fillText(text, 512, reading ? 68 : 50, 950);
      map.needsUpdate = true;
    }
    label.position.set(0, .235, -1.08).applyQuaternion(orientation).add(viewer);
    label.quaternion.copy(orientation);
  }

  function update(motion, samples, touching, orientation) {
    const held = motion.state === 'held', returning = motion.state === 'returning';
    const ready = !!motion.focus || touching;
    const color = held ? HELD : returning ? RETURN : ready ? READY : BLUE;
    edges.material.color.setHex(color);
    cube.material.emissive.setHex(held ? 0x714207 : returning ? 0x3b1a80 : ready ? 0x006451 : 0x03142c);
    // Deliberate visible feedback even on displays with thin line rendering.
    cube.material.color.setHex(held ? 0xffbb4b : returning ? 0x9482ff : ready ? 0x22dfc5 : 0x388eea);
    reticles.forEach((ring, i) => {
      const s = samples[i];
      ring.visible = !!s && !s.rayOnly && (!s.panel || motion.focus === s);
      if (!ring.visible) return;
      const selected = motion.focus === s;
      const pinched = motion.pinched(s);
      ring.position.copy(s.point);
      ring.quaternion.copy(orientation);
      ring.material.color.setHex(selected ? color : pinched ? RETURN : BLUE);
      ring.material.opacity = selected || pinched ? 1 : .58;
      ring.scale.setScalar(selected ? 1.15 : pinched ? .8 : .64);
    });
  }
  function hide() {
    label.visible = false;
    reticles.forEach(r => r.visible = false);
  }
  return { update, showLabel, hide };
}

export function instructions(motion, samples, touching, features) {
  if (motion.state === 'returning') return motion.focus ? 'Keep pinching to catch' : 'Returning cube';
  if (motion.state === 'held') return 'Swing and release to throw';
  if (!samples.length) {
    return features && !features.includes('hand-tracking')
      ? 'Check hand tracking permission or use a controller'
      : 'Bring your hands into view';
  }
  if (motion.focus) return touching ? 'Pinch to grab or flick to spin' : 'Pinch to grab';
  if (motion.pulling) return 'Pull toward you to recall';
  if (motion.state === 'thrown' || motion.state === 'landed') return 'Pinch and pull to recall';
  if (samples.some(s => s.panel)) return 'Aim and pinch to adjust spin';
  return 'Reach for the cube or line up your fingers with it';
}
