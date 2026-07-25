import type { Component } from '../../engine/ecs/Component.js';
import { registerComponent } from '../../engine/ecs/Component.js';
import type { Entity } from '@engine/ecs/index.js';
import type { Damage } from './DamageComponent.js';

export interface BulletData {
  from: Entity | null;
  damage: Damage;
}

const DEFAULTS: BulletData = {
  from: null,
  damage: {
    value: 1,
    from: null,
    type: null,
  },
};

/**
 * 创建子弹组件
 *
 * 标记实体为子弹类型，value 为子弹速度。
 * BulletMovementSystem 通过此组件筛选子弹实体并调用 step() 移动。
 */
export function createBullet(data?: Partial<BulletData>): Component<BulletData> {
  return {
    type: 'th:bullet',
    data: { ...DEFAULTS, ...data, damage: { ...DEFAULTS.damage, ...data?.damage } },
  };
}

registerComponent('th:bullet', createBullet);
