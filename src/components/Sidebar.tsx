import {
  BarChart3,
  FilePlus2,
  GitCompareArrows,
  History,
  LayoutDashboard,
  Lightbulb,
  Search,
  X,
} from 'lucide-react';
import type { NavPage } from '../types/analysis.ts';
import { BrandMark } from './BrandMark.tsx';

interface SidebarProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeSubject: string;
  activeYearRange: string;
  isDemo: boolean;
  historyCount: number;
}

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'input', label: 'Input Papers', icon: FilePlus2 },
  { id: 'topics', label: 'Topic Frequency', icon: BarChart3 },
  { id: 'comparison', label: 'Year Comparison', icon: GitCompareArrows },
  { id: 'insights', label: 'AI Insights', icon: Lightbulb },
  { id: 'explorer', label: 'Question Explorer', icon: Search },
  { id: 'history', label: 'Analysis History', icon: History },
];

export function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  activeSubject,
  activeYearRange,
  isDemo,
  historyCount,
}: SidebarProps) {
  const handleSelect = (page: NavPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between gap-3 px-5 h-16 border-b border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer group min-w-0"
        >
          <BrandMark className="w-8 h-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            EXAMINEX
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/25 to-violet-600/15 text-white border border-blue-400/30'
                  : 'text-slate-300/85 hover:text-white hover:bg-white/[0.05] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'history' && historyCount > 0 && (
                <span className="font-mono text-xs tabular-nums text-slate-400">
                  {historyCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-white/[0.08] shrink-0">
        <p className="text-xs text-slate-400 mb-1">Active workspace</p>
        <p className="text-sm font-medium text-slate-100 truncate" title={activeSubject}>
          {activeSubject}
        </p>
        <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 truncate">
          <span className="font-mono tabular-nums">{activeYearRange}</span>
          {isDemo && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300 font-medium">DEMO DATA</span>
            </>
          )}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 glass-sidebar z-30">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-black/70 backdrop-blur-sm"
          onClick={onCloseMobile}
        >
          <aside
            className="w-72 max-w-[85vw] h-full glass-sidebar shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
