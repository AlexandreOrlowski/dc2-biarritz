"use client";

import { useEffect, useRef } from "react";
import type * as Three from "three";

const VIEW_COUNT = 36;
const TILE_WIDTH = 384;
const TILE_HEIGHT = 820;
const VIEWS_PER_SHEET = 9;
const FRAME_HEIGHT = 3.48;
const FRAME_WIDTH = FRAME_HEIGHT * TILE_WIDTH / TILE_HEIGHT;

const vertexShader = `
  uniform mat4 firstProjection;
  uniform mat4 secondProjection;
  varying vec2 firstUV;
  varying vec2 secondUV;
  void main() {
    vec4 point = vec4(position, 1.0);
    firstUV = (firstProjection * point).xy * 0.5 + 0.5;
    secondUV = (secondProjection * point).xy * 0.5 + 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * point;
  }
`;

// The two neighbouring studio exposures are projected onto the rotating glass.
// This preserves the refraction through the twisted facets on mobile GPUs.
const fragmentShader = `
  uniform sampler2D firstSheet;
  uniform sampler2D secondSheet;
  uniform vec2 firstTile;
  uniform vec2 secondTile;
  uniform float fraction;
  varying vec2 firstUV;
  varying vec2 secondUV;
  vec4 exposure(sampler2D sheet, vec2 tile, vec2 uv) {
    return texture2D(sheet, (tile + clamp(uv, 0.001, 0.999)) / 3.0);
  }
  void main() {
    vec4 a = exposure(firstSheet, firstTile, firstUV);
    vec4 b = exposure(secondSheet, secondTile, secondUV);
    vec4 result = mix(vec4(a.rgb * a.a, a.a), vec4(b.rgb * b.a, b.a), fraction);
    if (result.a < 0.015) discard;
    gl_FragColor = result;
  }
`;

function tileFor(frame: number) {
  const tile = frame % VIEWS_PER_SHEET;
  return { column: tile % 3, row: Math.floor(tile / 3), sheet: Math.floor(frame / VIEWS_PER_SHEET) };
}

const sheetUrl = (index: number) => `/models/julia-studio-${index}.webp`;

export default function PerfumeScene() {
  const hostRef = useRef<HTMLDivElement>(null);
  const posterRef = useRef<HTMLImageElement>(null);
  const flatRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current!;
    const poster = posterRef.current!;
    const flat = flatRef.current!;
    const canvas = canvasRef.current!;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sheets = new Map<number, HTMLImageElement>();
    const pending = new Set<number>();
    let renderModel: ((view: number) => boolean) | undefined;
    let resizeModel: ((width: number, height: number) => void) | undefined;
    let disposeModel: (() => void) | undefined;
    let disposed = false;
    let contextLost = false;
    let animationFrame = 0;
    let modelRequested = false;

    function requestSheet(index: number) {
      if (sheets.has(index) || pending.has(index)) return;
      pending.add(index);
      const img = new Image();
      img.onload = () => {
        if (disposed) return;
        sheets.set(index, img);
        schedule();
      };
      img.src = sheetUrl(index);
    }

    function draw() {
      animationFrame = 0;
      const travel = document.documentElement.scrollHeight - window.innerHeight;
      const progress = travel > 0 ? Math.max(0, Math.min(1, window.scrollY / travel)) : 0;
      const view = (progress * VIEW_COUNT) % VIEW_COUNT;
      const nearest = tileFor(Math.round(view) % VIEW_COUNT);
      if (motionPreference.matches) {
        canvas.style.visibility = flat.style.visibility = "hidden";
        poster.style.visibility = "visible";
        host.dataset.rendering = "poster";
        return;
      }

      requestSheet(tileFor(Math.floor(view)).sheet);
      requestSheet(tileFor((Math.floor(view) + 1) % VIEW_COUNT).sheet);
      if (!modelRequested) {
        modelRequested = true;
        void initializeModel().catch(() => { if (!disposed) schedule(); });
      }

      if (!contextLost && renderModel?.(view)) {
        canvas.style.visibility = "visible";
        poster.style.visibility = flat.style.visibility = "hidden";
        host.dataset.rendering = "webgl";
      } else if (sheets.has(nearest.sheet)) {
        flat.style.backgroundImage = `url("${sheetUrl(nearest.sheet)}")`;
        flat.style.backgroundPosition = `${nearest.column * 50}% ${nearest.row * 50}%`;
        flat.style.visibility = "visible";
        canvas.style.visibility = poster.style.visibility = "hidden";
        host.dataset.rendering = "studio";
      }
    }

    function schedule() {
      if (!disposed && !animationFrame) animationFrame = requestAnimationFrame(draw);
    }

    function resize() {
      const width = host.clientWidth;
      const height = host.clientHeight;
      const scale = Math.min(width / TILE_WIDTH, height / TILE_HEIGHT);
      flat.style.width = `${TILE_WIDTH * scale}px`;
      flat.style.height = `${TILE_HEIGHT * scale}px`;
      resizeModel?.(width, height);
      schedule();
    }

    async function initializeModel() {
      const [T, { GLTFLoader }] = await Promise.all([
        import("three"),
        import("three/examples/jsm/loaders/GLTFLoader.js"),
      ]);
      if (disposed) return;
      const options = { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" } as const;
      const context = canvas.getContext("webgl2", options) as WebGL2RenderingContext | null;
      if (!context) return;
      const renderer = new T.WebGLRenderer({ canvas, context, ...options });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0, 0);

      const camera = new T.OrthographicCamera(-FRAME_WIDTH / 2, FRAME_WIDTH / 2, FRAME_HEIGHT / 2, -FRAME_HEIGHT / 2, 0.1, 25);
      camera.position.set(0, 2, 6.7);
      camera.lookAt(0, 1.55, 0);
      camera.updateMatrixWorld();
      const studioCamera = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const projections = Array.from({ length: VIEW_COUNT }, (_, index) =>
        studioCamera.clone().multiply(new T.Matrix4().makeRotationY(index / VIEW_COUNT * Math.PI * 2))
      );
      const uniforms = {
        firstProjection: { value: projections[0] },
        secondProjection: { value: projections[1] },
        firstTile: { value: new T.Vector2() },
        secondTile: { value: new T.Vector2() },
        firstSheet: { value: null as Three.Texture | null },
        secondSheet: { value: null as Three.Texture | null },
        fraction: { value: 0 },
      };
      const material = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side: T.DoubleSide });
      const scene = new T.Scene();
      const bottle = new T.Group();
      scene.add(bottle);
      const textures = new Map<number, Three.Texture>();
      const geometries: Three.BufferGeometry[] = [];

      function textureFor(index: number) {
        const image = sheets.get(index);
        if (!image) return;
        let texture = textures.get(index);
        if (!texture) {
          texture = new T.Texture(image);
          texture.generateMipmaps = false;
          texture.minFilter = T.LinearFilter;
          texture.magFilter = T.LinearFilter;
          texture.needsUpdate = true;
          textures.set(index, texture);
        }
        return texture;
      }

      disposeModel = () => {
        material.dispose();
        geometries.forEach((geometry) => geometry.dispose());
        textures.forEach((texture) => texture.dispose());
        renderer.dispose();
      };

      const gltf = await new GLTFLoader().loadAsync("/models/parfum.glb");
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((object) => {
        if (!(object instanceof T.Mesh)) return;
        const originals = Array.isArray(object.material) ? object.material : [object.material];
        originals.forEach((original) => original.dispose());
        if (disposed) { object.geometry.dispose(); return; }
        const geometry = object.geometry.applyMatrix4(object.matrixWorld);
        geometries.push(geometry);
        bottle.add(new T.Mesh(geometry, material));
      });
      if (disposed) return;
      resizeModel = (width, height) => {
        if (!width || !height) return;
        const aspect = width / height;
        const span = Math.max(FRAME_HEIGHT, FRAME_WIDTH / aspect);
        camera.top = span / 2;
        camera.bottom = -camera.top;
        camera.right = span * aspect / 2;
        camera.left = -camera.right;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
      };
      renderModel = (view) => {
        const first = Math.floor(view);
        const second = (first + 1) % VIEW_COUNT;
        const a = tileFor(first);
        const b = tileFor(second);
        const firstSheet = textureFor(a.sheet);
        const secondSheet = textureFor(b.sheet);
        if (!firstSheet || !secondSheet) return false;
        uniforms.firstSheet.value = firstSheet;
        uniforms.secondSheet.value = secondSheet;
        uniforms.firstTile.value.set(a.column, 2 - a.row);
        uniforms.secondTile.value.set(b.column, 2 - b.row);
        uniforms.firstProjection.value = projections[first];
        uniforms.secondProjection.value = projections[second];
        uniforms.fraction.value = view - first;
        bottle.rotation.y = view / VIEW_COUNT * Math.PI * 2;
        renderer.render(scene, camera);
        return true;
      };
      resize();
    }

    const onLost = (event: Event) => { event.preventDefault(); contextLost = true; schedule(); };
    const onRestored = () => { contextLost = false; schedule(); };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    observer.observe(document.documentElement);
    window.addEventListener("scroll", schedule, { passive: true });
    motionPreference.addEventListener("change", schedule);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    resize();
    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      motionPreference.removeEventListener("change", schedule);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      disposeModel?.();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label="Le flacon en verre torsadé du parfum Julia tourne au fil du défilement."
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <img
        ref={posterRef} data-perfume-poster src="/models/julia.webp" alt=""
        width={TILE_WIDTH} height={TILE_HEIGHT} fetchPriority="high" draggable={false}
        style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
      />
      <div
        ref={flatRef}
        style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", backgroundSize: "300% 300%", backgroundRepeat: "no-repeat", visibility: "hidden" }}
      />
      <canvas
        ref={canvasRef} aria-hidden="true"
        style={{ position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", visibility: "hidden" }}
      />
    </div>
  );
}
