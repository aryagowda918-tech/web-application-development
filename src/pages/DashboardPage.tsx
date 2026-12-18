import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ChevronRight, Download, Info } from 'lucide-react';
import type { AnalysisMetrics, AnalysisRecord, NavPage } from '../types/analysis.ts';
import { formatShortDate } from '../utils/analytics.ts';
import { ChartTooltip } from '../components/ChartTooltip.tsx';
import { DemoBanner } from '../components/DemoBanner.tsx';

interface DashboardPageProps {
  record: AnalysisRecord;
  metrics: AnalysisMetrics;
  history: AnalysisRecord[];
  onNavigate: (page: NavPage) => void;
  onInspectTopic: (topic: string) => void;
  onOpenRecord: (record: AnalysisRecord) => void;
  onExportPdf: () => void;
}

const CHAPTER_COLORS = ['#3B82F6', '#6366F1', '#8B5CF6', '#0EA5E9', '#818CF8', '#A78BFA', '#38BDF8'];

export function DashboardPage({
  record,
  metrics,
  history,
  onNavigate,
  onInspectTopic,
  onOpenRecord,
  onExportPdf,
}: DashboardPageProps) {
  const maxTopCount = metrics.top5Topics[0]?.count ?? 1;

  const yearChartData = metrics.yearStats.map((s) => ({
    year: String(s.year),
    Questions: s.questionCount,
    Topics: s.uniqueTopicCount,
  }));

  const chapterChartData = metrics.chapterStats.slice(0, 7).map((c) => ({
    name: c.chapter.length > 22 ? `${c.chapter.slice(0, 19)}…` : c.chapter,
    fullName: c.chapter,
    Questions: c.count,
    Share: c.percentage,
  }));

  const recentEntries = history.slice(0, 4);

  return (
    <div className="space-y-6">
      {record.isDemo && <DemoBanner onAnalyzeOwn={() => onNavigate('input')} />}

      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-blue-300/90 font-medium">
            Analyze. Understand. Prepare Smarter.
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            {record.subject}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono tabular-nums">{metrics.yearRangeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Analyzed {formatShortDate(record.createdAt)}</span>
            {record.duplicatesRemoved > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {record.duplicatesRemoved} duplicate{record.duplicatesRemoved === 1 ? '' : 's'} filtered
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Report
          </button>
          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-blue-200 hover:text-white bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/25 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Browse Questions
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section aria-label="Key statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-400">Papers analyzed</p>
          <p className="font-mono text-3xl font-semibold text-white tabular-nums mt-2.5">
            {metrics.totalPapers}
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Across {metrics.years.length} academic year{metrics.years.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-400">Questions processed</p>
          <p className="font-mono text-3xl font-semibold text-white tabular-nums mt-2.5">
            {metrics.totalQuestions}
          </p>
          <p className="text-xs text-slate-400 mt-2">
            {metrics.similarityGroups.length} repeated pattern group{metrics.similarityGroups.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-400">Unique topics identified</p>
          <p className="font-mono text-3xl font-semibold text-white tabular-nums mt-2.5">
            {metrics.uniqueTopics}
          </p>
          <p className="text-xs text-slate-400 mt-2">
            Spanning {metrics.uniqueChapters} chapter{metrics.uniqueChapters === 1 ? '' : 's'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => metrics.mostFrequentTopic && onInspectTopic(metrics.mostFrequentTopic.topic)}
          disabled={!metrics.mostFrequentTopic}
          className="glass-panel-hover rounded-2xl p-5 text-left cursor-pointer disabled:cursor-default"
        >
          <p className="text-xs font-medium text-slate-400">Most frequently tested</p>
          <p className="font-display text-lg font-semibold text-blue-300 leading-snug mt-2.5 line-clamp-2">
            {metrics.mostFrequentTopic ? metrics.mostFrequentTopic.topic : 'No topics yet'}
          </p>
          <p className="text-xs text-slate-400 mt-2 font-mono tabular-nums">
            {metrics.mostFrequentTopic
              ? `${metrics.mostFrequentTopic.count} questions · ${metrics.mostFrequentTopic.percentage}% share`
              : '—'}
          </p>
        </button>
      </section>

      {/* Primary Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="glass-panel rounded-2xl p-5 sm:p-6 xl:col-span-7 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-white">Year-wise question distribution</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Total questions extracted and distinct topics covered per academic year
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('comparison')}
              className="text-xs font-medium text-blue-300 hover:text-blue-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Compare years
            </button>
          </div>
          <div className="h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={yearChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashQuestionsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="dashTopicsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis
                  dataKey="year"
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(148,163,184,0.18)' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#94A3B8', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="Questions"
                  stroke="#3B82F6"
                  strokeWidth={2.4}
                  fill="url(#dashQuestionsFill)"
                  activeDot={{ r: 5, fill: '#60A5FA', stroke: '#060B18', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="Topics"
                  stroke="#A78BFA"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  fill="url(#dashTopicsFill)"
                  activeDot={{ r: 4, fill: '#A78BFA', stroke: '#060B18', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-5 text-xs text-slate-400 mt-3 pt-3 border-t border-white/[0.06]">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-blue-500 inline-block" aria-hidden="true" />
              Questions per year
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-violet-400 inline-block" aria-hidden="true" />
              Unique topics covered
            </span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 sm:p-6 xl:col-span-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-white">Chapter-wise frequency</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Question volume grouped by syllabus chapter
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('topics')}
              className="text-xs font-medium text-blue-300 hover:text-blue-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Full breakdown
            </button>
          </div>
          <div className="h-[288px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={chapterChartData}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={132}
                  tick={{ fill: '#CBD5E1', fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<ChartTooltip valueSuffix=" questions" />}
                  cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                />
                <Bar dataKey="Questions" radius={[0, 6, 6, 0]} barSize={18}>
                  {chapterChartData.map((entry, idx) => (
                    <Cell key={entry.fullName} fill={CHAPTER_COLORS[idx % CHAPTER_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Top 5 Topics & Recent History */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="glass-panel rounded-2xl p-5 sm:p-6 xl:col-span-7">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Top 5 frequently tested topics</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Click any topic to inspect all associated questions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('topics')}
              className="text-xs font-medium text-blue-300 hover:text-blue-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all {metrics.uniqueTopics}
            </button>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {metrics.top5Topics.map((topic, idx) => {
              const widthPct = Math.max(8, Math.round((topic.count / maxTopCount) * 100));
              return (
                <button
                  key={topic.topic}
                  type="button"
                  onClick={() => onInspectTopic(topic.topic)}
                  className="w-full py-3.5 text-left group hover:bg-white/[0.025] -mx-3 px-3 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        0{idx + 1}
                      </span>
                      <span className="text-sm font-medium text-slate-100 group-hover:text-blue-300 transition-colors truncate">
                        {topic.topic}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums">
                      <span className="text-white font-medium">{topic.count}</span>
                      <span className="text-slate-500">({topic.percentage}%)</span>
                      <ChevronRight
                        className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-300 transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                  <div className="pl-7 mt-2 flex items-center gap-3">
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="text-xs text-slate-400 truncate max-w-[160px] hidden sm:inline">
                      {topic.chapter}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 sm:p-6 xl:col-span-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Recent analysis history</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Saved analyses stored in this browser
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-blue-300 hover:text-blue-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage all
            </button>
          </div>

          {recentEntries.length === 0 ? (
            <div className="flex-1 flex flex-col items-start justify-center py-6 text-left">
              <p className="text-sm text-slate-300">No saved analyses yet.</p>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-xs">
                When you paste or upload question papers and run Gemini analysis, your reports are saved here automatically.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('input')}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-blue-300 hover:text-blue-200 cursor-pointer"
              >
                Analyze your first paper
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {recentEntries.map((item) => {
                const isCurrent = item.id === record.id;
                const years = Array.from(new Set(item.papers.map((p) => p.year))).sort((a, b) => a - b);
                const range =
                  years.length <= 1 ? String(years[0] ?? '') : `${years[0]}–${years[years.length - 1]}`;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenRecord(item)}
                    className="w-full py-3.5 text-left flex items-center justify-between gap-3 group hover:bg-white/[0.025] -mx-3 px-3 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-100 group-hover:text-blue-300 truncate">
                        {item.subject}
                        {isCurrent && (
                          <span className="ml-2 text-xs font-normal text-blue-300">Active</span>
                        )}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5 font-mono tabular-nums">
                        <span>{item.papers.length} paper{item.papers.length === 1 ? '' : 's'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.questions.length} Qs</span>
                        {range && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{range}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                      {formatShortDate(item.createdAt)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* AI-Generated Insights Snapshot */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-white">AI-generated examination insights</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Summary derived strictly from historical paper counts
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('insights')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-300 hover:text-blue-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Read full insights
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm text-slate-200 leading-relaxed max-w-4xl">
          {record.insights.executiveSummary}
        </p>

        {record.insights.revisionPriorities.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 pt-5 border-t border-white/[0.07]">
            {record.insights.revisionPriorities.slice(0, 3).map((item) => (
              <div key={item.area}>
                <p
                  className={`text-xs font-medium ${
                    item.priority === 'High'
                      ? 'text-blue-300'
                      : item.priority === 'Medium'
                      ? 'text-violet-300'
                      : 'text-slate-300'
                  }`}
                >
                  {item.priority} priority
                </p>
                <p className="text-sm font-semibold text-white mt-1 leading-snug">{item.area}</p>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{item.rationale}</p>
              </div>
            ))}
          </div>
        )}

        <p className="flex items-start gap-2 text-xs text-slate-400 mt-6 pt-4 border-t border-white/[0.06] leading-relaxed">
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{record.insights.methodologyNote}</span>
        </p>
      </section>
    </div>
  );
}
