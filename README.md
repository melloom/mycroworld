# Microverse

A self-evolving simulation where agents build their own code and society, inspired by Rick & Morty's Microverse concept.

## Project Structure

```
microverse/
  server/          # Node.js + Socket.IO backend
    src/
      sim/          # Simulation engine
        world.ts    # World grid and resources
        agent.ts    # Agent logic and DNA
        tick.ts     # Simulation loop
      socket.ts     # Socket.IO management
      index.ts      # Server entry point
  web/              # Vite + React frontend
    src/
      canvas/       # Canvas rendering
        Renderer.ts
      ui/           # React UI components
        Inspector.tsx
        Controls.tsx
      App.tsx       # Main app component
```

## Features

- **Evolving Agents**: Agents have DNA traits (aggression, curiosity, fear, etc.) that evolve over generations
- **Dynamic World**: Food regrows, poison spawns, agents can build structures
- **Real-time Visualization**: Canvas-based rendering with Socket.IO for live updates
- **Agent Inspector**: Click on agents to see their stats, DNA, and inventory
- **Controls**: Adjust simulation speed, mutation rate, and world parameters

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. Install server dependencies:
```bash
cd server
npm install
```

2. Install web dependencies:
```bash
cd ../web
npm install
```

### Running

1. Start the server:
```bash
cd server
npm run dev
```

2. Start the web client (in a new terminal):
```bash
cd web
npm run dev
```

3. Open http://localhost:3000 in your browser

## Architecture

### Backend (Server)

- **World**: Manages the grid, tiles, resources, and buildings
- **Agent**: Represents individual agents with stats, DNA, memory, and inventory
- **Simulation**: Main simulation loop that processes agent decisions and world updates
- **Socket Manager**: Handles real-time communication with clients

### Frontend (Web)

- **Renderer**: Canvas-based rendering engine for the world and agents
- **Inspector**: React component for viewing agent details
- **Controls**: UI for adjusting simulation parameters
- **App**: Main component that connects to the server and manages state

## Development Roadmap

- [ ] Implement Microcode VM for agent brain programs
- [ ] Add building mechanics (walls, homes, farms)
- [ ] Implement territory and ownership
- [ ] Add tribes and social behaviors
- [ ] Create crafting system for tools
- [ ] Add reputation and alliance systems

## License

ISC
