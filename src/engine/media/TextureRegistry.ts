import { AtlasTable } from "./AtlasTable";
import { createErrorTexture, ERROR_ASSET } from "./errorAsset";
import { ImageLoader } from "./ImageLoader";
import { TextureAsset } from "./TextureAsset";
import { AnimationTextureData, TextureLoadConfig, TextureSourceData } from "./types";

/**
 * 纹理资源注册表
 *
 * 负责加载图像并构建TextureAsset。缓存的是图像数据而非资源对象,
 * 因此同一张图可以被多次包装成带不同图集的asset而不重复下载。
 */
export class TextureRegistry {
	private imageLoader = new ImageLoader();
	private imageData = new Map<string, TextureSourceData>();

	async load(option: TextureLoadConfig): Promise<TextureAsset> {
		let data: TextureSourceData;
		try {
			data = await this.getImageData(option.src, option.cache);
		} catch (e) {
			console.error(`[TextureRegistry.load] ${e}`);
			return this.createErrorAsset(option.animation);
		}

		const atlas = option.animation
			? AtlasTable.fromAnimationData(option.animation, data.width, data.height)
			: AtlasTable.single();
		return new TextureAsset(data, atlas);
	}

	/**
	 * 加载失败时的兜底资源
	 *
	 * 图集信息来自调用方提供的动画数据而非图片, 因此兜底纹理同样要带上帧表,
	 * 否则AnimationAsset.switch会找不到动画而抛错。
	 * 归一化尺寸取图片与数据外延的较大值, 保证UV不会越出[0,1]。
	 */
	private createErrorAsset(animation?: AnimationTextureData): TextureAsset {
		if (!animation) return ERROR_ASSET;

		let width = ERROR_ASSET.width;
		let height = ERROR_ASSET.height;
		for (const name in animation.animations) {
			for (const f of animation.animations[name].frames) {
				width = Math.max(width, f.x + f.width);
				height = Math.max(height, f.y + f.height);
			}
		}

		// 棋盘格按数据外延生成, 兜底贴图的尺寸才和真实帧一致
		const asset = createErrorTexture(width, height);
		return new TextureAsset(asset.data, AtlasTable.fromAnimationData(animation, width, height));
	}

	private async getImageData(src: string, cache = true): Promise<TextureSourceData> {
		const cached = this.imageData.get(src);
		if (cache && cached) return cached;

		const img = await this.imageLoader.load(src);
		if (cache) this.imageData.set(src, img);
		return img;
	}
}
