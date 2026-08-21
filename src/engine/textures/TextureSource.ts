import { Source } from "three";
import { TextureSource as PixiSource } from "pixi.js"

export class TextureSource {
	three: Source;
	pixi: PixiSource;

	data: Exclude<TexImageSource, VideoFrame>;
	// 当前仅支持Image, 所以就写image
	constructor(data: Exclude<TexImageSource, VideoFrame>) {
		this.three = new Source(data);
		this.pixi = new PixiSource({ resource: data });

		this.data = data;
	}

	/** 释放纹理源 */
	dispose() {

		let data: TexImageSource = this.three.data;
		this._disposeTexImageSource(data);

		this.pixi.source.destroy();
	}

	private _disposeTexImageSource(data: TexImageSource) {
		if (data instanceof Image) {
			data.onload = null;
			data.onerror = null;
			data.src = '';
		} else if (data instanceof ImageBitmap) {
			data.close();
		} else if (data instanceof ImageData) {
			// 只能等gc
			this.three.data = null;
		} else if (data instanceof HTMLCanvasElement) {
			data.remove();
			data.width = 0;
		} else if (data instanceof HTMLVideoElement) {
			data.pause();
			data.onload = null;
			data.onerror = null;
			data.src = '';
		}
	}
}