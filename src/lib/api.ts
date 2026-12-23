import type {
  ClaimsReport,
  EvidenceReport,
  ExifReport,
  UrlInspectionResult,
  VerdictReport,
  VisionReport,
} from '../types/verification';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export async function checkBackendAvailable(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const response = await fetch(buildApiUrl('/api/health'), {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) return false;
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const data = (await response.json()) as { ok?: boolean };
    return Boolean(data && data.ok === true);
  } catch {
    return false;
  }
}

async function postJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(buildApiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const contentType = response.headers.get('content-type') || '';
  let payload: unknown = null;
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }
  if (!response.ok) {
    if (
      (response.status === 404 || response.status === 405) &&
      !contentType.includes('application/json') &&
      !API_BASE_URL
    ) {
      throw new Error(
        'This static host (GitHub Pages) does not run the backend API needed for Stages 02–05. Stage 01 (EXIF & ELA forensics) works fully in your browser. To enable live AI verification here, deploy server.ts and set VITE_API_BASE_URL in GitHub Actions repository variables.'
      );
    }
    const errMsg =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : `Request failed (${response.status})`;
    throw new Error(errMsg);
  }
  if (!payload) {
    throw new Error('Server returned an unexpected non-JSON response.');
  }
  return payload as T;
}

export function runVisionStage(params: {
  imageBase64: string;
  mimeType: string;
  caption: string;
}): Promise<VisionReport> {
  return postJson<VisionReport>('/api/pipeline/stage-vision', params);
}

export function runClaimsStage(params: {
  caption: string;
  claimedDate: string;
  claimedLocation: string;
  visionSummary: VisionReport | null;
}): Promise<ClaimsReport> {
  return postJson<ClaimsReport>('/api/pipeline/stage-claims', params);
}

export function runEvidenceStage(params: {
  caption: string;
  claims: ClaimsReport['extractedClaims'];
  visionSummary: VisionReport | null;
}): Promise<EvidenceReport> {
  return postJson<EvidenceReport>('/api/pipeline/stage-evidence', params);
}

export function runVerdictStage(params: {
  caption: string;
  exifSummary: Pick<
    ExifReport,
    | 'fileName'
    | 'width'
    | 'height'
    | 'hasExif'
    | 'cameraMake'
    | 'cameraModel'
    | 'software'
    | 'dateTimeOriginal'
    | 'modifyDate'
    | 'gps'
    | 'flags'
    | 'elaMetrics'
  >;
  vision: VisionReport | null;
  claims: ClaimsReport | null;
  evidence: EvidenceReport | null;
}): Promise<VerdictReport> {
  return postJson<VerdictReport>('/api/pipeline/stage-verdict', params);
}

export function inspectReferenceUrl(params: {
  url: string;
  caption: string;
}): Promise<UrlInspectionResult> {
  return postJson<UrlInspectionResult>('/api/pipeline/inspect-url', params);
}
