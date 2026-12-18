import type { AIInsights, AnalysisRecord, PaperInput } from '../types/analysis.ts';

export interface PdfExtractionResponse {
  fileName: string;
  text: string;
  pageCount: number | null;
  isLikelyScanned: boolean;
  method: 'text' | 'ocr';
}

async function parseApiResponse<T>(res: Response): Promise<T> {
  let payload: Record<string, unknown> | null = null;
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const message =
      (payload && typeof payload.error === 'string' && payload.error) ||
      `Request failed with status ${res.status}.`;
    throw new Error(message);
  }

  if (!payload) {
    throw new Error('Server returned an empty response.');
  }

  return payload as T;
}

export async function extractPdfFile(
  file: File,
  options?: { ocr?: boolean }
): Promise<PdfExtractionResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const query = options?.ocr ? '?ocr=true' : '';
  const response = await fetch(`/api/extract-pdf${query}`, {
    method: 'POST',
    body: formData,
  });
  return parseApiResponse<PdfExtractionResponse>(response);
}

export async function analyzeQuestionPapers(
  subject: string,
  papers: PaperInput[]
): Promise<AnalysisRecord> {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject: subject.trim(),
      papers: papers.map((p) => ({
        id: p.id,
        title: p.title.trim() || `${subject.trim()} ${p.year}`,
        year: p.year,
        sourceType: p.sourceType,
        fileName: p.fileName,
        rawText: p.rawText.trim(),
      })),
    }),
  });
  const data = await parseApiResponse<{ analysis: AnalysisRecord }>(response);
  return data.analysis;
}

export async function regenerateInsights(record: AnalysisRecord): Promise<AIInsights> {
  const response = await fetch('/api/insights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject: record.subject,
      papers: record.papers,
      questions: record.questions,
    }),
  });
  const data = await parseApiResponse<{ insights: AIInsights }>(response);
  return data.insights;
}
