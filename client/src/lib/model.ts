import * as THREE from "three";
import { t, type Locale } from "@/lib/i18n";

export type ModelReport = {
  triangles: number;
  meshCount: number;
  dimensions: { x: number; y: number; z: number };
  volumeCm3: number;
  degenerateTriangles: number;
  openEdges: number;
  nonManifoldEdges: number;
  checkedTopology: boolean;
  warnings: string[];
  printable: boolean;
};

export async function parseModelFile(file: File, locale: Locale = "zh-TW"): Promise<THREE.Object3D> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  const buffer = await file.arrayBuffer();

  if (extension === "stl") {
    const { STLLoader } = await import("three/examples/jsm/loaders/STLLoader.js");
    const geometry = new STLLoader().parse(buffer);
    geometry.computeVertexNormals();
    return new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color: "#1680f9", metalness: 0.3, roughness: 0.32 }),
    );
  }
  if (extension === "obj") {
    const { OBJLoader } = await import("three/examples/jsm/loaders/OBJLoader.js");
    return new OBJLoader().parse(new TextDecoder().decode(buffer));
  }
  if (extension === "3mf") {
    const { ThreeMFLoader } = await import("three/examples/jsm/loaders/3MFLoader.js");
    return new ThreeMFLoader().parse(buffer);
  }
  if (extension === "fbx") {
    const { FBXLoader } = await import("three/examples/jsm/loaders/FBXLoader.js");
    return new FBXLoader().parse(buffer, "");
  }
  if (extension === "glb") {
    const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
    return await new Promise<THREE.Object3D>((resolve, reject) => {
      new GLTFLoader().parse(buffer, "", (gltf) => resolve(gltf.scene), reject);
    });
  }

  throw new Error(t(locale, "不支援的檔案格式。請上傳 STL、OBJ、GLB、3MF 或 FBX 檔案。"));
}

function canonicalVertex(position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, index: number) {
  const x = Math.round(position.getX(index) * 10000) / 10000;
  const y = Math.round(position.getY(index) * 10000) / 10000;
  const z = Math.round(position.getZ(index) * 10000) / 10000;
  return `${x},${y},${z}`;
}

/**
 * Estimate dimensions and perform a browser-side mesh sanity check.
 * glTF/GLB uses metres; STL/OBJ/FBX are treated as millimetres by convention.
 * Other format/unit conventions still need confirmation before production.
 */
export function inspectModel(object: THREE.Object3D, sourceFormat = "mm", locale: Locale = "zh-TW"): ModelReport {
  object.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(object);
  const dimensions = new THREE.Vector3();
  bounds.getSize(dimensions);
  const unitMultiplier = sourceFormat.toLowerCase() === "glb" ? 1000 : 1;
  const x = dimensions.x * unitMultiplier;
  const y = dimensions.y * unitMultiplier;
  const z = dimensions.z * unitMultiplier;

  let triangles = 0;
  let degenerateTriangles = 0;
  let meshCount = 0;
  let checkedTriangles = 0;
  let edgeSamples = 0;
  let topologySampled = false;
  const edgeUses = new Map<string, number>();
  const edgeSampleLimit = 60_000;
  const degenerateSampleLimit = 25_000;

  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
    const geometry = mesh.geometry;
    const position = geometry.attributes.position;
    const index = geometry.index;
    const count = index ? index.count : position.count;
    const faceCount = Math.floor(count / 3);
    triangles += faceCount;
    meshCount += 1;
    const sampleStride = Math.max(1, Math.ceil(faceCount / degenerateSampleLimit));
    if (sampleStride > 1) topologySampled = true;

    for (let face = 0; face < faceCount; face += sampleStride) {
      const offset = face * 3;
      const ia = index ? index.getX(offset) : offset;
      const ib = index ? index.getX(offset + 1) : offset + 1;
      const ic = index ? index.getX(offset + 2) : offset + 2;
      const a = new THREE.Vector3(position.getX(ia), position.getY(ia), position.getZ(ia));
      const b = new THREE.Vector3(position.getX(ib), position.getY(ib), position.getZ(ib));
      const c = new THREE.Vector3(position.getX(ic), position.getY(ic), position.getZ(ic));
      const areaSquared = b.clone().sub(a).cross(c.clone().sub(a)).lengthSq();
      if (!Number.isFinite(areaSquared) || areaSquared < 1e-16) degenerateTriangles += 1;
      checkedTriangles += 1;

      if (edgeSamples < edgeSampleLimit) {
        const vertices = [canonicalVertex(position, ia), canonicalVertex(position, ib), canonicalVertex(position, ic)];
        for (let i = 0; i < 3; i += 1) {
          const [start, end] = [vertices[i], vertices[(i + 1) % 3]].sort();
          const edge = `${mesh.uuid}:${start}|${end}`;
          edgeUses.set(edge, (edgeUses.get(edge) ?? 0) + 1);
        }
        edgeSamples += 1;
      } else {
        topologySampled = true;
      }
    }
  });

  const edgeCounts = [...edgeUses.values()];
  const openEdges = edgeCounts.filter((uses) => uses === 1).length;
  const nonManifoldEdges = edgeCounts.filter((uses) => uses > 2).length;
  const checkedTopology = !topologySampled && triangles <= edgeSampleLimit;
  const degenerateRatio = checkedTriangles > 0 ? degenerateTriangles / checkedTriangles : 0;
  const maxDimension = Math.max(x, y, z);
  const minDimension = Math.min(x, y, z);
  const warnings: string[] = [];

  if (meshCount === 0 || triangles === 0) warnings.push(t(locale, "模型沒有可列印的三角網格。"));
  if (maxDimension > 220) warnings.push(t(locale, "模型超出 220 mm 標準列印範圍；請確認縮放或拆件需求。"));
  if (triangles > 0 && minDimension < 0.25) warnings.push(t(locale, "模型有極薄或接近零的尺寸，可能需要加厚後再列印。"));
  if (degenerateRatio > 0.02) warnings.push(t(locale, "發現退化或面積為零的三角面，建議先修復網格。"));
  if (openEdges > 0) warnings.push(t(locale, "抽查網格發現 {count} 條開放邊界；封閉性需進一步確認。", { count: openEdges.toLocaleString(locale) }));
  if (nonManifoldEdges > 0) warnings.push(t(locale, "抽查網格發現 {count} 條非流形邊界，建議修復後再試。", { count: nonManifoldEdges.toLocaleString(locale) }));
  if (!checkedTopology) warnings.push(t(locale, "模型較大，網格封閉性採抽樣檢查；此結果不是製造前的專業切片保證。"));

  const printable =
    meshCount > 0 &&
    triangles > 0 &&
    Number.isFinite(maxDimension) &&
    maxDimension > 0.1 &&
    degenerateRatio <= 0.02 &&
    openEdges === 0 &&
    nonManifoldEdges === 0;

  return {
    triangles,
    meshCount,
    dimensions: { x, y, z },
    volumeCm3: (x * y * z) / 1000,
    degenerateTriangles,
    openEdges,
    nonManifoldEdges,
    checkedTopology,
    warnings,
    printable,
  };
}

export function createSampleBust(): THREE.Group {
  const group = new THREE.Group();
  const blue = new THREE.MeshStandardMaterial({ color: "#1684ff", roughness: 0.31, metalness: 0.34 });
  const bright = new THREE.MeshStandardMaterial({ color: "#39a7ff", roughness: 0.26, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: "#123b72", roughness: 0.35, metalness: 0.3 });

  const addSphere = (x: number, y: number, z: number, sx: number, sy: number, sz: number, material = blue) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 32), material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    group.add(mesh);
    return mesh;
  };
  const shoulders = addSphere(0, -0.56, 0, 1.15, 0.47, 0.57, blue);
  shoulders.scale.set(1.2, 0.45, 0.7);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.51, 0.78, 40), blue);
  neck.position.y = -0.08;
  group.add(neck);

  const head = addSphere(0, 0.68, 0, 0.58, 0.81, 0.51, bright);
  head.rotation.z = -0.05;
  addSphere(0, 1.28, -0.02, 0.62, 0.35, 0.55, blue);
  addSphere(-0.18, 0.82, 0.48, 0.1, 0.055, 0.035, dark);
  addSphere(0.18, 0.82, 0.48, 0.1, 0.055, 0.035, dark);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.33, 5), blue);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.59, 0.53);
  group.add(nose);

  const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.18, 0.42, 48, 1, false), bright);
  drape.position.y = -0.63;
  group.add(drape);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.17, 48), dark);
  plinth.position.y = -0.9;
  group.add(plinth);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.81, 0.025, 8, 64), bright);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = -0.79;
  group.add(trim);
  group.position.y = 0.16;
  group.scale.setScalar(35);
  return group;
}
