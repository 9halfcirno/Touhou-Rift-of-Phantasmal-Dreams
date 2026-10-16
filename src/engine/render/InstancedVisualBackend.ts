import {
	AdditiveBlending,
	DynamicDrawUsage,
	Euler,
	Group,
	InstancedBufferAttribute,
	InstancedMesh,
	Matrix4,
	Object3D,
	PlaneGeometry,
	Quaternion,
	Texture as GLTexture,
	Vector3
} from "three";
import { attribute, texture, uv } from "three/tsl";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { TextureAsset, UvRect } from "../media";
import { MotionStore } from "../world/MotionStore";
import { PIXELS_PER_UNIT, SPRITE_TILT_X } from "./constants";
import { glTextures } from "./GLTextureRegistry";
import { BlendMode, VisualBackend, VisualSource } from "./VisualBackend";

const INITIAL_CAPACITY = 1024;

type Batch = {
	key: string;
	asset: TextureAsset;
	blend: BlendMode;
	layer: number;
	geometry: PlaneGeometry;
	material: MeshBasicNodeMaterial;
	mesh: InstancedMesh;
	uvRectAttr: InstancedBufferAttribute;
	colorAttr: InstancedBufferAttribute;
	capacity: number;
	/** 本帧写入游标, commit结束后归零 */
	cursor: number;
};

const TILT_QUAT = new Quaternion().setFromEuler(new Euler(SPRITE_TILT_X, 0, 0));
const TILT_COS = Math.cos(SPRITE_TILT_X);
const TILT_SIN = Math.sin(SPRITE_TILT_X);

/**
 * 实例化渲染后端
 *
 * 按 atlas+blend+layer 分组, 每组一个InstancedMesh, 即一个draw call。
 * 每帧把全部存活实例的变换/UV/颜色顺序写入实例属性, 因此不需要空闲槽位管理。
 * 图集帧走per-instance的UV矩形, 而非纹理的offset/repeat —— 后者是全局状态。
 */
export class InstancedVisualBackend implements VisualBackend {
	private group: Group | null = null;
	private sources = new Map<string, VisualSource>();
	private batches = new Map<string, Batch>();

	private scratchRect: UvRect = { u: 0, v: 0, w: 1, h: 1 };
	private scratchPos = new Vector3();
	private scratchScale = new Vector3();
	private scratchMatrix = new Matrix4();

	attach(parent: Object3D): void {
		if (this.group) return;
		this.group = new Group();
		parent.add(this.group);
	}

	acquire(id: string, source: VisualSource): void {
		this.sources.set(id, source);
	}

	release(id: string): void {
		this.sources.delete(id);
	}

	commit(store: MotionStore, alpha: number): void {
		for (const [id, source] of this.sources) {
			let batch = this.batchFor(source);
			if (batch.cursor >= batch.capacity) batch = this.grow(batch);

			const slot = batch.cursor++;
			store.read(id, alpha, this.scratchPos);
			// 世界坐标+z朝向观察者, three的+z朝向屏幕内, 在此完成约定转换
			const rect = source.asset.atlas.getRect(source.frameIndex, this.scratchRect);

			this.scratchPos.z = -this.scratchPos.z;
			this.scratchScale.set(
				source.asset.width * rect.w / PIXELS_PER_UNIT,
				source.asset.height * rect.h / PIXELS_PER_UNIT,
				1
			);
			// 倾斜绕几何中心发生, 补偿半个高度才能让quad底部落在逻辑坐标上
			const halfHeight = this.scratchScale.y / 2;
			this.scratchPos.y += halfHeight * TILT_COS;
			this.scratchPos.z += halfHeight * TILT_SIN;
			this.scratchMatrix.compose(this.scratchPos, TILT_QUAT, this.scratchScale);
			batch.mesh.setMatrixAt(slot, this.scratchMatrix);

			const uvBase = slot * 4;
			batch.uvRectAttr.array[uvBase] = rect.u;
			batch.uvRectAttr.array[uvBase + 1] = rect.v;
			batch.uvRectAttr.array[uvBase + 2] = rect.w;
			batch.uvRectAttr.array[uvBase + 3] = rect.h;

			const colorBase = slot * 4;
			const tint = source.tint ?? 0xffffff;
			batch.colorAttr.array[colorBase] = ((tint >> 16) & 255) / 255;
			batch.colorAttr.array[colorBase + 1] = ((tint >> 8) & 255) / 255;
			batch.colorAttr.array[colorBase + 2] = (tint & 255) / 255;
			batch.colorAttr.array[colorBase + 3] = source.opacity ?? 1;
		}

		for (const batch of this.batches.values()) {
			batch.mesh.count = batch.cursor;
			batch.cursor = 0;
			if (batch.mesh.count > 0) {
				batch.mesh.instanceMatrix.needsUpdate = true;
				batch.uvRectAttr.needsUpdate = true;
				batch.colorAttr.needsUpdate = true;
			}
			// 实体换贴图后旧batch会一直空置, 隐藏以免白占draw call
			batch.mesh.visible = batch.mesh.count > 0;
		}
	}

	detach(): void {
		for (const batch of this.batches.values()) this.disposeBatch(batch);
		this.batches.clear();
		this.sources.clear();
		this.group?.removeFromParent();
		this.group = null;
	}

	/** 当前存活的实例总数, 供调试统计 */
	get instanceCount(): number {
		return this.sources.size;
	}

	private batchKey(source: VisualSource): string {
		return `${source.asset.id}::${source.blend}::${source.layer}`;
	}

	private batchFor(source: VisualSource): Batch {
		const key = this.batchKey(source);
		let batch = this.batches.get(key);
		if (!batch) {
			batch = this.createBatch(key, source);
			this.batches.set(key, batch);
		}
		return batch;
	}

	private createBatch(key: string, source: VisualSource, capacity = INITIAL_CAPACITY): Batch {
		const geometry = new PlaneGeometry(1, 1);
		const uvRectAttr = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
		const colorAttr = new InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
		uvRectAttr.setUsage(DynamicDrawUsage);
		colorAttr.setUsage(DynamicDrawUsage);
		geometry.setAttribute("aUvRect", uvRectAttr);
		geometry.setAttribute("aColor", colorAttr);

		const glTex: GLTexture = glTextures.getBase(source.asset);
		const material = new MeshBasicNodeMaterial();
		material.transparent = true;
		material.depthWrite = source.blend === "normal";
		if (source.blend === "add") material.blending = AdditiveBlending;

		const aUvRect = attribute("aUvRect", "vec4");
		const aColor = attribute("aColor", "vec4");
		material.colorNode = texture(glTex, uv().mul(aUvRect.zw).add(aUvRect.xy)).mul(aColor);

		const mesh = new InstancedMesh(geometry, material, capacity);
		// instanceMatrix保持StaticDrawUsage: three 0.182的InstanceNode在count>1000时把矩阵
		// 转成interleaved属性, 且只在usage非Dynamic时同步其version。这里靠needsUpdate整段重传,
		// 设成Dynamic会让GPU缓冲停在首次上传, 实例永远留在出生位置。
		mesh.frustumCulled = false;
		mesh.count = 0;
		mesh.renderOrder = source.layer;
		this.group?.add(mesh);

		return {
			key,
			asset: source.asset,
			blend: source.blend,
			layer: source.layer,
			geometry,
			material,
			mesh,
			uvRectAttr,
			colorAttr,
			capacity,
			cursor: 0
		};
	}

	private grow(batch: Batch): Batch {
		const capacity = batch.capacity * 2;
		const grown = this.createBatch(batch.key, {
			asset: batch.asset,
			frameIndex: 0,
			blend: batch.blend,
			layer: batch.layer,
			instanced: true
		}, capacity);

		// 复制本帧已写入旧batch的数据, 避免丢失
		const written = batch.cursor;
		(grown.mesh.instanceMatrix.array as Float32Array).set(
			(batch.mesh.instanceMatrix.array as Float32Array).subarray(0, written * 16));
		(grown.uvRectAttr.array as Float32Array).set(
			(batch.uvRectAttr.array as Float32Array).subarray(0, written * 4));
		(grown.colorAttr.array as Float32Array).set(
			(batch.colorAttr.array as Float32Array).subarray(0, written * 4));
		grown.cursor = written;

		this.disposeBatch(batch);
		this.batches.set(batch.key, grown);
		return grown;
	}

	private disposeBatch(batch: Batch): void {
		this.group?.remove(batch.mesh);
		batch.mesh.dispose();
		batch.geometry.dispose();
		batch.material.dispose();
	}
}
