import { CanvasTexture, SRGBColorSpace, LinearFilter } from './vendor/three.module.js';

// WebGL texture storage cannot be resized in place. Each completed HTML paint
// gets a fresh texture/source, then releases the previous GPU allocation.
export function replacePanelTexture(material, image) {
  const next = new CanvasTexture(image);
  next.colorSpace = SRGBColorSpace;
  next.generateMipmaps = false;
  next.minFilter = LinearFilter;
  const previous = material.map;
  material.map = next;
  if (!previous) material.needsUpdate = true;
  previous?.dispose();
  return next;
}
