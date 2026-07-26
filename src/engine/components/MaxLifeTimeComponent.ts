import type { Component } from '../ecs/Component.js';
import { registerComponent } from '../ecs/Component.js';

/**
 * 创建最大存活时间组件
 *
 * 单位：逻辑帧（25Hz）
 */
export function createMaxLifeTime(data: {time: number}): Component<{ time: number }> {
  return { type: 'th:max_life_time', data: { time: data.time } };
}

registerComponent('th:max_life_time', createMaxLifeTime);