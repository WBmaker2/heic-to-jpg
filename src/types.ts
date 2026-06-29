export type QueueStatus = "waiting" | "converting" | "complete" | "error";

export interface QueueRow {
  id: string;
  key: string;
  file: File;
  fileName: string;
  outputName: string;
  size: number;
  status: QueueStatus;
  progress: number;
  outputBlob?: Blob;
  errorMessage?: string;
}

export interface ConvertedImage {
  outputName: string;
  blob: Blob;
}

export interface QueueSummary {
  total: number;
  completed: number;
  failed: number;
  converting: number;
  waiting: number;
  totalBytes: number;
}
