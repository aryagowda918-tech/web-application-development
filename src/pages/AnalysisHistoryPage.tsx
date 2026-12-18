import { useState } from 'react';
import { ArrowRight, Download, FolderOpen, Trash2 } from 'lucide-react';
import { DEMO_ANALYSIS_RECORD } from '../data/demoAnalysis.ts';
import type { AnalysisRecord, NavPage } from '../types/analysis.ts';
import { computeAnalysisMetrics, formatAnalysisDate } from '../utils/analytics.ts';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';

interface AnalysisHistoryPageProps {
  history: AnalysisRecord[];
  activeRecordId: string;
  onOpenRecord: (record: AnalysisRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearHistory: () => void;
  onExportRecordPdf: (record: AnalysisRecord) => void;
  onNavigate: (page: NavPage) => void;
}

export function AnalysisHistoryPage({
  history,
  activeRecordId,
  onOpenRecord,
  onDeleteRecord,
  onClearHistory,
  onExportRecordPdf,
  onNavigate,
}: AnalysisHistoryPageProps) {
  const [pendingDelete, setPendingDelete] = useState<AnalysisRecord | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const demoMetrics = computeAnalysisMetrics(
    DEMO_ANALYSIS_RECORD.questions,
    DEMO_ANALYSIS_RECORD.papers
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Analysis History
          </h1>
          <p className="text-sm text-slate-400 mt-1.5">
            Your analyses are saved locally in this browser’s storage. Open any saved report, export a PDF, or remove entries.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-rose-200 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear History
          </button>
        )}
      </div>

      {/* Saved User Analyses */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">Saved analyses</h2>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {history.length} saved
          </span>
        </div>

        {history.length === 0 ? (
          <div className="py-14 px-6 text-center max-w-md mx-auto">
            <p className="text-base font-medium text-white">No saved analyses yet</p>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              Submit your own question papers to generate and store a permanent examination report in this browser.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('input')}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-lg cursor-pointer"
            >
              Analyze Your First Paper
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07]">
            {history.map((item) => {
              const m = computeAnalysisMetrics(item.questions, item.papers);
              const isActive = item.id === activeRecordId;

              return (
                <article
                  key={item.id}
                  className={`px-5 sm:px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    isActive ? 'bg-blue-500/[0.05]' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <h3 className="text-base font-semibold text-white truncate">{item.subject}</h3>
                      {isActive && (
                        <span className="text-xs font-medium text-blue-300">Currently open</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{formatAnalysisDate(item.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-300">{m.yearRangeLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {m.totalPapers} paper{m.totalPapers === 1 ? '' : 's'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {m.totalQuestions} question{m.totalQuestions === 1 ? '' : 's'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{m.uniqueTopics} topics</span>
                    </p>
                    {m.mostFrequentTopic && (
                      <p className="text-xs text-slate-400 mt-1.5">
                        Top topic:{' '}
                        <span className="text-slate-200 font-medium">{m.mostFrequentTopic.topic}</span>{' '}
                        <span className="font-mono tabular-nums text-slate-400">
                          ({m.mostFrequentTopic.count} Qs · {m.mostFrequentTopic.percentage}%)
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenRecord(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-600/25 hover:bg-blue-600/35 border border-blue-400/35 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      {isActive ? 'View Dashboard' : 'Open Report'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportRecordPdf(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Export PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      aria-label={`Delete ${item.subject}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Built-in Demo Dataset Reference */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 className="text-base font-semibold text-white">{DEMO_ANALYSIS_RECORD.subject}</h2>
            <span className="text-xs font-semibold text-amber-300">DEMO DATA</span>
            {activeRecordId === DEMO_ANALYSIS_RECORD.id && (
              <span className="text-xs text-blue-300">Currently open</span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
            <span>{demoMetrics.yearRangeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{demoMetrics.totalPapers} sample papers</span>
            <span aria-hidden="true">·</span>
            <span>{demoMetrics.totalQuestions} questions</span>
            <span aria-hidden="true">·</span>
            <span>{demoMetrics.uniqueTopics} topics</span>
          </p>
          <p className="text-xs text-slate-400 mt-1.5">
            Built-in demonstration dataset. Kept separate from your personal saved analyses and unaffected by Clear History.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenRecord(DEMO_ANALYSIS_RECORD)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Open Demo
          </button>
          <button
            type="button"
            onClick={() => onExportRecordPdf(DEMO_ANALYSIS_RECORD)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export PDF
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete saved analysis?"
        description={
          pendingDelete
            ? `Remove "${pendingDelete.subject}" (${formatAnalysisDate(pendingDelete.createdAt)}) from local browser storage? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Analysis"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onDeleteRecord(pendingDelete.id);
            setPendingDelete(null);
          }
        }}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all saved analyses?"
        description={`This will permanently remove all ${history.length} saved analysis report${history.length === 1 ? '' : 's'} from this browser. The built-in demo dataset remains available.`}
        confirmLabel="Clear All History"
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearHistory();
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
}
