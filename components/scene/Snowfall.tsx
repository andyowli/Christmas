"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export function Snowfall({ count }: { count: number }) {
  const points = useRef<THREE.Points>(null);
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const seed = i + 1;
      const rand = (n: number) => {
        const x = Math.sin(seed * n) * 43758.5453;
        return x - Math.floor(x);
      };
      positions[i * 3] = (rand(1.7) - 0.5) * 18;
      positions[i * 3 + 1] = rand(2.9) * 9;
      positions[i * 3 + 2] = (rand(4.1) - 0.5) * 10;
      speeds[i] = 0.25 + rand(6.3) * 0.45;
    }
    return { positions, speeds };
  }, [count]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [positions]);

  useFrame((_, delta) => {
    const attr = geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < count; i += 1) {
      let y = attr.getY(i) - speeds[i] * delta;
      if (y < -0.4) y = 8.6;
      attr.setY(i, y);
      attr.setX(i, attr.getX(i) + Math.sin(y + i) * delta * 0.08);
    }
    attr.needsUpdate = true;
    if (points.current) points.current.rotation.y += delta * 0.01;
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        color="#d7f6ff"
        size={0.045}
        transparent
        opacity={0.7}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
