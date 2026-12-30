import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Box, Maximize2, RotateCcw, ScanEye, Sparkles, ZoomIn } from "lucide-react";
import { t, type Locale } from "@/lib/i18n";

type ModelViewerProps = {
  model: THREE.Object3D | null;
  modelName: string;
  onPickModel: () => void;
  locale: Locale;
};

type ViewerRuntime = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  modelRoot: THREE.Group;
};

function restyleModel(object: THREE.Object3D, wireframe: boolean) {
  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const applyMaterial = (material: THREE.Material) => {
      const oldMaterial = material as THREE.MeshStandardMaterial;
      return new THREE.MeshStandardMaterial({
        color: oldMaterial.map ? (oldMaterial.color ?? new THREE.Color("#ffffff")) : "#1178ed",
        map: oldMaterial.map ?? null,
        roughness: 0.34,
        metalness: 0.28,
        wireframe,
      });
    };
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(applyMaterial)
      : applyMaterial(mesh.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
}

export default function ModelViewer({ model, modelName, onPickModel, locale }: ModelViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<ViewerRuntime | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetCounter, setResetCounter] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let frame = 0;
    let isDisposed = false;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e8f4ff");
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 250);
    camera.position.set(4.3, 3.1, 5.2);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.15;
    controls.minDistance = 2.7;
    controls.maxDistance = 11;

    scene.add(new THREE.HemisphereLight("#ffffff", "#a5bfdc", 2.2));
    const keyLight = new THREE.DirectionalLight("#ffffff", 3.3);
    keyLight.position.set(4.5, 7, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);
    const rim = new THREE.PointLight("#18aaff", 22, 14, 2);
    rim.position.set(-4, 1.6, -2);
    scene.add(rim);
    const base = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 64),
      new THREE.MeshStandardMaterial({ color: "#d5e9fb", roughness: 0.93 }),
    );
    base.rotation.x = -Math.PI / 2;
    base.position.y = -1.78;
    base.receiveShadow = true;
    scene.add(base);
    const grid = new THREE.GridHelper(7, 28, "#99c7f2", "#c8def4");
    grid.position.y = -1.765;
    scene.add(grid);

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    runtimeRef.current = { renderer, scene, camera, controls, modelRoot };

    const resize = () => {
      if (!mount || isDisposed) return;
      const width = mount.clientWidth || 1;
      const height = mount.clientHeight || 1;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);
    resize();

    const render = () => {
      if (isDisposed) return;
      controls.update();
      renderer.render(scene, camera);
      frame = window.requestAnimationFrame(render);
    };
    frame = window.requestAnimationFrame(render);
    setReady(true);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      modelRoot.clear();
      mount.removeChild(renderer.domElement);
      runtimeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const runtime = runtimeRef.current;
    if (!runtime || !model) return;
    const visual = model.clone(true);
    visual.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(visual);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    visual.position.sub(center);
    restyleModel(visual, wireframe);
    runtime.modelRoot.clear();
    runtime.modelRoot.add(visual);
    const maxDimension = Math.max(size.x, size.y, size.z, 0.01);
    runtime.modelRoot.scale.setScalar(2.75 / maxDimension);
    runtime.modelRoot.position.set(0, -0.08, 0);
    runtime.controls.target.set(0, 0, 0);
    runtime.camera.position.set(4.3, 3.1, 5.2);
    runtime.controls.update();
  }, [model, wireframe, resetCounter, ready]);

  useEffect(() => {
    if (runtimeRef.current) runtimeRef.current.controls.autoRotate = autoRotate;
  }, [autoRotate, ready]);

  const resetView = () => setResetCounter((count) => count + 1);

  return (
    <section className="viewer-card" aria-label={t(locale, "Three.js 3D 模型檢視器")}>
      <div className="viewer-topline">
        <div className="viewer-live"><span className="live-dot" /> {t(locale, "互動 3D 預覽")}</div>
        <span className="viewer-format"><Box size={13} /> {modelName}</span>
      </div>
      <div className="viewer-stage" ref={mountRef}>
        <div className="viewer-hint"><ScanEye size={15} /> {t(locale, "拖曳旋轉 · 滾輪縮放")}</div>
        <div className="viewer-actions">
          <button type="button" title={t(locale, "重設視角")} aria-label={t(locale, "重設視角")} onClick={resetView}><RotateCcw size={17} /></button>
          <button type="button" title={wireframe ? t(locale, "切換實體顯示") : t(locale, "切換線框顯示")} aria-label={t(locale, "切換線框顯示")} className={wireframe ? "active" : ""} onClick={() => setWireframe((value) => !value)}><Box size={17} /></button>
          <button type="button" title={t(locale, "自動旋轉")} aria-label={t(locale, "切換自動旋轉")} className={autoRotate ? "active" : ""} onClick={() => setAutoRotate((value) => !value)}><Sparkles size={17} /></button>
          <button type="button" title={t(locale, "重新置中")} aria-label={t(locale, "重新置中模型")} onClick={resetView}><ZoomIn size={17} /></button>
        </div>
        <button type="button" className="viewer-expand" title={t(locale, "最大化預覽")} onClick={() => mountRef.current?.requestFullscreen?.()}><Maximize2 size={17} /><span className="sr-only">{t(locale, "最大化預覽")}</span></button>
        {!model && (
          <div className="viewer-empty">
            <div className="viewer-empty-icon"><Box size={23} /></div>
            <strong>{t(locale, "上傳模型，即刻旋轉檢視")}</strong>
            <button type="button" onClick={onPickModel}>{t(locale, "選擇 3D 模型")}</button>
          </div>
        )}
      </div>
      <div className="viewer-footer"><span><i className="viewer-cube" /> {t(locale, "單位：mm（GLB 依 glTF 換算；其他格式按 mm 推定）")}</span><span>WebGL · Three.js</span></div>
    </section>
  );
}
