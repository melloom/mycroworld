import React from 'react';
import { Agent } from '../types';

interface InspectorProps {
  agent: Agent | null;
  onClose: () => void;
}

export const Inspector: React.FC<InspectorProps> = ({ agent, onClose }) => {
  if (!agent) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        width: '300px',
        background: 'rgba(0, 0, 0, 0.9)',
        border: '2px solid #3b82f6',
        borderRadius: '8px',
        padding: '20px',
        color: '#e0e0e0',
        fontFamily: 'monospace',
        zIndex: 1000,
        maxHeight: '80vh',
        overflowY: 'auto'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
        <h2 style={{ margin: 0, color: '#3b82f6' }}>Agent Inspector</h2>
        <button
          onClick={onClose}
          style={{
            background: 'transparent',
            border: '1px solid #3b82f6',
            color: '#3b82f6',
            cursor: 'pointer',
            padding: '5px 10px',
            borderRadius: '4px'
          }}
        >
          ×
        </button>
      </div>

      {/* Brain Type - Prominent Display */}
      {agent.brainType && (
        <div style={{ marginBottom: '20px', padding: '10px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '6px', border: '1px solid #3b82f6' }}>
          <div style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '5px' }}>BRAIN TYPE</div>
          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#3b82f6' }}>{agent.brainType}</div>
        </div>
      )}

      {/* Tribe/Family */}
      {agent.tribe && (
        <div style={{ marginBottom: '15px', padding: '8px', background: 'rgba(236, 72, 153, 0.1)', borderRadius: '4px' }}>
          <div style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '3px' }}>TRIBE</div>
          <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#ec4899' }}>{agent.tribe}</div>
        </div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ color: '#4ade80', marginBottom: '10px' }}>Stats</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
          <div>Energy:</div>
          <div>{agent.energy.toFixed(1)}</div>
          <div>Health:</div>
          <div>{agent.health.toFixed(1)}</div>
          <div>Hunger:</div>
          <div>{agent.hunger.toFixed(1)}</div>
          <div>Age:</div>
          <div>{agent.age.toFixed(1)}</div>
          <div>Generation:</div>
          <div>{agent.generation}</div>
          <div>Children:</div>
          <div>{agent.children}</div>
          <div>Kills:</div>
          <div>{agent.kills}</div>
          {agent.nearbyAgentsCount !== undefined && (
            <>
              <div>Nearby Agents:</div>
              <div>{agent.nearbyAgentsCount}</div>
            </>
          )}
          {agent.witnessedDeathsCount !== undefined && (
            <>
              <div>Witnessed Deaths:</div>
              <div>{agent.witnessedDeathsCount}</div>
            </>
          )}
        </div>
      </div>

      {agent.family && (
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ color: '#ec4899', marginBottom: '10px' }}>Family</h3>
          <div style={{ fontSize: '12px' }}>
            <div style={{ marginBottom: '5px' }}>
              <div style={{ fontWeight: 'bold', color: '#ec4899' }}>Family: {agent.family.familyName || 'Unknown'}</div>
            </div>
            <div style={{ marginBottom: '5px' }}>
              <div>Lineage: {agent.family.lineageId.substring(0, 12)}...</div>
            </div>
            {agent.family.parentId && (
              <div style={{ marginBottom: '5px' }}>
                <div>Parent: {agent.family.parentId.substring(0, 12)}...</div>
              </div>
            )}
            <div style={{ marginBottom: '5px' }}>
              <div>Children: {agent.family.childrenCount}</div>
            </div>
            <div style={{ marginBottom: '5px' }}>
              <div>Siblings: {agent.family.siblingsCount}</div>
            </div>
            <div style={{ marginBottom: '5px' }}>
              <div>Family Size: {1 + agent.family.childrenCount + agent.family.siblingsCount}</div>
            </div>
          </div>
        </div>
      )}

      {agent.milestones && agent.milestones.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ color: '#10b981', marginBottom: '10px' }}>Life Milestones</h3>
          <div style={{ fontSize: '12px' }}>
            {agent.milestones.map((milestone, i) => (
              <div key={i} style={{ marginBottom: '3px', padding: '3px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '3px' }}>
                ✓ {milestone}
              </div>
            ))}
          </div>
        </div>
      )}

      {agent.lifeSummary && (
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ color: '#6366f1', marginBottom: '10px' }}>Life Story</h3>
          <div style={{ fontSize: '11px', color: '#a0a0a0', fontStyle: 'italic' }}>
            {agent.lifeSummary}
          </div>
          {agent.lifeEventsCount !== undefined && (
            <div style={{ fontSize: '11px', color: '#a0a0a0', marginTop: '5px' }}>
              {agent.lifeEventsCount} life events recorded
            </div>
          )}
        </div>
      )}

      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ color: '#fbbf24', marginBottom: '10px' }}>Personality (DNA)</h3>
        <div style={{ fontSize: '12px' }}>
          <div style={{ marginBottom: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span>Aggression:</span>
              <span>{agent.dna.aggression.toFixed(2)}</span>
            </div>
            <div
              style={{
                width: '100%',
                height: '8px',
                background: '#1a1a1a',
                borderRadius: '4px',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${agent.dna.aggression * 100}%`,
                  height: '100%',
                  background: '#ef4444'
                }}
              />
            </div>
          </div>
          <div style={{ marginBottom: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span>Curiosity:</span>
              <span>{agent.dna.curiosity.toFixed(2)}</span>
            </div>
            <div
              style={{
                width: '100%',
                height: '8px',
                background: '#1a1a1a',
                borderRadius: '4px',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${agent.dna.curiosity * 100}%`,
                  height: '100%',
                  background: '#3b82f6'
                }}
              />
            </div>
          </div>
          <div style={{ marginBottom: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span>Fear:</span>
              <span>{agent.dna.fear.toFixed(2)}</span>
            </div>
            <div
              style={{
                width: '100%',
                height: '8px',
                background: '#1a1a1a',
                borderRadius: '4px',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${agent.dna.fear * 100}%`,
                  height: '100%',
                  background: '#a855f7'
                }}
              />
            </div>
          </div>
          <div style={{ marginBottom: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span>Socialness:</span>
              <span>{agent.dna.socialness.toFixed(2)}</span>
            </div>
            <div
              style={{
                width: '100%',
                height: '8px',
                background: '#1a1a1a',
                borderRadius: '4px',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${agent.dna.socialness * 100}%`,
                  height: '100%',
                  background: '#22c55e'
                }}
              />
            </div>
          </div>
          <div style={{ marginBottom: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span>Greed:</span>
              <span>{agent.dna.greed.toFixed(2)}</span>
            </div>
            <div
              style={{
                width: '100%',
                height: '8px',
                background: '#1a1a1a',
                borderRadius: '4px',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${agent.dna.greed * 100}%`,
                  height: '100%',
                  background: '#f59e0b'
                }}
              />
            </div>
          </div>
          <div style={{ marginBottom: '5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span>Loyalty:</span>
              <span>{agent.dna.loyalty.toFixed(2)}</span>
            </div>
            <div
              style={{
                width: '100%',
                height: '8px',
                background: '#1a1a1a',
                borderRadius: '4px',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  width: `${agent.dna.loyalty * 100}%`,
                  height: '100%',
                  background: '#06b6d4'
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 style={{ color: '#8b5cf6', marginBottom: '10px' }}>Inventory</h3>
        <div style={{ fontSize: '12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
          <div>Wood:</div>
          <div style={{ color: agent.inventory.wood > 0 ? '#22c55e' : '#6b7280' }}>{agent.inventory.wood}</div>
          <div>Stone:</div>
          <div style={{ color: agent.inventory.stone > 0 ? '#22c55e' : '#6b7280' }}>{agent.inventory.stone}</div>
          <div>Food:</div>
          <div style={{ color: agent.inventory.food > 0 ? '#22c55e' : '#6b7280' }}>{agent.inventory.food}</div>
          {agent.inventory.iron !== undefined && (
            <>
              <div>Iron:</div>
              <div style={{ color: agent.inventory.iron > 0 ? '#ef4444' : '#6b7280' }}>{agent.inventory.iron}</div>
            </>
          )}
          {agent.inventory.crystal !== undefined && (
            <>
              <div>Crystal:</div>
              <div style={{ color: agent.inventory.crystal > 0 ? '#6366f1' : '#6b7280' }}>{agent.inventory.crystal}</div>
            </>
          )}
          {agent.inventory.berries !== undefined && (
            <>
              <div>Berries:</div>
              <div style={{ color: agent.inventory.berries > 0 ? '#dc2626' : '#6b7280' }}>{agent.inventory.berries}</div>
            </>
          )}
          {agent.inventory.water !== undefined && (
            <>
              <div>Water:</div>
              <div style={{ color: agent.inventory.water > 0 ? '#3b82f6' : '#6b7280' }}>{agent.inventory.water}</div>
            </>
          )}
          {agent.inventory.tools !== undefined && (
            <>
              <div>Tools:</div>
              <div style={{ color: agent.inventory.tools > 0 ? '#f59e0b' : '#6b7280' }}>{agent.inventory.tools}</div>
            </>
          )}
        </div>
      </div>

      {(agent.reputationScore !== undefined || agent.role || agent.mode) && (
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ color: agent.reputationScore && agent.reputationScore < 0 ? '#ef4444' : '#10b981', marginBottom: '10px' }}>
            Reputation & Goals
          </h3>
          <div style={{ fontSize: '12px' }}>
            {agent.role && (
              <div style={{ marginBottom: '8px' }}>
                <div style={{ fontWeight: 'bold', fontSize: '14px', color: 
                  agent.role === 'killer' ? '#ef4444' :
                  agent.role === 'police' ? '#3b82f6' :
                  agent.role === 'helper' ? '#10b981' :
                  agent.role === 'defender' ? '#8b5cf6' :
                  '#6b7280'
                }}>
                  Role: {agent.role.toUpperCase()}
                </div>
              </div>
            )}
            {agent.reputationScore !== undefined && (
              <div style={{ marginBottom: '5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                  <span>Reputation:</span>
                  <span style={{ color: agent.reputationScore < 0 ? '#ef4444' : '#10b981' }}>
                    {agent.reputationScore > 0 ? '+' : ''}{agent.reputationScore.toFixed(0)}
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: '8px',
                    background: '#1a1a1a',
                    borderRadius: '4px',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${Math.abs(agent.reputationScore)}%`,
                      height: '100%',
                      background: agent.reputationScore < 0 ? '#ef4444' : '#10b981',
                      marginLeft: agent.reputationScore < 0 ? 'auto' : '0',
                      marginRight: agent.reputationScore < 0 ? '0' : 'auto'
                    }}
                  />
                </div>
              </div>
            )}
            {agent.knownThreatsCount !== undefined && agent.knownThreatsCount > 0 && (
              <div style={{ marginTop: '5px', fontSize: '11px', color: '#ef4444' }}>
                Known Threats: {agent.knownThreatsCount}
              </div>
            )}
            {agent.knownHelpersCount !== undefined && agent.knownHelpersCount > 0 && (
              <div style={{ marginTop: '5px', fontSize: '11px', color: '#10b981' }}>
                Known Helpers: {agent.knownHelpersCount}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
