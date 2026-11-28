import { brotliDecompressSync } from 'node:zlib';

const WOFF2_HEADER_BYTES = 48;
const TAG_INDEX_CUSTOM = 63;
const TAG_INDEX_CMAP = 0;
const TAG_INDEX_GLYF = 10;
const TAG_INDEX_LOCA = 11;
const TRANSFORM_SHIFT = 6;
const UINT_BASE128_MAX_BYTES = 5;

function readUIntBase128(bytes, start) {
  let value = 0;
  for (let i = 0; i < UINT_BASE128_MAX_BYTES; i += 1) {
    const byte = bytes[start + i];
    if (byte === undefined) throw new Error('WOFF2 table directory ends inside a UIntBase128');
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) return { value, next: start + i + 1 };
  }
  throw new Error('WOFF2 UIntBase128 is longer than 5 bytes');
}

function extractCmap(buffer) {
  if (buffer.length < WOFF2_HEADER_BYTES || buffer.toString('latin1', 0, 4) !== 'wOF2') {
    throw new Error('not a WOFF2 file');
  }
  const numTables = buffer.readUInt16BE(12);
  const compressedSize = buffer.readUInt32BE(20);
  let position = WOFF2_HEADER_BYTES;
  let streamOffset = 0;
  let cmap = null;
  for (let i = 0; i < numTables; i += 1) {
    const flags = buffer[position];
    position += 1;
    const tagIndex = flags & 0x3f;
    const transformVersion = flags >> TRANSFORM_SHIFT;
    if (tagIndex === TAG_INDEX_CUSTOM) position += 4;
    const original = readUIntBase128(buffer, position);
    position = original.next;
    const isGlyphTable = tagIndex === TAG_INDEX_GLYF || tagIndex === TAG_INDEX_LOCA;
    const transformed = isGlyphTable ? transformVersion === 0 : transformVersion !== 0;
    let storedLength = original.value;
    if (transformed) {
      const transform = readUIntBase128(buffer, position);
      position = transform.next;
      storedLength = transform.value;
    }
    if (tagIndex === TAG_INDEX_CMAP) cmap = { offset: streamOffset, length: storedLength };
    streamOffset += storedLength;
  }
  if (!cmap) throw new Error('WOFF2 font has no cmap table');
  const stream = brotliDecompressSync(buffer.subarray(position, position + compressedSize));
  return stream.subarray(cmap.offset, cmap.offset + cmap.length);
}

function addFormat4(cmap, start, codePoints) {
  const segmentCount = cmap.readUInt16BE(start + 6) / 2;
  const endCodes = start + 14;
  const startCodes = endCodes + 2 * segmentCount + 2;
  const deltas = startCodes + 2 * segmentCount;
  const rangeOffsets = deltas + 2 * segmentCount;
  for (let i = 0; i < segmentCount; i += 1) {
    const first = cmap.readUInt16BE(startCodes + 2 * i);
    const last = cmap.readUInt16BE(endCodes + 2 * i);
    const delta = cmap.readUInt16BE(deltas + 2 * i);
    const rangeOffset = cmap.readUInt16BE(rangeOffsets + 2 * i);
    for (let code = first; code <= last && code !== 0xffff; code += 1) {
      let glyph;
      if (rangeOffset === 0) glyph = (code + delta) & 0xffff;
      else {
        glyph = cmap.readUInt16BE(rangeOffsets + 2 * i + rangeOffset + 2 * (code - first));
        if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
      }
      if (glyph !== 0) codePoints.add(code);
    }
  }
}

function addFormat12(cmap, start, codePoints) {
  const groups = cmap.readUInt32BE(start + 12);
  for (let i = 0; i < groups; i += 1) {
    const at = start + 16 + 12 * i;
    const first = cmap.readUInt32BE(at);
    const last = cmap.readUInt32BE(at + 4);
    const firstGlyph = cmap.readUInt32BE(at + 8);
    for (let code = first; code <= last; code += 1) {
      if (firstGlyph + (code - first) !== 0) codePoints.add(code);
    }
  }
}

export function woff2CodePoints(buffer) {
  const cmap = extractCmap(buffer);
  const codePoints = new Set();
  const subtables = cmap.readUInt16BE(2);
  for (let i = 0; i < subtables; i += 1) {
    const platform = cmap.readUInt16BE(4 + 8 * i);
    const encoding = cmap.readUInt16BE(6 + 8 * i);
    const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (!unicode) continue;
    const start = cmap.readUInt32BE(8 + 8 * i);
    const format = cmap.readUInt16BE(start);
    if (format === 4) addFormat4(cmap, start, codePoints);
    else if (format === 12) addFormat12(cmap, start, codePoints);
  }
  return codePoints;
}
