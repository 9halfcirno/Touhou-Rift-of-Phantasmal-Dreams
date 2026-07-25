import type { Component } from '../../engine/ecs/Component.js';
import { registerComponent } from '../../engine/ecs/Component.js';

/**
 * 创建玩家操控组件
 *
 * 标记实体为玩家可操控（默认空对象，仅作为标记和 Query 匹配）。
 */
export function createPlayerControls(data: Record<string, unknown> = {}): Component<Record<string, unknown>> {
  return { type: 'th:player_controls', data };
}

registerComponent('th:player_controls', createPlayerControls);

// ─── Module Augmentation: 向 ComponentTypeMap 注入本组件类型 ──
declare module '../../engine/core/types.js' {
  interface ComponentTypeMap {
    'th:player_controls': Record<string, unknown>;
  }
}
