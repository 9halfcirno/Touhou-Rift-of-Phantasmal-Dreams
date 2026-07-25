import type { Component } from '@engine/ecs/Component.js';
import { registerComponent } from '@engine/ecs/Component.js';

export interface Damage {
  /** 伤害数值 */
  value: number;
  /** 伤害来源, null视为莫名收到的伤害 */
  from?: string | null;
  /** 伤害目标 */
  target?: string | null;
  /** 伤害类型 */
  type?: string | null;
}

const DEFAULTS: Damage = {
  value: 0,
  from: null,
  target: null,
  type: null,
};

/**
 * 创建伤害组件
 */
export function createDamage(data?: Partial<Damage>): Component<Damage> {
  return {
    type: 'th:damage',
    data: { ...DEFAULTS, ...data },
  };
}

registerComponent('th:damage', createDamage);

// ─── Module Augmentation: 向 ComponentTypeMap 注入本组件类型 ──
declare module '../../engine/core/types.js' {
  interface ComponentTypeMap {
    'th:damage': Damage;
  }
}
