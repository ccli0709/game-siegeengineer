import type { SaveData } from '../types/game';

const STORAGE_KEY = 'csc_beast_engineer_save_v1';

const DEFAULT_SAVE: SaveData = {
  version: 1,
  highScore: 0,
  totalRuns: 0,
  totalClears: 0,
  unlockedOracleIds: [
    'kuai_kuai',
    'responsibility_system',
    'cross_dept_blame',
    'iced_americano',
    'overtime_shield',
    'obey_heal',
  ],
  lastPlayedAt: new Date().toISOString(),
};

export class SaveManager {
  static load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE };
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        unlockedOracleIds: Array.isArray(parsed.unlockedOracleIds)
          ? parsed.unlockedOracleIds
          : [...DEFAULT_SAVE.unlockedOracleIds],
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }

  static save(data: SaveData): void {
    try {
      data.lastPlayedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in restricted environments
    }
  }

  static recordRun(score: number, cleared: boolean): SaveData {
    const current = this.load();
    current.totalRuns += 1;
    if (cleared) current.totalClears += 1;
    if (score > current.highScore) current.highScore = score;
    this.save(current);
    return current;
  }

  static exportJson(): string {
    return JSON.stringify(this.load(), null, 2);
  }

  static importJson(json: string): SaveData | null {
    try {
      const parsed = JSON.parse(json) as Partial<SaveData>;
      if (typeof parsed.highScore !== 'number') return null;
      const merged: SaveData = {
        ...DEFAULT_SAVE,
        ...parsed,
      };
      this.save(merged);
      return merged;
    } catch {
      return null;
    }
  }
}
