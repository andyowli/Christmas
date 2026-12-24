export type SpinState = {
  yaw: number;
  velocity: number;
  dragging: boolean;
  moved: boolean;
  lastX: number;
  startX: number;
  startY: number;
  lastMoveAt: number;
  pointerId: number | null;
};

export function createSpinState(): SpinState {
  return {
    yaw: 0,
    velocity: 0,
    dragging: false,
    moved: false,
    lastX: 0,
    startX: 0,
    startY: 0,
    lastMoveAt: 0,
    pointerId: null,
  };
}

export const DRAG_THRESHOLD_PX = 8;
export const IDLE_SPIN_SPEED = 0.12;
export const DRAG_RADIANS_PER_PX = 0.0068;
