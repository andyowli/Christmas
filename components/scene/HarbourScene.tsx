"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import type { DisplayMode, PhotoItem, WishItem } from "@/lib/types";
import { AuroraCurtains } from "./AuroraCurtains";
import { LightTrails } from "./LightTrails";
import { ParticleTree } from "./ParticleTree";
import { PhotoCards } from "./PhotoCards";
import { Snowfall } from "./Snowfall";
import {
  DRAG_RADIANS_PER_PX,
  DRAG_THRESHOLD_PX,
  IDLE_SPIN_SPEED,
  createSpinState,
  type SpinState,
} from "./spin";
import { WishLights } from "./WishLights";

type SceneProps = {
  mode: DisplayMode;
  photos: PhotoItem[];
  wishes: WishItem[];
  introKey: number;
  skipIntro: boolean;
  compact: boolean;
  onIntroPhase: (phase: "cloud" | "tree" | "photos" | "ready") => void;
  onWishSelect: (wish: WishItem) => void;
  onPhotoSelect: (photo: PhotoItem) => void;
};

function CameraRig({ compact }: { compact: boolean }) {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime;
    const radius = compact ? 13.8 : 11.4;
    camera.position.x = Math.sin(t * 0.07) * (compact ? 0.55 : 1.05);
    camera.position.y = (compact ? 2.85 : 2.42) + Math.sin(t * 0.11) * 0.1;
    camera.position.z = radius + Math.cos(t * 0.05) * 0.28;
    camera.lookAt(0, compact ? 2.15 : 2.22, 0);
  });
  return null;
}

function WaterGlow() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
      <circleGeometry args={[3.4, 48]} />
      <meshBasicMaterial color="#7fe7ef" transparent opacity={0.08} depthWrite={false} />
    </mesh>
  );
}

function RotatingTree({ spinRef, children }: { spinRef: RefObject<SpinState>; children: ReactNode }) {
  const group = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const spin = spinRef.current;
    if (!spin.dragging) {
      spin.yaw += delta * IDLE_SPIN_SPEED;
      if (performance.now() - spin.lastMoveAt > 80) {
        spin.velocity *= Math.pow(0.08, delta);
      }
      spin.yaw += spin.velocity;
      if (Math.abs(spin.velocity) < 0.0004) spin.velocity = 0;
    }
    if (group.current) group.current.rotation.y = spin.yaw;
  });

  return <group ref={group}>{children}</group>;
}

function SceneContent({
  mode,
  photos,
  wishes,
  introKey,
  skipIntro,
  compact,
  spinRef,
  onIntroPhase,
  onWishSelect,
  onPhotoSelect,
}: SceneProps & { spinRef: RefObject<SpinState> }) {
  const { gl } = useThree();
  const pixelRatio = Math.min(gl.getPixelRatio(), compact ? 1.4 : 1.75);
  const started = useRef<number | null>(null);
  const lastPhase = useRef<string>("");
  const [morph, setMorph] = useState(skipIntro ? 1 : 0);
  const [flyProgress, setFlyProgress] = useState(skipIntro && mode === "photo" ? 1 : 0);
  const [photoVisible, setPhotoVisible] = useState(mode === "photo" ? 1 : 0);
  const photoVisibleRef = useRef(photoVisible);

  const counts = useMemo(
    () => ({
      particles: compact ? 4200 : 9800,
      trails: compact ? 220 : 420,
      snow: compact ? 180 : 360,
    }),
    [compact],
  );

  useFrame(({ clock }, delta) => {
    if (started.current === null) started.current = clock.elapsedTime;
    const elapsed = skipIntro ? 99 : clock.elapsedTime - started.current;
    const nextMorph = skipIntro ? 1 : THREE.MathUtils.clamp((elapsed - 1.1) / 3.4, 0, 1);
    const nextFly = skipIntro ? 1 : THREE.MathUtils.clamp((elapsed - 4.8) / 2.4, 0, 1);
    setMorph((current) => (Math.abs(current - nextMorph) > 0.002 ? nextMorph : current));
    setFlyProgress((current) => (Math.abs(current - nextFly) > 0.002 ? nextFly : current));

    const targetVisible = mode === "photo" ? 1 : 0;
    const blended = THREE.MathUtils.damp(photoVisibleRef.current, targetVisible, 4.2, delta);
    if (Math.abs(blended - photoVisibleRef.current) > 0.001) {
      photoVisibleRef.current = blended;
      setPhotoVisible(blended);
    }

    const phase =
      elapsed < 1.1 ? "cloud" : elapsed < 4.6 ? "tree" : mode === "photo" && elapsed < 7.4 ? "photos" : "ready";
    if (phase !== lastPhase.current) {
      lastPhase.current = phase;
      onIntroPhase(phase);
    }
  });

  return (
    <>
      <CameraRig compact={compact} />
      <AuroraCurtains />
      <Snowfall count={counts.snow} />
      <group key={introKey} position={[0, compact ? -0.92 : -1.08, 0]} scale={compact ? 0.82 : 0.94}>
        <RotatingTree spinRef={spinRef}>
          <ParticleTree count={counts.particles} morph={morph} pixelRatio={pixelRatio} />
          <LightTrails count={counts.trails} morph={morph} pixelRatio={pixelRatio} />
          <PhotoCards
            photos={photos}
            visible={photoVisible}
            flyProgress={flyProgress}
            compact={compact}
            spinRef={spinRef}
            onPhotoSelect={onPhotoSelect}
          />
          <WishLights wishes={wishes} morph={morph} spinRef={spinRef} onSelect={onWishSelect} />
        </RotatingTree>
        <WaterGlow />
      </group>
    </>
  );
}

export function HarbourScene(props: SceneProps) {
  const spinRef = useRef<SpinState>(createSpinState());

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const spin = spinRef.current;
    spin.dragging = true;
    spin.moved = false;
    spin.velocity = 0;
    spin.startX = event.clientX;
    spin.startY = event.clientY;
    spin.lastX = event.clientX;
    spin.lastMoveAt = performance.now();
    spin.pointerId = event.pointerId;
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const spin = spinRef.current;
    if (!spin.dragging || spin.pointerId !== event.pointerId) return;
    const dx = event.clientX - spin.lastX;
    const distance = Math.hypot(event.clientX - spin.startX, event.clientY - spin.startY);
    if (distance > DRAG_THRESHOLD_PX) {
      spin.moved = true;
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }
    spin.yaw += dx * DRAG_RADIANS_PER_PX;
    spin.velocity = dx * DRAG_RADIANS_PER_PX;
    spin.lastX = event.clientX;
    spin.lastMoveAt = performance.now();
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const spin = spinRef.current;
    if (spin.pointerId !== event.pointerId) return;
    spin.dragging = false;
    spin.pointerId = null;
    if (performance.now() - spin.lastMoveAt > 90) spin.velocity = 0;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div
      className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
      onPointerDownCapture={onPointerDown}
      onPointerMoveCapture={onPointerMove}
      onPointerUpCapture={endDrag}
      onPointerCancelCapture={endDrag}
      onLostPointerCapture={endDrag}
    >
      <Canvas
        dpr={[1, props.compact ? 1.4 : 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [0, 2.5, 11.4], fov: props.compact ? 52 : 42, near: 0.1, far: 80 }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
        style={{ background: "transparent" }}
      >
        <SceneContent {...props} spinRef={spinRef} />
      </Canvas>
    </div>
  );
}
