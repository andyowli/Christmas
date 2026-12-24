"use client";

import type { RefObject } from "react";
import { WISH_SLOTS } from "@/lib/treeGeometry";
import type { WishItem } from "@/lib/types";
import type { SpinState } from "./spin";

type Props = {
  wishes: WishItem[];
  morph: number;
  spinRef: RefObject<SpinState>;
  onSelect: (wish: WishItem) => void;
};

export function WishLights({ wishes, morph, spinRef, onSelect }: Props) {
  if (morph < 0.85 || wishes.length === 0) return null;

  return (
    <group>
      {wishes.slice(0, WISH_SLOTS.length).map((wish, index) => {
        const slot = WISH_SLOTS[index];
        const position: [number, number, number] = [
          Math.cos(slot.angle) * slot.radius,
          slot.y,
          Math.sin(slot.angle) * slot.radius,
        ];
        return (
          <mesh
            key={wish.id}
            position={position}
            onClick={(event) => {
              event.stopPropagation();
              if (spinRef.current.moved) return;
              onSelect(wish);
            }}
          >
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshBasicMaterial color={index % 2 === 0 ? "#ffd0c2" : "#9ff6ea"} />
          </mesh>
        );
      })}
    </group>
  );
}
