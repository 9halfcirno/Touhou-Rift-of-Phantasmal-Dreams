import type { Component } from '@engine/ecs/Component.js';
import { registerComponent } from '@engine/ecs/Component.js';

export interface DisplayData {
  /** 显示尺寸 */
  size: number;
  /** 使用纹理, 以THID表示 */
  texture: string;
  /** 使用的THREE对应材质名 */
  material: string;
  /** 是否需要更新显示标志 */
  needUpdate: boolean;
}

const DEFAULTS: DisplayData = {
  size: 1,
  texture: 'th:texture=null',
  material: 'MeshBasicMaterial',
  needUpdate: true,
};

/**
 * 创建显示组件 —— 标记实体的渲染属性
 */
export function createDisplay(data: Partial<DisplayData>): Component<DisplayData> {
  return {
    type: 'th:display',
    data: { ...DEFAULTS, ...data },
  };
}

registerComponent('th:display', createDisplay);

// ─── Module Augmentation: 向 ComponentTypeMap 注入本组件类型 ──
declare module '../core/types.js' {
  interface ComponentTypeMap {
    'th:display': DisplayData;
  }
}
