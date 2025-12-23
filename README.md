# Present Drop

> [!WARNING]
> This codebase was almost entirely written by Opus 4.5. I have barely read the code!

A festive terminal game built with [OpenTUI](https://github.com/sst/opentui). Control Santa's sled to drop presents on snowmen targets!

## Features

- Smooth sprite-based graphics rendered in the terminal
- Animated Santa, snowmen, and falling snowflakes
- Physics-based present dropping
- Scrolling ground with randomized trees and snowmen
- Snowman health system - hit them 3 times to destroy!
- Particle explosion effects when snowmen are destroyed
- Optional background music (requires mpv)

## Controls

| Key       | Action                |
| --------- | --------------------- |
| `←` / `→` | Move Santa left/right |
| `Space`   | Drop a present        |
| `Q`       | Quit                  |
| `Ctrl+C`  | Quit                  |

## Prerequisites

- [Bun](https://bun.sh) v1.0 or later
- A terminal with true color support (most modern terminals)
- [mpv](https://mpv.io) for background music

> **Note:** Background music requires [mpv](https://mpv.io) to be installed and available in your PATH. Install via `brew install mpv` (macOS), `apt install mpv` (Ubuntu/Debian), or download from [mpv.io](https://mpv.io/installation/).

## Installation

```bash
# Clone the repository
git clone https://github.com/your-username/present-drop.git
cd present-drop

# Install dependencies
bun install
```

## Running the Game

```bash
bun dev
```

Or run directly:

```bash
bun run src/index.ts
```

## Project Structure

```
src/
├── index.ts          # Entry point
├── game.ts           # Main game orchestration
├── config.ts         # Game constants and configuration
├── types.ts          # TypeScript interfaces and types
├── entities/         # Game entities
│   ├── santa.ts      # Santa movement and animation
│   ├── present.ts    # Present spawning and physics
│   ├── snowflake.ts  # Snowflake particle system
│   ├── ground.ts     # Trees and snowmen management
│   └── particle.ts   # Explosion particle effects
├── systems/          # Game systems
│   └── audio.ts      # Background music playback
├── utils/            # Utilities
│   └── object-pool.ts # Generic object pooling
└── assets/           # Sprites and audio
```

## Architecture

The game follows a component-based architecture:

- **Config** (`config.ts`): All tunable constants in one place
- **Types** (`types.ts`): Discriminated unions for type-safe entity handling
- **Entities**: Self-contained classes managing their own sprites and logic
- **Systems**: Cross-cutting concerns like audio
- **Object Pools**: Efficient sprite reuse to avoid garbage collection

### Key Design Decisions

1. **No global mutable state**: All state is encapsulated in the `Game` class
2. **Discriminated unions**: `GroundObject = TreeObject | SnowmanObject` for type safety
3. **Object pooling**: Presents and snowflakes are recycled, not created/destroyed
4. **Async initialization**: All sprite loading happens during `Game.create()`

## Configuration

All game parameters can be adjusted in `src/config.ts`:

```typescript
// Physics
PHYSICS.sledSpeed; // Santa's movement speed
PHYSICS.gravity; // Present fall acceleration
PHYSICS.groundScrollSpeed; // Speed of scrolling ground objects

// Visuals
SPRITE_SCALE.santa; // Santa size (% of screen height)
POOL_SIZES.maxPresents; // Maximum simultaneous presents
PARTICLES.explosionCount; // Particles per snowman explosion

// Gameplay
SCORING.snowmanHit; // Points per snowman hit
SCORING.snowmanDestroy; // Bonus points for destroying a snowman
SPAWNING.snowmanChance; // Probability of snowman vs tree (0-1)
SNOWMAN.maxHealth; // Hits required to destroy a snowman
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT

## Credits

Built with [OpenTUI](https://github.com/sst/opentui) and [Three.js](https://threejs.org/).

Sprites from [Save the Christmas](https://brunormcl.itch.io/save-the-christmas) by brunormcl.
