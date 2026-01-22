/**
 * BRAIN ARCHIVE
 * 
 * Saves the best performing agents' microcode programs.
 * These "top brains" represent the most successful strategies.
 */

import { MicrocodeProgram } from './microcode';

export interface ArchivedBrain {
  program: MicrocodeProgram;
  agentId: string;
  fitness: number;
  generation: number;
  age: number;
  children: number;
  kills: number;
  survived: number; // Ticks survived
  timestamp: number;
}

export class BrainArchive {
  private archive: ArchivedBrain[] = [];
  private maxArchiveSize: number = 50; // Keep top 50 brains

  /**
   * Archive a brain (microcode program) from an agent
   */
  public archiveBrain(
    program: MicrocodeProgram,
    agent: {
      id: string;
      generation: number;
      age: number;
      children: number;
      kills: number;
      survived: number;
    }
  ): void {
    // Calculate fitness score
    const fitness = this.calculateFitness(agent);

    const archived: ArchivedBrain = {
      program: JSON.parse(JSON.stringify(program)), // Deep copy
      agentId: agent.id,
      fitness,
      generation: agent.generation,
      age: agent.age,
      children: agent.children,
      kills: agent.kills,
      survived: agent.survived,
      timestamp: Date.now()
    };

    this.archive.push(archived);
    
    // Sort by fitness and keep only top performers
    this.archive.sort((a, b) => b.fitness - a.fitness);
    if (this.archive.length > this.maxArchiveSize) {
      this.archive = this.archive.slice(0, this.maxArchiveSize);
    }
  }

  /**
   * Calculate fitness score for an agent
   * Higher score = better performance
   */
  private calculateFitness(agent: {
    age: number;
    children: number;
    kills: number;
    survived: number;
  }): number {
    // Fitness formula: survival + reproduction + achievements
    const survivalScore = agent.survived * 0.1; // 0.1 points per tick survived
    const reproductionScore = agent.children * 50; // 50 points per child
    const ageScore = agent.age * 0.5; // 0.5 points per second of age
    const killScore = agent.kills * 10; // 10 points per kill (but negative if too many)
    
    // Penalize excessive killing (balance)
    const killPenalty = agent.kills > 5 ? (agent.kills - 5) * 20 : 0;
    
    return survivalScore + reproductionScore + ageScore + killScore - killPenalty;
  }

  /**
   * Get top N brains
   */
  public getTopBrains(count: number = 10): ArchivedBrain[] {
    return this.archive.slice(0, Math.min(count, this.archive.length));
  }

  /**
   * Get best brain (highest fitness)
   */
  public getBestBrain(): ArchivedBrain | null {
    return this.archive.length > 0 ? this.archive[0] : null;
  }

  /**
   * Get all archived brains
   */
  public getAllBrains(): ArchivedBrain[] {
    return [...this.archive];
  }

  /**
   * Get brain by agent ID
   */
  public getBrainByAgentId(agentId: string): ArchivedBrain | null {
    return this.archive.find(b => b.agentId === agentId) || null;
  }

  /**
   * Clear archive
   */
  public clear(): void {
    this.archive = [];
  }

  /**
   * Get archive statistics
   */
  public getStats(): {
    totalBrains: number;
    averageFitness: number;
    bestFitness: number;
    averageGeneration: number;
    averageAge: number;
  } {
    if (this.archive.length === 0) {
      return {
        totalBrains: 0,
        averageFitness: 0,
        bestFitness: 0,
        averageGeneration: 0,
        averageAge: 0
      };
    }

    const totalFitness = this.archive.reduce((sum, b) => sum + b.fitness, 0);
    const totalGeneration = this.archive.reduce((sum, b) => sum + b.generation, 0);
    const totalAge = this.archive.reduce((sum, b) => sum + b.age, 0);

    return {
      totalBrains: this.archive.length,
      averageFitness: totalFitness / this.archive.length,
      bestFitness: this.archive[0].fitness,
      averageGeneration: totalGeneration / this.archive.length,
      averageAge: totalAge / this.archive.length
    };
  }
}
