import { AudioAsset } from "./AudioAsset";
import { AudioLoader } from "./AudioLoader";
import { guessAudioFormat } from "./format";
import { AudioLoadConfig, AudioSourceData } from "./types";

/**
 * 音频资源注册表
 *
 * 负责取回音频源并构建AudioAsset。缓冲模式缓存的是字节而非资源对象,
 * 因此同一个文件可以被包装成带不同音量/循环的asset而不重复下载。
 * 流式模式(stream)不碰字节, src原样写进asset交给后端边下边播。
 */
export class AudioRegistry {
	private loader = new AudioLoader();
	private sourceData = new Map<string, ArrayBuffer>();

	async load(option: AudioLoadConfig): Promise<AudioAsset | undefined> {
		const format = option.format ?? guessAudioFormat(option.src);
		if (!format) {
			console.error(`[AudioRegistry.load] 无法识别音频格式: "${option.src}"`)
			return undefined;
		}

		let data: AudioSourceData;
		if (option.stream) {
			data = option.src;
		} else {
			try {
				data = await this.getData(option.src, option.cache);
			} catch (e) {
				console.error(`[AudioRegistry.load] ${e}`)
				return undefined;
			}
		}

		return new AudioAsset(data, option.src, format, option);
	}

	private async getData(src: string, cache = true): Promise<ArrayBuffer> {
		const cached = this.sourceData.get(src);
		if (cache && cached) return cached;

		const data = await this.loader.load(src);
		if (cache) this.sourceData.set(src, data);
		return data;
	}
}
