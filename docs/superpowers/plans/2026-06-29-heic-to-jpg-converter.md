# HEIC to JPG Converter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Korean browser web app that converts multiple HEIC/HEIF files to JPG and downloads successful results as one ZIP file.

**Architecture:** Use a React + Vite single-page app. Keep file validation, queue state, conversion, and ZIP generation in focused modules so core behavior is testable without real HEIC fixtures.

**Tech Stack:** React, TypeScript, Vite, Vitest, heic2any, JSZip, lucide-react.

---

## File Structure

- Create `package.json`: scripts and dependencies.
- Create `index.html`: Vite entry shell.
- Create `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`: TypeScript and test config.
- Create `src/main.tsx`: React entry.
- Create `src/App.tsx`: top-level workflow state and UI composition.
- Create `src/styles.css`: approved A-direction styling.
- Create `src/types.ts`: queue row and conversion result types.
- Create `src/lib/files.ts`: extension validation, dedupe keys, file-size formatting, JPG filename conversion.
- Create `src/lib/files.test.ts`: file helper tests.
- Create `src/lib/queue.ts`: queue row creation, status updates, summary derivation, action availability.
- Create `src/lib/queue.test.ts`: queue behavior tests.
- Create `src/lib/zip.ts`: package successful converted results.
- Create `src/lib/zip.test.ts`: ZIP helper tests.
- Create `src/lib/converter.ts`: heic2any wrapper.
- Create `src/lib/converter.test.ts`: converter wrapper behavior with dependency injection.
- Create `src/vite-env.d.ts`: browser/env declarations if needed.

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `src/main.tsx`
- Create: `src/vite-env.d.ts`

- [ ] **Step 1: Create package and config files**

Add scripts:

```json
{
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "build": "tsc -b && vite build",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`

Expected: `node_modules` and `package-lock.json` are created.

- [ ] **Step 3: Run baseline checks**

Run: `npm test`

Expected: Vitest starts and reports no tests or passes after tests are added.

## Task 2: File Helpers

**Files:**
- Create: `src/lib/files.test.ts`
- Create: `src/lib/files.ts`

- [ ] **Step 1: Write failing tests**

Cover:

- `.heic` and `.heif` are accepted case-insensitively.
- `.jpg`, `.png`, and extensionless files are rejected.
- duplicate keys use name, size, and `lastModified`.
- `IMG_0001.heic` becomes `IMG_0001.jpg`.
- file sizes format as KB or MB.

- [ ] **Step 2: Run tests and verify RED**

Run: `npm test -- src/lib/files.test.ts`

Expected: FAIL because `src/lib/files.ts` does not exist or exports are missing.

- [ ] **Step 3: Implement minimal helpers**

Implement `isHeicLikeFile`, `fileKey`, `toJpgName`, and `formatFileSize`.

- [ ] **Step 4: Run tests and verify GREEN**

Run: `npm test -- src/lib/files.test.ts`

Expected: PASS.

## Task 3: Queue State Helpers

**Files:**
- Create: `src/types.ts`
- Create: `src/lib/queue.test.ts`
- Create: `src/lib/queue.ts`

- [ ] **Step 1: Write failing tests**

Cover:

- valid selected files become waiting queue rows.
- unsupported files are reported and skipped.
- duplicates are skipped.
- rows can transition to converting, complete, and error.
- summary counts total, completed, failed, and total bytes.
- convert button is enabled only when at least one row is waiting or error.
- ZIP download is enabled only when at least one row is complete.

- [ ] **Step 2: Run tests and verify RED**

Run: `npm test -- src/lib/queue.test.ts`

Expected: FAIL because queue helpers are missing.

- [ ] **Step 3: Implement minimal queue helpers**

Implement `createRowsFromFiles`, `setRowConverting`, `setRowComplete`, `setRowError`, `removeRow`, `summarizeRows`, `canStartConversion`, and `canDownloadZip`.

- [ ] **Step 4: Run tests and verify GREEN**

Run: `npm test -- src/lib/queue.test.ts`

Expected: PASS.

## Task 4: ZIP Helper

**Files:**
- Create: `src/lib/zip.test.ts`
- Create: `src/lib/zip.ts`

- [ ] **Step 1: Write failing tests**

Cover:

- ZIP contains only complete rows with JPG blobs.
- failed and waiting rows are excluded.
- duplicate output names are made unique.

- [ ] **Step 2: Run tests and verify RED**

Run: `npm test -- src/lib/zip.test.ts`

Expected: FAIL because ZIP helper is missing.

- [ ] **Step 3: Implement minimal ZIP generation**

Use JSZip to add successful JPG blobs and return a ZIP blob.

- [ ] **Step 4: Run tests and verify GREEN**

Run: `npm test -- src/lib/zip.test.ts`

Expected: PASS.

## Task 5: Conversion Wrapper

**Files:**
- Create: `src/lib/converter.test.ts`
- Create: `src/lib/converter.ts`

- [ ] **Step 1: Write failing tests**

Use dependency injection for the HEIC library call. Cover:

- wrapper calls the decoder with JPEG output type.
- array decoder results use the first blob.
- output filename is `.jpg`.
- decoder failure is surfaced as an error.

- [ ] **Step 2: Run tests and verify RED**

Run: `npm test -- src/lib/converter.test.ts`

Expected: FAIL because converter is missing.

- [ ] **Step 3: Implement minimal converter**

Wrap `heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 })` and normalize the result to a JPG conversion object.

- [ ] **Step 4: Run tests and verify GREEN**

Run: `npm test -- src/lib/converter.test.ts`

Expected: PASS.

## Task 6: React App UI

**Files:**
- Create: `src/App.tsx`
- Create: `src/styles.css`
- Modify: `src/main.tsx`

- [ ] **Step 1: Implement the A-direction screen**

Build:

- top bar with `HEIC -> JPG 변환기` and privacy reassurance.
- left drag-and-drop upload zone.
- hidden multiple file input triggered by `파일 선택`.
- right selected-file queue.
- bottom summary/action bar.
- Korean statuses and messages.

- [ ] **Step 2: Wire interactions**

Support:

- drag-over visual state.
- dropping multiple files.
- file picker selection.
- row removal.
- sequential conversion on `변환 시작`.
- ZIP download on `ZIP 다운로드`.

- [ ] **Step 3: Run automated checks**

Run: `npm test`

Expected: PASS.

Run: `npm run build`

Expected: PASS.

## Task 7: Browser Verification

**Files:**
- No production file changes unless QA finds issues.

- [ ] **Step 1: Start dev server**

Run: `npm run dev`

Expected: local Vite URL.

- [ ] **Step 2: Verify desktop**

Open the app and confirm:

- approved A layout matches the concept.
- upload zone, queue, and bottom actions are visible without overlap.
- buttons have clear Korean labels.
- no marketing sections or decorative filler are present.

- [ ] **Step 3: Verify mobile**

Check a mobile-sized viewport and confirm:

- upload zone stacks above queue.
- action buttons fit and remain readable.
- no horizontal overflow.

- [ ] **Step 4: Verify core workflow**

Use sample mock or real HEIC files if available. Confirm:

- drag/drop and file picker add files.
- invalid files are rejected.
- conversion updates statuses.
- ZIP download becomes available after success.

- [ ] **Step 5: Visual comparison**

Use `view_image` on:

- `docs/superpowers/specs/assets/heic-jpg-converter-concept.png`
- latest browser screenshot

Record any intentional deviations or fix visible drift.
