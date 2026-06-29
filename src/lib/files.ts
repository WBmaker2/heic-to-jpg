const HEIC_EXTENSION_PATTERN = /\.(heic|heif)$/i;

export function isHeicLikeFile(file: File): boolean {
  return HEIC_EXTENSION_PATTERN.test(file.name);
}

export function fileKey(file: File): string {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

export function toJpgName(fileName: string): string {
  return fileName.replace(HEIC_EXTENSION_PATTERN, ".jpg");
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${formatOneDecimal(bytes / 1024)} KB`;
  }

  return `${formatOneDecimal(bytes / (1024 * 1024))} MB`;
}

function formatOneDecimal(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}
