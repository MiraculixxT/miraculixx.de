const NAMES: Record<string, string> = {
  VAMPIRE: "Vampire", TRAFFIC_LIGHT: "Traffic Lights", TRON: "Snake Path", DISABLED: "Disable Features", MOB_HUNT: "Mob Hunt",
  ITEM_HUNT: "Item Hunt", MIRROR: "Mirror", CHUNK_FLATTENER: "Chunk Flattener", CHUNK_BLOCK_BREAK: "Chunk Breaker", CHUNK_DECAY: "Chunk Decay",
  CHUNK_CLEARER: "Chunk Clearer", ANVIL_CRUSHER: "Anvil Crusher", ITEM_DECAY: "Item Decay", AREA_TIMER: "Area Timer",
  DAMAGE_MULTIPLIER: "Damage Multiplier", FLY: "F.L.Y.", GRAVITY: "Gravity Switch", HP_DRAIN: "Health Drainer",
  STACK_LIMIT: "Onestack (Stack limit)", COLLECT_BATTLE: "Collect Battle", IN_TIME: "InTime", MOB_BLOCKS: "Mob Blocks Randomizer",
  CHECKPOINTS: "Rewind", DIM_SWAP: "Dimension Swap", SNAKE: "Snake", REALISTIC: "Realistic Minecraft", GHOST: "Ghost", BLOCK_ASYNC: "Block Async",
  NO_SAME_ITEM: "No Same Items", LIMITED_SKILLS: "Limited Skills", RUN_RANDOMIZER: "Run Randomizer", DAMAGE_DUELL: "Damage Duell",
  ONE_BIOME: "One Biome World", BOOST_UP: "Boost'em UP", RIGHT_TOOL: "Only Right Tools", SNEAK_SPAWN: "Sneak Spawner", STAY_AWAY: "Stay Awaay",
  RANDOMIZER_BLOCK: "Block Randomizer", RANDOMIZER_ENTITY: "Mob Drop Randomizer", RANDOMIZER_BIOMES: "Biome Randomizer",
  RANDOMIZER_MOBS: "Mob Randomizer", RANDOMIZER_DAMAGE: "Damage Randomizer", RANDOMIZER_CHESTS: "Loot Randomizer", FORCE_COLLECT: "Force Collect",
  NO_DOUBLE_KILL: "No Double Kills", DAMAGER: "Damager", RIVALS_COLLECT: "Collection Rivals", ROCKET: "Rocket Mode", BLOCK_WORLD: "Block World",
  MINEFIELD_WORLD: "Minefield World", BLOCK_WALL: "Block Wall", WORLD_DECAY: "World Decay", LOW_VISION: "Low Vision", CHUNK_SYNC: "Chunk Mirror",
  HIT_ORDER: "Damage Order", TICK_RATE: "Game Speed Shuffler", RHYTHM_CRAFT: "Rhythm Craft", DEATH_HUNT: "Death Hunt", MLG: "MLG", BORDER: "Border",
  CHUNK_RANDOMIZER: "Chunk Enter Randomizer", PARTNER_ITEMS: "Partner Items",
};

export const challengeName = (key: string) => NAMES[key] ?? key.toLowerCase().replace(/(^|_)([a-z])/g, (_, gap, c) => `${gap ? " " : ""}${c.toUpperCase()}`);
