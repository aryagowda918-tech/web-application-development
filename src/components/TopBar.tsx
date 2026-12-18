import { Download, Menu, Plus } from 'lucide-react';
import type { NavPage } from '../types/analysis.ts';

interface TopBarProps {
  activePage: NavPage;
  activeSubject: string;
  isDemo: boolean;
  onOpenMobileMenu: () => void;
  onExportPdf: () => void;
  onNewAnalysis: () => void;
  canExport: boolean;
}

const PAGE_LABELS: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  input: 'Input Papers',
  topics: 'Topic Frequency',
  comparison: 'Year Comparison',
  insights: 'AI Insights',
  explorer: 'Question Explorer',
  history: 'Analysis History',
};

export function TopBar({
  activePage,
  activeSubject,
  isDemo,
  onOpenMobileMenu,
  onExportPdf,
  onNewAnalysis,
  canExport,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 h-16 glass-header flex items-center justify-between gap-4 px-4 sm:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-slate-400 whitespace-nowrap shrink-0">Examinex</span>
          <span className="hidden sm:inline text-slate-600 shrink-0" aria-hidden="true">/</span>
          <span className="font-medium text-white truncate whitespace-nowrap">
            {PAGE_LABELS[activePage]}
          </span>
        </div>
      </div>

      <div className="hidden xl:flex items-center gap-2 text-xs text-slate-400 min-w-0 max-w-md truncate">
        <span className="truncate text-slate-300">{activeSubject}</span>
        {isDemo && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300 font-medium whitespace-nowrap shrink-0">DEMO DATA</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {canExport && (
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Export PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
        )}
        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Analyze Papers</span>
          <span className="sm:hidden">Analyze</span>
        </button>
      </div>
    </header>
  );
}
