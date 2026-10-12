import { Position } from "../math/Position";
import { Vector2 } from "../math/Vector";
import { type Vector3Like } from "../math/types";
import { type GameObject } from "../world/GameObject";
import { type GameMap } from "../maps/GameMap";

/** 逻辑相机与渲染相机之间的数据面, 由渲染层每帧只读 */
export type CameraView = {
	position: Position;
	target: Position;
	fov: number;
	roll: number;
	/** 视口平面内的晃动偏移, 沿相机右/上轴平移施加, 不改变朝向 */
	shake: Vector2;
};

function lerp(a: number, b: number, alpha: number): number {
	return a + (b - a) * alpha;
}

/**
 * 逻辑相机
 *
 * 只描述"相机在哪、看哪、多广", 不持有任何渲染对象。
 * 与MotionStore同构: 逻辑tick写入当前值, 渲染帧在snapshot的两组值之间插值,
 * 因此25tps下的相机运动在渲染帧率上依然是平滑的。
 *
 * 内置跟随与视口晃动; 需要别的镜头效果就子类化后重写update, 记得调super.update(map)。
 */
export class GameCamera {
	position = new Position(10, 10, 10);
	/** 观察点, 相机朝向由此决定 */
	target = new Position(0, 0, 0);
	fov = 64;
	near = 0.1;
	far = 1000;
	/** 绕视线轴的滚转(弧度), 用于倾斜等相机效果 */
	roll = 0;
	/** 视口平面内的晃动偏移, 由震屏写入, 不要手动改 */
	shakeOffset = new Vector2(0, 0);

	/** 跟随目标, null表示不跟随 */
	followTarget: GameObject | null = null;
	/** 跟随时相机相对目标的位置 */
	followOffset = new Position(0, 8, 8);
	/** 每tick向期望位置逼近的比例, 1为硬跟随 */
	followDamping = 0.15;
	/** 当前晃动幅度, 0表示没在晃 */
	shakeStrength = 0;
	/** 晃动剩余tick */
	shakeTicks = 0;
	/** 每tick晃动幅度衰减比例 */
	shakeFalloff = 0.99;

	readonly view: CameraView = {
		position: this.position.clone(),
		target: this.target.clone(),
		fov: this.fov,
		roll: this.roll,
		shake: new Vector2(0, 0),
	};

	private prevPosition = this.position.clone();
	private prevTarget = this.target.clone();
	private prevShake = new Vector2(0, 0);
	private prevFov = this.fov;
	private prevRoll = this.roll;

	/**
	 * 让相机跟随某个逻辑对象
	 * @param target 跟随目标, 传null停止跟随
	 * @param offset 相机相对目标的期望位置, 省略则保持当前followOffset
	 */
	follow(target: GameObject | null, offset?: Vector3Like): this {
		this.followTarget = target;
		if (offset) this.followOffset.copy(offset);

		if (!target) return this;
		const d = this.followDamping < 0 ? 0 : this.followDamping > 1 ? 1 : this.followDamping;
		const { x, y, z } = target.position;
		const off = this.followOffset;
		this.position.set(
			(this.position.x, x + off.x, d),
			(this.position.y, y + off.y, d),
			(this.position.z, -z + off.z, d),
		);
		this.target.set((this.target.x, x, d), (this.target.y, y, d), (this.target.z, -z, d));

		return this;
	}

	/**
	 * 触发一次视口晃动
	 * @param strength 初始幅度, 单位为视口平面内的世界长度
	 * @param ticks 持续tick数
	 */
	shake(strength: number, ticks: number = 8): void {
		this.shakeStrength = Math.max(this.shakeStrength, strength);
		this.shakeTicks = Math.max(this.shakeTicks, ticks);
	}

	/** 每个逻辑tick调用一次, 推进跟随与晃动 */
	update(map: GameMap | null): void {
		this.updateFollow();
		this.updateShake();
	}

	/** 在逻辑tick开始时调用, 把当前值固化为上一帧值 */
	snapshot(): void {
		this.prevPosition.copy(this.position);
		this.prevTarget.copy(this.target);
		this.prevShake.copy(this.shakeOffset);
		this.prevFov = this.fov;
		this.prevRoll = this.roll;
	}

	/**
	 * 写入插值后的相机状态
	 * @param alpha 插值数值, 范围0-1
	 */
	applyView(alpha: number): void {
		const a = alpha > 1 ? 1 : alpha;
		this.view.position.set(
			lerp(this.prevPosition.x, this.position.x, a),
			lerp(this.prevPosition.y, this.position.y, a),
			lerp(this.prevPosition.z, this.position.z, a),
		);
		this.view.target.set(
			lerp(this.prevTarget.x, this.target.x, a),
			lerp(this.prevTarget.y, this.target.y, a),
			lerp(this.prevTarget.z, this.target.z, a),
		);
		this.view.fov = lerp(this.prevFov, this.fov, a);
		this.view.roll = lerp(this.prevRoll, this.roll, a);
		this.view.shake.set(
			lerp(this.prevShake.x, this.shakeOffset.x, a),
			lerp(this.prevShake.y, this.shakeOffset.y, a),
		);
	}

	private updateFollow(): void {
		const target = this.followTarget;
		if (!target) return;

		const d = this.followDamping < 0 ? 0 : this.followDamping > 1 ? 1 : this.followDamping;
		const { x, y, z } = target.position;
		const off = this.followOffset;
		this.position.set(
			lerp(this.position.x, x + off.x, d),
			lerp(this.position.y, y + off.y, d),
			lerp(this.position.z, -z + off.z, d),
		);
		this.target.set(lerp(this.target.x, x, d), lerp(this.target.y, y, d), lerp(this.target.z, -z, d));
	}

	private updateShake(): void {
		if (this.shakeTicks <= 0) {
			this.shakeStrength = 0;
			this.shakeOffset.set(0, 0);
			return;
		}

		this.shakeTicks--;
		const s = this.shakeStrength;
		this.shakeOffset.set((Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s);
		this.shakeStrength *= this.shakeFalloff;
		if (this.shakeTicks <= 0) this.shakeStrength = 0;
	}
}
