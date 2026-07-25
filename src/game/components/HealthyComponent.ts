import type { Component } from '../../engine/ecs/Component.js';
import { registerComponent } from '../../engine/ecs/Component.js';

/** 生命值数据 */
export interface HealthData {
  hp: number;
  maxHp: number;
}

/**
 * 创建生命值组件
 */
export function createHealth(data: HealthData): Component<HealthData> {
  return { type: 'th:hp', data };
}

registerComponent('th:hp', createHealth);

// ─── Module Augmentation: 向 ComponentTypeMap 注入本组件类型 ──
declare module '../../engine/core/types.js' {
  interface ComponentTypeMap {
    'th:hp': HealthData;
  }
}
