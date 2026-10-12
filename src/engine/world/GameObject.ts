import { Position } from "../math/Position";
import { uuid } from "../utils/uuid";
import { type GameMap } from "../maps/GameMap";
import { BroadcastTarget } from "../broadcast";

/**
 * 逻辑对象基类
 *
 * 只描述"这个物体在哪、是否存活", 不持有任何渲染对象。
 * 渲染层通过MotionStore读取变换, 通过VisualSource读取外观。
 */
export class GameObject extends BroadcastTarget {
	map: GameMap | null = null;
	position = new Position(0, 0, 0);
	uuid = uuid();
	destroyed: boolean = false;

	update(map: GameMap) {
		if (this.destroyed) return;
	}

	/**
	 * 瞬移到指定位置, 渲染层不会对其插值
	 *
	 * 一切"跳位"(出界回收、传送、复位)都必须走这里而不是直接改position,
	 * 否则渲染帧会在旧位置与新位置之间插值, 看到物体高速飞过去。
	 * @param z 省略则保持当前深度
	 */
	teleport(obj: GameObject): void;
	teleport(x: number, y: number, z: number): void
	teleport(x: GameObject | number, y: number = this.position.y, z: number = this.position.z) {
		if (x instanceof GameObject) {
			y = x.position.y;
			z = x.position.z;
			x = x.position.x;
		}
		this.position.set(x, y, z);
		this.map?.motion.teleport(this.uuid, x, y, z);
	}

	destroy() {
		this.map?.remove(this); // 转发到地图移除
		this.destroyed = true;
	}
}
