import {
	AdditiveBlending,
	Group,
	Mesh,
	MeshBasicMaterial,
	Object3D,
	PlaneGeometry,
	Texture as GLTexture
} from "three";
import { TextureAsset, UvRect } from "../media";
import { MotionStore } from "../world/MotionStore";
import { PIXELS_PER_UNIT, SPRITE_TILT_X } from "./constants";
import { applyUvRect, glTextures } from "./GLTextureRegistry";
import { VisualBackend, VisualSource } from "./VisualBackend";

const UNIT_PLANE = new PlaneGeometry(1, 1);

type Entry = {
	mesh: Mesh;
	material: MeshBasicMaterial;
	tex: GLTexture;
	asset: TextureAsset;
	source: VisualSource;
};

/**
 * 单实体单网格的渲染后端
 *
 * 适用于角色、立绘等数量少且需要独立排序/材质的对象。
 * 子弹这类海量对象应走InstancedVisualBackend。
 */
export class DiscreteVisualBackend implements VisualBackend {
	private entries = new Map<string, Entry>();
	private group: Group | null = null;

	private scratchRect: UvRect = { u: 0, v: 0, w: 1, h: 1 };
	private scratchPos = { x: 0, y: 0, z: 0 };

	attach(parent: Object3D): void {
		if (this.group) return;
		this.group = new Group();
		parent.add(this.group);
	}

	acquire(id: string, source: VisualSource): void {
		const existing = this.entries.get(id);
		if (existing) {
			existing.source = source;
			return;
		}

		const material = new MeshBasicMaterial({
			color: 0xaaaaaa,
			transparent: true
		});
		if (source.blend === "add") {
			// 叠加色不会遮暗背景, 让它写深度只会错误地挡住后面的对象
			material.blending = AdditiveBlending;
			material.depthWrite = false;
		} else {
			// 整块矩形都在写深度, 不设alphaTest会让贴图透明区域也把身后的对象剔除掉
			material.alphaTest = 0.5;
		}

		const tex = glTextures.acquireInstance(source.asset);
		material.map = tex;

		const mesh = new Mesh(UNIT_PLANE, material);
		mesh.rotation.x = SPRITE_TILT_X;
		// 与InstancedVisualBackend保持一致。离散对象数量少, 剔除本省不下什么;
		// 关掉是避免将来按对象换几何体时不慎引入误剔(包围球是几何体级的, 被所有mesh共用)。
		mesh.frustumCulled = false;
		this.group?.add(mesh);

		this.entries.set(id, { mesh, material, tex, asset: source.asset, source });
	}

	release(id: string): void {
		const entry = this.entries.get(id);
		if (!entry) return;
		this.entries.delete(id);

		this.group?.remove(entry.mesh);
		glTextures.releaseInstance(entry.tex);
		entry.material.dispose();
	}

	commit(store: MotionStore, alpha: number): void {
		for (const [id, entry] of this.entries) {
			// 换贴图后必须跟着换GL句柄, 否则会用旧纹理去套新图集的UV矩形
			if (entry.asset !== entry.source.asset) this.swapAsset(entry);

			store.read(id, alpha, this.scratchPos);

			const rect = entry.source.asset.atlas.getRect(entry.source.frameIndex, this.scratchRect);
			applyUvRect(entry.tex, rect);

			const height = entry.source.asset.height * rect.h / PIXELS_PER_UNIT;
			entry.mesh.scale.set(
				entry.source.asset.width * rect.w / PIXELS_PER_UNIT,
				height,
				1
			);
			// 倾斜会让贴图底边沿z后移, 同时补偿y和z, 使贴图底部中心正好落在逻辑坐标上
			const halfHeight = height / 2;
			// 世界坐标+z朝向观察者, three的+z朝向屏幕内, 在此完成约定转换
			entry.mesh.position.set(
				this.scratchPos.x,
				this.scratchPos.y + halfHeight * Math.cos(SPRITE_TILT_X),
				-this.scratchPos.z + halfHeight * Math.sin(SPRITE_TILT_X)
			);
		}
	}

	detach(): void {
		for (const id of [...this.entries.keys()]) this.release(id);
		this.group?.removeFromParent();
		this.group = null;
	}

	private swapAsset(entry: Entry): void {
		const asset = entry.source.asset;
		const tex = glTextures.acquireInstance(asset);
		glTextures.releaseInstance(entry.tex);

		entry.tex = tex;
		entry.material.map = tex;
		entry.asset = asset;
	}
}
