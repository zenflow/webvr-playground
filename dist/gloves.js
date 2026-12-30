import * as THREE from './vendor/three.module.js';
import { GLTFLoader } from './vendor/addons/loaders/GLTFLoader.js';

export const JOINT_NAMES = [
  'wrist',
  'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  ...['index', 'middle', 'ring', 'pinky'].flatMap((finger) => [
    `${finger}-finger-metacarpal`, `${finger}-finger-phalanx-proximal`,
    `${finger}-finger-phalanx-intermediate`, `${finger}-finger-phalanx-distal`,
    `${finger}-finger-tip`,
  ]),
];

// Joint measurements belong to the input source. The optional skin is only a view.
export class TrackedGlove {
  constructor(model, handedness) {
    this.handedness = handedness;
    this.group = new THREE.Group();
    this.group.visible = false;
    this.tips = JOINT_NAMES.flatMap((name, index) => name.endsWith('-tip')
      ? [{ index, position: new THREE.Vector3(), radius: .009 }] : []);
    this.validTips = [];
    this.poses = new Array(JOINT_NAMES.length);
    this.rotation = new THREE.Quaternion();
    this.point = new THREE.Vector3();
    if (model) this.attach(model);
  }

  attach(model) {
    const left = this.handedness === 'left';
    const bones = JOINT_NAMES.map((name) => {
      const bone = model.getObjectByName(name);
      if (!bone) throw new Error(`Hand model is missing ${name}`);
      return bone;
    });
    const material = new THREE.MeshStandardMaterial({
      color: left ? 0x1498b8 : 0x616ee1, roughness: .5, metalness: .22,
      emissive: left ? 0x06313d : 0x181c45, emissiveIntensity: .22,
    });
    model.traverse((object) => {
      if (!object.isMesh) return;
      object.material = material;
      object.frustumCulled = false;
    });
    this.cuff = new THREE.Mesh(
      new THREE.TorusGeometry(.026, .005, 8, 32),
      new THREE.MeshStandardMaterial({ color: 0xc6e8ff, roughness: .4, metalness: .5 }),
    );
    this.cuff.scale.set(1.25, .75, 1);
    this.group.add(model, this.cuff);
    this.bones = bones;
  }

  update(frame, space, source) {
    this.group.visible = false;
    this.validTips.length = 0;
    if (!frame?.getJointPose || !space || !source?.hand) return false;
    let complete = true;
    for (let i = 0; i < JOINT_NAMES.length; i++) {
      const joint = source.hand.get(JOINT_NAMES[i]);
      this.poses[i] = joint && frame.getJointPose(joint, space);
      if (!this.poses[i]) complete = false;
    }
    for (const tip of this.tips) {
      const pose = this.poses[tip.index];
      if (!pose) continue;
      tip.position.copy(pose.transform.position);
      tip.radius = THREE.MathUtils.clamp(pose.radius || .009, .005, .016);
      this.validTips.push(tip);
    }
    if (this.poses[0]) this.rotation.copy(this.poses[0].transform.orientation);
    if (complete && this.bones) {
      for (let i = 0; i < this.bones.length; i++) {
        const { position, orientation } = this.poses[i].transform;
        this.bones[i].position.copy(position);
        this.bones[i].quaternion.copy(orientation);
      }
      this.cuff.position.copy(this.bones[0].position);
      this.cuff.quaternion.copy(this.rotation);
      this.group.visible = true;
    }
    const [thumb, index] = this.tips;
    if (!this.poses[thumb.index] || !this.poses[index.index]) return false;
    this.point.lerpVectors(thumb.position, index.position, .5);
    this.gap = thumb.position.distanceTo(index.position);
    return true;
  }
}

export function createGloves(scene) {
  const loader = new GLTFLoader();
  return ['left', 'right'].map(side => {
    const glove = new TrackedGlove(null, side);
    scene.add(glove.group);
    loader.loadAsync(new URL(`./models/hands/${side}.glb`, import.meta.url).href)
      .then(asset => glove.attach(asset.scene))
      .catch(error => console.warn('Glove unavailable. Using fingertip marker.', error));
    return glove;
  });
}
