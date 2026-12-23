import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  HelpCircle,
  Link2,
  Loader2,
  Printer,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { inspectReferenceUrl } from '../lib/api';
import { formatBytes, formatDuration } from '../lib/forensics';
import type {
  ClaimsReport,
  DiscrepancyStatus,
  EvidenceReport,
  ExifReport,
  UrlInspectionResult,
  VerdictReport,
  VerdictType,
  VisionReport,
} from '../types/verification';

export function getVerdictStyle(verdict: VerdictType): {
  label: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  Icon: typeof CheckCircle2;
} {
  switch (verdict) {
    case 'TRUE':
      return {
        label: 'Supported / True',
        textClass: 'text-[#14532D]',
        bgClass: 'bg-[#F0FDF4]',
        borderClass: 'border-[#BBF7D0]',
        Icon: CheckCircle2,
      };
    case 'MISLEADING':
      return {
        label: 'Misleading Context',
        textClass: 'text-[#92400E]',
        bgClass: 'bg-[#FFFBEB]',
        borderClass: 'border-[#FDE68A]',
        Icon: AlertTriangle,
      };
    case 'FALSE':
      return {
        label: 'False / Contradicted',
        textClass: 'text-[#991B1B]',
        bgClass: 'bg-[#FEF2F2]',
        borderClass: 'border-[#FECACA]',
        Icon: XCircle,
      };
    case 'INSUFFICIENT_EVIDENCE':
    default:
      return {
        label: 'Insufficient Evidence',
        textClass: 'text-[#334155]',
        bgClass: 'bg-[#F1F5F9]',
        borderClass: 'border-[#CBD5E1]',
        Icon: HelpCircle,
      };
  }
}

function getDiscrepancyLabel(status: DiscrepancyStatus): { text: string; className: string } {
  switch (status) {
    case 'CONSISTENT':
      return { text: 'Consistent', className: 'text-[#14532D]' };
    case 'PARTIAL':
      return { text: 'Partial match', className: 'text-[#92400E]' };
    case 'CONTRADICTED':
      return { text: 'Contradicted', className: 'text-[#991B1B]' };
    case 'UNVERIFIED':
    default:
      return { text: 'Unverified', className: 'text-[#57534E]' };
  }
}

function getAuthenticityLabel(assessment: VisionReport['authenticityAssessment']): string {
  switch (assessment) {
    case 'LIKELY_AUTHENTIC':
      return 'Likely authentic frame';
    case 'SUSPICIOUS_EDITING':
      return 'Suspicious post-processing detected';
    case 'LIKELY_COMPOSITE_OR_SYNTHETIC':
      return 'Likely composite or synthetic imagery';
    case 'UNCLEAR':
    default:
      return 'Visual authenticity unclear';
  }
}

export function ExifStageView({ exif }: { exif: ExifReport }) {
  const [showAllTags, setShowAllTags] = useState(false);
  const tagEntries = Object.entries(exif.rawTags);

  const metaRows: Array<[string, string]> = [
    ['Dimensions', `${exif.width} × ${exif.height} px (${exif.aspectRatio})`],
    ['File Size', `${formatBytes(exif.fileSizeBytes)} · ${exif.mimeType}`],
    ['Camera', [exif.cameraMake, exif.cameraModel].filter(Boolean).join(' ') || 'Not embedded'],
    ['Lens', exif.lensModel || 'Not embedded'],
    ['Software / Tool', exif.software || 'Not embedded'],
    ['Captured', exif.dateTimeOriginal || 'Not embedded'],
    ['Modified', exif.modifyDate || 'Not embedded'],
    [
      'Exposure',
      [
        exif.fNumber,
        exif.exposureTime,
        exif.iso != null ? `ISO ${exif.iso}` : null,
        exif.focalLength,
      ]
        .filter(Boolean)
        .join(' · ') || 'Not embedded',
    ],
    [
      'GPS Coordinates',
      exif.gps ? `${exif.gps.latitude}, ${exif.gps.longitude}` : 'Not embedded',
    ],
    ['SHA-256 Digest', exif.sha256],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E2DED6]">
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[#171715]">
            01. EXIF &amp; Error Level Forensics
          </h3>
          <p className="text-sm text-[#57534E] mt-1">
            Binary header inspection, cryptographic fingerprint, and JPEG re-save compression analysis.
          </p>
        </div>
        <span className="text-xs font-mono-data text-[#78716C]">
          Completed in {formatDuration(exif.durationMs)}
        </span>
      </div>

      {/* Forensic Flags */}
      {exif.flags.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold text-[#57534E]">Forensic observations</h4>
          <ul className="divide-y divide-[#ECE8E1] border-y border-[#E2DED6]">
            {exif.flags.map((flag, idx) => (
              <li key={`${flag.label}-${idx}`} className="py-3 flex items-start gap-3">
                {flag.severity === 'critical' ? (
                  <ShieldAlert className="w-4 h-4 text-[#991B1B] mt-0.5 shrink-0" />
                ) : flag.severity === 'warning' ? (
                  <AlertTriangle className="w-4 h-4 text-[#92400E] mt-0.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#14532D] mt-0.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#171715]">{flag.label}</p>
                  <p className="text-sm text-[#57534E] mt-0.5 leading-relaxed">{flag.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ELA Summary */}
      <div className="bg-[#FBFAF7] border border-[#E2DED6] rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h4 className="text-sm font-semibold text-[#171715]">Error Level Analysis (ELA) Baseline</h4>
          <span className="text-xs font-mono-data text-[#57534E]">
            Quality {exif.elaMetrics.qualityTested}%
          </span>
        </div>
        <div className="grid grid-cols-3 gap-4 py-2 border-y border-[#E8E4DC] mb-2">
          <div>
            <p className="text-xs text-[#78716C]">Mean Error</p>
            <p className="text-base font-semibold font-mono-data text-[#171715]">
              {exif.elaMetrics.meanError}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#78716C]">Max Error</p>
            <p className="text-base font-semibold font-mono-data text-[#171715]">
              {exif.elaMetrics.maxError}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#78716C]">Hot Regions</p>
            <p className="text-base font-semibold font-mono-data text-[#171715]">
              {exif.elaMetrics.hotRegionPercent}%
            </p>
          </div>
        </div>
        <p className="text-sm text-[#57534E] leading-relaxed">{exif.elaMetrics.summary}</p>
      </div>

      {/* Definition List */}
      <dl className="divide-y divide-[#ECE8E1] border-y border-[#E2DED6]">
        {metaRows.map(([label, value]) => (
          <div key={label} className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm">
            <dt className="text-[#78716C]">{label}</dt>
            <dd className="sm:col-span-2 text-[#171715] font-mono-data text-xs sm:text-sm break-all">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      {tagEntries.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setShowAllTags((v) => !v)}
            className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
          >
            {showAllTags
              ? 'Hide raw dictionary tags'
              : `View all ${tagEntries.length} embedded metadata tags`}
          </button>
          {showAllTags && (
            <div className="mt-3 max-h-64 overflow-y-auto border border-[#E2DED6] rounded-lg bg-[#FBFAF7] p-3">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-[#E8E4DC]">
                  {tagEntries.map(([k, v]) => (
                    <tr key={k}>
                      <td className="py-1.5 pr-4 font-mono-data text-[#57534E] whitespace-nowrap align-top">
                        {k}
                      </td>
                      <td className="py-1.5 font-mono-data text-[#171715] break-all">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function VisionStageView({ vision }: { vision: VisionReport }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E2DED6]">
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[#171715]">
            02. Computer Vision &amp; Scene Inspection
          </h3>
          <p className="text-sm text-[#57534E] mt-1">
            Objective frame analysis, landmark recognition, OCR text reading, and optical integrity check.
          </p>
        </div>
        <span className="text-xs font-mono-data text-[#78716C]">
          Completed in {formatDuration(vision.durationMs)}
        </span>
      </div>

      {/* Assessment Summary */}
      <div className="bg-[#FBFAF7] border border-[#E2DED6] rounded-lg p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
          <span className="font-semibold text-[#171715]">Visual Authenticity Assessment</span>
          <span>{getAuthenticityLabel(vision.authenticityAssessment)}</span>
        </div>
        <p className="text-sm text-[#171715] leading-relaxed">{vision.sceneSummary}</p>
      </div>

      {/* Scene Dimensions */}
      <dl className="divide-y divide-[#ECE8E1] border-y border-[#E2DED6]">
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm">
          <dt className="text-[#78716C]">Estimated Setting</dt>
          <dd className="sm:col-span-2 text-[#171715]">{vision.estimatedSetting}</dd>
        </div>
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm">
          <dt className="text-[#78716C]">Location Cues</dt>
          <dd className="sm:col-span-2 text-[#171715]">
            {vision.estimatedLocationCues.length > 0
              ? vision.estimatedLocationCues.join(' · ')
              : 'None distinctly identifiable'}
          </dd>
        </div>
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm">
          <dt className="text-[#78716C]">Time Cues</dt>
          <dd className="sm:col-span-2 text-[#171715]">{vision.estimatedTimeCues}</dd>
        </div>
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm">
          <dt className="text-[#78716C]">Weather &amp; Lighting</dt>
          <dd className="sm:col-span-2 text-[#171715]">{vision.weatherAndLighting}</dd>
        </div>
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm">
          <dt className="text-[#78716C]">Visible Objects</dt>
          <dd className="sm:col-span-2 text-[#171715]">
            {vision.detectedObjects.length > 0 ? vision.detectedObjects.join(', ') : 'None listed'}
          </dd>
        </div>
        <div className="py-2.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm">
          <dt className="text-[#78716C]">Readable Text (OCR)</dt>
          <dd className="sm:col-span-2 text-[#171715] font-mono-data text-xs sm:text-sm">
            {vision.ocrText.length > 0 ? vision.ocrText.join(' / ') : 'No legible signage detected'}
          </dd>
        </div>
      </dl>

      {/* Manipulation Signals */}
      <div>
        <h4 className="text-xs font-semibold text-[#57534E] mb-2.5">
          Manipulation &amp; optical signals
        </h4>
        {vision.manipulationSignals.length === 0 ? (
          <p className="text-sm text-[#57534E] py-3 border-y border-[#E2DED6]">
            No clear manipulation signals reported in the visual pass.
          </p>
        ) : (
          <div className="overflow-x-auto border-y border-[#E2DED6]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E2DED6] text-left text-xs text-[#78716C]">
                  <th className="py-2.5 pr-4 font-medium">Signal</th>
                  <th className="py-2.5 pr-4 font-medium">Severity</th>
                  <th className="py-2.5 font-medium">Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8E1]">
                {vision.manipulationSignals.map((sig, idx) => (
                  <tr key={`${sig.signal}-${idx}`}>
                    <td className="py-3 pr-4 font-medium text-[#171715] align-top whitespace-nowrap">
                      {sig.signal}
                    </td>
                    <td
                      className={`py-3 pr-4 text-xs font-medium align-top whitespace-nowrap ${
                        sig.severity === 'high'
                          ? 'text-[#991B1B]'
                          : sig.severity === 'medium'
                            ? 'text-[#92400E]'
                            : 'text-[#57534E]'
                      }`}
                    >
                      {sig.severity === 'high'
                        ? 'High'
                        : sig.severity === 'medium'
                          ? 'Medium'
                          : 'Low'}
                    </td>
                    <td className="py-3 text-[#57534E] leading-relaxed">{sig.observation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function ClaimsStageView({ claims }: { claims: ClaimsReport }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E2DED6]">
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[#171715]">
            03. NLP Claim Extraction &amp; Decomposition
          </h3>
          <p className="text-sm text-[#57534E] mt-1">
            Compound caption separated into discrete, independently verifiable factual claims.
          </p>
        </div>
        <span className="text-xs font-mono-data text-[#78716C]">
          Completed in {formatDuration(claims.durationMs)}
        </span>
      </div>

      <p className="text-sm text-[#171715] leading-relaxed bg-[#FBFAF7] border border-[#E2DED6] rounded-lg p-4">
        {claims.captionSummary}
      </p>

      {/* Extracted Claims Table */}
      <div className="overflow-x-auto border-y border-[#E2DED6]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E2DED6] text-left text-xs text-[#78716C]">
              <th className="py-2.5 pr-3 font-medium">ID</th>
              <th className="py-2.5 pr-4 font-medium">Atomic Claim &amp; Query</th>
              <th className="py-2.5 pr-4 font-medium">Dimension</th>
              <th className="py-2.5 font-medium">Checkability</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE8E1]">
            {claims.extractedClaims.map((claim) => (
              <tr key={claim.id}>
                <td className="py-3 pr-3 font-mono-data text-xs text-[#57534E] align-top whitespace-nowrap">
                  {claim.id}
                </td>
                <td className="py-3 pr-4 align-top">
                  <p className="text-[#171715] font-medium leading-snug">{claim.text}</p>
                  <p className="text-xs text-[#78716C] mt-1 font-mono-data">
                    Search: {claim.searchQuery}
                  </p>
                </td>
                <td className="py-3 pr-4 text-xs text-[#57534E] align-top whitespace-nowrap">
                  {claim.dimension.charAt(0) + claim.dimension.slice(1).toLowerCase()}
                </td>
                <td
                  className={`py-3 text-xs font-medium align-top whitespace-nowrap ${
                    claim.checkability === 'HIGH'
                      ? 'text-[#14532D]'
                      : claim.checkability === 'MEDIUM'
                        ? 'text-[#92400E]'
                        : 'text-[#78716C]'
                  }`}
                >
                  {claim.checkability.charAt(0) + claim.checkability.slice(1).toLowerCase()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Rhetorical & Context Warnings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-xs font-semibold text-[#57534E] mb-2">Rhetorical framing flags</h4>
          {claims.rhetoricalFlags.length > 0 ? (
            <ul className="space-y-1.5 text-sm text-[#171715]">
              {claims.rhetoricalFlags.map((flag, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#92400E] mt-1 shrink-0" />
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#78716C]">No strongly sensational phrasing flagged.</p>
          )}
        </div>
        <div>
          <h4 className="text-xs font-semibold text-[#57534E] mb-2">Missing context warnings</h4>
          {claims.missingContextWarnings.length > 0 ? (
            <ul className="space-y-1.5 text-sm text-[#171715]">
              {claims.missingContextWarnings.map((warn, i) => (
                <li key={i} className="flex items-start gap-2">
                  <HelpCircle className="w-3.5 h-3.5 text-[#57534E] mt-1 shrink-0" />
                  <span>{warn}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#78716C]">Core event details are present in the caption.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export function EvidenceStageView({
  evidence,
  caption,
}: {
  evidence: EvidenceReport;
  caption: string;
}) {
  const [urlInput, setUrlInput] = useState('');
  const [isInspecting, setIsInspecting] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [inspectResult, setInspectResult] = useState<UrlInspectionResult | null>(null);

  const handleInspectUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setIsInspecting(true);
    setInspectError(null);
    try {
      const result = await inspectReferenceUrl({ url: urlInput.trim(), caption });
      setInspectResult(result);
    } catch (err: unknown) {
      setInspectError(err instanceof Error ? err.message : 'Unable to inspect URL.');
    } finally {
      setIsInspecting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-[#E2DED6]">
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[#171715]">
            04. Live Web Evidence &amp; Citations
          </h3>
          <p className="text-sm text-[#57534E] mt-1">
            Grounded public web search results cross-referenced against visual and caption claims.
          </p>
        </div>
        <span className="text-xs font-mono-data text-[#78716C]">
          Completed in {formatDuration(evidence.durationMs)}
        </span>
      </div>

      {/* Narrative Synthesis */}
      <div className="text-sm text-[#171715] leading-relaxed whitespace-pre-line bg-[#FBFAF7] border border-[#E2DED6] rounded-lg p-4">
        {evidence.synthesis}
      </div>

      {/* Corroborating vs Contradicting */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold text-[#14532D]">Corroborating findings</h4>
          {evidence.corroboratingPoints.length > 0 ? (
            <ul className="space-y-2 text-sm text-[#171715] leading-relaxed">
              {evidence.corroboratingPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#14532D] mt-0.5 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#78716C]">No clear corroborating reports retrieved.</p>
          )}
        </div>
        <div className="space-y-2.5">
          <h4 className="text-xs font-semibold text-[#991B1B]">Contradicting findings</h4>
          {evidence.contradictingPoints.length > 0 ? (
            <ul className="space-y-2 text-sm text-[#171715] leading-relaxed">
              {evidence.contradictingPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-[#991B1B] mt-0.5 shrink-0" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#78716C]">No contradicting reports retrieved.</p>
          )}
        </div>
      </div>

      {/* Sources */}
      <div>
        <h4 className="text-xs font-semibold text-[#57534E] mb-2.5">
          Grounded source citations ({evidence.sources.length})
        </h4>
        {evidence.sources.length > 0 ? (
          <ul className="divide-y divide-[#ECE8E1] border-y border-[#E2DED6]">
            {evidence.sources.map((src) => (
              <li key={src.url} className="py-2.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-[#1D4ED8] hover:underline truncate block"
                  >
                    {src.title}
                  </a>
                  <span className="text-xs text-[#78716C] font-mono-data">{src.domain}</span>
                </div>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${src.title}`}
                  className="text-[#57534E] hover:text-[#171715] shrink-0 p-1"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[#78716C] py-3 border-y border-[#E2DED6]">
            No clickable web citation annotations were returned for this query.
          </p>
        )}
      </div>

      {/* Deep URL Inspector */}
      <div className="border-t border-[#E2DED6] pt-5 no-print">
        <h4 className="text-sm font-semibold text-[#171715] mb-1">Inspect a specific reference URL</h4>
        <p className="text-xs text-[#57534E] mb-3">
          Check how any public article or official notice bears on this caption.
        </p>
        <form onSubmit={handleInspectUrl} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Link2 className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.org/news-report"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D8D3C9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
            />
          </div>
          <button
            type="submit"
            disabled={isInspecting || !urlInput.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-[#171715] rounded-lg hover:bg-[#2E2D29] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            {isInspecting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Inspect URL
          </button>
        </form>
        {inspectError && <p className="mt-2 text-xs text-[#991B1B]">{inspectError}</p>}
        {inspectResult && (
          <div className="mt-3 p-3.5 bg-[#FBFAF7] border border-[#E2DED6] rounded-lg space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#78716C]">
              <span className="font-mono-data truncate">{inspectResult.domain}</span>
              <span className="font-mono-data">{formatDuration(inspectResult.durationMs)}</span>
            </div>
            <p className="text-sm text-[#171715] leading-relaxed">{inspectResult.analysis}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function VerdictStageView({
  verdict,
  onExportJson,
  onPrint,
}: {
  verdict: VerdictReport;
  onExportJson: () => void;
  onPrint: () => void;
}) {
  const style = getVerdictStyle(verdict.verdict);
  const VerdictIcon = style.Icon;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-3 border-b border-[#E2DED6]">
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[#171715]">
            05. Explainable Fact-Check Verdict
          </h3>
          <p className="text-sm text-[#57534E] mt-1">
            Cross-signal synthesis across metadata, visual content, atomic claims, and live web evidence.
          </p>
        </div>
        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={onExportJson}
            className="px-3 py-1.5 text-xs font-medium text-[#171715] bg-white border border-[#D8D3C9] rounded-lg hover:bg-[#FBFAF7] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="px-3 py-1.5 text-xs font-medium text-[#171715] bg-white border border-[#D8D3C9] rounded-lg hover:bg-[#FBFAF7] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* Verdict Hero Panel */}
      <div className={`${style.bgClass} border ${style.borderClass} rounded-xl p-5 sm:p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className={`inline-flex items-center gap-2 text-sm font-semibold ${style.textClass}`}>
              <VerdictIcon className="w-4 h-4 shrink-0" />
              <span>{style.label}</span>
            </div>
            <h4 className="font-editorial text-2xl font-semibold text-[#171715] leading-snug text-balance">
              {verdict.headline}
            </h4>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <p className="text-xs text-[#57534E]">Calibrated confidence</p>
            <p className={`text-3xl font-semibold font-mono-data ${style.textClass}`}>
              {verdict.confidence}%
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm sm:text-[15px] text-[#292524] leading-relaxed">
          {verdict.executiveSummary}
        </p>
      </div>

      {/* 4-Dimension Discrepancy Matrix */}
      <div>
        <h4 className="text-xs font-semibold text-[#57534E] mb-2.5">Discrepancy matrix</h4>
        <div className="overflow-x-auto border-y border-[#E2DED6]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E2DED6] text-left text-xs text-[#78716C]">
                <th className="py-2.5 pr-4 font-medium">Dimension</th>
                <th className="py-2.5 pr-4 font-medium">Status</th>
                <th className="py-2.5 font-medium">Finding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE8E1]">
              {verdict.discrepancies.map((row) => {
                const statusInfo = getDiscrepancyLabel(row.status);
                return (
                  <tr key={row.dimension}>
                    <td className="py-3 pr-4 font-medium text-[#171715] whitespace-nowrap align-top">
                      {row.dimension}
                    </td>
                    <td className={`py-3 pr-4 font-medium text-xs whitespace-nowrap align-top ${statusInfo.className}`}>
                      {statusInfo.text}
                    </td>
                    <td className="py-3 text-[#57534E] leading-relaxed">{row.finding}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Claim-by-Claim Breakdown */}
      {verdict.claimVerdicts.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-[#57534E] mb-2.5">Claim-level verdicts</h4>
          <ul className="divide-y divide-[#ECE8E1] border-y border-[#E2DED6]">
            {verdict.claimVerdicts.map((cv) => (
              <li key={cv.claimId} className="py-3.5 space-y-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span className="font-mono-data text-[#78716C]">
                    {cv.claimId} · {cv.dimension.charAt(0) + cv.dimension.slice(1).toLowerCase()}
                  </span>
                  <span
                    className={`font-semibold ${
                      cv.status === 'SUPPORTED'
                        ? 'text-[#14532D]'
                        : cv.status === 'CONTRADICTED'
                          ? 'text-[#991B1B]'
                          : cv.status === 'PARTIAL'
                            ? 'text-[#92400E]'
                            : 'text-[#57534E]'
                    }`}
                  >
                    {cv.status.charAt(0) + cv.status.slice(1).toLowerCase()}
                  </span>
                </div>
                <p className="text-sm font-medium text-[#171715]">{cv.claimText}</p>
                <p className="text-sm text-[#57534E] leading-relaxed">{cv.rationale}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Evidence & Limitations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-xs font-semibold text-[#57534E] mb-2">Key evidence points</h4>
          <ul className="space-y-2 text-sm text-[#171715] leading-relaxed list-disc pl-5">
            {verdict.keyEvidenceBullets.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-semibold text-[#57534E] mb-2">Methodological limitations</h4>
          <ul className="space-y-2 text-sm text-[#57534E] leading-relaxed list-disc pl-5">
            {verdict.limitations.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recommended Editorial Action */}
      <div className="bg-[#FBFAF7] border border-[#E2DED6] rounded-lg p-4">
        <p className="text-xs font-semibold text-[#57534E]">Recommended editorial action</p>
        <p className="text-sm text-[#171715] mt-1 leading-relaxed">{verdict.recommendedAction}</p>
      </div>
    </div>
  );
}
