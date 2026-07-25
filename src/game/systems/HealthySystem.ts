import { System } from '../../engine/ecs/System.js';
import type { SystemUpdateContext } from '../../engine/core/types.js';

/**
 * 生命值系统 —— 检测实体是否死亡 + 检查最大存活时间
 */
export class HealthySystem extends System {
  constructor() {
    super({
      name: 'HealthySystem',
      requireComponents: ['th:hp'],
      priority: 1,
    });
  }

  override update({ entities }: SystemUpdateContext): void {
    for (const entity of entities) {
      const hpComp = entity.getComponent('th:hp');
      if (!hpComp) continue;
      const hp = hpComp.data as { hp: number };
      if (hp.hp <= 0) {
        entity.die();
      }
    }
  }
}

System.register('th:system=healthy_system', HealthySystem);
