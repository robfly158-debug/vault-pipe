import {
  all,
  fieldBool,
  fieldBytes,
  fieldF32,
  fieldFixed32,
  fieldI32,
  fieldMessage,
  fieldPackedI32,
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
  readI32Field,
  type PBField,
} from "./pb";

/** Save Wizard advanced-mode character JSON. Not a console-encrypted USB backup. */

const STATUS = [
  "NotStarted",
  "Active",
  "RequiredObjectivesComplete",
  "ReadyToTurnIn",
  "Complete",
  "Failed",
] as const;
const SLOTS = ["None", "Up", "Down", "Left", "Right"] as const;
const MARKS = ["Trash", "Standard", "Favorite"] as const;

type Json = Record<string, unknown>;

function asObj(value: unknown): Json | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : null;
}

function asArr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function num(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function flag(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

function b64ToBytes(value: unknown): Uint8Array {
  const text = str(value).replace(/\s/g, "");
  if (!text) return new Uint8Array();
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToB64(bytes: Uint8Array): string {
  if (bytes.length === 0) return "";
  let text = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    text += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(text);
}

function enumIndex(names: readonly string[], value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
  const text = str(value);
  const bare = text.startsWith("MS_") ? text.slice(3) : text;
  const index = names.indexOf(bare);
  return index < 0 ? 0 : index;
}

function enumName(names: readonly string[], value: number): string {
  return names[value] ?? names[0]!;
}

function ints(value: unknown): number[] {
  return asArr(value)
    .filter((item) => item !== null && item !== undefined)
    .map((item) => num(item));
}

function msg(id: number, parts: PBField[]): PBField {
  return fieldMessage(id, parts.filter((part) => part.data.length > 0 || part.wire !== 2 || part.id === 1));
}

function keep(parts: Array<PBField | null>): PBField[] {
  return parts.filter((part): part is PBField => part !== null);
}

function i32(id: number, value: unknown, always = false): PBField | null {
  const n = num(value);
  if (!always && n === 0) return null;
  return fieldI32(id, n);
}

function bool(id: number, value: unknown): PBField | null {
  return flag(value) ? fieldBool(id, true) : null;
}

function text(id: number, value: unknown): PBField | null {
  const n = str(value);
  return n ? fieldString(id, n) : null;
}

function colorMsg(value: unknown): PBField[] {
  const color = asObj(value) ?? {};
  return keep([i32(1, color.A), i32(2, color.R), i32(3, color.G), i32(4, color.B)]);
}

function guidMsg(value: unknown): PBField[] {
  const guid = asObj(value) ?? {};
  return [1, 2, 3, 4].map((id, index) => fieldFixed32(id, num(guid["ABCD"[index]!]) >>> 0));
}

function skillMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  return keep([
    text(1, row.skill_asset),
    i32(2, row.level),
    i32(3, row.max_points),
    i32(4, row.equipped_slot_id),
  ]);
}

function resourceMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  const amount = typeof row.amount === "number" ? row.amount : Number(row.amount ?? 0);
  return keep([
    text(1, row.resource_asset),
    text(2, row.field2),
    Number.isFinite(amount) && amount !== 0 ? fieldF32(3, amount) : null,
    i32(4, row.field4),
  ]);
}

function weaponMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  return keep([
    text(1, row.weapon_asset),
    text(2, row.manufacturer),
    text(3, row.type),
    text(4, row.body_part),
    text(5, row.grip_part),
    text(6, row.barrel_part),
    text(7, row.sight_part),
    text(8, row.stock_part),
    text(9, row.field9),
    text(10, row.field10),
    text(11, row.field11),
    text(12, row.field12),
    text(13, row.material_part),
    text(14, row.prefix_part),
    text(15, row.title_part),
    i32(16, row.field16),
    i32(17, row.grade),
    i32(18, enumIndex(SLOTS, row.quick_slot)),
    i32(19, enumIndex(MARKS, row.mark)),
    text(20, row.elemental_part),
    text(21, row.accessory1_part),
    text(22, row.accessory2_part),
  ]);
}

function itemMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  return keep([
    text(1, row.item_asset),
    text(2, row.type),
    text(3, row.effect_slot1),
    text(4, row.effect_slot2),
    text(5, row.effect_slot3),
    text(6, row.effect_slot4),
    text(7, row.effect_slot5),
    text(8, row.effect_slot6),
    text(9, row.effect_slot7),
    text(10, row.effect_slot8),
    text(11, row.material_part),
    text(12, row.manufacturer),
    text(13, row.prefix_part),
    text(14, row.title_part),
    i32(15, row.quantity),
    i32(16, row.grade),
    bool(17, row.is_equipped),
    i32(18, enumIndex(MARKS, row.mark)),
  ]);
}

function packedItemMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  return keep([
    fieldBytes(1, b64ToBytes(row.item_serial_number)),
    i32(2, row.quantity),
    bool(3, row.is_equipped),
    i32(4, enumIndex(MARKS, row.mark)),
  ]);
}

function packedWeaponMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  return keep([
    fieldBytes(1, b64ToBytes(row.weapon_serial_number)),
    i32(2, enumIndex(SLOTS, row.quick_slot)),
    i32(3, enumIndex(MARKS, row.mark)),
    i32(4, row.field4),
  ]);
}

function missionMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  const objectives = ints(row.objectives_progress);
  const subs = ints(row.sub_objectives_list);
  return keep([
    text(1, row.mission_asset),
    i32(2, enumIndex(STATUS, row.status)),
    bool(3, row.is_dlc),
    i32(4, row.dlc_package_id),
    objectives.length ? fieldPackedI32(5, objectives) : null,
    i32(6, row.active_objective_id),
    subs.length ? fieldPackedI32(7, subs) : null,
    bool(8, row.needs_rewards),
    i32(9, row.field9),
    bool(10, row.field10),
    i32(11, row.game_stage),
  ]);
}

function pendingMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  return keep([
    text(1, row.mission_asset),
    ...asArr(row.weapon_rewards).map((item) => fieldMessage(2, weaponMsg(item))),
    ...asArr(row.item_rewards).map((item) => fieldMessage(3, itemMsg(item))),
    ...asArr(row.packed_weapon_rewards).map((item) => fieldMessage(4, packedWeaponMsg(item))),
    ...asArr(row.packed_item_rewards).map((item) => fieldMessage(5, packedItemMsg(item))),
    bool(6, num(row.field6) === 1 || row.field6 === true),
    i32(7, row.field7),
  ]);
}

function playthroughMsg(value: unknown): PBField[] {
  const row = asObj(value) ?? {};
  return keep([
    i32(1, row.number, true),
    text(2, row.mission_asset),
    ...asArr(row.mission_data).map((item) => fieldMessage(3, missionMsg(item))),
    ...asArr(row.pending_rewards).map((item) => fieldMessage(4, pendingMsg(item))),
    ...asArr(row.filterd).map((item) => fieldString(5, str(item))),
  ]);
}

function repeatedI32(id: number, value: unknown): PBField[] {
  return ints(value).map((n) => fieldI32(id, n));
}

export function looksLikeWizard(bytes: Uint8Array): boolean {
  if (bytes.length < 2 || (bytes[0] !== 0x7b && bytes[0] !== 0xef)) return false;
  const text = new TextDecoder().decode(bytes.slice(0, 64)).replace(/^\uFEFF/, "").trimStart();
  return text.startsWith("{");
}

export function readWizard(bytes: Uint8Array): { fields: PBField[] } {
  const rawText = new TextDecoder().decode(bytes).replace(/^\uFEFF/, "");
  const root = asObj(JSON.parse(rawText));
  if (!root || typeof root.player_class !== "string") {
    throw new Error("That JSON is not a Save Wizard character file.");
  }
  const prefs = asObj(root.preferences_data) ?? {};
  const slots = asObj(root.inventory_data) ?? {};
  const currency = ints(root.currency);
  const codes = ints(root.field23);
  const notify = ints(root.field24);
  const upgrades = ints(root.black_market_upgrades);
  const unlocks = ints(root.level_challenge_unlocks);
  const fields: PBField[] = keep([
    text(1, root.player_class),
    i32(2, root.player_level, true),
    i32(3, root.experience_points),
    i32(4, root.general_skill_points),
    i32(5, root.special_skill_points),
    currency.length ? fieldPackedI32(6, currency) : fieldPackedI32(6, [0]),
    i32(7, root.playthroughs_completed),
    ...asArr(root.skill_list).map((item) => fieldMessage(8, skillMsg(item))),
    ...repeatedI32(9, root.field9),
    ...repeatedI32(10, root.field10),
    ...asArr(root.resource_data).map((item) => fieldMessage(11, resourceMsg(item))),
    msg(13, keep([i32(1, slots.inventory_max), i32(2, slots.weapon_max), i32(3, slots.num_flourished)])),
    fieldBytes(15, b64ToBytes(root.field15)),
    ...asArr(root.field16).map((item) => fieldString(16, str(item))),
    text(17, root.field17),
    ...asArr(root.playthrough_data).map((item) => fieldMessage(18, playthroughMsg(item))),
    msg(
      19,
      keep([
        fieldBytes(1, new TextEncoder().encode(str(prefs.character_name))),
        fieldMessage(2, colorMsg(prefs.primary_color)),
        fieldMessage(3, colorMsg(prefs.secondary_color)),
        fieldMessage(4, colorMsg(prefs.tertiary_color)),
      ]),
    ),
    i32(20, root.save_game_id, true),
    i32(21, root.field21),
    i32(22, root.field22),
    codes.length ? fieldPackedI32(23, codes) : null,
    notify.length ? fieldPackedI32(24, notify) : null,
    i32(25, root.total_play_time),
    text(26, root.last_saved_date),
    ...asArr(root.saved_regions).map((item) => {
      const row = asObj(item) ?? {};
      return fieldMessage(
        29,
        keep([
          text(1, row.region_asset),
          i32(2, row.game_stage),
          bool(3, num(row.field5) === 1),
          i32(4, row.field4),
          i32(5, row.play_through_idx),
        ]),
      );
    }),
    ...asArr(root.world_discovery_list).map((item) => {
      const row = asObj(item) ?? {};
      return fieldMessage(30, keep([text(1, row.world_asset), bool(2, row.is_uncovered)]));
    }),
    bool(31, root.is_badass_mode),
    fieldMessage(34, guidMsg(root.save_guid)),
    ...asArr(root.applied_customizations).map((item) => fieldString(35, str(item))),
    upgrades.length ? fieldPackedI32(36, upgrades) : null,
    i32(37, root.active_mission_number),
    ...asArr(root.challenge_data).map((item) => {
      const row = asObj(item) ?? {};
      return fieldMessage(38, keep([text(1, row.challenge_asset), bool(2, num(row.field2) === 1), i32(3, row.field3)]));
    }),
    unlocks.length ? fieldPackedI32(39, unlocks) : null,
    ...asArr(root.one_off_level_challenge_data).map((item) => {
      const row = asObj(item) ?? {};
      return fieldMessage(
        40,
        keep([
          i32(1, row.package_id),
          i32(2, row.content_id),
          ...ints(row.competed).map((n) => fieldI32(3, n)),
        ]),
      );
    }),
    ...asArr(root.bank_slots).map((item) => fieldMessage(41, [fieldBytes(1, b64ToBytes(asObj(item)?.field1))])),
    i32(42, root.num_challenge_prestiges),
    bool(44, root.is_dlc_player_class),
    i32(45, root.dlc_player_class_id),
    ...asArr(root.completey_explored_areas).map((item) => fieldString(46, str(item))),
    i32(48, root.num_golden_keys_notified),
    i32(49, root.last_play_through_index),
    bool(50, root.show_new_playthrough_notification),
    bool(51, root.received_default_weapon),
    ...asArr(root.packed_item_data).map((item) => fieldMessage(53, packedItemMsg(item))),
    ...asArr(root.packed_weapon_data).map((item) => fieldMessage(54, packedWeaponMsg(item))),
    bool(55, root.field55),
    i32(56, root.max_bank_slots, true),
    i32(58, root.field58),
  ]);
  return { fields };
}

function colorJson(msg: PBField[] | null): Json {
  return { A: getI32(msg ?? [], 1), R: getI32(msg ?? [], 2), G: getI32(msg ?? [], 3), B: getI32(msg ?? [], 4) };
}

function repI32(fields: PBField[], id: number): number[] {
  return all(fields, id)
    .filter((field) => field.wire === 0)
    .map((field) => readI32Field(field.data) >>> 0);
}

function weaponJson(row: PBField[]): Json {
  return {
    weapon_asset: getString(row, 1),
    manufacturer: getString(row, 2),
    type: getString(row, 3),
    body_part: getString(row, 4),
    grip_part: getString(row, 5),
    barrel_part: getString(row, 6),
    sight_part: getString(row, 7),
    stock_part: getString(row, 8),
    field9: getString(row, 9),
    field10: getString(row, 10),
    field11: getString(row, 11),
    field12: getString(row, 12),
    material_part: getString(row, 13),
    prefix_part: getString(row, 14),
    title_part: getString(row, 15),
    field16: getI32(row, 16),
    grade: getI32(row, 17),
    quick_slot: enumName(SLOTS, getI32(row, 18)),
    mark: enumName(MARKS, getI32(row, 19)),
    elemental_part: getString(row, 20),
    accessory1_part: getString(row, 21),
    accessory2_part: getString(row, 22),
  };
}

function itemJson(row: PBField[]): Json {
  return {
    item_asset: getString(row, 1),
    type: getString(row, 2),
    effect_slot1: getString(row, 3),
    effect_slot2: getString(row, 4),
    effect_slot3: getString(row, 5),
    effect_slot4: getString(row, 6),
    effect_slot5: getString(row, 7),
    effect_slot6: getString(row, 8),
    effect_slot7: getString(row, 9),
    effect_slot8: getString(row, 10),
    material_part: getString(row, 11),
    manufacturer: getString(row, 12),
    prefix_part: getString(row, 13),
    title_part: getString(row, 14),
    quantity: getI32(row, 15),
    grade: getI32(row, 16),
    is_equipped: getBool(row, 17),
    mark: enumName(MARKS, getI32(row, 18)),
  };
}

function packedItemJson(row: PBField[]): Json {
  return {
    item_serial_number: bytesToB64(getBytes(row, 1)),
    quantity: getI32(row, 2),
    is_equipped: getBool(row, 3),
    mark: enumName(MARKS, getI32(row, 4)),
  };
}

function packedWeaponJson(row: PBField[]): Json {
  return {
    weapon_serial_number: bytesToB64(getBytes(row, 1)),
    quick_slot: enumName(SLOTS, getI32(row, 2)),
    mark: enumName(MARKS, getI32(row, 3)),
    field4: getI32(row, 4),
  };
}

function missionJson(row: PBField[]): Json {
  return {
    mission_asset: getString(row, 1),
    status: `MS_${enumName(STATUS, getI32(row, 2))}`,
    is_dlc: getBool(row, 3),
    dlc_package_id: getI32(row, 4),
    objectives_progress: getPacked(row, 5),
    active_objective_id: getI32(row, 6),
    sub_objectives_list: getPacked(row, 7),
    needs_rewards: getBool(row, 8),
    field9: getI32(row, 9),
    field10: getBool(row, 10),
    game_stage: getI32(row, 11),
  };
}

function pendingJson(row: PBField[]): Json {
  return {
    mission_asset: getString(row, 1),
    weapon_rewards: getMessages(row, 2).map(weaponJson),
    item_rewards: getMessages(row, 3).map(itemJson),
    packed_weapon_rewards: getMessages(row, 4).map(packedWeaponJson),
    packed_item_rewards: getMessages(row, 5).map(packedItemJson),
    field6: getBool(row, 6) ? 1 : 0,
    field7: getI32(row, 7),
  };
}

export function fieldsToWizard(fields: PBField[], original?: Json | null): Json {
  const prefs = getMessage(fields, 19);
  const slots = getMessage(fields, 13);
  const guid = getMessage(fields, 34);
  const built: Json = {
    player_class: getString(fields, 1),
    player_level: getI32(fields, 2, 1),
    experience_points: getI32(fields, 3),
    general_skill_points: getI32(fields, 4),
    special_skill_points: getI32(fields, 5),
    currency: getPacked(fields, 6),
    playthroughs_completed: getI32(fields, 7),
    skill_list: getMessages(fields, 8).map((row) => ({
      skill_asset: getString(row, 1),
      level: getI32(row, 2),
      max_points: getI32(row, 3),
      equipped_slot_id: getI32(row, 4),
    })),
    resource_data: getMessages(fields, 11).map((row) => ({
      resource_asset: getString(row, 1),
      field2: getString(row, 2),
      amount: getF32(row, 3),
      field4: getI32(row, 4),
    })),
    inventory_data: {
      inventory_max: getI32(slots ?? [], 1),
      weapon_max: getI32(slots ?? [], 2),
      num_flourished: getI32(slots ?? [], 3),
    },
    field15: bytesToB64(getBytes(fields, 15)),
    field16: getStrings(fields, 16),
    field17: getString(fields, 17),
    playthrough_data: getMessages(fields, 18).map((row) => ({
      number: getI32(row, 1),
      mission_asset: getString(row, 2),
      mission_data: getMessages(row, 3).map(missionJson),
      pending_rewards: getMessages(row, 4).map(pendingJson),
      filterd: getStrings(row, 5),
    })),
    preferences_data: {
      character_name: new TextDecoder().decode(getBytes(prefs ?? [], 1)),
      primary_color: colorJson(getMessage(prefs ?? [], 2)),
      secondary_color: colorJson(getMessage(prefs ?? [], 3)),
      tertiary_color: colorJson(getMessage(prefs ?? [], 4)),
    },
    save_game_id: getI32(fields, 20),
    field21: getI32(fields, 21),
    field22: getI32(fields, 22),
    field23: getPacked(fields, 23),
    field24: getPacked(fields, 24),
    total_play_time: getI32(fields, 25),
    last_saved_date: getString(fields, 26),
    saved_regions: getMessages(fields, 29).map((row) => ({
      region_asset: getString(row, 1),
      game_stage: getI32(row, 2),
      play_through_idx: getI32(row, 5),
      field4: getI32(row, 4),
      field5: getBool(row, 3) ? 1 : 0,
    })),
    world_discovery_list: getMessages(fields, 30).map((row) => ({
      world_asset: getString(row, 1),
      is_uncovered: getBool(row, 2),
    })),
    is_badass_mode: getBool(fields, 31),
    save_guid: {
      A: getFixed32(guid ?? [], 1) >>> 0,
      B: getFixed32(guid ?? [], 2) >>> 0,
      C: getFixed32(guid ?? [], 3) >>> 0,
      D: getFixed32(guid ?? [], 4) >>> 0,
    },
    applied_customizations: getStrings(fields, 35),
    black_market_upgrades: getPacked(fields, 36),
    active_mission_number: getI32(fields, 37),
    challenge_data: getMessages(fields, 38).map((row) => ({
      challenge_asset: getString(row, 1),
      field2: getBool(row, 2) ? 1 : 0,
      field3: getI32(row, 3),
    })),
    level_challenge_unlocks: getPacked(fields, 39),
    one_off_level_challenge_data: getMessages(fields, 40).map((row) => ({
      package_id: getI32(row, 1),
      content_id: getI32(row, 2),
      competed: repI32(row, 3),
    })),
    bank_slots: getMessages(fields, 41).map((row) => ({ field1: bytesToB64(getBytes(row, 1)) })),
    num_challenge_prestiges: getI32(fields, 42),
    is_dlc_player_class: getBool(fields, 44),
    dlc_player_class_id: getI32(fields, 45),
    completey_explored_areas: getStrings(fields, 46),
    num_golden_keys_notified: getI32(fields, 48),
    last_play_through_index: getI32(fields, 49),
    show_new_playthrough_notification: getBool(fields, 50),
    received_default_weapon: getBool(fields, 51),
    packed_item_data: getMessages(fields, 53).map(packedItemJson),
    packed_weapon_data: getMessages(fields, 54).map(packedWeaponJson),
    field55: getBool(fields, 55),
    max_bank_slots: getI32(fields, 56),
    field58: getI32(fields, 58),
  };
  const opaque: Json = {
    field9: repI32(fields, 9),
    field10: repI32(fields, 10),
    item_list: [],
    weapon_data: [],
    dlc_expansion_data: [],
    field28: [],
    weapon_mementos: [],
    item_mementos: [],
    lockout_data: [],
    golden_keys: [],
    field52: [],
    field57: 0,
  };
  const out: Json = { ...(original ?? {}), ...opaque, ...built };
  if (original) {
    for (const key of Object.keys(opaque)) {
      if (key === "field9" || key === "field10") continue;
      if (key in original) out[key] = original[key];
    }
  }
  return out;
}

export function wizardFileName(fileName: string): string {
  if (fileName.toLowerCase().endsWith(".json")) return fileName;
  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName || "Save0001";
  return `${base}.json`;
}
