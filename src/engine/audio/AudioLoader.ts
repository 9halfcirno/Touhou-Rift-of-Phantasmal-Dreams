/**
 * 音频加载器
 *
 * 只负责把src取成原始字节, 不做解码 —— 解码交给播放后端。
 */
export class AudioLoader {
	async load(src: string): Promise<ArrayBuffer> {
		let res: Response;
		try {
			res = await fetch(src);
		} catch (e) {
			throw `Audio fetch failed: "${src}" (${e})`;
		}
		if (!res.ok) {
			throw `Audio fetch failed: "${src}" (HTTP ${res.status})`;
		}

		// dev服务器会把不存在的路径回退成index.html并返回200,
		// 这种字节交给解码器只会得到一句难懂的报错, 在这里就拦掉。
		const type = res.headers.get("content-type") ?? "";
		if (type.startsWith("text/")) {
			throw `Audio fetch failed: "${src}" (返回的是 ${type}, 不是音频)`;
		}

		return await res.arrayBuffer();
	}
}
