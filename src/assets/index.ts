/**
 * Asset path exports.
 * Centralizes all asset imports for consistent path resolution.
 */

// @ts-expect-error
import giftPath from "./gift.png" with { type: "image/png" };
// @ts-expect-error - Bun specific import for assets
import santaIdlePath from "./santa-idle.png" with { type: "image/png" };
// @ts-expect-error
import santaMovePath from "./santa-move.png" with { type: "image/png" };
// @ts-expect-error
import snowflakePath from "./snowflake.png" with { type: "image/png" };
// @ts-expect-error
import snowmanIdlePath from "./snowman-idle.png" with { type: "image/png" };
// @ts-expect-error
import treePath from "./tree.png" with { type: "image/png" };

export {
  santaIdlePath,
  santaMovePath,
  giftPath,
  snowflakePath,
  treePath,
  snowmanIdlePath,
};
