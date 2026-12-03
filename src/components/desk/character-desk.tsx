import { useEffect, useMemo, useState } from "react";
import classesJson from "@/lib/vault/data/classes.json";
import customsJson from "@/lib/vault/data/customs.json";
import stationsJson from "@/lib/vault/data/stations.json";
import { CURRENCIES, MARKS, MISSION_STATUS, QUICK_SLOTS, parseCode } from "@/lib/vault/codes";
import type { Expansion } from "@/lib/vault/expand";
import {
  addGear,
  blankItem,
  blankWeapon,
  formatPlay,
  gearCode,
  gearLabel,
  gearList,
  leaf,
  listPlays,
  listResources,
  listSkills,
  maxResources,
  packedItem,
  packedWeapon,
  patchGear,
  patchResource,
  patchSkill,
  readCurrency,
  readGuid,
  readLook,
  readName,
  readSlots,
  removeGear,
  setActiveMission,
  setClassPath,
  setFilteredMissionStatus,
  setMissionStatus,
  splitCodes,
  syncLevelFromXp,
  syncXpFromLevel,
  vehicleSkins,
  writeCurrency,
  writeGuid,
  writeLook,
  writeName,
  writeSlots,
  writeVehicleSkins,
  VEHICLES,
} from "@/lib/vault/edit";
import {
  fieldBytes,
  fieldI32,
  fieldString,
  getBool,
  getI32,
  getMessages,
  getPacked,
  getString,
  getStrings,
  setBool,
  setF32,
  setI32,
  setMessages,
  setPacked,
  setString,
  setStrings,
  type PBField,
} from "@/lib/vault/pb";
import { PLATFORM_LABELS, PLATFORMS, type Platform } from "@/lib/vault/save";
import { SCHEMA } from "@/lib/vault/schema";
import { FieldsEditor } from "./fields";
import { Btn, Check, Row, Section, Select, Stepper, TabBar, TextInput } from "./ui";

type ClassInfo = { path: string; name: string; klass: string; dlc: number | null };
type CustomInfo = { path: string; name: string; type: string; usage: string[] };
type StationInfo = { path: string; name: string; kind: string; dlc: string };

const CLASSES = classesJson as ClassInfo[];
const CUSTOMS = customsJson as CustomInfo[];
const STATIONS = stationsJson as StationInfo[];

const USAGE: Record<string, string> = {
  "GD_Soldier.Character.CharClass_Soldier": "Soldier",
  "GD_Siren.Character.CharClass_Siren": "Siren",
  "GD_Mercenary.Character.CharClass_Mercenary": "Mercenary",
  "GD_Assassin.Character.CharClass_Assassin": "Assassin",
  "GD_Tulip_Mechromancer.Character.CharClass_Mechromancer": "Mechromancer",
  "GD_Lilac_PlayerClass.Character.CharClass_LilacPlayerClass": "Psycho",
};

const TABS = [
  { id: "general", label: "General" },
  { id: "character", label: "Character" },
  { id: "currency", label: "Currency" },
  { id: "travel", label: "Fast Travel" },
  { id: "backpack", label: "Backpack" },
  { id: "bank", label: "Bank" },
  { id: "missions", label: "Missions" },
  { id: "skills", label: "Skills" },
  { id: "ammo", label: "Ammo" },
  { id: "vehicle", label: "Vehicle" },
  { id: "progress", label: "Progress" },
  { id: "raw", label: "Raw" },
];

function assets(type: string, usage: string): { path: string; name: string }[] {
  return [
    { path: "None", name: "None" },
    ...CUSTOMS.filter((item) => item.type === type && (!usage || item.usage.includes(usage))).map((item) => ({
      path: item.path,
      name: item.name,
    })),
  ];
}

function AssetPicker({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { path: string; name: string }[];
  onChange: (path: string) => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const filtered = options
    .filter((item) => !needle || item.name.toLowerCase().includes(needle) || item.path.toLowerCase().includes(needle))
    .slice(0, 250);
  const known = filtered.some((item) => item.path === value) || options.some((item) => item.path === value && !needle);
  return (
    <Row label={label}>
      <div className="flex flex-col gap-2">
        <TextInput value={query} onChange={setQuery} placeholder="Filter" />
        <Select value={known ? value : ""} onChange={onChange}>
          {!known ? <option value={value}>{leaf(value) || "Custom"}</option> : null}
          {filtered.map((item) => (
            <option key={item.path} value={item.path}>
              {item.name}
            </option>
          ))}
        </Select>
        <TextInput mono value={value} onChange={onChange} />
      </div>
    </Row>
  );
}

function GuidField({ fields, onFields }: { fields: PBField[]; onFields: (next: PBField[]) => void }) {
  const stored = readGuid(fields);
  const [text, setText] = useState(stored);
  const [error, setError] = useState("");
  useEffect(() => setText(stored), [stored]);
  return (
    <Row label="Save GUID">
      <TextInput
        mono
        value={text}
        onChange={(value) => {
          setText(value);
          const next = writeGuid(fields, value);
          if (!next) {
            setError(value.replace(/[^0-9a-fA-F]/g, "").length === 0 ? "" : "Use 32 hex digits.");
            return;
          }
          setError("");
          onFields(next);
        }}
      />
      {error ? <p className="mt-1 text-xs text-copper-soft">{error}</p> : null}
    </Row>
  );
}

function GearCard({
  kind,
  index,
  msg,
  onFields,
  fields,
}: {
  kind: "weapon" | "item" | "pweapon" | "pitem" | "bank";
  index: number;
  msg: PBField[];
  fields: PBField[];
  onFields: (next: PBField[]) => void;
}) {
  const serialKind = kind === "pweapon" || kind === "pitem" || kind === "bank";
  const serial = gearCode(msg);
  const [code, setCode] = useState(serial);
  const [error, setError] = useState("");
  useEffect(() => setCode(serial), [serial]);
  const partType = kind === "weapon" ? "WeaponData" : kind === "item" ? "ItemData" : "";
  return (
    <article className="border border-line-dim bg-panel p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">{gearLabel(kind, msg)}</p>
        <div className="flex gap-2">
          <Btn
            onClick={() => {
              void navigator.clipboard?.writeText(gearCode(msg));
            }}
          >
            Copy
          </Btn>
          <Btn onClick={() => onFields(removeGear(fields, kind, index))}>Delete</Btn>
        </div>
      </div>
      {serialKind ? (
        <input
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setError("");
          }}
          onBlur={() => {
            const parsed = parseCode(code);
            if (!parsed) {
              setError("That code could not be read.");
              return;
            }
            onFields(patchGear(fields, kind, index, (row) => fieldReplaceBytes(row, parsed)));
          }}
          placeholder="BL2(…)"
          className="min-h-11 w-full border border-line bg-field px-2 font-mono text-xs text-ink"
        />
      ) : null}
      {error ? <p className="mt-1 text-xs text-copper-soft">{error}</p> : null}
      {kind === "pweapon" || kind === "weapon" ? (
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Row label="Quick slot">
            <Select
              value={String(getI32(msg, kind === "weapon" ? 18 : 2, 0))}
              onChange={(value) =>
                onFields(patchGear(fields, kind, index, (row) => setI32(row, kind === "weapon" ? 18 : 2, Number(value))))
              }
            >
              {QUICK_SLOTS.map((name, slot) => (
                <option key={name} value={slot}>
                  {name}
                </option>
              ))}
            </Select>
          </Row>
          <Row label="Mark">
            <Select
              value={String(getI32(msg, kind === "weapon" ? 19 : 3, 1))}
              onChange={(value) =>
                onFields(patchGear(fields, kind, index, (row) => setI32(row, kind === "weapon" ? 19 : 3, Number(value))))
              }
            >
              {MARKS.map((name, mark) => (
                <option key={name} value={mark}>
                  {name}
                </option>
              ))}
            </Select>
          </Row>
        </div>
      ) : null}
      {kind === "pitem" || kind === "item" ? (
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <Row label="Quantity">
            <Stepper
              value={getI32(msg, kind === "item" ? 15 : 2, 1)}
              min={0}
              onChange={(value) =>
                onFields(patchGear(fields, kind, index, (row) => setI32(row, kind === "item" ? 15 : 2, value)))
              }
            />
          </Row>
          <Row label="Mark">
            <Select
              value={String(getI32(msg, kind === "item" ? 18 : 4, 1))}
              onChange={(value) =>
                onFields(patchGear(fields, kind, index, (row) => setI32(row, kind === "item" ? 18 : 4, Number(value))))
              }
            >
              {MARKS.map((name, mark) => (
                <option key={name} value={mark}>
                  {name}
                </option>
              ))}
            </Select>
          </Row>
          <Check
            label="Equipped"
            checked={getBool(msg, kind === "item" ? 17 : 3, false)}
            onChange={(checked) =>
              onFields(patchGear(fields, kind, index, (row) => setBool(row, kind === "item" ? 17 : 3, checked)))
            }
          />
        </div>
      ) : null}
      {partType ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-copper-soft">Parts</summary>
          <div className="mt-2">
            <FieldsEditor
              typeName={partType}
              fields={msg}
              onChange={(next) => onFields(patchGear(fields, kind, index, () => next))}
            />
          </div>
        </details>
      ) : null}
    </article>
  );
}

function fieldReplaceBytes(row: PBField[], bytes: Uint8Array): PBField[] {
  const rest = row.filter((field) => field.id !== 1);
  return [fieldBytes(1, bytes), ...rest];
}

export function CharacterDesk({
  fields,
  expansion,
  platform,
  layout,
  onFields,
  onExpansion,
  onPlatform,
  onLayout,
}: {
  fields: PBField[];
  expansion: Expansion;
  platform: Platform;
  layout: "sav" | "wizard";
  onFields: (fields: PBField[]) => void;
  onExpansion: (expansion: Expansion) => void;
  onPlatform: (platform: Platform) => void;
  onLayout: (layout: "sav" | "wizard") => void;
}) {
  const [tab, setTab] = useState("general");
  const [paste, setPaste] = useState("");
  const [travelQuery, setTravelQuery] = useState("");
  const [missionQuery, setMissionQuery] = useState("");
  const [playIndex, setPlayIndex] = useState(0);
  const classPath = getString(fields, 1);
  const look = readLook(fields);
  const usage = USAGE[classPath] ?? "";
  const currency = readCurrency(fields);
  const slots = readSlots(fields);
  const plays = listPlays(fields);
  const activePlay = plays[playIndex] ?? plays[0];

  const stations = useMemo(() => {
    const needle = travelQuery.trim().toLowerCase();
    return STATIONS.filter(
      (station) =>
        !needle || station.name.toLowerCase().includes(needle) || station.path.toLowerCase().includes(needle),
    );
  }, [travelQuery]);
  const visited = new Set(getStrings(fields, 16));

  function addPasted(kind: "pweapon" | "pitem" | "bank") {
    const codes = splitCodes(paste);
    let next = fields;
    for (const bytes of codes) {
      const msg = kind === "pweapon" ? packedWeapon(bytes) : kind === "bank" ? [fieldBytes(1, bytes)] : packedItem(bytes);
      next = addGear(next, kind, msg);
    }
    if (codes.length) {
      onFields(next);
      setPaste("");
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TabBar tabs={TABS} value={tab} onChange={setTab} />
      <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
        <div className="mx-auto flex max-w-4xl flex-col gap-3">
          {tab === "general" ? (
            <>
              <Section title="Save">
                <Row label="Platform">
                  <Select value={platform} onChange={(value) => onPlatform(value as Platform)}>
                    {PLATFORMS.map((item) => (
                      <option key={item} value={item}>
                        {PLATFORM_LABELS[item]}
                      </option>
                    ))}
                  </Select>
                </Row>
                {platform === "PS4" ? (
                  <Row label="PS4 file">
                    <div className="flex flex-col gap-1">
                      <Select value={layout} onChange={(value) => onLayout(value as "sav" | "wizard")}>
                        <option value="sav">Decrypted save</option>
                        <option value="wizard">Save Wizard JSON</option>
                      </Select>
                      <p className="text-xs text-dim">
                        Decrypted saves come from Apollo or a save mounter. Save Wizard advanced mode exports JSON.
                        A raw USB backup is still encrypted by the console and cannot be opened here.
                      </p>
                    </div>
                  </Row>
                ) : null}
                <Row label="Save ID">
                  <Stepper value={getI32(fields, 20, 0)} min={0} onChange={(value) => onFields(setI32(fields, 20, value))} />
                </Row>
                <GuidField fields={fields} onFields={onFields} />
                <Row label="Play time">
                  <div className="flex flex-col gap-1">
                    <Stepper
                      value={getI32(fields, 25, 0)}
                      min={0}
                      onChange={(value) => onFields(setI32(fields, 25, value))}
                    />
                    <p className="text-xs text-dim">{formatPlay(getI32(fields, 25, 0))} stored as seconds</p>
                  </div>
                </Row>
                <Row label="Last saved">
                  <TextInput value={getString(fields, 26)} onChange={(value) => onFields(setString(fields, 26, value))} />
                </Row>
              </Section>
              <Section title="Progress flags">
                <Row label="Playthroughs done">
                  <Stepper value={getI32(fields, 7, 0)} min={0} max={20} onChange={(value) => onFields(setI32(fields, 7, value))} />
                </Row>
                <Row label="Last playthrough">
                  <Stepper value={getI32(fields, 49, 0)} min={0} max={2} onChange={(value) => onFields(setI32(fields, 49, value))} />
                </Row>
                <Check
                  label="Has entered UVHM"
                  checked={expansion.playedThree !== null && expansion.playedThree !== 0}
                  onChange={(checked) =>
                    onExpansion({ ...expansion, playedThree: checked ? expansion.playedThree || 1 : null })
                  }
                />
                <Row label="Overpower level">
                  <Stepper
                    value={expansion.overpower}
                    min={0}
                    max={10}
                    onChange={(overpower) => onExpansion({ ...expansion, overpower })}
                  />
                </Row>
                <Row label="Last OP choice">
                  <Stepper
                    value={expansion.lastOpChoice}
                    min={0}
                    max={10}
                    onChange={(lastOpChoice) => onExpansion({ ...expansion, lastOpChoice })}
                  />
                </Row>
                <Row label="Golden keys noted">
                  <Stepper value={getI32(fields, 48, 0)} min={0} onChange={(value) => onFields(setI32(fields, 48, value))} />
                </Row>
                <Row label="Challenge resets">
                  <Stepper value={getI32(fields, 42, 0)} min={0} onChange={(value) => onFields(setI32(fields, 42, value))} />
                </Row>
                <Check
                  label="Badass mode save"
                  checked={getBool(fields, 31, false)}
                  onChange={(checked) => onFields(setBool(fields, 31, checked))}
                />
                <Check
                  label="Action skill disabled"
                  checked={getBool(fields, 55, false)}
                  onChange={(checked) => onFields(setBool(fields, 55, checked))}
                />
                <Check
                  label="Received starter gun"
                  checked={getBool(fields, 51, false)}
                  onChange={(checked) => onFields(setBool(fields, 51, checked))}
                />
              </Section>
              <Section title="Backpack size">
                <Row label="Backpack slots">
                  <Stepper
                    value={slots.backpack}
                    min={0}
                    max={200}
                    onChange={(backpack) => onFields(writeSlots(fields, { ...slots, backpack }))}
                  />
                </Row>
                <Row label="Weapon slots">
                  <Stepper
                    value={slots.weapons}
                    min={0}
                    max={20}
                    onChange={(weapons) => onFields(writeSlots(fields, { ...slots, weapons }))}
                  />
                </Row>
                <Row label="Quick slots">
                  <Stepper
                    value={slots.quick}
                    min={0}
                    max={8}
                    onChange={(quick) => onFields(writeSlots(fields, { ...slots, quick }))}
                  />
                </Row>
                <Row label="Max bank slots">
                  <Stepper value={getI32(fields, 56, 0)} min={0} max={40} onChange={(value) => onFields(setI32(fields, 56, value))} />
                </Row>
              </Section>
            </>
          ) : null}

          {tab === "character" ? (
            <Section title="Character">
              <Row label="Class">
                <Select
                  value={classPath}
                  onChange={(path) => {
                    const info = CLASSES.find((item) => item.path === path);
                    onFields(setClassPath(fields, path, info?.dlc ?? null));
                  }}
                >
                  {!CLASSES.some((item) => item.path === classPath) ? (
                    <option value={classPath}>{leaf(classPath) || "Custom"}</option>
                  ) : null}
                  {CLASSES.map((item) => (
                    <option key={item.path} value={item.path}>
                      {item.name} · {item.klass}
                    </option>
                  ))}
                </Select>
              </Row>
              <Row label="Name">
                <TextInput value={readName(fields)} onChange={(value) => onFields(writeName(fields, value))} />
              </Row>
              <Row label="Experience level">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="flex-1">
                    <Stepper
                      value={getI32(fields, 2, 1)}
                      min={1}
                      max={80}
                      onChange={(value) => onFields(setI32(fields, 2, value))}
                    />
                  </div>
                  <Btn onClick={() => onFields(syncXpFromLevel(fields))}>Sync XP</Btn>
                </div>
              </Row>
              <Row label="Experience points">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="flex-1">
                    <Stepper value={getI32(fields, 3, 0)} min={0} onChange={(value) => onFields(setI32(fields, 3, value))} />
                  </div>
                  <Btn onClick={() => onFields(syncLevelFromXp(fields))}>Sync level</Btn>
                </div>
              </Row>
              <Row label="Skill points">
                <Stepper value={getI32(fields, 4, 0)} min={0} onChange={(value) => onFields(setI32(fields, 4, value))} />
              </Row>
              <Row label="Specialist points">
                <Stepper value={getI32(fields, 5, 0)} min={0} onChange={(value) => onFields(setI32(fields, 5, value))} />
              </Row>
              <AssetPicker
                label="Head"
                value={look.head}
                options={assets("Head", usage)}
                onChange={(head) => onFields(writeLook(fields, head, look.skin))}
              />
              <AssetPicker
                label="Skin"
                value={look.skin}
                options={assets("Skin", usage)}
                onChange={(skin) => onFields(writeLook(fields, look.head, skin))}
              />
            </Section>
          ) : null}

          {tab === "currency" ? (
            <>
              <Section title="Currency">
                {CURRENCIES.map((label, index) =>
                  label === "Reserved" ? null : (
                    <Row key={`${label}-${index}`} label={label}>
                      <Stepper
                        value={currency[index] ?? 0}
                        min={0}
                        onChange={(value) => {
                          const next = [...currency];
                          next[index] = value;
                          onFields(writeCurrency(fields, next));
                        }}
                      />
                    </Row>
                  ),
                )}
                <Btn
                  onClick={() => {
                    const next = [...currency];
                    next[0] = 99999999;
                    next[1] = 99999999;
                    next[2] = 999999;
                    next[4] = 999999;
                    onFields(writeCurrency(fields, next));
                  }}
                >
                  Max main currencies
                </Btn>
              </Section>
              <Section title="Black market upgrades">
                {getPacked(fields, 36).map((value, index) => (
                  <Row key={index} label={`Upgrade ${index + 1}`}>
                    <Stepper
                      value={value}
                      min={0}
                      max={20}
                      onChange={(nextValue) => {
                        const values = getPacked(fields, 36);
                        values[index] = nextValue;
                        onFields(setPacked(fields, 36, values));
                      }}
                    />
                  </Row>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Btn
                    onClick={() => {
                      const values = getPacked(fields, 36);
                      onFields(setPacked(fields, 36, values.map(() => 8)));
                    }}
                  >
                    Set all to 8
                  </Btn>
                  <Btn onClick={() => onFields(setPacked(fields, 36, [...getPacked(fields, 36), 0]))}>Add upgrade</Btn>
                </div>
              </Section>
            </>
          ) : null}

          {tab === "travel" ? (
            <Section title="Fast travel">
              <Row label="Last visited">
                <TextInput value={getString(fields, 17)} onChange={(value) => onFields(setString(fields, 17, value))} />
              </Row>
              <div className="flex flex-wrap gap-2">
                <Btn onClick={() => onFields(setStrings(fields, 16, STATIONS.map((station) => station.path)))}>Check all</Btn>
                <Btn onClick={() => onFields(setStrings(fields, 16, []))}>Uncheck all</Btn>
              </div>
              <TextInput value={travelQuery} onChange={setTravelQuery} placeholder="Filter stations" />
              <div className="flex flex-col">
                {stations.map((station) => (
                  <Check
                    key={station.path}
                    label={`${station.name}${station.dlc ? " · DLC" : ""}`}
                    checked={visited.has(station.path)}
                    onChange={(checked) => {
                      const next = new Set(getStrings(fields, 16));
                      if (checked) next.add(station.path);
                      else next.delete(station.path);
                      onFields(setStrings(fields, 16, [...next]));
                    }}
                  />
                ))}
              </div>
            </Section>
          ) : null}

          {tab === "backpack" || tab === "bank" ? (
            <Section title={tab === "bank" ? "Bank" : "Backpack"}>
              <textarea
                value={paste}
                onChange={(event) => setPaste(event.target.value)}
                rows={3}
                placeholder="Paste one or more BL2(…) codes"
                className="w-full border border-line bg-field p-2 font-mono text-xs text-ink"
              />
              <div className="flex flex-wrap gap-2">
                {tab === "backpack" ? (
                  <>
                    <Btn onClick={() => addPasted("pweapon")}>Add weapons</Btn>
                    <Btn onClick={() => addPasted("pitem")}>Add items</Btn>
                    <Btn onClick={() => onFields(addGear(fields, "weapon", blankWeapon()))}>New weapon parts</Btn>
                    <Btn onClick={() => onFields(addGear(fields, "item", blankItem()))}>New item parts</Btn>
                  </>
                ) : (
                  <Btn onClick={() => addPasted("bank")}>Add to bank</Btn>
                )}
              </div>
              {tab === "backpack" ? (
                <>
                  <GearGroup kind="pweapon" title="Packed weapons" fields={fields} onFields={onFields} />
                  <GearGroup kind="weapon" title="Unpacked weapons" fields={fields} onFields={onFields} />
                  <GearGroup kind="pitem" title="Packed items" fields={fields} onFields={onFields} />
                  <GearGroup kind="item" title="Unpacked items" fields={fields} onFields={onFields} />
                </>
              ) : (
                <GearGroup kind="bank" title="Bank slots" fields={fields} onFields={onFields} />
              )}
            </Section>
          ) : null}

          {tab === "missions" && activePlay ? (
            <Section title="Missions">
              <Row label="Playthrough">
                <Select value={String(activePlay.playIndex)} onChange={(value) => setPlayIndex(Number(value))}>
                  {plays.map((play) => (
                    <option key={play.playIndex} value={play.playIndex}>
                      {play.number === 0 ? "Normal" : play.number === 1 ? "TVHM" : `Playthrough ${play.number + 1}`} (
                      {play.missions.length})
                    </option>
                  ))}
                </Select>
              </Row>
              <Row label="Active mission">
                <TextInput
                  value={activePlay.active}
                  onChange={(value) => onFields(setActiveMission(fields, activePlay.playIndex, value))}
                />
              </Row>
              <TextInput value={missionQuery} onChange={setMissionQuery} placeholder="Filter missions" />
              <div className="flex flex-wrap gap-2">
                {MISSION_STATUS.map((label, status) => (
                  <Btn
                    key={label}
                    onClick={() => onFields(setFilteredMissionStatus(fields, activePlay.playIndex, missionQuery, status))}
                  >
                    {`Set filtered: ${label}`}
                  </Btn>
                ))}
              </div>
              <MissionList fields={fields} play={activePlay} query={missionQuery} onFields={onFields} />
            </Section>
          ) : null}
          {tab === "missions" && !activePlay ? <p className="text-sm text-muted">This save has no mission log yet.</p> : null}

          {tab === "skills" ? (
            <Section title="Skills">
              <Btn
                onClick={() =>
                  onFields(
                    setMessages(fields, 8, [...getMessages(fields, 8), [fieldString(1, ""), fieldI32(2, 0), fieldI32(3, 0), fieldI32(4, 0)]]),
                  )
                }
              >
                Add skill
              </Btn>
              {listSkills(fields).map((skill) => (
                <article key={skill.index} className="grid gap-2 border border-line-dim p-2">
                  <TextInput
                    mono
                    value={skill.name}
                    onChange={(value) => onFields(patchSkill(fields, skill.index, (row) => setString(row, 1, value)))}
                  />
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Row label="Grade">
                      <Stepper
                        value={skill.grade}
                        min={0}
                        max={10}
                        onChange={(value) => onFields(patchSkill(fields, skill.index, (row) => setI32(row, 2, value)))}
                      />
                    </Row>
                    <Row label="Points">
                      <Stepper
                        value={skill.points}
                        min={0}
                        onChange={(value) => onFields(patchSkill(fields, skill.index, (row) => setI32(row, 3, value)))}
                      />
                    </Row>
                    <Row label="Slot">
                      <Stepper
                        value={skill.slot}
                        onChange={(value) => onFields(patchSkill(fields, skill.index, (row) => setI32(row, 4, value)))}
                      />
                    </Row>
                  </div>
                  <Btn
                    onClick={() =>
                      onFields(setMessages(fields, 8, getMessages(fields, 8).filter((_, index) => index !== skill.index)))
                    }
                  >
                    Delete
                  </Btn>
                </article>
              ))}
            </Section>
          ) : null}

          {tab === "ammo" ? (
            <Section title="Ammo pools">
              <Btn onClick={() => onFields(maxResources(fields))}>Fill every pool</Btn>
              {listResources(fields).length === 0 ? (
                <p className="text-sm text-muted">No ammo pools are stored yet. They appear after the character has picked up ammo.</p>
              ) : null}
              {listResources(fields).map((resource) => (
                <article key={resource.index} className="grid gap-2 border border-line-dim p-2">
                  <p className="text-sm">{leaf(resource.resource) || resource.resource || "Pool"}</p>
                  <Row label="Amount">
                    <Stepper
                      value={resource.amount}
                      min={0}
                      digits={0}
                      onChange={(value) => onFields(patchResource(fields, resource.index, (row) => setF32(row, 3, value)))}
                    />
                  </Row>
                  <Row label="Upgrade">
                    <Stepper
                      value={resource.upgrade}
                      min={0}
                      max={20}
                      onChange={(value) => onFields(patchResource(fields, resource.index, (row) => setI32(row, 4, value)))}
                    />
                  </Row>
                </article>
              ))}
            </Section>
          ) : null}

          {tab === "vehicle" ? (
            <Section title="Vehicle skins">
              {VEHICLES.map((vehicle) => {
                const skins = vehicleSkins(fields, vehicle.family);
                return (
                  <div key={vehicle.key} className="flex flex-col gap-2 border border-line-dim p-2">
                    <h3 className="text-sm font-medium">{vehicle.label}</h3>
                    <AssetPicker
                      label="Skin 1"
                      value={skins[0] || "None"}
                      options={assets("Skin", vehicle.usage)}
                      onChange={(path) => onFields(writeVehicleSkins(fields, vehicle.family, [path, skins[1] || "None", ...skins.slice(2)]))}
                    />
                    <AssetPicker
                      label="Skin 2"
                      value={skins[1] || "None"}
                      options={assets("Skin", vehicle.usage)}
                      onChange={(path) => onFields(writeVehicleSkins(fields, vehicle.family, [skins[0] || "None", path, ...skins.slice(2)]))}
                    />
                  </div>
                );
              })}
            </Section>
          ) : null}

          {tab === "progress" ? (
            <>
              <Section title="Lockouts">
                <p className="text-sm text-muted">{getMessages(fields, 43).length} lockout timers.</p>
                <Btn onClick={() => onFields(setMessages(fields, 43, []))}>Clear lockouts</Btn>
              </Section>
              <Section title="Challenges">
                <p className="text-sm text-muted">{getMessages(fields, 38).length} challenge records. Names stay as stored paths.</p>
                <div className="flex max-h-80 flex-col gap-1 overflow-y-auto">
                  {getMessages(fields, 38).slice(0, 80).map((row, index) => (
                    <p key={`${getString(row, 1)}-${index}`} className="truncate font-mono text-xs text-muted">
                      {leaf(getString(row, 1))}
                    </p>
                  ))}
                </div>
              </Section>
              <Section title="World">
                <p className="text-sm text-muted">
                  {getStrings(fields, 46).length} fully explored areas · {getMessages(fields, 30).length} discoveries
                </p>
              </Section>
            </>
          ) : null}

          {tab === "raw" ? (
            <Section title="Every save field">
              <p className="text-sm text-muted">
                Open a group to edit it. This is the full save record, including fields the other tabs summarize.
              </p>
              <FieldsEditor typeName="Save" fields={fields} onChange={onFields} />
              <p className="text-xs text-dim">Schema groups: {Object.keys(SCHEMA).length}</p>
            </Section>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function GearGroup({
  kind,
  title,
  fields,
  onFields,
}: {
  kind: "weapon" | "item" | "pweapon" | "pitem" | "bank";
  title: string;
  fields: PBField[];
  onFields: (next: PBField[]) => void;
}) {
  const rows = gearList(fields, kind);
  if (rows.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-semibold tracking-widest text-muted uppercase">
        {title} ({rows.length})
      </h3>
      {rows.map((msg, index) => (
        <GearCard key={`${kind}-${index}`} kind={kind} index={index} msg={msg} fields={fields} onFields={onFields} />
      ))}
    </div>
  );
}

function MissionList({
  fields,
  play,
  query,
  onFields,
}: {
  fields: PBField[];
  play: { playIndex: number; missions: { index: number; name: string; status: number }[] };
  query: string;
  onFields: (next: PBField[]) => void;
}) {
  const needle = query.trim().toLowerCase();
  const rows = play.missions.filter((mission) => !needle || mission.name.toLowerCase().includes(needle)).slice(0, 80);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-dim">
        Showing {rows.length} of {play.missions.filter((mission) => !needle || mission.name.toLowerCase().includes(needle)).length}
      </p>
      {rows.map((mission) => (
        <div key={mission.index} className="grid items-center gap-2 border border-line-dim p-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <p className="truncate text-sm" title={mission.name}>
            {leaf(mission.name) || mission.name}
          </p>
          <Select
            value={String(mission.status)}
            onChange={(value) => onFields(setMissionStatus(fields, play.playIndex, mission.index, Number(value)))}
          >
            {MISSION_STATUS.map((label, status) => (
              <option key={label} value={status}>
                {label}
              </option>
            ))}
            {!MISSION_STATUS[mission.status] ? <option value={mission.status}>Status {mission.status}</option> : null}
          </Select>
        </div>
      ))}
    </div>
  );
}
