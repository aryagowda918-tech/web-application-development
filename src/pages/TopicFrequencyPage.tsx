import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpDown, ChevronRight, RotateCcw } from 'lucide-react';
import type { AnalysisRecord, NavPage } from '../types/analysis.ts';
import { computeAnalysisMetrics } from '../utils/analytics.ts';
import { ChartTooltip } from '../components/ChartTooltip.tsx';
import { DemoBanner } from '../components/DemoBanner.tsx';

interface TopicFrequencyPageProps {
  record: AnalysisRecord;
  allRecords: AnalysisRecord[];
  onSelectRecord: (record: AnalysisRecord) => void;
  onInspectTopic: (topic: string) => void;
  onNavigate: (page: NavPage) => void;
}

type SortKey = 'count' | 'topic' | 'chapter' | 'confidence';

const CHART_PALETTE = [
  '#3B82F6',
  '#6366F1',
  '#8B5CF6',
  '#0EA5E9',
  '#A78BFA',
  '#60A5FA',
  '#38BDF8',
  '#818CF8',
  '#C084FC',
  '#2563EB',
];

export function TopicFrequencyPage({
  record,
  allRecords,
  onSelectRecord,
  onInspectTopic,
  onNavigate,
}: TopicFrequencyPageProps) {
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('count');
  const [sortAsc, setSortAsc] = useState(false);

  const fullMetrics = useMemo(
    () => computeAnalysisMetrics(record.questions, record.papers),
    [record.questions, record.papers]
  );

  const availableChapters = useMemo(
    () => fullMetrics.chapterStats.map((c) => c.chapter),
    [fullMetrics.chapterStats]
  );

  const availableTopics = useMemo(() => {
    const source =
      selectedChapter === 'all'
        ? fullMetrics.topicStats
        : fullMetrics.topicStats.filter((t) => t.chapter === selectedChapter);
    return source.map((t) => t.topic).sort((a, b) => a.localeCompare(b));
  }, [fullMetrics.topicStats, selectedChapter]);

  const filteredQuestions = useMemo(() => {
    return record.questions.filter((q) => {
      if (selectedYear !== 'all' && String(q.year) !== selectedYear) return false;
      if (selectedChapter !== 'all' && q.chapter !== selectedChapter) return false;
      if (selectedTopic !== 'all' && q.topic !== selectedTopic) return false;
      return true;
    });
  }, [record.questions, selectedYear, selectedChapter, selectedTopic]);

  const filteredMetrics = useMemo(() => {
    const matchingPapers =
      selectedYear === 'all'
        ? record.papers
        : record.papers.filter((p) => String(p.year) === selectedYear);
    return computeAnalysisMetrics(filteredQuestions, matchingPapers);
  }, [filteredQuestions, record.papers, selectedYear]);

  const sortedTopics = useMemo(() => {
    const list = [...filteredMetrics.topicStats];
    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'count') cmp = a.count - b.count || a.years.length - b.years.length;
      else if (sortKey === 'topic') cmp = a.topic.localeCompare(b.topic);
      else if (sortKey === 'chapter') cmp = a.chapter.localeCompare(b.chapter);
      else cmp = a.avgConfidence - b.avgConfidence;
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [filteredMetrics.topicStats, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'topic' || key === 'chapter');
    }
  };

  const hasActiveFilters =
    selectedYear !== 'all' || selectedChapter !== 'all' || selectedTopic !== 'all';

  const resetFilters = () => {
    setSelectedYear('all');
    setSelectedChapter('all');
    setSelectedTopic('all');
  };

  const barData = filteredMetrics.topicStats.slice(0, 10).map((t) => ({
    name: t.topic.length > 20 ? `${t.topic.slice(0, 18)}…` : t.topic,
    fullTopic: t.topic,
    Questions: t.count,
    Percentage: t.percentage,
  }));

  const donutData = filteredMetrics.chapterStats.map((c, idx) => ({
    name: c.chapter,
    value: c.count,
    percentage: c.percentage,
    color: CHART_PALETTE[idx % CHART_PALETTE.length],
  }));

  const maxRankCount = filteredMetrics.top5Topics[0]?.count ?? 1;

  return (
    <div className="space-y-6">
      {record.isDemo && <DemoBanner onAnalyzeOwn={() => onNavigate('input')} />}

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Topic Frequency Analysis
        </h1>
        <p className="text-sm text-slate-400 mt-1.5">
          Exact frequency counts and percentage shares computed from{' '}
          <span className="font-mono tabular-nums text-slate-200">{filteredMetrics.totalQuestions}</span>{' '}
          matching question{filteredMetrics.totalQuestions === 1 ? '' : 's'}. Click any topic to view its original questions.
        </p>
      </div>

      {/* Filter Bar */}
      <section aria-label="Topic filters" className="glass-panel rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label htmlFor="filter-subject" className="block text-xs font-medium text-slate-400 mb-1.5">
              Subject dataset
            </label>
            <select
              id="filter-subject"
              value={record.id}
              onChange={(e) => {
                const match = allRecords.find((r) => r.id === e.target.value);
                if (match) {
                  onSelectRecord(match);
                  resetFilters();
                }
              }}
              className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2 text-xs text-white"
            >
              {allRecords.map((r) => (
                <option key={r.id} value={r.id} className="bg-[#0A1328]">
                  {r.subject}
                  {r.isDemo ? ' (DEMO DATA)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-year" className="block text-xs font-medium text-slate-400 mb-1.5">
              Academic year
            </label>
            <select
              id="filter-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2 text-xs text-white"
            >
              <option value="all" className="bg-[#0A1328]">
                All years ({fullMetrics.years.length})
              </option>
              {[...fullMetrics.years].reverse().map((yr) => (
                <option key={yr} value={String(yr)} className="bg-[#0A1328]">
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-chapter" className="block text-xs font-medium text-slate-400 mb-1.5">
              Chapter
            </label>
            <select
              id="filter-chapter"
              value={selectedChapter}
              onChange={(e) => {
                setSelectedChapter(e.target.value);
                setSelectedTopic('all');
              }}
              className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2 text-xs text-white"
            >
              <option value="all" className="bg-[#0A1328]">
                All chapters ({availableChapters.length})
              </option>
              {availableChapters.map((ch) => (
                <option key={ch} value={ch} className="bg-[#0A1328]">
                  {ch}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-topic" className="block text-xs font-medium text-slate-400 mb-1.5">
              Topic
            </label>
            <select
              id="filter-topic"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] px-3.5 py-2 text-xs text-white"
            >
              <option value="all" className="bg-[#0A1328]">
                All topics ({availableTopics.length})
              </option>
              {availableTopics.map((tp) => (
                <option key={tp} value={tp} className="bg-[#0A1328]">
                  {tp}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3.5 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-400 font-mono tabular-nums">
              Showing {filteredMetrics.uniqueTopics} topic{filteredMetrics.uniqueTopics === 1 ? '' : 's'} ·{' '}
              {filteredMetrics.totalQuestions} question{filteredMetrics.totalQuestions === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-blue-300 hover:text-blue-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset filters
            </button>
          </div>
        )}
      </section>

      {filteredMetrics.topicStats.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center">
          <p className="text-base font-medium text-white">No topics match these filters</p>
          <p className="text-sm text-slate-400 mt-1">
            Try clearing one or more filters to view the full distribution.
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
        <>
          {/* Top 5 Topic Ranking Cards */}
          <section aria-label="Top 5 topic rankings">
            <h2 className="text-base font-semibold text-white mb-3.5">
              Top {Math.min(5, filteredMetrics.top5Topics.length)} most frequently tested topics
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {filteredMetrics.top5Topics.map((topic, idx) => {
                const pctBar = Math.max(10, Math.round((topic.count / maxRankCount) * 100));
                return (
                  <button
                    key={topic.topic}
                    type="button"
                    onClick={() => onInspectTopic(topic.topic)}
                    className="glass-panel-hover rounded-2xl p-4 text-left flex flex-col justify-between cursor-pointer group"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono text-slate-400 tabular-nums">
                        <span className="text-blue-300 font-medium">Rank 0{idx + 1}</span>
                        <span>{topic.percentage}%</span>
                      </div>
                      <h3 className="text-sm font-semibold text-white group-hover:text-blue-300 transition-colors mt-2.5 leading-snug line-clamp-2">
                        {topic.topic}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 truncate">{topic.chapter}</p>
                    </div>
                    <div className="mt-4">
                      <div className="flex items-baseline justify-between text-xs mb-1.5">
                        <span className="font-mono text-lg font-semibold text-white tabular-nums">
                          {topic.count}
                        </span>
                        <span className="text-slate-400 font-mono tabular-nums">
                          {topic.years.length} yr{topic.years.length === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
                          style={{ width: `${pctBar}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Dual Charts: Topic Bar + Chapter Donut */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="glass-panel rounded-2xl p-5 sm:p-6 xl:col-span-7">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-white">Topic frequency bar chart</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Top {barData.length} topics by number of questions — click a bar to inspect questions
                </p>
              </div>
              <div className="h-[320px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={barData}
                    layout="vertical"
                    margin={{ top: 0, right: 20, left: 6, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: '#94A3B8', fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={145}
                      tick={{ fill: '#CBD5E1', fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<ChartTooltip valueSuffix=" Qs" />}
                      cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                    />
                    <Bar
                      dataKey="Questions"
                      radius={[0, 6, 6, 0]}
                      barSize={20}
                      className="cursor-pointer"
                      onClick={(entry) => {
                        const topicName = (entry as unknown as { fullTopic?: string })?.fullTopic;
                        if (topicName) onInspectTopic(topicName);
                      }}
                    >
                      {barData.map((entry, idx) => (
                        <Cell
                          key={entry.fullTopic}
                          fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-5 sm:p-6 xl:col-span-5 flex flex-col">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-white">Chapter share donut</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Click a chapter below to filter topics within it
                </p>
              </div>
              <div className="h-[210px] w-full min-w-0 relative">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={2.5}
                      stroke="rgba(6,11,24,0.8)"
                      strokeWidth={2}
                      className="cursor-pointer"
                      onClick={(entry) => {
                        const ch = (entry as unknown as { name?: string })?.name;
                        if (ch) {
                          setSelectedChapter((prev) => (prev === ch ? 'all' : ch));
                          setSelectedTopic('all');
                        }
                      }}
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip valueSuffix=" questions" />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-2xl font-semibold text-white tabular-nums">
                    {filteredMetrics.totalQuestions}
                  </span>
                  <span className="text-xs text-slate-400">questions</span>
                </div>
              </div>

              <div className="mt-4 divide-y divide-white/[0.06] max-h-[160px] overflow-y-auto">
                {donutData.map((entry) => {
                  const active = selectedChapter === entry.name;
                  return (
                    <button
                      key={entry.name}
                      type="button"
                      onClick={() => {
                        setSelectedChapter((prev) => (prev === entry.name ? 'all' : entry.name));
                        setSelectedTopic('all');
                      }}
                      className={`w-full py-2 flex items-center justify-between gap-3 text-xs text-left transition-colors cursor-pointer ${
                        active ? 'text-blue-300 font-medium' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: entry.color }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{entry.name}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-400 shrink-0">
                        {entry.value} ({entry.percentage}%)
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Full Topic Distribution Table */}
          <section className="glass-panel rounded-2xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08]">
              <h2 className="text-base font-semibold text-white">All topics breakdown</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-400">
                    <th className="py-3 px-5 sm:px-6">
                      <button
                        type="button"
                        onClick={() => toggleSort('topic')}
                        className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                      >
                        Topic <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleSort('chapter')}
                        className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                      >
                        Chapter <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('count')}
                        className="inline-flex items-center gap-1 hover:text-white cursor-pointer ml-auto"
                      >
                        Questions <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">Share</th>
                    <th className="py-3 px-4">Years appeared</th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleSort('confidence')}
                        className="inline-flex items-center gap-1 hover:text-white cursor-pointer ml-auto"
                      >
                        Avg confidence <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </th>
                    <th className="py-3 px-5 sm:px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {sortedTopics.map((topic) => (
                    <tr
                      key={topic.topic}
                      onClick={() => onInspectTopic(topic.topic)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5 sm:px-6 font-medium text-slate-100">{topic.topic}</td>
                      <td className="py-3.5 px-4 text-slate-400 text-xs">{topic.chapter}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white font-medium">
                        {topic.count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-blue-300 text-xs">
                        {topic.percentage}%
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-300 whitespace-nowrap">
                        {topic.years.join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-300">
                        {Math.round(topic.avgConfidence * 100)}%
                      </td>
                      <td className="py-3.5 px-5 sm:px-6 text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-300 whitespace-nowrap">
                          View
                          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
