import { useEffect, useRef, useState } from "react";
import { closeSave, openSave, type Expansion } from "@/lib/vault/expand";
import { newProfile, profilePlainSize, PS_PROFILE_LIMIT, readProfile, writeProfile, type Game, type ProfileDoc } from "@/lib/vault/profile";
import { CLASSES } from "@/lib/vault/codes";
import { createNewSave, detectSave, PLATFORM_LABELS, saveSummary, writeSave, type Platform } from "@/lib/vault/save";
import { fieldsToWizard, looksLikeWizard, readWizard, wizardFileName } from "@/lib/vault/wizard";
import { fieldBytes, type PBField } from "@/lib/vault/pb";
import { addGear, packedWeapon, splitCodes } from "@/lib/vault/edit";
import { CharacterDesk } from "./character-desk";
import { LibraryDesk } from "./library-desk";
import { ProfileDesk } from "./profile-desk";
import { Btn } from "./ui";

type ProfileState = ProfileDoc & { dirty: boolean };
type CharacterState = {
  fields: PBField[];
  expansion: Expansion;
  platform: Platform;
  layout: "sav" | "wizard";
  wizardRaw: Record<string, unknown> | null;
  fileName: string;
  note: string;
  dirty: boolean;
};

function bytesToBase64(bytes: Uint8Array) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function download(bytes: Uint8Array, fileName: string) {
  const native = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  if (native) {
    const { Directory, Filesystem } = await import("@capacitor/filesystem");
    const { Share } = await import("@capacitor/share");
    const safeName = fileName.replace(/[^\w.\- ()]+/g, "_") || "vault-save.sav";
    const written = await Filesystem.writeFile({
      path: safeName,
      data: bytesToBase64(bytes),
      directory: Directory.Cache,
    });
    await Share.share({
      title: safeName,
      files: [written.uri],
      dialogTitle: "Save file",
    });
    return;
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

const RAW_XCIER = "https://raw.githubusercontent.com/xcier/Project-2/main/";

function xcierUrl(path: string) {
  return RAW_XCIER + path.split("/").map(encodeURIComponent).join("/");
}

export function VaultPipe() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"profile" | "character" | "library">("profile");
  const [profile, setProfile] = useState<ProfileState | null>(null);
  const [character, setCharacter] = useState<CharacterState | null>(null);
  const [status, setStatus] = useState("Open a profile.bin or a character save. Nothing is uploaded.");
  const [about, setAbout] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);

  const activeDirty =
    mode === "profile" ? profile?.dirty : mode === "character" ? character?.dirty : character?.dirty ?? profile?.dirty;
  const activeName =
    mode === "profile" ? profile?.fileName : mode === "character" ? character?.fileName : character?.fileName || profile?.fileName;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key.toLowerCase() === "o") {
        event.preventDefault();
        inputRef.current?.click();
      }
      if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveActive();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function discardOk(dirty: boolean | undefined) {
    if (!dirty) return true;
    return window.confirm("Discard unsaved changes in this file?");
  }

  async function openFile(file: File) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    await openBytes(bytes, file.name);
  }

  async function openBytes(bytes: Uint8Array, fileName: string) {
    if (looksLikeWizard(bytes)) {
      try {
        const text = new TextDecoder().decode(bytes).replace(/^\uFEFF/, "");
        const raw = JSON.parse(text) as Record<string, unknown>;
        if (typeof raw.player_class === "string") {
          const save = readWizard(bytes);
          const opened = openSave(save.fields);
          if (!discardOk(character?.dirty)) return;
          setCharacter({
            fields: opened.fields,
            expansion: opened.expansion,
            platform: "PS4",
            layout: "wizard",
            wizardRaw: raw,
            fileName,
            note: "Save Wizard advanced-mode file.",
            dirty: false,
          });
          setMode("character");
          setStatus(`${saveSummary(opened.fields)} · PlayStation 4 Save Wizard JSON. Download writes JSON for Advanced mode.`);
          return;
        }
      } catch (error) {
        setStatus(error instanceof Error ? error.message : "That JSON could not be opened.");
        return;
      }
    }
    try {
      const save = await detectSave(bytes);
      const opened = openSave(save.fields);
      if (!discardOk(character?.dirty)) return;
      setCharacter({
        fields: opened.fields,
        expansion: opened.expansion,
        platform: save.platform,
        layout: "sav",
        wizardRaw: null,
        fileName,
        note: save.note,
        dirty: false,
      });
      setMode("character");
      setStatus(save.note || `${saveSummary(opened.fields)} · ${PLATFORM_LABELS[save.platform]}`);
      return;
    } catch {
      /* try profile */
    }
    try {
      const opened = await readProfile(bytes, fileName);
      if (!discardOk(profile?.dirty)) return;
      setProfile({ ...opened, dirty: false });
      setMode("profile");
      setStatus(opened.warning || `${opened.game} profile · ${opened.entries.length} settings`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "That file could not be opened.");
    }
  }

  async function fetchXcier(path: string, fileName: string, kind: "sav" | "zip") {
    setBusy(true);
    setStatus(kind === "zip" ? `Downloading ${fileName}…` : `Opening ${fileName}…`);
    try {
      const response = await fetch(xcierUrl(path));
      if (!response.ok) throw new Error("That Xcier save could not be downloaded.");
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (kind === "zip") {
        await download(bytes, fileName);
        setStatus(`${fileName} downloaded. Import it with Save Wizard, then open the decrypted save or advanced-mode JSON here.`);
        return;
      }
      await openBytes(bytes, fileName);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "That Xcier save could not be opened.");
    } finally {
      setBusy(false);
    }
  }

  function addLibraryCodes(codes: string[], dest: "backpack" | "bank") {
    if (!character) {
      setStatus("Open or create a character save first. Sapphire codes go into that backpack or bank.");
      setMode("character");
      return;
    }
    const parsed = splitCodes(codes.join("\n"));
    if (parsed.length === 0) {
      setStatus("Those codes could not be read.");
      return;
    }
    let fields = character.fields;
    for (const bytes of parsed) {
      const msg = dest === "backpack" ? packedWeapon(bytes) : [fieldBytes(1, bytes)];
      fields = addGear(fields, dest === "backpack" ? "pweapon" : "bank", msg);
    }
    setCharacter({ ...character, fields, dirty: true });
    setStatus(`Added ${parsed.length} ${parsed.length === 1 ? "code" : "codes"} to the ${dest}.`);
  }

  function newProfileFile(game: Game) {
    if (!discardOk(profile?.dirty)) return;
    const doc = newProfile(game);
    setProfile({ ...doc, dirty: true });
    setMode("profile");
    setStatus(`New ${game} profile. Save it when you are done.`);
  }

  function newCharacter(path: string) {
    if (!discardOk(character?.dirty)) return;
    const name = CLASSES.find((item) => item.path === path)?.name ?? "Vault";
    const opened = openSave(createNewSave(path, name));
    setCharacter({
      fields: opened.fields,
      expansion: opened.expansion,
      platform: "PC",
      layout: "sav",
      wizardRaw: null,
      fileName: "Save0001.sav",
      note: "",
      dirty: true,
    });
    setMode("character");
    setStatus(`New ${name} save on PC.`);
  }

  async function saveActive() {
    try {
      if (mode === "profile" || (mode === "library" && !character)) {
        if (!profile) return;
        const plain = profilePlainSize(profile.entries);
        if (profile.compression === "zlib" && plain > PS_PROFILE_LIMIT) {
          setStatus(
            `This profile is ${plain} bytes uncompressed. PlayStation 4 and Vita reject profiles over ${PS_PROFILE_LIMIT}, so this download will not load.`,
          );
          return;
        }
        const bytes = await writeProfile(profile);
        await download(bytes, profile.fileName || "profile.bin");
        setProfile({ ...profile, dirty: false });
        setStatus(
          profile.compression === "zlib"
            ? "PlayStation 4 / Vita profile downloaded."
            : "Profile downloaded.",
        );
        return;
      }
      if (!character) return;
      const closed = closeSave(character.fields, character.expansion);
      if (character.platform === "PS4" && character.layout === "wizard") {
        const json = JSON.stringify(fieldsToWizard(closed, character.wizardRaw));
        await download(new TextEncoder().encode(json), wizardFileName(character.fileName));
        setCharacter({ ...character, dirty: false });
        setStatus("PlayStation 4 Save Wizard JSON downloaded. Import it in Advanced mode.");
        return;
      }
      const bytes = await writeSave(closed, character.platform);
      const fileName = character.fileName.toLowerCase().endsWith(".json")
        ? character.fileName.replace(/\.json$/i, ".sav")
        : character.fileName || "Save0001.sav";
      await download(bytes, fileName);
      setCharacter({ ...character, dirty: false, fileName });
      setStatus(`Character save downloaded for ${PLATFORM_LABELS[character.platform]}.`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not write that file.");
    }
  }

  return (
    <main
      className="mx-auto flex h-dvh max-w-6xl flex-col p-2 sm:p-4"
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        const file = event.dataTransfer.files[0];
        if (file) void openFile(file);
      }}
    >
      <section className={`flex min-h-0 flex-1 flex-col border bg-bg ${dragOver ? "border-copper-soft" : "border-copper"}`}>
        <header className="flex flex-wrap items-center gap-2 bg-copper px-3 py-2 text-ink">
          <h1 className="text-sm font-semibold tracking-[0.18em]">VAULT PIPE</h1>
          <div className="ml-auto flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setMode("profile")}
              className={`min-h-11 px-3 text-xs font-semibold tracking-widest uppercase ${mode === "profile" ? "bg-ink text-copper-deep" : "border border-ink/70"}`}
            >
              Profile
            </button>
            <button
              type="button"
              onClick={() => setMode("character")}
              className={`min-h-11 px-3 text-xs font-semibold tracking-widest uppercase ${mode === "character" ? "bg-ink text-copper-deep" : "border border-ink/70"}`}
            >
              Character
            </button>
            <button
              type="button"
              onClick={() => setMode("library")}
              className={`min-h-11 px-3 text-xs font-semibold tracking-widest uppercase ${mode === "library" ? "bg-ink text-copper-deep" : "border border-ink/70"}`}
            >
              Library
            </button>
          </div>
        </header>
        <div className="flex flex-wrap items-center gap-2 border-b border-line-dim px-3 py-2">
          <p className="min-w-0 flex-1 truncate text-sm text-muted">
            {activeName ? `${activeName}${activeDirty ? " · unsaved" : ""}` : "No file open"}
          </p>
          <div className="flex flex-wrap gap-2">
            {mode === "profile" ? (
              <Btn onClick={() => newProfileFile(profile?.game ?? "BL2")}>New</Btn>
            ) : mode === "character" ? (
              <SelectNew onNew={newCharacter} />
            ) : null}
            <Btn onClick={() => inputRef.current?.click()}>Open</Btn>
            <Btn disabled={mode === "profile" ? !profile : mode === "character" ? !character : !character && !profile} onClick={() => void saveActive()}>
              Save
            </Btn>
          </div>
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void openFile(file);
            }}
          />
        </div>
        {status ? <p className="border-b border-line-dim px-3 py-2 text-sm text-muted">{status}</p> : null}
        {mode === "profile" && profile ? (
          <ProfileDesk
            game={profile.game}
            entries={profile.entries}
            onGame={(game) => setProfile({ ...profile, game, dirty: true })}
            compression={profile.compression}
            onCompression={(compression) => setProfile({ ...profile, compression, dirty: true })}
            onEntries={(entries) => setProfile({ ...profile, entries, dirty: true })}
          />
        ) : null}
        {mode === "character" && character ? (
          <CharacterDesk
            fields={character.fields}
            expansion={character.expansion}
            platform={character.platform}
            layout={character.layout}
            onFields={(next) => setCharacter({ ...character, fields: next, dirty: true })}
            onExpansion={(expansion) => setCharacter({ ...character, expansion, dirty: true })}
            onPlatform={(next) => setCharacter({ ...character, platform: next, dirty: true })}
            onLayout={(layout) => setCharacter({ ...character, layout, dirty: true })}
          />
        ) : null}
        {mode === "profile" && !profile ? <Empty kind="profile" onOpen={() => inputRef.current?.click()} onNew={() => newProfileFile("BL2")} /> : null}
        {mode === "character" && !character ? (
          <Empty kind="character" onOpen={() => inputRef.current?.click()} onNew={() => newCharacter(CLASSES[0]!.path)} />
        ) : null}
        {mode === "library" ? (
          <LibraryDesk
            busy={busy}
            onOpenSave={(path, fileName) => void fetchXcier(path, fileName, "sav")}
            onDownloadSave={(path, fileName) => void fetchXcier(path, fileName, "zip")}
            onAddCodes={addLibraryCodes}
          />
        ) : null}
        <footer className="border-t border-line-dim px-3 py-2">
          <button type="button" className="text-xs text-dim underline" onClick={() => setAbout((open) => !open)}>
            About this editor
          </button>
          {about ? (
            <p className="mt-2 max-w-3xl text-xs leading-5 text-muted">
              Altered editor. This is not Gibbed SaveEdit and not Bagpipe. Character files follow the Willow save
              format those tools use, including the hidden overpower and eridium rows. PlayStation 4 characters open from a
              decrypted save or from Save Wizard advanced-mode JSON. Profiles follow the profile.bin layout:
              customizations, keys, stash codes, Badass Rank, and the fourteen bonuses. A PlayStation 4 or Vita profile
              uses zlib and must stay under 9000 uncompressed bytes. Files stay on this device until you download them.
            </p>
          ) : null}
        </footer>
      </section>
    </main>
  );
}

function Empty({ kind, onOpen, onNew }: { kind: "profile" | "character"; onOpen: () => void; onNew: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-start justify-center gap-4 px-6 py-10">
      <h2 className="text-2xl font-semibold tracking-wide">{kind === "profile" ? "Profile" : "Character"}</h2>
      <p className="max-w-md text-sm leading-6 text-muted">
        {kind === "profile"
          ? "Open a profile.bin from Borderlands 2, the Pre-Sequel, or Tiny Tina. PC and Xbox 360 profiles use LZO. PlayStation 4 and Vita profiles use zlib. The Main tab matches the Bagpipe layout."
          : "Open a character save from PC, Xbox 360, PlayStation 3, PlayStation 4, Vita, Shield, or Switch. PS4 files can be a decrypted save or a Save Wizard advanced-mode JSON. The tabs follow the ProtoGibbed editor."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Btn onClick={onOpen}>Open</Btn>
        <Btn onClick={onNew}>New</Btn>
      </div>
    </div>
  );
}

function SelectNew({ onNew }: { onNew: (path: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <Btn onClick={() => setOpen((value) => !value)}>New</Btn>
      {open ? (
        <div className="absolute right-0 z-10 mt-1 min-w-40 border border-line bg-panel p-1">
          {CLASSES.map((item) => (
            <button
              key={item.path}
              type="button"
              className="block min-h-11 w-full px-3 text-left text-sm hover:bg-copper/30"
              onClick={() => {
                setOpen(false);
                onNew(item.path);
              }}
            >
              {item.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
