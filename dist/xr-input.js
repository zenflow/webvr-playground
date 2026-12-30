import { Quaternion, Ray, Vector3 } from './vendor/three.module.js';

// Read native actions and XRHand measurements into one sample per input source.
// Event frames expire after the callback. Only the derived action flags survive.
export function createXRInput(gloves, panel, getSpace, canSelect) {
  const sources = new Map();
  const samples = [], tips = [];
  const aim = new Quaternion();
  let current = null;

  // Some runtimes replace the hand source after a single invalid frame. Keep
  // measurement identity stable for that hand, but keep native presses separate.
  function keyFor(source) {
    return source.hand && ['left','right'].includes(source.handedness) ? source.handedness : source;
  }

  function sampleFor(source) {
    const key = keyFor(source);
    if (!sources.has(key)) {
      sources.set(key, {
        source, gap: Infinity, point: new Vector3(), rotation: new Quaternion(),
        target: new Ray(), pressed: false, ended: false, cancelled: false,
      });
    }
    const s = sources.get(key);
    if (s.source !== source) {
      s.source = source;
      s.pressed = s.ended = s.cancelled = s.completed = false;
      s.onPanel = undefined;
    }
    return s;
  }

  function onStart(event) {
    const s = sampleFor(event.inputSource);
    s.pressed = true;
    s.ended = s.cancelled = s.completed = false;
    const space = getSpace();
    s.onPanel = !!space && panel.pointsAt(event.frame, space, event.inputSource);
  }
  function onSelect(event) {
    const s = sampleFor(event.inputSource);
    s.completed = true;
    s.pressed = false;
    s.ended = true;
    s.cancelled = false;
    // A grab released over the panel must not also activate a control.
    if (s.onPanel !== false && canSelect()) panel.select(event, getSpace());
  }
  function onEnd(event) {
    const s = sources.get(keyFor(event.inputSource));
    if (s?.source !== event.inputSource) return;
    s.pressed = false;
    s.cancelled = !s.completed;
    s.onPanel = undefined;
  }
  function attach(session) {
    if (current) {
      current.removeEventListener('selectstart', onStart);
      current.removeEventListener('select', onSelect);
      current.removeEventListener('selectend', onEnd);
    }
    sources.clear();
    current = session;
    if (current) {
      current.addEventListener('selectstart', onStart);
      current.addEventListener('select', onSelect);
      current.addEventListener('selectend', onEnd);
    }
  }

  function read(frame, space) {
    samples.length = tips.length = 0;
    for (const glove of gloves) glove.group.visible = false;
    if (!frame || !space || !current) return samples;
    for (const s of sources.values()) s.present = false;
    for (const source of current.inputSources) {
      const s = sampleFor(source);
      s.present = true;
      const glove = source.hand && gloves.find(g => g.handedness === source.handedness);
      const joints = glove && glove.update(frame, space, source);
      const pose = source.targetRaySpace && frame.getPose(source.targetRaySpace, space);
      s.ray = null;
      if (pose) {
        s.ray = s.target;
        s.ray.origin.copy(pose.transform.position);
        aim.copy(pose.transform.orientation);
        s.ray.direction.set(0, 0, -1).applyQuaternion(aim);
      }
      s.panel = s.onPanel ?? (!!pose && panel.pointsAt(frame, space, source));
      if (glove && !s.panel) tips.push(...glove.validTips);
      if (joints) {
        s.point.copy(glove.point);
        s.rotation.copy(glove.rotation);
        s.gap = glove.gap;
        s.rayOnly = false;
        s.hadJoints = true;
      } else if (!s.hadJoints && pose && (source.gripSpace || s.pressed || s.ended)) {
        // A controller or a headset providing only a primary action and a ray.
        // Never replace a tracked pinch with a synthetic pose during occlusion.
        const grip = source.gripSpace && frame.getPose(source.gripSpace, space);
        if (grip) s.point.copy(grip.transform.position);
        else s.ray.at(.42, s.point);
        s.rotation.copy(grip?.transform.orientation ?? aim);
        s.gap = Infinity;
        s.rayOnly = !grip;
      } else if (!s.ended || !s.hadJoints) continue;
      // A completed native release can precede the first frame with open tips.
      samples.push(s);
    }
    for (const [key, s] of sources) {
      if (!s.present) {
        if (s.ended && !s.cancelled) samples.push(s);
        s.pressed = false;
        s.onPanel = undefined;
        if (typeof key !== 'string') sources.delete(key);
      }
    }
    return samples;
  }

  function finish() {
    for (const s of samples) s.ended = s.cancelled = false;
  }

  return { attach, read, finish, tips };
}
