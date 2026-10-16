import { uuid } from "../utils/uuid";
import { AtlasTable } from "./AtlasTable";
import { TextureSourceData } from "./types";

/**
 * 纹理资源
 *
 * 只描述"这张图是什么", 不持有任何渲染库对象。
 * THREE.Texture等GPU句柄由渲染层的纹理注册表按asset惰性建立。
 * 帧信息存放在图集表中, 而非纹理自身的offset/repeat —— 后者是全局状态,
 * 会导致共享同一纹理的多个实体无法各显各帧。
 */
export class TextureAsset {
	readonly id = uuid();
	readonly data: TextureSourceData;
	readonly atlas: AtlasTable;

	constructor(data: TextureSourceData, atlas: AtlasTable = AtlasTable.single()) {
		this.data = data;
		this.atlas = atlas;
	}

	get width(): number {
		return this.data.width;
	}

	get height(): number {
		return this.data.height;
	}

	/** 释放图像数据占用的内存, GPU句柄由渲染层自行销毁 */
	release(): void {
		const data = this.data;
		if (typeof Image !== 'undefined' && data instanceof Image) {
			data.onload = null;
			data.onerror = null;
			data.src = '';
		} else if (typeof ImageBitmap !== 'undefined' && data instanceof ImageBitmap) {
			data.close();
		} else if (typeof HTMLCanvasElement !== 'undefined' && data instanceof HTMLCanvasElement) {
			data.width = 0;
			data.height = 0;
		} else if (typeof HTMLVideoElement !== 'undefined' && data instanceof HTMLVideoElement) {
			data.pause();
			data.onload = null;
			data.onerror = null;
			data.src = '';
		}
	}
}
