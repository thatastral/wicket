"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree, type ThreeElements } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial, Text, useGLTF, useTexture } from "@react-three/drei";
import { Bloom, ChromaticAberration, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

export type DoorPhase = "intro" | "idle" | "knocking" | "open" | "enter";

const PH = "/assets/ph";
const SODIUM = new THREE.Color("#ffb45c");
const NEON = new THREE.Color("#ff2b1c");

// ---------------------------------------------------------------------------------------
// Textures

function useTiled(name: string, repeat: [number, number], rotate = 0) {
  const [map, normalMap, roughnessMap] = useTexture([
    `${PH}/tex/${name}_diff.jpg`,
    `${PH}/tex/${name}_nor.jpg`,
    `${PH}/tex/${name}_rough.jpg`,
  ]);
  return useMemo(() => {
    for (const t of [map, normalMap, roughnessMap]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
      t.anisotropy = 8;
      t.rotation = rotate;
      t.center.set(0.5, 0.5);
    }
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, normalMap, roughnessMap };
  }, [map, normalMap, roughnessMap, repeat, rotate]);
}

// ---------------------------------------------------------------------------------------
// The street

function Street() {
  const cobble = useTiled("cobble", [5, 4]);
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 3]} receiveShadow>
      <planeGeometry args={[16, 12]} />
      {/* Wet stones: a blurred reflector so the neon and the door light smear across the ground. */}
      <MeshReflectorMaterial
        map={cobble.map}
        normalMap={cobble.normalMap}
        normalScale={new THREE.Vector2(1.4, 1.4)}
        roughnessMap={cobble.roughnessMap}
        color="#5c625f"
        roughness={0.85}
        metalness={0.25}
        blur={[420, 120]}
        resolution={1024}
        mixBlur={1.4}
        mixStrength={9}
        mixContrast={1.15}
        depthScale={1.1}
        minDepthThreshold={0.3}
        maxDepthThreshold={1.3}
        mirror={0.6}
      />
    </mesh>
  );
}

function Walls() {
  const brick = useTiled("brick", [4, 2.4]);
  const plaster = useTiled("plaster", [1.2, 2]);
  return (
    <group>
      {/* back wall, broken around the gate opening */}
      {[
        { x: -4.65, w: 6.7 },
        { x: 4.65, w: 6.7 },
      ].map(({ x, w }) => (
        <mesh key={x} position={[x, 3, 0]} receiveShadow castShadow>
          <boxGeometry args={[w, 6, 0.4]} />
          <meshStandardMaterial {...brick} color="#8c8279" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 5.0, 0]} receiveShadow>
        <boxGeometry args={[2.6, 2, 0.4]} />
        <meshStandardMaterial {...brick} color="#8c8279" roughness={1} />
      </mesh>
      {/* stone lintel and jambs */}
      <mesh position={[0, 4.05, 0.08]} castShadow receiveShadow>
        <boxGeometry args={[3.1, 0.32, 0.5]} />
        <meshStandardMaterial {...plaster} color="#6f6a63" roughness={0.95} />
      </mesh>
      {[-1.42, 1.42].map((x) => (
        <mesh key={x} position={[x, 1.95, 0.06]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 3.9, 0.46]} />
          <meshStandardMaterial {...plaster} color="#6f6a63" roughness={0.95} />
        </mesh>
      ))}
      {/* side walls closing the alley so the frame stays dark at the edges */}
      {[-5.2, 5.2].map((x) => (
        <mesh key={x} position={[x, 3, 3.5]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2} receiveShadow>
          <planeGeometry args={[8, 6]} />
          <meshStandardMaterial {...brick} color="#5a544e" roughness={1} />
        </mesh>
      ))}
      {/* the drainpipe, procedural so it sits flush on the wall */}
      <mesh position={[2.35, 3, 0.32]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 6, 20]} />
        <meshStandardMaterial color="#2d302f" metalness={0.8} roughness={0.45} />
      </mesh>
      {[0.6, 2.2, 3.8, 5.2].map((y) => (
        <mesh key={y} position={[2.35, y, 0.3]}>
          <cylinderGeometry args={[0.068, 0.068, 0.05, 20]} />
          <meshStandardMaterial color="#232524" metalness={0.8} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------------------
// The gate and its wicket

const GATE_W = 2.58;
const GATE_H = 3.9;
const WK_W = 0.82;
const WK_H = 1.78;
const WK_X = -0.36; // wicket centre, slightly off-centre like a real gate

function Plank({ args, position, wood, tint = "#5a3f2c" }: {
  args: [number, number, number];
  position: [number, number, number];
  wood: ReturnType<typeof useTiled>;
  tint?: string;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial {...wood} color={tint} roughness={0.9} />
    </mesh>
  );
}

function Iron({ args, position }: { args: [number, number, number]; position: [number, number, number] }) {
  return (
    <mesh position={position} castShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color="#1c1b1a" metalness={0.85} roughness={0.55} />
    </mesh>
  );
}

function Rivets({ y, from, to, z }: { y: number; from: number; to: number; z: number }) {
  const xs = useMemo(() => {
    const n = Math.round((to - from) / 0.22);
    return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
  }, [from, to]);
  return (
    <>
      {xs.map((x) => (
        <mesh key={x} position={[x, y, z]} rotation-x={Math.PI / 2}>
          <sphereGeometry args={[0.022, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#2a2826" metalness={0.9} roughness={0.35} />
        </mesh>
      ))}
    </>
  );
}

/** What you glimpse through the wicket: a lamp-lit hall with a gradient falloff and the umbrella stand. */
function Interior() {
  const glow = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    const g = ctx.createRadialGradient(32, 70, 4, 32, 90, 200);
    g.addColorStop(0, "#fff1d6");
    g.addColorStop(0.35, "#ffbf6e");
    g.addColorStop(1, "#5a2c10");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const ink = <meshBasicMaterial color="#0a0604" />;
  return (
    <group position={[WK_X, 0, -0.6]}>
      <mesh position={[0, 1.95, -0.4]}>
        <planeGeometry args={[GATE_W, GATE_H]} />
        <meshBasicMaterial map={glow} color={new THREE.Color(1.7, 1.7, 1.7)} toneMapped={false} />
      </mesh>
      {/* a bare bulb, high in the hall */}
      <mesh position={[0.05, 1.62, -0.3]}>
        <sphereGeometry args={[0.03, 12, 10]} />
        <meshBasicMaterial color={new THREE.Color(6, 5, 3.6)} toneMapped={false} />
      </mesh>
      <mesh position={[0.05, 1.85, -0.3]}>
        <cylinderGeometry args={[0.003, 0.003, 0.42, 4]} />
        {ink}
      </mesh>
      {/* the umbrella stand, in silhouette */}
      <group position={[0.22, 0, -0.1]}>
        <mesh position={[0, 0.27, 0]}>
          <cylinderGeometry args={[0.1, 0.085, 0.54, 20]} />
          {ink}
        </mesh>
        {[
          [-0.03, 0.08],
          [0.04, -0.12],
        ].map(([x, r], i) => (
          <group key={i} position={[x, 0.54, 0]} rotation-z={r}>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.6, 6]} />
              {ink}
            </mesh>
            <mesh position={[0.045, 0.6, 0]}>
              <torusGeometry args={[0.045, 0.009, 6, 16, Math.PI]} />
              {ink}
            </mesh>
          </group>
        ))}
      </group>
      {/* a long shadow on the hall floor: someone just out of view */}
      <mesh rotation-x={-Math.PI / 2} position={[-0.18, 0.003, 0.05]} rotation-z={0.25}>
        <planeGeometry args={[0.28, 1.3]} />
        <meshBasicMaterial color="#000" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

function Gate({ phase, onKnock, hover, invite }: { phase: DoorPhase; onKnock: () => void; hover: (v: boolean) => void; invite: boolean }) {
  const wood = useTiled("wood", [1.6, 0.8], Math.PI / 2);
  const wicket = useRef<THREE.Group>(null);
  const spill = useRef<THREE.SpotLight>(null);
  const seams = useRef<THREE.MeshBasicMaterial>(null);
  const sideSeam = useRef<THREE.MeshBasicMaterial>(null);
  const knocker = useRef<THREE.MeshStandardMaterial>(null);
  const opening = phase === "open" || phase === "enter";

  useFrame((state, dt) => {
    const g = wicket.current;
    if (!g) return;
    // The wicket swings inward with a heavy, damped ease; it catches once on the latch.
    const target = opening ? -1.25 : 0;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, target, opening ? 2.6 : 6, dt);
    if (spill.current) spill.current.intensity = THREE.MathUtils.damp(spill.current.intensity, opening ? 90 : 0, 3.2, dt);
    const t = state.clock.elapsedTime;
    const flicker = 0.85 + Math.sin(t * 13.1) * 0.04 + Math.sin(t * 3.7) * 0.06;
    // When inviting a knock, the light at the seams swells slowly: someone is waiting.
    const breathe = invite ? 1.6 + Math.sin(t * 2.6) * 0.9 : 1;
    seams.current?.color.copy(SODIUM).multiplyScalar(2.6 * flicker * breathe);
    sideSeam.current?.color.copy(SODIUM).multiplyScalar(2 * breathe);
    if (knocker.current) {
      knocker.current.emissiveIntensity = THREE.MathUtils.damp(knocker.current.emissiveIntensity, invite ? 0.9 + Math.sin(t * 2.6) * 0.5 : 0, 6, dt);
    }
  });

  const z = 0.02;
  const leftEdge = WK_X - WK_W / 2;
  const rightEdge = WK_X + WK_W / 2;
  return (
    <group position={[0, 0, z]}>
      {/* warm interior behind the gate: only seen through seams and the open wicket */}
      <Interior />
      <pointLight position={[WK_X, 1.1, -0.35]} color={SODIUM} intensity={4} distance={3} decay={2} />

      {/* the great gate, built around the wicket opening */}
      <Plank wood={wood} args={[leftEdge + GATE_W / 2, GATE_H, 0.12]} position={[(-GATE_W / 2 + leftEdge) / 2, GATE_H / 2, 0]} />
      <Plank wood={wood} args={[GATE_W / 2 - rightEdge, GATE_H, 0.12]} position={[(rightEdge + GATE_W / 2) / 2, GATE_H / 2, 0]} />
      <Plank wood={wood} args={[WK_W, GATE_H - WK_H - 0.04, 0.12]} position={[WK_X, WK_H + 0.04 + (GATE_H - WK_H - 0.04) / 2, 0]} />
      {/* the gate's two leaves meet here */}
      <mesh position={[0.32, GATE_H / 2 + 0.95, 0.065]}>
        <boxGeometry args={[0.012, GATE_H - 1.9, 0.01]} />
        <meshStandardMaterial color="#0d0907" />
      </mesh>
      {/* iron straps and rivets */}
      {[0.32, 2.35, 3.55].map((y) => (
        <group key={y}>
          <Iron args={[y < 2 ? GATE_W / 2 - rightEdge : GATE_W, 0.075, 0.02]} position={[y < 2 ? (rightEdge + GATE_W / 2) / 2 : 0, y, 0.07]} />
          <Rivets y={y} from={y < 2 ? rightEdge + 0.08 : -GATE_W / 2 + 0.08} to={GATE_W / 2 - 0.08} z={0.082} />
        </group>
      ))}
      {/* big ring pull on the gate leaf */}
      <mesh position={[0.62, 1.95, 0.1]} rotation-x={0.15}>
        <torusGeometry args={[0.1, 0.012, 10, 32]} />
        <meshStandardMaterial color="#26221e" metalness={0.95} roughness={0.3} />
      </mesh>

      {/* light leaking through the wicket's seams: someone is in there */}
      <mesh position={[WK_X, 0.012, 0.075]}>
        <planeGeometry args={[WK_W - 0.04, 0.02]} />
        <meshBasicMaterial ref={seams} toneMapped={false} />
      </mesh>
      <mesh position={[rightEdge - 0.004, WK_H / 2, 0.075]}>
        <planeGeometry args={[0.008, WK_H - 0.02]} />
        <meshBasicMaterial ref={sideSeam} color={SODIUM.clone().multiplyScalar(2)} toneMapped={false} />
      </mesh>

      {/* the wicket: hinged on its left edge */}
      <group ref={wicket} position={[leftEdge, 0, 0.0]}>
        <group
          position={[WK_W / 2, 0, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onKnock();
          }}
          onPointerOver={() => hover(true)}
          onPointerOut={() => hover(false)}
        >
          <Plank wood={wood} tint="#6a4a33" args={[WK_W - 0.02, WK_H - 0.02, 0.1]} position={[0, WK_H / 2, 0.01]} />
          <Iron args={[WK_W - 0.06, 0.06, 0.02]} position={[0, 0.3, 0.07]} />
          <Iron args={[WK_W - 0.06, 0.06, 0.02]} position={[0, WK_H - 0.3, 0.07]} />
          {/* the knocker */}
          <mesh position={[0.22, 1.08, 0.1]}>
            <torusGeometry args={[0.065, 0.011, 10, 28]} />
            <meshStandardMaterial ref={knocker} color="#8a6a33" metalness={1} roughness={0.28} emissive="#ffb45c" emissiveIntensity={0} />
          </mesh>
          <mesh position={[0.22, 1.15, 0.085]}>
            <cylinderGeometry args={[0.022, 0.022, 0.03, 16]} />
            <meshStandardMaterial color="#8a6a33" metalness={1} roughness={0.3} />
          </mesh>
          {/* a speakeasy slot */}
          <mesh position={[0, 1.42, 0.066]}>
            <boxGeometry args={[0.3, 0.07, 0.01]} />
            <meshStandardMaterial color="#0b0806" />
          </mesh>
        </group>
      </group>

      {/* the spill: when the wicket opens, a wedge of light falls across the wet street */}
      <spotLight
        ref={spill}
        position={[WK_X, 1.3, -0.5]}
        target-position={[WK_X + 0.4, 0, 4]}
        angle={0.55}
        penumbra={0.6}
        intensity={0}
        distance={12}
        decay={1.6}
        color={SODIUM}
        castShadow
      />
    </group>
  );
}

// ---------------------------------------------------------------------------------------
// Nameplate: engraved brass, catching the sconce

function Nameplate({ name, title }: { name: string; title?: string | null }) {
  return (
    <group position={[1.78, 1.62, 0.22]}>
      <pointLight position={[0, 0.3, 0.45]} color="#ffc27a" intensity={9} distance={1.4} decay={2} />
      <mesh castShadow>
        <boxGeometry args={[0.6, 0.3, 0.018]} />
        <meshStandardMaterial color="#c49a4c" metalness={1} roughness={0.28} envMapIntensity={4} />
      </mesh>
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[x, 0, 0.011]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.012, 0.012, 0.006, 12]} />
          <meshStandardMaterial color="#5e4521" metalness={1} roughness={0.4} />
        </mesh>
      ))}
      <Text
        font="/fonts/big-shoulders-800.woff"
        fontSize={0.105}
        letterSpacing={0.08}
        position={[0, title ? 0.035 : 0, 0.0105]}
        color="#2b1d0d"
        anchorX="center"
        anchorY="middle"
        maxWidth={0.5}
      >
        {name.toUpperCase()}
        <meshStandardMaterial color="#2b1d0d" metalness={0.6} roughness={0.6} />
      </Text>
      {title ? (
        <Text
          font="/fonts/cutive-mono.woff"
          fontSize={0.028}
          position={[0, -0.07, 0.0105]}
          anchorX="center"
          anchorY="middle"
          maxWidth={0.52}
        >
          {title}
          <meshStandardMaterial color="#3a2814" metalness={0.6} roughness={0.6} />
        </Text>
      ) : null}
    </group>
  );
}

// ---------------------------------------------------------------------------------------
// Neon: one crooked red tube, hung on wires, never quite steady

function Neon() {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const state = useRef({ off: 0 });
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    // Mostly on, with a hum; every few seconds it stutters.
    if (state.current.off > 0) state.current.off -= dt;
    else if (Math.random() < dt * 0.25) state.current.off = 0.06 + Math.random() * 0.22;
    const stutter = state.current.off > 0 ? (Math.sin(t * 90) > 0 ? 0.15 : 0.6) : 1;
    const hum = 0.94 + Math.sin(t * 120) * 0.02 + Math.sin(t * 2.3) * 0.04;
    const k = stutter * hum;
    mat.current?.color.copy(NEON).multiplyScalar(2.4 * k);
    if (light.current) light.current.intensity = 16 * k;
  });
  return (
    <group position={[0.12, 4.0, 0.5]} rotation-z={-0.06}>
      <mesh rotation-z={Math.PI / 2}>
        <capsuleGeometry args={[0.022, 1.9, 6, 16]} />
        <meshBasicMaterial ref={mat} toneMapped={false} />
      </mesh>
      {/* end caps and wires */}
      {[-0.99, 0.99].map((x) => (
        <group key={x}>
          <mesh position={[x, 0, 0]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.03, 0.03, 0.06, 12]} />
            <meshStandardMaterial color="#111" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[x * 0.9, 0.5, -0.2]} rotation-x={0.4}>
            <cylinderGeometry args={[0.004, 0.004, 1.1, 6]} />
            <meshStandardMaterial color="#080808" />
          </mesh>
        </group>
      ))}
      <pointLight ref={light} position={[0, -0.25, 0.4]} color={NEON} distance={9} decay={1.7} />
    </group>
  );
}

// ---------------------------------------------------------------------------------------
// Cables strung across the alley (catenaries)

function Cables() {
  const curves = useMemo(() => {
    const make = (a: THREE.Vector3, b: THREE.Vector3, sag: number) => {
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= sag;
      return new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.5).setY(a.y - sag * 0.75), mid, mid.clone().lerp(b, 0.5).setY(b.y - sag * 0.75), b]);
    };
    return [
      make(new THREE.Vector3(-5.1, 5.6, 1.2), new THREE.Vector3(5.1, 5.3, 2.8), 1.1),
      make(new THREE.Vector3(-5.1, 5.1, 3.6), new THREE.Vector3(5.1, 5.7, 1.4), 0.8),
      make(new THREE.Vector3(-0.85, 4.6, 0.42), new THREE.Vector3(-5.1, 4.9, 2.2), 0.5),
    ];
  }, []);
  return (
    <>
      {curves.map((c, i) => (
        <mesh key={i} castShadow>
          <tubeGeometry args={[c, 64, 0.011, 6, false]} />
          <meshStandardMaterial color="#050505" roughness={0.6} />
        </mesh>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------------------
// Props from Poly Haven (CC0)

function Model({ url, keep, drop, ...props }: { url: string; keep?: RegExp; drop?: RegExp } & ThreeElements["group"]) {
  const { scene } = useGLTF(url);
  const clone = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      if (keep && o.parent === c && !keep.test(o.name)) o.visible = false;
      if (drop && drop.test(o.name)) o.visible = false;
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return c;
  }, [scene, keep, drop]);
  return <primitive object={clone} {...props} />;
}

function Sconce() {
  const bulb = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    if (bulb.current) bulb.current.intensity = 6 + Math.sin(clock.elapsedTime * 50) * 0.15;
  });
  return (
    <group position={[1.78, 2.55, 0.2]}>
      <Model url={`${PH}/models/industrial_caged_sconce/industrial_caged_sconce.gltf`} keep={/sconce_a$|elbow|base_a/} drop={/light|glass|bulb/i} rotation-y={-Math.PI / 2} scale={1.1} />
      <pointLight ref={bulb} position={[0, -0.05, 0.25]} color="#ffc27a" distance={4.5} decay={1.8} />
    </group>
  );
}

function Rat() {
  const ref = useRef<THREE.Group>(null);
  const t0 = useRef(4);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    // Every so often, a rat crosses from the crates to the bin. It is not part of the UI. It is just there.
    const cycle = 14;
    const t = (clock.elapsedTime + t0.current) % cycle;
    const run = Math.min(Math.max((t - 10) / 1.6, 0), 1);
    const ease = run < 0.5 ? 2 * run * run : 1 - Math.pow(-2 * run + 2, 2) / 2;
    g.position.set(THREE.MathUtils.lerp(3.2, -2.4, ease), 0, THREE.MathUtils.lerp(1.4, 1.1, ease));
    g.visible = t > 9.9 && t < 11.8;
    g.position.y = Math.abs(Math.sin(clock.elapsedTime * 40)) * 0.008;
  });
  return (
    <group ref={ref}>
      <Model url={`${PH}/models/street_rat/street_rat.gltf`} rotation-y={-Math.PI / 2} scale={1.6} />
    </group>
  );
}

function Props() {
  return (
    <>
      <Model url={`${PH}/models/metal_trash_can/metal_trash_can.gltf`} drop={/^metal_trash_can(_lid|_handle_left|_handle_right)?$/} position={[-2.35, 0, 0.75]} rotation-y={0.4} />
      <Model url={`${PH}/models/trashbag/trashbag.gltf`} position={[-1.85, 0, 0.6]} rotation-y={1.2} />
      <Model url={`${PH}/models/trashbag/trashbag.gltf`} position={[-2.9, 0, 1.25]} rotation-y={-0.4} scale={0.85} />
      <Model url={`${PH}/models/wooden_crate_01/wooden_crate_01.gltf`} position={[3.25, 0, 0.6]} rotation-y={-0.25} />
      <Model url={`${PH}/models/wooden_crate_01/wooden_crate_01.gltf`} position={[3.2, 0.35, 0.62]} rotation-y={-0.1} />
      <Model url={`${PH}/models/wooden_crate_01/wooden_crate_01.gltf`} position={[3.85, 0, 1.3]} rotation-y={0.9} />
      <Model url={`${PH}/models/water_manhole_cover/water_manhole_cover.gltf`} position={[0.9, 0.002, 2.6]} />
      <Rat />
    </>
  );
}

// ---------------------------------------------------------------------------------------
// Atmosphere: rain and ground mist

function Rain({ count = 900 }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const drops = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 11,
        y: Math.random() * 7,
        z: Math.random() * 7 - 0.2,
        v: 7 + Math.random() * 3,
      })),
    [count],
  );
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.09)), []);
  const s = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, dt) => {
    const im = mesh.current;
    if (!im) return;
    drops.forEach((d, i) => {
      d.y -= d.v * dt;
      d.x -= d.v * dt * 0.09;
      if (d.y < 0) {
        d.y = 7;
        d.x = (Math.random() - 0.5) * 11;
      }
      im.setMatrixAt(i, m.compose(p.set(d.x, d.y, d.z), q, s));
    });
    im.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[0.0025, 0.2, 0.0025]} />
      <meshBasicMaterial color="#a9c2c4" transparent opacity={0.08} depthWrite={false} />
    </instancedMesh>
  );
}

function useMistTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d")!;
    for (let i = 0; i < 40; i++) {
      const x = 40 + Math.random() * 176;
      const y = 60 + Math.random() * 136;
      const r = 30 + Math.random() * 70;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.12)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

function Mist() {
  const tex = useMistTexture();
  const group = useRef<THREE.Group>(null);
  const puffs = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({ x: -7 + i * 1.1, z: 0.6 + (i % 4) * 1.1, y: 0.2 + (i % 3) * 0.12, s: 3 + (i % 5) * 0.8, v: 0.06 + (i % 3) * 0.03 })),
    [],
  );
  useFrame((_, dt) => {
    group.current?.children.forEach((c, i) => {
      c.position.x += puffs[i].v * dt;
      if (c.position.x > 7) c.position.x = -7;
    });
  });
  return (
    <group ref={group}>
      {puffs.map((p, i) => (
        <sprite key={i} position={[p.x, p.y, p.z]} scale={[p.s, p.s * 0.3, 1]}>
          <spriteMaterial map={tex} color="#6f8784" transparent opacity={0.05} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------------------
// Camera: a slow, handheld push, with knock thumps and a dolly through the wicket

function CameraRig({ phase, offsetX = 0 }: { phase: DoorPhase; offsetX?: number }) {
  const { camera, pointer } = useThree();
  const knockAt = useRef<number | null>(null);
  const look = useMemo(() => new THREE.Vector3(0, 1.7, 0), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (phase === "knocking") knockAt.current = performance.now();
  }, [phase]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const pos =
      phase === "intro"
        ? [0.6, 1.3, 14]
        : phase === "enter"
          ? [WK_X + 0.1, 1.05, 0.9]
          : phase === "open"
            ? [WK_X * 0.5, 1.3, 6.2]
            : [0, 1.75, 11.2 - Math.min(t * 0.015, 0.8)];
    target.set(pos[0] + offsetX + pointer.x * 0.35, pos[1] + pointer.y * 0.15, pos[2]);
    // breathing, handheld
    target.x += Math.sin(t * 0.37) * 0.03;
    target.y += Math.sin(t * 0.53) * 0.02;
    const lambda = phase === "intro" ? 1.4 : phase === "enter" ? 2.8 : phase === "open" ? 2.4 : 1.8;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, target.x, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, target.y, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, target.z, lambda, dt);

    // three knocks: three thumps of the frame
    if (knockAt.current !== null) {
      const k = (performance.now() - knockAt.current) / 1000;
      const hit = [0, 0.22, 0.44].reduce((acc, at) => acc + Math.max(0, 1 - Math.abs(k - at) * 9) * 0.012, 0);
      camera.position.z -= hit;
      camera.position.y += hit * 0.4;
    }

    lookTarget.set(phase === "enter" ? WK_X : offsetX, phase === "enter" ? 1.0 : 1.75, phase === "enter" ? -1 : 0);
    look.lerp(lookTarget, 1 - Math.exp(-dt * 1.5));
    camera.lookAt(look);
  });
  return null;
}

// ---------------------------------------------------------------------------------------

export function DoorScene({
  phase,
  recipient,
  onKnock,
  onHover,
  invite = false,
  offsetX = 0,
}: {
  phase: DoorPhase;
  recipient: { name: string; title?: string | null };
  onKnock: () => void;
  onHover: (v: boolean) => void;
  invite?: boolean;
  /** Slide the framing sideways (negative puts the door in the right third). */
  offsetX?: number;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      camera={{ position: [0.6, 1.0, 13], fov: 34, near: 0.05, far: 40 }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.95;
        scene.background = new THREE.Color("#04070a");
        scene.fog = new THREE.FogExp2("#05090b", 0.055);
      }}
    >
      <Suspense fallback={null}>
        {/* moonlight: a cold, faint fill from above the rooftops */}
        <hemisphereLight args={["#2b4a5a", "#050403", 0.35]} />
        <directionalLight position={[-4, 9, 6]} intensity={0.25} color="#7fa3c0" />
        {/* key: an unseen street lamp, top-left, raking across the gate so the planks and iron read */}
        <spotLight
          position={[-3.2, 6.8, 4.2]}
          target-position={[0, 1.4, 0]}
          angle={0.42}
          penumbra={0.85}
          intensity={150}
          decay={1.5}
          distance={14}
          color="#b9c6d6"
        />

        <Environment resolution={128} frames={1}>
          <Lightformer form="rect" intensity={1.2} color="#ffb45c" position={[1.8, 2.6, 2]} scale={[1.2, 0.6, 1]} />
          <Lightformer form="rect" intensity={1.5} color="#ff2b1c" position={[0, 5, 2]} scale={[3, 0.3, 1]} />
          <Lightformer form="rect" intensity={0.08} color="#5d7f95" position={[-4, 7, 5]} scale={[6, 4, 1]} />
        </Environment>
        <Street />
        <Walls />
        <Gate phase={phase} onKnock={onKnock} hover={onHover} invite={invite} />
        <Nameplate name={recipient.name} title={recipient.title} />
        <Neon />
        <Sconce />
        <Cables />
        <Props />
        <Rain />
        <Mist />
        <CameraRig phase={phase} offsetX={offsetX} />

        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={1.6} luminanceThreshold={0.7} luminanceSmoothing={0.2} />
          <ChromaticAberration offset={new THREE.Vector2(0.0006, 0.0004)} radialModulation modulationOffset={0.4} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette eskil={false} offset={0.22} darkness={0.85} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(`${PH}/models/metal_trash_can/metal_trash_can.gltf`);
useGLTF.preload(`${PH}/models/wooden_crate_01/wooden_crate_01.gltf`);
