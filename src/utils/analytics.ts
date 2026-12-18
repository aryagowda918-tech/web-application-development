import type {
  AnalysisMetrics,
  AnalyzedQuestion,
  ChapterStat,
  PaperSummary,
  QuestionCategory,
  SimilarityGroup,
  TopicStat,
  TopicTrend,
  TopicYearRow,
  YearStat,
} from '../types/analysis.ts';

const VALID_CATEGORIES = new Set<QuestionCategory>([
  'Conceptual',
  'Derivation',
  'Numerical',
  'Application',
  'Comparison',
  'Definition',
  'Algorithm & Design',
  'Short Answer',
]);

export function normalizeCategory(raw: string): QuestionCategory {
  const trimmed = (raw || '').trim();
  if (VALID_CATEGORIES.has(trimmed as QuestionCategory)) {
    return trimmed as QuestionCategory;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('deriv') || lower.includes('proof') || lower.includes('prove')) {
    return 'Derivation';
  }
  if (lower.includes('numer') || lower.includes('calc') || lower.includes('problem') || lower.includes('solve')) {
    return 'Numerical';
  }
  if (lower.includes('compar') || lower.includes('diff') || lower.includes('distinguish')) {
    return 'Comparison';
  }
  if (lower.includes('algo') || lower.includes('design') || lower.includes('code') || lower.includes('implement')) {
    return 'Algorithm & Design';
  }
  if (lower.includes('defin') || lower.includes('terminolog') || lower.includes('state')) {
    return 'Definition';
  }
  if (lower.includes('appli') || lower.includes('scenario') || lower.includes('case')) {
    return 'Application';
  }
  if (lower.includes('short') || lower.includes('brief')) {
    return 'Short Answer';
  }
  return 'Conceptual';
}

export function normalizeTextForDedup(text: string): string {
  return text
    .toLowerCase()
    .replace(/^(q\.?\s*\d+[a-z]?|\d+[a-z]?[.)]|\([a-z0-9]+\))\s*/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeLabel(text: string, fallback: string): string {
  const cleaned = (text || '').replace(/\s+/g, ' ').trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function tokenJaccard(a: string, b: string): number {
  const setA = new Set(a.split(' ').filter((w) => w.length > 2));
  const setB = new Set(b.split(' ').filter((w) => w.length > 2));
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const word of setA) {
    if (setB.has(word)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Removes duplicate entries inside the same paper unless they genuinely appear
 * under clearly distinct question numbers with differing wording.
 */
export function deduplicateQuestionsWithinPaper(
  questions: AnalyzedQuestion[]
): { questions: AnalyzedQuestion[]; duplicatesRemoved: number } {
  const kept: AnalyzedQuestion[] = [];
  let duplicatesRemoved = 0;
  const seenByPaper = new Map<string, Array<{ norm: string; qNum: string }>>();

  for (const q of questions) {
    const norm = normalizeTextForDedup(q.originalText);
    if (norm.length < 4) {
      duplicatesRemoved += 1;
      continue;
    }
    const qNum = q.questionNumber.toLowerCase().replace(/\s+/g, '').replace(/[.)]+$/, '');
    const bucket = seenByPaper.get(q.paperId) ?? [];

    let isDuplicate = false;
    for (const prev of bucket) {
      const sameNumber = qNum.length > 0 && prev.qNum === qNum;
      const missingNumber = qNum.length === 0 || prev.qNum.length === 0;
      const exactText = prev.norm === norm;
      const nearIdentical = exactText || tokenJaccard(prev.norm, norm) >= 0.94;

      if (exactText && (sameNumber || missingNumber)) {
        isDuplicate = true;
        break;
      }
      if (sameNumber && nearIdentical) {
        isDuplicate = true;
        break;
      }
      if (exactText && !sameNumber) {
        // Exact identical text inside one paper with sequential accidental repeat
        isDuplicate = true;
        break;
      }
    }

    if (isDuplicate) {
      duplicatesRemoved += 1;
    } else {
      bucket.push({ norm, qNum });
      seenByPaper.set(q.paperId, bucket);
      kept.push(q);
    }
  }

  return { questions: kept, duplicatesRemoved };
}

/**
 * Unifies case/punctuation variants of topics and chapters so counts aggregate cleanly.
 */
export function canonicalizeTopicLabels(questions: AnalyzedQuestion[]): AnalyzedQuestion[] {
  const topicCanonical = new Map<string, string>();
  const chapterCanonical = new Map<string, string>();

  for (const q of questions) {
    const tKey = normalizeLabel(q.topic, 'General Topic').toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
    if (!topicCanonical.has(tKey)) {
      topicCanonical.set(tKey, normalizeLabel(q.topic, 'General Topic'));
    }
    const cKey = normalizeLabel(q.chapter, 'General').toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
    if (!chapterCanonical.has(cKey)) {
      chapterCanonical.set(cKey, normalizeLabel(q.chapter, 'General'));
    }
  }

  return questions.map((q) => {
    const tKey = normalizeLabel(q.topic, 'General Topic').toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
    const cKey = normalizeLabel(q.chapter, 'General').toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
    return {
      ...q,
      topic: topicCanonical.get(tKey) ?? q.topic,
      chapter: chapterCanonical.get(cKey) ?? q.chapter,
    };
  });
}

function classifyTopicTrend(yearsAppeared: number[], allYears: number[]): TopicTrend {
  if (allYears.length <= 1) {
    return 'Single appearance';
  }
  const latestYear = allYears[allYears.length - 1];
  const lastSeen = yearsAppeared[yearsAppeared.length - 1];
  const firstSeen = yearsAppeared[0];

  const consistencyThreshold = allYears.length >= 4 ? Math.ceil(allYears.length * 0.75) : allYears.length;

  if (yearsAppeared.length >= consistencyThreshold) {
    return 'Consistent';
  }
  if (firstSeen === latestYear && yearsAppeared.length === 1) {
    return 'New';
  }
  if (lastSeen < latestYear) {
    return 'Absent recently';
  }
  if (yearsAppeared.length >= 2) {
    return 'Repeated';
  }
  return 'Single appearance';
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeAnalysisMetrics(
  questions: AnalyzedQuestion[],
  papers: PaperSummary[]
): AnalysisMetrics {
  const totalQuestions = questions.length;
  const paperIdsInQuestions = new Set(questions.map((q) => q.paperId));
  const totalPapers = papers.length > 0 ? papers.length : paperIdsInQuestions.size;

  const yearSet = new Set<number>();
  for (const p of papers) {
    if (Number.isFinite(p.year)) yearSet.add(p.year);
  }
  for (const q of questions) {
    if (Number.isFinite(q.year)) yearSet.add(q.year);
  }
  const years = Array.from(yearSet).sort((a, b) => a - b);
  const latestYear = years.length > 0 ? years[years.length - 1] : null;
  const yearRangeLabel =
    years.length === 0
      ? 'No years'
      : years.length === 1
      ? String(years[0])
      : `${years[0]}–${years[years.length - 1]}`;

  // Group by topic
  const topicBuckets = new Map<string, AnalyzedQuestion[]>();
  const chapterBuckets = new Map<string, AnalyzedQuestion[]>();
  const simBuckets = new Map<string, AnalyzedQuestion[]>();
  const categoryBuckets = new Map<string, number>();

  for (const q of questions) {
    const tList = topicBuckets.get(q.topic) ?? [];
    tList.push(q);
    topicBuckets.set(q.topic, tList);

    const cList = chapterBuckets.get(q.chapter) ?? [];
    cList.push(q);
    chapterBuckets.set(q.chapter, cList);

    const simKey = q.similarityGroupId ? q.similarityGroupId : q.id;
    const sList = simBuckets.get(simKey) ?? [];
    sList.push(q);
    simBuckets.set(simKey, sList);

    categoryBuckets.set(q.category, (categoryBuckets.get(q.category) ?? 0) + 1);
  }

  // Topic stats
  const topicStats: TopicStat[] = [];
  for (const [topic, list] of topicBuckets.entries()) {
    const yearsAppeared = Array.from(new Set(list.map((q) => q.year))).sort((a, b) => a - b);
    const paperIds = Array.from(new Set(list.map((q) => q.paperId)));
    const avgConfidence =
      list.length > 0
        ? list.reduce((sum, q) => sum + Math.max(0, Math.min(1, q.confidence)), 0) / list.length
        : 0;

    // Pick most common chapter associated with this topic
    const chCounts = new Map<string, number>();
    for (const q of list) {
      chCounts.set(q.chapter, (chCounts.get(q.chapter) ?? 0) + 1);
    }
    const primaryChapter =
      Array.from(chCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? list[0].chapter;

    topicStats.push({
      topic,
      chapter: primaryChapter,
      count: list.length,
      percentage: totalQuestions > 0 ? round1((list.length / totalQuestions) * 100) : 0,
      years: yearsAppeared,
      paperIds,
      avgConfidence: Math.round(avgConfidence * 100) / 100,
      questionIds: list.map((q) => q.id),
      trend: classifyTopicTrend(yearsAppeared, years),
      firstSeenYear: yearsAppeared[0] ?? 0,
      lastSeenYear: yearsAppeared[yearsAppeared.length - 1] ?? 0,
    });
  }

  topicStats.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (b.years.length !== a.years.length) return b.years.length - a.years.length;
    return a.topic.localeCompare(b.topic);
  });

  // Chapter stats
  const chapterStats: ChapterStat[] = [];
  for (const [chapter, list] of chapterBuckets.entries()) {
    const yearsAppeared = Array.from(new Set(list.map((q) => q.year))).sort((a, b) => a - b);
    const uniqueTopicCount = new Set(list.map((q) => q.topic)).size;
    chapterStats.push({
      chapter,
      count: list.length,
      percentage: totalQuestions > 0 ? round1((list.length / totalQuestions) * 100) : 0,
      uniqueTopics: uniqueTopicCount,
      years: yearsAppeared,
      questionIds: list.map((q) => q.id),
    });
  }
  chapterStats.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return a.chapter.localeCompare(b.chapter);
  });

  // Year stats
  const yearStats: YearStat[] = years.map((year) => {
    const yQuestions = questions.filter((q) => q.year === year);
    const yPapers = papers.filter((p) => p.year === year);
    const topics: Record<string, number> = {};
    const chapters: Record<string, number> = {};
    for (const q of yQuestions) {
      topics[q.topic] = (topics[q.topic] ?? 0) + 1;
      chapters[q.chapter] = (chapters[q.chapter] ?? 0) + 1;
    }
    return {
      year,
      questionCount: yQuestions.length,
      paperCount: yPapers.length > 0 ? yPapers.length : new Set(yQuestions.map((q) => q.paperId)).size,
      uniqueTopicCount: Object.keys(topics).length,
      topics,
      chapters,
    };
  });

  // Similarity groups
  const similarityGroups: SimilarityGroup[] = [];
  const questionFrequencyMap: Record<string, number> = {};
  const similarityMap: Record<string, SimilarityGroup> = {};

  for (const [groupId, list] of simBuckets.entries()) {
    const sortedList = [...list].sort((a, b) => b.year - a.year || a.questionNumber.localeCompare(b.questionNumber));
    for (const q of sortedList) {
      questionFrequencyMap[q.id] = sortedList.length;
    }
    if (sortedList.length >= 2) {
      const groupYears = Array.from(new Set(sortedList.map((q) => q.year))).sort((a, b) => a - b);
      const group: SimilarityGroup = {
        groupId,
        label: sortedList[0].similarityLabel || sortedList[0].topic,
        topic: sortedList[0].topic,
        chapter: sortedList[0].chapter,
        count: sortedList.length,
        years: groupYears,
        crossYearCount: groupYears.length,
        questions: sortedList,
      };
      similarityGroups.push(group);
      similarityMap[groupId] = group;
    }
  }

  similarityGroups.sort((a, b) => {
    if (b.crossYearCount !== a.crossYearCount) return b.crossYearCount - a.crossYearCount;
    if (b.count !== a.count) return b.count - a.count;
    return a.label.localeCompare(b.label);
  });

  // Year comparison buckets
  const repeatedAcrossYears = topicStats.filter((t) => t.years.length >= 2);
  const newlyAppearing =
    years.length >= 2 && latestYear !== null
      ? topicStats.filter((t) => t.firstSeenYear === latestYear && t.years.length === 1)
      : [];
  const notAppearedRecently =
    years.length >= 2 && latestYear !== null
      ? topicStats
          .filter((t) => t.lastSeenYear < latestYear)
          .sort((a, b) => a.lastSeenYear - b.lastSeenYear || b.count - a.count)
      : [];

  const topicYearMatrix: TopicYearRow[] = topicStats.map((t) => {
    const countsByYear: Record<number, number> = {};
    for (const y of years) {
      countsByYear[y] = 0;
    }
    for (const q of questions) {
      if (q.topic === t.topic) {
        countsByYear[q.year] = (countsByYear[q.year] ?? 0) + 1;
      }
    }
    return {
      topic: t.topic,
      chapter: t.chapter,
      countsByYear,
      total: t.count,
      yearsPresent: t.years.length,
      status: t.trend,
      lastSeenYear: t.lastSeenYear,
    };
  });

  const categoryCounts = Array.from(categoryBuckets.entries())
    .map(([category, count]) => ({
      category,
      count,
      percentage: totalQuestions > 0 ? round1((count / totalQuestions) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalPapers,
    totalQuestions,
    uniqueTopics: topicStats.length,
    uniqueChapters: chapterStats.length,
    years,
    yearRangeLabel,
    mostFrequentTopic: topicStats[0] ?? null,
    topicStats,
    top5Topics: topicStats.slice(0, 5),
    chapterStats,
    yearStats,
    similarityGroups,
    yearComparison: {
      years,
      latestYear,
      repeatedAcrossYears,
      newlyAppearing,
      notAppearedRecently,
      topicYearMatrix,
    },
    categoryCounts,
    questionFrequencyMap,
    similarityMap,
  };
}

/**
 * Lightweight client-side preview splitter used strictly before submitting to Gemini.
 */
export function previewSplitQuestions(rawText: string): string[] {
  const cleaned = rawText.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const lines = cleaned.split('\n');
  const items: string[] = [];
  let current = '';

  const questionStartPattern =
    /^\s*(?:Q\.?\s*\d+\s*[a-z]?[.):-]?|\d+\s*[a-z]?[.):]|\(\s*\d+\s*\)|[a-z]\s*\))\s+/i;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (current) {
        items.push(current.trim());
        current = '';
      }
      continue;
    }

    // Skip obvious exam header separators like "PART A" or "Section B" when very short
    if (/^(part|section|module|unit)\s+[a-z0-9]+$/i.test(line) && current) {
      items.push(current.trim());
      current = '';
      continue;
    }

    if (questionStartPattern.test(line) && current) {
      items.push(current.trim());
      current = line;
    } else if (!current) {
      current = line;
    } else {
      current = `${current} ${line}`;
    }
  }

  if (current) {
    items.push(current.trim());
  }

  return items.filter((item) => item.length >= 8);
}

export function detectYearFromFilename(fileName: string): number | null {
  const match = fileName.match(/(?:19|20)\d{2}/);
  if (!match) return null;
  const year = Number(match[0]);
  if (year >= 1950 && year <= 2100) return year;
  return null;
}

export function formatAnalysisDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
