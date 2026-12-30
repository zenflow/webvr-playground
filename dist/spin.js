import { Vector3, Quaternion, MathUtils } from './vendor/three.module.js';

const axis = new Vector3();
const step = new Quaternion();

// Constant angular velocity in world coordinates, with no drag or applied torque.
export function advanceSpin(orientation, degreesPerSecond, seconds) {
  const speed = degreesPerSecond.length();
  if (speed === 0 || seconds <= 0) return;
  axis.copy(degreesPerSecond).divideScalar(speed);
  step.setFromAxisAngle(axis, MathUtils.degToRad(speed) * seconds);
  orientation.premultiply(step).normalize();
}
