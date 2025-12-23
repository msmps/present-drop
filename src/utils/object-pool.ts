/**
 * Generic object pool for efficient sprite reuse.
 * Eliminates garbage collection overhead by recycling objects.
 *
 * @template TData - The data type associated with each active object
 */
import type * as THREE from "three";

export class ObjectPool<TData extends { sprite: THREE.Sprite }> {
  /** Available sprites ready for reuse */
  private pool: THREE.Sprite[] = [];
  /** Currently active objects with their associated data */
  private active: TData[] = [];

  /**
   * Adds a sprite to the available pool.
   * Call this during initialization to pre-populate the pool.
   * @param sprite - The sprite to add to the pool
   */
  addToPool(sprite: THREE.Sprite): void {
    sprite.visible = false;
    this.pool.push(sprite);
  }

  /**
   * Acquires a sprite from the pool.
   * @returns A sprite if available, or null if the pool is empty
   */
  acquire(): THREE.Sprite | null {
    const sprite = this.pool.pop();
    if (!sprite) return null;
    sprite.visible = true;
    return sprite;
  }

  /**
   * Activates a sprite with associated data.
   * The sprite should have been acquired via `acquire()` first.
   * @param data - The data object containing the sprite and additional state
   */
  activate(data: TData): void {
    this.active.push(data);
  }

  /**
   * Releases an object back to the pool.
   * @param index - The index in the active array to release
   */
  releaseAt(index: number): void {
    const item = this.active[index];
    if (!item) return;

    item.sprite.visible = false;
    this.pool.push(item.sprite);
    this.active.splice(index, 1);
  }

  /**
   * Iterates over active objects in reverse order (safe for removal during iteration).
   * @param callback - Function called for each active object with its index
   */
  forEachReverse(callback: (data: TData, index: number) => void): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const item = this.active[i];
      if (item) {
        callback(item, i);
      }
    }
  }
}
