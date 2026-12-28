import type { OracleCard, OracleModifiers } from '../types/game';

export function createDefaultModifiers(): OracleModifiers {
  return {
    soulDrainMultiplier: 1,
    humanSpeedMultiplier: 1,
    attackDamageMultiplier: 1,
    dashCooldownMultiplier: 1,
    kuaiKuaiStunChance: 0,
    swapShockwaveDamage: 0,
    overtimeShieldOnMaxSoul: false,
    lifestealOnDogBite: 1,
  };
}

export const ORACLE_POOL: OracleCard[] = [
  {
    id: 'kuai_kuai',
    title: '綠色乖乖護體',
    tag: '機房玄學',
    description: '受擊時有 35% 機率讓周圍敵人系統當機暈眩 1.5 秒。',
    color: '#22c55e',
    apply: (mods) => {
      mods.kuaiKuaiStunChance = Math.min(0.8, mods.kuaiKuaiStunChance + 0.35);
    },
  },
  {
    id: 'responsibility_system',
    title: '責任制條款',
    tag: '人事公告',
    description: '變身獸魂消耗 -30%，但人形移動速度 -10%。',
    color: '#f59e0b',
    apply: (mods) => {
      mods.soulDrainMultiplier *= 0.7;
      mods.humanSpeedMultiplier *= 0.9;
    },
  },
  {
    id: 'cross_dept_blame',
    title: '跨部門甩鍋',
    tag: '連攜技',
    description: '每次切換型態時在原地炸出「需求變更單」震波，造成 28 傷害。',
    color: '#38bdf8',
    apply: (mods) => {
      mods.swapShockwaveDamage += 28;
    },
  },
  {
    id: 'iced_americano',
    title: '特大杯冰美式',
    tag: '咖啡因',
    description: '全型態攻擊力 +25%，滑椅 / 衝刺冷卻 -25%。',
    color: '#a855f7',
    apply: (mods) => {
      mods.attackDamageMultiplier *= 1.25;
      mods.dashCooldownMultiplier *= 0.75;
    },
  },
  {
    id: 'overtime_shield',
    title: '補休換護盾',
    tag: '勞基法漏洞',
    description: '獸魂滿格時再吃能量飲，會轉化為 25 點臨時加班護盾。',
    color: '#eab308',
    apply: (mods) => {
      mods.overtimeShieldOnMaxSoul = true;
    },
  },
  {
    id: 'obey_heal',
    title: '完全服從吸血',
    tag: '忠犬強化',
    description: '「忠犬工程師」每次撲咬命中額外回復 +2 HP。',
    color: '#10b981',
    apply: (mods) => {
      mods.lifestealOnDogBite += 2;
    },
  },
];
