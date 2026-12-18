export type NavPage =
  | 'dashboard'
  | 'input'
  | 'topics'
  | 'comparison'
  | 'insights'
  | 'explorer'
  | 'history';

export type PaperSourceType = 'paste' | 'pdf' | 'txt';

export type QuestionCategory =
  | 'Conceptual'
  | 'Derivation'
  | 'Numerical'
  | 'Application'
  | 'Comparison'
  | 'Definition'
  | 'Algorithm & Design'
  | 'Short Answer';

export interface PaperInput {
  id: string;
  title: string;
  year: number;
  sourceType: PaperSourceType;
  fileName?: string;
  rawText: string;
}

export interface PaperSummary {
  id: string;
  title: string;
  year: number;
  sourceType: PaperSourceType;
  fileName?: string;
  questionCount: number;
  characterCount: number;
}

export interface AnalyzedQuestion {
  id: string;
  paperId: string;
  paperTitle: string;
  year: number;
  questionNumber: string;
  originalText: string;
  topic: string;
  chapter: string;
  category: QuestionCategory;
  confidence: number;
  similarityGroupId: string;
  similarityLabel: string;
  marks: number | null;
}

export interface FrequentTopicInsight {
  topic: string;
  historicalCount: number;
  observation: string;
}

export interface ConsistentTopicInsight {
  topic: string;
  years: number[];
  explanation: string;
}

export interface ChapterAttentionInsight {
  chapter: string;
  sharePercent: number;
  explanation: string;
}

export interface RepeatedPatternInsight {
  pattern: string;
  occurrences: number;
  explanation: string;
}

export interface RevisionPriorityInsight {
  priority: 'High' | 'Medium' | 'Foundational';
  area: string;
  rationale: string;
}

export interface AIInsights {
  executiveSummary: string;
  methodologyNote: string;
  mostFrequentTopics: FrequentTopicInsight[];
  consistentTopics: ConsistentTopicInsight[];
  highAttentionChapters: ChapterAttentionInsight[];
  repeatedPatterns: RepeatedPatternInsight[];
  revisionPriorities: RevisionPriorityInsight[];
  historicalVsProbabilityNote: string;
}

export interface AnalysisRecord {
  id: string;
  subject: string;
  createdAt: string;
  isDemo: boolean;
  papers: PaperSummary[];
  questions: AnalyzedQuestion[];
  duplicatesRemoved: number;
  insights: AIInsights;
}

export type TopicTrend =
  | 'Consistent'
  | 'Repeated'
  | 'New'
  | 'Absent recently'
  | 'Single appearance';

export interface TopicStat {
  topic: string;
  chapter: string;
  count: number;
  percentage: number;
  years: number[];
  paperIds: string[];
  avgConfidence: number;
  questionIds: string[];
  trend: TopicTrend;
  lastSeenYear: number;
  firstSeenYear: number;
}

export interface ChapterStat {
  chapter: string;
  count: number;
  percentage: number;
  uniqueTopics: number;
  years: number[];
  questionIds: string[];
}

export interface YearStat {
  year: number;
  questionCount: number;
  paperCount: number;
  uniqueTopicCount: number;
  topics: Record<string, number>;
  chapters: Record<string, number>;
}

export interface SimilarityGroup {
  groupId: string;
  label: string;
  topic: string;
  chapter: string;
  count: number;
  years: number[];
  crossYearCount: number;
  questions: AnalyzedQuestion[];
}

export interface TopicYearRow {
  topic: string;
  chapter: string;
  countsByYear: Record<number, number>;
  total: number;
  yearsPresent: number;
  status: TopicTrend;
  lastSeenYear: number;
}

export interface YearComparisonData {
  years: number[];
  latestYear: number | null;
  repeatedAcrossYears: TopicStat[];
  newlyAppearing: TopicStat[];
  notAppearedRecently: TopicStat[];
  topicYearMatrix: TopicYearRow[];
}

export interface AnalysisMetrics {
  totalPapers: number;
  totalQuestions: number;
  uniqueTopics: number;
  uniqueChapters: number;
  years: number[];
  yearRangeLabel: string;
  mostFrequentTopic: TopicStat | null;
  topicStats: TopicStat[];
  top5Topics: TopicStat[];
  chapterStats: ChapterStat[];
  yearStats: YearStat[];
  similarityGroups: SimilarityGroup[];
  yearComparison: YearComparisonData;
  categoryCounts: Array<{ category: string; count: number; percentage: number }>;
  questionFrequencyMap: Record<string, number>;
  similarityMap: Record<string, SimilarityGroup>;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
