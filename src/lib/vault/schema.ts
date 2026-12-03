/* Schema ported from Gibbed.Borderlands2 ProtoBufFormats (altered; not the original software). */
export type FieldDef = { id: number; name: string; kind: string };
export const SCHEMA: Record<string, FieldDef[]> = 
{
  "BankSlot": [
    {
      "id": 1,
      "name": "InventorySerialNumber",
      "kind": "bytes"
    }
  ],
  "ChallengeData": [
    {
      "id": 1,
      "name": "Challenge",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "IsFromDLC",
      "kind": "bool"
    },
    {
      "id": 3,
      "name": "DLCPackageId",
      "kind": "i32"
    }
  ],
  "ChosenVehicleCustomization": [
    {
      "id": 1,
      "name": "Family",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Customizations",
      "kind": "repStr"
    }
  ],
  "Color": [
    {
      "id": 1,
      "name": "A",
      "kind": "i32"
    },
    {
      "id": 2,
      "name": "R",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "G",
      "kind": "i32"
    },
    {
      "id": 4,
      "name": "B",
      "kind": "i32"
    }
  ],
  "DLCExpansionData": [
    {
      "id": 1,
      "name": "Tag",
      "kind": "i32"
    },
    {
      "id": 2,
      "name": "Data",
      "kind": "repMsg:byte"
    }
  ],
  "SaveGuid": [
    {
      "id": 1,
      "name": "A",
      "kind": "fixed32"
    },
    {
      "id": 2,
      "name": "B",
      "kind": "fixed32"
    },
    {
      "id": 3,
      "name": "C",
      "kind": "fixed32"
    },
    {
      "id": 4,
      "name": "D",
      "kind": "fixed32"
    }
  ],
  "GoldenKeys": [
    {
      "id": 1,
      "name": "Unknown1",
      "kind": "i32"
    },
    {
      "id": 2,
      "name": "Unknown2",
      "kind": "i32"
    }
  ],
  "InventorySlotData": [
    {
      "id": 1,
      "name": "InventorySlotMax",
      "kind": "i32"
    },
    {
      "id": 2,
      "name": "WeaponReadyMax",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "NumQuickSlotsFlourished",
      "kind": "i32"
    }
  ],
  "ItemData": [
    {
      "id": 1,
      "name": "Balance",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Type",
      "kind": "str"
    },
    {
      "id": 3,
      "name": "AlphaPart",
      "kind": "str"
    },
    {
      "id": 4,
      "name": "BetaPart",
      "kind": "str"
    },
    {
      "id": 5,
      "name": "GammaPart",
      "kind": "str"
    },
    {
      "id": 6,
      "name": "DeltaPart",
      "kind": "str"
    },
    {
      "id": 7,
      "name": "EpsilonPart",
      "kind": "str"
    },
    {
      "id": 8,
      "name": "ZetaPart",
      "kind": "str"
    },
    {
      "id": 9,
      "name": "EtaPart",
      "kind": "str"
    },
    {
      "id": 10,
      "name": "ThetaPart",
      "kind": "str"
    },
    {
      "id": 11,
      "name": "MaterialPart",
      "kind": "str"
    },
    {
      "id": 12,
      "name": "Manufacturer",
      "kind": "str"
    },
    {
      "id": 13,
      "name": "PrefixPart",
      "kind": "str"
    },
    {
      "id": 14,
      "name": "TitlePart",
      "kind": "str"
    },
    {
      "id": 15,
      "name": "Quantity",
      "kind": "i32"
    },
    {
      "id": 16,
      "name": "ManufacturerGradeIndex",
      "kind": "i32"
    },
    {
      "id": 17,
      "name": "Equipped",
      "kind": "bool"
    },
    {
      "id": 18,
      "name": "Mark",
      "kind": "i32"
    }
  ],
  "ItemMemento": [
    {
      "id": 1,
      "name": "Unknown1",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Unknown2",
      "kind": "str"
    },
    {
      "id": 3,
      "name": "Unknown3",
      "kind": "str"
    },
    {
      "id": 4,
      "name": "Unknown4",
      "kind": "i32"
    },
    {
      "id": 5,
      "name": "Unknown5",
      "kind": "str"
    },
    {
      "id": 6,
      "name": "Unknown6",
      "kind": "str"
    },
    {
      "id": 7,
      "name": "Unknown7",
      "kind": "str"
    },
    {
      "id": 8,
      "name": "Unknown8",
      "kind": "str"
    },
    {
      "id": 9,
      "name": "Unknown9",
      "kind": "str"
    },
    {
      "id": 10,
      "name": "Unknown10",
      "kind": "str"
    },
    {
      "id": 11,
      "name": "Unknown11",
      "kind": "str"
    },
    {
      "id": 12,
      "name": "Unknown12",
      "kind": "str"
    },
    {
      "id": 13,
      "name": "Unknown13",
      "kind": "str"
    },
    {
      "id": 14,
      "name": "Unknown14",
      "kind": "str"
    },
    {
      "id": 15,
      "name": "Unknown15",
      "kind": "str"
    },
    {
      "id": 16,
      "name": "Unknown16",
      "kind": "i32"
    },
    {
      "id": 17,
      "name": "Unknown17",
      "kind": "i32"
    },
    {
      "id": 18,
      "name": "Unknown18",
      "kind": "bool"
    },
    {
      "id": 19,
      "name": "Unknown19",
      "kind": "bool"
    },
    {
      "id": 20,
      "name": "Unknown20",
      "kind": "bool"
    }
  ],
  "LockoutData": [
    {
      "id": 1,
      "name": "Lockout",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Time",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "IsFromDLC",
      "kind": "bool"
    },
    {
      "id": 4,
      "name": "DLCPackageId",
      "kind": "i32"
    }
  ],
  "MissionData": [
    {
      "id": 1,
      "name": "Mission",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Status",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "IsFromDLC",
      "kind": "bool"
    },
    {
      "id": 4,
      "name": "DLCPackageId",
      "kind": "i32"
    },
    {
      "id": 5,
      "name": "ObjectivesProgress",
      "kind": "packed"
    },
    {
      "id": 6,
      "name": "ActiveObjectiveSetIndex",
      "kind": "i32"
    },
    {
      "id": 7,
      "name": "SubObjectiveSetIndexes",
      "kind": "packed"
    },
    {
      "id": 8,
      "name": "NeedsRewards",
      "kind": "bool"
    },
    {
      "id": 9,
      "name": "Unknown9",
      "kind": "i32"
    },
    {
      "id": 10,
      "name": "HeardKickoff",
      "kind": "bool"
    },
    {
      "id": 11,
      "name": "GameStage",
      "kind": "i32"
    }
  ],
  "MissionPlaythroughData": [
    {
      "id": 1,
      "name": "PlayThroughNumber",
      "kind": "i32"
    },
    {
      "id": 2,
      "name": "ActiveMission",
      "kind": "str"
    },
    {
      "id": 3,
      "name": "MissionData",
      "kind": "repMsg:MissionData"
    },
    {
      "id": 4,
      "name": "PendingMissionRewards",
      "kind": "repMsg:PendingMissionRewards"
    },
    {
      "id": 5,
      "name": "FilteredMissions",
      "kind": "repStr"
    }
  ],
  "OneOffLevelChallengeData": [
    {
      "id": 1,
      "name": "PackageId",
      "kind": "i32"
    },
    {
      "id": 2,
      "name": "ContentId",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "Completion",
      "kind": "repMsg:uint"
    }
  ],
  "PackedItemData": [
    {
      "id": 1,
      "name": "InventorySerialNumber",
      "kind": "bytes"
    },
    {
      "id": 2,
      "name": "Quantity",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "Equipped",
      "kind": "bool"
    },
    {
      "id": 4,
      "name": "Mark",
      "kind": "i32"
    }
  ],
  "PackedItemDataOptional": [
    {
      "id": 1,
      "name": "InventorySerialNumber",
      "kind": "bytes"
    },
    {
      "id": 2,
      "name": "Quantity",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "Equipped",
      "kind": "bool"
    },
    {
      "id": 4,
      "name": "Mark",
      "kind": "i32"
    }
  ],
  "PackedWeaponData": [
    {
      "id": 1,
      "name": "InventorySerialNumber",
      "kind": "bytes"
    },
    {
      "id": 2,
      "name": "QuickSlot",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "Mark",
      "kind": "i32"
    },
    {
      "id": 4,
      "name": "Unknown4",
      "kind": "i32"
    }
  ],
  "PackedWeaponDataOptional": [
    {
      "id": 1,
      "name": "InventorySerialNumber",
      "kind": "bytes"
    },
    {
      "id": 2,
      "name": "QuickSlot",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "Mark",
      "kind": "i32"
    },
    {
      "id": 4,
      "name": "Unknown4",
      "kind": "i32"
    }
  ],
  "PendingMissionRewards": [
    {
      "id": 1,
      "name": "Mission",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "WeaponRewards",
      "kind": "repMsg:WeaponData"
    },
    {
      "id": 3,
      "name": "ItemRewards",
      "kind": "repMsg:ItemData"
    },
    {
      "id": 4,
      "name": "PackedWeaponRewards",
      "kind": "repMsg:PackedWeaponDataOptional"
    },
    {
      "id": 5,
      "name": "PackedItemRewards",
      "kind": "repMsg:PackedItemDataOptional"
    },
    {
      "id": 6,
      "name": "IsFromDLC",
      "kind": "bool"
    },
    {
      "id": 7,
      "name": "DLCPackageId",
      "kind": "i32"
    }
  ],
  "RegionGameStageData": [
    {
      "id": 1,
      "name": "Region",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "GameStage",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "IsFromDLC",
      "kind": "bool"
    },
    {
      "id": 4,
      "name": "DLCPackageId",
      "kind": "i32"
    },
    {
      "id": 5,
      "name": "PlaythroughIndex",
      "kind": "i32"
    }
  ],
  "ResourceData": [
    {
      "id": 1,
      "name": "Resource",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Pool",
      "kind": "str"
    },
    {
      "id": 3,
      "name": "Amount",
      "kind": "msg:float"
    },
    {
      "id": 4,
      "name": "UpgradeLevel",
      "kind": "i32"
    }
  ],
  "SkillData": [
    {
      "id": 1,
      "name": "Skill",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Grade",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "GradePoints",
      "kind": "i32"
    },
    {
      "id": 4,
      "name": "EquippedSlotIndex",
      "kind": "i32"
    }
  ],
  "UIPreferencesData": [
    {
      "id": 1,
      "name": "CharacterName",
      "kind": "bytes"
    },
    {
      "id": 2,
      "name": "PrimaryColor",
      "kind": "msg:Color"
    },
    {
      "id": 3,
      "name": "SecondaryColor",
      "kind": "msg:Color"
    },
    {
      "id": 4,
      "name": "TertiaryColor",
      "kind": "msg:Color"
    }
  ],
  "WeaponData": [
    {
      "id": 1,
      "name": "Balance",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Manufacturer",
      "kind": "str"
    },
    {
      "id": 3,
      "name": "Type",
      "kind": "str"
    },
    {
      "id": 4,
      "name": "BodyPart",
      "kind": "str"
    },
    {
      "id": 5,
      "name": "GripPart",
      "kind": "str"
    },
    {
      "id": 6,
      "name": "BarrelPart",
      "kind": "str"
    },
    {
      "id": 7,
      "name": "SightPart",
      "kind": "str"
    },
    {
      "id": 8,
      "name": "StockPart",
      "kind": "str"
    },
    {
      "id": 9,
      "name": "Unknown9",
      "kind": "str"
    },
    {
      "id": 10,
      "name": "Unknown10",
      "kind": "str"
    },
    {
      "id": 11,
      "name": "Unknown11",
      "kind": "str"
    },
    {
      "id": 12,
      "name": "Unknown12",
      "kind": "str"
    },
    {
      "id": 13,
      "name": "MaterialPart",
      "kind": "str"
    },
    {
      "id": 14,
      "name": "PrefixPart",
      "kind": "str"
    },
    {
      "id": 15,
      "name": "TitlePart",
      "kind": "str"
    },
    {
      "id": 16,
      "name": "Unknown16",
      "kind": "i32"
    },
    {
      "id": 17,
      "name": "ManufacturerGradeIndex",
      "kind": "i32"
    },
    {
      "id": 18,
      "name": "QuickSlot",
      "kind": "i32"
    },
    {
      "id": 19,
      "name": "Mark",
      "kind": "i32"
    },
    {
      "id": 20,
      "name": "ElementalPart",
      "kind": "str"
    },
    {
      "id": 21,
      "name": "Accessory1Part",
      "kind": "str"
    },
    {
      "id": 22,
      "name": "Accessory2Part",
      "kind": "str"
    }
  ],
  "WeaponMemento": [
    {
      "id": 1,
      "name": "Unknown1",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "Unknown2",
      "kind": "str"
    },
    {
      "id": 3,
      "name": "Unknown3",
      "kind": "str"
    },
    {
      "id": 4,
      "name": "Unknown4",
      "kind": "i32"
    },
    {
      "id": 5,
      "name": "Unknown5",
      "kind": "str"
    },
    {
      "id": 6,
      "name": "Unknown6",
      "kind": "str"
    },
    {
      "id": 7,
      "name": "Unknown7",
      "kind": "str"
    },
    {
      "id": 8,
      "name": "Unknown8",
      "kind": "str"
    },
    {
      "id": 9,
      "name": "Unknown9",
      "kind": "str"
    },
    {
      "id": 10,
      "name": "Unknown10",
      "kind": "str"
    },
    {
      "id": 11,
      "name": "Unknown11",
      "kind": "str"
    },
    {
      "id": 12,
      "name": "Unknown12",
      "kind": "str"
    },
    {
      "id": 13,
      "name": "Unknown13",
      "kind": "str"
    },
    {
      "id": 14,
      "name": "Unknown14",
      "kind": "str"
    },
    {
      "id": 15,
      "name": "Unknown15",
      "kind": "str"
    },
    {
      "id": 16,
      "name": "Unknown16",
      "kind": "str"
    },
    {
      "id": 17,
      "name": "Unknown17",
      "kind": "i32"
    },
    {
      "id": 18,
      "name": "Unknown18",
      "kind": "i32"
    },
    {
      "id": 19,
      "name": "Unknown19",
      "kind": "bool"
    },
    {
      "id": 20,
      "name": "Unknown20",
      "kind": "bool"
    },
    {
      "id": 21,
      "name": "Unknown21",
      "kind": "i32"
    },
    {
      "id": 22,
      "name": "Unknown22",
      "kind": "str"
    },
    {
      "id": 23,
      "name": "Unknown23",
      "kind": "str"
    },
    {
      "id": 24,
      "name": "Unknown24",
      "kind": "str"
    }
  ],
  "Save": [
    {
      "id": 1,
      "name": "PlayerClass",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "ExpLevel",
      "kind": "i32"
    },
    {
      "id": 3,
      "name": "ExpPoints",
      "kind": "i32"
    },
    {
      "id": 4,
      "name": "GeneralSkillPoints",
      "kind": "i32"
    },
    {
      "id": 5,
      "name": "SpecialistSkillPoints",
      "kind": "i32"
    },
    {
      "id": 6,
      "name": "CurrencyOnHand",
      "kind": "packed"
    },
    {
      "id": 7,
      "name": "PlaythroughsCompleted",
      "kind": "i32"
    },
    {
      "id": 8,
      "name": "SkillData",
      "kind": "repMsg:SkillData"
    },
    {
      "id": 9,
      "name": "Unknown9",
      "kind": "repI32"
    },
    {
      "id": 10,
      "name": "Unknown10",
      "kind": "repI32"
    },
    {
      "id": 11,
      "name": "ResourceData",
      "kind": "repMsg:ResourceData"
    },
    {
      "id": 12,
      "name": "ItemData",
      "kind": "repMsg:ItemData"
    },
    {
      "id": 13,
      "name": "InventorySlotData",
      "kind": "msg:InventorySlotData"
    },
    {
      "id": 14,
      "name": "WeaponData",
      "kind": "repMsg:WeaponData"
    },
    {
      "id": 15,
      "name": "StatsData",
      "kind": "bytes"
    },
    {
      "id": 16,
      "name": "VisitedTeleporters",
      "kind": "repStr"
    },
    {
      "id": 17,
      "name": "LastVisitedTeleporter",
      "kind": "str"
    },
    {
      "id": 18,
      "name": "MissionPlaythroughs",
      "kind": "repMsg:MissionPlaythroughData"
    },
    {
      "id": 19,
      "name": "UIPreferences",
      "kind": "msg:UIPreferencesData"
    },
    {
      "id": 20,
      "name": "SaveGameId",
      "kind": "i32"
    },
    {
      "id": 21,
      "name": "PlotMissionNumber",
      "kind": "i32"
    },
    {
      "id": 22,
      "name": "Unknown22",
      "kind": "i32"
    },
    {
      "id": 23,
      "name": "UsedMarketingCodes",
      "kind": "packed"
    },
    {
      "id": 24,
      "name": "MarketingCodesNeedingNotification",
      "kind": "packed"
    },
    {
      "id": 25,
      "name": "TotalPlayTime",
      "kind": "i32"
    },
    {
      "id": 26,
      "name": "LastSavedDate",
      "kind": "str"
    },
    {
      "id": 27,
      "name": "DLCExpansionData",
      "kind": "repMsg:DLCExpansionData"
    },
    {
      "id": 28,
      "name": "Unknown28",
      "kind": "repStr"
    },
    {
      "id": 29,
      "name": "RegionGameStages",
      "kind": "repMsg:RegionGameStageData"
    },
    {
      "id": 30,
      "name": "WorldDiscoveryList",
      "kind": "repMsg:WorldDiscoveryData"
    },
    {
      "id": 31,
      "name": "IsBadassModeSaveGame",
      "kind": "bool"
    },
    {
      "id": 32,
      "name": "WeaponMementos",
      "kind": "repMsg:WeaponMemento"
    },
    {
      "id": 33,
      "name": "ItemMementos",
      "kind": "repMsg:ItemMemento"
    },
    {
      "id": 34,
      "name": "SaveGuid",
      "kind": "msg:SaveGuid"
    },
    {
      "id": 35,
      "name": "AppliedCustomizations",
      "kind": "repStr"
    },
    {
      "id": 36,
      "name": "BlackMarketUpgrades",
      "kind": "packed"
    },
    {
      "id": 37,
      "name": "ActiveMissionNumber",
      "kind": "i32"
    },
    {
      "id": 38,
      "name": "ChallengeList",
      "kind": "repMsg:ChallengeData"
    },
    {
      "id": 39,
      "name": "LevelChallengeUnlocks",
      "kind": "packed"
    },
    {
      "id": 40,
      "name": "OneOffLevelChallengeCompletion",
      "kind": "repMsg:OneOffLevelChallengeData"
    },
    {
      "id": 41,
      "name": "BankSlots",
      "kind": "repMsg:BankSlot"
    },
    {
      "id": 42,
      "name": "NumChallengePrestiges",
      "kind": "i32"
    },
    {
      "id": 43,
      "name": "LockoutList",
      "kind": "repMsg:LockoutData"
    },
    {
      "id": 44,
      "name": "IsDLCPlayerClass",
      "kind": "bool"
    },
    {
      "id": 45,
      "name": "DLCPlayerClassPackageId",
      "kind": "i32"
    },
    {
      "id": 46,
      "name": "FullyExploredAreas",
      "kind": "repStr"
    },
    {
      "id": 47,
      "name": "Unknown47",
      "kind": "repMsg:GoldenKeys"
    },
    {
      "id": 48,
      "name": "NumGoldenKeysNotified",
      "kind": "i32"
    },
    {
      "id": 49,
      "name": "LastPlaythroughNumber",
      "kind": "i32"
    },
    {
      "id": 50,
      "name": "ShowNewPlaythroughNotification",
      "kind": "bool"
    },
    {
      "id": 51,
      "name": "ReceivedDefaultWeapon",
      "kind": "bool"
    },
    {
      "id": 52,
      "name": "QueuedTrainingMessages",
      "kind": "repStr"
    },
    {
      "id": 53,
      "name": "PackedItemData",
      "kind": "repMsg:PackedItemData"
    },
    {
      "id": 54,
      "name": "PackedWeaponData",
      "kind": "repMsg:PackedWeaponData"
    },
    {
      "id": 55,
      "name": "AwesomeSkillDisabled",
      "kind": "bool"
    },
    {
      "id": 56,
      "name": "MaxBankSlots",
      "kind": "i32"
    },
    {
      "id": 57,
      "name": "ChosenVehicleCustomizations",
      "kind": "repMsg:ChosenVehicleCustomization"
    },
    {
      "id": 58,
      "name": "VehicleSteeringMode",
      "kind": "i32"
    },
    {
      "id": 59,
      "name": "PlayerHasPlayedInPlaythroughThree",
      "kind": "i32"
    },
    {
      "id": 60,
      "name": "NumOverpowerLevelsUnlocked",
      "kind": "i32"
    },
    {
      "id": 61,
      "name": "LastOverpowerChoice",
      "kind": "i32"
    }
  ],
  "WorldDiscoveryData": [
    {
      "id": 1,
      "name": "DiscoveryName",
      "kind": "str"
    },
    {
      "id": 2,
      "name": "HasBeenUncovered",
      "kind": "bool"
    }
  ]
}
;
