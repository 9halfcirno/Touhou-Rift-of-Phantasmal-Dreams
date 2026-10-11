/** 可作为纹理源的图像数据, 与任何渲染库无关 */
export type TextureSourceData = Exclude<TexImageSource, VideoFrame>;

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

/**
 * 归一化UV矩形
 *
 * v 以纹理左下角为原点(GL约定), 由图集构建时从"左上角原点"的像素坐标换算而来。
 */
export type UvRect = {
	u: number;
	v: number;
	w: number;
	h: number;
}

/** 编译后的动画片段, 帧号是AtlasTable的索引 */
export type AnimationClip = {
	/** 每帧在AtlasTable中的索引 */
	frames: number[];
	/** 每帧持续时间, 单位为tick, 与frames等长 */
	durations: number[];
	/** 每帧的关键帧名, 与frames等长, 无则为null */
	keyframes: (string | null)[];
	/** 到达末尾后切换的动画, 优先级高于loop */
	next: string | null;
	/** 是否循环, 默认true */
	loop: boolean;
}
