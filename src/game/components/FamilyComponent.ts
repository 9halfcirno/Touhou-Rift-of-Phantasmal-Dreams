import type { Component } from '../../engine/ecs/Component.js';
import { registerComponent } from '../../engine/ecs/Component.js';

/**
 * 创建阵营/家族组件
 *
 * 用于区分敌我关系（如 "player"、"enemy"、"neutral"）。
 */
export function createFamily(data: string): Component<string> {
  return { type: 'th:family', data };
}

registerComponent('th:family', createFamily);
