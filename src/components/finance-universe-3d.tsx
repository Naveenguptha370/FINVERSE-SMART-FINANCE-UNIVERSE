"use client";

import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Sphere, Torus, Stars } from "@react-three/drei";
import type * as THREE from "three";

function FinancialOrbitRing({
  radius,
  color,
  speed,
  tilt,
}: {
  radius: number;
  color: string;
  speed: number;
  tilt: [number, number, number];
}) {
  const ref = React.useRef<THREE.Group>(null);
  useFrame((_state, delta) => {
    if (ref.current) {
      ref.current.rotation.z += delta * speed;
    }
  });
  return (
    <group ref={ref} rotation={tilt}>
      <Torus args={[radius, 0.02, 16, 100]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} transparent opacity={0.7} />
      </Torus>
      <mesh position={[radius, 0, 0]}>
        <sphereGeometry args={[0.12, 24, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function UniverseCore() {
  const coreRef = React.useRef<THREE.Mesh>(null);
  useFrame((_state, delta) => {
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.35;
      coreRef.current.rotation.x += delta * 0.12;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
      <Sphere ref={coreRef} args={[0.72, 48, 48]}>
        <meshStandardMaterial
          color="#0ea5e9"
          emissive="#3b82f6"
          emissiveIntensity={0.75}
          metalness={0.7}
          roughness={0.18}
          wireframe
        />
      </Sphere>
      <Sphere args={[0.45, 32, 32]}>
        <meshStandardMaterial
          color="#8b5cf6"
          emissive="#8b5cf6"
          emissiveIntensity={0.9}
          roughness={0.2}
          metalness={0.8}
        />
      </Sphere>
      <FinancialOrbitRing radius={1.45} color="#06b6d4" speed={0.45} tilt={[1.1, 0.2, 0]} />
      <FinancialOrbitRing radius={1.95} color="#8b5cf6" speed={-0.3} tilt={[0.9, -0.5, 0.3]} />
      <FinancialOrbitRing radius={2.45} color="#10b981" speed={0.22} tilt={[1.35, 0.1, -0.4]} />
    </Float>
  );
}

export function FinanceUniverse3D({
  netWorthLabel,
  className = "h-[280px] w-full",
}: {
  netWorthLabel?: string;
  className?: string;
}) {
  const [hasWebGL, setHasWebGL] = React.useState(true);

  React.useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      if (!gl) setHasWebGL(false);
    } catch {
      setHasWebGL(false);
    }
  }, []);

  if (!hasWebGL) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl border border-border/60 bg-finverse-surface/60 ${className}`}
      >
        <div className="text-center">
          <p className="text-xs text-muted-foreground">3D WebGL unavailable on this device</p>
          {netWorthLabel && <p className="mt-1 gradient-text text-xl font-bold">{netWorthLabel}</p>}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-cyan-500/20 bg-gradient-to-b from-[#04091a] via-[#07112b] to-[#040814] ${className}`}
    >
      <Canvas camera={{ position: [0, 0, 5.2], fov: 42 }}>
        <ambientLight intensity={0.45} />
        <pointLight position={[5, 5, 5]} intensity={1.8} color="#38bdf8" />
        <pointLight position={[-5, -3, -2]} intensity={1.2} color="#8b5cf6" />
        <Stars radius={40} depth={40} count={900} factor={2.5} saturation={0.4} fade speed={0.5} />
        <UniverseCore />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.6} />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/70 via-black/20 to-transparent p-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-widest text-cyan-300/80">
            Interactive 3D Finance Universe
          </p>
          {netWorthLabel && (
            <p className="text-lg font-bold text-white">{netWorthLabel}</p>
          )}
        </div>
        <div className="flex gap-2 text-[10px] text-slate-300">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-cyan-400" /> Liquid
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-violet-400" /> Portfolio
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Goals
          </span>
        </div>
      </div>
    </div>
  );
}
