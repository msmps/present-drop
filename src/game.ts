/**
 * Main game orchestration.
 * Coordinates all game systems and manages the game loop.
 */

import {
  BoxRenderable,
  type CliRenderer,
  FrameBufferRenderable,
  type KeyEvent,
  type OptimizedBuffer,
  RGBA,
  TextRenderable,
} from "@opentui/core";
import { ThreeCliRenderer } from "@opentui/core/3d";
import * as THREE from "three";

import { FRUSTUM_SIZE, POSITIONS, SCORING } from "./config.js";
import { GroundManager } from "./entities/ground.js";
import { ParticleManager } from "./entities/particle.js";
import { PresentManager } from "./entities/present.js";
import { Santa } from "./entities/santa.js";
import { SnowflakeManager } from "./entities/snowflake.js";
import { AudioSystem } from "./systems/audio.js";
import type { ScreenBounds } from "./types.js";

/**
 * Calculates screen boundaries from engine state.
 */
function calculateBounds(engine: ThreeCliRenderer): ScreenBounds {
  const aspectRatio = engine.aspectRatio;
  const width = FRUSTUM_SIZE * aspectRatio;
  return {
    aspectRatio,
    width,
    maxX: width / 2 - POSITIONS.screenEdgePadding,
    leftEdge: -width / 2,
    rightEdge: width / 2,
  };
}

/**
 * Main game class that coordinates all systems.
 */
export class Game {
  private renderer: CliRenderer;
  private engine: ThreeCliRenderer;
  private scene: THREE.Scene;

  private santa: Santa;
  private presents: PresentManager;
  private snowflakes: SnowflakeManager;
  private ground: GroundManager;
  private particles: ParticleManager;
  private audio: AudioSystem;

  private scoreText: TextRenderable;
  private score = 0;

  private constructor(
    renderer: CliRenderer,
    engine: ThreeCliRenderer,
    scene: THREE.Scene,
    santa: Santa,
    presents: PresentManager,
    snowflakes: SnowflakeManager,
    ground: GroundManager,
    particles: ParticleManager,
    audio: AudioSystem,
    scoreText: TextRenderable,
  ) {
    this.renderer = renderer;
    this.engine = engine;
    this.scene = scene;
    this.santa = santa;
    this.presents = presents;
    this.snowflakes = snowflakes;
    this.ground = ground;
    this.particles = particles;
    this.audio = audio;
    this.scoreText = scoreText;
  }

  /**
   * Creates and initializes a new game instance.
   * @param renderer - The CLI renderer to use
   * @returns Initialized Game instance
   */
  static async create(renderer: CliRenderer): Promise<Game> {
    // Start the renderer
    renderer.start();

    const TERM_WIDTH = renderer.terminalWidth;
    const TERM_HEIGHT = renderer.terminalHeight;

    // Create UI container
    const parentContainer = new BoxRenderable(renderer, {
      id: "present-drop-container",
      zIndex: 15,
    });
    renderer.root.add(parentContainer);

    // Create framebuffer for 3D rendering
    const framebufferRenderable = new FrameBufferRenderable(renderer, {
      id: "main",
      width: TERM_WIDTH,
      height: TERM_HEIGHT,
      zIndex: 10,
    });
    renderer.root.add(framebufferRenderable);
    const { frameBuffer } = framebufferRenderable;

    // Initialize 3D engine
    const engine = new ThreeCliRenderer(renderer, {
      width: TERM_WIDTH,
      height: TERM_HEIGHT,
      focalLength: 1,
      backgroundColor: RGBA.fromValues(0, 0, 0, 1.0),
    });
    await engine.init();

    // Create scene and camera
    const scene = new THREE.Scene();
    const aspectRatio = engine.aspectRatio;
    const camera = new THREE.OrthographicCamera(
      (FRUSTUM_SIZE * aspectRatio) / -2,
      (FRUSTUM_SIZE * aspectRatio) / 2,
      FRUSTUM_SIZE / 2,
      FRUSTUM_SIZE / -2,
      0.1,
      1000,
    );
    camera.position.z = 5;
    scene.add(camera);
    engine.setActiveCamera(camera);

    // Create UI elements
    const titleText = new TextRenderable(renderer, {
      id: "title",
      content: "Present Drop!",
      position: "absolute",
      left: 1,
      top: 1,
      fg: "#FF6B6B",
      zIndex: 20,
    });
    parentContainer.add(titleText);

    const scoreText = new TextRenderable(renderer, {
      id: "score",
      content: "Score: 0",
      position: "absolute",
      right: 2,
      top: 1,
      fg: "#00FF00",
      zIndex: 20,
    });
    parentContainer.add(scoreText);

    const instructionsText = new TextRenderable(renderer, {
      id: "instructions",
      content: "Arrow keys: Move | Space: Drop | Q: Quit",
      position: "absolute",
      left: 1,
      top: 2,
      fg: "#AAAAAA",
      zIndex: 20,
    });
    parentContainer.add(instructionsText);

    // Initialize game entities
    const bounds = calculateBounds(engine);

    const [santa, presents, snowflakes, ground, particles] = await Promise.all([
      Santa.create(scene),
      PresentManager.create(scene),
      SnowflakeManager.create(scene),
      GroundManager.create(scene, bounds.width),
      ParticleManager.create(scene),
    ]);

    // Spawn initial snowflakes
    snowflakes.spawnInitial(bounds);

    // Initialize audio
    const audio = new AudioSystem();
    await audio.start();

    // Create game instance
    const game = new Game(
      renderer,
      engine,
      scene,
      santa,
      presents,
      snowflakes,
      ground,
      particles,
      audio,
      scoreText,
    );

    // Set up resize handler
    renderer.on("resize", (newWidth: number, newHeight: number) => {
      frameBuffer.resize(newWidth, newHeight);
      const newAspectRatio = engine.aspectRatio;
      camera.left = (FRUSTUM_SIZE * newAspectRatio) / -2;
      camera.right = (FRUSTUM_SIZE * newAspectRatio) / 2;
      camera.updateProjectionMatrix();
    });

    // Set up frame callback
    renderer.setFrameCallback(async (deltaTime: number) => {
      await game.update(deltaTime, frameBuffer);
    });

    // Set up input handlers
    game.setupInputHandlers();

    return game;
  }

  /**
   * Sets up keyboard input handlers.
   */
  private setupInputHandlers(): void {
    this.renderer.keyInput.on("keypress", (key: KeyEvent) => {
      if (key.name === "left") {
        this.santa.setDirection(-1);
      } else if (key.name === "right") {
        this.santa.setDirection(1);
      } else if (key.name === "space") {
        this.presents.drop(this.santa.x);
      } else if (key.name === "q") {
        this.shutdown();
      } else if (key.ctrl && key.name === "c") {
        this.shutdown();
      }
    });
  }

  /**
   * Main game update loop.
   * @param deltaTime - Time since last frame in milliseconds
   * @param frameBuffer - The framebuffer to render to
   */
  private async update(
    deltaTime: number,
    frameBuffer: OptimizedBuffer,
  ): Promise<void> {
    const bounds = calculateBounds(this.engine);

    // Update all entities
    this.santa.update(deltaTime, bounds);
    this.ground.update(deltaTime, bounds);
    this.snowflakes.update(deltaTime, bounds);
    this.particles.update(deltaTime);

    // Update presents and handle scoring
    const snowmenHit = this.presents.update(
      deltaTime,
      this.ground.getObjects(),
    );

    // Process each hit snowman
    for (const snowman of snowmenHit) {
      // Award points for hitting
      this.score += SCORING.snowmanHit;

      // Damage the snowman and check if destroyed
      const result = this.ground.damageSnowman(snowman);
      if (result.destroyed) {
        // Award bonus points for destruction
        this.score += SCORING.snowmanDestroy;
        // Spawn explosion particles
        this.particles.explode(result.x, result.y);
      }
    }

    // Update score display if any hits occurred
    if (snowmenHit.length > 0) {
      this.scoreText.content = `Score: ${this.score}`;
    }

    // Render the scene
    await this.engine.drawScene(this.scene, frameBuffer, deltaTime);
  }

  /**
   * Gracefully shuts down the game.
   */
  shutdown(): void {
    this.audio.stop();
    this.engine.destroy();
    this.renderer.stop();
    this.renderer.destroy();
    process.exit(0);
  }
}
