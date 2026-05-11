import { OllamaEnrichmentResult } from '../types';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * Ollama Service — Placeholder for future offline AI enrichment.
 *
 * This service is designed to be used OFFLINE (not in live API requests).
 * It connects to a local Ollama instance to enrich skill data with:
 *   - Generated aliases
 *   - Related technology suggestions
 *   - Enhanced descriptions
 *
 * Usage:
 *   1. Install Ollama locally: https://ollama.ai
 *   2. Pull a model: `ollama pull llama3`
 *   3. Run the enrichment script: `npm run enrich`
 */
export class OllamaService {
  private baseUrl: string;
  private model: string;

  constructor() {
    this.baseUrl = config.ollamaBaseUrl;
    this.model = config.ollamaModel;
  }

  /**
   * Check if Ollama is available locally.
   */
  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }

  /**
   * Enrich a skill with AI-generated metadata.
   * This is meant for offline batch processing, NOT live API calls.
   */
  async enrichSkill(skillName: string): Promise<OllamaEnrichmentResult> {
    const available = await this.isAvailable();
    if (!available) {
      logger.warn('Ollama is not available. Start Ollama to use AI enrichment.');
      return {
        skill: skillName,
        generatedAliases: [],
        generatedRelated: [],
        generatedDescription: '',
        confidence: 0,
      };
    }

    try {
      const prompt = `
You are a strict technical skill intelligence engine.

Your job is to return VERIFIED and HIGH-CONFIDENCE metadata for a technology skill.

INPUT SKILL:
"${skillName}"

RULES:
1. Return ONLY technologies that are DIRECTLY related to the input skill.
2. DO NOT guess.
3. DO NOT hallucinate.
4. DO NOT invent aliases.
5. DO NOT use placeholders.
6. DO NOT return broad unrelated technologies.
7. If confidence is low, return empty arrays.
8. Only include technologies commonly used together in real-world production environments.
9. Prefer precision over quantity.
10. Return MAXIMUM 8 related skills.
11. Return MAXIMUM 5 aliases.
12. Related skills must belong to:
   - same ecosystem
   - same domain
   - parent/child relationship
   - official integrations
13. Exclude weak semantic associations.
14. Exclude tools that are only occasionally used together.
15. Description must be factual, concise, and technical.
16. If the input is a category/query like:
   - "frontend framework"
   - "backend runtime"
   then return ONLY technologies that strongly match the category intent.

ALIAS RULES:
- Only official abbreviations or widely accepted names.
- Example:
  JavaScript -> ["js", "ecmascript"]
- Bad example:
  React -> ["frontend library", "ui framework"]

RELATED SKILL RULES:
- Prioritize:
   1. parent technologies
   2. child technologies
   3. ecosystem tools
   4. official companion libraries

GOOD EXAMPLE:
Input: "React.js"

Good related:
["JavaScript", "TypeScript", "Redux", "Next.js", "React Router"]

Bad related:
["Firebase", "GraphQL", "Photoshop"]

IMPORTANT:
If uncertain about ANY value:
- use empty array
- or omit the field

RETURN STRICT JSON ONLY.

JSON FORMAT:
{
  "aliases": [],
  "related": [],
  "description": ""
}
`;

      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.model,
          prompt,
          stream: false,
          format: 'json',
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama responded with ${response.status}`);
      }

      const data: any = await response.json();
      let parsed: any = {};
      
      try {
        let cleanResponse = data.response.trim();
        // Remove markdown code blocks if present
        if (cleanResponse.includes('```')) {
          cleanResponse = cleanResponse.replace(/```json|```/g, '').trim();
        }
        parsed = JSON.parse(cleanResponse);
      } catch (parseError) {
        logger.error(`AI returned malformed JSON for "${skillName}":`, data.response);
        throw new Error('AI response was malformed or truncated');
      }

      return {
        skill: skillName,
        generatedAliases: Array.isArray(parsed.aliases) ? parsed.aliases : [],
        generatedRelated: Array.isArray(parsed.related) ? parsed.related : [],
        generatedDescription: typeof parsed.description === 'string' ? parsed.description : '',
        confidence: 0.8,
      };
    } catch (error) {
      logger.error(`Failed to enrich skill "${skillName}" via Ollama`, error);
      return {
        skill: skillName,
        generatedAliases: [],
        generatedRelated: [],
        generatedDescription: '',
        confidence: 0,
      };
    }
  }

  /**
   * Batch enrich multiple skills.
   */
  async enrichSkills(skillNames: string[]): Promise<OllamaEnrichmentResult[]> {
    const results: OllamaEnrichmentResult[] = [];
    for (const name of skillNames) {
      const result = await this.enrichSkill(name);
      results.push(result);
      // Rate limit to be nice to local Ollama
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    return results;
  }
}

export const ollamaService = new OllamaService();
