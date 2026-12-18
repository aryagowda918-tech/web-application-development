import { useState } from 'react';
import { ChevronRight, Info, Loader2, RefreshCw, Scale } from 'lucide-react';
import { regenerateInsights } from '../services/api.ts';
import type { AIInsights, AnalysisMetrics, AnalysisRecord, NavPage } from '../types/analysis.ts';
import { DemoBanner } from '../components/DemoBanner.tsx';

interface InsightsPageProps {
  record: AnalysisRecord;
  metrics: AnalysisMetrics;
  onUpdateInsights: (insights: AIInsights) => void;
  onInspectTopic: (topic: string) => void;
  onInspectSimilarityGroup: (patternLabel: string) => void;
  onNavigate: (page: NavPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function InsightsPage({
  record,
  metrics,
  onUpdateInsights,
  onInspectTopic,
  onInspectSimilarityGroup,
  onNavigate,
  onNotify,
}: InsightsPageProps) {
  const [isRegenerating, setIsRegenerating] = useState(false);

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    try {
      const fresh = await regenerateInsights(record);
      onUpdateInsights(fresh);
      onNotify(
        'success',
        'Insights refreshed',
        'Gemini regenerated study observations from your verified frequency statistics.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to regenerate insights right now.';
      onNotify('error', 'Refresh failed', msg);
    } finally {
      setIsRegenerating(false);
    }
  };

  const { insights } = record;

  return (
    <div className="space-y-6">
      {record.isDemo && <DemoBanner onAnalyzeOwn={() => onNavigate('input')} />}

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            AI Examination Insights
          </h1>
          <p className="text-sm text-slate-400 mt-1.5">
            Structured study interpretation for {record.subject} ({metrics.yearRangeLabel}).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRegenerate()}
          disabled={isRegenerating}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-200 hover:text-white bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          {isRegenerating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          {isRegenerating ? 'Refreshing…' : 'Regenerate Insights'}
        </button>
      </div>

      {/* Executive Summary */}
      <section className="glass-panel rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white">Executive summary</h2>
        <p className="text-sm sm:text-[15px] text-slate-200 leading-relaxed mt-3 max-w-4xl">
          {insights.executiveSummary}
        </p>
        <p className="text-xs text-slate-400 mt-4 flex items-start gap-2 leading-relaxed">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{insights.methodologyNote}</span>
        </p>
      </section>

      {/* Historical Frequency vs. Future Probability Distinction */}
      <section
        aria-label="Historical frequency versus probability notice"
        className="rounded-2xl border border-blue-400/25 bg-blue-500/[0.07] p-5 sm:p-6 flex items-start gap-3.5"
      >
        <Scale className="w-5 h-5 text-blue-300 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <h2 className="text-sm font-semibold text-blue-100">
            Historical frequency is not an exam prediction
          </h2>
          <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed mt-1.5 max-w-4xl">
            {insights.historicalVsProbabilityNote}
          </p>
        </div>
      </section>

      {/* Two-Column Breakdown: Most Frequent & Consistent Topics */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="glass-panel rounded-2xl p-5 sm:p-6">
          <h2 className="text-base font-semibold text-white">Most frequently tested topics</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Highest historical question counts observed in the submitted papers
          </p>
          <div className="divide-y divide-white/[0.07]">
            {insights.mostFrequentTopics.map((item) => (
              <div key={item.topic} className="py-4 first:pt-1 last:pb-0">
                <div className="flex items-baseline justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onInspectTopic(item.topic)}
                    className="text-sm font-semibold text-white hover:text-blue-300 transition-colors text-left cursor-pointer"
                  >
                    {item.topic}
                  </button>
                  <span className="font-mono text-xs text-blue-300 tabular-nums whitespace-nowrap shrink-0">
                    {item.historicalCount} question{item.historicalCount === 1 ? '' : 's'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                  {item.observation}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-5 sm:p-6">
          <h2 className="text-base font-semibold text-white">
            Topics appearing consistently across years
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Sustained appearance across multiple examination cycles
          </p>
          {insights.consistentTopics.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 leading-relaxed">
              Multi-year consistency requires at least two academic years of question papers with recurring topics.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {insights.consistentTopics.map((item) => (
                <div key={item.topic} className="py-4 first:pt-1 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onInspectTopic(item.topic)}
                      className="text-sm font-semibold text-white hover:text-blue-300 transition-colors text-left cursor-pointer"
                    >
                      {item.topic}
                    </button>
                    <span className="font-mono text-xs text-violet-300 tabular-nums whitespace-nowrap shrink-0">
                      {item.years.join(', ')}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                    {item.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Chapters Receiving Significant Attention & Repeated Patterns */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <section className="glass-panel rounded-2xl p-5 sm:p-6">
          <h2 className="text-base font-semibold text-white">Chapters receiving significant attention</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Share of total analyzed questions by syllabus unit
          </p>
          <div className="divide-y divide-white/[0.07]">
            {insights.highAttentionChapters.map((item) => (
              <div key={item.chapter} className="py-4 first:pt-1 last:pb-0">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold text-white">{item.chapter}</h3>
                  <span className="font-mono text-xs text-blue-300 tabular-nums shrink-0">
                    {item.sharePercent}% of questions
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden mt-2">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
                    style={{ width: `${Math.min(100, Math.max(6, item.sharePercent))}%` }}
                  />
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-panel rounded-2xl p-5 sm:p-6">
          <h2 className="text-base font-semibold text-white">Repeated question patterns</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Similar problem formats detected across submitted papers
          </p>
          {insights.repeatedPatterns.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 leading-relaxed">
              No closely repeated question patterns were identified in this dataset.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.07]">
              {insights.repeatedPatterns.map((item) => (
                <div key={item.pattern} className="py-4 first:pt-1 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="text-sm font-semibold text-white leading-snug">{item.pattern}</h3>
                    <span className="font-mono text-xs text-violet-300 tabular-nums whitespace-nowrap shrink-0">
                      {item.occurrences}× seen
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
                    {item.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={() => onInspectSimilarityGroup(item.pattern)}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-300 hover:text-blue-200 cursor-pointer"
                  >
                    Inspect matching questions
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Important Areas to Revise */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <h2 className="text-base font-semibold text-white">Important areas to revise</h2>
        <p className="text-xs text-slate-400 mt-0.5 mb-4">
          Suggested study ordering based strictly on historical coverage — always review alongside your full syllabus
        </p>
        <div className="divide-y divide-white/[0.07]">
          {insights.revisionPriorities.map((item, idx) => (
            <div
              key={`${item.area}-${idx}`}
              className="py-4 first:pt-1 last:pb-0 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-6 items-baseline"
            >
              <div className="md:col-span-2">
                <span
                  className={`text-xs font-semibold ${
                    item.priority === 'High'
                      ? 'text-blue-300'
                      : item.priority === 'Medium'
                      ? 'text-violet-300'
                      : 'text-slate-300'
                  }`}
                >
                  {item.priority} priority
                </span>
              </div>
              <div className="md:col-span-4">
                <h3 className="text-sm font-semibold text-white leading-snug">{item.area}</h3>
              </div>
              <div className="md:col-span-6">
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{item.rationale}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
