import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Code2,
  Loader2,
  Play,
} from 'lucide-react';
import { formatDuration } from '../lib/forensics';
import type {
  ClaimsReport,
  EvidenceReport,
  ExifReport,
  StageKey,
  StageStatus,
  VerdictReport,
  VisionReport,
} from '../types/verification';

interface PipelineLabViewProps {
  hasImage: boolean;
  caption: string;
  stageStatus: Record<StageKey, StageStatus>;
  stageErrors: Record<StageKey, string | null>;
  exif: ExifReport | null;
  vision: VisionReport | null;
  claims: ClaimsReport | null;
  evidence: EvidenceReport | null;
  verdict: VerdictReport | null;
  isPipelineRunning: boolean;
  onRunStage: (stage: StageKey) => void;
  onRunFullPipeline: () => void;
  onOpenStageInWorkstation: (stage: StageKey) => void;
}

const STAGE_META: Array<{
  key: StageKey;
  number: string;
  title: string;
  description: string;
  execution: string;
}> = [
  {
    key: 'exif',
    number: '01',
    title: 'EXIF & ELA Forensics',
    description: 'Extracts binary camera/GPS/software tags, SHA-256 hash, and JPEG compression difference map.',
    execution: 'Client browser',
  },
  {
    key: 'vision',
    number: '02',
    title: 'Computer Vision Analysis',
    description: 'Inspects scene geometry, landmarks, signage OCR, lighting, and manipulation tells.',
    execution: 'Server multimodal model',
  },
  {
    key: 'claims',
    number: '03',
    title: 'NLP Claim Extraction',
    description: 'Decomposes compound captions into atomic claims and targeted verification queries.',
    execution: 'Server structured NLP',
  },
  {
    key: 'evidence',
    number: '04',
    title: 'Web Evidence Retrieval',
    description: 'Searches live public records and extracts clickable source citations.',
    execution: 'Live Search grounding',
  },
  {
    key: 'verdict',
    number: '05',
    title: 'Verdict & Discrepancy Matrix',
    description: 'Synthesizes all four streams into a calibrated verdict with limitations.',
    execution: 'Server synthesis engine',
  },
];

export function PipelineLabView({
  hasImage,
  caption,
  stageStatus,
  stageErrors,
  exif,
  vision,
  claims,
  evidence,
  verdict,
  isPipelineRunning,
  onRunStage,
  onRunFullPipeline,
  onOpenStageInWorkstation,
}: PipelineLabViewProps) {
  const [expandedRaw, setExpandedRaw] = useState<StageKey | null>(null);

  const stageData: Record<StageKey, unknown> = { exif, vision, claims, evidence, verdict };
  const stageDuration: Record<StageKey, number | null> = {
    exif: exif?.durationMs ?? null,
    vision: vision?.durationMs ?? null,
    claims: claims?.durationMs ?? null,
    evidence: evidence?.durationMs ?? null,
    verdict: verdict?.durationMs ?? null,
  };

  const canRunStage = (key: StageKey): boolean => {
    if (isPipelineRunning || stageStatus[key] === 'running') return false;
    if (key === 'exif') return hasImage;
    if (key === 'vision') return hasImage;
    if (key === 'claims') return Boolean(caption.trim());
    if (key === 'evidence') return Boolean(caption.trim());
    if (key === 'verdict') return Boolean(exif && (vision || claims || evidence));
    return false;
  };

  return (
    <section className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E2DED6]">
        <div className="max-w-2xl">
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#171715] tracking-tight">
            Pipeline Lab
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2 leading-relaxed">
            Execute individual verification stages independently, inspect raw structured payloads,
            and trace how each signal feeds into the final explainable verdict.
          </p>
        </div>
        <button
          type="button"
          onClick={onRunFullPipeline}
          disabled={!hasImage || !caption.trim() || isPipelineRunning}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-2 cursor-pointer"
        >
          {isPipelineRunning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          Run Full Pipeline
        </button>
      </div>

      {!hasImage && (
        <div className="bg-[#FBFAF7] border border-[#E2DED6] rounded-xl p-6 text-center space-y-2">
          <p className="text-sm font-medium text-[#171715]">No active case loaded yet</p>
          <p className="text-sm text-[#57534E]">
            Return to the Verify workspace to upload an image or pick one of the four forensic sample cases.
          </p>
        </div>
      )}

      <div className="divide-y divide-[#E2DED6] border-y border-[#E2DED6]">
        {STAGE_META.map((meta) => {
          const status = stageStatus[meta.key];
          const error = stageErrors[meta.key];
          const data = stageData[meta.key];
          const duration = stageDuration[meta.key];
          const isOpen = expandedRaw === meta.key;

          return (
            <div key={meta.key} className="py-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <span className="font-mono-data text-sm font-semibold text-[#78716C] pt-0.5 shrink-0">
                    {meta.number}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#171715]">{meta.title}</h2>
                      <span className="text-xs text-[#78716C]">· {meta.execution}</span>
                    </div>
                    <p className="text-sm text-[#57534E] mt-0.5 leading-relaxed">
                      {meta.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs">
                      {status === 'complete' && (
                        <span className="inline-flex items-center gap-1 text-[#14532D] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Complete
                        </span>
                      )}
                      {status === 'running' && (
                        <span className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Running…
                        </span>
                      )}
                      {status === 'error' && (
                        <span className="inline-flex items-center gap-1 text-[#991B1B] font-medium">
                          <AlertCircle className="w-3.5 h-3.5" />
                          Error
                        </span>
                      )}
                      {duration != null && (
                        <span className="font-mono-data text-[#78716C]">
                          {formatDuration(duration)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:pl-4">
                  <button
                    type="button"
                    disabled={!canRunStage(meta.key)}
                    onClick={() => onRunStage(meta.key)}
                    className="px-3 py-1.5 text-xs font-medium text-[#171715] bg-white border border-[#D8D3C9] rounded-lg hover:bg-[#FBFAF7] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {status === 'complete' ? 'Re-run' : 'Run stage'}
                  </button>
                  {data != null && (
                    <>
                      <button
                        type="button"
                        onClick={() => setExpandedRaw(isOpen ? null : meta.key)}
                        className="px-3 py-1.5 text-xs font-medium text-[#57534E] bg-[#EFECE5] rounded-lg hover:text-[#171715] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        {isOpen ? 'Hide JSON' : 'Raw JSON'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenStageInWorkstation(meta.key)}
                        className="p-1.5 text-[#57534E] hover:text-[#1D4ED8] transition-colors cursor-pointer"
                        title="Open formatted report"
                        aria-label={`Open ${meta.title} report`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {error && (
                <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2 sm:ml-9">
                  {error}
                </p>
              )}

              {isOpen && data != null && (
                <pre className="sm:ml-9 max-h-72 overflow-auto text-xs font-mono-data bg-[#171715] text-[#F5F5F4] rounded-lg p-4 leading-relaxed">
                  {JSON.stringify(data, null, 2)}
                </pre>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
