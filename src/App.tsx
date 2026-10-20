import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileImage,
  FolderOpen,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UploadCloud
} from "lucide-react";
import {
  type ChangeEvent,
  type DragEvent,
  useMemo,
  useRef,
  useState
} from "react";
import { getConversionErrorMessage } from "./lib/conversionError";
import { formatFileSize } from "./lib/files";
import {
  canDownloadZip,
  canResetQueue,
  canStartConversion,
  createRowsFromFiles,
  removeRow,
  setRowComplete,
  setRowConverting,
  setRowError,
  summarizeRows
} from "./lib/queue";
import { createZipFromRows } from "./lib/zip";
import type { QueueRow, QueueStatus } from "./types";

const STATUS_LABELS: Record<QueueStatus, string> = {
  waiting: "대기 중",
  converting: "변환 중",
  complete: "완료",
  error: "오류"
};

function createConversionCompleteMessage(completedCount: number, failedCount: number): string {
  if (completedCount > 0 && failedCount > 0) {
    return `${completedCount}개 파일 변환을 완료했고 ${failedCount}개 파일은 실패했습니다. 완료된 파일은 ZIP으로 다운로드할 수 있습니다.`;
  }

  if (completedCount > 0) {
    return `${completedCount}개 파일 변환을 완료했습니다. ZIP으로 다운로드할 수 있습니다.`;
  }

  if (failedCount > 0) {
    return `${failedCount}개 파일 변환에 실패했습니다. 파일을 확인한 뒤 다시 시도해 주세요.`;
  }

  return "변환할 파일이 없습니다.";
}

async function loadConverter() {
  const { convertHeicToJpg } = await import("./lib/converter");
  return convertHeicToJpg;
}

function App() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<QueueRow[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [message, setMessage] = useState("HEIC 또는 HEIF 파일을 추가해 주세요.");
  const summary = useMemo(() => summarizeRows(rows), [rows]);

  function handleSelectedFiles(files: File[]) {
    if (files.length === 0) {
      return;
    }

    const result = createRowsFromFiles(files, rows);
    if (result.rows.length > 0) {
      setRows((currentRows) => [...currentRows, ...result.rows]);
    }

    const notices = [];
    if (result.rows.length > 0) {
      notices.push(`${result.rows.length}개 파일을 추가했습니다.`);
    }
    if (result.rejected.length > 0) {
      notices.push(`${result.rejected.length}개 파일은 HEIC/HEIF가 아니라 제외했습니다.`);
    }
    if (result.duplicates.length > 0) {
      notices.push(`${result.duplicates.length}개 중복 파일은 건너뛰었습니다.`);
    }
    setMessage(notices.join(" ") || "추가할 수 있는 파일이 없습니다.");
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    handleSelectedFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setIsDragActive(true);
  }

  function handleDragLeave(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setIsDragActive(false);
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setIsDragActive(false);
    handleSelectedFiles(Array.from(event.dataTransfer.files));
  }

  function openFilePicker() {
    inputRef.current?.click();
  }

  async function handleConvert() {
    if (isConverting || !canStartConversion(rows)) {
      return;
    }

    const targets = rows.filter((row) => row.status === "waiting" || row.status === "error");
    setIsConverting(true);
    setMessage(`${targets.length}개 파일 변환을 시작합니다.`);
    let completedCount = 0;
    let failedCount = 0;

    try {
      const convertHeicToJpg = await loadConverter();

      for (const row of targets) {
        setRows((currentRows) => setRowConverting(currentRows, row.id));

        try {
          const converted = await convertHeicToJpg(row.file);
          setRows((currentRows) => setRowComplete(currentRows, row.id, converted));
          completedCount += 1;
        } catch (error) {
          setRows((currentRows) =>
            setRowError(
              currentRows,
              row.id,
              getConversionErrorMessage(error)
            )
          );
          failedCount += 1;
        }
      }
      setMessage(createConversionCompleteMessage(completedCount, failedCount));
    } catch (error) {
      setMessage(
        `변환 처리 중 예기치 않은 오류가 발생했습니다. ${getConversionErrorMessage(error)}`
      );
    } finally {
      setIsConverting(false);
    }
  }

  async function handleDownloadZip() {
    if (isDownloading || !canDownloadZip(rows)) {
      return;
    }

    setIsDownloading(true);
    let url: string | null = null;

    try {
      const zipBlob = await createZipFromRows(rows);
      url = URL.createObjectURL(zipBlob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "converted-jpg-files.zip";
      anchor.click();
      setMessage("ZIP 파일 다운로드를 시작했습니다.");
    } catch (error) {
      setMessage(
        `ZIP 생성/다운로드 중 예기치 않은 오류가 발생했습니다. ${error instanceof Error ? error.message : "잠시 후 다시 시도해 주세요."}`
      );
    } finally {
      if (url) {
        URL.revokeObjectURL(url);
      }
      setIsDownloading(false);
    }
  }

  function handleReset() {
    if (isConverting || isDownloading || !canResetQueue(rows)) {
      return;
    }

    setRows([]);
    setIsDragActive(false);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    setMessage("HEIC 또는 HEIF 파일을 추가해 주세요.");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            HEIC
          </div>
          <h1>HEIC -&gt; JPG 변환기</h1>
        </div>
        <div className="privacy-note">
          <ShieldCheck size={22} aria-hidden="true" />
          <span>브라우저에서 처리되어 파일이 서버로 업로드되지 않습니다</span>
        </div>
      </header>

      <section className="workspace" aria-label="HEIC JPG 변환 작업 영역">
        <input
          ref={inputRef}
          type="file"
          accept=".heic,.heif,image/heic,image/heif"
          multiple
          hidden
          onChange={handleInputChange}
        />
        <button
          className={`upload-zone ${isDragActive ? "is-drag-active" : ""}`}
          type="button"
          aria-label="HEIC 파일 선택"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={openFilePicker}
        >
          <UploadCloud className="upload-icon" size={76} strokeWidth={1.7} aria-hidden="true" />
          <span className="upload-title">HEIC 파일을 여기에 놓으세요</span>
          <span className="upload-subtitle">여러 파일을 한 번에 JPG로 변환합니다</span>
          <span className="upload-divider">또는</span>
          <span className="file-button">
            <FolderOpen size={22} aria-hidden="true" />
            파일 선택
          </span>
          <span className="upload-support">.heic 또는 .heif 파일 지원</span>
        </button>

        <section className="queue-panel" aria-label="선택한 파일">
          <div className="queue-header">
            <h2>선택한 파일 ({summary.total})</h2>
            <span>
              완료: {summary.completed} / {summary.total} 파일
              {summary.failed > 0 ? `, 실패: ${summary.failed}개` : ""}
            </span>
          </div>

          <div className="queue-table" role="table" aria-label="변환 대기열">
            <div className="queue-table-head" role="row">
              <span role="columnheader">파일 이름</span>
              <span role="columnheader">크기</span>
              <span role="columnheader">상태</span>
              <span role="columnheader">작업</span>
            </div>

            {rows.length === 0 ? (
              <div className="empty-state">
                <FileImage size={38} strokeWidth={1.6} aria-hidden="true" />
                <p>아직 선택한 파일이 없습니다.</p>
              </div>
            ) : (
              rows.map((row) => (
                <QueueRowView
                  key={row.id}
                  row={row}
                  disabled={isConverting && row.status === "converting"}
                  onRemove={() => setRows((currentRows) => removeRow(currentRows, row.id))}
                />
              ))
            )}
          </div>
        </section>
      </section>

      <section className="action-bar" aria-label="변환 작업">
        <div>
          <strong>
            총 {summary.total}개 파일
            {summary.total > 0 ? ` (${formatFileSize(summary.totalBytes)})` : ""}
          </strong>
          <p aria-live="polite" aria-atomic="true">
            {message}
          </p>
        </div>
        <div className="actions">
          <button
            className="primary-action"
            type="button"
            disabled={isConverting || !canStartConversion(rows)}
            onClick={handleConvert}
          >
            {isConverting ? <Loader2 className="spin" size={22} /> : <Play size={22} />}
            변환 시작
          </button>
          <button
            className="success-action"
            type="button"
            disabled={isDownloading || !canDownloadZip(rows)}
            onClick={handleDownloadZip}
          >
            <Download size={22} />
            ZIP 다운로드 ({summary.completed})
          </button>
          <button
            className="reset-action"
            type="button"
            aria-label="목록 초기화"
            disabled={isConverting || isDownloading || !canResetQueue(rows)}
            onClick={handleReset}
          >
            <RotateCcw size={22} />
            초기화
          </button>
        </div>
      </section>
    </main>
  );
}

interface QueueRowViewProps {
  row: QueueRow;
  disabled: boolean;
  onRemove: () => void;
}

function QueueRowView({ row, disabled, onRemove }: QueueRowViewProps) {
  const isComplete = row.status === "complete";
  const isConverting = row.status === "converting";
  const isError = row.status === "error";

  return (
    <div className="queue-row" role="row">
      <div className="file-cell" role="cell">
        <FileImage size={28} strokeWidth={1.6} aria-hidden="true" />
        <span>{row.fileName}</span>
      </div>
      <span role="cell">{formatFileSize(row.size)}</span>
      <div className="status-cell" role="cell">
        <span className={`status-label status-${row.status}`}>
          {isComplete && <CheckCircle2 size={19} aria-hidden="true" />}
          {isConverting && <Loader2 className="spin" size={19} aria-hidden="true" />}
          {isError && <AlertCircle size={19} aria-hidden="true" />}
          {STATUS_LABELS[row.status]}
        </span>
        {isComplete && <span className="output-name">{row.outputName}</span>}
        {isError && <span className="error-text">{row.errorMessage}</span>}
        {(isConverting || row.status === "waiting") && (
          <span className="progress-track" aria-hidden="true">
            <span style={{ width: `${row.progress}%` }} />
          </span>
        )}
      </div>
      <button
        className="icon-button"
        type="button"
        disabled={disabled}
        aria-label={`${row.fileName} 제거`}
        onClick={onRemove}
      >
        <Trash2 size={19} aria-hidden="true" />
      </button>
    </div>
  );
}

export default App;
