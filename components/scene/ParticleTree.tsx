"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { buildTreeParticles } from "@/lib/treeGeometry";
import { particleFragment, particleVertex } from "./shaders";

type Props = {
  count: number;
  morph: number;
  pixelRatio: number;
};

function makeMaterial(reflect: boolean, pixelRatio: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uReflect: { value: reflect ? 1 : 0 },
      uOpacity: { value: reflect ? 0.42 : 1 },
    },
    vertexShader: particleVertex,
    fragmentShader: particleFragment,
  });
}

export function ParticleTree({ count, morph, pixelRatio }: Props) {
  const buffers = useMemo(() => buildTreeParticles(count), [count]);
  const treeMat = useMemo(() => makeMaterial(false, pixelRatio), [pixelRatio]);
  const reflectMat = useMemo(() => makeMaterial(true, pixelRatio), [pixelRatio]);
  const treeMatRef = useRef(treeMat);
  const reflectMatRef = useRef(reflectMat);

  useEffect(() => {
    treeMatRef.current = treeMat;
    reflectMatRef.current = reflectMat;
  }, [treeMat, reflectMat]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(buffers.tree, 3));
    geo.setAttribute("aTree", new THREE.BufferAttribute(buffers.tree, 3));
    geo.setAttribute("aScatter", new THREE.BufferAttribute(buffers.scatter, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(buffers.color, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(buffers.size, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(buffers.phase, 1));
    return geo;
  }, [buffers]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    treeMatRef.current.uniforms.uTime.value = t;
    treeMatRef.current.uniforms.uMorph.value = morph;
    reflectMatRef.current.uniforms.uTime.value = t;
    reflectMatRef.current.uniforms.uMorph.value = morph;
  });

  return (
    <group>
      <points geometry={geometry} material={treeMat} frustumCulled={false} />
      <points geometry={geometry} material={reflectMat} frustumCulled={false} />
    </group>
  );
}
