import { Agent } from '../../types';

export interface RendererConfig {
  tileSize: number;
  width: number;
  height: number;
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: RendererConfig;
  private cameraX: number = 0;
  private cameraY: number = 0;
  private zoom: number = 1;

  constructor(canvas: HTMLCanvasElement, config: RendererConfig) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not get 2d context from canvas');
    }
    this.ctx = context;
    this.config = config;
    this.setupCanvas();
  }

  private setupCanvas(): void {
    this.canvas.width = this.config.width;
    this.canvas.height = this.config.height;
    this.ctx.imageSmoothingEnabled = false;
  }

  public setCamera(x: number, y: number): void {
    this.cameraX = x;
    this.cameraY = y;
  }

  public setZoom(zoom: number): void {
    this.zoom = Math.max(0.5, Math.min(3, zoom));
  }

  public getCameraX(): number {
    return this.cameraX;
  }

  public getCameraY(): number {
    return this.cameraY;
  }

  public getZoom(): number {
    return this.zoom;
  }

  public clear(): void {
    this.ctx.fillStyle = '#0a0a0a';
    this.ctx.fillRect(0, 0, this.config.width, this.config.height);
  }

  public renderWorld(
    grid: Array<Array<{ type: string; x: number; y: number }>>,
    worldWidth: number,
    worldHeight: number
  ): void {
    const tileSize = this.config.tileSize * this.zoom;
    const startX = Math.max(0, Math.floor(-this.cameraX / tileSize));
    const endX = Math.min(worldWidth, Math.ceil((this.config.width - this.cameraX) / tileSize));
    const startY = Math.max(0, Math.floor(-this.cameraY / tileSize));
    const endY = Math.min(worldHeight, Math.ceil((this.config.height - this.cameraY) / tileSize));

    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        if (grid[y] && grid[y][x]) {
          const tile = grid[y][x];
          const screenX = x * tileSize + this.cameraX;
          const screenY = y * tileSize + this.cameraY;

          // Draw tile based on type
          switch (tile.type) {
            case 'food':
              this.ctx.fillStyle = '#4ade80';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Draw food icon (small circle)
              this.ctx.fillStyle = '#22c55e';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize / 2, screenY + tileSize / 2, tileSize * 0.2, 0, Math.PI * 2);
              this.ctx.fill();
              break;
            case 'poison':
              this.ctx.fillStyle = '#f87171';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Draw poison icon (X mark)
              this.ctx.strokeStyle = '#dc2626';
              this.ctx.lineWidth = 2;
              this.ctx.beginPath();
              this.ctx.moveTo(screenX + tileSize * 0.2, screenY + tileSize * 0.2);
              this.ctx.lineTo(screenX + tileSize * 0.8, screenY + tileSize * 0.8);
              this.ctx.moveTo(screenX + tileSize * 0.8, screenY + tileSize * 0.2);
              this.ctx.lineTo(screenX + tileSize * 0.2, screenY + tileSize * 0.8);
              this.ctx.stroke();
              break;
            case 'tree':
              // Tree - brown trunk, green top
              this.ctx.fillStyle = '#166534'; // Dark green ground
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Trunk
              this.ctx.fillStyle = '#92400e';
              this.ctx.fillRect(screenX + tileSize * 0.4, screenY + tileSize * 0.6, tileSize * 0.2, tileSize * 0.4);
              // Leaves
              this.ctx.fillStyle = '#16a34a';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize / 2, screenY + tileSize * 0.4, tileSize * 0.3, 0, Math.PI * 2);
              this.ctx.fill();
              break;
            case 'rock':
              // Rock - gray stone
              this.ctx.fillStyle = '#1f2937';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Rock shape
              this.ctx.fillStyle = '#4b5563';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize / 2, screenY + tileSize / 2, tileSize * 0.35, 0, Math.PI * 2);
              this.ctx.fill();
              // Highlight
              this.ctx.fillStyle = '#6b7280';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize * 0.4, screenY + tileSize * 0.4, tileSize * 0.15, 0, Math.PI * 2);
              this.ctx.fill();
              break;
            case 'wall':
              this.ctx.fillStyle = '#64748b';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Wall pattern
              this.ctx.strokeStyle = '#475569';
              this.ctx.lineWidth = 1;
              this.ctx.strokeRect(screenX + 1, screenY + 1, tileSize - 2, tileSize - 2);
              break;
            case 'berry_bush':
              // Berry bush - green with red berries
              this.ctx.fillStyle = '#166534';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Bush shape
              this.ctx.fillStyle = '#16a34a';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize / 2, screenY + tileSize * 0.6, tileSize * 0.35, 0, Math.PI * 2);
              this.ctx.fill();
              // Berries
              this.ctx.fillStyle = '#dc2626';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize * 0.4, screenY + tileSize * 0.5, tileSize * 0.1, 0, Math.PI * 2);
              this.ctx.arc(screenX + tileSize * 0.6, screenY + tileSize * 0.5, tileSize * 0.1, 0, Math.PI * 2);
              this.ctx.arc(screenX + tileSize * 0.5, screenY + tileSize * 0.6, tileSize * 0.1, 0, Math.PI * 2);
              this.ctx.fill();
              break;
            case 'crystal':
              // Crystal - bright blue/purple
              this.ctx.fillStyle = '#1e1b4b';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Crystal shape (diamond)
              this.ctx.fillStyle = '#6366f1';
              this.ctx.beginPath();
              this.ctx.moveTo(screenX + tileSize / 2, screenY + tileSize * 0.2);
              this.ctx.lineTo(screenX + tileSize * 0.3, screenY + tileSize / 2);
              this.ctx.lineTo(screenX + tileSize / 2, screenY + tileSize * 0.8);
              this.ctx.lineTo(screenX + tileSize * 0.7, screenY + tileSize / 2);
              this.ctx.closePath();
              this.ctx.fill();
              // Highlight
              this.ctx.fillStyle = '#a5b4fc';
              this.ctx.beginPath();
              this.ctx.moveTo(screenX + tileSize / 2, screenY + tileSize * 0.3);
              this.ctx.lineTo(screenX + tileSize * 0.4, screenY + tileSize / 2);
              this.ctx.lineTo(screenX + tileSize / 2, screenY + tileSize * 0.7);
              this.ctx.lineTo(screenX + tileSize * 0.6, screenY + tileSize / 2);
              this.ctx.closePath();
              this.ctx.fill();
              break;
            case 'iron_ore':
              // Iron ore - dark gray/red
              this.ctx.fillStyle = '#1f2937';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Ore chunks
              this.ctx.fillStyle = '#7f1d1d';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize * 0.3, screenY + tileSize * 0.4, tileSize * 0.15, 0, Math.PI * 2);
              this.ctx.arc(screenX + tileSize * 0.7, screenY + tileSize * 0.6, tileSize * 0.15, 0, Math.PI * 2);
              this.ctx.fill();
              // Metallic highlight
              this.ctx.fillStyle = '#991b1b';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize * 0.3, screenY + tileSize * 0.4, tileSize * 0.08, 0, Math.PI * 2);
              this.ctx.fill();
              break;
            case 'water':
              // Water - blue with wave pattern
              this.ctx.fillStyle = '#1e3a8a';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Wave pattern
              this.ctx.strokeStyle = '#3b82f6';
              this.ctx.lineWidth = 1;
              this.ctx.beginPath();
              this.ctx.moveTo(screenX, screenY + tileSize * 0.5);
              this.ctx.quadraticCurveTo(screenX + tileSize * 0.25, screenY + tileSize * 0.3, screenX + tileSize * 0.5, screenY + tileSize * 0.5);
              this.ctx.quadraticCurveTo(screenX + tileSize * 0.75, screenY + tileSize * 0.7, screenX + tileSize, screenY + tileSize * 0.5);
              this.ctx.stroke();
              break;
            case 'home':
              this.ctx.fillStyle = '#fbbf24';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Home icon (triangle roof)
              this.ctx.fillStyle = '#dc2626';
              this.ctx.beginPath();
              this.ctx.moveTo(screenX + tileSize / 2, screenY + tileSize * 0.2);
              this.ctx.lineTo(screenX + tileSize * 0.2, screenY + tileSize * 0.7);
              this.ctx.lineTo(screenX + tileSize * 0.8, screenY + tileSize * 0.7);
              this.ctx.closePath();
              this.ctx.fill();
              // Door
              this.ctx.fillStyle = '#92400e';
              this.ctx.fillRect(screenX + tileSize * 0.4, screenY + tileSize * 0.7, tileSize * 0.2, tileSize * 0.3);
              break;
            case 'tower':
              // Tower - tall gray structure
              this.ctx.fillStyle = '#374151';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Tower shape
              this.ctx.fillStyle = '#4b5563';
              this.ctx.fillRect(screenX + tileSize * 0.3, screenY, tileSize * 0.4, tileSize);
              // Top
              this.ctx.fillStyle = '#6b7280';
              this.ctx.fillRect(screenX + tileSize * 0.25, screenY, tileSize * 0.5, tileSize * 0.3);
              break;
            case 'gate':
              // Gate - entrance structure
              this.ctx.fillStyle = '#92400e';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Gate posts
              this.ctx.fillStyle = '#78350f';
              this.ctx.fillRect(screenX + tileSize * 0.2, screenY, tileSize * 0.15, tileSize);
              this.ctx.fillRect(screenX + tileSize * 0.65, screenY, tileSize * 0.15, tileSize);
              // Arch
              this.ctx.strokeStyle = '#78350f';
              this.ctx.lineWidth = 2;
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize / 2, screenY, tileSize * 0.4, 0, Math.PI);
              this.ctx.stroke();
              break;
            case 'storage':
              // Storage - box structure
              this.ctx.fillStyle = '#92400e';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Box
              this.ctx.fillStyle = '#a16207';
              this.ctx.fillRect(screenX + tileSize * 0.2, screenY + tileSize * 0.3, tileSize * 0.6, tileSize * 0.5);
              // Lid
              this.ctx.fillStyle = '#78350f';
              this.ctx.fillRect(screenX + tileSize * 0.2, screenY + tileSize * 0.3, tileSize * 0.6, tileSize * 0.15);
              break;
            case 'workshop':
              // Workshop - building with tools
              this.ctx.fillStyle = '#78350f';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Building
              this.ctx.fillStyle = '#92400e';
              this.ctx.fillRect(screenX + tileSize * 0.15, screenY + tileSize * 0.2, tileSize * 0.7, tileSize * 0.6);
              // Tools icon (hammer)
              this.ctx.strokeStyle = '#fbbf24';
              this.ctx.lineWidth = 2;
              this.ctx.beginPath();
              this.ctx.moveTo(screenX + tileSize * 0.4, screenY + tileSize * 0.5);
              this.ctx.lineTo(screenX + tileSize * 0.6, screenY + tileSize * 0.5);
              this.ctx.moveTo(screenX + tileSize * 0.5, screenY + tileSize * 0.4);
              this.ctx.lineTo(screenX + tileSize * 0.5, screenY + tileSize * 0.6);
              this.ctx.stroke();
              break;
            case 'farm':
              // Farm - tilled land with plants
              this.ctx.fillStyle = '#365314';
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
              // Tilled rows
              this.ctx.strokeStyle = '#4a7c59';
              this.ctx.lineWidth = 1;
              for (let i = 0; i < 3; i++) {
                this.ctx.beginPath();
                this.ctx.moveTo(screenX, screenY + tileSize * (0.3 + i * 0.2));
                this.ctx.lineTo(screenX + tileSize, screenY + tileSize * (0.3 + i * 0.2));
                this.ctx.stroke();
              }
              // Plants
              this.ctx.fillStyle = '#22c55e';
              this.ctx.beginPath();
              this.ctx.arc(screenX + tileSize * 0.3, screenY + tileSize * 0.4, tileSize * 0.08, 0, Math.PI * 2);
              this.ctx.arc(screenX + tileSize * 0.7, screenY + tileSize * 0.5, tileSize * 0.08, 0, Math.PI * 2);
              this.ctx.fill();
              break;
            default:
              // Empty tile - draw subtle grid
              if ((x + y) % 2 === 0) {
                this.ctx.fillStyle = '#111111';
              } else {
                this.ctx.fillStyle = '#0f0f0f';
              }
              this.ctx.fillRect(screenX, screenY, tileSize, tileSize);
          }
        }
      }
    }
  }

  public renderAgents(agents: Agent[], selectedAgentId?: string): void {
    const tileSize = this.config.tileSize * this.zoom;

    agents.forEach(agent => {
      const screenX = agent.x * tileSize + this.cameraX;
      const screenY = agent.y * tileSize + this.cameraY;

      // Draw agent based on energy/health
      const size = tileSize * 0.6;
      const centerX = screenX + tileSize / 2;
      const centerY = screenY + tileSize / 2;

      // Selected agent highlight
      const isSelected = selectedAgentId === agent.id;
      if (isSelected) {
        this.ctx.strokeStyle = '#3b82f6';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, size / 2 + 4, 0, Math.PI * 2);
        this.ctx.stroke();
      }

      // Role-based color (if available)
      let roleColor = '#ffffff';
      if (agent.role) {
        switch (agent.role) {
          case 'killer':
            roleColor = '#ef4444';
            break;
          case 'police':
            roleColor = '#3b82f6';
            break;
          case 'helper':
            roleColor = '#10b981';
            break;
          case 'defender':
            roleColor = '#8b5cf6';
            break;
        }
      }

      // Health indicator (outer ring)
      this.ctx.strokeStyle = agent.health > 50 ? '#22c55e' : '#ef4444';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(centerX, centerY, size / 2 + 2, 0, Math.PI * 2 * (agent.health / 100));
      this.ctx.stroke();

      // Energy indicator (color intensity) - use role color if available
      const energyAlpha = Math.max(0.3, agent.energy / 100);
      const baseColor = agent.role ? roleColor : '#3b82f6';
      // Convert hex to rgba
      const r = parseInt(baseColor.slice(1, 3), 16);
      const g = parseInt(baseColor.slice(3, 5), 16);
      const b = parseInt(baseColor.slice(5, 7), 16);
      this.ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${energyAlpha})`;
      this.ctx.beginPath();
      this.ctx.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
      this.ctx.fill();

      // Agent core
      this.ctx.fillStyle = roleColor;
      this.ctx.beginPath();
      this.ctx.arc(centerX, centerY, size / 4, 0, Math.PI * 2);
      this.ctx.fill();
    });
  }

  public renderAgentInfo(agent: Agent | null, x: number, y: number): void {
    if (!agent) return;

    const padding = 10;
    const lineHeight = 20;
    const info = [
      `ID: ${agent.id.substring(0, 8)}`,
      `Energy: ${agent.energy.toFixed(1)}`,
      `Health: ${agent.health.toFixed(1)}`,
      `Age: ${agent.age.toFixed(1)}`,
      `Generation: ${agent.generation}`,
      `Children: ${agent.children}`
    ];

    const width = 200;
    const height = info.length * lineHeight + padding * 2;

    // Background
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    this.ctx.fillRect(x, y, width, height);

    // Border
    this.ctx.strokeStyle = '#3b82f6';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, width, height);

    // Text
    this.ctx.fillStyle = '#e0e0e0';
    this.ctx.font = '12px monospace';
    info.forEach((text, i) => {
      this.ctx.fillText(text, x + padding, y + padding + (i + 1) * lineHeight);
    });
  }
}
