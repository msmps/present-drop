#!/usr/bin/env bun

/**
 * Present Drop - A festive terminal game built with OpenTUI.
 *
 * Control Santa's sled to drop presents on snowmen targets.
 *
 * Controls:
 *   Arrow keys: Move left/right
 *   Space: Drop present
 *   Q / Ctrl+C: Quit
 */

import { createCliRenderer } from "@opentui/core";
import { Game } from "./game.js";

/**
 * Entry point - initializes the renderer and starts the game.
 */
async function main(): Promise<void> {
  const renderer = await createCliRenderer({
    exitOnCtrlC: false,
    targetFps: 60,
  });

  const game = await Game.create(renderer);

  // Handle graceful shutdown signals
  process.on("SIGINT", () => game.shutdown());
  process.on("SIGTERM", () => game.shutdown());
}

main();
