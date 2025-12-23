/**
 * Ground object management.
 * Handles trees and snowmen that scroll across the bottom of the screen.
 */

import { SpriteUtils } from "@opentui/core/3d";
import * as THREE from "three";
import { snowmanIdlePath, treePath } from "../assets/index.js";
import {
  ANIMATION,
  FRUSTUM_SIZE,
  getScale,
  PHYSICS,
  POOL_SIZES,
  POSITIONS,
  SNOWMAN,
  SPAWNING,
  SPRITE_SCALE,
} from "../config.js";
import type {
  GroundObject,
  ScreenBounds,
  SnowmanObject,
  TreeObject,
} from "../types.js";
import { isSnowman } from "../types.js";

/**
 * Manages ground-level decorations (trees and snowmen).
 */
export class GroundManager {
  private objects: GroundObject[] = [];
  private treeMaterial: THREE.SpriteMaterial;
  private scene: THREE.Scene;
  /** Track recent snowman positions for spacing enforcement */
  private recentSnowmanPositions: number[] = [];
  /** Pending regeneration promises to avoid blocking update loop */
  private pendingRegenerations: Set<number> = new Set();

  private constructor(treeMaterial: THREE.SpriteMaterial, scene: THREE.Scene) {
    this.treeMaterial = treeMaterial;
    this.scene = scene;
  }

  /**
   * Creates and initializes the ground manager.
   * @param scene - The Three.js scene to add sprites to
   * @param screenWidth - Initial screen width in world units
   * @returns Initialized GroundManager instance
   */
  static async create(
    scene: THREE.Scene,
    screenWidth: number,
  ): Promise<GroundManager> {
    // Load tree material (use first frame of sprite sheet)
    const treeSprite = await SpriteUtils.fromFile(treePath);
    const treeMaterial = treeSprite.material;

    // Adjust UV to show only first frame (1/11 of the texture)
    if (treeMaterial.map) {
      treeMaterial.map.repeat.set(1 / 11, 1);
      treeMaterial.map.offset.set(0, 0);
    }

    const manager = new GroundManager(treeMaterial, scene);
    await manager.spawnInitialObjects(screenWidth);

    return manager;
  }

  /**
   * Spawns the initial set of ground objects across the screen.
   * @param screenWidth - Screen width in world units
   */
  private async spawnInitialObjects(screenWidth: number): Promise<void> {
    const numObjects = POOL_SIZES.groundObjects;
    const spacing = (screenWidth + 3) / numObjects;

    const snowmanScale = getScale(SPRITE_SCALE.snowman);
    const treeMinScale = getScale(SPRITE_SCALE.treeMin);
    const treeMaxScale = getScale(SPRITE_SCALE.treeMax);

    // Track snowman positions to prevent overlap
    const snowmanPositions: number[] = [];

    for (let i = 0; i < numObjects; i++) {
      // Randomized X positioning
      const baseX =
        -screenWidth / 2 + i * spacing + (Math.random() - 0.5) * spacing * 0.5;

      // Determine if we should place a snowman (with spacing constraints)
      let canPlaceSnowman = Math.random() < SPAWNING.snowmanChance;
      if (canPlaceSnowman) {
        for (const pos of snowmanPositions) {
          if (Math.abs(baseX - pos) < SPAWNING.minSnowmanSpacing) {
            canPlaceSnowman = false;
            break;
          }
        }
      }

      if (canPlaceSnowman) {
        const snowman = await this.createSnowman(baseX, snowmanScale);
        snowmanPositions.push(baseX);
        this.objects.push(snowman);
      } else {
        const tree = this.createTree(baseX, treeMinScale, treeMaxScale);
        this.objects.push(tree);
      }
    }
  }

  /**
   * Creates a snowman object at the specified position.
   */
  private async createSnowman(
    x: number,
    baseScale: number,
  ): Promise<SnowmanObject> {
    const snowman = await SpriteUtils.sheetFromFile(snowmanIdlePath, 4);
    const scale =
      baseScale *
      (1 -
        SPAWNING.snowmanSizeVariation / 2 +
        Math.random() * SPAWNING.snowmanSizeVariation);
    snowman.scale.set(scale, scale, scale);
    snowman.position.set(x, POSITIONS.groundY + SPAWNING.snowmanYOffset, 0.1);
    this.scene.add(snowman);

    return {
      type: "snowman",
      sprite: snowman,
      frameIndex: Math.floor(Math.random() * 4),
      frameTimer: Math.random() * ANIMATION.snowmanFrameDuration,
      health: SNOWMAN.maxHealth,
    };
  }

  /**
   * Creates a tree object at the specified position.
   */
  private createTree(
    x: number,
    minScale: number,
    maxScale: number,
  ): TreeObject {
    const tree = new THREE.Sprite(this.treeMaterial);
    const size = minScale + Math.random() * (maxScale - minScale);
    tree.scale.set(size, size, size);

    // Position tree so its bottom edge sits at the screen bottom
    const screenBottom = -FRUSTUM_SIZE / 2;
    const treeY = screenBottom + size / 2;
    tree.position.set(x, treeY, 0);
    this.scene.add(tree);

    return {
      type: "tree",
      sprite: tree,
    };
  }

  /**
   * Updates all ground objects (scrolling and animation).
   * @param deltaTime - Time since last frame in milliseconds
   * @param bounds - Current screen boundaries
   */
  update(deltaTime: number, bounds: ScreenBounds): void {
    const dt = deltaTime / 1000;

    // Update recent snowman positions (remove those that went offscreen)
    this.recentSnowmanPositions = this.recentSnowmanPositions.filter(
      (x) => x > bounds.leftEdge - 1,
    );

    for (let i = 0; i < this.objects.length; i++) {
      const obj = this.objects[i];

      // Skip objects being regenerated or undefined
      if (!obj || this.pendingRegenerations.has(i)) {
        continue;
      }

      // Scroll left
      obj.sprite.position.x -= PHYSICS.groundScrollSpeed * dt;

      // Animate snowmen
      if (isSnowman(obj)) {
        obj.frameTimer += deltaTime;
        if (obj.frameTimer >= ANIMATION.snowmanFrameDuration) {
          obj.frameIndex = (obj.frameIndex + 1) % 4;
          obj.sprite.setIndex(obj.frameIndex);
          obj.frameTimer -= ANIMATION.snowmanFrameDuration;
        }
      }

      // Regenerate when off left edge
      if (obj.sprite.position.x < bounds.leftEdge - 0.5) {
        this.regenerateObject(i, bounds);
      }
    }

    // Update tracked snowman positions (scroll them too)
    this.recentSnowmanPositions = this.recentSnowmanPositions.map(
      (x) => x - PHYSICS.groundScrollSpeed * dt,
    );
  }

  /**
   * Regenerates an object at the given index with new random properties.
   * @param index - Index of the object to regenerate
   * @param bounds - Current screen boundaries
   */
  private regenerateObject(index: number, bounds: ScreenBounds): void {
    const oldObj = this.objects[index];
    if (!oldObj) return;

    // Remove the old sprite from scene
    this.scene.remove(oldObj.sprite);

    // Dispose of old sprite resources
    if (isSnowman(oldObj)) {
      oldObj.sprite.material.dispose();
      if (oldObj.sprite.material.map) {
        oldObj.sprite.material.map.dispose();
      }
    }

    // Calculate new position at right edge with some randomization
    const newX = bounds.rightEdge + 0.5 + Math.random() * 0.5;

    // Determine if we can place a snowman (check spacing)
    let canPlaceSnowman = Math.random() < SPAWNING.snowmanChance;
    if (canPlaceSnowman) {
      for (const pos of this.recentSnowmanPositions) {
        if (Math.abs(newX - pos) < SPAWNING.minSnowmanSpacing) {
          canPlaceSnowman = false;
          break;
        }
      }
    }

    const snowmanScale = getScale(SPRITE_SCALE.snowman);
    const treeMinScale = getScale(SPRITE_SCALE.treeMin);
    const treeMaxScale = getScale(SPRITE_SCALE.treeMax);

    if (canPlaceSnowman) {
      // Mark as pending regeneration (async operation)
      this.pendingRegenerations.add(index);
      this.recentSnowmanPositions.push(newX);

      this.createSnowman(newX, snowmanScale).then((snowman) => {
        this.objects[index] = snowman;
        this.pendingRegenerations.delete(index);
      });
    } else {
      // Trees are synchronous, replace immediately
      const tree = this.createTree(newX, treeMinScale, treeMaxScale);
      this.objects[index] = tree;
    }
  }

  /**
   * Returns a readonly view of all ground objects.
   * Used for collision detection.
   */
  getObjects(): readonly GroundObject[] {
    return this.objects;
  }

  /**
   * Damages a snowman and returns whether it was destroyed.
   * @param snowman - The snowman to damage
   * @returns Object with destroyed flag and position if destroyed
   */
  damageSnowman(snowman: SnowmanObject): {
    destroyed: boolean;
    x: number;
    y: number;
  } {
    snowman.health--;

    const position = {
      destroyed: snowman.health <= 0,
      x: snowman.sprite.position.x,
      y: snowman.sprite.position.y,
    };

    if (position.destroyed) {
      this.destroySnowman(snowman);
    }

    return position;
  }

  /**
   * Destroys a snowman and replaces it with a tree.
   * @param snowman - The snowman to destroy
   */
  private destroySnowman(snowman: SnowmanObject): void {
    const index = this.objects.indexOf(snowman);
    if (index === -1) return;

    // Store position before removing
    const x = snowman.sprite.position.x;

    // Remove the snowman sprite from scene
    this.scene.remove(snowman.sprite);
    snowman.sprite.material.dispose();
    if (snowman.sprite.material.map) {
      snowman.sprite.material.map.dispose();
    }

    // Replace with a tree at the same position
    const treeMinScale = getScale(SPRITE_SCALE.treeMin);
    const treeMaxScale = getScale(SPRITE_SCALE.treeMax);
    const tree = this.createTree(x, treeMinScale, treeMaxScale);
    this.objects[index] = tree;
  }
}
