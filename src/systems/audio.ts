/**
 * Audio system for background music playback.
 * Uses mpv as an external player (optional dependency).
 */

import { dirname, resolve } from "node:path";
import { type Subprocess, spawn, which } from "bun";

/** Path to the background music file */
const MUSIC_PATH = resolve(
  dirname(import.meta.path),
  "../assets/background-music.mp3",
);

/**
 * Manages background music playback using mpv.
 */
export class AudioSystem {
  private musicProcess: Subprocess | null = null;

  /**
   * Starts playing background music on loop.
   * Silently fails if mpv is not installed or the music file doesn't exist.
   */
  async start(): Promise<void> {
    // Check if mpv is installed
    const mpvPath = which("mpv");
    if (!mpvPath) return;

    // Check if music file exists
    const file = Bun.file(MUSIC_PATH);
    if (!(await file.exists())) return;

    try {
      this.musicProcess = spawn({
        cmd: [
          "mpv",
          "--no-video",
          "--loop",
          "--really-quiet",
          "--volume=50",
          MUSIC_PATH,
        ],
        stdout: "ignore",
        stderr: "ignore",
      });
    } catch {
      // Silently ignore if mpv fails to start
    }
  }

  /**
   * Stops the background music.
   */
  stop(): void {
    if (this.musicProcess) {
      this.musicProcess.kill();
      this.musicProcess = null;
    }
  }
}
