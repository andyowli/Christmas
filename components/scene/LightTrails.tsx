"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { trailFragment, trailVertex } from "./shaders";

type Props = {
  count: number;
  morph: number;
  pixelRatio: number;
};

function buildTrail(count: number, copper: boolean) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const t = i / Math.max(1, count - 1);
    sizes[i] = 0.7 + (i % 5 === 0 ? 0.7 : 0.2);
    if (copper) {
      colors[i * 3] = 1.0;
      colors[i * 3 + 1] = 0.62;
      colors[i * 3 + 2] = 0.46;
    } else {
      colors[i * 3] = 0.38;
      colors[i * 3 + 1] = 0.95;
      colors[i * 3 + 2] = 0.9;
    }
    positions[i * 3 + 1] = 0.55 + t * 4.6;
  }
  return { positions, colors, sizes };
}

export function LightTrails({ count, morph, pixelRatio }: Props) {
  const copper = useMemo(() => buildTrail(count, true), [count]);
  const teal = useMemo(() => buildTrail(Math.floor(count * 0.85), false), [count]);
  const copperRef = useRef<THREE.Points>(null);
  const tealRef = useRef<THREE.Points>(null);
  const copperReflect = useRef<THREE.Points>(null);
  const tealReflect = useRef<THREE.Points>(null);

  const copperMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uPixelRatio: { value: pixelRatio },
          uOpacity: { value: 0 },
        },
        vertexShader: trailVertex,
        fragmentShader: trailFragment,
      }),
    [pixelRatio],
  );
  const tealMat = useMemo(() => copperMat.clone(), [copperMat]);
  const copperReflectMat = useMemo(() => {
    const mat = copperMat.clone();
    mat.uniforms.uOpacity.value = 0;
    return mat;
  }, [copperMat]);
  const tealReflectMat = useMemo(() => copperReflectMat.clone(), [copperReflectMat]);
  const copperMatRef = useRef(copperMat);
  const tealMatRef = useRef(tealMat);
  const copperReflectMatRef = useRef(copperReflectMat);
  const tealReflectMatRef = useRef(tealReflectMat);

  useEffect(() => {
    copperMatRef.current = copperMat;
    tealMatRef.current = tealMat;
    copperReflectMatRef.current = copperReflectMat;
    tealReflectMatRef.current = tealReflectMat;
  }, [copperMat, tealMat, copperReflectMat, tealReflectMat]);

  const copperGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(copper.positions.slice(), 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(copper.colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(copper.sizes, 1));
    return geo;
  }, [copper]);

  const tealGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(teal.positions.slice(), 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(teal.colors, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(teal.sizes, 1));
    return geo;
  }, [teal]);

  const copperReflectGeo = useMemo(() => copperGeo.clone(), [copperGeo]);
  const tealReflectGeo = useMemo(() => tealGeo.clone(), [tealGeo]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const opacity = THREE.MathUtils.smoothstep(morph, 0.55, 1);
    copperMatRef.current.uniforms.uOpacity.value = opacity * 0.9;
    tealMatRef.current.uniforms.uOpacity.value = opacity * 0.75;
    copperReflectMatRef.current.uniforms.uOpacity.value = opacity * 0.22;
    tealReflectMatRef.current.uniforms.uOpacity.value = opacity * 0.18;

    const update = (geo: THREE.BufferGeometry, direction: number, spin: number, reflect: boolean) => {
      const attr = geo.getAttribute("position") as THREE.BufferAttribute;
      const total = attr.count;
      for (let i = 0; i < total; i += 1) {
        const t = i / Math.max(1, total - 1);
        const y = 0.55 + t * 4.6;
        const radius = 2.05 * (1 - t) + 0.22 + Math.sin(t * 10 + time) * 0.04;
        const angle = t * Math.PI * 7.2 * direction + time * spin;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        attr.setXYZ(i, x, reflect ? -y * 0.78 - 0.08 : y, z);
      }
      attr.needsUpdate = true;
    };

    update(copperGeo, 1, 0.55, false);
    update(tealGeo, -1, 0.42, false);
    if (copperReflect.current) update(copperReflect.current.geometry, 1, 0.55, true);
    if (tealReflect.current) update(tealReflect.current.geometry, -1, 0.42, true);

  });

  return (
    <group>
      <points ref={copperRef} geometry={copperGeo} material={copperMat} frustumCulled={false} />
      <points ref={tealRef} geometry={tealGeo} material={tealMat} frustumCulled={false} />
      <points ref={copperReflect} geometry={copperReflectGeo} material={copperReflectMat} frustumCulled={false} />
      <points ref={tealReflect} geometry={tealReflectGeo} material={tealReflectMat} frustumCulled={false} />
    </group>
  );
}
