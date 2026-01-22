/**
 * REPUTATION SYSTEM - Agents build their own society
 * 
 * Agents develop reputations based on their actions.
 * This creates emergent roles like police, firefighters, killers, etc.
 */

export interface Reputation {
  agentId: string;
  kills: number;                    // Number of agents killed
  helped: number;                   // Number of agents helped
  protected: number;                // Number of agents protected
  attacked: number;                 // Number of times attacked others
  defended: number;                 // Number of times defended others
  reputationScore: number;          // Overall reputation (-100 to +100)
  role?: AgentRole;                 // Emergent role
  lastActionTick: number;           // Last action that affected reputation
}

export type AgentRole = 
  | 'killer'           // High kills, negative reputation
  | 'police'           // Hunts killers, protects others
  | 'helper'           // Helps others, positive reputation
  | 'defender'          // Defends community
  | 'neutral'          // No clear role
  | 'citizen';         // Normal agent

export interface ReputationRecord {
  from: string;                     // Who witnessed/reported
  type: 'kill' | 'help' | 'attack' | 'defend' | 'protect';
  target: string;                   // Who was affected
  tick: number;
  strength: number;                  // How significant (1-10)
}

export class ReputationSystem {
  private reputations: Map<string, Reputation>;
  private records: Map<string, ReputationRecord[]>; // Agent ID -> records about them

  constructor() {
    this.reputations = new Map();
    this.records = new Map();
  }

  /**
   * Get or create reputation for an agent
   */
  public getReputation(agentId: string): Reputation {
    if (!this.reputations.has(agentId)) {
      this.reputations.set(agentId, {
        agentId,
        kills: 0,
        helped: 0,
        protected: 0,
        attacked: 0,
        defended: 0,
        reputationScore: 0,
        role: 'citizen',
        lastActionTick: 0
      });
    }
    return this.reputations.get(agentId)!;
  }

  /**
   * Record a kill
   */
  public recordKill(killerId: string, victimId: string, tick: number, witnesses: string[]): void {
    const rep = this.getReputation(killerId);
    rep.kills++;
    rep.attacked++;
    rep.lastActionTick = tick;
    
    // Update reputation score (kills are very negative)
    rep.reputationScore -= 20;
    rep.reputationScore = Math.max(-100, rep.reputationScore);
    
    // Update role based on behavior
    this.updateRole(rep);
    
    // Record for witnesses
    witnesses.forEach(witnessId => {
      this.addRecord(killerId, {
        from: witnessId,
        type: 'kill',
        target: victimId,
        tick,
        strength: 10
      });
    });
  }

  /**
   * Record helping another agent
   */
  public recordHelp(helperId: string, helpedId: string, tick: number): void {
    const rep = this.getReputation(helperId);
    rep.helped++;
    rep.lastActionTick = tick;
    
    // Update reputation score (helping is positive)
    rep.reputationScore += 5;
    rep.reputationScore = Math.min(100, rep.reputationScore);
    
    this.updateRole(rep);
    
    this.addRecord(helperId, {
      from: helpedId,
      type: 'help',
      target: helpedId,
      tick,
      strength: 5
    });
  }

  /**
   * Record protecting another agent
   */
  public recordProtection(protectorId: string, protectedId: string, tick: number): void {
    const rep = this.getReputation(protectorId);
    rep.protected++;
    rep.defended++;
    rep.lastActionTick = tick;
    
    // Protecting is very positive
    rep.reputationScore += 10;
    rep.reputationScore = Math.min(100, rep.reputationScore);
    
    this.updateRole(rep);
    
    this.addRecord(protectorId, {
      from: protectedId,
      type: 'protect',
      target: protectedId,
      tick,
      strength: 8
    });
  }

  /**
   * Record an attack (non-fatal)
   */
  public recordAttack(attackerId: string, targetId: string, tick: number): void {
    const rep = this.getReputation(attackerId);
    rep.attacked++;
    rep.lastActionTick = tick;
    
    // Attacks are negative
    rep.reputationScore -= 5;
    rep.reputationScore = Math.max(-100, rep.reputationScore);
    
    this.updateRole(rep);
  }

  /**
   * Update agent role based on behavior
   */
  private updateRole(rep: Reputation): void {
    // Killer: High kills, very negative reputation
    if (rep.kills >= 2 && rep.reputationScore < -30) {
      rep.role = 'killer';
      return;
    }
    
    // Police: Hunts killers (high protected, defends against killers)
    if (rep.protected >= 3 && rep.defended >= 2 && rep.reputationScore > 20) {
      rep.role = 'police';
      return;
    }
    
    // Helper: High helped count, positive reputation
    if (rep.helped >= 5 && rep.reputationScore > 15) {
      rep.role = 'helper';
      return;
    }
    
    // Defender: Defends but not as active as police
    if (rep.defended >= 2 && rep.reputationScore > 10) {
      rep.role = 'defender';
      return;
    }
    
    // Neutral: Mixed or no clear pattern
    if (rep.kills === 0 && rep.helped === 0 && rep.protected === 0) {
      rep.role = 'neutral';
      return;
    }
    
    // Default: Citizen
    rep.role = 'citizen';
  }

  /**
   * Get reputation records about an agent
   */
  public getRecords(agentId: string, maxAge: number = 100): ReputationRecord[] {
    const records = this.records.get(agentId) || [];
    const currentTick = Date.now(); // Would need actual tick from simulation
    return records.filter(r => (currentTick - r.tick) < maxAge);
  }

  /**
   * Add a reputation record
   */
  private addRecord(agentId: string, record: ReputationRecord): void {
    if (!this.records.has(agentId)) {
      this.records.set(agentId, []);
    }
    const records = this.records.get(agentId)!;
    records.push(record);
    
    // Keep only recent records (last 20)
    if (records.length > 20) {
      records.shift();
    }
  }

  /**
   * Get known killers (agents with killer reputation)
   */
  public getKnownKillers(): string[] {
    const killers: string[] = [];
    for (const [agentId, rep] of this.reputations.entries()) {
      if (rep.role === 'killer' || (rep.kills >= 1 && rep.reputationScore < -20)) {
        killers.push(agentId);
      }
    }
    return killers;
  }

  /**
   * Get reputation spread (how many agents know about this agent's reputation)
   */
  public getReputationSpread(agentId: string): number {
    return this.getRecords(agentId).length;
  }

  /**
   * Check if agent is known threat
   */
  public isKnownThreat(agentId: string): boolean {
    const rep = this.getReputation(agentId);
    return rep.role === 'killer' || rep.kills > 0 || rep.reputationScore < -15;
  }

  /**
   * Check if agent is known helper
   */
  public isKnownHelper(agentId: string): boolean {
    const rep = this.getReputation(agentId);
    return rep.role === 'helper' || rep.helped >= 3 || rep.reputationScore > 20;
  }

  /**
   * Clean up old records
   */
  public cleanup(maxAge: number = 500): void {
    // Would need actual tick from simulation
    // For now, just limit record counts
  }
}
