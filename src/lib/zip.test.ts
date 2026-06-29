import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { createRowsFromFiles, setRowComplete, setRowError } from "./queue";
import { createZipFromRows } from "./zip";

function makeFile(name: string, size: number, lastModified = 1000): File {
  return new File([new Uint8Array(size)], name, { lastModified });
}

async function readZipNames(blob: Blob): Promise<string[]> {
  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  return Object.keys(zip.files).sort();
}

describe("zip helper", () => {
  it("creates a ZIP from complete rows only", async () => {
    const rows = createRowsFromFiles([
      makeFile("IMG_0001.heic", 2000),
      makeFile("IMG_0002.heic", 3000),
      makeFile("IMG_0003.heic", 4000)
    ]).rows;
    const withComplete = setRowComplete(rows, rows[0].id, {
      outputName: "IMG_0001.jpg",
      blob: new Blob(["jpg-1"], { type: "image/jpeg" })
    });
    const withError = setRowError(withComplete, rows[1].id, "실패");

    const zipBlob = await createZipFromRows(withError);

    expect(zipBlob.type).toBe("application/zip");
    expect(await readZipNames(zipBlob)).toEqual(["IMG_0001.jpg"]);
  });

  it("makes duplicate output names unique", async () => {
    const rows = createRowsFromFiles([
      makeFile("duplicate.heic", 2000, 1),
      makeFile("duplicate.HEIC", 3000, 2)
    ]).rows;
    const firstComplete = setRowComplete(rows, rows[0].id, {
      outputName: "duplicate.jpg",
      blob: new Blob(["first"], { type: "image/jpeg" })
    });
    const bothComplete = setRowComplete(firstComplete, rows[1].id, {
      outputName: "duplicate.jpg",
      blob: new Blob(["second"], { type: "image/jpeg" })
    });

    const zipBlob = await createZipFromRows(bothComplete);

    expect(await readZipNames(zipBlob)).toEqual([
      "duplicate (2).jpg",
      "duplicate.jpg"
    ]);
  });
});
