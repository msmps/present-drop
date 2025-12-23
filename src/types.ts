/**
 * Type definitions for the Present Drop game.
 * Uses discriminated unions for type-safe entity handling.
 */

import type { SheetSprite } from "@opentui/core/3d";
import type * as THREE from "three";

/**
 * A falling present dropped by Santa.
 */
export interface Present {
  /** The Three.js sprite representing this present */
  sprite: THREE.Sprite;
  /** Current vertical velocity (negative = falling) */
  velocityY: number;
}

/**
 * A falling snowflake particle.
 */
export interface Snowflake {
  /** The Three.js sprite representing this snowflake */
  sprite: THREE.Sprite;
  /** Vertical velocity (always negative) */
  velocityY: number;
  /** Horizontal drift velocity */
  velocityX: number;
  /** Phase offset for sinusoidal horizontal movement */
  drift: number;
}

/**
 * A decorative tree in the background.
 * Trees are purely visual and don't interact with presents.
 */
export interface TreeObject {
  type: "tree";
  sprite: THREE.Sprite;
}

/**
 * An animated snowman target.
 * Snowmen can be hit by presents for points.
 */
export interface SnowmanObject {
  type: "snowman";
  sprite: SheetSprite;
  /** Current animation frame (0-3) */
  frameIndex: number;
  /** Time accumulator for animation timing (ms) */
  frameTimer: number;
  /** Remaining health (destroyed at 0) */
  health: number;
}

/**
 * A ground-level object (either a tree or snowman).
 * Uses discriminated union for type-safe handling.
 */
export type GroundObject = TreeObject | SnowmanObject;

/**
 * Type guard to check if a ground object is a snowman.
 * @param obj - The ground object to check
 * @returns True if the object is a snowman
 */
export function isSnowman(obj: GroundObject): obj is SnowmanObject {
  return obj.type === "snowman";
}

/**
 * Direction of horizontal movement.
 */
type MoveDirection = -1 | 0 | 1;

/**
 * Santa's current movement and animation state.
 */
export interface SantaState {
  /** Current X position in world units */
  x: number;
  /** Current movement direction (-1 = left, 0 = idle, 1 = right) */
  direction: MoveDirection;
  /** Timestamp of last movement input */
  lastMoveTime: number;
  /** Current idle animation frame (0-3) */
  frameIndex: number;
  /** Time accumulator for idle animation (ms) */
  frameTimer: number;
}

/**
 * Screen boundary information.
 */
export interface ScreenBounds {
  /** Maximum X position Santa can move to */
  maxX: number;
  /** Left edge of the visible area */
  leftEdge: number;
  /** Right edge of the visible area */
  rightEdge: number;
  /** Current aspect ratio */
  aspectRatio: number;
  /** Screen width in world units */
  width: number;
}
