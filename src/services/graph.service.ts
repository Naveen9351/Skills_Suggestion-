import { Skill, GraphNode, GraphEdge, ScoredSkill } from '../types';
import { logger } from '../utils/logger';
import skillsData from '../data/skills.json';
import { generateEmbedding } from '../embeddings/embeddingManager';

export const graph = new Map<string, GraphNode>();

/**
 * Build the knowledge graph from the skill dataset.
 * Creates bidirectional edges for related, parent/child, and ecosystem relationships.
 */
export function buildGraph(customSkills?: Skill[]): void {
  graph.clear();
  const skills = customSkills || (skillsData as Skill[]);

  // Create nodes
  for (const skill of skills) {
    const node: GraphNode = {
      name: skill.name,
      category: skill.category,
      edges: [],
    };
    graph.set(skill.name.toLowerCase(), node);
  }

  // Create edges
  for (const skill of skills) {
    const key = skill.name.toLowerCase();
    const node = graph.get(key);
    if (!node) continue;

    // Related skills (weight 0.7)
    for (const related of skill.relatedSkills) {
      addEdge(node, related, 0.7, 'related');
    }

    // Parent skill (weight 0.9)
    if (skill.parentSkill) {
      addEdge(node, skill.parentSkill, 0.9, 'parent');
    }

    // Child skills (weight 0.85)
    if (skill.childSkills) {
      for (const child of skill.childSkills) {
        addEdge(node, child, 0.85, 'child');
      }
    }

    // Ecosystem peers (weight 0.5)
    if (skill.ecosystem) {
      for (const peer of skills) {
        if (peer.name !== skill.name && peer.ecosystem === skill.ecosystem) {
          addEdge(node, peer.name, 0.5, 'ecosystem');
        }
      }
    }

    // Alias self-links (weight 1.0)
    for (const alias of skill.aliases) {
      addEdge(node, skill.name, 1.0, 'alias');
    }
  }

  logger.info(`Knowledge graph built: ${graph.size} nodes`);
}

function addEdge(node: GraphNode, target: string, weight: number, relationship: GraphEdge['relationship']): void {
  // Safety check: target must be a non-empty string
  if (typeof target !== 'string' || !target) return;

  // Avoid duplicate edges to the same target with same relationship
  const exists = node.edges.some(
    (e) => typeof e.target === 'string' && e.target.toLowerCase() === target.toLowerCase() && e.relationship === relationship
  );
  if (!exists) {
    node.edges.push({ target, weight, relationship });
  }
}

/**
 * Get related skills from the graph for a given skill name.
 */
export function getGraphRelated(skillName: string, limit: number = 10): ScoredSkill[] {
  const node = graph.get(skillName.toLowerCase());
  if (!node) return [];

  const skills = skillsData as Skill[];
  const skillMap = new Map(skills.map((s) => [s.name.toLowerCase(), s]));

  return node.edges
    .filter((edge) => edge.target.toLowerCase() !== skillName.toLowerCase())
    .sort((a, b) => b.weight - a.weight)
    .slice(0, limit)
    .map((edge) => {
      const targetSkill = skillMap.get(edge.target.toLowerCase());
      return {
        name: edge.target,
        score: edge.weight,
        category: targetSkill?.category || 'other',
        logo: targetSkill?.logo || '',
        matchType: 'graph' as const,
        aliases: targetSkill?.aliases,
      };
    });
}

/**
 * Check if a skill exists in the graph.
 */
export function hasNode(skillName: string): boolean {
  return graph.has(skillName.toLowerCase());
}

/**
 * Get the graph node for a skill.
 */
export function getNode(skillName: string): GraphNode | undefined {
  return graph.get(skillName.toLowerCase());
}

// Initialize graph on import
buildGraph();
