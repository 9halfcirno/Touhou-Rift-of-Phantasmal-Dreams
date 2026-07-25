import { System } from '../ecs/System.js';
import { SAT } from '../math/SAT.js';
import type { Shape } from '../math/SAT.js';
import type { SystemUpdateContext } from '../core/types.js';
import type { HitboxData } from '../components/HitboxComponent.js';
import { Entity } from '../ecs/Entity.ts';

/**
 * 碰撞系统 —— 使用 SAT 检测碰撞并分离
 */
export class CollisionSystem extends System {
	constructor() {
		super({
			name: 'CollisionSystem',
			requireComponents: ['th:hitbox'],
			priority: 3,
		});
	}

	override update({ entities }: SystemUpdateContext): void {
		const entityList = [...entities];
		let i = 0;
		for (i = 0; i < entityList.length; i++) {
			const entityA = entityList[i]!;
			const hitboxCompA = entityA.getComponent('th:hitbox');
			if (!hitboxCompA) continue;
			const dataA = hitboxCompA.data as HitboxData;

			const shapeA = buildShape(entityA, dataA);
			if (!shapeA) continue;

			for (let j = i + 1; j < entityList.length; j++) {
				const entityB = entityList[j]!;
				const hitboxCompB = entityB.getComponent('th:hitbox');
				if (!hitboxCompB) continue;
				const dataB = hitboxCompB.data as HitboxData;

				const shapeB = buildShape(entityB, dataB);
				if (!shapeB) continue;

				// 同碰撞组（非零）的实体之间不进行碰撞检测
				if (isSubsetOfAnother(dataA.group ?? 0, dataB.group ?? 0)) {
					continue;
				}
				const result = SAT(shapeA, shapeB);
				if (!result.intersects || !result.mtv) continue;

				const mtv = result.mtv;

				if (entityA.hasComponent("th:bullet") && !entityB.hasComponent("th:bullet")) {
					// A有bullet组件, 但b没有
					const bulletComp = entityA.getComponent("th:bullet")!;
					const bullet = bulletComp.data as { from: Entity | string; damage: unknown };
					if (bullet.from === entityB || bullet.from === entityB.uuid) continue;
					entityB.setComponent("th:damage", bullet.damage);

					entityA.die();
					continue;
				}
				if (entityB.hasComponent("th:bullet") && !entityA.hasComponent("th:bullet")) {
					const bulletComp = entityB.getComponent("th:bullet")!;
					const bullet = bulletComp.data as { from: Entity | string; damage: unknown };
					if (bullet.from === entityA || bullet.from === entityA.uuid) continue;
					entityA.setComponent("th:damage", bullet.damage);
					entityB.die();
					continue;
				}

				if (dataA.penetrable || dataB.penetrable) continue;

				let ratioA: number = 0.5;
				let ratioB: number = 0.5;

				if (dataA.pushable) {
					if (dataB.pushable) {
						ratioA = 0.5;
						ratioB = 0.5;
					} else {
						ratioA = 1;
						ratioB = 0;
					}
				} else {
					if (dataB.pushable) {
						ratioA = 0;
						ratioB = 1;
					} else {
						ratioA = 0;
						ratioB = 0;
					}
				}

				entityA.moveBy(-mtv.x * ratioA, 0, -mtv.y * ratioA);
				entityB.moveBy(mtv.x * ratioB, 0, mtv.y * ratioB);
			}
		}
	}
}

// ─── 辅助：构建碰撞形状 ─────────────────────────

function buildShape(
	entity: Entity,
	data: HitboxData,
): Shape | null {
	const pos = entity.position;

	if (data.shape === 'circle' && data.r !== undefined) {
		return {
			shape: 'circle',
			x: pos.x + entity.movementVector.x,
			y: pos.z + entity.movementVector.z,
			r: data.r,
		};
	}

	if (data.shape === 'box' && data.width !== undefined && data.height !== undefined) {
		const hw = data.width * 0.5;
		const hh = data.height * 0.5;
		return {
			shape: 'polygon',
			x: pos.x + entity.movementVector.x,
			y: pos.z + entity.movementVector.z,
			rotation: data.rotation ?? entity.rotation.x ?? 0,
			verts: [
				{ x: -hw, y: -hh },
				{ x: hw, y: -hh },
				{ x: hw, y: hh },
				{ x: -hw, y: hh },
			],
		};
	}

	return null;
}

type NumOrArr = number | number[];

function isSubsetOfAnother(arg1: NumOrArr, arg2: NumOrArr): boolean {
	const isArr1 = Array.isArray(arg1);
	const isArr2 = Array.isArray(arg2);

	// 情况一：如果两个都是单个数字，直接判断是否相等即可
	if (!isArr1 && !isArr2) {
		return arg1 === arg2;
	}

	// 情况二：其中一个是数字，另一个是数组，此时单个数字必然是"短"的那一方
	// 为了极致性能，直接用 includes 查找，避免不必要的 Set 实例化开销
	if (!isArr1 && isArr2) {
		return (arg2 as number[]).includes(arg1 as number);
	}
	if (isArr1 && !isArr2) {
		return (arg1 as number[]).includes(arg2 as number);
	}

	const arr1 = arg1 as number[];
	const arr2 = arg2 as number[];

	const isArr1Shorter = arr1.length <= arr2.length;
	const smaller = isArr1Shorter ? arr1 : arr2;
	const larger = isArr1Shorter ? arr2 : arr1;

	const largerSet = new Set(larger);

	for (let i = 0; i < smaller.length; i++) {
		if (!largerSet.has(smaller[i])) {
			return false;
		}
	}

	return true;
}

System.register('th:system=collision_system', CollisionSystem);
