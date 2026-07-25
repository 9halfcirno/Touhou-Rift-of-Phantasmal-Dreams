import type { Component } from '../../engine/ecs/Component.js';
import { registerComponent } from '../../engine/ecs/Component.js';

export interface SprintData {
  /** 冷却时间 */
  cooldown: number;
  /** 冲刺距离 */
  speed: number;
  /** 冲刺持续时间, 单位tick */
  time: number;
}

/**
 * 创建冲刺组件
 */
export function createSprint(data: SprintData): Component<SprintData> {
  return { type: 'th:sprint', data };
}

registerComponent('th:sprint', createSprint);
