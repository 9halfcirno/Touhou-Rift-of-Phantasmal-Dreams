import { EngineError } from "../errors/EngineError";
import { TextureAsset } from "./TextureAsset";
import { AnimationClip, UvRect } from "./types";

/**
 * 关键帧回调
 * @param name 该帧的关键帧名
 * @param frameIndex 该帧在图集表中的索引
 * @param clipName 当前动画名
 */
export type AnimationKeyframeCallback = (
	name: string,
	frameIndex: number,
	clipName: string | null
) => void;

/**
 * 动画播放状态
 *
 * 一个TextureAsset可以共享给任意多个实体, 而每个实体各自持有一份播放状态。
 * 只输出"当前该显示图集里的哪一帧", 不接触任何渲染库对象。
 * 帧数据里的keyframe在此转成事件往外回调, 但本类不依赖任何事件系统。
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
	private _keyframeCbs: AnimationKeyframeCallback[] = [];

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

	/**
	 * 订阅关键帧事件
	 *
	 * 事件在帧变为当前帧的那一tick同步派发; 同一帧驻留多个tick只派发一次。
	 * 回调中可安全地switch动画或增删订阅者。
	 * @returns 取消订阅的函数
	 */
	onKeyframe(cb: AnimationKeyframeCallback): () => void {
		this._keyframeCbs.push(cb);
		return () => this.offKeyframe(cb);
	}

	offKeyframe(cb: AnimationKeyframeCallback): void {
		const i = this._keyframeCbs.indexOf(cb);
		if (i >= 0) this._keyframeCbs.splice(i, 1);
	}

	/**
	 * 切换到指定动画
	 * @param name 动画名
	 * @param tick 当前逻辑帧号; 省略时首帧关键帧延到下一次update补发
	 */
	switch(name: string, tick?: number) {
		const clip = this.asset.atlas.clips[name];
		if (!clip) {
			console.warn(`[AnimationAsset/switch] 尝试切换到不存在的动画: ${name}`);
			return;
			// throw new EngineError("AnimationAsset", "尝试切换到不存在的动画: " + name);
		}
		this.current = clip;
		this.currentName = name;
		this.finished = false;

		if (tick === undefined) {
			// 没tick就无法给计时基准定位: 先换帧, 首帧关键帧留到下次update补发
			this.cursor = 0;
			this.frameIndex = clip.frames[0] ?? 0;
			this.lastFrameTick = -1;
			return;
		}
		this.applyFrame(0, tick);
	}

	/**
	 * 推进动画
	 * @param tick 当前逻辑帧号, 由调用方传入以免依赖Game
	 */
	update(tick: number) {
		const clip = this.current;
		if (!clip || clip.frames.length === 0) return;

		// switch时没拿到tick, 在此初始化并补发首帧关键帧
		if (this.lastFrameTick === -1) {
			this.applyFrame(0, tick);
			return;
		}
		if (this.finished) return;
		if (tick - this.lastFrameTick < clip.durations[this.cursor]) return;

		// 推进到下一帧
		if (this.cursor + 1 < clip.frames.length) {
			this.applyFrame(this.cursor + 1, tick);
			return;
		}

		// 到达动画末尾: next > loop > 冻结
		if (clip.next) {
			this.switch(clip.next, tick); // 带tick: 新动画首帧关键帧当tick立即派发
			return;
		}
		if (clip.loop) {
			this.applyFrame(0, tick);
			return;
		}
		// 不循环且无next: 冻结在最后一帧
		this.finished = true;
		this.lastFrameTick = tick;
	}

	/**
	 * 应用一帧
	 *
	 * 改帧的唯一入口: 初始化/推进/回卷三条路径全部收敛到这里,
	 * 关键帧事件才不会漏发或与帧错位。
	 * @param index 帧在动画内的序号(cursor), 不是图集全局索引
	 * @param tick 当前逻辑帧号, 作为下一帧的计时基准
	 */
	private applyFrame(index: number, tick: number) {
		const clip = this.current;
		if (!clip) return;
		this.cursor = Math.min(Math.max(index, 0), clip.frames.length - 1);
		this.frameIndex = clip.frames[this.cursor];
		this.lastFrameTick = tick;
		this.dispatchKeyframe(this.cursor);
	}

	private dispatchKeyframe(cursor: number) {
		const clip = this.current;
		if (!clip) return;
		const name = clip.keyframes[cursor];
		if (!name) return;
		// 快照: 回调中可能增删订阅者
		for (const cb of this._keyframeCbs.slice()) {
			try {
				cb(name, clip.frames[cursor], this.currentName);
			} catch (e) {
				console.error(`[AnimationAsset:dispatchKeyframe] 处理关键帧 "${name}" 的回调时出现错误`, e);
			}
		}
	}
}
