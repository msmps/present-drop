/**
 * Snowflake particle system.
 * Manages falling snowflakes with gentle drifting motion.
 */

import { SpriteUtils } from "@opentui/core/3d";
import * as THREE from "three";
import { snowflakePath } from "../assets/index.js";
import {
  FRUSTUM_SIZE,
  getScale,
  PHYSICS,
  POOL_SIZES,
  POSITIONS,
  SPRITE_SCALE,
} from "../config.js";
import type { ScreenBounds, Snowflake } from "../types.js";
import { ObjectPool } from "../utils/object-pool.js";

/**
 * Manages the snowflake particle system.
 */
export class SnowflakeManager {
  private pool: ObjectPool<Snowflake>;

  private constructor(pool: ObjectPool<Snowflake>) {
    this.pool = pool;
  }

  /**
   * Creates and initializes the snowflake manager with a pre-allocated pool.
   * @param scene - The Three.js scene to add sprites to
   * @returns Initialized SnowflakeManager instance
   */
  static async create(scene: THREE.Scene): Promise<SnowflakeManager> {
    // Load snowflake material
    const snowflakeSprite = await SpriteUtils.fromFile(snowflakePath);
    const material = snowflakeSprite.material;

    // Pre-allocate snowflake pool with varied sizes
    const pool = new ObjectPool<Snowflake>();
    const minSize = getScale(SPRITE_SCALE.snowflakeMin);
    const maxSize = getScale(SPRITE_SCALE.snowflakeMax);

    for (let i = 0; i < POOL_SIZES.maxSnowflakes; i++) {
      const sprite = new THREE.Sprite(material);
      const size = minSize + Math.random() * (maxSize - minSize);
      sprite.scale.set(size, size, size);
      sprite.visible = false;
      sprite.renderOrder = -1; // Render behind other sprites
      scene.add(sprite);
      pool.addToPool(sprite);
    }

    return new SnowflakeManager(pool);
  }

  /**
   * Spawns a new snowflake at the top of the screen.
   * @param bounds - Current screen boundaries
   * @param randomY - If true, spawn at random Y position (for initial population)
   * @returns True if a snowflake was spawned
   */
  spawn(bounds: ScreenBounds, randomY = false): boolean {
    const sprite = this.pool.acquire();
    if (!sprite) return false;

    const xRange = bounds.width / 2 + 0.5;
    const x = (Math.random() - 0.5) * 2 * xRange;
    const y = randomY
      ? (Math.random() - 0.5) * FRUSTUM_SIZE
      : FRUSTUM_SIZE / 2 + 0.2;

    sprite.position.set(x, y, POSITIONS.snowflakeZ);

    this.pool.activate({
      sprite,
      velocityY: -(
        PHYSICS.snowSpeedMin +
        Math.random() * (PHYSICS.snowSpeedMax - PHYSICS.snowSpeedMin)
      ),
      velocityX: (Math.random() - 0.5) * 0.2,
      drift: Math.random() * Math.PI * 2,
    });

    return true;
  }

  /**
   * Spawns initial snowflakes distributed across the screen.
   * @param bounds - Current screen boundaries
   */
  spawnInitial(bounds: ScreenBounds): void {
    for (let i = 0; i < POOL_SIZES.maxSnowflakes; i++) {
      this.spawn(bounds, true);
    }
  }

  /**
   * Updates all active snowflakes.
   * @param deltaTime - Time since last frame in milliseconds
   * @param bounds - Current screen boundaries
   */
  update(deltaTime: number, bounds: ScreenBounds): void {
    const dt = deltaTime / 1000;
    const bottomY = -FRUSTUM_SIZE / 2 - 1;

    this.pool.forEachReverse((flake, index) => {
      // Update drift phase
      flake.drift += dt * 2;

      // Apply movement
      flake.sprite.position.y += flake.velocityY * dt;
      flake.sprite.position.x +=
        Math.sin(flake.drift) * 0.1 * dt + flake.velocityX * dt;

      // Recycle when below screen
      if (flake.sprite.position.y < bottomY) {
        this.pool.releaseAt(index);
        this.spawn(bounds);
      }
    });
  }
}
