import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { Simulation } from './sim/tick';

export class SocketManager {
  private io: SocketIOServer;
  private simulation: Simulation;
  private updateInterval: NodeJS.Timeout | null = null;

  constructor(httpServer: HTTPServer, simulation: Simulation) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });
    this.simulation = simulation;
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket) => {
      console.log('Client connected:', socket.id);

      // Send initial state
      socket.emit('simulation-state', this.simulation.getState());

      // Handle client requests
      socket.on('request-state', () => {
        socket.emit('simulation-state', this.simulation.getState());
      });

      socket.on('spawn-agent', (data?: { x?: number; y?: number }) => {
        const agent = this.simulation.spawnAgent(data?.x, data?.y);
        this.broadcastState();
      });

      socket.on('reset-world', () => {
        // Reset simulation - would need to implement
        this.broadcastState();
      });

      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });
  }

  public startBroadcasting(intervalMs: number = 100): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }

    this.updateInterval = setInterval(() => {
      this.simulation.tick();
      this.broadcastState();
    }, intervalMs);
  }

  public stopBroadcasting(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  private broadcastState(): void {
    this.io.emit('simulation-state', this.simulation.getState());
  }

  public getIO(): SocketIOServer {
    return this.io;
  }
}
