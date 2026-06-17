import { apiPost } from './api';

export async function extractSkillsFromJD(description: string): Promise<string[]> {
  try {
    const { skills } = await apiPost<{ skills: string[] }>('/api/extract-skills', { description });
    return skills;
  } catch (e) {
    console.error('Skill extraction failed:', e);
    return [];
  }
}

export interface MatchAnalysis {
  matchPercentage: number;
  reason: string;
  matchedSkills: string[];
  missingSkills: string[];
}

const NEUTRAL_MATCH: MatchAnalysis = {
  matchPercentage: 50,
  reason: 'AI analysis is temporarily unavailable. A placement team member will review this application manually.',
  matchedSkills: [],
  missingSkills: [],
};

export async function getMatchAnalysis(jobId: string): Promise<MatchAnalysis> {
  try {
    return await apiPost<MatchAnalysis>('/api/match-analysis', { jobId });
  } catch (e) {
    console.error('Match analysis failed:', e);
    return NEUTRAL_MATCH;
  }
}
