import { describe, expect, it } from "vitest";
import { fileKey, formatFileSize, isHeicLikeFile, toJpgName } from "./files";

function makeFile(name: string, size: number, lastModified = 1000): File {
  return new File([new Uint8Array(size)], name, { lastModified });
}

describe("file helpers", () => {
  it("accepts HEIC and HEIF files case-insensitively", () => {
    expect(isHeicLikeFile(makeFile("IMG_0001.heic", 1))).toBe(true);
    expect(isHeicLikeFile(makeFile("IMG_0002.HEIC", 1))).toBe(true);
    expect(isHeicLikeFile(makeFile("IMG_0003.heif", 1))).toBe(true);
    expect(isHeicLikeFile(makeFile("IMG_0004.HEIF", 1))).toBe(true);
  });

  it("rejects unsupported and extensionless files", () => {
    expect(isHeicLikeFile(makeFile("photo.jpg", 1))).toBe(false);
    expect(isHeicLikeFile(makeFile("photo.png", 1))).toBe(false);
    expect(isHeicLikeFile(makeFile("photo", 1))).toBe(false);
  });

  it("builds duplicate keys from name, size, and lastModified", () => {
    const file = makeFile("IMG_0001.heic", 1234, 5678);

    expect(fileKey(file)).toBe("IMG_0001.heic::1234::5678");
  });

  it("turns HEIC and HEIF names into JPG names", () => {
    expect(toJpgName("IMG_0001.heic")).toBe("IMG_0001.jpg");
    expect(toJpgName("IMG_0002.HEIF")).toBe("IMG_0002.jpg");
    expect(toJpgName("archive.photo.heic")).toBe("archive.photo.jpg");
  });

  it("formats file sizes as KB or MB", () => {
    expect(formatFileSize(500)).toBe("500 B");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(2.3 * 1024 * 1024)).toBe("2.3 MB");
  });
});
