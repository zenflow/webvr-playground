import { Box3, Quaternion, Ray, Vector3, MathUtils } from './vendor/three.module.js';

// Metres and milliseconds. A closed hand may approach an object after pinching.
const CLOSE = .033, OPEN = .047, REACH = .06;
const PULL = .085, GRACE = 145;
const UP = new Vector3(0, 1, 0);

export function createCubeMotion(cube, bounds = null) {
  const half = cube.geometry.parameters.width / 2;
  const aimBox = new Box3().setFromCenterAndSize(new Vector3(), new Vector3().setScalar(2 * (half + .018)));
  const ray = new Ray();
  const inverse = new Quaternion(), relative = new Quaternion();
  const offset = new Vector3(), local = new Vector3(), closest = new Vector3();
  const velocity = new Vector3(), sample = new Vector3();
  const start = new Vector3(), destination = new Vector3();
  const from = new Vector3(), to = new Vector3(), turn = new Quaternion();
  const pivot = new Vector3(), originalTarget = new Vector3();
  let behind, startDistance, endDistance;
  const hands = new Map();
  let state, owner, previousTime, lastGrip, returnTime, duration, floor;
  let ignoreSelectUntil, allowTouchAt, focus, pulling;

  function reset(floorY = -1.55) {
    hands.clear();
    state = 'floating';
    floor = floorY;
    previousTime = owner = focus = null;
    pulling = false;
    ignoreSelectUntil = allowTouchAt = -Infinity;
    velocity.setScalar(0);
  }
  reset();

  function readHand(input, now) {
    let hand = hands.get(input);
    if (!hand) {
      hand = { input, origin: new Vector3(), toward: new Vector3(), closed: false,
        armed: false, locked: false, lastReady: -Infinity };
      hands.set(input, hand);
    }
    // Native select and finger measurements are two observations of one pinch.
    // Don't re-grab on a stale close measurement immediately after selectend.
    if (input.gap >= OPEN || input.pressed) hand.locked = false;
    if (input.ended || input.cancelled) hand.locked = true;
    const closed = !hand.locked && (input.pressed || input.gap <= (hand.closed ? OPEN : CLOSE));
    hand.began = closed && !hand.closed;
    hand.closed = closed;
    if (!closed) hand.armed = hand.blocked = false;
    hand.seen = now;
    return hand;
  }

  function rayHits(origin, direction) {
    ray.origin.subVectors(origin, cube.position).applyQuaternion(inverse);
    ray.direction.copy(direction).applyQuaternion(inverse);
    return ray.intersectsBox(aimBox);
  }

  function inReach(input, viewer) {
    inverse.copy(cube.quaternion).invert();
    local.subVectors(input.point, cube.position).applyQuaternion(inverse);
    closest.copy(local).clampScalar(-half, half);
    const near = local.distanceToSquared(closest) <= REACH ** 2;
    if (near && !input.rayOnly) return 'near';
    // Aligning fingertips visually with the floating cube is a valid grab even
    // when the user's reach is short. Distant throws still require a pull.
    if (state !== 'floating' || cube.position.distanceToSquared(viewer) > 1.15 ** 2) return null;
    if (input.ray && rayHits(input.ray.origin, input.ray.direction)) return 'aim';
    local.subVectors(input.point, viewer);
    if (!input.rayOnly && local.length() > .12 &&
        local.length() < cube.position.distanceTo(viewer) && rayHits(viewer, local.normalize())) return 'aim';
    return null;
  }

  function grab(hand, now) {
    owner = hand;
    state = 'held';
    inverse.copy(hand.input.rotation).invert();
    offset.subVectors(cube.position, hand.input.point).applyQuaternion(inverse);
    relative.multiplyQuaternions(inverse, cube.quaternion);
    velocity.setScalar(0);
    lastGrip = now;
    for (const other of hands.values()) {
      other.armed = false;
      other.lastReady = -Infinity;
      if (other !== hand && other.closed) other.locked = true;
    }
  }

  function release(now, tracked) {
    state = tracked && velocity.length() > .32 ? 'thrown' : 'floating';
    if (owner && !tracked) owner.locked = true;
    owner = null;
    ignoreSelectUntil = now + 250;
    allowTouchAt = now + 180;
  }

  function follow(now) {
    const dt = (now - lastGrip) / 1000;
    // Hold position during brief occlusions. Never throw using stale motion.
    if ((!owner.input.captured && dt > GRACE / 1000) || owner.input.cancelled) return release(now, false);
    if (!owner.present) {
      velocity.setScalar(0);
      return;
    }
    if (!owner.closed) return release(now, dt < .09);
    const next = local.copy(offset).applyQuaternion(owner.input.rotation).add(owner.input.point);
    sample.subVectors(next, cube.position);
    if (!owner.input.captured && sample.length() > Math.min(.32, .05 + dt * 9)) return release(now, false);
    if (dt > (owner.input.captured ? .13 : .065)) velocity.setScalar(0);
    else if (dt > 0) {
      sample.divideScalar(dt).clampLength(0, 8);
      velocity.lerp(sample, 1 - Math.exp(-dt / .038));
    }
    cube.position.copy(next);
    cube.quaternion.multiplyQuaternions(owner.input.rotation, relative);
    lastGrip = now;
  }

  function supportHeight() {
    local.copy(UP).applyQuaternion(inverse.copy(cube.quaternion).invert());
    return floor + half * (Math.abs(local.x) + Math.abs(local.y) + Math.abs(local.z));
  }

  function fly(seconds) {
    const bottom = supportHeight();
    while (seconds > 0 && state === 'thrown') {
      const dt = Math.min(seconds, 1 / 120);
      seconds -= dt;
      cube.position.addScaledVector(velocity, dt);
      cube.position.y -= 4.905 * dt * dt;
      velocity.y -= 9.81 * dt;
      // Only the flat preview has walls. XR throws are free in world space.
      if (bounds) {
        if (Math.abs(cube.position.x) > bounds.x) {
          cube.position.x = Math.sign(cube.position.x) * bounds.x;
          velocity.x *= -.68;
        }
        if (cube.position.y > bounds.y) {
          cube.position.y = bounds.y;
          velocity.y = -Math.abs(velocity.y) * .65;
        }
      }
      if (cube.position.y <= bottom && velocity.y < 0) {
        cube.position.y = bottom;
        velocity.y *= -.36;
        velocity.x *= .72;
        velocity.z *= .72;
        if (velocity.y < .22) {
          state = 'landed';
          velocity.setScalar(0);
        }
      }
    }
  }

  function target(hand, viewer) {
    // Put the near face at the pinch even for tilted edge/corner catches.
    local.subVectors(hand.input.point, viewer);
    const reach = local.length();
    if (reach < .05) return false;
    local.divideScalar(reach);
    closest.copy(local).applyQuaternion(inverse.copy(cube.quaternion).invert());
    const projection = Math.max(Math.abs(closest.x), Math.abs(closest.y), Math.abs(closest.z));
    destination.copy(viewer).addScaledVector(local, Math.max(.36, reach + half / projection + .02));
    return true;
  }

  function recall(hand, viewer, now, aimed = false) {
    if (!target(hand, viewer)) return;
    owner = hand;
    state = 'returning';
    start.copy(cube.position);
    // Choose the side once. Recomputing the arc with a moving hand can flip it
    // from one side of the viewer to the other during a rearward recall.
    startDistance = from.subVectors(start, viewer).length();
    endDistance = to.subVectors(destination, viewer).length();
    behind = from.dot(to) < 0;
    if (behind) {
      pivot.copy(viewer);
      originalTarget.copy(destination);
      turn.setFromUnitVectors(from.normalize(), to.normalize());
    }
    duration = behind ? 600 : aimed ? 110 : MathUtils.clamp(start.distanceTo(destination) * 100, 230, 720);
    returnTime = now;
    for (const other of hands.values()) other.armed = false;
  }

  function toss(dx, dy) {
    owner = null;
    hands.clear();
    state = 'thrown';
    velocity.set(dx, dy, 0);
  }

  function returnHome(home, now) {
    owner = null;
    state = 'returning';
    start.copy(cube.position);
    destination.copy(home);
    behind = false;
    duration = 420;
    returnTime = now;
    hands.clear();
  }

  function returnToHand(viewer, now) {
    if (owner && (!owner.closed || owner.input.cancelled || now - owner.seen > GRACE)) owner = null;
    if (owner?.present) target(owner, viewer);
    const t = MathUtils.clamp((now - returnTime) / duration, 0, 1);
    const amount = t * t * (3 - 2 * t);
    if (behind) {
      const r = endDistance + (startDistance - endDistance) * (1 - amount) ** 2;
      inverse.identity().slerp(turn, amount);
      cube.position.copy(from).applyQuaternion(inverse).multiplyScalar(r).add(pivot);
      cube.position.addScaledVector(local.subVectors(destination, originalTarget), amount);
    } else {
      cube.position.lerpVectors(start, destination, amount);
      if (duration > 110) cube.position.y += (bounds ? .07 : .14) * Math.sin(Math.PI * t);
    }
    if (t === 1) {
      if (owner?.present) grab(owner, now);
      else if (!owner) release(now, false);
    }
  }

  function update(inputs, viewer, now) {
    // Pointer events can arrive ahead of the timestamp of the next repaint.
    if (previousTime !== null) now = Math.max(now, previousTime);
    const elapsed = previousTime === null ? 0 : now - previousTime;
    previousTime = now;
    focus = null;
    pulling = false;
    for (const hand of hands.values()) hand.present = false;
    for (const input of inputs) readHand(input, now).present = true;
    for (const [input, hand] of hands) {
      if (now - hand.seen > GRACE) hands.delete(input);
    }
    if (owner) {
      for (const hand of hands.values()) {
        if (hand !== owner && hand.closed) hand.blocked = true;
      }
    }
    if (state === 'held') return follow(now);
    if (state === 'returning') return returnToHand(viewer, now);
    if (state === 'landed') cube.position.y = supportHeight();
    if (state === 'thrown') fly(Math.min(.1, elapsed / 1000));

    let aimed = null;
    for (const hand of hands.values()) {
      if (!hand.present || hand.locked) continue;
      const input = hand.input;
      const hit = inReach(input, viewer);
      if (hand.began) {
        hand.blocked = input.panel && hit !== 'near';
        hand.armed = !hand.blocked;
        hand.origin.copy(input.point);
        hand.toward.subVectors(viewer, input.point).normalize();
        hand.since = now;
      }
      if (hand.blocked || (input.panel && hit !== 'near')) continue;
      if (hit) {
        hand.lastReady = now;
        focus = input;
        if (hand.closed && hit === 'near') return grab(hand, now);
      }
      if (hand.closed && (hit || (hand.began && now - hand.lastReady < 90))) aimed = hand;
    }
    if (aimed) return recall(aimed, viewer, now, true);
    for (const hand of hands.values()) {
      if (!hand.armed || !hand.present || hand.input.panel) continue;
      if (now - hand.since > 1000) {
        hand.armed = false;
        continue;
      }
      pulling = true;
      local.subVectors(hand.input.point, hand.origin);
      // A lateral sweep across the field of view isn't a pull.
      const distance = local.dot(hand.toward);
      if (distance >= PULL && distance > .6 * local.length()) return recall(hand, viewer, now);
    }
  }

  return {
    update, reset, returnHome, toss,
    get state() { return state; },
    get focus() { return owner?.input ?? focus; },
    get pulling() { return pulling; },
    pinched(input) { return !!hands.get(input)?.closed; },
    get canTouch() { return (state === 'floating' || state === 'landed') && previousTime >= allowTouchAt; },
    get canSelect() {
      return state !== 'held' && state !== 'returning' && previousTime >= ignoreSelectUntil;
    },
  };
}
