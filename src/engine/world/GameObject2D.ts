import { GameObject } from "./GameObject";
import { AnimationAsset, ERROR_ASSET, TextureAsset, type AnimationKeyframeCallback } from "../media";
import { EngineError } from "../errors/EngineError";
import { BlendMode, VisualSource } from "../render/VisualBackend";
import type { GameMap } from "../maps/GameMap";

/**
 * 带贴图的逻辑对象
 *
 * 自身不含任何渲染对象, 只通过VisualSource接口向渲染层描述外观。
 * 渲染层每帧重读asset, 所以运行中换贴图只要给asset赋值。
 */
export class GameObject2D extends GameObject implements VisualSource {
	private _asset: TextureAsset;
	private _animation: AnimationAsset | null = null;
	/** 本对象的关键帧订阅者 */
	private _keyframeCbs: AnimationKeyframeCallback[] = [];
	/** 绑定到AnimationAsset上的稳定引用, 便于换动画时精确解绑 */
	private _boundKeyframe: AnimationKeyframeCallback = (name, frameIndex, clipName) => {
		this.onAnimationKeyframe(name, frameIndex, clipName);
		// 快照: 回调中可能增删订阅者
		for (const cb of this._keyframeCbs.slice()) {
			try {
				cb(name, frameIndex, clipName);
			} catch (e) {
				console.error(`[GameObject2D:onKeyframe] 处理关键帧 "${name}" 的回调时出现错误`, e);
			}
		}
	};

	blend: BlendMode = "normal";
	layer = 0;
	readonly instanced: boolean = false;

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
		if (this._animation === value) return;
		// 换动画时精确解绑, 否则旧动画的关键帧会继续派发到本对象
		this._animation?.offKeyframe(this._boundKeyframe);
		this._animation = value;
		this._animation?.onKeyframe(this._boundKeyframe);
	}

	constructor(asset: TextureAsset = ERROR_ASSET, animation: AnimationAsset | null = null) {
		super();
		this._asset = asset;
		this.animation = animation;
	}

	/**
	 * 当前显示帧(图集全局索引)
	 *
	 * 只读: 动画对象由自己的AnimationAsset推进。
	 * 需要静态选帧(如实例化对象从图集里挑子纹理)时, 在自己的子类里
	 * override本getter, 用自定义字段决定返回值:
	 *   override get frameIndex() { return this.tile }
	 * 一旦override, 就必须走字段而不是赋值 —— getter/setter是不对称的。
	 */
	get frameIndex(): number {
		return this._animation ? this._animation.frameIndex : 0;
	}

	/**
	 * 关键帧钩子, 子类可override
	 */
	protected onAnimationKeyframe(name: string, frameIndex: number, clipName: string | null): void { }

	/**
	 * 订阅本对象的关键帧事件
	 * @returns 取消订阅的函数
	 */
	onKeyframe(cb: AnimationKeyframeCallback): () => void {
		this._keyframeCbs.push(cb);
		return () => {
			const i = this._keyframeCbs.indexOf(cb);
			if (i >= 0) this._keyframeCbs.splice(i, 1);
		};
	}

	/**
	 * 推进自身动画
	 *
	 * 放在逻辑对象而非渲染层: 动画推进是逻辑, 且每个对象各持一份播放状态。
	 */
	override update(map: GameMap): void {
		super.update(map);
		if (this.destroyed) return;
		this._animation?.update(map.frame);
	}
}
