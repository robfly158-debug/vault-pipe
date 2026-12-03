import { formatCode, parseCode } from "./codes";
import { levelForPoints, pointsForLevel } from "./save";
import {
  fieldBytes,
  fieldFixed32,
  fieldI32,
  fieldString,
  getBool,
  getBytes,
  getF32,
  getFixed32,
  getI32,
  getMessage,
  getMessages,
  getPacked,
  getString,
  getStrings,
  setBool,
  setBytes,
  setF32,
  setI32,
  setMessage,
  setMessages,
  setPacked,
  setString,
  setStrings,
  withMessage,
  type PBField,
} from "./pb";

export function leaf(path: string): string {
  const cut = path.lastIndexOf(".");
  return cut >= 0 ? path.slice(cut + 1) : path;
}

export function readName(fields: PBField[]): string {
  const prefs = getMessage(fields, 19);
  if (!prefs) return "";
  return new TextDecoder().decode(getBytes(prefs, 1));
}

export function writeName(fields: PBField[], name: string): PBField[] {
  const bytes = new TextEncoder().encode(name);
  return withMessage(fields, 19, (sub) => setBytes(sub, 1, bytes));
}

export function setClassPath(fields: PBField[], path: string, dlcPackage: number | null): PBField[] {
  let next = setString(fields, 1, path);
  next = setBool(next, 44, dlcPackage !== null);
  next = setI32(next, 45, dlcPackage ?? 0);
  return next;
}

export function readCurrency(fields: PBField[]): number[] {
  const values = getPacked(fields, 6);
  while (values.length < 13) values.push(0);
  return values;
}

export function writeCurrency(fields: PBField[], values: number[]): PBField[] {
  return setPacked(
    fields,
    6,
    values.map((n) => Math.trunc(Number.isFinite(n) ? n : 0)),
  );
}

export function syncLevelFromXp(fields: PBField[]): PBField[] {
  return setI32(fields, 2, levelForPoints(getI32(fields, 3, 0)));
}

export function syncXpFromLevel(fields: PBField[]): PBField[] {
  const level = Math.max(1, Math.min(80, getI32(fields, 2, 1)));
  return setI32(setI32(fields, 2, level), 3, pointsForLevel(level));
}

export function readLook(fields: PBField[]): { head: string; skin: string } {
  const all = getStrings(fields, 35);
  return { head: all[0] || "None", skin: all[4] || "None" };
}

export function writeLook(fields: PBField[], head: string, skin: string): PBField[] {
  const all = getStrings(fields, 35);
  while (all.length < 5) all.push("");
  all[0] = head;
  all[4] = skin;
  return setStrings(fields, 35, all);
}

export const VEHICLES = [
  { key: "runner", label: "Runner", family: "GD_Globals.VehicleSpawnStation.VehicleFamily_Runner", usage: "Runner" },
  {
    key: "technical",
    label: "Bandit Technical",
    family: "GD_Globals.VehicleSpawnStation.VehicleFamily_BanditTechnical",
    usage: "BanditTech",
  },
  {
    key: "hover",
    label: "Hovercraft",
    family: "GD_OrchidPackageDef.Vehicles.VehicleFamily_Hovercraft",
    usage: "Hovercraft",
  },
  { key: "boat", label: "Fan Boat", family: "GD_SagePackageDef.Vehicles.VehicleFamily_FanBoat", usage: "FanBoat" },
] as const;

export function vehicleSkins(fields: PBField[], family: string): string[] {
  const found = getMessages(fields, 57).find((msg) => getString(msg, 1) === family);
  const skins = found ? getStrings(found, 2) : [];
  while (skins.length < 2) skins.push("None");
  return skins;
}

export function writeVehicleSkins(fields: PBField[], family: string, skins: string[]): PBField[] {
  const rest = getMessages(fields, 57).filter((msg) => getString(msg, 1) !== family);
  const msg = [fieldString(1, family), ...skins.map((skin) => fieldString(2, skin))];
  return setMessages(fields, 57, [...rest, msg]);
}

export function readGuid(fields: PBField[]): string {
  const guid = getMessage(fields, 34);
  if (!guid) return "";
  return [1, 2, 3, 4].map((id) => getFixed32(guid, id).toString(16).padStart(8, "0")).join("-");
}

export function writeGuid(fields: PBField[], text: string): PBField[] | null {
  const hex = text.replace(/[^0-9a-fA-F]/g, "");
  if (hex.length !== 32) return null;
  const parts = [0, 1, 2, 3].map((index) =>
    fieldFixed32(index + 1, Number.parseInt(hex.slice(index * 8, index * 8 + 8), 16)),
  );
  return setMessage(fields, 34, parts);
}

export function readSlots(fields: PBField[]): { backpack: number; weapons: number; quick: number } {
  const msg = getMessage(fields, 13);
  if (!msg) return { backpack: 0, weapons: 0, quick: 0 };
  return { backpack: getI32(msg, 1, 0), weapons: getI32(msg, 2, 0), quick: getI32(msg, 3, 0) };
}

export function writeSlots(
  fields: PBField[],
  slots: { backpack: number; weapons: number; quick: number },
): PBField[] {
  return setMessage(fields, 13, [
    fieldI32(1, slots.backpack | 0),
    fieldI32(2, slots.weapons | 0),
    fieldI32(3, slots.quick | 0),
  ]);
}

export type GearKind = "weapon" | "item" | "pweapon" | "pitem" | "bank";

const GEAR_ID: Record<GearKind, number> = { weapon: 14, item: 12, pweapon: 54, pitem: 53, bank: 41 };

export function gearList(fields: PBField[], kind: GearKind): PBField[][] {
  return getMessages(fields, GEAR_ID[kind]);
}

export function patchGear(
  fields: PBField[],
  kind: GearKind,
  index: number,
  updater: (msg: PBField[]) => PBField[],
): PBField[] {
  const list = gearList(fields, kind);
  if (!list[index]) return fields;
  list[index] = updater(list[index]);
  return setMessages(fields, GEAR_ID[kind], list);
}

export function removeGear(fields: PBField[], kind: GearKind, index: number): PBField[] {
  return setMessages(
    fields,
    GEAR_ID[kind],
    gearList(fields, kind).filter((_, i) => i !== index),
  );
}

export function addGear(fields: PBField[], kind: GearKind, msg: PBField[]): PBField[] {
  return setMessages(fields, GEAR_ID[kind], [...gearList(fields, kind), msg]);
}

export function gearLabel(kind: GearKind, msg: PBField[]): string {
  if (kind === "weapon" || kind === "item") {
    const title = getString(msg, kind === "weapon" ? 15 : 14);
    const type = getString(msg, kind === "weapon" ? 3 : 2);
    const balance = getString(msg, 1);
    return leaf(title || type || balance) || (kind === "weapon" ? "Weapon" : "Item");
  }
  const bytes = getBytes(msg, 1);
  if (bytes.length === 0) return "Empty slot";
  const code = formatCode(bytes, "BL2");
  return code.length > 32 ? `${code.slice(0, 32)}…` : code;
}

export function gearCode(msg: PBField[]): string {
  const bytes = getBytes(msg, 1);
  return bytes.length ? formatCode(bytes, "BL2") : "";
}

export function splitCodes(text: string): Uint8Array[] {
  const wrapped = text.match(/[A-Za-z0-9]+\([^)]*\)/g);
  const chunks = wrapped && wrapped.length > 0 ? wrapped : text.split(/\s+/);
  const out: Uint8Array[] = [];
  for (const chunk of chunks) {
    const parsed = parseCode(chunk);
    if (parsed && parsed.length > 0) out.push(parsed);
  }
  return out;
}

export function packedWeapon(bytes: Uint8Array): PBField[] {
  return [fieldBytes(1, bytes), fieldI32(2, 0), fieldI32(3, 1)];
}

export function packedItem(bytes: Uint8Array): PBField[] {
  return [fieldBytes(1, bytes), fieldI32(2, 1), fieldBool(3, false), fieldI32(4, 1)];
}

function fieldBool(id: number, value: boolean): PBField {
  return fieldI32(id, value ? 1 : 0);
}

export function blankWeapon(): PBField[] {
  return [fieldString(1, ""), fieldI32(18, 0), fieldI32(19, 1)];
}

export function blankItem(): PBField[] {
  return [fieldString(1, ""), fieldI32(15, 1), fieldI32(18, 1)];
}

export type MissionRow = { index: number; name: string; status: number; dlc: boolean };

export function listPlays(fields: PBField[]): { playIndex: number; number: number; active: string; missions: MissionRow[] }[] {
  return getMessages(fields, 18).map((play, playIndex) => ({
    playIndex,
    number: getI32(play, 1, playIndex),
    active: getString(play, 2),
    missions: getMessages(play, 3).map((mission, index) => ({
      index,
      name: getString(mission, 1),
      status: getI32(mission, 2, 0),
      dlc: getBool(mission, 3),
    })),
  }));
}

export function setMissionStatus(fields: PBField[], playIndex: number, missionIndex: number, status: number): PBField[] {
  const plays = getMessages(fields, 18);
  const play = plays[playIndex];
  if (!play) return fields;
  const missions = getMessages(play, 3);
  if (!missions[missionIndex]) return fields;
  missions[missionIndex] = setI32(missions[missionIndex], 2, status);
  plays[playIndex] = setMessages(play, 3, missions);
  return setMessages(fields, 18, plays);
}

export function setFilteredMissionStatus(
  fields: PBField[],
  playIndex: number,
  query: string,
  status: number,
): PBField[] {
  const plays = getMessages(fields, 18);
  const play = plays[playIndex];
  if (!play) return fields;
  const needle = query.trim().toLowerCase();
  const missions = getMessages(play, 3).map((mission) => {
    const name = getString(mission, 1).toLowerCase();
    if (needle && !name.includes(needle)) return mission;
    return setI32(mission, 2, status);
  });
  plays[playIndex] = setMessages(play, 3, missions);
  return setMessages(fields, 18, plays);
}

export function setActiveMission(fields: PBField[], playIndex: number, active: string): PBField[] {
  const plays = getMessages(fields, 18);
  const play = plays[playIndex];
  if (!play) return fields;
  plays[playIndex] = setString(play, 2, active);
  return setMessages(fields, 18, plays);
}

export type SkillRow = { index: number; name: string; grade: number; points: number; slot: number };

export function listSkills(fields: PBField[]): SkillRow[] {
  return getMessages(fields, 8).map((msg, index) => ({
    index,
    name: getString(msg, 1),
    grade: getI32(msg, 2, 0),
    points: getI32(msg, 3, 0),
    slot: getI32(msg, 4, 0),
  }));
}

export function patchSkill(fields: PBField[], index: number, updater: (msg: PBField[]) => PBField[]): PBField[] {
  const list = getMessages(fields, 8);
  if (!list[index]) return fields;
  list[index] = updater(list[index]);
  return setMessages(fields, 8, list);
}

export type ResourceRow = { index: number; resource: string; pool: string; amount: number; upgrade: number };

export function listResources(fields: PBField[]): ResourceRow[] {
  return getMessages(fields, 11).map((msg, index) => ({
    index,
    resource: getString(msg, 1),
    pool: getString(msg, 2),
    amount: getF32(msg, 3, 0),
    upgrade: getI32(msg, 4, 0),
  }));
}

export function patchResource(fields: PBField[], index: number, updater: (msg: PBField[]) => PBField[]): PBField[] {
  const list = getMessages(fields, 11);
  if (!list[index]) return fields;
  list[index] = updater(list[index]);
  return setMessages(fields, 11, list);
}

export function maxResources(fields: PBField[]): PBField[] {
  const list = getMessages(fields, 11).map((msg) => setI32(setF32(msg, 3, 9999), 4, 8));
  return setMessages(fields, 11, list);
}

export function toHex(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) out += byte.toString(16).padStart(2, "0");
  return out;
}

export function fromHex(text: string): Uint8Array | null {
  const clean = text.replace(/\s+/g, "");
  if (clean.length % 2 !== 0 || /[^0-9a-fA-F]/.test(clean)) return null;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export function formatPlay(seconds: number): string {
  const safe = Math.max(0, Math.trunc(seconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  return `${hours}h ${mins}m`;
}
