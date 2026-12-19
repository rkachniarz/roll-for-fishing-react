// The pixel look (docs/3d/README.md, "How it should look"): the scene is rendered small, its
// colours snapped to the still water's palette and its near edges outlined, then shown with
// whole device pixels (D10) and no smoothing. The water's mirror is a second, smaller render
// from under the surface (the far shore and the sky upside down), which the water's shader
// reads with the mirror camera's own projection.

import * as THREE from 'three';
import { POND } from './palette.js';

/** A few darks every palette gets, for outlines and the deep. */
const DARKS = ['#1e211d', '#2a2c28', '#383a33', '#24282a', '#5a4a3a'];
/** The most colours the snap may hold (a uniform array: phones allow 224 vectors at least). */
const MAX_SNAP = 200;

/** About how many CSS pixels an art pixel is: the 2D game's 256 across the owner's 427-px phone. */
const CSS_PER_PIXEL = 1.6;
/** The widest the low-res render may be, so a desktop keeps chunky pixels. */
const MAX_WIDTH = 640;

/**
 * @param {HTMLCanvasElement} canvas  The WebGL canvas.
 * @param {{ snap: boolean, outline: boolean, palette?: string[] }} opts  `palette`: the colours to
 *   snap to (the season's, the bobber's, the fish's); the autumn pond's if not given.
 */
export function createPixels(canvas, opts) {
  const SNAP = [...new Set([...(opts.palette ?? Object.values(POND)), ...DARKS].map((h) => h.toLowerCase()))].slice(0, MAX_SNAP);
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.autoClear = true;

  let size = { w: 1, h: 1, scale: 1, cssW: 1, cssH: 1, left: 0, top: 0 };
  /** The last frame's draw calls and triangles, per pass (read by the tools as window.protoStats). */
  const stats = { mirror: null, scene: null, size: '' };
  window.protoStats = stats;
  let target = null;
  let mirrorTarget = null;
  const mirrorCam = new THREE.PerspectiveCamera();
  const clipAbove = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02)];

  const post = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      res: { value: new THREE.Vector2(1, 1) },
      near: { value: 0.1 },
      far: { value: 600 },
      palette: { value: SNAP.map((h) => new THREE.Color(h)) },
      snap: { value: opts.snap ? 1 : 0 },
      outline: { value: opts.outline ? 1 : 0 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: `
      #define N ${SNAP.length}
      uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 res; uniform float near, far;
      uniform vec3 palette[N]; uniform float snap, outline; varying vec2 vUv;
      float lin(vec2 uv){ float d = texture2D(tDepth, uv).r; float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
      void main(){
        vec3 c = texture2D(tColor, vUv).rgb;
        if (outline > 0.5) {
          float d0 = lin(vUv);
          vec2 px = 1.0 / res;
          float m = 0.0;
          m = max(m, lin(vUv + vec2(px.x, 0.0)) - d0);
          m = max(m, lin(vUv - vec2(px.x, 0.0)) - d0);
          m = max(m, lin(vUv + vec2(0.0, px.y)) - d0);
          m = max(m, lin(vUv - vec2(0.0, px.y)) - d0);
          // The nearer side of a jump in depth gets the line, as a drawn outline would.
          if (m > 0.6 + d0 * 0.35 && d0 < 120.0) c *= 0.55;
        }
        if (snap > 0.5) {
          float best = 1e9; vec3 pick = c;
          for (int i = 0; i < N; i++) { vec3 d = palette[i] - c; float e = dot(d * vec3(0.9, 1.2, 0.8), d); if (e < best) { best = e; pick = palette[i]; } }
          c = pick;
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const postScene = new THREE.Scene();
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post));
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /** Fits the low-res render to the window: a whole number of device pixels per art pixel. */
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    const devW = Math.floor(cssW * dpr);
    const devH = Math.floor(cssH * dpr);
    let scale = Math.max(1, Math.round(dpr * CSS_PER_PIXEL));
    while (devW / scale > MAX_WIDTH) scale++;
    const w = Math.ceil(devW / scale);
    const h = Math.ceil(devH / scale);
    // The canvas covers the window and a little over, cut off by the page: every art pixel whole.
    const outW = (w * scale) / dpr;
    const outH = (h * scale) / dpr;
    size = { w, h, scale, cssW: outW, cssH: outH, left: 0, top: 0, dpr };
    renderer.setSize(w, h, false);
    canvas.style.width = `${outW}px`;
    canvas.style.height = `${outH}px`;
    target?.dispose();
    mirrorTarget?.dispose();
    target = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w, h) });
    mirrorTarget = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    post.uniforms.res.value.set(w, h);
    return size;
  }

  /**
   * One frame: the mirror, the scene, the pixel pass.
   * @param {THREE.Scene} scene
   * @param {THREE.PerspectiveCamera} camera
   * @param {THREE.Vector3} lookAt  Where the camera looks: the mirror looks at its reflection.
   * @param {{ waterMat: THREE.ShaderMaterial, hideInMirror: THREE.Object3D[] }} water
   */
  function render(scene, camera, lookAt, water) {
    // The mirror camera: the same camera, under the surface, looking at the reflection of its target.
    mirrorCam.copy(camera);
    mirrorCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
    mirrorCam.up.set(0, 1, 0);
    mirrorCam.lookAt(lookAt.x, -lookAt.y, lookAt.z);
    mirrorCam.updateMatrixWorld();
    mirrorCam.updateProjectionMatrix();
    const hidden = water.hideInMirror.map((o) => [o, o.visible]);
    for (const [o] of hidden) o.visible = false;
    renderer.clippingPlanes = clipAbove;
    renderer.setRenderTarget(mirrorTarget);
    renderer.render(scene, mirrorCam);
    const mirrorInfo = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    renderer.clippingPlanes = [];
    for (const [o, v] of hidden) o.visible = v;
    water.waterMat.uniforms.reflection.value = mirrorTarget.texture;
    water.waterMat.uniforms.mirrorVP.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);

    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    // What a frame costs, for the tools (shots.mjs): the mirror's pass and the scene's.
    stats.mirror = mirrorInfo;
    stats.scene = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    stats.size = `${size.w}x${size.h}`;

    post.uniforms.tColor.value = target.texture;
    post.uniforms.tDepth.value = target.depthTexture;
    post.uniforms.near.value = camera.near;
    post.uniforms.far.value = camera.far;
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  return {
    renderer,
    resize,
    render,
    get size() {
      return size;
    },
    setSnap(on) {
      post.uniforms.snap.value = on ? 1 : 0;
    },
    setOutline(on) {
      post.uniforms.outline.value = on ? 1 : 0;
    },
  };
}
