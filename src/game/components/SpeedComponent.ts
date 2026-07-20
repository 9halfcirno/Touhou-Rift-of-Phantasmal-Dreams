import { Component } from '../../engine/ecs/Component.js';

/**
 * 速度组件
 *
 * 迁移自 code/entity_components/speed_component.js
 */
export class SpeedComponent extends Component<number> {
  constructor(data: number) {
    super('th:speed', data ?? 0);
  }

  get value(): number {
    return this.data;
  }

  set value(v: number) {
    this.data = v;
  }
}

Component.register('th:speed', SpeedComponent);

// ─── Module Augmentation: 向 ComponentTypeMap 注入本组件类型 ──
declare module '../../engine/core/types.js' {
  interface ComponentTypeMap {
    'th:speed': number;
  }
}
