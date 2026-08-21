import { type TextureSource } from "pixi.js";
import { type Source } from "three";

export type TextureSourceLike = {
	three: Source;
	pixi: TextureSource;
}

export type TextureLoadConfig = {
	src: string;
	cache?: boolean;
	animation?: AnimationTextureData;
}

export type AnimationTextureData = {
	/** 版本信息 */
	version: number;
	/** 动画数据 */
	animations: Record<string, {
		/** 帧列表 */
		frames: Array<{
			/** 帧位置信息 */
			x: number;
			y: number;
			/** 帧大小 */
			width: number;
			height: number;

			/** 帧持续时间, 单位为tick */
			duration: number;
			/** 关键帧, 用于派发动画事件 */
			keyframe?: string;
		}>;
		/** 
		 * 下一个动画, 用于自动切换动画
		 * 优先级高于loop
		 */
		next?: string;
		/** 控制动画是否自动循环播放, 默认true */
		loop?: boolean;
	}>
}