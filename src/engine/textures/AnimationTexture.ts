import { type Game } from "../core/Game";
import { EngineError } from "../errors/EngineError";
import { Texture } from "./Texture";
import { TextureSource } from "./TextureSource";
import { AnimationTextureData } from "./types";

export class AnimationTexture extends Texture {
	animations: AnimationTextureData["animations"];
	currentAnimation: AnimationTextureData["animations"][string] | null = null;
	frame: number = 0;
	/** 上次切换帧时的tick帧号, -1表示尚未开始计时 */
	private lastFrameTick: number = -1;
	constructor(source: TextureSource, data: AnimationTextureData) {
		super(source);
		this.animations = data.animations;
	}

	switch(name: string) {
		if (!(name in this.animations)) {
			throw new EngineError("AnimationTexture", "尝试切换到不存在的动画: " + name);
		}
		this.currentAnimation = this.animations[name];
		this.frame = 0;
		this.lastFrameTick = -1;
	}

	update(game: Game) {
		if (!this.currentAnimation) return; // 没有动画就跳过
		const animation = this.currentAnimation;
		const frames = animation.frames;
		if (frames.length === 0) return; // 没有帧就跳过

		const currentTick = game.TickSystem.frame;
		// 首次运行(或刚switch)时, 从当前tick开始计时并应用第一帧
		if (this.lastFrameTick === -1) {
			this.lastFrameTick = currentTick;
			this.applyFrame(this.frame);
			return;
		}
		// 动画已结束(冻结在最后一帧)
		if (this.frame >= frames.length) return;

		const frameData = frames[this.frame];
		const duration = Math.max(1, frameData.duration); // 防御duration<=0
		if (currentTick - this.lastFrameTick < duration) return;

		// 推进到下一帧
		if (this.frame + 1 < frames.length) {
			this.frame++;
			this.lastFrameTick = currentTick;
			this.applyFrame(this.frame);
			return;
		}

		// 到达动画末尾: next > loop > 冻结
		if (animation.next) {
			this.switch(animation.next);
			return; // 下次update会初始化并应用第一帧
		}
		if (animation.loop !== false) {
			this.frame = 0;
			this.lastFrameTick = currentTick;
			this.applyFrame(0);
			return;
		}
		// 不循环且无next: 冻结在最后一帧, 画面保持最后一帧
		this.frame = frames.length;
		this.lastFrameTick = currentTick;
	}

	/** 将指定帧的图集区域应用到three纹理的offset/repeat */
	private applyFrame(index: number) {
		const animation = this.currentAnimation;
		if (!animation || animation.frames.length === 0) return;
		const f = animation.frames[Math.min(index, animation.frames.length - 1)];
		const W = this.width;
		const H = this.height;
		const t = this.three;
		if (!W || !H || !t) return;
		
		// 计算offset/repeat
		this.offset.set(f.x / W, 1 - (f.y / H) - (f.height / H));
		this.repeat.set(f.width / W, f.height / H);
		t.needsUpdate = true;
	}
}