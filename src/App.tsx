import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { ArchiveView } from './components/ArchiveView';
import { CurriculumView } from './components/CurriculumView';
import { ImageForensicsViewer } from './components/ImageForensicsViewer';
import { PipelineLabView } from './components/PipelineLabView';
import {
  ClaimsStageView,
  EvidenceStageView,
  ExifStageView,
  VerdictStageView,
  VisionStageView,
  getVerdictStyle,
} from './components/StageViews';
import {
  checkBackendAvailable,
  runClaimsStage,
  runEvidenceStage,
  runVerdictStage,
  runVisionStage,
} from './lib/api';
import {
  runDemoClaimsStage,
  runDemoEvidenceStage,
  runDemoVerdictStage,
  runDemoVisionStage,
} from './lib/demoPipeline';
import {
  blobToBase64,
  createThumbnailDataUrl,
  formatBytes,
  runExifForensics,
} from './lib/forensics';
import { SAMPLE_CASES } from './lib/samples';
import {
  clearArchive,
  deleteCaseFromArchive,
  exportCaseAsJson,
  loadSavedCases,
  saveCaseToArchive,
} from './lib/storage';
import type {
  ClaimsReport,
  EvidenceReport,
  ExifReport,
  NavSection,
  SampleCase,
  StageKey,
  StageStatus,
  VerdictReport,
  VerificationCase,
  VisionReport,
} from './types/verification';

const STAGE_ORDER: StageKey[] = ['exif', 'vision', 'claims', 'evidence', 'verdict'];

const STAGE_LABELS: Record<StageKey, { num: string; label: string }> = {
  exif: { num: '01', label: 'EXIF & ELA' },
  vision: { num: '02', label: 'Vision' },
  claims: { num: '03', label: 'Claims' },
  evidence: { num: '04', label: 'Evidence' },
  verdict: { num: '05', label: 'Verdict' },
};

const INITIAL_STATUS: Record<StageKey, StageStatus> = {
  exif: 'idle',
  vision: 'idle',
  claims: 'idle',
  evidence: 'idle',
  verdict: 'idle',
};

const INITIAL_ERRORS: Record<StageKey, string | null> = {
  exif: null,
  vision: null,
  claims: null,
  evidence: null,
  verdict: null,
};

function generateCaseId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `case-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [navSection, setNavSection] = useState<NavSection>('verify');
  const [activeTab, setActiveTab] = useState<StageKey>('exif');
  const [savedCases, setSavedCases] = useState<VerificationCase[]>(() => loadSavedCases());

  // Input draft state
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [imageBase64, setImageBase64] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imageName, setImageName] = useState<string>('');
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [claimedDate, setClaimedDate] = useState<string>('');
  const [claimedLocation, setClaimedLocation] = useState<string>('');
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [inputError, setInputError] = useState<string | null>(null);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);

  // Active case reports
  const [caseId, setCaseId] = useState<string>('');
  const [exifReport, setExifReport] = useState<ExifReport | null>(null);
  const [visionReport, setVisionReport] = useState<VisionReport | null>(null);
  const [claimsReport, setClaimsReport] = useState<ClaimsReport | null>(null);
  const [evidenceReport, setEvidenceReport] = useState<EvidenceReport | null>(null);
  const [verdictReport, setVerdictReport] = useState<VerdictReport | null>(null);

  const [stageStatus, setStageStatus] = useState<Record<StageKey, StageStatus>>(INITIAL_STATUS);
  const [stageErrors, setStageErrors] = useState<Record<StageKey, string | null>>(INITIAL_ERRORS);
  const [isPipelineRunning, setIsPipelineRunning] = useState<boolean>(false);
  const [backendMode, setBackendMode] = useState<'checking' | 'live' | 'static-demo'>('checking');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    checkBackendAvailable().then((available) => {
      if (active) {
        setBackendMode(available ? 'live' : 'static-demo');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const resetReports = useCallback(() => {
    setExifReport(null);
    setVisionReport(null);
    setClaimsReport(null);
    setEvidenceReport(null);
    setVerdictReport(null);
    setStageStatus(INITIAL_STATUS);
    setStageErrors(INITIAL_ERRORS);
    setActiveTab('exif');
    setCaseId('');
  }, []);

  const resetAll = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setImageBlob(null);
    setImageBase64('');
    setImageMimeType('image/jpeg');
    setImageName('');
    setImagePreviewUrl('');
    setCaption('');
    setClaimedDate('');
    setClaimedLocation('');
    setSelectedSampleId(null);
    setInputError(null);
    resetReports();
    setNavSection('verify');
  }, [resetReports]);

  const ingestFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        setInputError('Please select a valid image file (JPEG, PNG, WebP, or GIF).');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setInputError('Image exceeds the 10 MB limit. Please compress or resize before uploading.');
        return;
      }
      setInputError(null);
      resetReports();
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      const preview = URL.createObjectURL(file);
      objectUrlRef.current = preview;
      setImageBlob(file);
      setImageMimeType(file.type || 'image/jpeg');
      setImageName(file.name);
      setImagePreviewUrl(preview);
      setSelectedSampleId(null);

      try {
        const b64 = await blobToBase64(file);
        setImageBase64(b64);
      } catch {
        setInputError('Could not read the selected image file.');
      }
    },
    [resetReports]
  );

  const loadSample = useCallback(
    async (sample: SampleCase): Promise<{
      blob: Blob;
      base64: string;
      mimeType: string;
      previewUrl: string;
    } | null> => {
      setLoadingSampleId(sample.id);
      setInputError(null);
      resetReports();
      try {
        const res = await fetch(sample.imagePath);
        if (!res.ok) {
          throw new Error('Could not load the sample photograph.');
        }
        const blob = await res.blob();
        const base64 = await blobToBase64(blob);
        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
          objectUrlRef.current = null;
        }
        setImageBlob(blob);
        setImageBase64(base64);
        setImageMimeType(blob.type || 'image/jpeg');
        setImageName(sample.imageName);
        setImagePreviewUrl(sample.imagePath);
        setCaption(sample.caption);
        setClaimedDate(sample.claimedDate);
        setClaimedLocation(sample.claimedLocation);
        setSelectedSampleId(sample.id);
        return {
          blob,
          base64,
          mimeType: blob.type || 'image/jpeg',
          previewUrl: sample.imagePath,
        };
      } catch (err: unknown) {
        setInputError(err instanceof Error ? err.message : 'Unable to load sample image.');
        return null;
      } finally {
        setLoadingSampleId(null);
      }
    },
    [resetReports]
  );

  const executePipeline = useCallback(
    async (override?: {
      blob: Blob;
      base64: string;
      mimeType: string;
      name: string;
      previewUrl: string;
      captionText: string;
      dateText: string;
      locationText: string;
      sampleId: string | null;
    }) => {
      const activeBlob = override?.blob ?? imageBlob;
      const activeBase64 = override?.base64 ?? imageBase64;
      const activeMime = override?.mimeType ?? imageMimeType;
      const activeName = override?.name ?? imageName;
      const activePreview = override?.previewUrl ?? imagePreviewUrl;
      const activeCaption = (override?.captionText ?? caption).trim();
      const activeDate = (override?.dateText ?? claimedDate).trim();
      const activeLocation = (override?.locationText ?? claimedLocation).trim();
      const activeSampleId = override ? override.sampleId : selectedSampleId;

      if (!activeBlob || !activePreview) {
        setInputError('Upload an image or choose a sample case first.');
        return;
      }
      if (!activeCaption) {
        setInputError('Enter the claim or caption accompanying the image.');
        return;
      }

      setInputError(null);
      setIsPipelineRunning(true);
      const nextCaseId = generateCaseId();
      setCaseId(nextCaseId);
      setExifReport(null);
      setVisionReport(null);
      setClaimsReport(null);
      setEvidenceReport(null);
      setVerdictReport(null);
      setStageErrors(INITIAL_ERRORS);
      setStageStatus({
        exif: 'running',
        vision: 'idle',
        claims: 'idle',
        evidence: 'idle',
        verdict: 'idle',
      });
      setActiveTab('exif');

      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);

      let localExif: ExifReport | null = null;
      let localVision: VisionReport | null = null;
      let localClaims: ClaimsReport | null = null;
      let localEvidence: EvidenceReport | null = null;
      let localVerdict: VerdictReport | null = null;

      // Stage 01: EXIF & ELA Forensics
      try {
        localExif = await runExifForensics(activeBlob, activeName, activePreview, activeDate);
        setExifReport(localExif);
        setStageStatus((s) => ({ ...s, exif: 'complete' }));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'EXIF extraction failed.';
        setStageStatus((s) => ({ ...s, exif: 'error' }));
        setStageErrors((e) => ({ ...e, exif: msg }));
        setIsPipelineRunning(false);
        return;
      }

      let useStaticDemo = backendMode === 'static-demo';
      if (backendMode === 'checking') {
        const available = await checkBackendAvailable();
        setBackendMode(available ? 'live' : 'static-demo');
        useStaticDemo = !available;
      }

      // Stage 02: Computer Vision
      setStageStatus((s) => ({ ...s, vision: 'running' }));
      setActiveTab('vision');
      try {
        localVision = useStaticDemo
          ? await runDemoVisionStage({
              sampleId: activeSampleId,
              exif: localExif,
              caption: activeCaption,
              claimedDate: activeDate,
              claimedLocation: activeLocation,
            })
          : await runVisionStage({
              imageBase64: activeBase64,
              mimeType: activeMime,
              caption: activeCaption,
            });
        setVisionReport(localVision);
        setStageStatus((s) => ({ ...s, vision: 'complete' }));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Vision analysis failed.';
        setStageStatus((s) => ({ ...s, vision: 'error' }));
        setStageErrors((e) => ({ ...e, vision: msg }));
        setIsPipelineRunning(false);
        return;
      }

      // Stage 03: Claim Extraction
      setStageStatus((s) => ({ ...s, claims: 'running' }));
      setActiveTab('claims');
      try {
        localClaims = useStaticDemo
          ? await runDemoClaimsStage({
              sampleId: activeSampleId,
              exif: localExif,
              caption: activeCaption,
              claimedDate: activeDate,
              claimedLocation: activeLocation,
            })
          : await runClaimsStage({
              caption: activeCaption,
              claimedDate: activeDate,
              claimedLocation: activeLocation,
              visionSummary: localVision,
            });
        setClaimsReport(localClaims);
        setStageStatus((s) => ({ ...s, claims: 'complete' }));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Claim extraction failed.';
        setStageStatus((s) => ({ ...s, claims: 'error' }));
        setStageErrors((e) => ({ ...e, claims: msg }));
        setIsPipelineRunning(false);
        return;
      }

      // Stage 04: Live Web Evidence Retrieval
      setStageStatus((s) => ({ ...s, evidence: 'running' }));
      setActiveTab('evidence');
      try {
        localEvidence = useStaticDemo
          ? await runDemoEvidenceStage({
              sampleId: activeSampleId,
              exif: localExif,
              caption: activeCaption,
              claimedDate: activeDate,
              claimedLocation: activeLocation,
            })
          : await runEvidenceStage({
              caption: activeCaption,
              claims: localClaims.extractedClaims,
              visionSummary: localVision,
            });
        setEvidenceReport(localEvidence);
        setStageStatus((s) => ({ ...s, evidence: 'complete' }));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Evidence retrieval failed.';
        setStageStatus((s) => ({ ...s, evidence: 'error' }));
        setStageErrors((e) => ({ ...e, evidence: msg }));
        setIsPipelineRunning(false);
        return;
      }

      // Stage 05: Verdict Synthesis
      setStageStatus((s) => ({ ...s, verdict: 'running' }));
      setActiveTab('verdict');
      try {
        localVerdict = useStaticDemo
          ? await runDemoVerdictStage({
              sampleId: activeSampleId,
              exif: localExif,
              caption: activeCaption,
              claimedDate: activeDate,
              claimedLocation: activeLocation,
            })
          : await runVerdictStage({
              caption: activeCaption,
              exifSummary: {
                fileName: localExif.fileName,
                width: localExif.width,
                height: localExif.height,
                hasExif: localExif.hasExif,
                cameraMake: localExif.cameraMake,
                cameraModel: localExif.cameraModel,
                software: localExif.software,
                dateTimeOriginal: localExif.dateTimeOriginal,
                modifyDate: localExif.modifyDate,
                gps: localExif.gps,
                flags: localExif.flags,
                elaMetrics: localExif.elaMetrics,
              },
              vision: localVision,
              claims: localClaims,
              evidence: localEvidence,
            });
        setVerdictReport(localVerdict);
        setStageStatus((s) => ({ ...s, verdict: 'complete' }));

        const thumb = await createThumbnailDataUrl(activePreview);
        const sampleMeta = activeSampleId
          ? SAMPLE_CASES.find((sc) => sc.id === activeSampleId)
          : undefined;

        const completedCase: VerificationCase = {
          id: nextCaseId,
          createdAt: new Date().toISOString(),
          imageName: activeName,
          imagePreviewUrl: thumb,
          caption: activeCaption,
          claimedDateInput: activeDate,
          claimedLocationInput: activeLocation,
          exif: localExif,
          vision: localVision,
          claims: localClaims,
          evidence: localEvidence,
          verdict: localVerdict,
          isSample: Boolean(sampleMeta),
          sampleLabel: sampleMeta?.label,
        };
        setSavedCases(saveCaseToArchive(completedCase));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Verdict synthesis failed.';
        setStageStatus((s) => ({ ...s, verdict: 'error' }));
        setStageErrors((e) => ({ ...e, verdict: msg }));
      } finally {
        setIsPipelineRunning(false);
      }
    },
    [
      backendMode,
      caption,
      claimedDate,
      claimedLocation,
      imageBase64,
      imageBlob,
      imageMimeType,
      imageName,
      imagePreviewUrl,
      selectedSampleId,
    ]
  );

  const runSingleStage = useCallback(
    async (stage: StageKey) => {
      if (isPipelineRunning) return;
      setStageErrors((e) => ({ ...e, [stage]: null }));
      setStageStatus((s) => ({ ...s, [stage]: 'running' }));
      try {
        const useStaticDemo = backendMode === 'static-demo';
        if (stage === 'exif') {
          if (!imageBlob || !imagePreviewUrl) throw new Error('Load an image first.');
          const res = await runExifForensics(imageBlob, imageName, imagePreviewUrl, claimedDate);
          setExifReport(res);
        } else if (stage === 'vision') {
          if (useStaticDemo) {
            if (!exifReport) throw new Error('Run Stage 01 (EXIF & ELA) first.');
            const res = await runDemoVisionStage({
              sampleId: selectedSampleId,
              exif: exifReport,
              caption: caption.trim(),
              claimedDate: claimedDate.trim(),
              claimedLocation: claimedLocation.trim(),
            });
            setVisionReport(res);
          } else {
            if (!imageBase64) throw new Error('Load an image first.');
            const res = await runVisionStage({
              imageBase64,
              mimeType: imageMimeType,
              caption: caption.trim(),
            });
            setVisionReport(res);
          }
        } else if (stage === 'claims') {
          if (!caption.trim()) throw new Error('Enter a caption first.');
          if (useStaticDemo) {
            if (!exifReport) throw new Error('Run Stage 01 (EXIF & ELA) first.');
            const res = await runDemoClaimsStage({
              sampleId: selectedSampleId,
              exif: exifReport,
              caption: caption.trim(),
              claimedDate: claimedDate.trim(),
              claimedLocation: claimedLocation.trim(),
            });
            setClaimsReport(res);
          } else {
            const res = await runClaimsStage({
              caption: caption.trim(),
              claimedDate: claimedDate.trim(),
              claimedLocation: claimedLocation.trim(),
              visionSummary: visionReport,
            });
            setClaimsReport(res);
          }
        } else if (stage === 'evidence') {
          if (!caption.trim()) throw new Error('Enter a caption first.');
          if (useStaticDemo) {
            if (!exifReport) throw new Error('Run Stage 01 (EXIF & ELA) first.');
            const res = await runDemoEvidenceStage({
              sampleId: selectedSampleId,
              exif: exifReport,
              caption: caption.trim(),
              claimedDate: claimedDate.trim(),
              claimedLocation: claimedLocation.trim(),
            });
            setEvidenceReport(res);
          } else {
            const res = await runEvidenceStage({
              caption: caption.trim(),
              claims: claimsReport?.extractedClaims ?? [],
              visionSummary: visionReport,
            });
            setEvidenceReport(res);
          }
        } else if (stage === 'verdict') {
          if (!exifReport) throw new Error('Run Stage 01 (EXIF & ELA) first.');
          if (useStaticDemo) {
            const res = await runDemoVerdictStage({
              sampleId: selectedSampleId,
              exif: exifReport,
              caption: caption.trim(),
              claimedDate: claimedDate.trim(),
              claimedLocation: claimedLocation.trim(),
            });
            setVerdictReport(res);
          } else {
            const res = await runVerdictStage({
              caption: caption.trim(),
              exifSummary: {
                fileName: exifReport.fileName,
                width: exifReport.width,
                height: exifReport.height,
                hasExif: exifReport.hasExif,
                cameraMake: exifReport.cameraMake,
                cameraModel: exifReport.cameraModel,
                software: exifReport.software,
                dateTimeOriginal: exifReport.dateTimeOriginal,
                modifyDate: exifReport.modifyDate,
                gps: exifReport.gps,
                flags: exifReport.flags,
                elaMetrics: exifReport.elaMetrics,
              },
              vision: visionReport,
              claims: claimsReport,
              evidence: evidenceReport,
            });
            setVerdictReport(res);
          }
        }
        setStageStatus((s) => ({ ...s, [stage]: 'complete' }));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Stage execution failed.';
        setStageStatus((s) => ({ ...s, [stage]: 'error' }));
        setStageErrors((e) => ({ ...e, [stage]: msg }));
      }
    },
    [
      backendMode,
      caption,
      claimedDate,
      claimedLocation,
      claimsReport,
      evidenceReport,
      exifReport,
      imageBase64,
      imageBlob,
      imageMimeType,
      imageName,
      imagePreviewUrl,
      isPipelineRunning,
      selectedSampleId,
      visionReport,
    ]
  );

  const handleLoadArchivedCase = (entry: VerificationCase) => {
    setCaseId(entry.id);
    setImagePreviewUrl(entry.imagePreviewUrl);
    setImageName(entry.imageName);
    setCaption(entry.caption);
    setClaimedDate(entry.claimedDateInput);
    setClaimedLocation(entry.claimedLocationInput);
    setImageBlob(null);
    setImageBase64('');
    setSelectedSampleId(null);
    setExifReport(entry.exif);
    setVisionReport(entry.vision);
    setClaimsReport(entry.claims);
    setEvidenceReport(entry.evidence);
    setVerdictReport(entry.verdict);
    setStageStatus({
      exif: entry.exif ? 'complete' : 'idle',
      vision: entry.vision ? 'complete' : 'idle',
      claims: entry.claims ? 'complete' : 'idle',
      evidence: entry.evidence ? 'complete' : 'idle',
      verdict: entry.verdict ? 'complete' : 'idle',
    });
    setStageErrors(INITIAL_ERRORS);
    setActiveTab(entry.verdict ? 'verdict' : 'exif');
    setNavSection('verify');
  };

  const handleExportCurrentCase = () => {
    if (!exifReport) return;
    exportCaseAsJson({
      id: caseId || generateCaseId(),
      createdAt: new Date().toISOString(),
      imageName,
      imagePreviewUrl: imagePreviewUrl.startsWith('blob:') ? '' : imagePreviewUrl,
      caption,
      claimedDateInput: claimedDate,
      claimedLocationInput: claimedLocation,
      exif: exifReport,
      vision: visionReport,
      claims: claimsReport,
      evidence: evidenceReport,
      verdict: verdictReport,
    });
  };

  const hasAnyResults = Boolean(
    exifReport ||
      visionReport ||
      claimsReport ||
      evidenceReport ||
      verdictReport ||
      isPipelineRunning ||
      Object.values(stageErrors).some(Boolean)
  );

  const navItems: Array<{ key: NavSection; label: string }> = [
    { key: 'verify', label: 'Verify' },
    { key: 'pipeline', label: 'Pipeline Lab' },
    { key: 'archive', label: savedCases.length > 0 ? `Archive (${savedCases.length})` : 'Archive' },
    { key: 'curriculum', label: 'Methodology' },
  ];

  const verdictBadge = verdictReport ? getVerdictStyle(verdictReport.verdict) : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#171715]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="border-b border-[#E2DED6] bg-[#F7F6F2]/95">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setNavSection('verify')}
            className="font-editorial text-xl font-semibold tracking-tight text-[#171715] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Proofline
          </button>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setNavSection(item.key)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  navSection === item.key
                    ? 'border-[#171715] text-[#171715]'
                    : 'border-transparent text-[#57534E] hover:text-[#171715] hover:border-[#D6D1C7]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={resetAll}
              className="px-4 py-2 text-xs font-medium text-white bg-[#171715] rounded-lg hover:bg-[#2E2D29] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Case
            </button>
          </div>
        </div>

        {/* Mobile single-row navigation strip */}
        <nav
          className="md:hidden flex items-center gap-5 px-6 pb-3 overflow-x-auto text-sm font-medium"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setNavSection(item.key)}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                navSection === item.key
                  ? 'border-[#171715] text-[#171715]'
                  : 'border-transparent text-[#57534E]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {navSection === 'verify' && (
          <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
            {/* Hero Header */}
            <section className="max-w-3xl space-y-3">
              <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#171715] tracking-tight leading-[1.1] text-balance">
                Verify visual claims across five forensic signals.
              </h1>
              <p className="text-base text-[#57534E] leading-relaxed max-w-2xl">
                Submit a photograph and its accompanying caption to inspect EXIF metadata, Error
                Level Analysis, visual scene cues, atomic claims, and live web citations before
                reaching an explainable verdict.
              </p>
            </section>

            {/* Submission Workbench */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left: Image Dropzone / Active Preview */}
              <div className="lg:col-span-7 flex flex-col">
                {imagePreviewUrl ? (
                  <div className="space-y-3 flex-1 flex flex-col">
                    <ImageForensicsViewer
                      imageUrl={imagePreviewUrl}
                      imageName={imageName}
                      exif={exifReport}
                      compact={!hasAnyResults}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] no-print">
                      <span>
                        {imageBlob
                          ? `${formatBytes(imageBlob.size)} · ${imageMimeType}`
                          : 'Archived image loaded locally'}
                      </span>
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          Replace image
                        </button>
                        <button
                          type="button"
                          onClick={resetAll}
                          className="inline-flex items-center gap-1 hover:text-[#171715] cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Clear
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const dropped = e.dataTransfer.files?.[0];
                      if (dropped) void ingestFile(dropped);
                    }}
                    className={`w-full h-full min-h-[300px] border border-dashed rounded-xl flex flex-col items-center justify-center p-8 text-center transition-colors cursor-pointer ${
                      isDragging
                        ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                        : 'border-[#CBC4B8] bg-white hover:border-[#8C857A] hover:bg-[#FBFAF7]'
                    }`}
                  >
                    <Upload className="w-7 h-7 text-[#57534E] mb-3" />
                    <p className="font-editorial text-xl font-semibold text-[#171715]">
                      Drop a photograph here, or click to upload
                    </p>
                    <p className="text-sm text-[#57534E] mt-1.5 max-w-sm">
                      JPEG, PNG, WebP, or GIF up to 10 MB. EXIF headers and Error Level Analysis run
                      entirely in your browser.
                    </p>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void ingestFile(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>

              {/* Right: Claim Form */}
              <div className="lg:col-span-5 bg-white border border-[#E2DED6] rounded-xl p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="claim-caption"
                      className="block text-sm font-semibold text-[#171715] mb-1.5"
                    >
                      Claim or caption to verify
                    </label>
                    <textarea
                      id="claim-caption"
                      rows={5}
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Paste the headline, social post caption, or factual assertion attached to this image."
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FBFAF7] border border-[#D8D3C9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8] resize-none leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="claimed-date"
                        className="block text-xs font-medium text-[#57534E] mb-1"
                      >
                        Claimed date (optional)
                      </label>
                      <input
                        id="claimed-date"
                        type="date"
                        value={claimedDate}
                        onChange={(e) => setClaimedDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FBFAF7] border border-[#D8D3C9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8] font-mono-data"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="claimed-location"
                        className="block text-xs font-medium text-[#57534E] mb-1"
                      >
                        Claimed location (optional)
                      </label>
                      <input
                        id="claimed-location"
                        type="text"
                        value={claimedLocation}
                        onChange={(e) => setClaimedLocation(e.target.value)}
                        placeholder="City, Country"
                        className="w-full px-3 py-2 text-sm bg-[#FBFAF7] border border-[#D8D3C9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-[#ECE8E1]">
                  {inputError && (
                    <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                      {inputError}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={isPipelineRunning || !imagePreviewUrl || !imageBlob || !caption.trim()}
                    onClick={() => void executePipeline()}
                    className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isPipelineRunning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Running 5-Stage Pipeline…
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        Run Verification Pipeline
                      </>
                    )}
                  </button>
                  <p className="text-xs text-[#78716C] text-center">
                    {backendMode === 'static-demo'
                      ? 'Static Demo Mode — Stage 01 runs real EXIF/ELA forensics in your browser; Stages 02–05 display prepared demo reports because no backend is connected.'
                      : 'Runs client EXIF/ELA, vision analysis, claim extraction, live web search, and verdict synthesis.'}
                  </p>
                </div>
              </div>
            </section>

            {/* Live Stage Report Panel */}
            {hasAnyResults && (
              <section ref={resultsRef} className="space-y-6 pt-4 border-t border-[#E2DED6]">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="font-editorial text-2xl font-semibold text-[#171715]">
                      Investigation Report
                    </h2>
                    {verdictBadge && verdictReport && (
                      <div className="flex flex-wrap items-center gap-x-2 text-sm">
                        <span className={`font-semibold ${verdictBadge.textClass}`}>
                          {verdictBadge.label}
                        </span>
                        <span className="text-[#78716C]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono-data text-[#57534E]">
                          {verdictReport.confidence}% confidence
                        </span>
                        {backendMode === 'static-demo' && (
                          <>
                            <span className="text-[#78716C]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-xs text-[#92400E]">Static demo preview</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Interactive Stage Tabs */}
                  <div
                    className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg overflow-x-auto max-w-full no-print"
                    role="tablist"
                    aria-label="Verification pipeline stages"
                  >
                    {STAGE_ORDER.map((key) => {
                      const st = stageStatus[key];
                      const active = activeTab === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveTab(key)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-white text-[#171715] shadow-xs'
                              : 'text-[#57534E] hover:text-[#171715]'
                          }`}
                        >
                          {st === 'running' ? (
                            <Loader2 className="w-3 h-3 animate-spin text-[#1D4ED8]" />
                          ) : st === 'complete' ? (
                            <CheckCircle2 className="w-3 h-3 text-[#14532D]" />
                          ) : st === 'error' ? (
                            <AlertCircle className="w-3 h-3 text-[#991B1B]" />
                          ) : null}
                          <span>
                            {STAGE_LABELS[key].num}. {STAGE_LABELS[key].label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Stage Card */}
                <div className="bg-white border border-[#E2DED6] rounded-xl p-6 sm:p-8">
                  {stageStatus[activeTab] === 'running' && (
                    <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
                      <Loader2 className="w-6 h-6 animate-spin text-[#1D4ED8]" />
                      <p className="text-sm font-medium text-[#171715]">
                        Running Stage {STAGE_LABELS[activeTab].num}: {STAGE_LABELS[activeTab].label}
                      </p>
                      <p className="text-xs text-[#78716C] max-w-sm">
                        Each signal executes independently and passes verified findings forward.
                      </p>
                    </div>
                  )}

                  {stageStatus[activeTab] === 'error' && stageErrors[activeTab] && (
                    <div className="py-8 space-y-4">
                      <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-4 text-sm text-[#991B1B]">
                        <p className="font-semibold">
                          Stage {STAGE_LABELS[activeTab].num} encountered an error
                        </p>
                        <p className="mt-1">{stageErrors[activeTab]}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void runSingleStage(activeTab)}
                          className="px-4 py-2 text-xs font-medium text-white bg-[#171715] rounded-lg hover:bg-[#2E2D29] cursor-pointer"
                        >
                          Retry Stage {STAGE_LABELS[activeTab].num}
                        </button>
                        {activeTab !== 'exif' && exifReport && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('exif')}
                            className="px-4 py-2 text-xs font-medium text-[#171715] bg-white border border-[#D8D3C9] rounded-lg hover:bg-[#FBFAF7] cursor-pointer"
                          >
                            View Stage 01 (EXIF &amp; ELA)
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {stageStatus[activeTab] !== 'running' &&
                    stageStatus[activeTab] !== 'error' && (
                      <>
                        {activeTab === 'exif' && exifReport && <ExifStageView exif={exifReport} />}
                        {activeTab === 'vision' && visionReport && (
                          <VisionStageView vision={visionReport} />
                        )}
                        {activeTab === 'claims' && claimsReport && (
                          <ClaimsStageView claims={claimsReport} />
                        )}
                        {activeTab === 'evidence' && evidenceReport && (
                          <EvidenceStageView evidence={evidenceReport} caption={caption} />
                        )}
                        {activeTab === 'verdict' && verdictReport && (
                          <VerdictStageView
                            verdict={verdictReport}
                            onExportJson={handleExportCurrentCase}
                            onPrint={() => window.print()}
                          />
                        )}
                        {stageStatus[activeTab] === 'idle' && (
                          <p className="text-sm text-[#78716C] py-8 text-center">
                            This stage has not completed yet. Run the full pipeline or execute it
                            from the Pipeline Lab.
                          </p>
                        )}
                      </>
                    )}
                </div>
              </section>
            )}

            {/* Forensic Sample Case Library */}
            <section className="space-y-6 pt-6 border-t border-[#E2DED6] no-print">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-[#171715]">
                    Test cases
                  </h2>
                  <p className="text-sm text-[#57534E] mt-1">
                    Load any prepared scenario below to inspect how the pipeline distinguishes
                    composites, recycled storm claims, accurate captions, and unverifiable rumors.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {SAMPLE_CASES.map((sample) => {
                  const isActive = selectedSampleId === sample.id;
                  const isLoading = loadingSampleId === sample.id;
                  return (
                    <article
                      key={sample.id}
                      className={`bg-white border rounded-xl overflow-hidden flex flex-col transition-colors ${
                        isActive ? 'border-[#1D4ED8]' : 'border-[#E2DED6] hover:border-[#B9B1A5]'
                      }`}
                    >
                      <div className="aspect-[16/9] bg-[#23221F] overflow-hidden">
                        <img
                          src={sample.imagePath}
                          alt={sample.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="text-xs text-[#78716C] flex flex-wrap items-center gap-x-2">
                            <span>{sample.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{sample.expectedFocus}</span>
                          </div>
                          <h3 className="font-editorial text-lg font-semibold text-[#171715]">
                            {sample.label}
                          </h3>
                          <p className="text-sm text-[#57534E] leading-relaxed">
                            “{sample.caption}”
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#ECE8E1]">
                          <button
                            type="button"
                            disabled={isLoading || isPipelineRunning}
                            onClick={() => void loadSample(sample)}
                            className="text-xs font-medium text-[#57534E] hover:text-[#171715] cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            Load into form
                          </button>
                          <button
                            type="button"
                            disabled={isLoading || isPipelineRunning}
                            onClick={async () => {
                              const loaded = await loadSample(sample);
                              if (loaded) {
                                void executePipeline({
                                  blob: loaded.blob,
                                  base64: loaded.base64,
                                  mimeType: loaded.mimeType,
                                  name: sample.imageName,
                                  previewUrl: loaded.previewUrl,
                                  captionText: sample.caption,
                                  dateText: sample.claimedDate,
                                  locationText: sample.claimedLocation,
                                  sampleId: sample.id,
                                });
                              }
                            }}
                            className="text-xs font-medium text-[#1D4ED8] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            {isLoading ? 'Loading…' : 'Load & verify'}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {navSection === 'pipeline' && (
          <PipelineLabView
            hasImage={Boolean(imageBlob && imagePreviewUrl)}
            caption={caption}
            stageStatus={stageStatus}
            stageErrors={stageErrors}
            exif={exifReport}
            vision={visionReport}
            claims={claimsReport}
            evidence={evidenceReport}
            verdict={verdictReport}
            isPipelineRunning={isPipelineRunning}
            onRunStage={(stage) => void runSingleStage(stage)}
            onRunFullPipeline={() => {
              setNavSection('verify');
              void executePipeline();
            }}
            onOpenStageInWorkstation={(stage) => {
              setActiveTab(stage);
              setNavSection('verify');
            }}
          />
        )}

        {navSection === 'archive' && (
          <ArchiveView
            cases={savedCases}
            onLoadCase={handleLoadArchivedCase}
            onDeleteCase={(id) => setSavedCases(deleteCaseFromArchive(id))}
            onClearAll={() => {
              clearArchive();
              setSavedCases([]);
            }}
            onGoToVerify={() => setNavSection('verify')}
          />
        )}

        {navSection === 'curriculum' && (
          <CurriculumView onStartVerify={() => setNavSection('verify')} />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E2DED6] bg-[#F7F6F2] no-print">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#78716C]">
          <span>Proofline — Multimodal fact-checking workstation</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setNavSection('pipeline')}
              className="hover:text-[#171715] cursor-pointer"
            >
              Pipeline Lab
            </button>
            <button
              type="button"
              onClick={() => setNavSection('curriculum')}
              className="hover:text-[#171715] cursor-pointer"
            >
              Methodology
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
