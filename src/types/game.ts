export type FormId = 'human' | 'ox' | 'horse' | 'dog';

export type StageId = 'stage1_office' | 'stage2_plant';

export type EnemyKind =
  | 'pm'
  | 'printer'
  | 'audit'
  | 'ticket_ghost'
  | 'boss_mainframe'
  | 'boss_furnace';

export interface FormConfig {
  id: FormId;
  name: string;
  subtitle: string;
  color: number;
  accentColor: number;
  width: number;
  height: number;
  speed: number;
  jumpVelocity: number;
  dashSpeed: number;
  dashDurationMs: number;
  attackDamage: number;
  attackRange: number;
  attackCooldownMs: number;
  specialName: string;
  specialCooldownMs: number;
  soulDrainPerSec: number;
  armorPiercing: boolean;
  immuneToSlow: boolean;
  immuneToSlip: boolean;
}

export interface OracleModifiers {
  soulDrainMultiplier: number;
  humanSpeedMultiplier: number;
  attackDamageMultiplier: number;
  dashCooldownMultiplier: number;
  kuaiKuaiStunChance: number;
  swapShockwaveDamage: number;
  overtimeShieldOnMaxSoul: boolean;
  lifestealOnDogBite: number;
}

export interface OracleCard {
  id: string;
  title: string;
  tag: string;
  description: string;
  color: string;
  apply: (mods: OracleModifiers) => void;
}

export interface RunStats {
  score: number;
  kills: number;
  orbsCollected: number;
  transformations: number;
  oraclesPicked: string[];
  elapsedMs: number;
  victory: boolean;
}

export interface SaveData {
  version: number;
  highScore: number;
  totalRuns: number;
  totalClears: number;
  unlockedOracleIds: string[];
  lastPlayedAt: string;
}
