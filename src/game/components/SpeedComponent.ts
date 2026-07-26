import type { Component } from '../../engine/ecs/Component.js';
import { registerComponent } from '../../engine/ecs/Component.js';

/**
 * 创建速度组件
 */
export function createSpeed(data: { value: number }): Component<{ value: number }> {
  return {
    type: 'th:speed',
    data: { value: data.value }
  };
}

registerComponent('th:speed', createSpeed);