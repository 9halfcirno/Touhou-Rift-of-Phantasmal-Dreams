import type { Component } from '../../engine/ecs/Component.js';
import { registerComponent } from '../../engine/ecs/Component.js';

/**
 * 创建速度组件
 */
export function createSpeed(data: number = 0): Component<number> {
  return { type: 'th:speed', data };
}

registerComponent('th:speed', createSpeed);

// ─── Module Augmentation: 向 ComponentTypeMap 注入本组件类型 ──
declare module '../../engine/core/types.js' {
  interface ComponentTypeMap {
    'th:speed': number;
  }
}
