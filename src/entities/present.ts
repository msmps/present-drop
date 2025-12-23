/**
 * Present entity management.
 * Handles present spawning, physics, and collision detection.
 */

import { SpriteUtils } from "@opentui/core/3d";
import * as THREE from "three";
import { giftPath } from "../assets/index.js";
import {
  COLLISION,
  FRUSTUM_SIZE,
  getScale,
  PHYSICS,
  POOL_SIZES,
  POSITIONS,
  SPRITE_SCALE,
} from "../config.js";
import type { GroundObject, Present, SnowmanObject } from "../types.js";
import { isSnowman } from "../types.js";
import { ObjectPool } from "../utils/object-pool.js";

/**
 * Manages the present object pool and physics.
 */
export class PresentManager {
  private pool: ObjectPool<Present>;

  private constructor(pool: ObjectPool<Present>) {
    this.pool = pool;
  }

  /**
   * Creates and initializes the present manager with a pre-allocated pool.
   * @param scene - The Three.js scene to add sprites to
   * @returns Initialized PresentManager instance
   */
  static async create(scene: THREE.Scene): Promise<PresentManager> {
    // Load gift material
    const giftSprite = await SpriteUtils.fromFile(giftPath);
    const material = giftSprite.material;

    // Pre-allocate present pool
    const pool = new ObjectPool<Present>();
    const scale = getScale(SPRITE_SCALE.present);

    for (let i = 0; i < POOL_SIZES.maxPresents; i++) {
      const sprite = new THREE.Sprite(material);
      sprite.scale.set(scale, scale, scale);
      sprite.visible = false;
      scene.add(sprite);
      pool.addToPool(sprite);
    }

    return new PresentManager(pool);
  }

  /**
   * Drops a new present from Santa's position.
   * @param santaX - Santa's current X position
   * @returns True if a present was dropped, false if pool is empty
   */
  drop(santaX: number): boolean {
    const sprite = this.pool.acquire();
    if (!sprite) return false;

    sprite.position.set(
      santaX,
      POSITIONS.santaY - POSITIONS.presentDropOffsetY,
      POSITIONS.presentZ,
    );

    this.pool.activate({
      sprite,
      velocityY: 0,
    });

    return true;
  }

  /**
   * Updates all active presents (physics and collision detection).
   * @param deltaTime - Time since last frame in milliseconds
   * @param groundObjects - Array of ground objects to check collisions against
   * @returns Array of snowmen that were hit this frame
   */
  update(
    deltaTime: number,
    groundObjects: readonly GroundObject[],
  ): SnowmanObject[] {
    const dt = deltaTime / 1000;
    const groundTop = POSITIONS.groundY + COLLISION.groundTopOffset;
    const snowmenHit: SnowmanObject[] = [];

    this.pool.forEachReverse((present, index) => {
      // Apply gravity
      present.velocityY += PHYSICS.gravity * dt;
      present.sprite.position.y += present.velocityY * dt;

      // Check collision with snowmen when at ground level
      const y = present.sprite.position.y;
      if (y <= groundTop && y > groundTop - COLLISION.groundCollisionRange) {
        for (const obj of groundObjects) {
          if (isSnowman(obj)) {
            const dx = Math.abs(
              present.sprite.position.x - obj.sprite.position.x,
            );
            if (dx < COLLISION.presentSnowmanDistance) {
              // Hit a snowman!
              snowmenHit.push(obj);
              this.pool.releaseAt(index);
              return; // Continue to next present
            }
          }
        }
      }

      // Remove if below screen
      if (y < -FRUSTUM_SIZE) {
        this.pool.releaseAt(index);
      }
    });

    return snowmenHit;
  }
}
