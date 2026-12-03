export function formatCode(bytes: Uint8Array, prefix: string): string {
  if (bytes.length === 0) return "";
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `${prefix}(${btoa(binary)})`;
}

export function parseCode(text: string): Uint8Array | null {
  const trimmed = text.trim();
  if (!trimmed) return new Uint8Array();
  const wrapped = trimmed.match(/^[A-Za-z0-9]+\(([\s\S]*)\)\s*$/);
  const body = (wrapped ? wrapped[1]! : trimmed).replace(/\s+/g, "");
  if (!body) return new Uint8Array();
  try {
    const binary = atob(body);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export const CLASSES: { name: string; path: string; dlc: boolean }[] = [
  { name: "Axton", path: "GD_Soldier.Character.CharClass_Soldier", dlc: false },
  { name: "Maya", path: "GD_Siren.Character.CharClass_Siren", dlc: false },
  { name: "Salvador", path: "GD_Mercenary.Character.CharClass_Mercenary", dlc: false },
  { name: "Zer0", path: "GD_Assassin.Character.CharClass_Assassin", dlc: false },
  { name: "Gaige", path: "GD_Tulip_Mechromancer.Character.CharClass_Mechromancer", dlc: true },
  { name: "Krieg", path: "GD_Lilac_PlayerClass.Character.CharClass_LilacPlayerClass", dlc: true },
];

export function classLabel(path: string): string {
  return CLASSES.find((entry) => entry.path === path)?.name ?? (path.split(".").pop() || path || "Unknown");
}

export const CURRENCIES = [
  "Money",
  "Eridium",
  "Seraph crystals",
  "Reserved",
  "Torgue tokens",
  "Reserved",
  "Reserved",
  "Reserved",
  "Reserved",
  "Reserved",
  "Reserved",
  "Reserved",
  "Reserved",
];

export const MARKS = ["Trash", "Standard", "Favorite"];
export const QUICK_SLOTS = ["None", "Up", "Down", "Left", "Right"];
export const MISSION_STATUS = [
  "Not started",
  "Active",
  "Objectives done",
  "Ready to turn in",
  "Complete",
  "Failed",
];

export const PLAYTHROUGHS = ["Normal", "TVHM", "UVHM"];

export const BAR_STATS = [
  "Maximum Health",
  "Shield Capacity",
  "Shield Recharge Delay",
  "Shield Recharge Rate",
  "Melee Damage",
  "Grenade Damage",
  "Gun Accuracy",
  "Gun Damage",
  "Fire Rate",
  "Recoil Reduction",
  "Reload Speed",
  "Elemental Chance",
  "Elemental Damage",
  "Critical Hit Damage",
];
