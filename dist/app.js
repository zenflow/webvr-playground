import * as T from './vendor/three.module.js';
import { createPreview } from './preview.js?v=10';
import { createImmersive } from './xr-scene.js?v=11';

const $ = id => document.getElementById(id);
const diagnoseDepth = new URLSearchParams(location.search).get('depth') === '1';
const cube = new T.Mesh(
  new T.BoxGeometry(.25, .25, .25),
  new T.MeshStandardMaterial({metalness: .25, roughness: .32}),
);
cube.rotation.set(.35, .5, .12);
const spin = new T.Vector3(18, 45, 9);
let rotating = true, session = null, immersive = null, pending = false;

const preview = createPreview($('stage'), cube, spin, () => rotating, announce);
let hint = diagnoseDepth ? 'Depth diagnostic · AR unavailable here' : 'Drag the cube and release to throw.';
let restoreHint;
function announce(text) {
  clearTimeout(restoreHint);
  $('status').textContent = text || hint;
  if (text) restoreHint = setTimeout(() => { $('status').textContent = hint; }, 2600);
}

function setRotating(value) {
  rotating = value;
  const label = rotating ? 'Pause rotation' : 'Resume rotation';
  $('pause').title = label;
  $('pause').setAttribute('aria-label', label);
  $('pause').setAttribute('aria-pressed', String(!rotating));
}
function syncSpin() {
  for (const axis of ['x','y','z']) $('spin-' + axis).value = String(spin[axis]);
  $('spin-speed').textContent = spin.length().toFixed(1) + '°/s total';
}
for (const axis of ['x','y','z']) {
  const input = $('spin-' + axis);
  input.addEventListener('input', () => {
    if (input.value === '' || !input.validity.valid) return;
    spin[axis] = input.valueAsNumber;
    $('spin-speed').textContent = spin.length().toFixed(1) + '°/s total';
    immersive?.panel.draw();
  });
  input.addEventListener('blur', () => { input.value = String(spin[axis]); });
}
function settings(show) {
  $('settings').hidden = !show;
  $('spin-button').setAttribute('aria-expanded', String(show));
}
$('spin-button').addEventListener('click', () => settings($('settings').hidden));
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('#settings,#spin-button')) settings(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !$('settings').hidden) {
    settings(false);
    $('spin-button').focus();
  }
});
$('reset-spin').addEventListener('click', () => {
  spin.set(18,45,9);
  setRotating(true);
  syncSpin();
  immersive?.panel.draw();
});
$('pause').addEventListener('click', () => setRotating(!rotating));
$('recall').addEventListener('click', preview.recall);
$('guide-button').addEventListener('click', () => $('guide').showModal());

function restorePreview() {
  session = null;
  $('overlay').classList.remove('immersive');
  preview.start();
  announce('');
}

async function enter(mode) {
  if (pending || session) return;
  pending = true;
  $('ar').disabled = $('vr').disabled = true;
  settings(false);
  announce('Opening immersive mode…');
  let requested;
  try {
    const options = {
      optionalFeatures: ['local-floor','dom-overlay','hand-tracking'],
      domOverlay: {root: $('overlay')},
    };
    if (diagnoseDepth && mode === 'immersive-ar') {
      options.optionalFeatures.push('depth-sensing');
      options.depthSensing = {
        usagePreference: ['cpu-optimized'],
        dataFormatPreference: ['float32', 'luminance-alpha'],
      };
    }
    requested = await navigator.xr.requestSession(mode, options);
    immersive ??= createImmersive(new T.WebGLRenderer({antialias: true, alpha: true}), cube, spin, {
      get rotating() { return rotating; },
      resume: () => setRotating(true),
      status(text) {
        if ($('hands-status').textContent !== text) $('hands-status').textContent = text;
      },
      syncSpin, exit: restorePreview, diagnoseDepth,
    });
    session = requested;
    preview.stop();
    $('overlay').classList.add('immersive');
    await immersive.start(mode,requested);
  } catch (error) {
    if (requested) await requested.end().catch(() => {});
    if (session) immersive?.stop();
    restorePreview();
    console.error('Could not start XR',error);
    $('status').textContent = error.name === 'NotAllowedError'
      ? 'Allow XR and hand tracking in Chrome, then try again.'
      : 'XR could not start. Open this link directly in Chrome on your headset.';
  } finally {
    pending = false;
    $('ar').disabled = $('vr').disabled = false;
  }
}

$('ar').addEventListener('click', () => enter('immersive-ar'));
$('vr').addEventListener('click', () => enter('immersive-vr'));
$('recenter').addEventListener('click', () => immersive?.recenter());
$('exit').addEventListener('click', () => session?.end().catch(() => {}));
$('overlay').addEventListener('beforexrselect', event => {
  if (event.target.closest?.('button, input')) event.preventDefault();
});

async function checkSupport() {
  if (!window.isSecureContext || !navigator.xr) return;
  const [ar,vr] = await Promise.all(['immersive-ar','immersive-vr'].map(async mode => {
    try { return await navigator.xr.isSessionSupported(mode); } catch { return false; }
  }));
  $('ar').hidden = !ar;
  if (diagnoseDepth && ar) {
    hint = 'Depth diagnostic · Enter AR to test';
    announce('');
  }
  $('vr').hidden = !vr;
  $('vr').classList.toggle('primary', !ar);
  $('guide-button').hidden = ar || vr;
  $('recall').classList.toggle('primary', !ar && !vr);
}
syncSpin();
announce('');
preview.start();
checkSupport();
