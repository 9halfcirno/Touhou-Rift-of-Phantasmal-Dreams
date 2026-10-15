import { Vector2 } from "@/engine/math/Vector";
import { AnimationAsset, TextureAsset } from "@/engine/media";
import { GameObject2D } from "@/engine/world";
import { EntityInitOptions } from "./types";

/**
 * 这是2.5D游戏实体对象，由于是2.5D所以是GameObject2D
 */
export class Entity extends GameObject2D {

	rotation = new Vector2();
	speed: number = 0;

	constructor(opt: EntityInitOptions) {
		super(opt.asset, opt.animation);
		this.speed = opt.speed
	}

	step() {
		const speed = this.speed

		if (!speed) return;

		const yaw = this.rotation.x;
		const pitch = this.rotation.y;

		const cosPitch = Math.cos(pitch);

		const vx = Math.sin(yaw) * cosPitch * speed;
		const vy = Math.sin(pitch) * speed;
		const vz = Math.cos(yaw) * cosPitch * speed;

		this.position.add(vx, vy, vz);
	}
}