import { AnimationClip, AnimationTextureData, UvRect } from "./types";

/**
 * 图集帧表
 *
 * 所有帧的归一化UV矩形集中存放在一块Float32Array中, 每帧占4个浮点(u,v,w,h)。
 * 这样渲染层可以整块上传为uniform/attribute, 逐实例取帧而不必改写纹理状态。
 */
export class AtlasTable {
	readonly rects: Float32Array;
	readonly frameCount: number;
	readonly clips: Record<string, AnimationClip>;

	constructor(rects: Float32Array, frameCount: number, clips: Record<string, AnimationClip> = {}) {
		this.rects = rects;
		this.frameCount = frameCount;
		this.clips = clips;
	}

	/** 整张纹理作为单帧, 用于无动画的纹理 */
	static single(): AtlasTable {
		return new AtlasTable(new Float32Array([0, 0, 1, 1]), 1);
	}

	/**
	 * 由动画数据构建帧表
	 * @param data 动画数据(像素坐标, 左上角为原点)
	 * @param texWidth 纹理像素宽
	 * @param texHeight 纹理像素高
	 */
	static fromAnimationData(data: AnimationTextureData, texWidth: number, texHeight: number): AtlasTable {
		const rects: number[] = [];
		const clips: Record<string, AnimationClip> = {};

		for (const name in data.animations) {
			const animation = data.animations[name];
			const frames: number[] = [];
			const durations: number[] = [];
			const keyframes: (string | null)[] = [];

			for (const f of animation.frames) {
				const base = rects.length / 4;
				rects.push(
					f.x / texWidth,
					1 - f.y / texHeight - f.height / texHeight,
					f.width / texWidth,
					f.height / texHeight
				);
				frames.push(base);
				durations.push(Math.max(1, f.duration));
				keyframes.push(f.keyframe ?? null);
			}

			clips[name] = {
				frames,
				durations,
				keyframes,
				next: animation.next ?? null,
				loop: animation.loop !== false
			};
		}

		return new AtlasTable(new Float32Array(rects), rects.length / 4, clips);
	}

	/**
	 * 读取指定帧的UV矩形
	 * @param index 帧索引
	 * @param out 复用的输出对象, 省略时新建
	 */
	getRect(index: number, out: UvRect = { u: 0, v: 0, w: 1, h: 1 }): UvRect {
		if (this.frameCount === 0) return out;

		const base = Math.min(Math.max(index, 0), this.frameCount - 1) * 4;
		out.u = this.rects[base];
		out.v = this.rects[base + 1];
		out.w = this.rects[base + 2];
		out.h = this.rects[base + 3];
		return out;
	}
}
