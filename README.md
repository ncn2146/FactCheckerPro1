# Proofline — Multimodal Fact-Check Workstation

Proofline is a full-stack multimodal fact-checking workstation that combines client-side image forensics, computer vision scene inspection, NLP claim decomposition, live web evidence retrieval, and explainable verdict synthesis.

## Live App URL

- **Full-Stack Hosted App (Live Gemini + Web Search):** [https://ais-pre-vcq72pgpnvg5yppq2u6vfb-1051846965248.asia-east1.run.app](https://ais-pre-vcq72pgpnvg5yppq2u6vfb-1051846965248.asia-east1.run.app)
- **GitHub Pages Demo (Static Client Build):** [https://ncn2146.github.io/FactCheckerPro/](https://ncn2146.github.io/FactCheckerPro/) — deployed via `.github/workflows/deploy-pages.yml` with real browser-side EXIF/ELA forensics and clearly labeled static demo reports for Stages 02–05 (or connect a live backend by setting the `VITE_API_BASE_URL` repo variable).

## Features

- **5-Stage Verification Pipeline**
  1. **EXIF & Error Level Analysis (Client-side):** Parses TIFF, EXIF, XMP, and GPS tags using `exifr`, computes SHA-256 fingerprints, scans software signatures, and renders a live interactive JPEG Error Level Analysis (ELA) heatmap with Original, ELA Heatmap, and Split Compare modes.
  2. **Computer Vision Inspection:** Objectively describes scene geometry, landmarks, signage OCR, lighting cues, and manipulation signals without deferring to leading claims in the caption.
  3. **NLP Claim Extraction:** Breaks compound captions into atomic, checkable claims across Temporal, Geographical, Contextual, and Visual dimensions with targeted search queries.
  4. **Live Web Evidence Retrieval:** Uses server-side Google Search grounding to retrieve corroborating and contradicting findings along with clickable source citations and a single-URL context inspector.
  5. **Explainable Verdict Synthesis:** Synthesizes all four streams into `TRUE`, `MISLEADING`, `FALSE`, or `INSUFFICIENT_EVIDENCE` with calibrated confidence, a 4-dimension Discrepancy Matrix, claim-level verdicts, limitations, and recommended editorial actions.
- **Pipeline Lab:** Execute any stage independently, inspect timing, and view raw JSON outputs.
- **Case Archive:** Completed investigations are saved locally in the browser with live search, verdict filtering, JSON export, and print-ready formatting.
- **Verification Methodology:** Five-module guide covering stage inputs, outputs, procedures, and known failure modes.
- **Prepared Test Cases:** Four built-in forensic scenarios covering skyline composites, out-of-context coastal storm claims, accurate urban transit captions, and unverifiable rumors.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`, `exifr`
- **Backend:** Express (`server.ts`), `@google/genai` (server-side Interactions API with `google_search` and `url_context` tools)

## Project Structure

```text
├── index.html
├── metadata.json
├── package.json
├── server.ts
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── index.css
    ├── main.tsx
    ├── assets/images/          # Prepared forensic test case imagery
    ├── components/
    │   ├── ArchiveView.tsx
    │   ├── CurriculumView.tsx
    │   ├── ImageForensicsViewer.tsx
    │   ├── PipelineLabView.tsx
    │   └── StageViews.tsx
    ├── lib/
    │   ├── api.ts
    │   ├── forensics.ts
    │   ├── samples.ts
    │   └── storage.ts
    └── types/
        └── verification.ts
```

## API Endpoints

- `GET /api/health` — Server health check
- `POST /api/pipeline/stage-vision` — Stage 02 computer vision inspection
- `POST /api/pipeline/stage-claims` — Stage 03 NLP claim decomposition
- `POST /api/pipeline/stage-evidence` — Stage 04 grounded web evidence retrieval
- `POST /api/pipeline/stage-verdict` — Stage 05 discrepancy matrix & verdict synthesis
- `POST /api/pipeline/inspect-url` — Deep inspection of a single reference URL

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your environment variables:
   ```bash
   cp .env.example .env
   ```
   Required variable:
   - `GEMINI_API_KEY` — Gemini API key used server-side by `server.ts`.
3. Start the development server (runs Express with Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```
4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   ```
