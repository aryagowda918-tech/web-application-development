import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Search } from 'lucide-react';
import type { AnalysisRecord, NavPage, TopicTrend } from '../types/analysis.ts';
import { computeAnalysisMetrics } from '../utils/analytics.ts';
import { ChartTooltip } from '../components/ChartTooltip.tsx';
import { DemoBanner } from '../components/DemoBanner.tsx';

interface YearComparisonPageProps {
  record: AnalysisRecord;
  onInspectTopic: (topic: string) => void;
  onNavigate: (page: NavPage) => void;
}

const LINE_COLORS = ['#3B82F6', '#A78BFA', '#38BDF8', '#818CF8', '#60A5FA', '#C084FC'];

export function YearComparisonPage({
  record,
  onInspectTopic,
  onNavigate,
}: YearComparisonPageProps) {
  const allYears = useMemo(() => {
    const set = new Set<number>();
    for (const p of record.papers) set.add(p.year);
    for (const q of record.questions) set.add(q.year);
    return Array.from(set).sort((a, b) => a - b);
  }, [record.papers, record.questions]);

  const [selectedYears, setSelectedYears] = useState<number[]>(allYears);
  const [chartMode, setChartMode] = useState<'totals' | 'topics'>('totals');
  const [matrixSearch, setMatrixSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TopicTrend>('all');

  useEffect(() => {
    setSelectedYears(allYears);
  }, [record.id, allYears]);

  const toggleYear = (yr: number) => {
    setSelectedYears((prev) => {
      if (prev.includes(yr)) {
        if (prev.length <= 1) return prev;
        return prev.filter((y) => y !== yr);
      }
      return [...prev, yr].sort((a, b) => a - b);
    });
  };

  const activeMetrics = useMemo(() => {
    const yearSet = new Set(selectedYears);
    const filteredQuestions = record.questions.filter((q) => yearSet.has(q.year));
    const filteredPapers = record.papers.filter((p) => yearSet.has(p.year));
    return computeAnalysisMetrics(filteredQuestions, filteredPapers);
  }, [record.questions, record.papers, selectedYears]);

  const top6Topics = useMemo(
    () => activeMetrics.topicStats.slice(0, 6).map((t) => t.topic),
    [activeMetrics.topicStats]
  );

  const totalsChartData = useMemo(
    () =>
      activeMetrics.yearStats.map((s) => ({
        year: String(s.year),
        Questions: s.questionCount,
        'Unique topics': s.uniqueTopicCount,
      })),
    [activeMetrics.yearStats]
  );

  const trendChartData = useMemo(
    () =>
      activeMetrics.yearStats.map((s) => {
        const row: Record<string, string | number> = { year: String(s.year) };
        for (const topic of top6Topics) {
          row[topic] = s.topics[topic] ?? 0;
        }
        return row;
      }),
    [activeMetrics.yearStats, top6Topics]
  );

  const filteredMatrix = useMemo(() => {
    const q = matrixSearch.trim().toLowerCase();
    return activeMetrics.yearComparison.topicYearMatrix.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (q && !row.topic.toLowerCase().includes(q) && !row.chapter.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [activeMetrics.yearComparison.topicYearMatrix, matrixSearch, statusFilter]);

  const { repeatedAcrossYears, newlyAppearing, notAppearedRecently, latestYear } =
    activeMetrics.yearComparison;

  const isSingleYear = allYears.length < 2;

  return (
    <div className="space-y-6">
      {record.isDemo && <DemoBanner onAnalyzeOwn={() => onNavigate('input')} />}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Year-Wise Comparison
          </h1>
          <p className="text-sm text-slate-400 mt-1.5">
            Track how topic coverage evolved across academic years for {record.subject}.
          </p>
        </div>

        {!isSingleYear && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 mr-1">Years:</span>
            {allYears.map((yr) => {
              const active = selectedYears.includes(yr);
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => toggleYear(yr)}
                  aria-pressed={active}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600/25 text-white border border-blue-400/40'
                      : 'bg-white/[0.04] text-slate-400 hover:text-white border border-white/[0.08]'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isSingleYear ? (
        <div className="glass-panel rounded-2xl p-8 sm:p-10 max-w-2xl">
          <h2 className="text-lg font-semibold text-white">
            Add at least two academic years to compare trends
          </h2>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">
            The current analysis ({record.subject}) contains only{' '}
            <span className="font-mono text-blue-300">{allYears[0] ?? 'one year'}</span> with{' '}
            <span className="font-mono text-white">{activeMetrics.totalQuestions}</span> questions and{' '}
            <span className="font-mono text-white">{activeMetrics.uniqueTopics}</span> topics. Submit papers from two or more years to identify repeated, newly appearing, and absent topics.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('input')}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-lg cursor-pointer"
          >
            Add Multiple Papers
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          {/* Summary Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-slate-400">Years compared</p>
              <p className="font-mono text-2xl font-semibold text-white tabular-nums mt-2">
                {activeMetrics.years.length}
              </p>
              <p className="text-xs text-slate-400 font-mono tabular-nums mt-1">
                {activeMetrics.yearRangeLabel}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-slate-400">Repeated across years</p>
              <p className="font-mono text-2xl font-semibold text-blue-300 tabular-nums mt-2">
                {repeatedAcrossYears.length}
              </p>
              <p className="text-xs text-slate-400 mt-1">Appeared in 2+ years</p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-slate-400">Newly appearing</p>
              <p className="font-mono text-2xl font-semibold text-violet-300 tabular-nums mt-2">
                {newlyAppearing.length}
              </p>
              <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
                First seen in {latestYear ?? '—'}
              </p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <p className="text-xs text-slate-400">Not appeared recently</p>
              <p className="font-mono text-2xl font-semibold text-slate-200 tabular-nums mt-2">
                {notAppearedRecently.length}
              </p>
              <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
                Absent in {latestYear ?? '—'}
              </p>
            </div>
          </section>

          {/* Interactive Comparison Chart */}
          <section className="glass-panel rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-semibold text-white">
                  {chartMode === 'totals'
                    ? 'Questions & topics asked each year'
                    : 'Top 6 topics trend across years'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {chartMode === 'totals'
                    ? 'Comparison of total questions extracted versus distinct topics tested'
                    : 'Annual question count for the six most frequent topics in the selected range'}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#070E1F] border border-white/[0.08] self-start">
                <button
                  type="button"
                  onClick={() => setChartMode('totals')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    chartMode === 'totals'
                      ? 'bg-blue-600/25 text-white border border-blue-400/35'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  Yearly Totals
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('topics')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    chartMode === 'topics'
                      ? 'bg-blue-600/25 text-white border border-blue-400/35'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  Topic Trends
                </button>
              </div>
            </div>

            <div className="h-[300px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                {chartMode === 'totals' ? (
                  <BarChart data={totalsChartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: '#CBD5E1', fontSize: 12 }}
                      axisLine={{ stroke: 'rgba(148,163,184,0.18)' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#94A3B8', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<ChartTooltip />}
                      cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                    />
                    <Bar dataKey="Questions" fill="#3B82F6" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    <Bar dataKey="Unique topics" fill="#8B5CF6" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  </BarChart>
                ) : (
                  <LineChart data={trendChartData} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis
                      dataKey="year"
                      tick={{ fill: '#CBD5E1', fontSize: 12 }}
                      axisLine={{ stroke: 'rgba(148,163,184,0.18)' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#94A3B8', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ChartTooltip valueSuffix=" Qs" />} />
                    {top6Topics.map((topic, idx) => (
                      <Line
                        key={topic}
                        type="monotone"
                        dataKey={topic}
                        stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                        strokeWidth={2.2}
                        dot={{ r: 3.5, fill: LINE_COLORS[idx % LINE_COLORS.length] }}
                        activeDot={{ r: 5 }}
                      />
                    ))}
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>

            {chartMode === 'topics' ? (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300 mt-4 pt-3 border-t border-white/[0.06]">
                {top6Topics.map((topic, idx) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onInspectTopic(topic)}
                    className="inline-flex items-center gap-2 hover:text-blue-300 cursor-pointer"
                  >
                    <span
                      className="w-3 h-0.5 inline-block"
                      style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }}
                      aria-hidden="true"
                    />
                    <span>{topic}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-5 text-xs text-slate-400 mt-4 pt-3 border-t border-white/[0.06]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 inline-block" aria-hidden="true" />
                  Total questions
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-violet-500 inline-block" aria-hidden="true" />
                  Unique topics
                </span>
              </div>
            )}
          </section>

          {/* 3 Pattern Columns */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="glass-panel rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-white">Repeated across years</h2>
              <p className="text-xs text-slate-400 mt-0.5 mb-3">
                Topics present in 2 or more selected years
              </p>
              {repeatedAcrossYears.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">No topics repeated across the selected years.</p>
              ) : (
                <div className="divide-y divide-white/[0.06] max-h-[290px] overflow-y-auto">
                  {repeatedAcrossYears.map((t) => (
                    <button
                      key={t.topic}
                      type="button"
                      onClick={() => onInspectTopic(t.topic)}
                      className="w-full py-2.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-100 group-hover:text-blue-300 truncate">
                          {t.topic}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          {t.years.join(', ')}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-blue-300 tabular-nums shrink-0">
                        {t.count} Qs
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-white">Newly appearing topics</h2>
              <p className="text-xs text-slate-400 mt-0.5 mb-3">
                First appeared in {latestYear ?? 'latest year'} only
              </p>
              {newlyAppearing.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">
                  All topics in {latestYear ?? 'the latest year'} appeared in earlier years as well.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06] max-h-[290px] overflow-y-auto">
                  {newlyAppearing.map((t) => (
                    <button
                      key={t.topic}
                      type="button"
                      onClick={() => onInspectTopic(t.topic)}
                      className="w-full py-2.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-100 group-hover:text-violet-300 truncate">
                          {t.topic}
                        </p>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{t.chapter}</p>
                      </div>
                      <span className="font-mono text-xs text-violet-300 tabular-nums shrink-0">
                        {t.count} Q{t.count === 1 ? '' : 's'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-white">Not appeared recently</h2>
              <p className="text-xs text-slate-400 mt-0.5 mb-3">
                Tested earlier, absent from {latestYear ?? 'latest year'}
              </p>
              {notAppearedRecently.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">
                  Every earlier topic also appeared in {latestYear ?? 'the latest year'}.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06] max-h-[290px] overflow-y-auto">
                  {notAppearedRecently.map((t) => (
                    <button
                      key={t.topic}
                      type="button"
                      onClick={() => onInspectTopic(t.topic)}
                      className="w-full py-2.5 text-left flex items-center justify-between gap-3 group cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-100 group-hover:text-blue-300 truncate">
                          {t.topic}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Last seen <span className="font-mono tabular-nums">{t.lastSeenYear}</span>
                        </p>
                      </div>
                      <span className="font-mono text-xs text-slate-300 tabular-nums shrink-0">
                        {t.count} Q{t.count === 1 ? '' : 's'}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Topic-by-Year Matrix Table */}
          <section className="glass-panel rounded-2xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-white">Topic frequency comparison matrix</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Exact question count per topic across each selected year
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={matrixSearch}
                    onChange={(e) => setMatrixSearch(e.target.value)}
                    placeholder="Filter topics…"
                    aria-label="Filter matrix topics"
                    className="rounded-lg bg-[#070E1F] border border-white/[0.12] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 w-44"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | TopicTrend)}
                  aria-label="Filter by yearly pattern"
                  className="rounded-lg bg-[#070E1F] border border-white/[0.12] px-3 py-1.5 text-xs text-white"
                >
                  <option value="all" className="bg-[#0A1328]">All patterns</option>
                  <option value="Consistent" className="bg-[#0A1328]">Consistent</option>
                  <option value="Repeated" className="bg-[#0A1328]">Repeated</option>
                  <option value="New" className="bg-[#0A1328]">New</option>
                  <option value="Absent recently" className="bg-[#0A1328]">Absent recently</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                    <th className="py-3 px-5 sm:px-6 min-w-[220px]">Topic</th>
                    {activeMetrics.years.map((yr) => (
                      <th key={yr} className="py-3 px-3 text-center font-mono tabular-nums min-w-[68px]">
                        {yr}
                      </th>
                    ))}
                    <th className="py-3 px-4 text-right font-mono">Total</th>
                    <th className="py-3 px-5 sm:px-6 text-right min-w-[130px]">Pattern</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-xs">
                  {filteredMatrix.map((row) => (
                    <tr
                      key={row.topic}
                      onClick={() => onInspectTopic(row.topic)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-5 sm:px-6">
                        <p className="text-sm font-medium text-slate-100">{row.topic}</p>
                        <p className="text-xs text-slate-500">{row.chapter}</p>
                      </td>
                      {activeMetrics.years.map((yr) => {
                        const count = row.countsByYear[yr] ?? 0;
                        const cellBg =
                          count === 0
                            ? 'text-slate-600'
                            : count === 1
                            ? 'bg-blue-500/[0.14] text-blue-200 font-medium'
                            : 'bg-blue-500/[0.3] text-white font-semibold';
                        return (
                          <td
                            key={yr}
                            className={`py-3 px-3 text-center font-mono tabular-nums ${cellBg}`}
                          >
                            {count === 0 ? '—' : count}
                          </td>
                        );
                      })}
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-white font-semibold text-sm">
                        {row.total}
                      </td>
                      <td
                        className={`py-3 px-5 sm:px-6 text-right font-medium whitespace-nowrap ${
                          row.status === 'Consistent'
                            ? 'text-blue-300'
                            : row.status === 'New'
                            ? 'text-violet-300'
                            : row.status === 'Absent recently'
                            ? 'text-slate-400'
                            : 'text-slate-200'
                        }`}
                      >
                        {row.status}
                      </td>
                    </tr>
                  ))}
                  {filteredMatrix.length === 0 && (
                    <tr>
                      <td
                        colSpan={activeMetrics.years.length + 3}
                        className="py-10 text-center text-slate-400"
                      >
                        No topics match the current search or pattern filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
