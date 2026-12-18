import type { AnalysisRecord } from '../types/analysis.ts';

const STORAGE_KEY = 'examinex_analysis_history_v1';
const MAX_SAVED_ANALYSES = 25;

export function loadAnalysisHistory(): AnalysisRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AnalysisRecord =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.subject === 'string' &&
        typeof item.createdAt === 'string' &&
        Array.isArray(item.questions) &&
        Array.isArray(item.papers) &&
        item.insights &&
        typeof item.insights === 'object' &&
        !item.isDemo
    );
  } catch {
    return [];
  }
}

export function saveAnalysisToHistory(record: AnalysisRecord): {
  history: AnalysisRecord[];
  saved: boolean;
  error?: string;
} {
  if (record.isDemo) {
    return { history: loadAnalysisHistory(), saved: false };
  }
  const existing = loadAnalysisHistory().filter((item) => item.id !== record.id);
  const next = [record, ...existing].slice(0, MAX_SAVED_ANALYSES);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return { history: next, saved: true };
  } catch {
    // If quota exceeded, trim oldest entries until it fits
    let trimmed = [...next];
    while (trimmed.length > 1) {
      trimmed = trimmed.slice(0, trimmed.length - 1);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
        return { history: trimmed, saved: true };
      } catch {
        // continue trimming
      }
    }
    return {
      history: existing,
      saved: false,
      error: 'Browser storage is full. Delete older analyses in Analysis History to save new ones.',
    };
  }
}

export function updateAnalysisInHistory(record: AnalysisRecord): AnalysisRecord[] {
  if (record.isDemo) return loadAnalysisHistory();
  const existing = loadAnalysisHistory();
  const idx = existing.findIndex((item) => item.id === record.id);
  if (idx === -1) return existing;
  const next = [...existing];
  next[idx] = record;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // keep previous state on quota failure
  }
  return next;
}

export function deleteAnalysisFromHistory(id: string): AnalysisRecord[] {
  const next = loadAnalysisHistory().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors on delete
  }
  return next;
}

export function clearAnalysisHistory(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
