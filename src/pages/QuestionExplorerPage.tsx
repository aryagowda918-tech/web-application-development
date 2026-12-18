import { useMemo, useState } from 'react';
import { ChevronRight, CopyCheck, RotateCcw, Search } from 'lucide-react';
import type { AnalysisMetrics, AnalysisRecord, AnalyzedQuestion, NavPage } from '../types/analysis.ts';
import { DemoBanner } from '../components/DemoBanner.tsx';

interface QuestionExplorerPageProps {
  record: AnalysisRecord;
  metrics: AnalysisMetrics;
  onInspectQuestion: (question: AnalyzedQuestion) => void;
  onNavigate: (page: NavPage) => void;
}

type SortOption = 'year-desc' | 'year-asc' | 'freq-desc' | 'conf-desc';

export function QuestionExplorerPage({
  record,
  metrics,
  onInspectQuestion,
  onNavigate,
}: QuestionExplorerPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [yearFilter, setYearFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [repeatedOnly, setRepeatedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('year-desc');

  const chapters = useMemo(
    () => metrics.chapterStats.map((c) => c.chapter),
    [metrics.chapterStats]
  );

  const topics = useMemo(() => {
    const list =
      chapterFilter === 'all'
        ? metrics.topicStats
        : metrics.topicStats.filter((t) => t.chapter === chapterFilter);
    return list.map((t) => t.topic).sort((a, b) => a.localeCompare(b));
  }, [metrics.topicStats, chapterFilter]);

  const categories = useMemo(
    () => metrics.categoryCounts.map((c) => c.category),
    [metrics.categoryCounts]
  );

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = record.questions.filter((item) => {
      if (yearFilter !== 'all' && String(item.year) !== yearFilter) return false;
      if (chapterFilter !== 'all' && item.chapter !== chapterFilter) return false;
      if (topicFilter !== 'all' && item.topic !== topicFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (repeatedOnly && (metrics.questionFrequencyMap[item.id] ?? 1) < 2) return false;
      if (q) {
        const haystack =
          `${item.originalText} ${item.topic} ${item.chapter} ${item.questionNumber} ${item.paperTitle} ${item.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'year-desc') {
        return b.year - a.year || a.questionNumber.localeCompare(b.questionNumber, undefined, { numeric: true });
      }
      if (sortBy === 'year-asc') {
        return a.year - b.year || a.questionNumber.localeCompare(b.questionNumber, undefined, { numeric: true });
      }
      if (sortBy === 'freq-desc') {
        const fa = metrics.questionFrequencyMap[a.id] ?? 1;
        const fb = metrics.questionFrequencyMap[b.id] ?? 1;
        return fb - fa || b.year - a.year;
      }
      return b.confidence - a.confidence || b.year - a.year;
    });

    return list;
  }, [
    record.questions,
    searchQuery,
    yearFilter,
    chapterFilter,
    topicFilter,
    categoryFilter,
    repeatedOnly,
    sortBy,
    metrics.questionFrequencyMap,
  ]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    yearFilter !== 'all' ||
    chapterFilter !== 'all' ||
    topicFilter !== 'all' ||
    categoryFilter !== 'all' ||
    repeatedOnly;

  const resetFilters = () => {
    setSearchQuery('');
    setYearFilter('all');
    setChapterFilter('all');
    setTopicFilter('all');
    setCategoryFilter('all');
    setRepeatedOnly(false);
  };

  return (
    <div className="space-y-6">
      {record.isDemo && <DemoBanner onAnalyzeOwn={() => onNavigate('input')} />}

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Question Explorer
        </h1>
        <p className="text-sm text-slate-400 mt-1.5">
          Search every extracted question in {record.subject}. Select any question to inspect similar or repeated questions across years.
        </p>
      </div>

      {/* Search & Filters */}
      <section aria-label="Search and filter questions" className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search question text, topic, chapter, or question number…"
              aria-label="Search questions"
              className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] focus:border-blue-400/70 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500"
            />
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setRepeatedOnly((prev) => !prev)}
              aria-pressed={repeatedOnly}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                repeatedOnly
                  ? 'bg-blue-600/25 text-white border border-blue-400/40'
                  : 'bg-[#070E1F] text-slate-300 hover:text-white border border-white/[0.12]'
              }`}
            >
              <CopyCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Repeated only
            </button>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort questions"
              className="rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2.5 text-xs text-white"
            >
              <option value="year-desc" className="bg-[#0A1328]">Newest year first</option>
              <option value="year-asc" className="bg-[#0A1328]">Oldest year first</option>
              <option value="freq-desc" className="bg-[#0A1328]">Most repeated first</option>
              <option value="conf-desc" className="bg-[#0A1328]">Highest confidence</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Filter by year"
            className="rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2 text-xs text-white"
          >
            <option value="all" className="bg-[#0A1328]">All years</option>
            {[...metrics.years].reverse().map((yr) => (
              <option key={yr} value={String(yr)} className="bg-[#0A1328]">{yr}</option>
            ))}
          </select>

          <select
            value={chapterFilter}
            onChange={(e) => {
              setChapterFilter(e.target.value);
              setTopicFilter('all');
            }}
            aria-label="Filter by chapter"
            className="rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2 text-xs text-white"
          >
            <option value="all" className="bg-[#0A1328]">All chapters</option>
            {chapters.map((ch) => (
              <option key={ch} value={ch} className="bg-[#0A1328]">{ch}</option>
            ))}
          </select>

          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            aria-label="Filter by topic"
            className="rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2 text-xs text-white"
          >
            <option value="all" className="bg-[#0A1328]">All topics</option>
            {topics.map((tp) => (
              <option key={tp} value={tp} className="bg-[#0A1328]">{tp}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2 text-xs text-white"
          >
            <option value="all" className="bg-[#0A1328]">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat} className="bg-[#0A1328]">{cat}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            Showing {filteredQuestions.length} of {record.questions.length} question
            {record.questions.length === 1 ? '' : 's'}
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-blue-300 hover:text-blue-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Questions List */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        {filteredQuestions.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-base font-medium text-white">No matching questions found</p>
            <p className="text-sm text-slate-400 mt-1">
              Adjust your search keyword or clear active filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07]">
            {filteredQuestions.map((q) => {
              const freq = metrics.questionFrequencyMap[q.id] ?? 1;
              const topicTotal = metrics.topicStats.find((t) => t.topic === q.topic)?.count ?? 1;

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onInspectQuestion(q)}
                  className="w-full text-left px-5 sm:px-6 py-4.5 hover:bg-white/[0.03] transition-colors flex flex-col lg:flex-row lg:items-start justify-between gap-4 cursor-pointer group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 mb-1.5">
                      <span className="font-mono font-medium text-blue-300 tabular-nums">{q.year}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-300">{q.questionNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-300">{q.paperTitle}</span>
                      {q.marks !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-300">{q.marks} marks</span>
                        </>
                      )}
                    </div>
                    <p className="text-sm text-slate-100 leading-relaxed group-hover:text-white">
                      {q.originalText}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 mt-2.5">
                      <span className="text-violet-300 font-medium">{q.topic}</span>
                      <span aria-hidden="true">/</span>
                      <span>{q.chapter}</span>
                      <span aria-hidden="true">·</span>
                      <span>{q.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(q.confidence * 100)}% confidence
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Topic frequency: {topicTotal}
                      </span>
                    </div>
                  </div>

                  <div className="flex lg:flex-col items-center lg:items-end justify-between lg:justify-start gap-2 shrink-0 text-xs">
                    {freq >= 2 ? (
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-blue-300 font-medium whitespace-nowrap">
                        <CopyCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Asked {freq}× (similar)
                      </span>
                    ) : (
                      <span className="text-slate-500 whitespace-nowrap">Unique wording</span>
                    )}
                    <span className="inline-flex items-center gap-1 text-slate-400 group-hover:text-blue-300 transition-colors whitespace-nowrap">
                      {freq >= 2 ? 'Compare similar' : 'Inspect'}
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
