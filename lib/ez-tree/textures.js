// Bark and leaf textures for ez-tree (github.com/dgreenheck/ez-tree, MIT).
// Bark: Poly Haven (oak) and TextureCan (pine, birch), CC0. Files live in assets/trees/ (resized to 512 px).
import * as THREE from '../three.module.js';

let loader = new THREE.TextureLoader();
// The game passes its own loader so the files count towards the loading bar.
export function setTextureLoader(l) { loader = l; }

const cache = {};
const load = (url, srgb, key = url) => {
  if (cache[key]) return cache[key];
  const t = loader.load(url, (tex) => { tex.needsUpdate = true; });
  t.premultiplyAlpha = true;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  cache[key] = t;
  return t;
};
const BARK = { oak: 'oak', pine: 'pine', birch: 'birch', willow: 'oak' };

export function getBarkTexture(barkType, fileType, scale = { x: 1, y: 1 }) {
  const url = `assets/trees/bark_${BARK[barkType] || 'oak'}_${fileType}.jpg`;
  const t = load(url, fileType === 'color', url + '|' + scale.x + '|' + scale.y);
  t.repeat.set(scale.x, 1 / scale.y);
  return t;
}

export function getLeafTexture(leafType) {
  const t = load(`assets/trees/leaves_${leafType}.png`, true);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
