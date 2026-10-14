import { GameObject } from "../world/GameObject";
import { MotionStore } from "../world/MotionStore";
import { uuid } from "../utils/uuid";
import { GameScene } from "../core/GameScene";
import { GameCamera } from "../core/GameCamera";

/** 地图装饰物的纯数据描述, 几何体由渲染层构建 */
export type MapDecor = {
	ground?: { width: number; height: number };
}

export class GameMap {
	objects = new Map<string, GameObject>();
	motion = new MotionStore();
	decor?: MapDecor;
	/**
	 * 地图自带的相机
	 *
	 * 游戏侧可直接改它的数据, 或用follow/shake/子类化update做镜头效果。
	 */
	camera = new GameCamera();

	uuid = uuid();

	/** 当前逻辑帧号, 由GameScene每tick写入; 对象据此驱动自身动画等自更新 */
	frame = 0;

	onObjectAdded: ((obj: GameObject) => void) | null = null;
	onObjectRemoved: ((obj: GameObject) => void) | null = null;

	/**
	 * 将游戏对象添加进地图
	 * @param object 添加的游戏对象
	 */
	add(object: GameObject) {
		this.objects.set(object.uuid, object);
		if (object.map !== this) object.map?.remove(object); // 先移除
		object.map = this;

		this.motion.create(object.uuid);
		// 出生即定位: 走teleport才不会在第一个tick从槽位上一个占用者的位置插值飞出
		this.motion.teleport(object.uuid, object.position.x, object.position.y, object.position.z);
		this.onObjectAdded?.(object);
	}

	/**
	 * 从地图中移除游戏对象
	 * @param object 要移除的游戏对象或其uuid
	 */
	remove(object: GameObject | string) {
		if (typeof object === "string") { // 字符串转对象
			if (!this.objects.has(object)) return;
			object = this.objects.get(object)!;
		}
		if (!this.objects.has(object.uuid)) return; // 没有映射就返回

		this.objects.delete(object.uuid); // 移除映射
		object.map = null; // 移除引用
		this.onObjectRemoved?.(object);
		this.motion.destroy(object.uuid);
	}

	enter(scene: GameScene) {
		scene.renderLayer.attach(this);
	}

	exit(scene: GameScene) {
		scene.renderLayer.detach();
	}

	update() {
		this.motion.snapshot();
		for (let [_, obj] of this.objects) {
			obj.update(this);
			this.motion.set(obj.uuid, obj.position.x, obj.position.y, obj.position.z);
		}
	}
}
