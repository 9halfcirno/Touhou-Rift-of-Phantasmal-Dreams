import { AnimationTexture } from "./AnimationTexture";
import { ImageLoader } from "./ImageLoader";
import { Texture } from "./Texture";
import { TextureSource } from "./TextureSource";
import { AnimationTextureData, TextureLoadConfig as TextureLoadOption } from "./types";

export class TextureLoader {
	private imageLoader = new ImageLoader();
	caches = new Map<string, TextureSource>();

	async load(option: TextureLoadOption): Promise<Texture> {
		if (option.cache !== false && this.caches.has(option.src)) {
			let source = this.caches.get(option.src)!;
			return option.animation ? new AnimationTexture(source, option.animation) : new Texture(source)
		}
		try {
			let img = await this.imageLoader.load(option.src);
			let source = new TextureSource(img);
			this.caches.set(option.src, source);
			return option.animation ? new AnimationTexture(source, option.animation) : new Texture(source)
		} catch (e) {
			return Texture.ERROR_TEXTURE;
		}
	}
}