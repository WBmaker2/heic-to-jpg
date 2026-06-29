import JSZip from "jszip";
import type { QueueRow } from "../types";

export async function createZipFromRows(rows: QueueRow[]): Promise<Blob> {
  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const row of rows) {
    if (row.status !== "complete" || !row.outputBlob) {
      continue;
    }

    zip.file(uniqueName(row.outputName, usedNames), await row.outputBlob.arrayBuffer());
  }

  return zip.generateAsync({
    type: "blob",
    mimeType: "application/zip"
  });
}

function uniqueName(fileName: string, usedNames: Set<string>): string {
  if (!usedNames.has(fileName)) {
    usedNames.add(fileName);
    return fileName;
  }

  const dotIndex = fileName.lastIndexOf(".");
  const base = dotIndex > -1 ? fileName.slice(0, dotIndex) : fileName;
  const extension = dotIndex > -1 ? fileName.slice(dotIndex) : "";
  let index = 2;
  let candidate = `${base} (${index})${extension}`;

  while (usedNames.has(candidate)) {
    index += 1;
    candidate = `${base} (${index})${extension}`;
  }

  usedNames.add(candidate);
  return candidate;
}
