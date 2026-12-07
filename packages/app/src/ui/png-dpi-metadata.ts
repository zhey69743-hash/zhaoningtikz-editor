// PNG pHYs chunk injection: writes the physical resolution (pixels per metre) so
// that consumers such as Word honour the selected export DPI instead of falling
// back to the 96 DPI default for PNGs without a pHYs chunk.

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

const CRC32_TABLE = buildCrc32Table();

function buildCrc32Table(): Uint32Array {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function dpiToPixelsPerMeter(dpi: number): number {
  // 1 inch = 0.0254 m, so pixels per metre = dpi / 0.0254. Rounded to the
  // nearest integer; PNG consumers convert this back to approximately the DPI.
  return Math.max(1, Math.round(dpi / 0.0254));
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

function buildPhysChunk(pixelsPerMeterX: number, pixelsPerMeterY: number): Uint8Array {
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9, false); // data length
  chunk[4] = 0x70; // 'p'
  chunk[5] = 0x48; // 'H'
  chunk[6] = 0x59; // 'Y'
  chunk[7] = 0x73; // 's'
  view.setUint32(8, pixelsPerMeterX, false);
  view.setUint32(12, pixelsPerMeterY, false);
  chunk[16] = 1; // unit specifier: metre
  view.setUint32(17, crc32(chunk.subarray(4, 17)), false); // crc over type + data
  return chunk;
}

/**
 * Inserts (or replaces) a PNG `pHYs` chunk carrying the physical resolution for
 * the given DPI. Checks chunk boundaries and placement before changing bytes.
 * The canvas encoder supplies the image data and its original checksums.
 */
export function injectPngDpiChunk(pngBytes: Uint8Array<ArrayBuffer>, dpi: number): Uint8Array<ArrayBuffer> {
  const firstChunkOffset = PNG_SIGNATURE.length;
  const ihdrEnd = firstChunkOffset + 12 + 13;
  if (pngBytes.length < ihdrEnd) {
    return pngBytes;
  }
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (pngBytes[i] !== PNG_SIGNATURE[i]) {
      return pngBytes;
    }
  }
  if (readAscii(pngBytes, firstChunkOffset + 4, 4) !== "IHDR" ||
      readUint32(pngBytes, firstChunkOffset) !== 13) {
    return pngBytes;
  }

  const pixelsPerMeter = dpiToPixelsPerMeter(dpi);
  if (!Number.isFinite(dpi) || dpi <= 0 || pixelsPerMeter > 0xffffffff) {
    return pngBytes;
  }

  let offset = ihdrEnd;
  let physOffset = -1;
  let sawIdat = false;
  let complete = false;
  while (offset + 12 <= pngBytes.length) {
    const length = readUint32(pngBytes, offset);
    const nextOffset = offset + 12 + length;
    if (length > 0x7fffffff || nextOffset > pngBytes.length) {
      return pngBytes;
    }
    const type = readAscii(pngBytes, offset + 4, 4);
    if (type === "IHDR") {
      return pngBytes;
    } else if (type === "pHYs") {
      if (length !== 9 || sawIdat || physOffset >= 0) {
        return pngBytes;
      }
      physOffset = offset;
    } else if (type === "IDAT") {
      sawIdat = true;
    } else if (type === "IEND") {
      complete = sawIdat && length === 0 && nextOffset === pngBytes.length;
      break;
    }
    offset = nextOffset;
  }
  if (!complete) {
    return pngBytes;
  }

  const physChunk = buildPhysChunk(pixelsPerMeter, pixelsPerMeter);
  if (physOffset >= 0) {
    const result = pngBytes.slice();
    result.set(physChunk, physOffset);
    return result;
  }

  const result = new Uint8Array(pngBytes.length + physChunk.length);
  result.set(pngBytes.subarray(0, ihdrEnd), 0);
  result.set(physChunk, ihdrEnd);
  result.set(pngBytes.subarray(ihdrEnd), ihdrEnd + physChunk.length);
  return result;
}
