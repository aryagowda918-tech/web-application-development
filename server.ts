import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { extractText, extractTextItems } from 'unpdf';
import {
  canonicalizeTopicLabels,
  computeAnalysisMetrics,
  deduplicateQuestionsWithinPaper,
  normalizeCategory,
  normalizeLabel,
  slugify,
} from './src/utils/analytics.ts';
import type {
  AIInsights,
  AnalysisMetrics,
  AnalysisRecord,
  AnalyzedQuestion,
  PaperSummary,
} from './src/types/analysis.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// ---------------- In-memory IP Rate Limiter ----------------
interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip =
      (req.headers['x-forwarded-for']?.toString().split(',')[0] || '').trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const now = Date.now();
    const existing = rateBuckets.get(ip);

    if (!existing || now > existing.resetAt) {
      rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
      if (rateBuckets.size > 2000) {
        for (const [key, bucket] of rateBuckets.entries()) {
          if (now > bucket.resetAt) rateBuckets.delete(key);
        }
      }
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests in a short period. Please wait a minute before trying again.',
      });
      return;
    }

    existing.count += 1;
    next();
  };
}

// ---------------- Request Validation Schemas ----------------
const PaperPayloadSchema = z.object({
  id: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(200),
  year: z.coerce.number().int().min(1950).max(2100),
  sourceType: z.enum(['paste', 'pdf', 'txt']),
  fileName: z.string().trim().max(260).optional(),
  rawText: z.string().trim().min(15, 'Each paper must contain at least 15 characters of text.').max(120000),
});

const AnalyzeRequestSchema = z.object({
  subject: z.string().trim().min(2, 'Please enter a subject name.').max(160),
  papers: z.array(PaperPayloadSchema).min(1, 'Add at least one question paper.').max(20, 'Maximum 20 papers per analysis.'),
});

const AnalyzedQuestionSchema = z.object({
  id: z.string().min(1).max(120),
  paperId: z.string().min(1).max(120),
  paperTitle: z.string().min(1).max(200),
  year: z.coerce.number().int().min(1950).max(2100),
  questionNumber: z.string().max(40),
  originalText: z.string().min(3).max(8000),
  topic: z.string().min(1).max(160),
  chapter: z.string().min(1).max(160),
  category: z.string().min(1).max(60),
  confidence: z.coerce.number().min(0).max(1),
  similarityGroupId: z.string().max(120),
  similarityLabel: z.string().max(240),
  marks: z.coerce.number().nullable().optional(),
});

const InsightsRequestSchema = z.object({
  subject: z.string().trim().min(2).max(160),
  papers: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        title: z.string().min(1).max(200),
        year: z.coerce.number().int().min(1950).max(2100),
        sourceType: z.enum(['paste', 'pdf', 'txt']),
        fileName: z.string().max(260).optional(),
        questionCount: z.coerce.number().int().min(0),
        characterCount: z.coerce.number().int().min(0),
      })
    )
    .min(1)
    .max(30),
  questions: z.array(AnalyzedQuestionSchema).min(1).max(800),
});

// ---------------- Gemini Helpers ----------------
function extractErrorDetails(err: unknown): { status: number; message: string; retryable: boolean } {
  const anyErr = err as { status?: number; code?: number | string; message?: string };
  const rawMessage = typeof anyErr?.message === 'string' ? anyErr.message : 'Unexpected analysis error.';
  const status = typeof anyErr?.status === 'number' ? anyErr.status : 500;
  const upper = rawMessage.toUpperCase();

  if (
    status === 401 ||
    status === 403 ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY NOT VALID')
  ) {
    return {
      status: 403,
      message:
        'Gemini API authentication failed. Please check or configure your API key in Settings > Secrets and try again.',
      retryable: false,
    };
  }

  if (status === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota was reached. Please wait a moment and try again, or verify your API key in Settings > Secrets.',
      retryable: true,
    };
  }

  if (status === 404 || upper.includes('NOT_FOUND')) {
    return {
      status: 502,
      message: 'The configured Gemini model could not be reached. Please try again shortly.',
      retryable: false,
    };
  }

  if (status >= 500 || upper.includes('UNAVAILABLE') || upper.includes('DEADLINE_EXCEEDED') || upper.includes('TIMEOUT')) {
    return {
      status: 503,
      message: 'The AI service is temporarily unavailable. Please retry in a few seconds.',
      retryable: true,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: 'Unable to complete AI analysis for the submitted text. Please review the input and try again.',
    retryable: false,
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const details = extractErrorDetails(err);
      if (!details.retryable || attempt === maxAttempts) {
        throw err;
      }
      const delayMs = Math.min(800 * attempt + Math.floor(Math.random() * 250), 2500);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

function parseJsonSafely<T>(rawText: string | undefined): T {
  const text = (rawText || '').trim();
  if (!text) {
    throw new Error('MALFORMED_AI_RESPONSE: Empty response from Gemini.');
  }
  const stripped = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as T;
  } catch {
    // Attempt extracting the outermost JSON object/array as a safe recovery
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        // fall through
      }
    }
    throw new Error('MALFORMED_AI_RESPONSE: Could not parse structured JSON returned by Gemini.');
  }
}

interface RawExtractedQuestion {
  paperId?: string;
  paperYear?: number;
  questionNumber?: string;
  originalText?: string;
  topic?: string;
  chapter?: string;
  category?: string;
  confidence?: number;
  similarityGroupId?: string;
  similarityLabel?: string;
  marks?: number | null;
}

const QUESTION_EXTRACTION_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      description: 'List of distinct examination questions extracted and classified from the submitted papers.',
      items: {
        type: 'object',
        properties: {
          paperId: { type: 'string', description: 'Exact paperId provided in the input.' },
          paperYear: { type: 'integer', description: 'Academic year of the question paper.' },
          questionNumber: { type: 'string', description: 'Question identifier such as Q1, 2a, 5b.' },
          originalText: { type: 'string', description: 'Clean verbatim wording of the question.' },
          topic: {
            type: 'string',
            description: 'Concise canonical topic name (2-5 words, Title Case). Reuse identical names for the same concept across all papers.',
          },
          chapter: {
            type: 'string',
            description: 'Concise canonical chapter or syllabus unit name (2-4 words, Title Case). Reuse identical names across all papers.',
          },
          category: {
            type: 'string',
            enum: [
              'Conceptual',
              'Derivation',
              'Numerical',
              'Application',
              'Comparison',
              'Definition',
              'Algorithm & Design',
              'Short Answer',
            ],
            description: 'Primary cognitive/question format category.',
          },
          confidence: {
            type: 'number',
            description: 'Classification confidence score strictly between 0.0 and 1.0.',
          },
          similarityGroupId: {
            type: 'string',
            description:
              'Lowercase kebab-case slug. Assign the EXACT same slug to genuinely similar or repeated questions across or within papers; assign a distinct slug to unique questions.',
          },
          similarityLabel: {
            type: 'string',
            description: 'Short plain-English phrase describing the core question pattern (4-10 words).',
          },
          marks: {
            type: 'number',
            description: 'Marks explicitly stated for this question; omit if not mentioned.',
          },
        },
        required: [
          'paperId',
          'paperYear',
          'questionNumber',
          'originalText',
          'topic',
          'chapter',
          'category',
          'confidence',
          'similarityGroupId',
          'similarityLabel',
        ],
      },
    },
  },
  required: ['questions'],
};

const INSIGHTS_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: {
      type: 'string',
      description: 'Concise 2-3 sentence summary grounded strictly in the provided statistics.',
    },
    methodologyNote: {
      type: 'string',
      description: 'Brief note stating frequencies were calculated from submitted papers and do not predict future exam questions.',
    },
    mostFrequentTopics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          historicalCount: { type: 'integer' },
          observation: { type: 'string' },
        },
        required: ['topic', 'historicalCount', 'observation'],
      },
    },
    consistentTopics: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          years: { type: 'array', items: { type: 'integer' } },
          explanation: { type: 'string' },
        },
        required: ['topic', 'years', 'explanation'],
      },
    },
    highAttentionChapters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          chapter: { type: 'string' },
          sharePercent: { type: 'number' },
          explanation: { type: 'string' },
        },
        required: ['chapter', 'sharePercent', 'explanation'],
      },
    },
    repeatedPatterns: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          pattern: { type: 'string' },
          occurrences: { type: 'integer' },
          explanation: { type: 'string' },
        },
        required: ['pattern', 'occurrences', 'explanation'],
      },
    },
    revisionPriorities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          priority: { type: 'string', enum: ['High', 'Medium', 'Foundational'] },
          area: { type: 'string' },
          rationale: { type: 'string' },
        },
        required: ['priority', 'area', 'rationale'],
      },
    },
    historicalVsProbabilityNote: {
      type: 'string',
      description: 'Clear 2-4 sentence explanation distinguishing observed historical frequency from future examination probability.',
    },
  },
  required: [
    'executiveSummary',
    'methodologyNote',
    'mostFrequentTopics',
    'consistentTopics',
    'highAttentionChapters',
    'repeatedPatterns',
    'revisionPriorities',
    'historicalVsProbabilityNote',
  ],
};

async function extractAndClassifyBatch(
  subject: string,
  papers: Array<z.infer<typeof PaperPayloadSchema>>,
  existingVocabulary: { topics: string[]; chapters: string[]; similarityGroups: Array<{ id: string; label: string }> }
): Promise<RawExtractedQuestion[]> {
  const vocabHint =
    existingVocabulary.topics.length > 0
      ? `\nReuse these established canonical labels whenever a question matches the same concept:\n- Topics: ${existingVocabulary.topics.join(', ')}\n- Chapters: ${existingVocabulary.chapters.join(', ')}\n- Existing similarityGroupIds: ${existingVocabulary.similarityGroups.map((g) => `${g.id} (${g.label})`).join('; ')}\n`
      : '';

  const formattedPapers = papers
    .map(
      (p) =>
        `=== PAPER START ===\npaperId: ${p.id}\ntitle: ${p.title}\nyear: ${p.year}\nCONTENT:\n${p.rawText}\n=== PAPER END ===`
    )
    .join('\n\n');

  const systemInstruction = [
    'You are an academic examination paper parser and curriculum classifier for EXAMINEX.',
    'Extract every genuine examination question from the provided papers and return structured JSON matching the schema.',
    'Ignore university headers, seat numbers, general instructions, duration/date footers, "OR" dividers, and section titles.',
    'Split distinct numbered sub-questions (e.g., 1a and 1b) into separate entries when they test distinct questions or concepts; keep closely paired parts of a single question together.',
    'NEVER output exact duplicate copies of the same question from the same paper caused by repeated text or copy-paste artifacts.',
    'Use consistent, canonical, concise Title Case topic and chapter names across ALL papers so frequency counts group accurately.',
    'Assign the EXACT same similarityGroupId slug ONLY when two or more questions genuinely ask about the same repeated core problem/concept (even if phrased differently or with different input numbers).',
    'Never invent questions that are not present in the input text. Preserve the original question wording cleanly.',
    'Set confidence strictly between 0.0 and 1.0 reflecting how clear and unambiguous the topic classification is.',
  ].join(' ');

  const prompt = `Subject: ${subject}${vocabHint}\n\nExtract and classify all examination questions from the following ${papers.length} paper(s):\n\n${formattedPapers}`;

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: QUESTION_EXTRACTION_SCHEMA,
      },
    })
  );

  const parsed = parseJsonSafely<{ questions?: RawExtractedQuestion[] }>(interaction.output_text);
  if (!parsed || !Array.isArray(parsed.questions)) {
    throw new Error('MALFORMED_AI_RESPONSE: Missing questions array in structured output.');
  }
  return parsed.questions;
}

function reconcileInsights(raw: Partial<AIInsights>, metrics: AnalysisMetrics): AIInsights {
  const topicLookup = new Map(metrics.topicStats.map((t) => [t.topic.toLowerCase(), t]));
  const chapterLookup = new Map(metrics.chapterStats.map((c) => [c.chapter.toLowerCase(), c]));
  const groupLookup = new Map(metrics.similarityGroups.map((g) => [g.label.toLowerCase(), g]));

  const mostFrequentTopics = (Array.isArray(raw.mostFrequentTopics) ? raw.mostFrequentTopics : [])
    .map((item) => {
      const matched = topicLookup.get((item.topic || '').trim().toLowerCase());
      if (!matched) return null;
      return {
        topic: matched.topic,
        historicalCount: matched.count,
        observation: normalizeLabel(item.observation || '', 'Frequently represented in the submitted papers.'),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .slice(0, 5);

  const consistentTopics = (Array.isArray(raw.consistentTopics) ? raw.consistentTopics : [])
    .map((item) => {
      const matched = topicLookup.get((item.topic || '').trim().toLowerCase());
      if (!matched || matched.years.length < 2) return null;
      return {
        topic: matched.topic,
        years: matched.years,
        explanation: normalizeLabel(item.explanation || '', 'Appeared across multiple examined academic years.'),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .slice(0, 6);

  const highAttentionChapters = (Array.isArray(raw.highAttentionChapters) ? raw.highAttentionChapters : [])
    .map((item) => {
      const matched = chapterLookup.get((item.chapter || '').trim().toLowerCase());
      if (!matched) return null;
      return {
        chapter: matched.chapter,
        sharePercent: matched.percentage,
        explanation: normalizeLabel(item.explanation || '', 'Accounted for a notable share of analyzed questions.'),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .slice(0, 5);

  const repeatedPatterns = (Array.isArray(raw.repeatedPatterns) ? raw.repeatedPatterns : [])
    .map((item) => {
      const matched = groupLookup.get((item.pattern || '').trim().toLowerCase());
      if (!matched) return null;
      return {
        pattern: matched.label,
        occurrences: matched.count,
        explanation: normalizeLabel(item.explanation || '', 'Similar phrasing or core task recurred across questions.'),
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .slice(0, 6);

  const revisionPriorities = (Array.isArray(raw.revisionPriorities) ? raw.revisionPriorities : [])
    .slice(0, 6)
    .map((item) => ({
      priority:
        item.priority === 'High' || item.priority === 'Medium' || item.priority === 'Foundational'
          ? item.priority
          : 'Medium',
      area: normalizeLabel(item.area || '', 'Core Syllabus Area'),
      rationale: normalizeLabel(item.rationale || '', 'Prioritized based on observed historical coverage.'),
    }));

  return {
    executiveSummary: normalizeLabel(
      raw.executiveSummary || '',
      `Analyzed ${metrics.totalQuestions} questions across ${metrics.totalPapers} paper(s) (${metrics.yearRangeLabel}) spanning ${metrics.uniqueTopics} unique topics.`
    ),
    methodologyNote: normalizeLabel(
      raw.methodologyNote || '',
      'All topic counts, percentages, and yearly trends are calculated directly from the extracted questions. These insights summarize historical patterns and do not predict future examination questions.'
    ),
    mostFrequentTopics:
      mostFrequentTopics.length > 0
        ? mostFrequentTopics
        : metrics.top5Topics.map((t) => ({
            topic: t.topic,
            historicalCount: t.count,
            observation: `Appeared ${t.count} time${t.count === 1 ? '' : 's'} (${t.percentage}%) across ${t.years.join(', ')}.`,
          })),
    consistentTopics:
      consistentTopics.length > 0
        ? consistentTopics
        : metrics.yearComparison.repeatedAcrossYears.slice(0, 4).map((t) => ({
            topic: t.topic,
            years: t.years,
            explanation: `Recorded in ${t.years.length} examined year${t.years.length === 1 ? '' : 's'} (${t.years.join(', ')}) with ${t.count} total question${t.count === 1 ? '' : 's'}.`,
          })),
    highAttentionChapters:
      highAttentionChapters.length > 0
        ? highAttentionChapters
        : metrics.chapterStats.slice(0, 3).map((c) => ({
            chapter: c.chapter,
            sharePercent: c.percentage,
            explanation: `Contains ${c.count} question${c.count === 1 ? '' : 's'} across ${c.uniqueTopics} topic${c.uniqueTopics === 1 ? '' : 's'}.`,
          })),
    repeatedPatterns:
      repeatedPatterns.length > 0
        ? repeatedPatterns
        : metrics.similarityGroups.slice(0, 5).map((g) => ({
            pattern: g.label,
            occurrences: g.count,
            explanation: `Detected ${g.count} similar questions under ${g.topic} across ${g.years.join(', ')}.`,
          })),
    revisionPriorities:
      revisionPriorities.length > 0
        ? revisionPriorities
        : [
            {
              priority: 'High',
              area: metrics.top5Topics.slice(0, 3).map((t) => t.topic).join(', ') || 'Core Topics',
              rationale: 'Represented the largest share of questions in the submitted papers.',
            },
          ],
    historicalVsProbabilityNote: normalizeLabel(
      raw.historicalVsProbabilityNote || '',
      'Historical frequency reflects only how often topics appeared in the submitted past papers. It does not measure or predict the probability of a topic appearing on a future exam, because examiners can rotate coverage, revise syllabi, or emphasize previously unasked topics. Prepare alongside your complete official syllabus.'
    ),
  };
}

async function generateGroundedInsights(subject: string, metrics: AnalysisMetrics): Promise<AIInsights> {
  const statsPayload = {
    subject,
    totalPapers: metrics.totalPapers,
    totalQuestions: metrics.totalQuestions,
    uniqueTopics: metrics.uniqueTopics,
    uniqueChapters: metrics.uniqueChapters,
    years: metrics.years,
    topTopics: metrics.topicStats.slice(0, 12).map((t) => ({
      topic: t.topic,
      chapter: t.chapter,
      count: t.count,
      percentage: t.percentage,
      years: t.years,
      trend: t.trend,
    })),
    chapters: metrics.chapterStats.map((c) => ({
      chapter: c.chapter,
      count: c.count,
      percentage: c.percentage,
      uniqueTopics: c.uniqueTopics,
    })),
    repeatedQuestionPatterns: metrics.similarityGroups.slice(0, 10).map((g) => ({
      pattern: g.label,
      topic: g.topic,
      occurrences: g.count,
      years: g.years,
    })),
    newlyAppearingTopics: metrics.yearComparison.newlyAppearing.map((t) => t.topic),
    notAppearedRecentlyTopics: metrics.yearComparison.notAppearedRecently.map((t) => ({
      topic: t.topic,
      lastSeenYear: t.lastSeenYear,
      count: t.count,
    })),
  };

  const systemInstruction = [
    'You are an objective academic study analyst for EXAMINEX.',
    'Generate clear, insightful, practical study guidance strictly grounded in the provided verified statistics JSON.',
    'CRITICAL RULES:',
    '1. NEVER invent, alter, or fabricate numbers, counts, years, topics, or chapters. Only cite exact numbers from the provided JSON.',
    '2. NEVER claim to predict actual upcoming examination questions, never use certainty phrases like "will definitely appear", "guaranteed", or "likely to be asked".',
    '3. Clearly distinguish observed historical frequency from future examination probability.',
    '4. If repeatedQuestionPatterns is empty, return an empty array for repeatedPatterns.',
    '5. If only 1 year of papers is provided, return an empty array for consistentTopics and note in the summary that multi-year papers are needed to measure consistency.',
    '6. Keep tone scholarly, helpful, concise, and tailored for college students preparing for exams.',
  ].join(' ');

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      system_instruction: systemInstruction,
      input: `Verified historical examination statistics:\n${JSON.stringify(statsPayload, null, 2)}`,
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: INSIGHTS_SCHEMA,
      },
    })
  );

  const parsed = parseJsonSafely<Partial<AIInsights>>(interaction.output_text);
  return reconcileInsights(parsed, metrics);
}

// ---------------- PDF Text Extraction Helper ----------------
async function extractPdfTextPreservingLines(buffer: Buffer): Promise<{ text: string; pageCount: number }> {
  const bytes = new Uint8Array(buffer);
  try {
    const { totalPages, items } = await extractTextItems(bytes);
    const pageTexts: string[] = [];

    for (const pageItems of items) {
      if (!pageItems || pageItems.length === 0) continue;
      const lines: string[] = [];
      let currentLine = '';
      let lastY: number | null = null;

      for (const item of pageItems) {
        const piece = item.str;
        if (lastY !== null && Math.abs(item.y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = piece;
        } else {
          if (currentLine && piece && !currentLine.endsWith(' ') && !piece.startsWith(' ')) {
            currentLine += ' ' + piece;
          } else {
            currentLine += piece;
          }
        }
        lastY = item.y;
        if (item.hasEOL) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = '';
          lastY = null;
        }
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      if (lines.length > 0) pageTexts.push(lines.join('\n'));
    }

    const joined = pageTexts.join('\n\n').replace(/[ \t]{2,}/g, ' ').trim();
    if (joined.length > 0) {
      return { text: joined, pageCount: totalPages };
    }
  } catch {
    // Fall back to standard extractText
  }

  const fallback = await extractText(bytes, { mergePages: false });
  const joined = fallback.text
    .map((page) => page.trim())
    .filter(Boolean)
    .join('\n\n');
  return { text: joined, pageCount: fallback.totalPages };
}

async function extractPdfWithGeminiOcr(buffer: Buffer): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('PERMISSION_DENIED: GEMINI_API_KEY is not configured.');
  }
  const base64 = buffer.toString('base64');
  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: MODEL_NAME,
      store: false,
      system_instruction:
        'Transcribe the readable text of this examination question paper PDF accurately in plain text. Preserve question numbering and line breaks. Do not answer the questions or add commentary.',
      input: [
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: base64,
        },
        {
          type: 'text',
          text: 'Extract all examination questions and visible text from this PDF cleanly.',
        },
      ],
      generation_config: {
        thinking_level: 'low',
      },
    })
  );
  return (interaction.output_text || '').trim();
}

// ---------------- Express App Setup ----------------
const app = express();
app.set('trust proxy', 1);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(express.json({ limit: '6mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_BYTES,
    files: 1,
  },
});

const analyzeLimiter = createRateLimiter(25, 15 * 60 * 1000);
const extractLimiter = createRateLimiter(60, 15 * 60 * 1000);

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/extract-pdf', extractLimiter, (req, res) => {
  upload.single('file')(req, res, async (uploadErr: unknown) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'PDF exceeds the 10 MB size limit.' });
        return;
      }
      res.status(400).json({ error: 'Could not read the uploaded file. Please upload a valid PDF.' });
      return;
    }

    const file = req.file;
    if (!file || !file.buffer || file.buffer.length === 0) {
      res.status(400).json({ error: 'No PDF file was uploaded.' });
      return;
    }

    const safeName = path.basename(file.originalname || 'document.pdf');
    const isPdfExt = safeName.toLowerCase().endsWith('.pdf');
    const isPdfMime = file.mimetype === 'application/pdf' || file.mimetype === 'application/octet-stream';
    const hasMagicHeader = file.buffer.subarray(0, 5).toString('ascii') === '%PDF-';

    if (!isPdfExt || !isPdfMime || !hasMagicHeader) {
      res.status(400).json({ error: 'Invalid file format. Please upload a genuine PDF document (.pdf).' });
      return;
    }

    const useOcr = req.query.ocr === 'true';

    try {
      if (useOcr) {
        const ocrText = await extractPdfWithGeminiOcr(file.buffer);
        res.json({
          fileName: safeName,
          text: ocrText,
          pageCount: null,
          isLikelyScanned: ocrText.length < 30,
          method: 'ocr',
        });
        return;
      }

      const { text, pageCount } = await extractPdfTextPreservingLines(file.buffer);
      const isLikelyScanned = text.replace(/\s+/g, '').length < 40;
      res.json({
        fileName: safeName,
        text,
        pageCount,
        isLikelyScanned,
        method: 'text',
      });
    } catch (err) {
      if (useOcr) {
        const details = extractErrorDetails(err);
        res.status(details.status).json({ error: details.message });
        return;
      }
      res.status(422).json({
        error:
          'Unable to extract text from this PDF. It may be password-protected, corrupted, or scanned as images. Try AI OCR extraction or paste the questions directly.',
      });
    }
  });
});

app.post('/api/analyze', analyzeLimiter, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(403).json({
      error:
        'Gemini API key is not configured on the server. Please add your key in Settings > Secrets and try again.',
    });
    return;
  }

  const parsedBody = AnalyzeRequestSchema.safeParse(req.body);
  if (!parsedBody.success) {
    const firstIssue = parsedBody.error.issues[0]?.message || 'Invalid analysis request payload.';
    res.status(400).json({ error: firstIssue });
    return;
  }

  const { subject, papers } = parsedBody.data;
  const paperMap = new Map(papers.map((p) => [p.id, p]));

  try {
    // Group papers into manageable batches (~30,000 chars each) so cross-paper normalization
    // works smoothly while avoiding oversized structured JSON outputs.
    const batches: Array<Array<z.infer<typeof PaperPayloadSchema>>> = [];
    let currentBatch: Array<z.infer<typeof PaperPayloadSchema>> = [];
    let currentChars = 0;

    for (const paper of papers) {
      if (currentBatch.length > 0 && currentChars + paper.rawText.length > 30000) {
        batches.push(currentBatch);
        currentBatch = [];
        currentChars = 0;
      }
      currentBatch.push(paper);
      currentChars += paper.rawText.length;
    }
    if (currentBatch.length > 0) batches.push(currentBatch);

    const vocabulary = {
      topics: new Set<string>(),
      chapters: new Set<string>(),
      similarityGroups: new Map<string, string>(),
    };

    const rawQuestions: RawExtractedQuestion[] = [];
    for (const batch of batches) {
      const batchResult = await extractAndClassifyBatch(subject, batch, {
        topics: Array.from(vocabulary.topics).slice(0, 80),
        chapters: Array.from(vocabulary.chapters).slice(0, 30),
        similarityGroups: Array.from(vocabulary.similarityGroups.entries())
          .slice(0, 80)
          .map(([id, label]) => ({ id, label })),
      });
      for (const q of batchResult) {
        rawQuestions.push(q);
        if (q.topic) vocabulary.topics.add(q.topic.trim());
        if (q.chapter) vocabulary.chapters.add(q.chapter.trim());
        if (q.similarityGroupId && q.similarityLabel) {
          const slug = slugify(q.similarityGroupId);
          if (slug) vocabulary.similarityGroups.set(slug, q.similarityLabel.trim());
        }
      }
    }

    if (rawQuestions.length === 0) {
      res.status(422).json({
        error:
          'No examination questions could be identified in the submitted text. Please check that the text contains readable questions and try again.',
      });
      return;
    }

    // Normalize extracted records strictly against submitted paper metadata
    const normalized: AnalyzedQuestion[] = rawQuestions
      .map((q, index) => {
        const matchedPaper = (q.paperId && paperMap.get(q.paperId)) || papers[0];
        const originalText = (q.originalText || '').replace(/\s+/g, ' ').trim();
        const topic = normalizeLabel(q.topic || '', 'General Topic');
        const chapter = normalizeLabel(q.chapter || '', 'General');
        const rawSlug = slugify(q.similarityGroupId || '');
        const id = `q-${matchedPaper.id}-${index + 1}-${crypto.randomBytes(2).toString('hex')}`;
        const confidenceNum = Number(q.confidence);
        const confidence = Number.isFinite(confidenceNum)
          ? Math.round(Math.max(0.1, Math.min(1, confidenceNum > 1 ? confidenceNum / 100 : confidenceNum)) * 100) / 100
          : 0.75;
        const marksNum = q.marks === null || q.marks === undefined ? null : Number(q.marks);

        return {
          id,
          paperId: matchedPaper.id,
          paperTitle: matchedPaper.title,
          year: matchedPaper.year,
          questionNumber: normalizeLabel(q.questionNumber || `Q${index + 1}`, `Q${index + 1}`),
          originalText,
          topic,
          chapter,
          category: normalizeCategory(q.category || 'Conceptual'),
          confidence,
          similarityGroupId: rawSlug || `unique-${id}`,
          similarityLabel: normalizeLabel(q.similarityLabel || topic, topic),
          marks: marksNum !== null && Number.isFinite(marksNum) && marksNum > 0 && marksNum <= 500 ? marksNum : null,
        };
      })
      .filter((q) => q.originalText.length >= 6);

    const canonicalized = canonicalizeTopicLabels(normalized);
    const { questions: deduplicated, duplicatesRemoved } = deduplicateQuestionsWithinPaper(canonicalized);

    if (deduplicated.length === 0) {
      res.status(422).json({
        error: 'No valid distinct questions remained after parsing. Please inspect your question paper text and retry.',
      });
      return;
    }

    const paperSummaries: PaperSummary[] = papers.map((p) => ({
      id: p.id,
      title: p.title,
      year: p.year,
      sourceType: p.sourceType,
      fileName: p.fileName,
      questionCount: deduplicated.filter((q) => q.paperId === p.id).length,
      characterCount: p.rawText.length,
    }));

    const metrics = computeAnalysisMetrics(deduplicated, paperSummaries);
    const insights = await generateGroundedInsights(subject, metrics);

    const record: AnalysisRecord = {
      id: `analysis-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      subject,
      createdAt: new Date().toISOString(),
      isDemo: false,
      papers: paperSummaries,
      questions: deduplicated,
      duplicatesRemoved,
      insights,
    };

    res.json({ analysis: record });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : '';
    if (rawMsg.startsWith('MALFORMED_AI_RESPONSE')) {
      res.status(502).json({
        error:
          'The AI returned a malformed response while structuring the questions. Please try analyzing again (or split very long papers into smaller entries).',
      });
      return;
    }
    const details = extractErrorDetails(err);
    res.status(details.status).json({ error: details.message });
  }
});

app.post('/api/insights', analyzeLimiter, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(403).json({
      error:
        'Gemini API key is not configured on the server. Please add your key in Settings > Secrets and try again.',
    });
    return;
  }

  const parsed = InsightsRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid analysis payload for generating insights.' });
    return;
  }

  try {
    const normalizedQuestions: AnalyzedQuestion[] = parsed.data.questions.map((q) => ({
      ...q,
      category: normalizeCategory(q.category),
      marks: q.marks ?? null,
    }));
    const metrics = computeAnalysisMetrics(normalizedQuestions, parsed.data.papers);
    const insights = await generateGroundedInsights(parsed.data.subject, metrics);
    res.json({ insights });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : '';
    if (rawMsg.startsWith('MALFORMED_AI_RESPONSE')) {
      res.status(502).json({
        error: 'The AI returned a malformed insights response. Please try regenerating.',
      });
      return;
    }
    const details = extractErrorDetails(err);
    res.status(details.status).json({ error: details.message });
  }
});

// ---------------- Vite Dev Middleware / Static Production ----------------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { index: false }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get('*', (_req, res) => {
        res.status(503).send('Application build not found. Run npm run build first.');
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EXAMINEX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
