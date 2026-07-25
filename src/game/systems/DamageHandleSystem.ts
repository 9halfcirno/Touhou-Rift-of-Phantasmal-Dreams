import { System } from '../../engine/ecs/System.js';
import type { SystemUpdateContext } from '../../engine/core/types.js';
import type { Damage } from '../components/DamageComponent.js';
import type { HealthData } from '../components/HealthyComponent.js';

/**
 * 伤害处理系统
 */
export class DamageHandleSystem extends System {
	constructor() {
		super({
			name: 'DamageHandleSystem',
			priority: 4,
			requireComponents: ['th:damage', 'th:hp'],
		});
	}

	override update({ entities }: SystemUpdateContext): void {
		for (const entity of entities) {
			const damageComp = entity.getComponent('th:damage');
			if (!damageComp) continue;
			const damage = damageComp.data as Damage;

			if (damage.value !== 0) {
				const hpComp = entity.getComponent('th:hp');
				if (!hpComp) continue;
				const hp = hpComp.data as HealthData;
				hp.hp -= damage.value;
			}
			entity.removeComponent('th:damage');
		}
	}
}

System.register('th:system=damage_handle_system', DamageHandleSystem);
