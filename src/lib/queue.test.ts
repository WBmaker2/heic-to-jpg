import { describe, expect, it } from "vitest";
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
} from "./queue";

function makeFile(name: string, size: number, lastModified = 1000): File {
  return new File([new Uint8Array(size)], name, { lastModified });
}

describe("queue helpers", () => {
  it("creates waiting rows for valid HEIC and HEIF files", () => {
    const result = createRowsFromFiles([
      makeFile("IMG_0001.heic", 2000),
      makeFile("IMG_0002.heif", 3000)
    ]);

    expect(result.rows).toHaveLength(2);
    expect(result.rows.map((row) => row.status)).toEqual(["waiting", "waiting"]);
    expect(result.rows[0]).toMatchObject({
      id: "IMG_0001.heic::2000::1000",
      fileName: "IMG_0001.heic",
      outputName: "IMG_0001.jpg",
      size: 2000,
      progress: 0
    });
    expect(result.rejected).toEqual([]);
    expect(result.duplicates).toEqual([]);
  });

  it("reports unsupported files and skips them", () => {
    const result = createRowsFromFiles([
      makeFile("IMG_0001.heic", 2000),
      makeFile("notes.txt", 100)
    ]);

    expect(result.rows).toHaveLength(1);
    expect(result.rejected.map((file) => file.name)).toEqual(["notes.txt"]);
  });

  it("reports duplicates from existing rows and the same selection", () => {
    const existing = createRowsFromFiles([makeFile("IMG_0001.heic", 2000)]).rows;
    const result = createRowsFromFiles(
      [
        makeFile("IMG_0001.heic", 2000),
        makeFile("IMG_0002.heic", 3000),
        makeFile("IMG_0002.heic", 3000)
      ],
      existing
    );

    expect(result.rows.map((row) => row.fileName)).toEqual(["IMG_0002.heic"]);
    expect(result.duplicates.map((file) => file.name)).toEqual([
      "IMG_0001.heic",
      "IMG_0002.heic"
    ]);
  });

  it("updates row status for converting, complete, and error states", () => {
    const [row] = createRowsFromFiles([makeFile("IMG_0001.heic", 2000)]).rows;
    const jpgBlob = new Blob(["jpg"], { type: "image/jpeg" });

    const converting = setRowConverting([row], row.id);
    expect(converting[0]).toMatchObject({ status: "converting", progress: 35 });

    const complete = setRowComplete(converting, row.id, {
      blob: jpgBlob,
      outputName: "IMG_0001.jpg"
    });
    expect(complete[0]).toMatchObject({
      status: "complete",
      progress: 100,
      outputName: "IMG_0001.jpg",
      outputBlob: jpgBlob
    });

    const failed = setRowError(complete, row.id, "변환 실패");
    expect(failed[0]).toMatchObject({
      status: "error",
      progress: 0,
      errorMessage: "변환 실패"
    });
  });

  it("summarizes rows and derives action availability", () => {
    const base = createRowsFromFiles([
      makeFile("IMG_0001.heic", 2000),
      makeFile("IMG_0002.heic", 3000),
      makeFile("IMG_0003.heic", 4000)
    ]).rows;
    const withComplete = setRowComplete(base, base[0].id, {
      blob: new Blob(["jpg"], { type: "image/jpeg" }),
      outputName: "IMG_0001.jpg"
    });
    const withError = setRowError(withComplete, base[1].id, "실패");

    expect(summarizeRows(withError)).toEqual({
      total: 3,
      completed: 1,
      failed: 1,
      converting: 0,
      waiting: 1,
      totalBytes: 9000
    });
    expect(canStartConversion(withError)).toBe(true);
    expect(canDownloadZip(withError)).toBe(true);

    const noRetryableRows = setRowConverting(
      setRowComplete(withComplete, base[1].id, {
        blob: new Blob(["jpg"], { type: "image/jpeg" }),
        outputName: "IMG_0002.jpg"
      }),
      base[2].id
    );
    expect(canStartConversion(noRetryableRows)).toBe(false);
  });

  it("removes rows by id", () => {
    const rows = createRowsFromFiles([
      makeFile("IMG_0001.heic", 2000),
      makeFile("IMG_0002.heic", 3000)
    ]).rows;

    expect(removeRow(rows, rows[0].id).map((row) => row.fileName)).toEqual([
      "IMG_0002.heic"
    ]);
  });

  it("allows reset whenever rows exist regardless of status", () => {
    expect(canResetQueue([])).toBe(false);

    const base = createRowsFromFiles([
      makeFile("IMG_0001.heic", 2000),
      makeFile("IMG_0002.heic", 3000)
    ]).rows;
    expect(canResetQueue(base)).toBe(true);

    const withComplete = setRowComplete(base, base[0].id, {
      blob: new Blob(["jpg"], { type: "image/jpeg" }),
      outputName: "IMG_0001.jpg"
    });
    expect(canResetQueue(withComplete)).toBe(true);

    const withError = setRowError(withComplete, base[1].id, "실패");
    expect(canResetQueue(withError)).toBe(true);
  });
});
