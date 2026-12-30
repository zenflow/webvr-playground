import { Matrix4, Quaternion, Vector3 } from './vendor/three.module.js';

// Directions are relative to the wearer. Only rotate after comparing positions in XR space.
function direction(delta) {
  const {x, y, z} = delta;
  const largest = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (largest === Math.abs(x)) return x > 0 ? 'right' : 'left';
  if (largest === Math.abs(y)) return y > 0 ? 'up' : 'down';
  return z > 0 ? 'toward you' : 'away';
}

export function createDepthDiagnostic(cube) {
  const half = cube.geometry.parameters.width / 2;
  const world = new Matrix4(), camera = new Matrix4(), projection = new Matrix4();
  const previous = new Vector3(), rotation = new Quaternion();
  const centre = new Vector3(), inverse = new Quaternion(), eye = new Vector3();
  const point = new Vector3(), ndc = new Vector3(), local = new Vector3(), patch = new Vector3();
  const sum = new Vector3(), anchor = new Vector3(), shift = new Vector3(), lastShift = new Vector3();
  const anchorView = new Quaternion(), head = new Quaternion();
  let floor, lastTime, anchorTime, count, lastDirection, inContact, sampled, valid;

  function loseTracking() {
    lastTime = anchorTime = null;
    inContact = false;
    lastShift.setScalar(0);
  }
  function reset(floorY = -Infinity) {
    loseTracking();
    floor = floorY;
    count = 0;
    lastDirection = '–';
  }
  reset();

  function samplePatch(depth, t) {
    centre.lerpVectors(previous, cube.position, t);
    inverse.slerpQuaternions(rotation, cube.quaternion, t).invert();
    eye.copy(centre).applyMatrix4(camera);
    if (eye.z >= 0) return 0;
    let hits = 0;
    patch.setScalar(0);
    // Project a small view-aligned grid around the cube, then scale each ray to its measured Z.
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
      point.set(eye.x + x * half / 3, eye.y + y * half / 3, eye.z);
      ndc.copy(point).applyMatrix4(projection);
      if (Math.max(Math.abs(ndc.x), Math.abs(ndc.y), Math.abs(ndc.z)) > 1) continue;
      sampled = true;
      // getDepthInMeters applies normDepthBufferFromNormView internally.
      const metres = depth.getDepthInMeters((1 + ndc.x) / 2, (1 - ndc.y) / 2);
      if (!Number.isFinite(metres) || metres <= 0) continue;
      valid = true;
      point.multiplyScalar(metres / -eye.z).applyMatrix4(world);
      if (point.y <= floor + .02) continue;
      local.subVectors(point, centre).applyQuaternion(inverse);
      if (Math.max(Math.abs(local.x), Math.abs(local.y), Math.abs(local.z)) > half) continue;
      patch.add(point);
      hits++;
    }
    // Repeated observations of one stray point must not establish a contact.
    if (hits < 3) return 0;
    sum.add(patch);
    return hits;
  }

  function measureDirection(time, orientation) {
    head.copy(orientation);
    // Turning can clip one side of a stationary patch and move its apparent centre.
    if (anchorTime === null || time - anchorTime > 100 || anchorView.angleTo(head) > .012) {
      lastShift.setScalar(0);
    } else {
      shift.subVectors(sum, anchor);
      const distance = shift.length();
      // Depth may repeat for several display frames. Ignore jitter and reject jumps.
      if (distance < .015) return;
      if (distance > .14) lastShift.setScalar(0);
      else {
        if (shift.dot(lastShift) > .85 * distance * lastShift.length()) {
          lastDirection = direction(shift.add(lastShift).applyQuaternion(head.invert()));
        }
        lastShift.subVectors(sum, anchor);
      }
    }
    anchor.copy(sum);
    anchorView.copy(orientation);
    anchorTime = time;
  }

  function update(frame, pose, time, state) {
    if (state === 'held' || state === 'returning') {
      loseTracking();
      return 'Depth paused · ' + state;
    }
    const features = frame.session.enabledFeatures;
    if (!frame.getDepthInformation || (features && !features.includes('depth-sensing'))) {
      loseTracking();
      return 'CPU depth unavailable';
    }
    if (lastTime !== null && (time <= lastTime || time - lastTime > 100)) loseTracking();
    const distance = lastTime === null ? 0 : previous.distanceTo(cube.position);
    const steps = Math.min(16, Math.ceil(distance / .05));
    let size, hits = 0;
    sampled = valid = false;
    sum.setScalar(0);
    for (const view of pose.views) {
      try {
        const depth = frame.getDepthInformation(view);
        if (!depth) continue;
        size = depth.width + '×' + depth.height;
        world.fromArray((depth.transform ?? view.transform).matrix);
        camera.copy(world).invert();
        projection.fromArray(depth.projectionMatrix ?? view.projectionMatrix);
        for (let i = 0; i <= steps; i++) {
          hits += samplePatch(depth, steps ? i / steps : 1);
        }
      } catch {
        // The feature is optional and one eye may be unavailable this frame.
      }
    }
    if (!valid) {
      loseTracking();
      if (!size) return 'Depth · no frame';
      return 'Depth ' + size + (sampled ? ' · no samples' : ' · out of view') + ' · ' + count;
    }
    previous.copy(cube.position);
    rotation.copy(cube.quaternion);
    lastTime = time;
    const contact = hits > 0;
    if (contact && !inContact) {
      count++;
      lastDirection = '–';
    }
    inContact = contact;
    if (contact && distance < .005 && state !== 'thrown') {
      sum.divideScalar(hits);
      measureDirection(time, pose.transform.orientation);
    } else {
      anchorTime = null;
    }
    return 'Depth ' + size + (contact ? ' · Contact ' : ' · clear · ') + count + ' · ' + lastDirection;
  }
  return { update, reset, loseTracking };
}
