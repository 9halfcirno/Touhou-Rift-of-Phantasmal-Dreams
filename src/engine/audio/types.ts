/**
 * 可作为音频源的数据, 与任何音频库无关
 *
 * ArrayBuffer是已下载的原始字节; string是交给后端流式加载的URL(不预取字节)。
 */
export type AudioSourceData = ArrayBuffer | string;

/** 支持的音频编码, 值与文件扩展名一致 */
export type AudioFormat = "mp3" | "ogg" | "opus" | "wav" | "m4a" | "aac" | "webm" | "flac";

export type AudioLoadConfig = {
	src: string;
	cache?: boolean;
	/** 播放音量, 0~1, 记在asset上 */
	volume?: number;
	/** 播放速率, 1为原速, 记在asset上 */
	rate?: number;
	/** 是否循环播放, 记在asset上 */
	loop?: boolean;
	/** 强制指定编码; 缺省由src的扩展名推断 */
	format?: AudioFormat;
	/** 流式播放: 不下载字节, 把src原样交给后端边下边播, 适合BGM等长音频 */
	stream?: boolean;
	/** 空间音频: 按发声位置做衰减与左右定位, 只应给少量发声体开启 */
	positional?: boolean;
	/** 缓冲模式下同源最多同时发声数, 超出则拒绝新发声; 默认8 */
	maxVoices?: number;
	/** 声场参数, 仅positional生效 */
	panner?: AudioPannerOptions;
}

/**
 * 声场参数, 对应Web Audio的PannerNode
 *
 * 字段名与PannerNode一致, 由播放层直接套用。
 */
export type AudioPannerOptions = {
	/** 此距离内音量不衰减 */
	refDistance?: number;
	/** 超过此距离不再衰减(衰减被钳在0) */
	maxDistance?: number;
	/** 衰减曲线陡度, 1为符合真实 inverse 衰减 */
	rolloffFactor?: number;
	distanceModel?: "linear" | "inverse" | "exponential";
	/** 定位模型; HRTF更真实但开销大得多, 大量声源务必用equalpower */
	panningModel?: "equalpower" | "HRTF";
}
