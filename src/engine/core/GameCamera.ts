import { Position } from "../math/Position";

/** 逻辑相机与渲染相机之间的数据面, 由渲染层每帧只读 */
export type CameraView = {
	position: Position;
	target: Position;
	fov: number;
	roll: number;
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
 */
export class GameCamera {
	position = new Position(10, 10, 10);
	/** 观察点, 相机朝向由此决定 */
	target = new Position(0, 0, 0);
	fov = 64;
	near = 0.1;
	far = 1000;
	/** 绕视线轴的滚转(弧度), 用于震动、倾斜等相机效果 */
	roll = 0;

	readonly view: CameraView = {
		position: this.position.clone(),
		target: this.target.clone(),
		fov: this.fov,
		roll: this.roll,
	};

	private prevPosition = this.position.clone();
	private prevTarget = this.target.clone();
	private prevFov = this.fov;
	private prevRoll = this.roll;

	/** 在逻辑tick开始时调用, 把当前值固化为上一帧值 */
	snapshot(): void {
		this.prevPosition.copy(this.position);
		this.prevTarget.copy(this.target);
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
	}
}
