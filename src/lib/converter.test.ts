import { describe, expect, it } from "vitest";
import {
  convertHeicToJpg,
  getConversionErrorMessage,
  type HeicDecoder
} from "./converter";

function makeFile(name: string): File {
  return new File([new Uint8Array([1, 2, 3])], name, {
    type: "image/heic",
    lastModified: 1000
  });
}

describe("converter", () => {
  it("calls the decoder with JPEG output options", async () => {
    const jpgBlob = new Blob(["jpg"], { type: "image/jpeg" });
    const calls: Parameters<HeicDecoder>[0][] = [];
    const decoder: HeicDecoder = async (options) => {
      calls.push(options);
      return jpgBlob;
    };
    const file = makeFile("IMG_0001.heic");

    const result = await convertHeicToJpg(file, decoder);

    expect(calls).toEqual([
      {
        blob: file,
        toType: "image/jpeg",
        quality: 0.92
      }
    ]);
    expect(result).toEqual({
      outputName: "IMG_0001.jpg",
      blob: jpgBlob
    });
  });

  it("uses the first blob when the decoder returns multiple blobs", async () => {
    const first = new Blob(["first"], { type: "image/jpeg" });
    const second = new Blob(["second"], { type: "image/jpeg" });
    const decoder: HeicDecoder = async () => [first, second];

    const result = await convertHeicToJpg(makeFile("IMG_0002.HEIF"), decoder);

    expect(result.outputName).toBe("IMG_0002.jpg");
    expect(result.blob).toBe(first);
  });

  it("rejects empty decoder result arrays", async () => {
    const decoder: HeicDecoder = async () => [];

    await expect(convertHeicToJpg(makeFile("empty.heic"), decoder)).rejects.toThrow(
      "HEIC 디코더가 유효한 JPG 데이터를 반환하지 않았습니다."
    );
  });

  it("rejects non-blob decoder results", async () => {
    const decoder: HeicDecoder = async () => "not a blob" as unknown as Blob;

    await expect(convertHeicToJpg(makeFile("invalid.heic"), decoder)).rejects.toThrow(
      "HEIC 디코더가 유효한 JPG 데이터를 반환하지 않았습니다."
    );
  });

  it("surfaces decoder failures", async () => {
    const decoder: HeicDecoder = async () => {
      throw new Error("decode failed");
    };

    await expect(convertHeicToJpg(makeFile("broken.heic"), decoder)).rejects.toThrow(
      "decode failed"
    );
  });

  it("tries the fallback decoder when the primary decoder fails", async () => {
    const jpgBlob = new Blob(["fallback jpg"], { type: "image/jpeg" });
    const file = makeFile("IMG_0003.heic");
    const fallbackCalls: Parameters<HeicDecoder>[0][] = [];
    const primaryDecoder: HeicDecoder = async () => {
      throw "ERR_LIBHEIF: primary decoder failed";
    };
    const fallbackDecoder: HeicDecoder = async (options) => {
      fallbackCalls.push(options);
      return jpgBlob;
    };

    const result = await convertHeicToJpg(file, {
      primaryDecoder,
      fallbackDecoder
    });

    expect(result).toEqual({
      outputName: "IMG_0003.jpg",
      blob: jpgBlob
    });
    expect(fallbackCalls).toEqual([
      {
        blob: file,
        toType: "image/jpeg",
        quality: 0.92
      }
    ]);
  });

  it("includes both decoder errors when fallback conversion also fails", async () => {
    const primaryDecoder: HeicDecoder = async () => {
      throw "ERR_LIBHEIF: primary decoder failed";
    };
    const fallbackDecoder: HeicDecoder = async () => {
      throw new Error("fallback decoder failed");
    };

    await expect(
      convertHeicToJpg(makeFile("broken.heic"), {
        primaryDecoder,
        fallbackDecoder
      })
    ).rejects.toThrow(
      "HEIC 변환에 실패했습니다. 1차 오류: ERR_LIBHEIF: primary decoder failed / 2차 오류: fallback decoder failed"
    );
  });

  it("formats non-Error decoder failures for display", () => {
    expect(getConversionErrorMessage("ERR_LIBHEIF: format not supported")).toBe(
      "ERR_LIBHEIF: format not supported"
    );
    expect(getConversionErrorMessage({ errorMsg: "worker failed" })).toBe("worker failed");
  });
});
