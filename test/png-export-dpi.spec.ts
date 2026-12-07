import { Buffer } from "node:buffer";
import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderPngExport } from "../packages/app/src/ui/export-commands.js";
import {
  dpiToPixelsPerMeter,
  injectPngDpiChunk
} from "../packages/app/src/ui/png-dpi-metadata.js";
import { renderTikzToSvg } from "../packages/core/src/render/index.js";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function buildChunk(type: string, data: Uint8Array): Uint8Array<ArrayBuffer> {
  const typeBytes = new Uint8Array(4);
  for (let i = 0; i < 4; i++) {
    typeBytes[i] = type.charCodeAt(i);
  }
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  chunk.set(typeBytes, 4);
  chunk.set(data, 8);
  const crcInput = new Uint8Array(4 + data.length);
  crcInput.set(typeBytes, 0);
  crcInput.set(data, 4);
  view.setUint32(8 + data.length, crc32(crcInput), false);
  return chunk;
}

function buildMinimalPng(width = 1, height = 1): Uint8Array<ArrayBuffer> {
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, width, false);
  view.setUint32(4, height, false);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const ihdrChunk = buildChunk("IHDR", ihdr);

  // Each RGBA scanline starts with a filter byte of zero.
  const scanlines = Buffer.alloc(height * (1 + width * 4));
  scanlines.set([255, 0, 0, 255], 1);
  const idat = deflateSync(scanlines);
  const idatChunk = buildChunk("IDAT", new Uint8Array(idat));

  const iendChunk = buildChunk("IEND", new Uint8Array(0));

  const signature = Uint8Array.from(PNG_SIGNATURE);
  const result = new Uint8Array(signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length);
  let offset = 0;
  result.set(signature, offset); offset += signature.length;
  result.set(ihdrChunk, offset); offset += ihdrChunk.length;
  result.set(idatChunk, offset); offset += idatChunk.length;
  result.set(iendChunk, offset);
  return result;
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let text = "";
  for (let i = 0; i < length; i++) {
    text += String.fromCharCode(bytes[offset + i]);
  }
  return text;
}

type ParsedChunk = { type: string; dataOffset: number; dataLength: number; crcOffset: number };

function parseChunks(png: Uint8Array): ParsedChunk[] {
  const chunks: ParsedChunk[] = [];
  let offset = 8;
  while (offset + 12 <= png.length) {
    const length = readUint32(png, offset);
    const type = readAscii(png, offset + 4, 4);
    chunks.push({ type, dataOffset: offset + 8, dataLength: length, crcOffset: offset + 8 + length });
    if (type === "IEND") {
      break;
    }
    offset += 8 + length + 4;
  }
  return chunks;
}

function readPhys(png: Uint8Array): { ppmX: number; ppmY: number; unit: number } {
  const phys = parseChunks(png).find((chunk) => chunk.type === "pHYs");
  expect(phys).toBeDefined();
  return {
    ppmX: readUint32(png, phys!.dataOffset),
    ppmY: readUint32(png, phys!.dataOffset + 4),
    unit: png[phys!.dataOffset + 8]
  };
}

describe("dpiToPixelsPerMeter", () => {
  it.each([
    [96, 3780],
    [300, 11811],
    [600, 23622],
    [1200, 47244]
  ])("maps %i DPI to %i pixels per metre", (dpi, expected) => {
    expect(dpiToPixelsPerMeter(dpi)).toBe(expected);
  });
});

describe("injectPngDpiChunk", () => {
  it.each([96, 300, 600, 1200])("writes a valid pHYs chunk at %i DPI", (dpi) => {
    const injected = injectPngDpiChunk(buildMinimalPng(), dpi);
    const phys = readPhys(injected);

    expect(phys.unit).toBe(1);
    expect(phys.ppmX).toBe(dpiToPixelsPerMeter(dpi));
    expect(phys.ppmY).toBe(dpiToPixelsPerMeter(dpi));

    // Check the CRC of the type and payload against zlib.
    const physChunk = parseChunks(injected).find((chunk) => chunk.type === "pHYs")!;
    expect(physChunk.dataLength).toBe(9);
    const crcInput = injected.subarray(physChunk.dataOffset - 4, physChunk.dataOffset + physChunk.dataLength);
    expect(readUint32(injected, physChunk.crcOffset)).toBe(crc32(crcInput));
  });

  it("keeps pixel data and image chunks unchanged", () => {
    const source = buildMinimalPng();
    const injected = injectPngDpiChunk(source, 600);
    const chunks = parseChunks(injected);

    expect(chunks.map((chunk) => chunk.type)).toEqual(["IHDR", "pHYs", "IDAT", "IEND"]);
    const physOffset = chunks[1].dataOffset - 8;
    expect(injected.subarray(0, physOffset)).toEqual(source.subarray(0, physOffset));
    expect(injected.subarray(physOffset + 21)).toEqual(source.subarray(physOffset));
  });

  it("replaces an existing pHYs chunk instead of duplicating it", () => {
    const source = injectPngDpiChunk(buildMinimalPng(), 96);
    const injected = injectPngDpiChunk(source, 1200);
    const physChunks = parseChunks(injected).filter((chunk) => chunk.type === "pHYs");

    expect(physChunks).toHaveLength(1);
    expect(readPhys(injected).ppmX).toBe(dpiToPixelsPerMeter(1200));
  });

  it("returns malformed input unchanged", () => {
    const notPng = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(injectPngDpiChunk(notPng, 300)).toBe(notPng);
  });

  it("leaves a pHYs chunk with the wrong length and its neighbours untouched", () => {
    const source = buildMinimalPng();
    const png = new Uint8Array(Buffer.concat([
      source.subarray(0, 33),
      buildChunk("pHYs", new Uint8Array(8)),
      source.subarray(33)
    ]));
    expect(injectPngDpiChunk(png, 300)).toBe(png);
  });

  it.each([33, 46, 58, -1])("leaves a PNG sliced at byte %i unchanged", (end) => {
    const png = injectPngDpiChunk(buildMinimalPng(), 96).slice(0, end);
    expect(injectPngDpiChunk(png, 300)).toBe(png);
  });

  it.each([0, NaN, Infinity, 1e9])("leaves PNG metadata alone for unusable DPI %s", (dpi) => {
    const png = buildMinimalPng();
    expect(injectPngDpiChunk(png, dpi)).toBe(png);
  });
});

describe("physical size consistency", () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it.each([96, 300, 600, 1200])("exports a consistent physical size at %i DPI", async (dpi) => {
    const { svg } = renderTikzToSvg(String.raw`\begin{tikzpicture}\draw (0,0) rectangle (4,3);\end{tikzpicture}`);
    let surfaceWhileReading: number[] = [];
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({ clearRect() {}, drawImage() {} }),
      toBlob(callback: (blob: Blob) => void) {
        const blob = new Blob([buildMinimalPng(canvas.width, canvas.height)], { type: "image/png" });
        vi.spyOn(blob, "arrayBuffer").mockImplementation(() => {
          surfaceWhileReading = [canvas.width, canvas.height];
          return Blob.prototype.arrayBuffer.call(blob);
        });
        callback(blob);
      }
    };
    vi.stubGlobal("document", { createElement: () => canvas });
    vi.stubGlobal("Image", class {
      onload: (() => void) | null = null;
      set src(_value: string) { queueMicrotask(() => this.onload?.()); }
    });

    const result = await renderPngExport(svg, { dpi });
    const png = new Uint8Array(await result.blob.arrayBuffer());
    const { ppmX, ppmY, unit } = readPhys(png);
    expect(unit).toBe(1);
    expect(ppmX).toBe(dpiToPixelsPerMeter(dpi));
    expect(ppmY).toBe(ppmX);
    for (const [pixels, points] of [
      [readUint32(png, 16), svg.viewBox.width],
      [readUint32(png, 20), svg.viewBox.height]
    ]) {
      const physicalInches = pixels / (ppmX * 0.0254);
      const targetInches = points / 72;
      // Pixel ceiling and integer pixels-per-metre each contribute rounding.
      const maxErrorInches = (1 + targetInches * 0.0127) / (ppmX * 0.0254);
      expect(Math.abs(physicalInches - targetInches)).toBeLessThanOrEqual(maxErrorInches);
    }
    expect(surfaceWhileReading).toEqual([0, 0]);
  });
});

describe("verification fixtures", () => {
  it("writes per-DPI PNGs for external metadata inspection", () => {
    const dir = "artifacts/png-dpi-verification";
    mkdirSync(dir, { recursive: true });
    for (const dpi of [96, 300, 600, 1200]) {
      const png = injectPngDpiChunk(buildMinimalPng(), dpi);
      writeFileSync(`${dir}/export-${dpi}dpi.png`, Buffer.from(png));
    }
  });
});
