import { unzlibSync, zlibSync } from "fflate";
import { lzo1xCompress, lzo1xDecompress } from "lzo1x";
import { bytesEqual, concat, readI32, readU32, sha1, u32 } from "./bytes";
import { SETTINGS, type GameId } from "./settings";
import { decodeRewards, encodeRewards } from "./rewards";

export const GAMES = ["BL2", "TPS", "AoDK"] as const;
export type Game = GameId;

export const TYPE_NAMES = [
  "Empty",
  "Int32",
  "Int64",
  "Double",
  "String",
  "Float",
  "Blob",
  "DateTime",
  "Byte",
] as const;

export type EntryValue = number | string | Uint8Array;

export type ProfileEntry = {
  owner: number;
  id: number;
  type: number;
  value: EntryValue;
  ad: number;
};

export type ProfileDoc = {
  entries: ProfileEntry[];
  compression: "zlib" | "lzo";
  fileName: string;
  game: Game;
  shaOk: boolean;
  warning: string;
};

const TEXT = new TextEncoder();
const DECODE = new TextDecoder();

function readCString(buf: Uint8Array, offset: number, len: number): string {
  return DECODE.decode(buf.subarray(offset, offset + len));
}

function decompress(data: Uint8Array, size: number, kind: "zlib" | "lzo"): Uint8Array {
  if (kind === "zlib") {
    const out = unzlibSync(data);
    if (out.length !== size && out.length > size) return out.subarray(0, size);
    return out;
  }
  return lzo1xDecompress(data, size);
}

export function parseProfile(plain: Uint8Array): { entries: ProfileEntry[]; warning: string } {
  if (plain.length < 4) throw new Error("profile data is empty");
  const count = readI32(plain, 0, "BE");
  if (count < 0 || count > 10000) throw new Error("profile entry count looks wrong");
  const entries: ProfileEntry[] = [];
  let o = 4;
  const need = (n: number) => {
    if (o + n > plain.length) throw new Error("profile ended early");
    const slice = plain.subarray(o, o + n);
    o += n;
    return slice;
  };
  for (let i = 0; i < count; i++) {
    const owner = need(1)[0]!;
    const id = readI32(need(4), 0, "BE");
    const type = need(1)[0]!;
    let value: EntryValue = 0;
    if (type === 1) value = readI32(need(4), 0, "BE");
    else if (type === 2) {
      const hi = readU32(need(4), 0, "BE");
      const lo = readU32(need(4), 0, "BE");
      value = ((BigInt(hi) << 32n) | BigInt(lo)).toString();
    } else if (type === 3) {
      const bits = need(8);
      value = new DataView(bits.buffer, bits.byteOffset, 8).getFloat64(0, false);
    } else if (type === 4) {
      const len = readI32(need(4), 0, "BE");
      if (len < 0 || len > 1_000_000) throw new Error("bad string length");
      value = readCString(need(len), 0, len);
    } else if (type === 5) {
      const bits = readI32(need(4), 0, "BE");
      const tmp = new Uint8Array(4);
      new DataView(tmp.buffer).setInt32(0, bits, false);
      value = new DataView(tmp.buffer).getFloat32(0, false);
    } else if (type === 6) {
      const len = readI32(need(4), 0, "BE");
      if (len < 0 || len > 2_000_000) throw new Error("bad blob length");
      value = need(len);
    } else if (type === 7) {
      const hi = readU32(need(4), 0, "BE");
      const lo = readU32(need(4), 0, "BE");
      value = ((BigInt(hi) << 32n) | BigInt(lo)).toString();
    } else if (type === 8) value = need(1)[0]!;
    else if (type === 0) value = 0;
    else throw new Error(`unknown setting type ${type}`);
    const ad = need(1)[0]!;
    entries.push({ owner, id, type, value, ad });
  }
  let warning = "";
  if (o < plain.length) {
    const rest = plain.subarray(o);
    const aodk = rest.length === 1 && rest[0] === 1;
    const zeros = rest.every((b) => b === 0);
    if (!aodk && !zeros) warning = "Trailing bytes were ignored. They are dropped on download.";
  }
  return { entries, warning };
}

export function serializeProfile(entries: ProfileEntry[]): Uint8Array {
  const parts: Uint8Array[] = [u32(entries.length, "BE")];
  for (const entry of entries) {
    parts.push(Uint8Array.of(entry.owner & 0xff));
    parts.push(u32(entry.id | 0, "BE"));
    parts.push(Uint8Array.of(entry.type & 0xff));
    if (entry.type === 1) parts.push(u32(Number(entry.value) | 0, "BE"));
    else if (entry.type === 4) {
      const bytes = TEXT.encode(String(entry.value));
      parts.push(u32(bytes.length, "BE"), bytes);
    } else if (entry.type === 5) {
      const tmp = new Uint8Array(4);
      new DataView(tmp.buffer).setFloat32(0, Number(entry.value), false);
      parts.push(tmp);
    } else if (entry.type === 6) {
      const blob = entry.value instanceof Uint8Array ? entry.value : new Uint8Array();
      parts.push(u32(blob.length, "BE"), blob);
    } else if (entry.type === 8) parts.push(Uint8Array.of(Number(entry.value) & 0xff));
    else if (entry.type === 2 || entry.type === 7) {
      const n = BigInt(String(entry.value || "0"));
      const hi = Number((n >> 32n) & 0xffffffffn);
      const lo = Number(n & 0xffffffffn);
      parts.push(u32(hi, "BE"), u32(lo, "BE"));
    } else if (entry.type === 3) {
      const tmp = new Uint8Array(8);
      new DataView(tmp.buffer).setFloat64(0, Number(entry.value), false);
      parts.push(tmp);
    }
    parts.push(Uint8Array.of(entry.ad & 0xff));
  }
  parts.push(Uint8Array.of(1));
  return concat(parts);
}

async function wrap(plain: Uint8Array, compression: "zlib" | "lzo"): Promise<Uint8Array> {
  const compressed = compression === "zlib" ? zlibSync(plain) : lzo1xCompress(plain);
  const size = u32(plain.length, "BE");
  const payload = concat([size, compressed]);
  return concat([await sha1(payload), payload]);
}

export const PS_PROFILE_LIMIT = 9000;

export function profilePlainSize(entries: ProfileEntry[]): number {
  return serializeProfile(entries).length;
}

export async function writeProfile(doc: Pick<ProfileDoc, "entries" | "compression">): Promise<Uint8Array> {
  return wrap(serializeProfile(doc.entries), doc.compression);
}

export async function readProfile(file: Uint8Array, fileName = "profile.bin"): Promise<ProfileDoc> {
  if (file.length < 24) throw new Error("file is too small to be a profile");
  const payload = file.subarray(20);
  const shaOk = bytesEqual(file.subarray(0, 20), await sha1(payload));
  const size = readI32(payload, 0, "BE");
  if (size <= 0 || size > 2_000_000) throw new Error("profile size looks wrong");
  const body = payload.subarray(4);
  let plain: Uint8Array | null = null;
  let compression: "zlib" | "lzo" = "zlib";
  try {
    plain = decompress(body, size, "zlib");
    if (plain.length < size) throw new Error("short zlib");
    parseProfile(plain.subarray(0, Math.min(plain.length, size)));
  } catch {
    plain = null;
  }
  if (!plain) {
    try {
      plain = decompress(body, size, "lzo");
      compression = "lzo";
      parseProfile(plain);
    } catch {
      throw new Error("Could not decompress this profile. It may not be a Borderlands profile.bin.");
    }
  }
  const clipped = plain.length > size ? plain.subarray(0, size) : plain;
  const parsed = parseProfile(clipped);
  const plainSize = profilePlainSize(parsed.entries);
  const layoutNote =
    compression === "zlib"
      ? "PlayStation 4 / Vita layout (zlib)."
      : "PC / Xbox 360 layout (LZO).";
  const sizeNote =
    compression === "zlib" && plainSize > PS_PROFILE_LIMIT
      ? `Uncompressed profile is ${plainSize} bytes. PlayStation 4 and Vita reject anything over ${PS_PROFILE_LIMIT}.`
      : "";
  return {
    entries: parsed.entries,
    compression,
    fileName,
    game: guessGame(fileName, parsed.entries),
    shaOk,
    warning: [layoutNote, shaOk ? "" : "Checksum did not match. You can still edit and download.", parsed.warning, sizeNote]
      .filter(Boolean)
      .join(" "),
  };
}

export function guessGame(fileName: string, entries: ProfileEntry[]): Game {
  const lower = fileName.toLowerCase();
  if (lower.includes("pre-sequel") || lower.includes("tps")) return "TPS";
  if (lower.includes("dragon") || lower.includes("aodk")) return "AoDK";
  const version = entries.find((e) => e.id === 26 && e.type === 1);
  if (version && typeof version.value === "number") {
    if (version.value <= 66) return "BL2";
    if (version.value <= 70) return "AoDK";
    if (version.value <= 72) return "TPS";
  }
  if (entries.some((e) => e.id === 168)) return "TPS";
  if (entries.some((e) => e.id === 170)) return "TPS";
  return "BL2";
}

export function settingName(game: Game, id: number, type: number): string {
  const known = SETTINGS[game][String(id) as keyof (typeof SETTINGS)[typeof game]];
  if (!known) return "Unknown";
  const typeName = TYPE_NAMES[type] ?? "";
  if (known.type !== typeName) return "Unknown";
  return known.name;
}

export function findEntry(entries: ProfileEntry[], id: number, type: number): ProfileEntry | undefined {
  return entries.find((entry) => entry.id === id && entry.type === type);
}

export function upsert(
  entries: ProfileEntry[],
  id: number,
  type: number,
  value: EntryValue,
): ProfileEntry[] {
  const next = entries.map((entry) => ({ ...entry, value: entry.value instanceof Uint8Array ? entry.value : entry.value }));
  const index = next.findIndex((entry) => entry.id === id && entry.type === type);
  if (index >= 0) {
    next[index] = { ...next[index]!, value };
    return next;
  }
  next.push({ owner: 2, id, type, value, ad: 0 });
  return next;
}

export function goldenKeys(entries: ProfileEntry[]): number | null {
  const blob = findEntry(entries, 162, 6);
  if (!blob || !(blob.value instanceof Uint8Array)) return null;
  let sum = 0;
  const bytes = blob.value;
  for (let i = 0; i + 2 < bytes.length; i += 3) sum += bytes[i + 1]! - bytes[i + 2]!;
  return sum;
}

export function withGoldenKeys(entries: ProfileEntry[], keys: number): ProfileEntry[] {
  const count = Math.max(0, Math.floor(keys));
  const chunks = Math.max(1, Math.floor((count - 1) / 255) + 1);
  const output = new Uint8Array(chunks * 3);
  let left = count;
  for (let i = 0; i < output.length; i += 3) {
    if (left > 255) {
      output[i + 1] = 255;
      left -= 255;
    } else {
      output[i + 1] = left;
      break;
    }
  }
  return upsert(entries, 162, 6, output);
}

export function badassRank(entries: ProfileEntry[]): number | null {
  const points = findEntry(entries, 136, 1);
  if (!points || typeof points.value !== "number") return null;
  return Math.trunc(points.value / 5);
}

export function withBadassRank(entries: ProfileEntry[], rank: number): ProfileEntry[] {
  const points = Math.max(0, Math.floor(rank)) * 5;
  return upsert(upsert(entries, 136, 1, points), 137, 1, points);
}

export function badassTokens(entries: ProfileEntry[]): number | null {
  const entry = findEntry(entries, 138, 1);
  return entry && typeof entry.value === "number" ? entry.value : null;
}

export function rewardPoints(entries: ProfileEntry[]): number[] | null {
  const entry = findEntry(entries, 143, 4);
  if (!entry || typeof entry.value !== "string") return null;
  return decodeRewards(entry.value);
}

export function withRewardPoints(entries: ProfileEntry[], points: number[]): ProfileEntry[] {
  return upsert(entries, 143, 4, encodeRewards(points));
}

export function customizationBits(entries: ProfileEntry[]): Uint8Array | null {
  const entry = findEntry(entries, 300, 6);
  return entry && entry.value instanceof Uint8Array ? entry.value : null;
}

export function withCustomizations(entries: ProfileEntry[], unlock: boolean): ProfileEntry[] {
  return upsert(entries, 300, 6, new Uint8Array(1001).fill(unlock ? 0xff : 0));
}

export function stashBytes(entries: ProfileEntry[], slot: number): Uint8Array {
  const entry = findEntry(entries, 130 + slot, 6);
  return entry && entry.value instanceof Uint8Array ? entry.value : new Uint8Array();
}

export function withStash(entries: ProfileEntry[], slot: number, bytes: Uint8Array): ProfileEntry[] {
  return upsert(entries, 130 + slot, 6, bytes);
}

export function newProfile(game: Game): ProfileDoc {
  let entries: ProfileEntry[] = [];
  entries = withCustomizations(entries, false);
  entries = withGoldenKeys(entries, 0);
  entries = withStash(entries, 0, new Uint8Array());
  entries = withStash(entries, 1, new Uint8Array());
  entries = withStash(entries, 2, new Uint8Array());
  entries = withStash(entries, 3, new Uint8Array());
  entries = withBadassRank(entries, 0);
  entries = upsert(entries, 138, 1, 0);
  entries = withRewardPoints(entries, Array.from({ length: 14 }, () => 0));
  entries = upsert(entries, 26, 1, game === "TPS" ? 72 : game === "AoDK" ? 70 : 66);
  return {
    entries,
    compression: "zlib",
    fileName: "profile.bin",
    game,
    shaOk: true,
    warning: "",
  };
}

export function decompressedSize(entries: ProfileEntry[]): number {
  return serializeProfile(entries).length;
}
