import { EngineError } from "../errors/EngineError";
import { TextureAsset } from "./TextureAsset";
import { AnimationClip, UvRect } from "./types";

/**
 * 动画播放状态
 *
 * 一个TextureAsset可以共享给任意多个实体, 而每个实体各自持有一份播放状态。
 * 只输出"当前该显示图集里的哪一帧", 不接触任何渲染库对象。
 */
export class AnimationAsset {
	readonly asset: TextureAsset;

	currentName: string | null = null;
	current: AnimationClip | null = null;

	/** 当前帧在图集表中的索引 */
	frameIndex = 0;

	private cursor = 0;
	private lastFrameTick = -1;
	private finished = false;
	private _rect: UvRect = { u: 0, v: 0, w: 1, h: 1 };

	constructor(asset: TextureAsset) {
		this.asset = asset;
	}

	get rect(): UvRect {
		return this.asset.atlas.getRect(this.frameIndex, this._rect);
	}

	/** 当前帧的关键帧名, 无则为null */
	get keyframe(): string | null {
		const clip = this.current;
		if (!clip || this.cursor >= clip.keyframes.length) return null;
		return clip.keyframes[this.cursor];
	}

	switch(name: string) {
		const clip = this.asset.atlas.clips[name];
		if (!clip) {
			console.warn(`[AnimationAsset/switch] 尝试切换到不存在的动画: ${name}`);
			return;
			// throw new EngineError("AnimationAsset", "尝试切换到不存在的动画: " + name);
		}
		this.current = clip;
		this.currentName = name;
		this.cursor = 0;
		this.frameIndex = clip.frames[0] ?? 0;
		this.lastFrameTick = -1;
		this.finished = false;
	}

	/**
	 * 推进动画
	 * @param tick 当前逻辑帧号, 由调用方传入以免依赖Game
	 */
	update(tick: number) {
		const clip = this.current;
		if (!clip || clip.frames.length === 0) return;

		// 首次运行(或刚switch)时, 从当前tick开始计时并应用第一帧
		if (this.lastFrameTick === -1) {
			this.lastFrameTick = tick;
			this.applyCursor(0);
			return;
		}
		if (this.finished) return;
		if (tick - this.lastFrameTick < clip.durations[this.cursor]) return;

		// 推进到下一帧
		if (this.cursor + 1 < clip.frames.length) {
			this.cursor++;
			this.lastFrameTick = tick;
			this.applyCursor(this.cursor);
			return;
		}

		// 到达动画末尾: next > loop > 冻结
		if (clip.next) {
			this.switch(clip.next);
			return; // 下次update会初始化并应用第一帧
		}
		if (clip.loop) {
			this.cursor = 0;
			this.lastFrameTick = tick;
			this.applyCursor(0);
			return;
		}
		// 不循环且无next: 冻结在最后一帧
		this.finished = true;
		this.lastFrameTick = tick;
	}

	private applyCursor(index: number) {
		const clip = this.current;
		if (!clip) return;
		this.cursor = Math.min(index, clip.frames.length - 1);
		this.frameIndex = clip.frames[this.cursor];
	}
}
