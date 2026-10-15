import { AnimationAsset, TextureAsset } from "@/engine/media";
import { BlendMode, VisualSource } from "@/engine/render/VisualBackend";
import { GameObject2D } from "@/engine/world";
import { GameMap } from "@/engine/maps/GameMap";

/**
 * 子弹
 *
 * 走实例化渲染: 同类子弹共享一个draw call。
 */
export class Bullet extends GameObject2D {//implements VisualSource {
	override readonly instanced = true;

	override blend: BlendMode = "add";
	override layer = 5;

	life = 200;

	velocity = { x: 0, y: 0 };

	constructor(asset: TextureAsset, animation?: AnimationAsset) {
		super(asset, animation);
	}

	override update(map: GameMap) {
		super.update(map);
		if (this.destroyed) return;

		this.position.x += this.velocity.x;
		this.position.z += this.velocity.y;

		if (this.life < 0) this.destroy()
		
		this.life--;
	}
}
