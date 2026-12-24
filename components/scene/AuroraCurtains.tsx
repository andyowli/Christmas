"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";

import * as THREE from "three";
import { auroraFragment, auroraVertex } from "./shaders";

export function AuroraCurtains() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 } },
        vertexShader: auroraVertex,
        fragmentShader: auroraFragment,
      }),
    [],
  );
  const mesh = useRef<THREE.Mesh>(null);
  const materialRef = useRef(material);

  useFrame(({ clock }) => {
    materialRef.current.uniforms.uTime.value = clock.elapsedTime;
    if (mesh.current) {
      mesh.current.position.x = Math.sin(clock.elapsedTime * 0.07) * 0.4;
    }
  });

  return (
    <mesh ref={mesh} position={[1.2, 5.6, -4.4]} material={material}>
      <planeGeometry args={[16, 5.2, 1, 1]} />
    </mesh>
  );
}
