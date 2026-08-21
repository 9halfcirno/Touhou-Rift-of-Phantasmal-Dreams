import { Group } from "three";
import { GameObject } from "../objects";
import { uuid } from "../utils/uuid";
import { GameScene } from "../core/GameScene";

export class GameMap {
	objects = new Map<string, GameObject>();
	objectGroup = new Group();
	group = new Group();

	uuid = uuid();

	constructor() {
		this.group.add(this.objectGroup);
	}

	/**
	 * 将游戏对象添加进地图
	 * @param object 添加的游戏对象
	 */
	add(object: GameObject) {
		this.objects.set(object.uuid, object);
		if (object.map !== this) object.map?.remove(object); // 先移除
		object.map = this;
		// 有才添加
		object.object3d && this.objectGroup.add(object.object3d);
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
		let obj = object.object3d;
		if (obj) {
			this.objectGroup.remove(obj);
		}
	}

	enter(scene: GameScene) { 
		scene.scene.add(this.group)
	}
	
	exit(scene: GameScene) {
		scene.scene.remove(this.group)
	}

	update() {
		for (let [_, obj] of this.objects) {
			obj.update(this)
		}
	}

	/**
	 * 对地图中GameObject进行渲染插值
	 * @param alpha 插值数值
	 */
	lerp(alpha: number) {
		for (let [_, obj] of this.objects) {
			obj.lerp(alpha)
		}
	}
}