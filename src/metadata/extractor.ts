/**
 * Metadata extraction system
 * Auto-generates titles, detects models, extracts keywords, and classifies prompts
 */

import type { Platform } from '@/types';
import type { ExtractedMetadata, PromptCategory, TagSuggestion } from '@/types/phase2';
import { logger } from '@/utils/logger';

/**
 * Common stop words to filter out from keywords
 */
const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'will', 'with',
  'the', 'this', 'but', 'they', 'have', 'had', 'what', 'when', 'where', 'who',
  'which', 'why', 'how', 'can', 'could', 'would', 'should', 'may', 'might',
]);

/**
 * Programming language keywords for detection
 */
const LANGUAGE_KEYWORDS: Record<string, string[]> = {
  javascript: ['javascript', 'js', 'node', 'npm', 'react', 'vue', 'angular', 'const', 'let', 'var', 'function'],
  typescript: ['typescript', 'ts', 'interface', 'type', 'enum', 'namespace'],
  python: ['python', 'py', 'pip', 'django', 'flask', 'pandas', 'numpy', 'def', 'import', 'from'],
  java: ['java', 'class', 'public', 'private', 'static', 'void', 'main'],
  csharp: ['c#', 'csharp', '.net', 'dotnet', 'asp.net', 'namespace', 'using'],
  go: ['golang', 'go', 'func', 'package', 'import', 'defer'],
  rust: ['rust', 'fn', 'let', 'mut', 'impl', 'trait', 'cargo'],
  php: ['php', 'laravel', 'symfony', 'wordpress', '<?php'],
  ruby: ['ruby', 'rails', 'gem', 'def', 'end', 'class'],
  swift: ['swift', 'func', 'var', 'let', 'class', 'struct'],
  kotlin: ['kotlin', 'fun', 'val', 'var', 'class'],
  sql: ['sql', 'select', 'insert', 'update', 'delete', 'from', 'where', 'join'],
};

/**
 * Question indicators for prompt type detection
 */
const QUESTION_INDICATORS = [
  'what', 'how', 'why', 'when', 'where', 'who', 'which', 'can', 'could',
  'would', 'should', 'is', 'are', 'does', 'do', 'explain', 'describe',
  'tell me', 'show me', 'help me understand', '?',
];

/**
 * Instruction indicators
 */
const INSTRUCTION_INDICATORS = [
  'create', 'build', 'make', 'write', 'develop', 'implement', 'generate',
  'design', 'add', 'update', 'fix', 'refactor', 'optimize', 'improve',
  'convert', 'translate', 'transform', 'modify', 'change', 'please',
];

/**
 * Model detection patterns
 */
const MODEL_PATTERNS: Record<Platform, RegExp[]> = {
  claude: [
    /claude[\s-]?3\.5/i,
    /claude[\s-]?3/i,
    /claude[\s-]?2/i,
    /claude[\s-]?instant/i,
  ],
  chatgpt: [
    /gpt[\s-]?4[\s-]?turbo/i,
    /gpt[\s-]?4/i,
    /gpt[\s-]?3\.5[\s-]?turbo/i,
    /gpt[\s-]?3\.5/i,
  ],
  gemini: [
    /gemini[\s-]?pro/i,
    /gemini[\s-]?ultra/i,
    /gemini[\s-]?1\.5/i,
    /gemini[\s-]?1\.0/i,
  ],
  grok: [
    /grok[\s-]?2/i,
    /grok[\s-]?1/i,
  ],
};

/**
 * Extract comprehensive metadata from prompt content
 */
export function extractMetadata(content: string, platform: Platform, url?: string): ExtractedMetadata {
  const suggestedTitle = generateTitle(content);
  const suggestedCategory = categorizePrompt(content);
  const suggestedTags = suggestTags(content);
  const detectedModel = detectModel(content, platform, url);
  const detectedLanguages = detectProgrammingLanguages(content);
  const promptType = detectPromptType(content);
  const keywords = extractKeywords(content, 5);

  const result: ExtractedMetadata = {
    suggestedTitle,
    suggestedCategory,
    suggestedTags,
    promptType,
    keywords,
  };

  if (detectedModel) {
    result.detectedModel = detectedModel;
  }

  if (detectedLanguages.length > 0) {
    result.detectedLanguages = detectedLanguages;
  }

  return result;
}

/**
 * Generate title from content (first 50 chars, smart truncation)
 */
export function generateTitle(content: string): string {
  // Clean content
  const cleaned = content.trim();

  if (cleaned.length === 0) {
    return 'Untitled Prompt';
  }

  // Check if there's a newline - use first line if so
  const hasNewline = cleaned.includes('\n');

  let title: string;
  if (hasNewline) {
    // Use first line
    title = cleaned.split('\n')[0]?.trim() || '';
  } else {
    // Use first sentence (split on period, exclamation, or question mark)
    title = cleaned.split(/[.!?]/)[0]?.trim() || cleaned;
  }

  // If still too long, truncate intelligently
  if (title.length > 60) {
    // Try to truncate at word boundary
    const truncated = title.substring(0, 60);
    const lastSpace = truncated.lastIndexOf(' ');
    title = lastSpace > 30 ? truncated.substring(0, lastSpace) : truncated;
    title += '...';
  }

  return title || 'Untitled Prompt';
}

/**
 * Categorize prompt based on content analysis
 */
export function categorizePrompt(content: string): PromptCategory {
  const lower = content.toLowerCase();

  // Check for conversation first (simple greetings, etc.)
  const conversationIndicators = ['hello', 'hi there', 'hey', 'greetings'];
  if (conversationIndicators.some(ind => lower.includes(ind)) && lower.length < 50) {
    return 'conversation';
  }

  // Check for analysis indicators (before checking code to catch "analyze algorithm")
  const analysisKeywords = ['analyze', 'analysis', 'evaluate', 'compare', 'assess', 'review', 'examine'];
  if (analysisKeywords.some(kw => lower.includes(kw))) {
    return 'analysis';
  }

  // Check for code-related content
  if (hasCodeBlock(content) || detectProgrammingLanguages(content).length > 0) {
    return 'coding';
  }

  // Check for technical indicators (before creative to catch "design architecture")
  const technicalKeywords = ['technical', 'architecture', 'system', 'infrastructure', 'api', 'database', 'microservices'];
  if (technicalKeywords.some(kw => lower.includes(kw))) {
    return 'technical';
  }

  // Check for writing indicators
  const writingKeywords = ['write', 'essay', 'article', 'blog', 'story', 'paragraph', 'draft'];
  if (writingKeywords.some(kw => lower.includes(kw))) {
    return 'writing';
  }

  // Check for creative indicators
  const creativeKeywords = ['creative', 'imagine', 'brainstorm', 'idea', 'concept'];
  if (creativeKeywords.some(kw => lower.includes(kw))) {
    return 'creative';
  }

  // Check for academic indicators
  const academicKeywords = ['research', 'study', 'thesis', 'paper', 'academic', 'scientific'];
  if (academicKeywords.some(kw => lower.includes(kw))) {
    return 'academic';
  }

  // Check for business indicators
  const businessKeywords = ['business', 'marketing', 'sales', 'strategy', 'proposal', 'report'];
  if (businessKeywords.some(kw => lower.includes(kw))) {
    return 'business';
  }

  // Check for conversational prompts
  const conversationalPatterns = ['chat', 'talk', 'discuss', 'conversation', 'tell me about'];
  if (conversationalPatterns.some(ind => lower.includes(ind))) {
    return 'conversation';
  }

  return 'other';
}

/**
 * Suggest tags based on content analysis
 */
export function suggestTags(content: string): TagSuggestion[] {
  const suggestions: TagSuggestion[] = [];
  const lower = content.toLowerCase();

  // Detect programming languages
  const languages = detectProgrammingLanguages(content);
  for (const lang of languages) {
    suggestions.push({
      tag: lang,
      confidence: 90,
      reason: 'Programming language detected',
    });
  }

  // Detect common frameworks/tools
  const frameworks = detectFrameworks(content);
  for (const framework of frameworks) {
    suggestions.push({
      tag: framework.name,
      confidence: framework.confidence,
      reason: 'Framework/tool detected',
    });
  }

  // Detect domain-specific tags
  if (hasCodeBlock(content)) {
    suggestions.push({
      tag: 'code',
      confidence: 95,
      reason: 'Code block present',
    });
  }

  // Add category-based tags
  const category = categorizePrompt(content);
  if (category !== 'other') {
    suggestions.push({
      tag: category,
      confidence: 80,
      reason: 'Based on content category',
    });
  }

  // Detect question type
  if (lower.includes('how to') || lower.includes('how do')) {
    suggestions.push({
      tag: 'how-to',
      confidence: 85,
      reason: 'How-to question detected',
    });
  }

  // Detect debugging/troubleshooting
  if (lower.includes('error') || lower.includes('bug') || lower.includes('fix') || lower.includes('debug')) {
    suggestions.push({
      tag: 'debugging',
      confidence: 85,
      reason: 'Debugging keywords detected',
    });
  }

  // Sort by confidence
  return suggestions.sort((a, b) => b.confidence - a.confidence);
}

/**
 * Detect AI model from content or URL
 */
export function detectModel(content: string, platform: Platform, url?: string): string | undefined {
  const combined = `${content} ${url || ''}`.toLowerCase();
  const patterns = MODEL_PATTERNS[platform] || [];

  for (const pattern of patterns) {
    const match = combined.match(pattern);
    if (match) {
      return match[0];
    }
  }

  return undefined;
}

/**
 * Detect programming languages mentioned in content
 */
export function detectProgrammingLanguages(content: string): string[] {
  const lower = content.toLowerCase();
  const words = lower.split(/\W+/); // Split into words
  const detected: string[] = [];

  // Context keywords that suggest programming discussion
  const programmingContext = ['code', 'function', 'class', 'program', 'script', 'data', 'analysis', 'compare', 'using', 'with'];
  const hasContext = programmingContext.some(word => words.includes(word));

  for (const [language, keywords] of Object.entries(LANGUAGE_KEYWORDS)) {
    const matches = keywords.filter(kw => lower.includes(kw));
    const score = matches.length;

    // Check if language name appears as a whole word
    const languageNameWords = [language, language.substring(0, 2)];
    const hasLanguageName = languageNameWords.some(name => words.includes(name));

    // Require 2+ matches, OR (language name + programming context)
    if (score >= 2 || (score >= 1 && hasLanguageName && hasContext)) {
      detected.push(language);
    }
  }

  return detected;
}

/**
 * Detect frameworks and tools
 */
function detectFrameworks(content: string): Array<{ name: string; confidence: number }> {
  const lower = content.toLowerCase();
  const frameworks: Array<{ name: string; confidence: number }> = [];

  const frameworkPatterns = [
    { name: 'react', keywords: ['react', 'jsx', 'usestate', 'useeffect', 'component'], confidence: 90 },
    { name: 'vue', keywords: ['vue', 'vuex', 'nuxt'], confidence: 90 },
    { name: 'angular', keywords: ['angular', 'ng-', '@angular'], confidence: 90 },
    { name: 'express', keywords: ['express', 'app.get', 'app.post'], confidence: 85 },
    { name: 'django', keywords: ['django', 'models.', 'views.'], confidence: 85 },
    { name: 'flask', keywords: ['flask', '@app.route'], confidence: 85 },
    { name: 'tensorflow', keywords: ['tensorflow', 'tf.'], confidence: 85 },
    { name: 'pytorch', keywords: ['pytorch', 'torch.'], confidence: 85 },
    { name: 'docker', keywords: ['docker', 'dockerfile', 'container'], confidence: 80 },
    { name: 'kubernetes', keywords: ['kubernetes', 'k8s', 'kubectl'], confidence: 80 },
  ];

  for (const pattern of frameworkPatterns) {
    const matches = pattern.keywords.filter(kw => lower.includes(kw)).length;
    if (matches >= 1) {
      frameworks.push({
        name: pattern.name,
        confidence: pattern.confidence,
      });
    }
  }

  return frameworks;
}

/**
 * Detect prompt type (question, instruction, or conversation)
 */
export function detectPromptType(content: string): 'question' | 'instruction' | 'conversation' | 'other' {
  const lower = content.toLowerCase();

  // Check for explicit conversational patterns first
  const conversationPatterns = ["let's chat", "let's talk", "let's discuss", 'discuss', 'chat about', 'talk about'];
  if (conversationPatterns.some(pattern => lower.includes(pattern))) {
    return 'conversation';
  }

  // Check for question indicators
  const questionScore = QUESTION_INDICATORS.filter(ind => lower.includes(ind)).length;

  // Check for instruction indicators
  const instructionScore = INSTRUCTION_INDICATORS.filter(ind => lower.includes(ind)).length;

  // Check if it ends with question mark
  const endsWithQuestion = content.trim().endsWith('?');

  if (endsWithQuestion || questionScore > instructionScore) {
    return 'question';
  }

  if (instructionScore > 0) {
    return 'instruction';
  }

  return 'other';
}

/**
 * Extract top keywords using simple TF-IDF-like approach
 */
export function extractKeywords(content: string, limit = 10): string[] {
  // Tokenize and clean
  const words = content
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3 && !STOP_WORDS.has(word));

  // Count frequency with boosting for important terms
  const frequency = new Map<string, number>();
  const importantTerms = new Set(['react', 'typescript', 'javascript', 'python', 'authentication', 'component', 'function']);

  for (const word of words) {
    const baseCount = (frequency.get(word) || 0) + 1;
    // Boost important technical terms
    const boostedCount = importantTerms.has(word) ? baseCount + 0.5 : baseCount;
    frequency.set(word, boostedCount);
  }

  // Sort by frequency and take top N
  const sorted = Array.from(frequency.entries())
    .sort((a, b) => {
      // Sort by frequency first
      if (b[1] !== a[1]) return b[1] - a[1];
      // Then by length (longer words first) for tie-breaking
      return b[0].length - a[0].length;
    })
    .slice(0, limit)
    .map(([word]) => word);

  return sorted;
}

/**
 * Check if content has code block
 */
function hasCodeBlock(content: string): boolean {
  return content.includes('```') ||
         content.includes('function ') ||
         content.includes('class ') ||
         content.includes('const ') ||
         content.includes('let ') ||
         content.includes('def ') ||
         /^\s{4,}/m.test(content); // Indented code
}

logger.debug('Metadata extractor initialized');
