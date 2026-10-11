import { NearestFilter, Source, Texture as GLTexture } from "three";
import { TextureAsset, UvRect } from "../media";

/**
 * GPU纹理句柄注册表
 *
 * TextureAsset是后端无关的资源描述, 这里负责把它翻译成three的纹理对象。
 * 同一asset只上传一次GPU; 需要独立UV变换的实体拿一份clone, clone共享source,
 * 因此不会产生额外的显存上传。
 */
export class GLTextureRegistry {
	private bases = new Map<string, GLTexture>();
	private instances = new Map<string, Set<GLTexture>>();

	/** 获取共享句柄, 其offset/repeat不应被单个实体改写 */
	getBase(asset: TextureAsset): GLTexture {
		let tex = this.bases.get(asset.id);
		if (!tex) {
			tex = new GLTexture();
			tex.source = new Source(asset.data);
			tex.minFilter = NearestFilter;
			tex.magFilter = NearestFilter;
			tex.needsUpdate = true;
			this.bases.set(asset.id, tex);
		}
		return tex;
	}

	/** 获取一份可独立设置UV变换的句柄, 用完必须releaseInstance */
	acquireInstance(asset: TextureAsset): GLTexture {
		const tex = this.getBase(asset).clone();
		tex.needsUpdate = true;

		let set = this.instances.get(asset.id);
		if (!set) {
			set = new Set();
			this.instances.set(asset.id, set);
		}
		set.add(tex);
		return tex;
	}

	releaseInstance(tex: GLTexture): void {
		const assetId = this.findAssetId(tex);
		if (assetId) this.instances.get(assetId)?.delete(tex);
		tex.dispose();
	}

	/** 销毁某个asset的全部句柄, 调用前应确保已无实体引用 */
	disposeAsset(asset: TextureAsset): void {
		this.bases.get(asset.id)?.dispose();
		this.bases.delete(asset.id);

		for (const tex of this.instances.get(asset.id) ?? []) tex.dispose();
		this.instances.delete(asset.id);
	}

	private findAssetId(tex: GLTexture): string | null {
		for (const [assetId, set] of this.instances) {
			if (set.has(tex)) return assetId;
		}
		return null;
	}
}

export const glTextures = new GLTextureRegistry();

/** 把图集帧矩形写入纹理的UV变换 */
export function applyUvRect(tex: GLTexture, rect: UvRect): void {
	tex.offset.set(rect.u, rect.v);
	tex.repeat.set(rect.w, rect.h);
}
