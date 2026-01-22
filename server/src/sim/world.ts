export type TileType = 
  | 'empty' 
  | 'food' 
  | 'poison' 
  | 'wall' 
  | 'home' 
  | 'tree' 
  | 'rock'
  | 'berry_bush'
  | 'crystal'
  | 'iron_ore'
  | 'water'
  | 'farm'
  | 'tower'
  | 'gate'
  | 'storage'
  | 'workshop';

export interface Tile {
  type: TileType;
  x: number;
  y: number;
  ownerId?: string; // For homes/territory
  regrowthTimer?: number; // For food/poison regrowth
}

import { WorldRules, WorldRulesEngine } from './worldRules';

export interface WorldConfig {
  width: number;
  height: number;
  foodRegrowthRate: number;
  poisonSpawnRate: number;
  initialFoodCount: number;
  rulesEngine?: WorldRulesEngine;
}

export class World {
  public grid: Tile[][];
  public config: WorldConfig;
  public buildings: Map<string, { x: number; y: number; type: string; ownerId?: string }>;
  public rulesEngine: WorldRulesEngine;
  private poisonTimers: Map<string, number>; // Track poison lifetimes

  constructor(config: WorldConfig) {
    this.config = config;
    this.grid = [];
    this.buildings = new Map();
    this.rulesEngine = config.rulesEngine || new WorldRulesEngine();
    this.poisonTimers = new Map();
    this.initializeGrid();
    this.spawnInitialResources();
  }

  private initializeGrid(): void {
    for (let y = 0; y < this.config.height; y++) {
      this.grid[y] = [];
      for (let x = 0; x < this.config.width; x++) {
        this.grid[y][x] = { type: 'empty', x, y };
      }
    }
  }

  private spawnInitialResources(): void {
    // Spawn initial food (limited by world rules)
    const maxFood = this.rulesEngine.getRules().maxFoodOnMap;
    const foodToSpawn = Math.min(this.config.initialFoodCount, maxFood);
    
    for (let i = 0; i < foodToSpawn; i++) {
      const x = Math.floor(Math.random() * this.config.width);
      const y = Math.floor(Math.random() * this.config.height);
      if (this.grid[y][x].type === 'empty') {
        this.grid[y][x].type = 'food';
        this.grid[y][x].regrowthTimer = 0;
      }
    }

    // Spawn material resources (varied types)
    const treeCount = Math.floor(this.config.width * this.config.height * 0.06); // 6% trees
    const rockCount = Math.floor(this.config.width * this.config.height * 0.04); // 4% rocks
    const berryBushCount = Math.floor(this.config.width * this.config.height * 0.05); // 5% berry bushes
    const crystalCount = Math.floor(this.config.width * this.config.height * 0.02); // 2% crystals (rare)
    const ironOreCount = Math.floor(this.config.width * this.config.height * 0.03); // 3% iron ore
    const waterCount = Math.floor(this.config.width * this.config.height * 0.04); // 4% water sources

    // Spawn trees
    for (let i = 0; i < treeCount; i++) {
      const x = Math.floor(Math.random() * this.config.width);
      const y = Math.floor(Math.random() * this.config.height);
      if (this.grid[y][x].type === 'empty') {
        this.grid[y][x].type = 'tree';
        const key = `${x},${y}`;
        this.materialResources.set(key, { type: 'tree', amount: 3 + Math.floor(Math.random() * 4) }); // 3-6 wood
      }
    }

    // Spawn rocks
    for (let i = 0; i < rockCount; i++) {
      const x = Math.floor(Math.random() * this.config.width);
      const y = Math.floor(Math.random() * this.config.height);
      if (this.grid[y][x].type === 'empty') {
        this.grid[y][x].type = 'rock';
        const key = `${x},${y}`;
        this.materialResources.set(key, { type: 'rock', amount: 2 + Math.floor(Math.random() * 4) }); // 2-5 stone
      }
    }

    // Spawn berry bushes (food + berries)
    for (let i = 0; i < berryBushCount; i++) {
      const x = Math.floor(Math.random() * this.config.width);
      const y = Math.floor(Math.random() * this.config.height);
      if (this.grid[y][x].type === 'empty') {
        this.grid[y][x].type = 'berry_bush';
        const key = `${x},${y}`;
        this.materialResources.set(key, { 
          type: 'berry_bush', 
          amount: 2 + Math.floor(Math.random() * 3), // 2-4 berries
          regrowthTimer: 0
        });
      }
    }

    // Spawn crystals (rare, valuable)
    for (let i = 0; i < crystalCount; i++) {
      const x = Math.floor(Math.random() * this.config.width);
      const y = Math.floor(Math.random() * this.config.height);
      if (this.grid[y][x].type === 'empty') {
        this.grid[y][x].type = 'crystal';
        const key = `${x},${y}`;
        this.materialResources.set(key, { type: 'crystal', amount: 1 + Math.floor(Math.random() * 2) }); // 1-2 crystals
      }
    }

    // Spawn iron ore
    for (let i = 0; i < ironOreCount; i++) {
      const x = Math.floor(Math.random() * this.config.width);
      const y = Math.floor(Math.random() * this.config.height);
      if (this.grid[y][x].type === 'empty') {
        this.grid[y][x].type = 'iron_ore';
        const key = `${x},${y}`;
        this.materialResources.set(key, { type: 'iron_ore', amount: 1 + Math.floor(Math.random() * 3) }); // 1-3 iron
      }
    }

    // Spawn water sources
    for (let i = 0; i < waterCount; i++) {
      const x = Math.floor(Math.random() * this.config.width);
      const y = Math.floor(Math.random() * this.config.height);
      if (this.grid[y][x].type === 'empty') {
        this.grid[y][x].type = 'water';
        const key = `${x},${y}`;
        this.materialResources.set(key, { 
          type: 'water', 
          amount: 10, // Infinite water (replenishes)
          regrowthTimer: 0
        });
      }
    }
  }

  public getTile(x: number, y: number): Tile | null {
    if (x < 0 || x >= this.config.width || y < 0 || y >= this.config.height) {
      return null;
    }
    return this.grid[y][x];
  }

  public setTile(x: number, y: number, type: TileType, ownerId?: string): boolean {
    const tile = this.getTile(x, y);
    if (!tile || tile.type === 'wall') {
      return false;
    }
    tile.type = type;
    if (ownerId) {
      tile.ownerId = ownerId;
    }
    return true;
  }

  public canMoveTo(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    if (!tile) return false;
    // Can move through: empty, food, poison, resources (but not structures)
    return tile.type !== 'wall' && tile.type !== 'tower' && tile.type !== 'gate';
  }

  /**
   * Mine/harvest material from a tile
   */
  public harvestMaterial(x: number, y: number): { 
    type: 'wood' | 'stone' | 'iron' | 'crystal' | 'berries' | 'water' | null; 
    amount: number;
    foodValue?: number; // For food items
  } {
    const tile = this.getTile(x, y);
    if (!tile) return { type: null, amount: 0 };

    const key = `${x},${y}`;
    const resource = this.materialResources.get(key);

    // Tree -> Wood
    if (tile.type === 'tree' && resource && resource.type === 'tree' && resource.amount > 0) {
      resource.amount--;
      if (resource.amount <= 0) {
        tile.type = 'empty';
        tile.regrowthTimer = 0;
        this.materialResources.delete(key);
      }
      return { type: 'wood', amount: 1 };
    }

    // Rock -> Stone
    if (tile.type === 'rock' && resource && resource.type === 'rock' && resource.amount > 0) {
      resource.amount--;
      if (resource.amount <= 0) {
        tile.type = 'empty';
        this.materialResources.delete(key);
      }
      return { type: 'stone', amount: 1 };
    }

    // Berry Bush -> Berries (food + material)
    if (tile.type === 'berry_bush' && resource && resource.type === 'berry_bush' && resource.amount > 0) {
      resource.amount--;
      if (resource.amount <= 0) {
        // Bush depleted but can regrow
        resource.amount = 0;
        resource.regrowthTimer = 0;
      }
      return { type: 'berries', amount: 1, foodValue: 15 }; // Berries provide food
    }

    // Crystal -> Crystal (rare)
    if (tile.type === 'crystal' && resource && resource.type === 'crystal' && resource.amount > 0) {
      resource.amount--;
      if (resource.amount <= 0) {
        tile.type = 'empty';
        this.materialResources.delete(key);
      }
      return { type: 'crystal', amount: 1 };
    }

    // Iron Ore -> Iron
    if (tile.type === 'iron_ore' && resource && resource.type === 'iron_ore' && resource.amount > 0) {
      resource.amount--;
      if (resource.amount <= 0) {
        tile.type = 'empty';
        this.materialResources.delete(key);
      }
      return { type: 'iron', amount: 1 };
    }

    // Water -> Water (replenishes)
    if (tile.type === 'water' && resource && resource.type === 'water') {
      return { type: 'water', amount: 1 };
    }

    return { type: null, amount: 0 };
  }

  /**
   * Check if tile has harvestable material
   */
  public hasMaterial(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    if (!tile) return false;
    
    const key = `${x},${y}`;
    const resource = this.materialResources.get(key);
    
    const materialTypes = ['tree', 'rock', 'berry_bush', 'crystal', 'iron_ore', 'water'];
    return materialTypes.includes(tile.type) && resource && (resource.amount > 0 || tile.type === 'water');
  }

  public consumeTile(x: number, y: number): TileType | null {
    const tile = this.getTile(x, y);
    if (!tile) return null;
    
    const consumedType = tile.type;
    if (tile.type === 'food' || tile.type === 'poison') {
      tile.type = 'empty';
      tile.regrowthTimer = 0;
      
      // Remove poison timer if it was poison
      if (consumedType === 'poison') {
        const key = `${x},${y}`;
        this.poisonTimers.delete(key);
      }
    }
    return consumedType;
  }

  public build(
    x: number, 
    y: number, 
    type: 'wall' | 'home' | 'tower' | 'gate' | 'storage' | 'workshop' | 'farm', 
    ownerId?: string, 
    materials?: { wood: number; stone: number; iron?: number; crystal?: number }
  ): boolean {
    const tile = this.getTile(x, y);
    if (!tile || tile.type !== 'empty') {
      return false;
    }

    // Check material requirements
    if (materials) {
      if (type === 'wall' && materials.wood < 1) return false;
      if (type === 'home' && (materials.wood < 2 || materials.stone < 1)) return false;
      if (type === 'tower' && (materials.wood < 3 || materials.stone < 2 || (materials.iron || 0) < 1)) return false;
      if (type === 'gate' && (materials.wood < 2 || materials.stone < 1)) return false;
      if (type === 'storage' && (materials.wood < 2 || materials.stone < 1)) return false;
      if (type === 'workshop' && (materials.wood < 3 || materials.stone < 2 || (materials.iron || 0) < 1)) return false;
      if (type === 'farm' && (materials.wood < 1 || materials.stone < 1)) return false;
    }
    
    tile.type = type;
    if (ownerId) {
      tile.ownerId = ownerId;
    }
    
    const key = `${x},${y}`;
    this.buildings.set(key, { x, y, type, ownerId });
    return true;
  }

  /**
   * Find nearby material resources
   */
  public findNearbyMaterial(
    x: number, 
    y: number, 
    range: number = 5, 
    materialType?: 'tree' | 'rock' | 'berry_bush' | 'crystal' | 'iron_ore' | 'water'
  ): { x: number; y: number; type: string } | null {
    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        const checkX = Math.floor(x) + dx;
        const checkY = Math.floor(y) + dy;
        const tile = this.getTile(checkX, checkY);
        
        if (tile) {
          const materialTypes = ['tree', 'rock', 'berry_bush', 'crystal', 'iron_ore', 'water'];
          if (materialTypes.includes(tile.type)) {
            if (!materialType || tile.type === materialType) {
              const key = `${checkX},${checkY}`;
              const resource = this.materialResources.get(key);
              if (resource && (resource.amount > 0 || tile.type === 'water')) {
                return { x: checkX, y: checkY, type: tile.type };
              }
            }
          }
        }
      }
    }
    return null;
  }

  public update(deltaTime: number): void {
    const rules = this.rulesEngine.getRules();
    let currentFoodCount = 0;

    // Count existing food
    for (let y = 0; y < this.config.height; y++) {
      for (let x = 0; x < this.config.width; x++) {
        if (this.grid[y][x].type === 'food') {
          currentFoodCount++;
        }
      }
    }

    // Regrow food (SCARCITY RULE: Limited food, slow regrowth)
    for (let y = 0; y < this.config.height; y++) {
      for (let x = 0; x < this.config.width; x++) {
        const tile = this.grid[y][x];
        if (tile.type === 'empty' && tile.regrowthTimer !== undefined) {
          tile.regrowthTimer += deltaTime;
          
          // Use World Rules Engine helper method
          if (this.rulesEngine.canFoodRegrow(tile.regrowthTimer, currentFoodCount)) {
            tile.type = 'food';
            tile.regrowthTimer = 0;
            currentFoodCount++;
          }
        }
      }
    }

    // Update poison lifetimes (DANGER RULE: Poison despawns after time)
    const poisonKeysToRemove: string[] = [];
    for (const [key, lifetime] of this.poisonTimers.entries()) {
      const [x, y] = key.split(',').map(Number);
      const newLifetime = lifetime - deltaTime;
      
      // Use World Rules Engine helper method
      if (this.rulesEngine.shouldDespawnPoison(newLifetime)) {
        const tile = this.getTile(x, y);
        if (tile && tile.type === 'poison') {
          tile.type = 'empty';
          tile.regrowthTimer = 0;
        }
        poisonKeysToRemove.push(key);
      } else {
        this.poisonTimers.set(key, newLifetime);
      }
    }
    poisonKeysToRemove.forEach(key => this.poisonTimers.delete(key));

    // Spawn poison (DANGER RULE: Random poison spawns)
    if (this.rulesEngine.shouldSpawnPoison(deltaTime)) {
      const x = Math.floor(Math.random() * this.config.width);
      const y = Math.floor(Math.random() * this.config.height);
      const tile = this.getTile(x, y);
      if (tile && tile.type === 'empty') {
        tile.type = 'poison';
        tile.regrowthTimer = 0;
        const key = `${x},${y}`;
        this.poisonTimers.set(key, rules.poisonLifetime);
        
        // Optional: Poison spread to adjacent tiles
        if (this.rulesEngine.shouldPoisonSpread()) {
          const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
          for (const [dx, dy] of directions) {
            const adjX = x + dx;
            const adjY = y + dy;
            const adjTile = this.getTile(adjX, adjY);
            if (adjTile && adjTile.type === 'empty' && Math.random() < 0.3) {
              adjTile.type = 'poison';
              adjTile.regrowthTimer = 0;
              const adjKey = `${adjX},${adjY}`;
              this.poisonTimers.set(adjKey, rules.poisonLifetime);
            }
          }
        }
      }
    }
  }

  public getFoodCount(): number {
    let count = 0;
    for (let y = 0; y < this.config.height; y++) {
      for (let x = 0; x < this.config.width; x++) {
        if (this.grid[y][x].type === 'food') {
          count++;
        }
      }
    }
    return count;
  }

  public getState(): { grid: Tile[][]; buildings: Array<{ x: number; y: number; type: string; ownerId?: string }> } {
    return {
      grid: this.grid,
      buildings: Array.from(this.buildings.values())
    };
  }
}
