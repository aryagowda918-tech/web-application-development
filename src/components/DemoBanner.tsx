import { ArrowRight, Info } from 'lucide-react';

interface DemoBannerProps {
  onAnalyzeOwn: () => void;
}

export function DemoBanner({ onAnalyzeOwn }: DemoBannerProps) {
  return (
    <div
      role="status"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-500/[0.08] px-4 py-3 text-sm"
    >
      <div className="flex items-start sm:items-center gap-2.5 text-amber-100/95">
        <Info className="w-4 h-4 text-amber-300 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
        <p className="leading-snug">
          <strong className="font-semibold text-amber-200">DEMO DATA</strong>
          <span className="mx-2 text-amber-300/60" aria-hidden="true">·</span>
          <span className="text-slate-200/90">
            Showing sample Data Structures &amp; Algorithms papers (2021–2024) with computed counts. Paste or upload your own papers to run a live Gemini analysis.
          </span>
        </p>
      </div>
      <button
        type="button"
        onClick={onAnalyzeOwn}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-300/30 px-3.5 py-1.5 text-xs font-medium text-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        Analyze Your Papers
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
