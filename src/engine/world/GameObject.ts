import { Position } from "../math/Position";
import { uuid } from "../utils/uuid";
import { type GameMap } from "../maps/GameMap";

/**
 * 逻辑对象基类
 *
 * 只描述"这个物体在哪、是否存活", 不持有任何渲染对象。
 * 渲染层通过MotionStore读取变换, 通过VisualSource读取外观。
 */
export class GameObject {
	map: GameMap | null = null;
	position = new Position(0, 0, 0);
	uuid = uuid();
	destroyed: boolean = false;

	update(map: GameMap) {
		if (this.destroyed) return;
	}

	destroy() {
		this.map?.remove(this); // 转发到地图移除
		this.destroyed = true;
	}
}
