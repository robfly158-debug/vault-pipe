import { lzo1xCompress, lzo1xDecompress } from "lzo1x";
import { unzlibSync, zlibSync } from "fflate";
import { ascii, bytesEqual, concat, i32, readI32, readU32, sha1, u32 } from "./bytes";
import { crc32 } from "./crc32";
import { huffmanDecode, huffmanEncode } from "./huffman";
import {
  decodeMessage,
  encodeMessage,
  fieldBytes,
  fieldFixed32,
  fieldI32,
  fieldMessage,
  fieldPackedI32,
  fieldString,
  getI32,
  getString,
  type PBField,
} from "./pb";

export const PLATFORMS = ["PC", "X360", "PS3", "PS4", "PSVita", "Shield", "Switch"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABELS: Record<Platform, string> = {
  PC: "PC",
  X360: "Xbox 360",
  PS3: "PlayStation 3",
  PS4: "PlayStation 4",
  PSVita: "PlayStation Vita",
  Shield: "NVIDIA Shield",
  Switch: "Nintendo Switch",
};

const BLOCK = 0x40000;

export type SaveDoc = {
  platform: Platform;
  fields: PBField[];
  fileName: string;
  shaOk: boolean;
  note: string;
};

function endianOf(platform: Platform): "LE" | "BE" {
  return platform === "X360" || platform === "PS3" ? "BE" : "LE";
}

function schemeOf(platform: Platform): "none" | "lzo" | "zlib" {
  if (platform === "Switch") return "none";
  if (platform === "PC" || platform === "X360") return "lzo";
  return "zlib";
}

function compressOne(data: Uint8Array, scheme: "lzo" | "zlib"): Uint8Array {
  if (scheme === "lzo") return lzo1xCompress(data);
  return zlibSync(data);
}

function decompressOne(data: Uint8Array, size: number, scheme: "lzo" | "zlib"): Uint8Array {
  if (scheme === "lzo") return lzo1xDecompress(data, size);
  const out = unzlibSync(data);
  if (out.length !== size) throw new Error("zlib size mismatch");
  return out;
}

function compressBlocked(data: Uint8Array, scheme: "lzo" | "zlib"): Uint8Array {
  if (data.length <= BLOCK) return compressOne(data, scheme);
  const blocks: Uint8Array[] = [];
  const infos: Array<[number, number]> = [];
  for (let off = 0; off < data.length; off += BLOCK) {
    const chunk = data.subarray(off, Math.min(data.length, off + BLOCK));
    const compressed = compressOne(chunk, scheme);
    blocks.push(compressed);
    infos.push([compressed.length, BLOCK]);
  }
  const parts: Uint8Array[] = [u32(infos.length, "BE")];
  for (const [comp, uncomp] of infos) parts.push(u32(comp, "BE"), u32(uncomp, "BE"));
  parts.push(...blocks);
  return concat(parts);
}

function decompressBlocked(data: Uint8Array, size: number, scheme: "lzo" | "zlib"): Uint8Array {
  if (size <= BLOCK) return decompressOne(data, size, scheme);
  let o = 0;
  const count = readU32(data, o, "BE");
  o += 4;
  const infos: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    infos.push([readU32(data, o, "BE"), readU32(data, o + 4, "BE")]);
    o += 8;
  }
  const out = new Uint8Array(size);
  let written = 0;
  let left = size;
  for (const [compSize, uncompSize] of infos) {
    const take = Math.min(uncompSize, left);
    const plain = decompressOne(data.subarray(o, o + compSize), take, scheme);
    o += compSize;
    out.set(plain, written);
    written += plain.length;
    left -= take;
  }
  if (left !== 0) throw new Error("blocked decompress size leftover");
  return out;
}

function buildInner(proto: Uint8Array, platform: Platform): Uint8Array {
  const endian = endianOf(platform);
  const body = concat([
    ascii("WSG"),
    u32(2, endian),
    u32(crc32(proto), endian),
    i32(proto.length, endian),
    huffmanEncode(proto),
  ]);
  if (schemeOf(platform) === "none") return body;
  return concat([u32(body.length, "BE"), body]);
}

function parseInner(outer: Uint8Array, platform: Platform): Uint8Array {
  const scheme = schemeOf(platform);
  const endian = endianOf(platform);
  let offset = 0;
  const innerSize = scheme === "none" ? outer.length : readU32(outer, 0, "BE");
  if (scheme !== "none") offset = 4;
  const magic = String.fromCharCode(outer[offset]!, outer[offset + 1]!, outer[offset + 2]!);
  if (magic !== "WSG") throw new Error("not a character save (missing WSG)");
  offset += 3;
  const version = readU32(outer, offset, endian);
  if (version !== 2) throw new Error(`unsupported save version ${version}`);
  offset += 4;
  const expectedCrc = readU32(outer, offset, endian);
  offset += 4;
  const uncompressedSize = readI32(outer, offset, endian);
  offset += 4;
  const huffmanSize = innerSize - 15;
  if (huffmanSize < 0 || offset + huffmanSize > outer.length) throw new Error("truncated save body");
  const proto = huffmanDecode(outer.subarray(offset, offset + huffmanSize), uncompressedSize);
  if (crc32(proto) !== expectedCrc) throw new Error("CRC mismatch");
  return proto;
}

async function unwrap(
  file: Uint8Array,
  platform: Platform,
  ignoreSha: boolean,
): Promise<{ outer: Uint8Array; shaOk: boolean }> {
  if (schemeOf(platform) === "none") return { outer: file, shaOk: true };
  if (file.length < 24) throw new Error("file is too small to be a save");
  const payload = file.subarray(20);
  const shaOk = bytesEqual(file.subarray(0, 20), await sha1(payload));
  if (!shaOk && !ignoreSha) throw new Error("SHA1 mismatch");
  const size = readU32(payload, 0, "BE");
  return { outer: decompressBlocked(payload.subarray(4), size, schemeOf(platform) as "lzo" | "zlib"), shaOk };
}

export async function readSave(
  file: Uint8Array,
  platform: Platform,
  ignoreSha = false,
): Promise<{ fields: PBField[]; shaOk: boolean }> {
  const { outer, shaOk } = await unwrap(file, platform, ignoreSha);
  return { fields: decodeMessage(parseInner(outer, platform)), shaOk };
}

export async function detectSave(file: Uint8Array): Promise<{
  fields: PBField[];
  platform: Platform;
  shaOk: boolean;
  note: string;
}> {
  const errors: string[] = [];
  for (const platform of PLATFORMS) {
    try {
      const opened = await readSave(file, platform, false);
      return {
        ...opened,
        platform,
        note:
          platform === "PS4" || platform === "PSVita" || platform === "Shield"
            ? "Opened as a decrypted console save. PlayStation 4, Vita, and Shield share this layout, so set the platform before you download. A Save Wizard advanced-mode file is JSON, and a raw USB backup still encrypted by the console cannot be opened here."
            : "",
      };
    } catch (error) {
      errors.push(`${platform}: ${error instanceof Error ? error.message : "failed"}`);
    }
  }
  for (const platform of PLATFORMS) {
    if (schemeOf(platform) === "none") continue;
    try {
      const opened = await readSave(file, platform, true);
      return {
        ...opened,
        platform,
        note: "Opened with a checksum mismatch. Confirm the platform before you download.",
      };
    } catch {
      /* next platform */
    }
  }
  throw new Error(errors[0] ?? "Could not read that save.");
}

export async function writeSave(fields: PBField[], platform: Platform): Promise<Uint8Array> {
  const inner = buildInner(encodeMessage(fields), platform);
  const scheme = schemeOf(platform);
  if (scheme === "none") return inner;
  const payload = concat([u32(inner.length, "BE"), compressBlocked(inner, scheme)]);
  return concat([await sha1(payload), payload]);
}

export function createNewSave(classPath: string, name: string): PBField[] {
  const guid = crypto.getRandomValues(new Uint8Array(16));
  const view = new DataView(guid.buffer);
  const guidMsg = [1, 2, 3, 4].map((id, index) => fieldFixed32(id, view.getUint32(index * 4, true)));
  return [
    fieldString(1, classPath),
    fieldI32(2, 1),
    fieldI32(3, 0),
    fieldI32(4, 0),
    fieldI32(5, 0),
    fieldPackedI32(6, Array.from({ length: 13 }, () => 0)),
    fieldI32(7, 0),
    fieldMessage(13, [fieldI32(1, 12), fieldI32(2, 4), fieldI32(3, 2)]),
    fieldI32(20, 1),
    fieldMessage(19, [fieldBytes(1, new TextEncoder().encode(name))]),
    fieldMessage(34, guidMsg),
    fieldString(35, "None"),
    fieldString(35, ""),
    fieldString(35, ""),
    fieldString(35, ""),
    fieldString(35, "None"),
    fieldI32(49, 0),
    fieldI32(56, 6),
  ];
}

export function saveSummary(fields: PBField[]): string {
  const prefs = fields.find((field) => field.id === 19 && field.wire === 2);
  let name = "";
  if (prefs) {
    const raw = decodeMessage(prefs.data).find((field) => field.id === 1 && field.wire === 2);
    if (raw) name = new TextDecoder().decode(raw.data);
  }
  const cls = getString(fields, 1).split(".").pop() || "Vault Hunter";
  return `${name || cls} · Lv ${getI32(fields, 2, 1)}`;
}

export function pointsForLevel(level: number): number {
  const compute = (value: number) => Math.floor((value ** 2.8 + 7.33) * 60);
  if (level <= 1) return 0;
  return compute(level) - compute(1);
}

export function levelForPoints(points: number): number {
  let level = 1;
  for (let i = 2; i <= 80; i++) {
    if (points < pointsForLevel(i)) break;
    level = i;
  }
  return level;
}
