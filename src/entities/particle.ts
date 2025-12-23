/**
 * Particle system for visual effects.
 * Handles snowman explosion particles.
 */

import { SpriteUtils } from "@opentui/core/3d";
import * as THREE from "three";
import { snowflakePath } from "../assets/index.js";
import { FRUSTUM_SIZE, getScale, PARTICLES } from "../config.js";

/**
 * Individual particle data.
 */
interface Particle {
  sprite: THREE.Sprite;
  velocityX: number;
  velocityY: number;
  lifetime: number;
  maxLifetime: number;
}

/**
 * Manages particle effects for explosions and other visual feedback.
 */
export class ParticleManager {
  private scene: THREE.Scene;
  private particles: Particle[] = [];
  private material: THREE.SpriteMaterial;

  private constructor(scene: THREE.Scene, material: THREE.SpriteMaterial) {
    this.scene = scene;
    this.material = material;
  }

  /**
   * Creates and initializes the particle manager.
   * @param scene - The Three.js scene to add particles to
   * @returns Initialized ParticleManager instance
   */
  static async create(scene: THREE.Scene): Promise<ParticleManager> {
    // Use snowflake sprite as particle (white, fits the snow theme)
    const sprite = await SpriteUtils.fromFile(snowflakePath);
    const material = sprite.material;
    material.transparent = true;

    return new ParticleManager(scene, material);
  }

  /**
   * Spawns an explosion of particles at the given position.
   * @param x - X position of the explosion
   * @param y - Y position of the explosion
   */
  explode(x: number, y: number): void {
    const count = PARTICLES.explosionCount;
    const minSize = getScale(PARTICLES.sizeMin);
    const maxSize = getScale(PARTICLES.sizeMax);

    for (let i = 0; i < count; i++) {
      // Create particle sprite
      const sprite = new THREE.Sprite(this.material.clone());
      const size = minSize + Math.random() * (maxSize - minSize);
      sprite.scale.set(size, size, size);
      sprite.position.set(x, y, 0.2);
      this.scene.add(sprite);

      // Random velocity in all directions (upward bias)
      const angle = Math.random() * Math.PI * 2;
      const speed =
        PARTICLES.velocityMin +
        Math.random() * (PARTICLES.velocityMax - PARTICLES.velocityMin);
      const velocityX = Math.cos(angle) * speed;
      // Bias upward by adding positive velocity
      const velocityY = Math.sin(angle) * speed + speed * 0.5;

      this.particles.push({
        sprite,
        velocityX,
        velocityY,
        lifetime: PARTICLES.lifetime,
        maxLifetime: PARTICLES.lifetime,
      });
    }
  }

  /**
   * Updates all active particles.
   * @param deltaTime - Time since last frame in milliseconds
   */
  update(deltaTime: number): void {
    const dt = deltaTime / 1000;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      if (!particle) continue;

      // Apply physics
      particle.velocityY += PARTICLES.gravity * dt;
      particle.sprite.position.x += particle.velocityX * dt;
      particle.sprite.position.y += particle.velocityY * dt;

      // Update lifetime
      particle.lifetime -= deltaTime;

      // Fade out near end of life
      const lifeRatio = particle.lifetime / particle.maxLifetime;
      if (lifeRatio < PARTICLES.fadeStart) {
        const opacity = lifeRatio / PARTICLES.fadeStart;
        particle.sprite.material.opacity = opacity;
      }

      // Remove dead particles
      if (
        particle.lifetime <= 0 ||
        particle.sprite.position.y < -FRUSTUM_SIZE
      ) {
        this.scene.remove(particle.sprite);
        particle.sprite.material.dispose();
        this.particles.splice(i, 1);
      }
    }
  }
}
