import type { ConvertedImage } from "../types";
import { toJpgName } from "./files";

export type HeicDecoder = (options: {
  blob: Blob;
  toType: string;
  quality: number;
}) => Promise<Blob | Blob[]>;

export async function convertHeicToJpg(
  file: File,
  decoder: HeicDecoder = defaultHeicDecoder
): Promise<ConvertedImage> {
  const decoded = await decoder({
    blob: file,
    toType: "image/jpeg",
    quality: 0.92
  });
  const blob = normalizeDecodedBlob(decoded);

  return {
    outputName: toJpgName(file.name),
    blob
  };
}

function normalizeDecodedBlob(decoded: Blob | Blob[]): Blob {
  const blob = Array.isArray(decoded) ? decoded[0] : decoded;

  if (!(blob instanceof Blob)) {
    throw new Error("HEIC 디코더가 유효한 JPG 데이터를 반환하지 않았습니다.");
  }

  return blob;
}

async function defaultHeicDecoder(options: Parameters<HeicDecoder>[0]): Promise<Blob | Blob[]> {
  const { default: heic2any } = await import("heic2any");
  return heic2any(options);
}
