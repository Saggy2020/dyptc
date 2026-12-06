export { generateStructuredWithFallback } from '@/lib/ai/gemini-client';
export { AI_PROMPTS, sanitizeUserPromptInput } from '@/lib/ai/prompts';
export {
  fallbackNlSearch,
  fallbackVoiceOnboard,
  fallbackPortfolioAssist,
  fallbackJobAssist,
  fallbackTeamBuilder,
} from '@/lib/ai/fallbacks';
export { NlSearchInputSchema } from '@/schemas/domain-schemas';
