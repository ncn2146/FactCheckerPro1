import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Layers, SlidersHorizontal } from 'lucide-react';
import { renderElaHeatmap, type ElaCanvasResult } from '../lib/forensics';
import type { ExifReport } from '../types/verification';

interface ImageForensicsViewerProps {
  imageUrl: string;
  imageName: string;
  exif: ExifReport | null;
  compact?: boolean;
}

type ViewMode = 'original' | 'ela' | 'split';

export function ImageForensicsViewer({
  imageUrl,
  imageName,
  exif,
  compact = false,
}: ImageForensicsViewerProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('original');
  const [scaleFactor, setScaleFactor] = useState<number>(12);
  const [jpegQuality, setJpegQuality] = useState<number>(0.75);
  const [splitPos, setSplitPos] = useState<number>(50);
  const [elaResult, setElaResult] = useState<ElaCanvasResult | null>(null);
  const [elaError, setElaError] = useState<string | null>(null);
  const [isComputing, setIsComputing] = useState<boolean>(false);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  useEffect(() => {
    if ((viewMode !== 'ela' && viewMode !== 'split') || !imageUrl || !canvasRef.current) {
      return;
    }
    let cancelled = false;
    setIsComputing(true);
    setElaError(null);
    renderElaHeatmap(imageUrl, canvasRef.current, scaleFactor, jpegQuality)
      .then((res) => {
        if (!cancelled) setElaResult(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setElaError(err instanceof Error ? err.message : 'Unable to compute ELA map.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsComputing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [imageUrl, viewMode, scaleFactor, jpegQuality]);

  const activeEla = elaResult ?? exif?.elaMetrics ?? null;

  return (
    <div className="bg-white border border-[#E2DED6] rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E2DED6] bg-[#FBFAF7]">
        <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg" role="tablist" aria-label="Image inspection mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'original'}
            onClick={() => setViewMode('original')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'original'
                ? 'bg-white text-[#171715] shadow-xs'
                : 'text-[#57534E] hover:text-[#171715]'
            }`}
          >
            Original
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'ela'}
            onClick={() => setViewMode('ela')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'ela'
                ? 'bg-white text-[#171715] shadow-xs'
                : 'text-[#57534E] hover:text-[#171715]'
            }`}
          >
            ELA Heatmap
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'split'}
            onClick={() => setViewMode('split')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'split'
                ? 'bg-white text-[#171715] shadow-xs'
                : 'text-[#57534E] hover:text-[#171715]'
            }`}
          >
            Split Compare
          </button>
        </div>

        <div className="text-xs text-[#57534E] truncate max-w-[260px] font-mono-data">
          {exif ? `${exif.width}×${exif.height} · ${exif.aspectRatio}` : imageName}
        </div>
      </div>

      {/* Viewport */}
      <div
        className={`relative w-full bg-[#171715] overflow-hidden select-none ${
          compact ? 'aspect-[16/10]' : 'aspect-[16/9]'
        }`}
      >
        {imgFailed ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#23221F] text-[#E2DED6] p-6 text-center">
            <ImageIcon className="w-8 h-8 text-[#A8A29E]" />
            <p className="text-sm font-medium">{imageName}</p>
            <p className="text-xs text-[#A8A29E]">Preview could not be rendered in this frame.</p>
          </div>
        ) : (
          <>
            {/* Base original image */}
            <img
              src={imageUrl}
              alt={`Submitted forensic evidence: ${imageName}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`w-full h-full object-contain transition-opacity duration-200 ${
                viewMode === 'ela' ? 'opacity-0' : 'opacity-100'
              }`}
            />

            {/* ELA Canvas Overlay */}
            <canvas
              ref={canvasRef}
              aria-label="Error Level Analysis compression difference heatmap"
              className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-200 ${
                viewMode === 'original' ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
              style={
                viewMode === 'split'
                  ? { clipPath: `inset(0 0 0 ${splitPos}%)` }
                  : undefined
              }
            />

            {/* Split Divider Line */}
            {viewMode === 'split' && (
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 w-px bg-white/90 pointer-events-none"
                style={{ left: `${splitPos}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white text-[#171715] flex items-center justify-center shadow-sm">
                  <SlidersHorizontal className="w-3 h-3" />
                </div>
              </div>
            )}

            {/* Split Labels */}
            {viewMode === 'split' && (
              <>
                <span className="absolute bottom-3 left-3 text-xs font-medium text-white bg-black/65 px-2 py-0.5 rounded pointer-events-none">
                  Original
                </span>
                <span className="absolute bottom-3 right-3 text-xs font-medium text-white bg-black/65 px-2 py-0.5 rounded pointer-events-none">
                  ELA ({Math.round(jpegQuality * 100)}% Q)
                </span>
              </>
            )}

            {/* ELA Loading Overlay */}
            {isComputing && (viewMode === 'ela' || viewMode === 'split') && (
              <div className="absolute inset-0 bg-black/35 flex items-center justify-center pointer-events-none">
                <div className="bg-[#171715]/90 text-white text-xs px-3 py-1.5 rounded-md font-mono-data">
                  Computing JPEG difference map…
                </div>
              </div>
            )}

            {elaError && (viewMode === 'ela' || viewMode === 'split') && (
              <div className="absolute inset-0 bg-[#171715]/90 flex items-center justify-center p-4 text-center">
                <p className="text-xs text-[#FCA5A5]">{elaError}</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Controls & Metrics */}
      {(viewMode === 'ela' || viewMode === 'split') && (
        <div className="px-4 py-3 border-t border-[#E2DED6] bg-[#FBFAF7] space-y-3">
          {viewMode === 'split' && (
            <label className="flex items-center gap-3 text-xs text-[#57534E]">
              <span className="whitespace-nowrap shrink-0 w-24">Split Position</span>
              <input
                type="range"
                min={5}
                max={95}
                value={splitPos}
                onChange={(e) => setSplitPos(Number(e.target.value))}
                className="flex-1 accent-[#1D4ED8]"
              />
              <span className="font-mono-data w-10 text-right">{splitPos}%</span>
            </label>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-3 text-xs text-[#57534E]">
              <span className="whitespace-nowrap shrink-0 w-24">Error Scale</span>
              <input
                type="range"
                min={4}
                max={24}
                step={2}
                value={scaleFactor}
                onChange={(e) => setScaleFactor(Number(e.target.value))}
                className="flex-1 accent-[#1D4ED8]"
              />
              <span className="font-mono-data w-10 text-right">{scaleFactor}×</span>
            </label>
            <label className="flex items-center gap-3 text-xs text-[#57534E]">
              <span className="whitespace-nowrap shrink-0 w-24">Re-save Quality</span>
              <input
                type="range"
                min={0.5}
                max={0.95}
                step={0.05}
                value={jpegQuality}
                onChange={(e) => setJpegQuality(Number(e.target.value))}
                className="flex-1 accent-[#1D4ED8]"
              />
              <span className="font-mono-data w-10 text-right">{Math.round(jpegQuality * 100)}%</span>
            </label>
          </div>
          {activeEla && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2 border-t border-[#E8E4DC] text-xs text-[#57534E]">
              <span className="inline-flex items-center gap-1.5 text-[#171715] font-medium">
                <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                ELA Readings
              </span>
              <span className="font-mono-data">Mean error: {activeEla.meanError}</span>
              <span className="font-mono-data">Max error: {activeEla.maxError}</span>
              <span className="font-mono-data">Hot regions: {activeEla.hotRegionPercent}%</span>
            </div>
          )}
        </div>
      )}

      {/* Quiet Caption Strip */}
      <div className="px-4 py-2.5 border-t border-[#E2DED6] flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
        <span className="truncate max-w-md">{imageName}</span>
        {exif?.sha256 && (
          <span className="font-mono-data text-[#78716C] truncate">
            SHA-256 {exif.sha256.slice(0, 14)}…{exif.sha256.slice(-6)}
          </span>
        )}
      </div>
    </div>
  );
}
