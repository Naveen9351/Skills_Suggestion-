import { Skill, SkillCategory, OllamaEnrichmentResult } from '../types';
import { ollamaService } from './ollama.service';
import { geminiService } from './gemini.service';
import { groqService } from './groq.service';
import { logger } from '../utils/logger';
import fs from 'fs/promises';
import path from 'path';
import { generateEmbedding, generateEmbeddings } from '../embeddings/embeddingManager';
import { createEmbeddingsTable, getRecordCount, addRecordToTable } from '../vector/vectorStore';
import { addSkillToIndex } from './fuzzy.service';
import { buildGraph } from './graph.service';

const SKILLS_FILE_PATH = path.join(process.cwd(), 'src', 'data', 'skills.json');

export class DiscoveryService {
  /**
   * Discover a new skill using AI (Ollama) and add it to the knowledge base.
   */
  async discoverSkill(name: string): Promise<Skill | null> {
    logger.info(`🔍 Discovering new skill via AI: ${name}`);

    try {
      // 🚀 Using Groq (Llama 3.1 70B) — Best reliability for your account right now
      const aiData = await groqService.enrichSkill(name);

      /*
      // FALLBACK: Gemini (Currently Quota Limited)
      const aiData = await geminiService.enrichSkill(name);

      // LEGACY: Ollama local discovery
      const aiData = await ollamaService.enrichSkill(name);
      */

      // If AI failed or confidence is 0, return null
      if (!aiData || aiData.confidence === 0) {
        return null;
      }

      // 2. Format as a new Skill object
      const newSkill: Skill = {
        name: name,
        category: 'other' as SkillCategory,
        aliases: Array.isArray(aiData.generatedAliases) 
          ? aiData.generatedAliases.filter((a: any) => typeof a === 'string') 
          : [],
        relatedSkills: Array.isArray(aiData.generatedRelated)
          ? aiData.generatedRelated.filter((r: any) => typeof r === 'string')
          : [],
        description: typeof aiData.generatedDescription === 'string' ? aiData.generatedDescription : '',
        logo: '',
        isDiscovered: true
      };

      // 3. Save to local database (skills.json)
      const allSkills = await this.saveToLocalDb(newSkill);

      // 4. Update Fuzzy Index
      addSkillToIndex(newSkill);

      // 5. Update Vector Store
      const vectorText = `${newSkill.name}: ${newSkill.description}`;
      const vector = await generateEmbedding(vectorText);
      await addRecordToTable({
        id: `discovered-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        skillName: newSkill.name,
        vector,
        category: newSkill.category,
        logo: newSkill.logo,
        text: vectorText
      });

      // 6. Rebuild Neural Graph
      buildGraph(allSkills);

      return newSkill;
    } catch (error) {
      logger.error(`Failed to discover skill: ${name}`, error);
      return null;
    }
  }

  /**
   * Save the newly discovered skill to the JSON file and return the updated list.
   */
  private async saveToLocalDb(skill: Skill): Promise<Skill[]> {
    try {
      const data = await fs.readFile(SKILLS_FILE_PATH, 'utf-8');
      const skills: Skill[] = JSON.parse(data);
      
      // Prevent duplicates
      if (!skills.some(s => s.name.toLowerCase() === skill.name.toLowerCase())) {
        skills.push(skill);
        await fs.writeFile(SKILLS_FILE_PATH, JSON.stringify(skills, null, 2));
        logger.info(`✅ Saved new skill "${skill.name}" to knowledge base.`);
      }
      return skills;
    } catch (error) {
      logger.error('Failed to save discovered skill to JSON', error);
      return [];
    }
  }
}

export const discoveryService = new DiscoveryService();
