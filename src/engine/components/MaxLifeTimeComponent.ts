import type { Component } from '../ecs/Component.js';
import { registerComponent } from '../ecs/Component.js';

/**
 * 创建最大存活时间组件
 *
 * 单位：逻辑帧（25Hz）
 */
export function createMaxLifeTime(data: number): Component<number> {
  return { type: 'th:max_life_time', data };
}

registerComponent('th:max_life_time', createMaxLifeTime);

// ─── Module Augmentation: 向 ComponentTypeMap 注入本组件类型 ──
declare module '../core/types.js' {
  interface ComponentTypeMap {
    'th:max_life_time': number;
  }
}
