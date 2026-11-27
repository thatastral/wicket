"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { SpotLight } from "@react-three/drei";
import { Bloom, ChromaticAberration, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Model, usePuffTexture, useTiled } from "../shared";

/**
 * The Keeper's office. A tall, green-dark room; one hanging lamp over a desk buried in
 * paper; a cold shaft from a high window; the Keeper himself, never more than a
 * silhouette with a glint in his spectacles.
 */
export type KeeperMood = "idle" | "listening" | "reading" | "asking" | "stamping" | "pleased" | "sorry";
export type OfficeShot = "arrive" | "seat" | "lean" | "challenge" | "desk";


// ---------------------------------------------------------------------------------------

function Room() {
  const plaster = useTiled("plaster", [3, 2]);
  const floor = useTiled("floor", [3, 3]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[9, 9]} />
        <meshStandardMaterial {...floor} color="#6b5a49" roughness={0.75} />
      </mesh>
      {/* back wall, tall, the colour of old ledgers */}
      <mesh position={[0, 3, -2.4]} receiveShadow>
        <planeGeometry args={[9, 6]} />
        <meshStandardMaterial {...plaster} color="#3f5246" roughness={1} />
      </mesh>
      {[-3.6, 3.6].map((x) => (
        <mesh key={x} position={[x, 3, 1]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2} receiveShadow>
          <planeGeometry args={[8, 6]} />
          <meshStandardMaterial {...plaster} color="#2f3e35" roughness={1} />
        </mesh>
      ))}
      {/* a high window in the left wall: only its shaft of light is seen */}
      <mesh position={[-3.58, 3.6, -0.6]} rotation-y={Math.PI / 2}>
        <planeGeometry args={[1.1, 1.6]} />
        <meshBasicMaterial color={new THREE.Color("#9fd1b8").multiplyScalar(1.3)} toneMapped={false} />
      </mesh>
      {/* wainscot rail */}
      <mesh position={[0, 1.05, -2.38]}>
        <boxGeometry args={[9, 0.06, 0.04]} />
        <meshStandardMaterial color="#1f1a14" roughness={0.6} />
      </mesh>
    </group>
  );
}

function Furniture() {
  return (
    <>
      <Model asset="vintage_cabinet_01" position={[-1.9, 0, -2.05]} rotation-y={0.04} />
      <Model asset="wooden_bookshelf_worn" position={[2.05, 0, -2.1]} rotation-y={-0.05} />
      <Model asset="drawer_cabinet" position={[3.05, 0, -1.2]} rotation-y={-Math.PI / 2 + 0.2} />
      <Model asset="vintage_telephone_wall_clock" position={[0.75, 1.95, -2.32]} />
    </>
  );
}

// ---------------------------------------------------------------------------------------
// The desk and its paper

function PaperStack({ position, n, rot = 0, tilt = 0.05 }: { position: [number, number, number]; n: number; rot?: number; tilt?: number }) {
  const sheets = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => ({
        y: i * 0.012,
        r: rot + (Math.random() - 0.5) * tilt,
        x: (Math.random() - 0.5) * 0.02,
        z: (Math.random() - 0.5) * 0.02,
        c: ["#e9dfc8", "#ddd2b8", "#efe6d2", "#d5c7a6", "#c9b996"][i % 5],
      })),
    [n, rot, tilt],
  );
  return (
    <group position={position}>
      {sheets.map((s, i) => (
        <mesh key={i} position={[s.x, s.y + 0.006, s.z]} rotation-y={s.r} castShadow receiveShadow>
          <boxGeometry args={[0.3, 0.011, 0.4]} />
          <meshStandardMaterial color={s.c} roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

function Desk() {
  const wood = useTiled("desk", [2, 1]);
  const top = 0.78;
  return (
    <group>
      <mesh position={[0, top - 0.03, -0.15]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.06, 1.05]} />
        <meshStandardMaterial {...wood} color="#6a3f2a" roughness={0.55} />
      </mesh>
      {/* green leather blotter */}
      <mesh position={[0, top + 0.002, -0.08]} receiveShadow>
        <boxGeometry args={[0.9, 0.004, 0.55]} />
        <meshStandardMaterial color="#1f3a2c" roughness={0.8} />
      </mesh>
      {/* modesty panel and pedestals, facing the visitor */}
      <mesh position={[0, top / 2 - 0.03, 0.34]} castShadow receiveShadow>
        <boxGeometry args={[2.04, top - 0.06, 0.04]} />
        <meshStandardMaterial {...wood} color="#4f2e1f" roughness={0.6} />
      </mesh>
      {[-0.82, 0.82].map((x) => (
        <group key={x}>
          <mesh position={[x, top / 2 - 0.03, -0.15]} castShadow>
            <boxGeometry args={[0.42, top - 0.06, 0.98]} />
            <meshStandardMaterial {...wood} color="#55321f" roughness={0.6} />
          </mesh>
          {[0.18, 0.42, 0.62].map((y) => (
            <mesh key={y} position={[x, y, 0.36]}>
              <boxGeometry args={[0.1, 0.018, 0.02]} />
              <meshStandardMaterial color="#a5803e" metalness={1} roughness={0.35} />
            </mesh>
          ))}
        </group>
      ))}

      {/* towers of paper: the job, made visible */}
      <PaperStack position={[-0.78, top, -0.35]} n={38} rot={0.1} />
      <PaperStack position={[-0.72, top, 0.05]} n={14} rot={-0.2} tilt={0.2} />
      <PaperStack position={[0.8, top, -0.4]} n={52} rot={-0.06} />
      <PaperStack position={[0.62, top + 0.62, -0.44]} n={8} rot={0.3} tilt={0.3} />
      <PaperStack position={[0.58, top, 0.02]} n={6} rot={0.4} tilt={0.3} />

      <Model asset="office_notepads" position={[-0.32, top, 0.12]} rotation-y={0.25} keep={/yellow_pad|note_stack/} />
      <Model asset="binder_notebook" position={[0.05, top + 0.004, -0.12]} rotation-y={Math.PI + 0.08} keep={/^binder_notebook$/} />
      <Model asset="vintage_stapler" position={[0.42, top, 0.16]} rotation-y={-0.6} />
      <Model asset="cigarette_pack" position={[-0.45, top, -0.42]} rotation-y={0.5} />
      <Model asset="vintage_lighter" position={[-0.38, top, -0.33]} rotation-x={-Math.PI / 2} />
      <Model asset="vintage_pocket_watch" position={[0.28, top + 0.004, 0.2]} rotation-x={-Math.PI / 2} rotation-z={0.5} />

      {/* ashtray with a cigarette left burning */}
      <mesh position={[-0.55, top + 0.012, -0.15]} castShadow>
        <cylinderGeometry args={[0.07, 0.06, 0.024, 24]} />
        <meshStandardMaterial color="#2a2c2b" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[-0.52, top + 0.03, -0.15]} rotation-z={Math.PI / 2 - 0.15}>
        <cylinderGeometry args={[0.004, 0.004, 0.07, 8]} />
        <meshStandardMaterial color="#efe9dc" />
      </mesh>
      <mesh position={[-0.485, top + 0.034, -0.15]}>
        <sphereGeometry args={[0.005, 8, 8]} />
        <meshBasicMaterial color={new THREE.Color(4, 1.4, 0.4)} toneMapped={false} />
      </mesh>
      <Smoke origin={[-0.485, top + 0.04, -0.15]} />
    </group>
  );
}

function Smoke({ origin }: { origin: [number, number, number] }) {
  const tex = usePuffTexture();
  const group = useRef<THREE.Group>(null);
  const puffs = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ t: i / 16, sway: Math.random() * Math.PI * 2 })), []);
  useFrame(({ clock }, dt) => {
    group.current?.children.forEach((c, i) => {
      const p = puffs[i];
      p.t = (p.t + dt * 0.09) % 1;
      const s = 0.03 + p.t * 0.32;
      c.position.set(origin[0] + Math.sin(clock.elapsedTime * 0.7 + p.sway) * p.t * 0.12, origin[1] + p.t * 1.2, origin[2] + Math.cos(p.sway + clock.elapsedTime * 0.4) * p.t * 0.08);
      c.scale.set(s, s * 1.4, 1);
      ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = Math.sin(p.t * Math.PI) * 0.16;
    });
  });
  return (
    <group ref={group}>
      {puffs.map((_, i) => (
        <sprite key={i}>
          <spriteMaterial map={tex} color="#c9c2b4" transparent depthWrite={false} opacity={0} />
        </sprite>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------------------
// The rubber stamp: raised, held, brought down

function Stamp({ slam }: { slam: number }) {
  const g = useRef<THREE.Group>(null);
  const t0 = useRef<number | null>(null);
  const { camera } = useThree();
  useEffect(() => {
    if (slam > 0) t0.current = performance.now();
  }, [slam]);
  useFrame(() => {
    const s = g.current;
    if (!s) return;
    let y = 0;
    if (t0.current !== null) {
      const k = (performance.now() - t0.current) / 1000;
      // up (anticipation) 0–0.45s, hang, down hard at 0.62s, settle
      if (k < 0.45) y = Math.sin((k / 0.45) * Math.PI * 0.5) * 0.32;
      else if (k < 0.62) y = 0.32;
      else if (k < 0.7) y = 0.32 * (1 - (k - 0.62) / 0.08);
      else if (k < 1.4) y = 0;
      else if (k < 1.9) y = ((k - 1.4) / 0.5) * 0.04;
      else y = 0.04;
      // the thunk shakes the picture once
      if (k > 0.7 && k < 0.82) camera.position.y -= (0.82 - k) * 0.09;
    }
    s.position.y = 0.78 + y;
  });
  return (
    <group ref={g} position={[0.32, 0.78, -0.32]}>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.11, 0.035, 0.07]} />
        <meshStandardMaterial color="#a5803e" metalness={1} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.024, 0.1, 16]} />
        <meshStandardMaterial color="#3b2214" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.16, 0]} castShadow>
        <sphereGeometry args={[0.036, 20, 16]} />
        <meshStandardMaterial color="#3b2214" roughness={0.45} />
      </mesh>
      {/* oxblood rubber */}
      <mesh position={[0, 0.0, 0]}>
        <boxGeometry args={[0.1, 0.006, 0.06]} />
        <meshStandardMaterial color="#5a1712" roughness={0.9} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------------------
// The Keeper. A silhouette with a bowler hat, round spectacles that catch the lamp,
// and a habit of leaning in when something interests him.

function Keeper({ mood }: { mood: KeeperMood }) {
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const glint = useRef<THREE.MeshBasicMaterial>(null);
  const glint2 = useRef<THREE.MeshBasicMaterial>(null);
  // Unlit: he is a shape cut out of the light, not a lit object.
  const ink = useMemo(() => new THREE.MeshBasicMaterial({ color: "#000000", fog: false }), []);
  const cloth = useMemo(() => new THREE.MeshStandardMaterial({ color: "#121416", roughness: 0.9 }), []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const lean = { idle: 0, listening: 0.12, reading: 0.26, asking: 0.2, stamping: 0.16, pleased: -0.06, sorry: 0.04 }[mood];
    const nod = { idle: 0.05, listening: 0.0, reading: 0.42, asking: -0.06, stamping: 0.3, pleased: -0.12, sorry: 0.2 }[mood];
    const turn = mood === "listening" ? Math.sin(t * 0.5) * 0.12 : mood === "idle" ? Math.sin(t * 0.23) * 0.2 : 0;
    if (body.current) {
      body.current.rotation.x = THREE.MathUtils.damp(body.current.rotation.x, lean, 3, dt);
      body.current.scale.y = 1 + Math.sin(t * 1.4) * 0.006; // breathing
    }
    if (head.current) {
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, nod, 3.5, dt);
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, turn, 2, dt);
    }
    // spectacles catch the lamp when he looks up at you
    if (glint.current) {
      const up = Math.max(0, 0.2 - (head.current?.rotation.x ?? 0)) * 5;
      glint.current.color.setRGB(6 * up, 5.4 * up, 4.2 * up);
      glint2.current?.color.setRGB(4 * up, 3.6 * up, 2.8 * up);
    }
  });

  return (
    <group position={[0, 0, -0.98]}>
      {/* chair back, high and winged */}
      <mesh position={[0, 0.82, -0.3]} material={cloth} castShadow>
        <boxGeometry args={[0.7, 0.7, 0.1]} />
      </mesh>
      <group ref={body} position={[0, 0.52, 0]}>
        {/* one tailored coat shape: sloped shoulders flowing into a broad chest */}
        <mesh position={[0, 0.4, 0]} material={ink} castShadow scale={[1, 1, 0.55]}>
          <cylinderGeometry args={[0.2, 0.31, 0.64, 32]} />
        </mesh>
        <mesh position={[0, 0.7, 0]} material={ink} castShadow scale={[2.05, 0.62, 0.95]}>
          <sphereGeometry args={[0.14, 32, 20]} />
        </mesh>
        {/* upturned collar */}
        <mesh position={[0, 0.82, 0.01]} material={ink}>
          <cylinderGeometry args={[0.1, 0.15, 0.12, 20, 1, true]} />
        </mesh>
        {/* forearms down to the desk */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.27, 0.36, 0.26]} rotation-x={1.05} rotation-z={side * -0.25} material={ink} castShadow>
            <capsuleGeometry args={[0.06, 0.34, 6, 12]} />
          </mesh>
        ))}
        <group ref={head} position={[0, 0.98, 0.02]}>
          <mesh position={[0, -0.1, 0]} material={ink}>
            <cylinderGeometry args={[0.055, 0.06, 0.1, 12]} />
          </mesh>
          <mesh material={ink} castShadow scale={[0.88, 1.1, 0.95]}>
            <sphereGeometry args={[0.135, 28, 22]} />
          </mesh>
          {[-0.12, 0.12].map((x) => (
            <mesh key={x} position={[x, -0.01, 0]} material={ink} scale={[0.4, 1, 0.7]}>
              <sphereGeometry args={[0.045, 10, 8]} />
            </mesh>
          ))}
          {/* a nose of some consequence */}
          <mesh position={[0, -0.025, 0.135]} rotation-x={0.4} material={ink}>
            <coneGeometry args={[0.03, 0.09, 10]} />
          </mesh>
          {/* bowler hat */}
          <mesh position={[0, 0.105, 0]} material={ink} castShadow>
            <cylinderGeometry args={[0.215, 0.215, 0.01, 40]} />
          </mesh>
          <mesh position={[0, 0.125, 0]} material={ink}>
            <cylinderGeometry args={[0.13, 0.133, 0.045, 32]} />
          </mesh>
          <mesh position={[0, 0.148, 0]} material={ink} castShadow scale={[1, 0.82, 1]}>
            <sphereGeometry args={[0.13, 32, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          {/* round spectacles: thin brass rims, and a glint when he looks up at you */}
          {[-0.05, 0.05].map((x) => (
            <group key={x} position={[x, 0.005, 0.128]}>
              <mesh>
                <torusGeometry args={[0.027, 0.0025, 8, 28]} />
                <meshStandardMaterial color="#6b5428" metalness={1} roughness={0.3} fog={false} />
              </mesh>
              <mesh position={[-0.012, 0.012, 0.004]}>
                <sphereGeometry args={[0.0045, 10, 8]} />
                <meshBasicMaterial ref={x < 0 ? glint : glint2} color="#000" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      {/* gloved hands on the blotter: black leather that catches the lamp */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.2, 0.8, 0.62]} rotation-y={side * 0.35} scale={[1.05, 0.42, 1.5]} castShadow>
          <sphereGeometry args={[0.055, 18, 14]} />
          <meshStandardMaterial color="#0b0908" roughness={0.32} metalness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------------------
// Light

function Lights({ lampBoost }: { lampBoost: number }) {
  const lamp = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.78, -0.25);
    return o;
  }, []);
  const shaftTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0.05, 1.55, -2.38);
    return o;
  }, []);
  useFrame(({ clock }) => {
    if (lamp.current) {
      const t = clock.elapsedTime;
      lamp.current.intensity = (34 + Math.sin(t * 47) * 0.4 + (Math.random() < 0.003 ? -10 : 0)) * lampBoost;
    }
  });
  return (
    <>
      <primitive object={target} />
      <primitive object={shaftTarget} />
      <hemisphereLight args={["#24392f", "#0a0806", 0.25]} />
      {/* the hanging lamp over the desk */}
      <group position={[0, 3.55, -0.3]}>
        <Model asset="hanging_industrial_lamp" />
      </group>
      <SpotLight
        ref={lamp}
        position={[0, 2.25, -0.3]}
        target={target}
        angle={0.62}
        penumbra={0.55}
        distance={5}
        decay={1.4}
        color="#ffc27a"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        attenuation={2.6}
        anglePower={6}
        opacity={0.07}
        volumetric
      />
      <mesh position={[0, 2.22, -0.3]}>
        <sphereGeometry args={[0.04, 16, 12]} />
        <meshBasicMaterial color={new THREE.Color(6, 4.6, 3)} toneMapped={false} />
      </mesh>
      {/* cold shaft from the high window */}
      <SpotLight
        position={[-3.4, 3.7, -0.6]}
        target={shaftTarget}
        angle={0.16}
        penumbra={0.45}
        distance={9}
        decay={1.1}
        intensity={60}
        color="#8fd3b4"
        attenuation={7}
        anglePower={6}
        opacity={0.06}
        volumetric
      />
      {/* rim from behind, so the Keeper reads as a shape */}
      <pointLight position={[0.6, 2.2, -2.1]} color="#8fc0a8" intensity={9} distance={3.2} decay={1.6} />
      <pointLight position={[-0.7, 1.6, -2.1]} color="#5f8f7a" intensity={4} distance={2.6} decay={1.6} />
      {/* a whisper of fill on the visitor's side of the desk */}
      <pointLight position={[0, 1.0, 1.8]} color="#3a3530" intensity={0.6} distance={2.4} />
    </>
  );
}

// ---------------------------------------------------------------------------------------

const SHOTS: Record<OfficeShot, { pos: [number, number, number]; look: [number, number, number]; fov: number }> = {
  arrive: { pos: [-0.2, 1.5, 4.4], look: [0, 1.05, -0.6], fov: 38 },
  // Look targets sit low so the Keeper lands in the top half, above the paper on the desk.
  seat: { pos: [0, 1.3, 2.5], look: [0, 0.98, -0.6], fov: 38 },
  lean: { pos: [0.05, 1.28, 2.2], look: [0, 1.0, -0.7], fov: 36 },
  challenge: { pos: [0.1, 1.3, 1.95], look: [0, 1.08, -0.95], fov: 34 },
  desk: { pos: [0.1, 1.55, 1.25], look: [0.25, 0.78, -0.3], fov: 34 },
};

function CameraRig({ shot }: { shot: OfficeShot }) {
  const { camera, pointer } = useThree();
  const look = useMemo(() => new THREE.Vector3(...SHOTS.arrive.look), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }, dt) => {
    const s = SHOTS[shot];
    const t = clock.elapsedTime;
    const lambda = shot === "desk" ? 3 : 1.8;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, s.pos[0] + pointer.x * 0.12 + Math.sin(t * 0.37) * 0.015, lambda, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, s.pos[1] + pointer.y * 0.05 + Math.sin(t * 0.53) * 0.01, lambda, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, s.pos[2], lambda, dt);
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = THREE.MathUtils.damp(cam.fov, s.fov, lambda, dt);
    cam.updateProjectionMatrix();
    look.lerp(tmp.set(...s.look), 1 - Math.exp(-dt * lambda));
    camera.lookAt(look);
  });
  return null;
}

export function OfficeScene({
  mood,
  shot,
  slam,
  lampBoost = 1,
}: {
  mood: KeeperMood;
  shot: OfficeShot;
  slam: number;
  lampBoost?: number;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      camera={{ position: SHOTS.arrive.pos, fov: 36, near: 0.05, far: 30 }}
      onCreated={({ scene }) => {
        scene.background = new THREE.Color("#050706");
        scene.fog = new THREE.FogExp2("#08100c", 0.07);
      }}
    >
      <Suspense fallback={null}>
        <Lights lampBoost={lampBoost} />
        <Room />
        <Furniture />
        <Desk />
        <Stamp slam={slam} />
        <Keeper mood={mood} />
        <CameraRig shot={shot} />
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={1.2} luminanceThreshold={0.75} luminanceSmoothing={0.25} />
          <ChromaticAberration offset={new THREE.Vector2(0.0005, 0.0003)} radialModulation modulationOffset={0.45} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          <Vignette eskil={false} offset={0.2} darkness={0.9} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
