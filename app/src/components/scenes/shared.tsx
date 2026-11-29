"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useGLTF, useTexture } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";

export const PH = "/assets/ph";

/** A Poly Haven PBR set (diffuse / normal / roughness), tiled. */
export function useTiled(name: string, repeat: [number, number], rotate = 0) {
  const [map, normalMap, roughnessMap] = useTexture([
    `${PH}/tex/${name}_diff.jpg`,
    `${PH}/tex/${name}_nor.jpg`,
    `${PH}/tex/${name}_rough.jpg`,
  ]);
  return useMemo(() => {
    const clone = (t: THREE.Texture) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(repeat[0], repeat[1]);
      c.rotation = rotate;
      c.center.set(0.5, 0.5);
      c.anisotropy = 8;
      c.needsUpdate = true;
      return c;
    };
    const m = clone(map);
    m.colorSpace = THREE.SRGBColorSpace;
    return { map: m, normalMap: clone(normalMap), roughnessMap: clone(roughnessMap) };
  }, [map, normalMap, roughnessMap, repeat, rotate]);
}

/** A Poly Haven model, optionally showing only some of its kit pieces. */
export function Model({
  asset,
  keep,
  drop,
  shadows = true,
  ...props
}: { asset: string; keep?: RegExp; drop?: RegExp; shadows?: boolean } & ThreeElements["group"]) {
  const { scene } = useGLTF(`${PH}/models/${asset}/${asset}.gltf`);
  const clone = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      if (keep && o.parent === c && !keep.test(o.name)) o.visible = false;
      if (drop && drop.test(o.name)) o.visible = false;
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = shadows;
        o.receiveShadow = true;
      }
    });
    return c;
  }, [scene, keep, drop, shadows]);
  return (
    <group {...props}>
      <primitive object={clone} />
    </group>
  );
}

/** Soft, procedurally drawn puff for smoke and mist. */
export function usePuffTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const ctx = c.getContext("2d")!;
    for (let i = 0; i < 18; i++) {
      const x = 34 + Math.random() * 60;
      const y = 34 + Math.random() * 60;
      const r = 18 + Math.random() * 36;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.16)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

const OFFICE_MODELS = [
  "vintage_cabinet_01",
  "wooden_bookshelf_worn",
  "drawer_cabinet",
  "vintage_telephone_wall_clock",
  "hanging_industrial_lamp",
  "office_notepads",
  "binder_notebook",
  "vintage_stapler",
  "cigarette_pack",
  "vintage_lighter",
  "vintage_pocket_watch",
];
const OFFICE_TEX = ["desk", "floor", "plaster"];

/** Start fetching the Keeper's office while the visitor is still at the door, so it's ready when they step in. */
export function preloadOffice() {
  for (const a of OFFICE_MODELS) useGLTF.preload(`${PH}/models/${a}/${a}.gltf`);
  for (const t of OFFICE_TEX) useTexture.preload([`${PH}/tex/${t}_diff.jpg`, `${PH}/tex/${t}_nor.jpg`, `${PH}/tex/${t}_rough.jpg`]);
  void import("./office/office-scene");
}
