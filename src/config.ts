/**
 * Game configuration constants.
 * All tunable values are centralized here for easy adjustment.
 */

/** Base unit for the orthographic camera frustum */
export const FRUSTUM_SIZE = 3;

/**
 * Physics configuration
 */
export const PHYSICS = {
  /** Horizontal movement speed of Santa's sled (world units/second) */
  sledSpeed: 2.5,
  /** Downward acceleration for falling presents (world units/second^2) */
  gravity: -4.0,
  /** Speed at which ground objects scroll left (world units/second) */
  groundScrollSpeed: 0.5,
  /** Minimum falling speed for snowflakes (world units/second) */
  snowSpeedMin: 0.2,
  /** Maximum falling speed for snowflakes (world units/second) */
  snowSpeedMax: 0.4,
} as const;

/**
 * Sprite scale values as percentage of frustum height.
 * This ensures consistent sizing across different terminal dimensions.
 */
export const SPRITE_SCALE = {
  /** Santa sprite (~28% of screen height) */
  santa: 0.28,
  /** Present/gift sprite (~12% of screen height) */
  present: 0.12,
  /** Minimum snowflake size (~8% of screen height) */
  snowflakeMin: 0.08,
  /** Maximum snowflake size (~12% of screen height) */
  snowflakeMax: 0.12,
  /** Snowman sprite (~32% of screen height) */
  snowman: 0.32,
  /** Minimum tree size (~28% of screen height) */
  treeMin: 0.28,
  /** Maximum tree size (~38% of screen height) */
  treeMax: 0.38,
} as const;

/**
 * Animation timing configuration (in milliseconds)
 */
export const ANIMATION = {
  /** Duration of each Santa idle animation frame */
  santaFrameDuration: 150,
  /** Duration of each snowman animation frame */
  snowmanFrameDuration: 200,
  /** Time after last keypress before Santa returns to idle (ms) */
  moveTimeout: 120,
} as const;

/**
 * Object pool limits
 */
export const POOL_SIZES = {
  /** Maximum number of presents that can exist simultaneously */
  maxPresents: 50,
  /** Maximum number of snowflakes on screen */
  maxSnowflakes: 15,
  /** Number of ground objects (trees + snowmen) */
  groundObjects: 12,
} as const;

/**
 * Positioning constants (in world units relative to FRUSTUM_SIZE)
 */
export const POSITIONS = {
  /** Y position of Santa (near top of screen) */
  santaY: FRUSTUM_SIZE / 2 - 0.4,
  /** Y position of ground level */
  groundY: -FRUSTUM_SIZE / 2 + 0.3,
  /** Vertical offset when dropping a present from Santa */
  presentDropOffsetY: 0.4,
  /** Z position for presents (behind ground objects) */
  presentZ: -0.2,
  /** Z position for snowflakes (behind everything) */
  snowflakeZ: -0.5,
  /** Horizontal padding from screen edge for Santa movement */
  screenEdgePadding: 0.4,
} as const;

/**
 * Collision detection thresholds
 */
export const COLLISION = {
  /** Horizontal distance threshold for present-snowman collision */
  presentSnowmanDistance: 0.5,
  /** Vertical range for collision detection at ground level */
  groundCollisionRange: 0.3,
  /** Height above ground where collision detection starts */
  groundTopOffset: 0.4,
} as const;

/**
 * Spawning configuration
 */
export const SPAWNING = {
  /** Probability of spawning a snowman vs tree (0-1) */
  snowmanChance: 0.55,
  /** Minimum distance between snowmen to prevent overlap */
  minSnowmanSpacing: 0.8,
  /** Size variation range for snowmen (0.9 to 1.1 of base scale) */
  snowmanSizeVariation: 0.2,
  /** Vertical offset for snowman positioning above ground */
  snowmanYOffset: 0.15,
} as const;

/**
 * Scoring values
 */
export const SCORING = {
  /** Points awarded for hitting a snowman with a present */
  snowmanHit: 10,
  /** Bonus points for destroying a snowman */
  snowmanDestroy: 50,
} as const;

/**
 * Snowman health configuration
 */
export const SNOWMAN = {
  /** Number of hits a snowman can take before being destroyed */
  maxHealth: 3,
} as const;

/**
 * Particle effect configuration
 */
export const PARTICLES = {
  /** Number of particles spawned when a snowman explodes */
  explosionCount: 12,
  /** Minimum particle size (% of frustum) */
  sizeMin: 0.04,
  /** Maximum particle size (% of frustum) */
  sizeMax: 0.08,
  /** Minimum initial velocity (world units/second) */
  velocityMin: 1.5,
  /** Maximum initial velocity (world units/second) */
  velocityMax: 3.0,
  /** Gravity applied to particles (world units/second^2) */
  gravity: -5.0,
  /** How long particles live (milliseconds) */
  lifetime: 1500,
  /** Particle fade start (% of lifetime remaining) */
  fadeStart: 0.4,
} as const;

/**
 * Converts a percentage of frustum height to world units.
 * @param percent - Scale as decimal (e.g., 0.28 for 28%)
 * @returns Size in world units
 */
export function getScale(percent: number): number {
  return FRUSTUM_SIZE * percent;
}
