import { Vector3, Quaternion, MathUtils } from './vendor/three.module.js';

// All positions are in the same WebXR reference space as the cube.
// One fingertip owns the gesture so adjacent fingers cannot fight each other.
export function createTouchSpin(cube, spin) {
  const half = cube.geometry.parameters.width / 2;
  const inverse = new Quaternion();
  const local = new Vector3(), closest = new Vector3(), radius = new Vector3();
  const velocity = new Vector3(), target = new Vector3(), filtered = new Vector3();
  const anchor = new Vector3(), normal = new Vector3();
  const history = new Map();
  let owner = null, lastMotion = 0;

  function reset() {
    history.clear();
    owner = null;
    filtered.setScalar(0);
  }

  function update(tips, now) {
    inverse.copy(cube.quaternion).invert();
    let contact = null;
    for (const tip of tips) {
      let track = history.get(tip);
      if (!track) {
        track = { position: new Vector3(), time: -Infinity, inside: false };
        history.set(tip, track);
      }
      const point = tip.position;
      local.subVectors(point, cube.position).applyQuaternion(inverse);
      closest.copy(local).clampScalar(-half, half);
      // Extra release distance prevents chatter at a face or edge.
      const limit = tip.radius + (track.inside ? .018 : .004);
      const inside = local.distanceToSquared(closest) <= limit * limit;
      const dt = (now - track.time) / 1000;
      const continuous = dt > 0 && dt < .1 && point.distanceToSquared(track.position) < .1 ** 2;
      const entering = !owner && !track.inside && !contact && inside;
      if (owner === tip || entering) {
        if (inside) contact = tip;
        if (entering || !continuous) {
          filtered.setScalar(0);
          anchor.copy(continuous ? track.position : point);
          lastMotion = -Infinity;
          spin.setScalar(0);
        }
        if (continuous) {
          velocity.subVectors(point, track.position).divideScalar(dt);
          radius.subVectors(track.position, cube.position);
          normal.subVectors(local, closest).applyQuaternion(cube.quaternion).normalize();
          // Ignore lifting straight away from a face, including off-centre touches.
          const speed = velocity.length();
          const lifting = velocity.dot(normal) > .85 * speed ||
            velocity.dot(radius) > .8 * speed * radius.length();
          // r × v / |r|² follows the fingertip around the fixed centre.
          target.crossVectors(radius, velocity)
            .multiplyScalar(MathUtils.RAD2DEG / Math.max(radius.lengthSq(), half * half))
            .clampLength(0, 720);
          if (lifting) target.setScalar(0);
          filtered.lerp(target, 1 - Math.exp(-dt / .032));
          // Reject millimetre-scale tremor. Preserve a short flick through lift-off.
          if (!lifting && point.distanceToSquared(anchor) > .003 ** 2 &&
              target.length() > 24 && filtered.length() > 16) {
            anchor.copy(point);
            lastMotion = now;
            spin.copy(filtered).round();
          } else if (now - lastMotion > 55) {
            spin.setScalar(0);
          }
        }
      }
      track.inside = inside;
      track.position.copy(point);
      track.time = now;
    }
    for (const tip of history.keys()) {
      if (history.get(tip).time !== now) history.delete(tip);
    }
    // A real release coasts. Lost tracking must not launch the cube.
    if (owner && !history.has(owner)) spin.setScalar(0);
    owner = contact;
    return !!owner;
  }
  return { update, reset };
}
