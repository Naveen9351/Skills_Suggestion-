import Groq from "groq-sdk";
import { OllamaEnrichmentResult } from '../types';
import { logger } from '../utils/logger';

/**
 * Groq Service — Ultra-fast Cloud AI enrichment.
 * Uses Llama 3.1 70B for production-grade technical intelligence.
 */
export class GroqService {
  private groq: Groq;
  private apiKey: string;

  constructor() {
    this.apiKey = (process.env.GROQ_API_KEY || "").trim();
    this.groq = new Groq({
      apiKey: this.apiKey,
    });
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async enrichSkill(skillName: string): Promise<OllamaEnrichmentResult> {
    if (!this.isAvailable()) {
      logger.error('GROQ_API_KEY is missing from .env');
      return this.emptyResult(skillName);
    }

    try {
      const prompt = `
You are a Professional Technical Recruitment Engine.
Analyze the input: "${skillName}"

GOAL: Provide metadata ONLY if this is a real-world professional technical skill (Software, Tools, Coding, DevOps, etc.).

REJECTION RULES:
- If "${skillName}" is a planet (Jupiter, Mars, etc.), return empty JSON.
- If "${skillName}" is a person, fruit, or common object, return empty JSON.
- If "${skillName}" is a general word without tech context, return empty JSON.

Format:
{
  "is_tech": true/false,
  "aliases": [],
  "related": [],
  "description": ""
}
`;

      const completion = await this.groq.chat.completions.create({
        messages: [{ role: "user", content: prompt }],
        model: "llama-3.3-70b-versatile",
        temperature: 0.1,
        response_format: { type: "json_object" },
      });

      const text = completion.choices[0]?.message?.content || "{}";
      const parsed = JSON.parse(text);

      // Strict validation: If not flagged as tech or description is too short, zero confidence
      const isTech = parsed.is_tech === true && (parsed.description || '').length > 10;

      return {
        skill: skillName,
        generatedAliases: Array.isArray(parsed.aliases) ? parsed.aliases : [],
        generatedRelated: Array.isArray(parsed.related) ? parsed.related : [],
        generatedDescription: typeof parsed.description === 'string' ? parsed.description : '',
        confidence: isTech ? 0.98 : 0,
      };
    } catch (error: any) {
      logger.error(`Groq Technical Error:`, error);
      
      // Provide a more helpful message if it's a known error type
      if (error.status === 401) logger.error("Groq: Invalid API Key");
      if (error.status === 429) logger.error("Groq: Rate limit exceeded");
      
      return this.emptyResult(skillName);
    }
  }

  private emptyResult(skill: string): OllamaEnrichmentResult {
    return {
      skill,
      generatedAliases: [],
      generatedRelated: [],
      generatedDescription: '',
      confidence: 0,
    };
  }
}

export const groqService = new GroqService();
