import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Pencil,
  Plus,
  ScanText,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SAMPLE_PAPER_TEMPLATES } from '../data/demoAnalysis.ts';
import { analyzeQuestionPapers, extractPdfFile } from '../services/api.ts';
import type { AnalysisRecord, PaperInput, PaperSourceType } from '../types/analysis.ts';
import { detectYearFromFilename, previewSplitQuestions } from '../utils/analytics.ts';

interface InputPapersPageProps {
  onAnalysisComplete: (record: AnalysisRecord) => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type InputMode = 'paste' | 'upload';

const ANALYSIS_STAGES = [
  'Validating submitted question papers',
  'Extracting and classifying questions with Gemini AI',
  'Deduplicating entries and calculating topic frequencies',
  'Generating grounded examination insights',
];

export function InputPapersPage({ onAnalysisComplete, onNotify }: InputPapersPageProps) {
  const currentYear = new Date().getFullYear();

  const [subject, setSubject] = useState('');
  const [mode, setMode] = useState<InputMode>('paste');
  const [yearInput, setYearInput] = useState(String(currentYear));
  const [titleInput, setTitleInput] = useState('');
  const [textInput, setTextInput] = useState('');
  const [sourceType, setSourceType] = useState<PaperSourceType>('paste');
  const [fileName, setFileName] = useState<string | undefined>(undefined);
  const [editingPaperId, setEditingPaperId] = useState<string | null>(null);

  // Keep last uploaded PDF File object in state so the user can trigger AI OCR if scanned
  const [pendingPdfFile, setPendingPdfFile] = useState<File | null>(null);
  const [pdfScanWarning, setPdfScanWarning] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [papers, setPapers] = useState<PaperInput[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewItems, setPreviewItems] = useState<string[]>([]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const detectedDraftCount = previewSplitQuestions(textInput).length;

  const resetDraft = (keepMode = true) => {
    setTextInput('');
    setTitleInput('');
    setFileName(undefined);
    setSourceType(keepMode && mode === 'upload' ? 'txt' : 'paste');
    setEditingPaperId(null);
    setPendingPdfFile(null);
    setPdfScanWarning(false);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateDraft = (): { valid: boolean; year?: number; message?: string } => {
    const parsedYear = Number(yearInput);
    if (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > 2100) {
      return { valid: false, message: 'Enter a valid academic year between 1950 and 2100.' };
    }
    if (textInput.trim().length < 20) {
      return {
        valid: false,
        message: 'Enter or extract at least 20 characters of question paper text before adding.',
      };
    }
    return { valid: true, year: parsedYear };
  };

  const handleAddOrUpdatePaper = () => {
    const check = validateDraft();
    if (!check.valid || !check.year) {
      setErrorMessage(check.message ?? 'Please check your question paper input.');
      return;
    }

    const resolvedTitle =
      titleInput.trim() ||
      (fileName ? fileName.replace(/\.(pdf|txt)$/i, '') : `Question Paper ${check.year}`);

    if (editingPaperId) {
      setPapers((prev) =>
        prev.map((p) =>
          p.id === editingPaperId
            ? {
                ...p,
                title: resolvedTitle,
                year: check.year!,
                rawText: textInput.trim(),
                sourceType,
                fileName,
              }
            : p
        )
      );
      onNotify('success', 'Question paper updated', `${resolvedTitle} (${check.year}) saved in queue.`);
    } else {
      const newPaper: PaperInput = {
        id: `paper-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: resolvedTitle,
        year: check.year,
        sourceType: mode === 'paste' ? 'paste' : sourceType,
        fileName,
        rawText: textInput.trim(),
      };
      setPapers((prev) => [...prev, newPaper]);
      onNotify(
        'success',
        'Question paper added',
        `${resolvedTitle} (${check.year}) queued for analysis.`
      );
    }

    resetDraft(true);
  };

  const handleEditQueuedPaper = (paper: PaperInput) => {
    setEditingPaperId(paper.id);
    setYearInput(String(paper.year));
    setTitleInput(paper.title);
    setTextInput(paper.rawText);
    setSourceType(paper.sourceType);
    setFileName(paper.fileName);
    setPendingPdfFile(null);
    setPdfScanWarning(false);
    setMode(paper.sourceType === 'paste' ? 'paste' : 'upload');
    setErrorMessage(null);
  };

  const handleRemovePaper = (id: string) => {
    setPapers((prev) => prev.filter((p) => p.id !== id));
    if (editingPaperId === id) {
      resetDraft(true);
    }
  };

  const handlePreviewDraft = () => {
    const items = previewSplitQuestions(textInput);
    if (items.length === 0) {
      if (papers.length > 0) {
        const combined = papers.flatMap((p) =>
          previewSplitQuestions(p.rawText).map((q) => `[${p.year}] ${q}`)
        );
        setPreviewTitle(`All queued papers (${papers.length})`);
        setPreviewItems(combined);
        setPreviewOpen(true);
        return;
      }
      setErrorMessage('Paste or upload question paper text first to preview detected questions.');
      return;
    }
    setPreviewTitle(titleInput.trim() || `Current draft (${yearInput})`);
    setPreviewItems(items);
    setPreviewOpen(true);
  };

  const handlePreviewPaper = (paper: PaperInput) => {
    setPreviewTitle(`${paper.title} (${paper.year})`);
    setPreviewItems(previewSplitQuestions(paper.rawText));
    setPreviewOpen(true);
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setErrorMessage(null);
    setPdfScanWarning(false);
    setIsExtracting(true);

    const addedMultiple: PaperInput[] = [];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const lower = file.name.toLowerCase();
      const isTxt = lower.endsWith('.txt') || file.type === 'text/plain';
      const isPdf = lower.endsWith('.pdf') || file.type === 'application/pdf';

      if (!isTxt && !isPdf) {
        errors.push(`${file.name}: Only .pdf and .txt files are supported.`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        errors.push(`${file.name}: File exceeds the 10 MB limit.`);
        continue;
      }

      setExtractionStatus(`Extracting text from ${file.name} (${i + 1}/${files.length})…`);
      const guessedYear = detectYearFromFilename(file.name) ?? (Number(yearInput) || currentYear);
      const cleanTitle = file.name.replace(/\.(pdf|txt)$/i, '');

      try {
        let extractedText = '';
        let likelyScanned = false;

        if (isTxt) {
          extractedText = (await file.text()).trim();
        } else {
          const result = await extractPdfFile(file);
          extractedText = result.text.trim();
          likelyScanned = result.isLikelyScanned;
        }

        if (files.length === 1) {
          // Load directly into verification editor so student can review/edit before queuing
          setEditingPaperId(null);
          setSourceType(isPdf ? 'pdf' : 'txt');
          setFileName(file.name);
          setTitleInput(cleanTitle);
          setYearInput(String(guessedYear));
          setTextInput(extractedText);
          setPendingPdfFile(isPdf ? file : null);
          setPdfScanWarning(isPdf && likelyScanned);

          if (isPdf && likelyScanned) {
            onNotify(
              'info',
              'Minimal text detected in PDF',
              'This PDF looks scanned. Use "Try AI OCR" below or paste the questions manually.'
            );
          } else if (extractedText.length > 0) {
            onNotify(
              'success',
              'Text extracted for verification',
              `Review and edit ${file.name}, then click Add Question Paper.`
            );
          }
        } else {
          if (extractedText.length < 20) {
            errors.push(`${file.name}: Very little text extracted (upload individually to run AI OCR).`);
            continue;
          }
          addedMultiple.push({
            id: `paper-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
            title: cleanTitle,
            year: guessedYear,
            sourceType: isPdf ? 'pdf' : 'txt',
            fileName: file.name,
            rawText: extractedText,
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Extraction failed.';
        errors.push(`${file.name}: ${msg}`);
        if (files.length === 1 && isPdf) {
          setPendingPdfFile(file);
          setFileName(file.name);
          setSourceType('pdf');
          setTitleInput(cleanTitle);
          setYearInput(String(guessedYear));
          setPdfScanWarning(true);
        }
      }
    }

    if (addedMultiple.length > 0) {
      setPapers((prev) => [...prev, ...addedMultiple]);
      // Open first newly extracted paper in editor so user can immediately verify/edit it
      handleEditQueuedPaper(addedMultiple[0]);
      onNotify(
        'success',
        `${addedMultiple.length} files extracted and queued`,
        'Click Edit on any paper in the queue to review or adjust its extracted text.'
      );
    }

    if (errors.length > 0) {
      setErrorMessage(errors.join(' '));
    }

    setIsExtracting(false);
    setExtractionStatus('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRunOcr = async () => {
    if (!pendingPdfFile) return;
    setErrorMessage(null);
    setIsExtracting(true);
    setExtractionStatus(`Running Gemini OCR on ${pendingPdfFile.name}…`);
    try {
      const result = await extractPdfFile(pendingPdfFile, { ocr: true });
      setTextInput(result.text.trim());
      setPdfScanWarning(result.text.trim().length < 30);
      if (result.text.trim().length >= 30) {
        onNotify('success', 'OCR extraction complete', 'Verify the extracted text before adding.');
      } else {
        setErrorMessage('OCR could not read clear text from this PDF. Please verify the file or paste text directly.');
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'OCR extraction failed.');
    } finally {
      setIsExtracting(false);
      setExtractionStatus('');
    }
  };

  const handleLoadTemplate = (templateId: string) => {
    const tpl = SAMPLE_PAPER_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    if (!subject.trim()) {
      setSubject(tpl.subject);
    }
    setMode('paste');
    setEditingPaperId(null);
    setYearInput(String(tpl.year));
    setTitleInput(tpl.title);
    setTextInput(tpl.text);
    setSourceType('paste');
    setFileName(undefined);
    setPendingPdfFile(null);
    setPdfScanWarning(false);
    setErrorMessage(null);
    onNotify('info', `Loaded sample: ${tpl.label}`, 'Click "Add Question Paper" to queue it, or load another year.');
  };

  const handleAnalyze = async () => {
    setErrorMessage(null);
    const trimmedSubject = subject.trim();
    if (trimmedSubject.length < 2) {
      setErrorMessage('Please enter a subject name (e.g., Data Structures & Algorithms).');
      return;
    }

    let papersToSubmit = [...papers];

    // If queue is empty and user has typed text in editor, validate & include it seamlessly
    if (papersToSubmit.length === 0 && textInput.trim().length > 0) {
      const check = validateDraft();
      if (!check.valid || !check.year) {
        setErrorMessage(check.message ?? 'Please check your question paper input.');
        return;
      }
      papersToSubmit = [
        {
          id: `paper-${Date.now()}`,
          title: titleInput.trim() || `${trimmedSubject} ${check.year}`,
          year: check.year,
          sourceType: mode === 'paste' ? 'paste' : sourceType,
          fileName,
          rawText: textInput.trim(),
        },
      ];
    } else if (textInput.trim().length >= 20 && !editingPaperId) {
      // Prompt user if they have unqueued draft text alongside queued papers
      setErrorMessage(
        'You have unsaved text in the editor. Click "Add Question Paper" to include it in this run, or "Clear Input" to analyze only the queued papers.'
      );
      return;
    } else if (editingPaperId) {
      setErrorMessage('Finish saving your edited paper with "Save Paper Changes" before starting analysis.');
      return;
    }

    if (papersToSubmit.length === 0) {
      setErrorMessage('Add at least one question paper before starting analysis.');
      return;
    }

    setIsAnalyzing(true);
    setStageIndex(0);

    const timer1 = window.setTimeout(() => setStageIndex(1), 600);
    const timer2 = window.setTimeout(() => setStageIndex(2), 4500);
    const timer3 = window.setTimeout(() => setStageIndex(3), 8500);

    try {
      const record = await analyzeQuestionPapers(trimmedSubject, papersToSubmit);
      onAnalysisComplete(record);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed. Please try again.';
      setErrorMessage(msg);
      onNotify('error', 'Analysis failed', msg);
    } finally {
      window.clearTimeout(timer1);
      window.clearTimeout(timer2);
      window.clearTimeout(timer3);
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Input Question Papers
        </h1>
        <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
          Paste previous-year questions or upload PDF and TXT documents. Add multiple academic years to unlock cross-year pattern comparison.
        </p>
      </div>

      {/* Loading State Overlay during Gemini Analysis */}
      {isAnalyzing && (
        <div
          role="status"
          aria-live="polite"
          className="glass-panel rounded-2xl p-8 border-blue-400/35"
        >
          <div className="flex items-start gap-4 max-w-xl">
            <Loader2 className="w-6 h-6 text-blue-400 animate-spin shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-white">
                Analyzing {subject.trim()} with Gemini AI
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Extracting distinct questions, classifying topics and chapters, detecting repeated patterns, and computing verified frequencies.
              </p>
              <ol className="mt-5 space-y-2.5 text-sm">
                {ANALYSIS_STAGES.map((stage, idx) => {
                  const done = idx < stageIndex;
                  const active = idx === stageIndex;
                  return (
                    <li
                      key={stage}
                      className={`flex items-center gap-2.5 ${
                        done ? 'text-emerald-300' : active ? 'text-white font-medium' : 'text-slate-500'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                      ) : active ? (
                        <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="w-4 h-4 inline-flex items-center justify-center font-mono text-xs text-slate-600 shrink-0">
                          {idx + 1}
                        </span>
                      )}
                      <span>{stage}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-400/35 bg-rose-500/[0.09] px-4 py-3.5 text-sm text-rose-100"
        >
          <AlertCircle className="w-4.5 h-4.5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="flex-1 leading-relaxed">{errorMessage}</p>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
            className="text-rose-300 hover:text-white p-0.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Input Composer */}
        <div className="glass-panel rounded-2xl p-5 sm:p-6 xl:col-span-8 space-y-5">
          {/* Subject Name */}
          <div>
            <label htmlFor="subject-input" className="block text-xs font-medium text-slate-300 mb-2">
              Subject or course name
            </label>
            <input
              id="subject-input"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              disabled={isAnalyzing}
              placeholder="e.g., Database Management Systems (CS302)"
              className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] focus:border-blue-400/70 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 transition-colors"
            />
          </div>

          {/* Segmented Input Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div
              role="tablist"
              aria-label="Question paper input method"
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#070E1F] border border-white/[0.08]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'paste'}
                onClick={() => {
                  setMode('paste');
                  if (!editingPaperId) setSourceType('paste');
                }}
                disabled={isAnalyzing}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'paste'
                    ? 'bg-blue-600/25 text-white border border-blue-400/35'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                Paste Questions
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'upload'}
                onClick={() => setMode('upload')}
                disabled={isAnalyzing}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'upload'
                    ? 'bg-blue-600/25 text-white border border-blue-400/35'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload PDF / TXT
              </button>
            </div>

            {mode === 'paste' && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-400 mr-1">Try sample:</span>
                {SAMPLE_PAPER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleLoadTemplate(tpl.id)}
                    disabled={isAnalyzing}
                    className="px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {editingPaperId && (
            <div className="flex items-center justify-between gap-3 text-xs text-blue-200 bg-blue-500/10 border border-blue-400/25 rounded-lg px-3.5 py-2">
              <span>Editing queued paper. Save changes when done.</span>
              <button
                type="button"
                onClick={() => resetDraft(true)}
                className="text-slate-300 hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Cancel edit
              </button>
            </div>
          )}

          {/* Upload Dropzone */}
          {mode === 'upload' && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) void handleFilesSelected(e.target.files);
                }}
              />
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files) void handleFilesSelected(e.dataTransfer.files);
                }}
                className={`rounded-xl border border-dashed p-7 text-center transition-colors ${
                  isDragging
                    ? 'border-blue-400 bg-blue-500/10'
                    : 'border-white/20 bg-[#070E1F]/70 hover:border-blue-400/45'
                }`}
              >
                {isExtracting ? (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <Loader2 className="w-6 h-6 text-blue-400 animate-spin" aria-hidden="true" />
                    <p className="text-sm text-white font-medium">{extractionStatus || 'Extracting text…'}</p>
                  </div>
                ) : (
                  <>
                    <Upload className="w-7 h-7 text-blue-400 mx-auto mb-2.5" aria-hidden="true" />
                    <p className="text-sm text-slate-100 font-medium">
                      Drop PDF or TXT question papers here
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Select one file to verify before queuing, or multiple files to batch-extract (up to 10 MB each).
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isAnalyzing}
                      className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 rounded-lg transition-colors cursor-pointer"
                    >
                      Choose files
                    </button>
                  </>
                )}
              </div>

              {pdfScanWarning && pendingPdfFile && (
                <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-amber-400/30 bg-amber-500/[0.08] px-4 py-3 text-xs text-amber-100">
                  <span>
                    Little or no embedded text was found in <strong>{pendingPdfFile.name}</strong>. It may be a scanned image PDF.
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleRunOcr()}
                    disabled={isExtracting || isAnalyzing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/30 text-amber-100 font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ScanText className="w-3.5 h-3.5" aria-hidden="true" />
                    Try AI OCR
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Year & Title Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="year-input" className="block text-xs font-medium text-slate-300 mb-2">
                Academic year
              </label>
              <input
                id="year-input"
                type="number"
                min={1950}
                max={2100}
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value)}
                disabled={isAnalyzing}
                className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] focus:border-blue-400/70 px-4 py-2.5 text-sm font-mono tabular-nums text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="title-input" className="block text-xs font-medium text-slate-300 mb-2">
                Paper label <span className="text-slate-500 font-normal">(optional)</span>
              </label>
              <input
                id="title-input"
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                disabled={isAnalyzing}
                placeholder="e.g., End Semester Exam / Midterm"
                className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] focus:border-blue-400/70 px-4 py-2.5 text-sm text-white placeholder:text-slate-500"
              />
            </div>
          </div>

          {/* Text Editor / Extracted Text Verification */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-2">
              <label htmlFor="questions-editor" className="text-xs font-medium text-slate-300">
                {mode === 'upload'
                  ? fileName
                    ? `Extracted text — ${fileName} (editable)`
                    : 'Extracted text (verify and edit before adding)'
                  : 'Question paper text'}
              </label>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {detectedDraftCount} est. question{detectedDraftCount === 1 ? '' : 's'} ·{' '}
                {textInput.length.toLocaleString()} chars
              </span>
            </div>
            <textarea
              id="questions-editor"
              rows={12}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              disabled={isAnalyzing}
              placeholder={
                mode === 'upload'
                  ? 'Upload a PDF or TXT file above to extract its text here, then fix any formatting before queuing…'
                  : 'Paste numbered or separated questions here, e.g.:\n\nQ1. Explain the three-schema architecture of a DBMS. (10 marks)\nQ2. Normalize the given relation into 1NF, 2NF, and 3NF...'
              }
              className="w-full rounded-xl bg-[#070E1F] border border-white/[0.12] focus:border-blue-400/70 p-4 text-sm text-slate-100 placeholder:text-slate-500 leading-relaxed resize-y"
            />
          </div>

          {/* Required Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleAddOrUpdatePaper}
                disabled={isAnalyzing || isExtracting}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                {editingPaperId ? 'Save Paper Changes' : 'Add Question Paper'}
              </button>
              <button
                type="button"
                onClick={handlePreviewDraft}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-200 hover:text-white bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Eye className="w-4 h-4" aria-hidden="true" />
                Preview Questions
              </button>
              <button
                type="button"
                onClick={() => resetDraft(true)}
                disabled={isAnalyzing || (!textInput && !titleInput && !fileName && !editingPaperId)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40 rounded-lg hover:bg-white/[0.05] transition-colors whitespace-nowrap cursor-pointer"
              >
                Clear Input
              </button>
            </div>
          </div>
        </div>

        {/* Right: Queued Papers & Analyze CTA */}
        <div className="glass-panel rounded-2xl p-5 sm:p-6 xl:col-span-4 flex flex-col gap-5 xl:sticky xl:top-24">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white">Queued papers</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {papers.length === 0
                  ? 'Add one or more papers to analyze together'
                  : `${papers.length} paper${papers.length === 1 ? '' : 's'} ready`}
              </p>
            </div>
            {papers.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPapers([]);
                  setEditingPaperId(null);
                }}
                disabled={isAnalyzing}
                className="text-xs text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
              >
                Remove all
              </button>
            )}
          </div>

          {papers.length === 0 ? (
            <div className="py-8 border-y border-white/[0.07] text-xs text-slate-400 leading-relaxed space-y-2">
              <p className="text-slate-300 font-medium">Tips for best results</p>
              <p>1. Add 2 or more academic years to enable repeated, newly appearing, and absent-topic comparisons.</p>
              <p>2. Keep question numbering (Q1, 2a, 3.) intact so Gemini separates sub-questions cleanly.</p>
              <p>3. You can also paste one paper and click Analyze Papers directly.</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.07] border-y border-white/[0.07] max-h-[380px] overflow-y-auto -mx-2 px-2">
              {[...papers]
                .sort((a, b) => b.year - a.year)
                .map((paper) => {
                  const est = previewSplitQuestions(paper.rawText).length;
                  const isEditing = editingPaperId === paper.id;
                  return (
                    <div
                      key={paper.id}
                      className={`py-3.5 ${isEditing ? 'bg-blue-500/[0.07] -mx-2 px-2 rounded-lg' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">{paper.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5 font-mono tabular-nums">
                            <span className="text-blue-300">{paper.year}</span>
                            <span aria-hidden="true">·</span>
                            <span>{est} est. Qs</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-sans capitalize">{paper.sourceType}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handlePreviewPaper(paper)}
                            aria-label={`Preview ${paper.title}`}
                            title="Preview"
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-md transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditQueuedPaper(paper)}
                            aria-label={`Edit ${paper.title}`}
                            title="Edit extracted text"
                            className="p-1.5 text-slate-400 hover:text-blue-300 hover:bg-white/[0.06] rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePaper(paper.id)}
                            disabled={isAnalyzing}
                            aria-label={`Remove ${paper.title}`}
                            title="Remove"
                            className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-white/[0.06] rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={isAnalyzing || isExtracting || (papers.length === 0 && textInput.trim().length < 20)}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-45 disabled:cursor-not-allowed rounded-xl transition-all cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Analyzing…
              </>
            ) : (
              <>
                Analyze Papers
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>

          <p className="text-xs text-slate-400 leading-relaxed">
            Topic frequencies and year comparisons are calculated directly from extracted questions. Duplicate entries within the same paper are automatically filtered.
          </p>
        </div>
      </div>

      {/* Preview Modal */}
      {previewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[82vh] rounded-2xl border border-white/12 bg-[#0A1328] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/[0.08]">
              <div>
                <h3 id="preview-modal-title" className="text-base font-semibold text-white">
                  Question Preview — {previewTitle}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                  {previewItems.length} estimated segment{previewItems.length === 1 ? '' : 's'} (Gemini performs final splitting and deduplication)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-2 divide-y divide-white/[0.06]">
              {previewItems.map((item, idx) => (
                <div key={`${idx}-${item.slice(0, 16)}`} className="py-3.5 flex items-start gap-3">
                  <span className="font-mono text-xs text-blue-300 tabular-nums shrink-0 mt-0.5">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <p className="text-sm text-slate-200 leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
            <div className="px-6 py-3.5 border-t border-white/[0.08] flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-2 text-xs font-medium text-white bg-white/[0.08] hover:bg-white/[0.14] rounded-lg transition-colors cursor-pointer"
              >
                Close preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
