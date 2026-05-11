import { OllamaEnrichmentResult } from '../types';
import { logger } from '../utils/logger';

/**
 * Gemini Service — Cloud-based AI enrichment via Direct v1 REST API.
 */
export class GeminiService {
  private apiKey: string;
  private baseUrl: string = "https://generativelanguage.googleapis.com/v1/models";

  constructor() {
    this.apiKey = (process.env.GEMINI_API_KEY || "").trim();
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async enrichSkill(skillName: string): Promise<OllamaEnrichmentResult> {
    if (!this.isAvailable()) {
      logger.error('GEMINI_API_KEY is missing!');
      return this.emptyResult(skillName);
    }

    const prompt = `Return ONLY valid JSON for the skill: "${skillName}". 
    Format: {"aliases":[], "related":[], "description":""}. 
    Rules: No markdown, no explanations, no hallucinations.`;

    // Your account has access to the newest generation!
    const models = ["models/gemini-2.0-flash", "models/gemini-2.0-flash-lite", "models/gemini-pro"];

    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1/${model}:generateContent?key=${this.apiKey}`;
        
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        });

        if (!response.ok) {
          const rawError = await response.text();
          logger.warn(`Gemini (${model}) failed with status ${response.status}: ${rawError}`);
          continue; // Try next model
        }

        const data: any = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        
        // Basic cleaning in case it returns markdown
        let cleanText = text.trim();
        if (cleanText.includes('```')) {
          cleanText = cleanText.replace(/```json|```/g, '').trim();
        }
        
        const parsed = JSON.parse(cleanText);

        return {
          skill: skillName,
          generatedAliases: parsed.aliases || [],
          generatedRelated: parsed.related || [],
          generatedDescription: parsed.description || '',
          confidence: 0.95,
        };
      } catch (error: any) {
        logger.error(`Gemini Error for ${model}:`, error.message || error);
      }
    }

    return this.emptyResult(skillName);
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

export const geminiService = new GeminiService();
