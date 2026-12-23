import { useMemo, useState } from 'react';
import { Download, FolderOpen, Image as ImageIcon, Search, Trash2 } from 'lucide-react';
import { exportCaseAsJson } from '../lib/storage';
import type { VerdictType, VerificationCase } from '../types/verification';
import { getVerdictStyle } from './StageViews';

interface ArchiveViewProps {
  cases: VerificationCase[];
  onLoadCase: (entry: VerificationCase) => void;
  onDeleteCase: (id: string) => void;
  onClearAll: () => void;
  onGoToVerify: () => void;
}

type VerdictFilter = 'ALL' | VerdictType;

export function ArchiveView({
  cases,
  onLoadCase,
  onDeleteCase,
  onClearAll,
  onGoToVerify,
}: ArchiveViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<VerdictFilter>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((entry) => {
      if (filter !== 'ALL' && entry.verdict?.verdict !== filter) return false;
      if (!q) return true;
      return (
        entry.caption.toLowerCase().includes(q) ||
        entry.imageName.toLowerCase().includes(q) ||
        (entry.verdict?.headline ?? '').toLowerCase().includes(q)
      );
    });
  }, [cases, query, filter]);

  const filterOptions: Array<{ key: VerdictFilter; label: string }> = [
    { key: 'ALL', label: 'All' },
    { key: 'TRUE', label: 'True' },
    { key: 'MISLEADING', label: 'Misleading' },
    { key: 'FALSE', label: 'False' },
    { key: 'INSUFFICIENT_EVIDENCE', label: 'Insufficient' },
  ];

  return (
    <section className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#E2DED6]">
        <div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#171715] tracking-tight">
            Case Archive
          </h1>
          <p className="text-sm sm:text-base text-[#57534E] mt-2">
            Completed investigations stored locally in this browser.
          </p>
        </div>
        {cases.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="px-3 py-1.5 text-xs font-medium text-[#991B1B] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear Archive
          </button>
        )}
      </div>

      {cases.length === 0 ? (
        <div className="bg-white border border-[#E2DED6] rounded-xl p-10 text-center space-y-4">
          <p className="font-editorial text-xl font-semibold text-[#171715]">No archived cases yet</p>
          <p className="text-sm text-[#57534E] max-w-md mx-auto leading-relaxed">
            Every completed 5-stage investigation is automatically recorded here with thumbnails,
            verdict synthesis, and JSON export.
          </p>
          <button
            type="button"
            onClick={onGoToVerify}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
          >
            Start First Verification
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search captions, headlines, or filenames"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D8D3C9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg overflow-x-auto">
              {filterOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setFilter(opt.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === opt.key
                      ? 'bg-white text-[#171715] shadow-xs'
                      : 'text-[#57534E] hover:text-[#171715]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-[#57534E] py-8 text-center border-y border-[#E2DED6]">
              No archived cases match the current search or verdict filter.
            </p>
          ) : (
            <ul className="divide-y divide-[#E2DED6] border-y border-[#E2DED6]">
              {filtered.map((entry) => {
                const vStyle = entry.verdict ? getVerdictStyle(entry.verdict.verdict) : null;
                const VIcon = vStyle?.Icon;
                const dateLabel = new Date(entry.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                });
                return (
                  <li
                    key={entry.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-24 h-16 rounded-lg overflow-hidden bg-[#E8E4DC] shrink-0 flex items-center justify-center">
                        {entry.imagePreviewUrl ? (
                          <img
                            src={entry.imagePreviewUrl}
                            alt={entry.imageName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-[#78716C]" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#57534E]">
                          {vStyle && VIcon && (
                            <span className={`inline-flex items-center gap-1 font-semibold ${vStyle.textClass}`}>
                              <VIcon className="w-3.5 h-3.5" />
                              {vStyle.label}
                            </span>
                          )}
                          {entry.verdict && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-data">{entry.verdict.confidence}% confidence</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-data">{dateLabel}</span>
                        </div>
                        <p className="text-sm font-semibold text-[#171715] line-clamp-1">
                          {entry.verdict?.headline || entry.caption}
                        </p>
                        <p className="text-xs text-[#57534E] line-clamp-1">{entry.caption}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLoadCase(entry)}
                        className="px-3 py-1.5 text-xs font-medium text-[#171715] bg-white border border-[#D8D3C9] rounded-lg hover:bg-[#FBFAF7] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => exportCaseAsJson(entry)}
                        aria-label={`Export ${entry.imageName} as JSON`}
                        className="p-2 text-[#57534E] hover:text-[#171715] border border-[#E2DED6] bg-white rounded-lg cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCase(entry.id)}
                        aria-label={`Delete ${entry.imageName}`}
                        className="p-2 text-[#57534E] hover:text-[#991B1B] border border-[#E2DED6] bg-white rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
