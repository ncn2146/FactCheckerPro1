import type { VerificationCase } from '../types/verification';

const STORAGE_KEY = 'proofline_case_archive_v1';
const MAX_SAVED_CASES = 24;

export function loadSavedCases(): VerificationCase[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as VerificationCase[]) : [];
  } catch {
    return [];
  }
}

export function saveCaseToArchive(entry: VerificationCase): VerificationCase[] {
  const existing = loadSavedCases().filter((c) => c.id !== entry.id);
  const next = [entry, ...existing].slice(0, MAX_SAVED_CASES);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // If quota exceeded, trim older cases
    const trimmed = next.slice(0, 8);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return trimmed;
    } catch {
      return existing;
    }
  }
  return next;
}

export function deleteCaseFromArchive(id: string): VerificationCase[] {
  const next = loadSavedCases().filter((c) => c.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function clearArchive(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function exportCaseAsJson(entry: VerificationCase): void {
  const blob = new Blob([JSON.stringify(entry, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = entry.imageName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'proofline_case';
  link.href = url;
  link.download = `${safeName}_${entry.id.slice(0, 8)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
