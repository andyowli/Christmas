"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { photoSlotsFor } from "@/lib/treeGeometry";
import type { PhotoItem } from "@/lib/types";
import type { SpinState } from "./spin";

type Props = {
  photos: PhotoItem[];
  visible: number;
  flyProgress: number;
  compact: boolean;
  spinRef: RefObject<SpinState>;
  onPhotoSelect: (photo: PhotoItem) => void;
};

function PhotoCard({
  photo,
  index,
  slot,
  visible,
  flyProgress,
  spinRef,
  onPhotoSelect,
}: {
  photo: PhotoItem;
  index: number;
  slot: { y: number; radius: number; angle: number; width: number; height: number };
  visible: number;
  flyProgress: number;
  spinRef: RefObject<SpinState>;
  onPhotoSelect: (photo: PhotoItem) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(photo.src, (loaded) => {
      if (cancelled) {
        loaded.dispose();
        return;
      }
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = 4;
      setTexture(loaded);
    });
    return () => {
      cancelled = true;
      setTexture((current) => {
        current?.dispose();
        return null;
      });
    };
  }, [photo.src]);

  useFrame(({ camera }) => {
    if (!group.current) return;
    const local = THREE.MathUtils.clamp((flyProgress - index * 0.07) / 0.42, 0, 1);
    const ease = local * local * (3 - 2 * local);
    const show = ease * visible;
    const target = new THREE.Vector3(
      Math.cos(slot.angle) * slot.radius,
      slot.y,
      Math.sin(slot.angle) * slot.radius,
    );
    const start = new THREE.Vector3(
      Math.cos(slot.angle + 1.4) * (6.5 + index * 0.25),
      slot.y + 2.8,
      Math.sin(slot.angle - 0.6) * 7.2,
    );
    group.current.position.lerpVectors(start, target, show);
    group.current.scale.setScalar(0.15 + show * 0.85);
    group.current.visible = show > 0.03 && Boolean(texture);
    group.current.lookAt(camera.position);
  });

  if (!texture) return null;

  const openIfTap = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    if (spinRef.current.moved) return;
    onPhotoSelect(photo);
  };

  return (
    <group ref={group}>
      <mesh position={[0, 0, -0.01]} onPointerUp={openIfTap}>
        <planeGeometry args={[slot.width + 0.08, slot.height + 0.08]} />
        <meshBasicMaterial color="#d7fbff" transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, 0, -0.015]} onPointerUp={openIfTap}>
        <planeGeometry args={[slot.width + 0.14, slot.height + 0.14]} />
        <meshBasicMaterial color="#f0a48c" transparent opacity={0.55} />
      </mesh>
      <mesh
        onPointerUp={openIfTap}
        userData={{ photoId: photo.id }}
      >
        <planeGeometry args={[slot.width, slot.height]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh position={[0, slot.height * 0.5 + 0.16, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.28, 6]} />
        <meshBasicMaterial color="#9be7ff" transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

export function PhotoCards({ photos, visible, flyProgress, compact, spinRef, onPhotoSelect }: Props) {
  const shown = useMemo(() => photos.slice(0, 8), [photos]);
  const slots = useMemo(() => photoSlotsFor(shown.length, compact), [shown.length, compact]);

  return (
    <group>
      {shown.map((photo, index) => (
        <PhotoCard
          key={photo.id}
          photo={photo}
          index={index}
          slot={slots[index]}
          visible={visible}
          flyProgress={flyProgress}
          spinRef={spinRef}
          onPhotoSelect={onPhotoSelect}
        />
      ))}
    </group>
  );
}
