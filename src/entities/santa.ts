/**
 * Santa entity management.
 * Handles Santa's movement, animation, and sprite switching between idle/moving states.
 */

import { type SheetSprite, SpriteUtils } from "@opentui/core/3d";
import * as THREE from "three";
import { santaIdlePath, santaMovePath } from "../assets/index.js";
import {
  ANIMATION,
  getScale,
  PHYSICS,
  POSITIONS,
  SPRITE_SCALE,
} from "../config.js";
import type { SantaState, ScreenBounds } from "../types.js";

/** Off-screen Y position to hide inactive sprites */
const OFF_SCREEN_Y = -100;

/**
 * Manages Santa's sprites and state.
 */
export class Santa {
  /** Animated idle sprite (4 frames) */
  readonly idleSprite: SheetSprite;
  /** Single-frame moving sprite */
  readonly moveSprite: THREE.Sprite;
  /** Current state */
  private state: SantaState;

  private constructor(
    idleSprite: SheetSprite,
    moveSprite: THREE.Sprite,
    state: SantaState,
  ) {
    this.idleSprite = idleSprite;
    this.moveSprite = moveSprite;
    this.state = state;
  }

  /**
   * Creates and initializes Santa with loaded sprites.
   * @param scene - The Three.js scene to add sprites to
   * @returns Initialized Santa instance
   */
  static async create(scene: THREE.Scene): Promise<Santa> {
    const scale = getScale(SPRITE_SCALE.santa);

    // Load idle sprite sheet (4 frames)
    const idleSprite = await SpriteUtils.sheetFromFile(santaIdlePath, 4);
    idleSprite.scale.set(scale, scale, scale);
    idleSprite.position.set(0, POSITIONS.santaY, 0);
    scene.add(idleSprite);

    // Load move sprite (single frame) - starts off-screen
    const moveSprite = await SpriteUtils.fromFile(santaMovePath);
    moveSprite.scale.set(scale, scale, scale);
    moveSprite.position.set(0, OFF_SCREEN_Y, 0);
    if (moveSprite.material.map) {
      moveSprite.material.map.wrapS = THREE.RepeatWrapping;
    }
    scene.add(moveSprite);

    const initialState: SantaState = {
      x: 0,
      direction: 0,
      lastMoveTime: 0,
      frameIndex: 0,
      frameTimer: 0,
    };

    return new Santa(idleSprite, moveSprite, initialState);
  }

  /**
   * Current X position in world units.
   */
  get x(): number {
    return this.state.x;
  }

  /**
   * Sets the movement direction and updates last move time.
   * @param direction - The new direction (-1 = left, 1 = right)
   */
  setDirection(direction: -1 | 1): void {
    this.state.direction = direction;
    this.state.lastMoveTime = performance.now();
  }

  /**
   * Checks if Santa is currently moving (based on recent input).
   */
  private isMoving(): boolean {
    return (
      this.state.direction !== 0 &&
      performance.now() - this.state.lastMoveTime < ANIMATION.moveTimeout
    );
  }

  /**
   * Updates Santa's position, animation, and sprite visibility.
   * @param deltaTime - Time since last frame in milliseconds
   * @param bounds - Current screen boundaries
   */
  update(deltaTime: number, bounds: ScreenBounds): void {
    const dt = deltaTime / 1000;
    const isMoving = this.isMoving();

    if (isMoving) {
      // Update position
      this.state.x += this.state.direction * PHYSICS.sledSpeed * dt;
      this.state.x = Math.max(
        -bounds.maxX,
        Math.min(bounds.maxX, this.state.x),
      );

      // Show move sprite, hide idle
      this.moveSprite.position.set(this.state.x, POSITIONS.santaY, 0);
      this.idleSprite.position.set(this.state.x, OFF_SCREEN_Y, 0);

      // Flip sprite based on direction
      const texture = this.moveSprite.material.map;
      if (texture) {
        if (this.state.direction > 0) {
          texture.repeat.x = -1;
          texture.offset.x = 1;
        } else {
          texture.repeat.x = 1;
          texture.offset.x = 0;
        }
      }
    } else {
      // Show idle sprite, hide move
      this.idleSprite.position.set(this.state.x, POSITIONS.santaY, 0);
      this.moveSprite.position.set(this.state.x, OFF_SCREEN_Y, 0);
      this.state.direction = 0;
    }

    // Always animate idle sprite
    this.state.frameTimer += deltaTime;
    if (this.state.frameTimer >= ANIMATION.santaFrameDuration) {
      this.state.frameIndex = (this.state.frameIndex + 1) % 4;
      this.idleSprite.setIndex(this.state.frameIndex);
      this.state.frameTimer -= ANIMATION.santaFrameDuration;
    }
  }
}
