import { useCallback, useMemo, useState } from 'react';
import { DEMO_ANALYSIS_RECORD } from './data/demoAnalysis.ts';
import type {
  AIInsights,
  AnalysisRecord,
  AnalyzedQuestion,
  NavPage,
  ToastMessage,
} from './types/analysis.ts';
import { computeAnalysisMetrics } from './utils/analytics.ts';
import { exportAnalysisPdf } from './utils/pdfReport.ts';
import {
  clearAnalysisHistory,
  deleteAnalysisFromHistory,
  loadAnalysisHistory,
  saveAnalysisToHistory,
  updateAnalysisInHistory,
} from './utils/storage.ts';
import { Sidebar } from './components/Sidebar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { ToastContainer } from './components/ToastContainer.tsx';
import { QuestionDrawer } from './components/QuestionDrawer.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { InputPapersPage } from './pages/InputPapersPage.tsx';
import { TopicFrequencyPage } from './pages/TopicFrequencyPage.tsx';
import { YearComparisonPage } from './pages/YearComparisonPage.tsx';
import { InsightsPage } from './pages/InsightsPage.tsx';
import { QuestionExplorerPage } from './pages/QuestionExplorerPage.tsx';
import { AnalysisHistoryPage } from './pages/AnalysisHistoryPage.tsx';

interface DrawerState {
  open: boolean;
  title: string;
  subtitle?: string;
  questions: AnalyzedQuestion[];
  highlightedQuestionId?: string;
}

export default function App() {
  const [history, setHistory] = useState<AnalysisRecord[]>(() => loadAnalysisHistory());
  const [activeRecord, setActiveRecord] = useState<AnalysisRecord>(() => {
    const saved = loadAnalysisHistory();
    return saved.length > 0 ? saved[0] : DEMO_ANALYSIS_RECORD;
  });
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [drawer, setDrawer] = useState<DrawerState>({
    open: false,
    title: '',
    questions: [],
  });

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const metrics = useMemo(
    () => computeAnalysisMetrics(activeRecord.questions, activeRecord.papers),
    [activeRecord.questions, activeRecord.papers]
  );

  const allRecords = useMemo(() => {
    return [...history, DEMO_ANALYSIS_RECORD];
  }, [history]);

  const handleNavigate = useCallback((page: NavPage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAnalysisComplete = useCallback(
    (record: AnalysisRecord) => {
      const { history: updated, saved, error } = saveAnalysisToHistory(record);
      setHistory(updated);
      setActiveRecord(record);
      setActivePage('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (saved) {
        notify(
          'success',
          'Analysis complete',
          `Processed ${record.questions.length} questions across ${record.papers.length} paper${record.papers.length === 1 ? '' : 's'} for ${record.subject}.`
        );
      } else {
        notify(
          'info',
          'Analysis complete (not saved to storage)',
          error ?? 'Could not persist this report in browser local storage.'
        );
      }
    },
    [notify]
  );

  const handleOpenRecord = useCallback(
    (record: AnalysisRecord) => {
      setActiveRecord(record);
      setActivePage('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify(
        'info',
        'Report loaded',
        record.isDemo ? `Viewing ${record.subject} (DEMO DATA).` : `Viewing ${record.subject}.`
      );
    },
    [notify]
  );

  const handleDeleteRecord = useCallback(
    (id: string) => {
      const updated = deleteAnalysisFromHistory(id);
      setHistory(updated);
      if (activeRecord.id === id) {
        setActiveRecord(updated.length > 0 ? updated[0] : DEMO_ANALYSIS_RECORD);
      }
      notify('success', 'Analysis deleted', 'The saved report was removed from local storage.');
    },
    [activeRecord.id, notify]
  );

  const handleClearHistory = useCallback(() => {
    clearAnalysisHistory();
    setHistory([]);
    if (!activeRecord.isDemo) {
      setActiveRecord(DEMO_ANALYSIS_RECORD);
    }
    notify('success', 'History cleared', 'All saved reports were removed from local storage.');
  }, [activeRecord.isDemo, notify]);

  const handleUpdateInsights = useCallback(
    (insights: AIInsights) => {
      const updatedRecord: AnalysisRecord = { ...activeRecord, insights };
      setActiveRecord(updatedRecord);
      if (!updatedRecord.isDemo) {
        setHistory(updateAnalysisInHistory(updatedRecord));
      }
    },
    [activeRecord]
  );

  const handleExportRecordPdf = useCallback(
    (recordToExport: AnalysisRecord) => {
      try {
        const recordMetrics = computeAnalysisMetrics(
          recordToExport.questions,
          recordToExport.papers
        );
        exportAnalysisPdf(recordToExport, recordMetrics);
        notify(
          'success',
          'PDF report exported',
          `Downloaded summary report for ${recordToExport.subject}.`
        );
      } catch {
        notify(
          'error',
          'PDF export failed',
          'Unable to generate the PDF report right now. Please try again.'
        );
      }
    },
    [notify]
  );

  const handleInspectTopic = useCallback(
    (topicName: string) => {
      const lower = topicName.trim().toLowerCase();
      const matched = activeRecord.questions.filter(
        (q) => q.topic.toLowerCase() === lower
      );
      const stat = metrics.topicStats.find((t) => t.topic.toLowerCase() === lower);
      setDrawer({
        open: true,
        title: stat?.topic ?? topicName,
        subtitle: stat
          ? `${stat.chapter} · ${stat.count} question${stat.count === 1 ? '' : 's'} (${stat.percentage}%) · Years: ${stat.years.join(', ')}`
          : `${matched.length} matching question${matched.length === 1 ? '' : 's'}`,
        questions: matched,
      });
    },
    [activeRecord.questions, metrics.topicStats]
  );

  const handleInspectSimilarityGroup = useCallback(
    (patternLabel: string) => {
      const lower = patternLabel.trim().toLowerCase();
      const group =
        metrics.similarityGroups.find((g) => g.label.toLowerCase() === lower) ??
        metrics.similarityGroups.find(
          (g) => g.label.toLowerCase().includes(lower) || lower.includes(g.label.toLowerCase())
        );

      if (group) {
        setDrawer({
          open: true,
          title: group.label,
          subtitle: `Repeated pattern · ${group.count} occurrences across ${group.years.join(', ')}`,
          questions: group.questions,
        });
        return;
      }

      const fallback = activeRecord.questions.filter(
        (q) =>
          q.similarityLabel.toLowerCase().includes(lower) ||
          q.topic.toLowerCase().includes(lower)
      );
      setDrawer({
        open: true,
        title: patternLabel,
        subtitle: `${fallback.length} matching question${fallback.length === 1 ? '' : 's'}`,
        questions: fallback,
      });
    },
    [activeRecord.questions, metrics.similarityGroups]
  );

  const handleInspectQuestion = useCallback(
    (question: AnalyzedQuestion) => {
      const group = metrics.similarityMap[question.similarityGroupId];
      if (group && group.questions.length >= 2) {
        setDrawer({
          open: true,
          title: `${question.topic} — Similar Questions`,
          subtitle: `${group.label} · ${group.count} matching questions across ${group.years.join(', ')}`,
          questions: group.questions,
          highlightedQuestionId: question.id,
        });
        return;
      }
      setDrawer({
        open: true,
        title: `${question.questionNumber} (${question.year})`,
        subtitle: `${question.topic} · ${question.chapter} · No repeated counterpart detected`,
        questions: [question],
        highlightedQuestionId: question.id,
      });
    },
    [metrics.similarityMap]
  );

  return (
    <div className="min-h-screen flex bg-transparent text-slate-100">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeSubject={activeRecord.subject}
        activeYearRange={metrics.yearRangeLabel}
        isDemo={activeRecord.isDemo}
        historyCount={history.length}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <TopBar
          activePage={activePage}
          activeSubject={activeRecord.subject}
          isDemo={activeRecord.isDemo}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onExportPdf={() => handleExportRecordPdf(activeRecord)}
          onNewAnalysis={() => handleNavigate('input')}
          canExport={activeRecord.questions.length > 0}
        />

        <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-8 py-6 sm:py-8 min-w-0">
          {activePage === 'dashboard' && (
            <DashboardPage
              record={activeRecord}
              metrics={metrics}
              history={history}
              onNavigate={handleNavigate}
              onInspectTopic={handleInspectTopic}
              onOpenRecord={handleOpenRecord}
              onExportPdf={() => handleExportRecordPdf(activeRecord)}
            />
          )}

          {activePage === 'input' && (
            <InputPapersPage
              onAnalysisComplete={handleAnalysisComplete}
              onNotify={notify}
            />
          )}

          {activePage === 'topics' && (
            <TopicFrequencyPage
              record={activeRecord}
              allRecords={allRecords}
              onSelectRecord={(rec) => setActiveRecord(rec)}
              onInspectTopic={handleInspectTopic}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'comparison' && (
            <YearComparisonPage
              record={activeRecord}
              onInspectTopic={handleInspectTopic}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'insights' && (
            <InsightsPage
              record={activeRecord}
              metrics={metrics}
              onUpdateInsights={handleUpdateInsights}
              onInspectTopic={handleInspectTopic}
              onInspectSimilarityGroup={handleInspectSimilarityGroup}
              onNavigate={handleNavigate}
              onNotify={notify}
            />
          )}

          {activePage === 'explorer' && (
            <QuestionExplorerPage
              record={activeRecord}
              metrics={metrics}
              onInspectQuestion={handleInspectQuestion}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'history' && (
            <AnalysisHistoryPage
              history={history}
              activeRecordId={activeRecord.id}
              onOpenRecord={handleOpenRecord}
              onDeleteRecord={handleDeleteRecord}
              onClearHistory={handleClearHistory}
              onExportRecordPdf={handleExportRecordPdf}
              onNavigate={handleNavigate}
            />
          )}
        </main>
      </div>

      <QuestionDrawer
        open={drawer.open}
        title={drawer.title}
        subtitle={drawer.subtitle}
        questions={drawer.questions}
        highlightedQuestionId={drawer.highlightedQuestionId}
        questionFrequencyMap={metrics.questionFrequencyMap}
        onClose={() => setDrawer((prev) => ({ ...prev, open: false }))}
        onExploreTopic={(topic) => handleInspectTopic(topic)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
