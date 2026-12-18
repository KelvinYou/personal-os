"use client";

// Local Kenney props and the Office shell built from the same CC0 palette.
import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Box3, Color, Matrix4, Mesh, MeshStandardMaterial, Vector3, type Group, type InstancedMesh, type Material } from "three";
import { buildingOrder, departments, type Building } from "@/lib/office-departments";
import assets from "@/lib/office-assets.json";
import buildingColors from "@/lib/office-building-colors.json";
import type { V3 } from "@/lib/office-life";

const base = "/office-materials/";
type Asset = keyof typeof assets;
const shellAssets = new Set<Asset>(["floor", "wall", "halfWall", "gate", "townBackWalls"]);
const propAssets = (Object.keys(assets) as Asset[]).filter(kind => !shellAssets.has(kind));
const runtimeAssets = [assets.townBackWalls, ...propAssets.map(kind => assets[kind])].map(path => base + path);

export function KenneyAsset({ kind, at = [0, 0, 0], scale = 3.2, yaw = 0 }: { kind: Asset; at?: V3; scale?: number | V3; yaw?: number }) {
  const { scene } = useGLTF(base + assets[kind]);
  const built = useMemo(() => {
    const object = scene.clone(true), materials: Material[] = [];
    object.traverse(node => {
      if (!(node instanceof Mesh)) return;
      node.castShadow = node.receiveShadow = true;
      const matte = (source: Material) => { const m = source.clone(); if (m instanceof MeshStandardMaterial) { m.roughness = Math.max(.85, m.roughness); m.metalness = 0; } materials.push(m); return m; };
      node.material = Array.isArray(node.material) ? node.material.map(matte) : matte(node.material);
    });
    const box = new Box3().setFromObject(object), centre = box.getCenter(new Vector3());
    object.position.sub(new Vector3(centre.x, box.min.y, centre.z));
    return { object, materials };
  }, [scene]);
  useEffect(() => () => built.materials.forEach(m => m.dispose()), [built]);
  return <group position={at} scale={scale} rotation={[0, yaw, 0]}><primitive object={built.object} dispose={null} /></group>;
}

function PavilionFloor({ department }: { department: Building }) {
  const area = departments[department];
  const tile = buildingColors[`${department}Floor`];
  const grout = useMemo(() => new Color(tile).multiplyScalar(.70), [tile]);
  const ref = useRef<InstancedMesh>(null);
  const { invalidate } = useThree();
  const columns = area.width / 2, rows = area.depth / 2;
  useEffect(() => {
    if (!ref.current) return;
    const matrix = new Matrix4().makeRotationX(-Math.PI / 2);
    const color = new Color();
    let i = 0;
    for (let x = 0; x < columns; x++) for (let z = 0; z < rows; z++) {
      matrix.setPosition(area.x - area.width / 2 + 1 + x * 2, -.008, area.z - area.depth / 2 + 1 + z * 2);
      ref.current.setMatrixAt(i, matrix);
      ref.current.setColorAt(i++, color.set(tile).multiplyScalar(.93 + (x * 7 + z * 11) % 5 * .025));
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
    invalidate();
  }, [area, columns, rows, tile, invalidate]);
  return <group name={`pavilion-floor-${department}`}>
    <mesh position={[area.x, -.09, area.z]} receiveShadow>
      <boxGeometry args={[area.width, .14, area.depth]} />
      <meshStandardMaterial color={grout} roughness={.95} />
    </mesh>
    <instancedMesh ref={ref} args={[undefined, undefined, columns * rows]} receiveShadow>
      <planeGeometry args={[1.96, 1.96]} />
      <meshStandardMaterial roughness={.91} />
    </instancedMesh>
    <mesh position={[area.x, -.004, area.z + area.depth / 2 - .19]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[area.width, .38]} />
      <meshStandardMaterial color={buildingColors[department]} roughness={.9} />
    </mesh>
  </group>;
}

function TownBackWalls({ scene }: { scene: Group }) {
  const walls = useMemo(() => {
    const object = scene.clone();
    const origin = object.getObjectByName("OfficeWorldOrigin");
    if (!origin) throw new Error("Office wall GLB is missing its world origin");
    // Restore the placement of the floor-centred export in the live town.
    object.position.sub(origin.position);
    object.traverse(node => {
      if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
    });
    return object;
  }, [scene]);
  return <primitive object={walls} dispose={null} />;
}

/** Static floors and walls for every building footprint (Lab, Finance and the empty west pavilion). Characters and interactions live in the radar. */
export function KenneyTownShell() {
  // Suspend until the complete local asset set is ready; no partial blank floor.
  const [backWalls] = useGLTF(runtimeAssets);
  const { gl } = useThree();
  useEffect(() => {
    const shell = document.querySelector(".radar-canvas-shell"); shell?.setAttribute("data-assets-ready", "true");
    return () => shell?.removeAttribute("data-assets-ready");
  }, []);
  useFrame(() => {
    const shell = document.querySelector<HTMLElement>(".radar-canvas-shell");
    if (shell) shell.dataset.renderStats = JSON.stringify({ calls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures });
  });
  const { lab, finance } = departments;
  return <group name="kenney-modular-town">
    {buildingOrder.map(id => <PavilionFloor key={id} department={id} />)}
    <TownBackWalls scene={backWalls.scene} />
    <KenneyAsset kind="plant" at={[lab.x - lab.width / 2 + .7, 0, lab.z - lab.depth / 2 + 1.6]} scale={2.8} />
    <KenneyAsset kind="plant" at={[finance.x + finance.width / 2 - .7, 0, finance.z - finance.depth / 2 + 1.6]} scale={2.8} />
    <KenneyAsset kind="bin" at={[lab.x + lab.width / 2 - 1.3, 0, 8.8]} scale={2.5} />
  </group>;
}
