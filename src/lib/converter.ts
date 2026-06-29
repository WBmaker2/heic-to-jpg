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
  const blob = Array.isArray(decoded) ? decoded[0] : decoded;

  return {
    outputName: toJpgName(file.name),
    blob
  };
}

async function defaultHeicDecoder(options: Parameters<HeicDecoder>[0]): Promise<Blob | Blob[]> {
  const { default: heic2any } = await import("heic2any");
  return heic2any(options);
}
