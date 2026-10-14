import { TextureAsset } from "./TextureAsset";

/**
 * 错误纹理
 *
 * 同步生成的品红/黑棋盘格, 因此不存在顶层await, 也不会因为网络失败而拿不到兜底纹理。
 */
const DEFAULT_SIZE = 16;
const CELL = 8;

export function createErrorTexture(width = DEFAULT_SIZE, height = DEFAULT_SIZE): TextureAsset {
	const data = new ImageData(width, height);
	const px = data.data;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const i = (y * width + x) * 4;
			const on = (((x / CELL) | 0) + ((y / CELL) | 0)) % 2 === 0;
			px[i] = on ? 255 : 0;
			px[i + 1] = 0;
			px[i + 2] = on ? 255 : 0;
			px[i + 3] = 255;
		}
	}
	return new TextureAsset(data);
}

export const ERROR_ASSET: TextureAsset = createErrorTexture();
