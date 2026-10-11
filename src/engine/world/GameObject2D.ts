import { GameObject } from "./GameObject";
import { AnimationAsset, ERROR_ASSET, TextureAsset } from "../media";
import { EngineError } from "../errors/EngineError";
import { BlendMode, VisualSource } from "../render/VisualBackend";

/**
 * 带贴图的逻辑对象
 *
 * 自身不含任何渲染对象, 只通过VisualSource接口向渲染层描述外观。
 * 渲染层每帧重读asset, 所以运行中换贴图只要给asset赋值。
 */
export class GameObject2D extends GameObject implements VisualSource {
	private _asset: TextureAsset;
	private _animation: AnimationAsset | null = null;

	blend: BlendMode = "normal";
	layer = 0;
	readonly instanced = false;

	/** 当前贴图, 赋值即换贴图; 不属于新贴图的动画会被自动丢弃 */
	get asset(): TextureAsset {
		return this._asset;
	}
	set asset(value: TextureAsset) {
		if (this._asset === value) return;
		this._asset = value;
		if (this._animation && this._animation.asset !== value) this._animation = null;
	}

	/** 当前动画, null表示静态显示图集的0号帧 */
	get animation(): AnimationAsset | null {
		return this._animation;
	}
	set animation(value: AnimationAsset | null) {
		if (value && value.asset !== this._asset) {
			throw new EngineError("GameObject2D", "动画所属的贴图与当前贴图不一致, 应先设置asset");
		}
		this._animation = value;
	}

	constructor(asset: TextureAsset = ERROR_ASSET, animation: AnimationAsset | null = null) {
		super();
		this._asset = asset;
		this.animation = animation;
	}

	get frameIndex(): number {
		return this._animation ? this._animation.frameIndex : 0;
	}
}
