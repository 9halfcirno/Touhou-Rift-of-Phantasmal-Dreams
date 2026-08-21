import { NearestFilter, NearestMipmapNearestFilter, NearestMipMapNearestFilter, Texture as TTex } from "three"
import { Texture as PTex } from "pixi.js";
import { TextureSource } from "./TextureSource";
import { Vector2 } from "../math/Vector";


/**
 * 统一的纹理封装, 避免THREE.Texture和PIXI.Texture到处乱飞(
 */
export class Texture {
	three: TTex | null = null;
	pixi: PTex | null = null;
	private _source: TextureSource;

	offset = new Vector2();
	repeat = new Vector2(1, 1);


	constructor(source: TextureSource) {
		this._source = source;
		this.three = new TTex();
		this.three.source = source.three;
		this.three.minFilter = NearestFilter;
		this.three.magFilter = NearestFilter;
		this.three.needsUpdate = true;
		this.pixi = new PTex({ source: source.pixi })
	}

	get source() {
		return this._source
	}
	set source(s: TextureSource) {
		if (this.three) {
			this.three.source = s.three;
			this.three.needsUpdate = true;
		}
	}

	get width() {
		return this.source.data.width;
	}

	get height() {
		return this.source.data.height;
	}

	render() {
		this.three?.offset.copy(this.offset);
		this.three?.repeat.copy(this.repeat);
	}

	dispose() {
		// 仅销毁纹理对象
		this.three?.dispose();
		this.pixi?.destroy(false); // 不销毁纹理源
	}

	static caches = new Map<string, TextureSource>();
	/**
	 * 异步加载一个纹理
	 * @param alias 纹理名
	 * @param url 目标纹理的URL
	 */
	static load(alias: string, url: string, useCache = true): Promise<Texture> {
		if (useCache && this.caches.has(alias) === true) {
			return Promise.resolve(new Texture(this.caches.get(alias)!))
		}
		return new Promise((res, rej) => {
			let img = new Image(1, 1);
			img.onload = (e) => { 
				img.width = img.naturalWidth;
				img.height = img.naturalHeight;
				let source = new TextureSource(img);
				let tex = new Texture(source);
				this.caches.set(alias, source);
				res(tex);
			}
			img.onerror = (e) => {
				if (this.ERROR_TEXTURE) {
					console.error(`Image load failed: "${url}"`);
					res(this.ERROR_TEXTURE)
				};
				rej(`Image load failed: "${url}"`)
			}
			img.src = url;
		})
	}

	static ERROR_TEXTURE: Texture;
}

Texture.ERROR_TEXTURE = await Texture.load("engine_error", `${new URL("./error.png", import.meta.url)}`)