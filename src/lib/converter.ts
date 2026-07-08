import type { ConvertedImage } from "../types";
import { getConversionErrorMessage } from "./conversionError";
import { toJpgName } from "./files";

export { getConversionErrorMessage } from "./conversionError";

export type HeicDecoder = (options: {
  blob: Blob;
  toType: string;
  quality: number;
}) => Promise<Blob | Blob[]>;

export interface HeicConversionOptions {
  primaryDecoder?: HeicDecoder;
  fallbackDecoder?: HeicDecoder;
  quality?: number;
}

interface ResolvedConversionOptions {
  primaryDecoder: HeicDecoder;
  fallbackDecoder?: HeicDecoder;
  quality: number;
}

export async function convertHeicToJpg(
  file: File,
  decoderOrOptions?: HeicDecoder | HeicConversionOptions
): Promise<ConvertedImage> {
  const { primaryDecoder, fallbackDecoder, quality } = resolveConversionOptions(decoderOrOptions);
  const request = {
    blob: file,
    toType: "image/jpeg",
    quality
  };
  let decoded: Blob | Blob[];

  try {
    decoded = await primaryDecoder(request);
  } catch (primaryError) {
    if (!fallbackDecoder) {
      throw toConversionError(primaryError);
    }

    try {
      decoded = await fallbackDecoder(request);
    } catch (fallbackError) {
      throw new Error(
        `HEIC 변환에 실패했습니다. 1차 오류: ${getConversionErrorMessage(
          primaryError
        )} / 2차 오류: ${getConversionErrorMessage(fallbackError)}`
      );
    }
  }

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

async function fallbackHeicDecoder({
  blob,
  toType,
  quality
}: Parameters<HeicDecoder>[0]): Promise<Blob> {
  const { heicTo } = await import("heic-to");
  return heicTo({
    blob,
    type: toType as `image/${string}`,
    quality
  });
}

function resolveConversionOptions(
  decoderOrOptions?: HeicDecoder | HeicConversionOptions
): ResolvedConversionOptions {
  if (typeof decoderOrOptions === "function") {
    return {
      primaryDecoder: decoderOrOptions,
      fallbackDecoder: undefined,
      quality: 0.92
    };
  }

  return {
    primaryDecoder: decoderOrOptions?.primaryDecoder ?? defaultHeicDecoder,
    fallbackDecoder: decoderOrOptions?.fallbackDecoder ?? fallbackHeicDecoder,
    quality: decoderOrOptions?.quality ?? 0.92
  };
}

function toConversionError(error: unknown): Error {
  return error instanceof Error ? error : new Error(getConversionErrorMessage(error));
}

