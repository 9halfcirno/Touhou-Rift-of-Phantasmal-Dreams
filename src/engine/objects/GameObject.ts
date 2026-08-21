import { Object3D } from "three";
import { Position } from "../math/Position";
import { uuid } from "../utils/uuid";
import { type GameMap } from "../maps/GameMap";

export class GameObject {
	object3d: Object3D | null = null;
	map: GameMap | null = null;
	position = new Position(0, 0, 0);
	uuid = uuid();
	destroyed: boolean = false;

	constructor(object3d?: Object3D) {
		// 设置Object3D
		this.object3d = object3d || null;
		this.snapshot();
	}


	private last = {
		position: this.position.clone(),
	}

	update(map: GameMap) {
		if (this.destroyed) return;
		this.snapshot();
	}

	/**
	 * 创建快照
	 */
	snapshot() {
		this.last.position.copy(this.position);
	}

	/**
	 * 使物体在渲染时进行渲染插值
	 * @param alpha 插值数值, 范围0-1
	 */
	lerp(alpha: number) {
		if (alpha > 1) alpha = 1;
		this.object3d?.position.lerpVectors(
			this.last.position,
			this.position,
			alpha
		);
		if (this.object3d) this.object3d.position.z *= -1;
	}

	destroy() {
		this.map?.remove(this); // 转发到地图移除
		this.destroyed = true;
	}
}