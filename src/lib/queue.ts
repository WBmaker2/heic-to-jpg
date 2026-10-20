import type { ConvertedImage, QueueRow, QueueSummary, QueueStatus } from "../types";
import { fileKey, isHeicLikeFile, toJpgName } from "./files";

export interface CreateRowsResult {
  rows: QueueRow[];
  rejected: File[];
  duplicates: File[];
}

export function createRowsFromFiles(
  files: File[],
  existingRows: QueueRow[] = []
): CreateRowsResult {
  const seenKeys = new Set(existingRows.map((row) => row.key));
  const rows: QueueRow[] = [];
  const rejected: File[] = [];
  const duplicates: File[] = [];

  for (const file of files) {
    if (!isHeicLikeFile(file)) {
      rejected.push(file);
      continue;
    }

    const key = fileKey(file);
    if (seenKeys.has(key)) {
      duplicates.push(file);
      continue;
    }

    seenKeys.add(key);
    rows.push({
      id: key,
      key,
      file,
      fileName: file.name,
      outputName: toJpgName(file.name),
      size: file.size,
      status: "waiting",
      progress: 0
    });
  }

  return { rows, rejected, duplicates };
}

export function setRowConverting(rows: QueueRow[], id: string): QueueRow[] {
  return updateRow(rows, id, {
    status: "converting",
    progress: 35,
    errorMessage: undefined
  });
}

export function setRowComplete(
  rows: QueueRow[],
  id: string,
  converted: ConvertedImage
): QueueRow[] {
  return updateRow(rows, id, {
    status: "complete",
    progress: 100,
    outputName: converted.outputName,
    outputBlob: converted.blob,
    errorMessage: undefined
  });
}

export function setRowError(
  rows: QueueRow[],
  id: string,
  errorMessage: string
): QueueRow[] {
  return updateRow(rows, id, {
    status: "error",
    progress: 0,
    errorMessage
  });
}

export function removeRow(rows: QueueRow[], id: string): QueueRow[] {
  return rows.filter((row) => row.id !== id);
}

export function summarizeRows(rows: QueueRow[]): QueueSummary {
  return rows.reduce<QueueSummary>(
    (summary, row) => {
      summary.total += 1;
      summary.totalBytes += row.size;

      if (row.status === "complete") {
        summary.completed += 1;
      }

      if (row.status === "error") {
        summary.failed += 1;
      }

      if (row.status === "converting") {
        summary.converting += 1;
      }

      if (row.status === "waiting") {
        summary.waiting += 1;
      }

      return summary;
    },
    {
      total: 0,
      completed: 0,
      failed: 0,
      converting: 0,
      waiting: 0,
      totalBytes: 0
    }
  );
}

export function canStartConversion(rows: QueueRow[]): boolean {
  return rows.some((row) => row.status === "waiting" || row.status === "error");
}

export function canDownloadZip(rows: QueueRow[]): boolean {
  return rows.some((row) => row.status === "complete" && row.outputBlob);
}

export function canResetQueue(rows: QueueRow[]): boolean {
  return rows.length > 0;
}

function updateRow(
  rows: QueueRow[],
  id: string,
  patch: Partial<Omit<QueueRow, "id" | "key" | "file" | "fileName" | "size">> & {
    status?: QueueStatus;
  }
): QueueRow[] {
  return rows.map((row) => (row.id === id ? { ...row, ...patch } : row));
}
