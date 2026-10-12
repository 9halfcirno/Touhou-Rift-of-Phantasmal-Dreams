import { uuid } from "../utils/uuid";
import { AudioFormat, AudioPannerOptions, AudioSourceData } from "./types";

/** Asset级参数, 建立发声节点时一次性带入 */
export type AudioAssetOptions = {
	volume?: number;
	rate?: number;
	loop?: boolean;
	positional?: boolean;
	maxVoices?: number;
	panner?: AudioPannerOptions;
}

/**
 * 音频资源
 *
 * 只描述"这段声音是什么", 不持有任何音频库对象。
 * 发声节点由AudioSystem按asset惰性建立。
 * 音量/速率/循环记在asset上而非全局, 因此同一份字节可以包装出
 * 音量不同的多个asset而互不干扰 —— 它们共享同一份解码结果, 后端只解码一次。
 */
export class AudioAsset {
	readonly id = uuid();
	/** 注册时使用的路径, 流式播放直接拿它当播放源 */
	readonly src: string;
	readonly format: AudioFormat;
	/** 声场参数, 非空间音频时为null */
	readonly panner: AudioPannerOptions | null;

	volume: number;
	rate: number;
	loop: boolean;
	/** 是否按发声位置做衰减与左右定位 */
	positional: boolean;
	/** 缓冲模式下同源最多同时发声数; 流式模式只有单一元素, 此值无意义 */
	maxVoices: number;

	private _data: AudioSourceData | null;

	constructor(data: AudioSourceData, src: string, format: AudioFormat, option: AudioAssetOptions = {}) {
		this._data = data;
		this.src = src;
		this.format = format;
		this.volume = option.volume ?? 1;
		this.rate = option.rate ?? 1;
		this.loop = option.loop ?? false;
		this.positional = option.positional ?? false;
		this.maxVoices = option.maxVoices ?? 8;
		this.panner = option.panner ?? null;
	}

	/** 原始字节(缓冲模式)或播放URL(流式模式), 已释放时为null */
	get data(): AudioSourceData | null {
		return this._data;
	}

	/** 是否流式模式: 字节没进内存, 由后端边下边播 */
	get streaming(): boolean {
		return typeof this._data === "string";
	}

	/** 已占用的字节数, 流式模式恒为0, 用于资源统计 */
	get byteLength(): number {
		return typeof this._data === "string" || this._data === null ? 0 : this._data.byteLength;
	}

	/**
	 * 释放原始字节
	 *
	 * 已建好的发声节点不受影响(它持有解码后的AudioBuffer), 要一并释放请调用
	 * AudioSystem.disposeAsset。
	 */
	release(): void {
		this._data = null;
	}
}
