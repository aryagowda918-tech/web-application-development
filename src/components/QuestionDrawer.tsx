import { useEffect } from 'react';
import { X, CopyCheck } from 'lucide-react';
import type { AnalyzedQuestion } from '../types/analysis.ts';

interface QuestionDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  questions: AnalyzedQuestion[];
  highlightedQuestionId?: string;
  questionFrequencyMap: Record<string, number>;
  onClose: () => void;
  onExploreTopic?: (topic: string) => void;
}

export function QuestionDrawer({
  open,
  title,
  subtitle,
  questions,
  highlightedQuestionId,
  questionFrequencyMap,
  onClose,
  onExploreTopic,
}: QuestionDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const sorted = [...questions].sort((a, b) => {
    if (a.id === highlightedQuestionId) return -1;
    if (b.id === highlightedQuestionId) return 1;
    return b.year - a.year || a.questionNumber.localeCompare(b.questionNumber);
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl h-full bg-[#091226] border-l border-white/10 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/[0.08]">
          <div className="min-w-0">
            <h2 id="question-drawer-title" className="text-lg font-semibold text-white truncate">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-2 divide-y divide-white/[0.07]">
          {sorted.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              No questions match this selection.
            </div>
          ) : (
            sorted.map((q) => {
              const freq = questionFrequencyMap[q.id] ?? 1;
              const isHighlighted = q.id === highlightedQuestionId;

              return (
                <article
                  key={q.id}
                  className={`py-5 ${isHighlighted ? 'bg-blue-500/[0.06] -mx-6 px-6' : ''}`}
                >
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 mb-2">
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
                    {isHighlighted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-blue-300">Selected question</span>
                      </>
                    )}
                  </div>

                  <p className="text-sm text-slate-100 leading-relaxed">{q.originalText}</p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-3">
                    {onExploreTopic ? (
                      <button
                        type="button"
                        onClick={() => onExploreTopic(q.topic)}
                        className="text-violet-300 hover:text-violet-200 underline underline-offset-2 cursor-pointer"
                      >
                        {q.topic}
                      </button>
                    ) : (
                      <span className="text-violet-300">{q.topic}</span>
                    )}
                    <span aria-hidden="true">/</span>
                    <span>{q.chapter}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(q.confidence * 100)}% confidence
                    </span>
                    {freq >= 2 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-blue-300">
                          <CopyCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Similar pattern ({freq}×)
                        </span>
                      </>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="px-6 py-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400">
          <span className="font-mono tabular-nums">
            {sorted.length} question{sorted.length === 1 ? '' : 's'} shown
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-white bg-white/[0.08] hover:bg-white/[0.14] rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
