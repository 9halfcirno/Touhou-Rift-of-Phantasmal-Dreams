import type { Component } from '../ecs/Component.js';
import { registerComponent } from '../ecs/Component.js';

// ─── 命中框数据类型 ──────────────────────────────

/** 命中框 —— 圆形 */
export interface HitboxCircle {
  shape: 'circle';
  r: number;
}

/** 命中框 —— 矩形 */
export interface HitboxBox {
  shape: 'box';
  width: number;
  height: number;
  /** 可选旋转（弧度） */
  rotation?: number;
}

export interface HitboxBase {
  /** 碰撞组：相同非零 group 的实体之间不会碰撞。默认 0（不分组） */
  group?: number;
  /** 是否可穿透, 即不参加碰撞修正 */
  penetrable: boolean;
  /** 是否可被推动 */
  pushable?: boolean;
}

export type HitboxData = (HitboxCircle | HitboxBox) & HitboxBase;

const SHAPES = {
  CIRCLE: 'circle' as const,
  BOX: 'box' as const,
} as const;

/**
 * 创建碰撞盒组件
 *
 * 支持圆形（circle）和矩形（box）两种碰撞形状。
 * `group` 字段用于碰撞分组：同组（非零）实体之间不进行碰撞检测。
 */
export function createHitbox(data: HitboxData): Component<HitboxData> {
  return {
    type: 'th:hitbox',
    data: {
      ...data,
      group: data.group ?? 0,
      penetrable: data.penetrable ?? false,
      pushable: data.pushable ?? true,
    },
  };
}

registerComponent('th:hitbox', createHitbox);

// ─── Module Augmentation: 向 ComponentTypeMap 注入本组件类型 ──
declare module '../core/types.js' {
  interface ComponentTypeMap {
    'th:hitbox': HitboxData;
  }
}
