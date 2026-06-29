# HEIC -> JPG Converter Design

Date: 2026-06-29
Status: Approved for planning
Approved direction: A, focused workbench
Concept image: docs/superpowers/specs/assets/heic-jpg-converter-concept.png

## Goal

Build a browser-based web app that lets users add multiple `.heic` or `.heif` files, convert them to `.jpg`, and download the converted outputs as a single `.zip` file.

The app should feel like a focused local utility rather than a landing page. The first screen is the usable converter.

## User Requirements

- Accept multiple HEIC/HEIF files at once.
- Support drag-and-drop upload.
- Support selecting files through the system file picker.
- Convert all selected files to JPG.
- Show a clear queue of selected files with status and progress.
- Download converted JPG files together as a ZIP archive when multiple files are converted.
- Keep the interface in Korean.

## Product Behavior

All conversion happens in the browser. Files are not uploaded to a server.

The user flow:

1. User drops HEIC/HEIF files onto the upload zone or clicks `파일 선택`.
2. App validates file extensions and adds valid files to the queue.
3. App shows each file name, file size, status, and remove action.
4. User clicks `변환 시작`.
5. App converts files one by one or with a small controlled concurrency.
6. Each row updates to `대기 중`, `변환 중`, `완료`, or `오류`.
7. When at least one file is complete, `ZIP 다운로드` becomes available.
8. User downloads a ZIP containing the converted JPG files.

## UI Design

Use the approved A direction: a focused workbench with a large upload panel on the left and a selected-file queue on the right.

Primary visible text:

- `HEIC -> JPG 변환기`
- `HEIC 파일을 여기에 놓으세요`
- `여러 파일을 한 번에 JPG로 변환합니다`
- `파일 선택`
- `선택한 파일`
- `변환 시작`
- `ZIP 다운로드`
- `브라우저에서 처리되어 파일이 서버로 업로드되지 않습니다`

Layout:

- Quiet top bar with title and privacy reassurance.
- Left upload zone with dashed border, upload icon, drag-over visual state, and file picker button.
- Right queue table/list with columns for file name, size, status/progress, and remove action.
- Bottom summary/action bar with total file count/size, convert button, ZIP download button, and short helper text.
- Responsive mobile layout stacks upload zone above file queue and keeps action buttons full width.

Visual style:

- True white and light cool gray surfaces.
- Blue primary action for upload and conversion.
- Green success action for ZIP download.
- Subtle borders and shadows.
- Buttons and panels use restrained radius, roughly 8px where practical.
- No marketing hero, decorative blobs, stock photos, fake analytics, or unrelated sections.

## Conversion Architecture

Use a React + Vite frontend app.

Suggested modules:

- `fileValidation`: filters `.heic` and `.heif` files, rejects duplicates by name/size/lastModified, formats file sizes.
- `converter`: converts one HEIC/HEIF `File` into a JPG `Blob`.
- `zip`: packages successful JPG blobs into a ZIP archive.
- `App`: owns selected files, statuses, progress, and workflow state.
- UI components: upload drop zone, file queue, queue row, action bar, icon button, status badge/progress.

Likely browser libraries:

- `heic2any` for client-side HEIC/HEIF to JPEG conversion.
- `jszip` for ZIP generation.

The implementation should isolate library-specific calls so tests can cover queue behavior without requiring actual HEIC decoding.

## Error Handling

- If unsupported files are dropped, show a Korean message and skip them.
- If a file fails conversion, mark only that row as `오류` and keep processing other files.
- If every conversion fails, keep ZIP download disabled and show a clear message.
- If some files succeed, allow ZIP download with successful files only and report failed count.
- If no files are selected, keep `변환 시작` disabled.
- If files are added after conversion, reset only the newly added rows to waiting state.

## Accessibility

- File picker button must be keyboard accessible.
- Drag-and-drop zone must expose an equivalent file input path.
- Buttons need clear labels.
- Status updates should be visible as text, not color alone.
- Focus states should be visible.

## Testing Plan

Automated tests should cover:

- Accepting multiple valid HEIC/HEIF files.
- Rejecting unsupported files.
- Deduplicating repeated files.
- Queue status transitions during conversion.
- Partial failure behavior.
- ZIP creation using only successful JPG results.
- Disabled/enabled states for `변환 시작` and `ZIP 다운로드`.

Browser verification should cover:

- Drag-and-drop interaction.
- File picker interaction.
- Multi-file conversion flow.
- ZIP download flow.
- Desktop and mobile responsive layouts.

## Out Of Scope

- Uploading files to a backend server.
- User accounts or saved conversion history.
- Editing image quality or dimensions.
- EXIF metadata editing.
- Cloud storage integrations.
- Marketing landing page sections.
