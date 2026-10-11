import { Object3D } from "three";
import { TextureAsset } from "../media";
import { MotionStore } from "../world/MotionStore";

export type BlendMode = "normal" | "add";

/**
 * 逻辑对象对外暴露的外观描述
 *
 * 逻辑层实现这个接口, 渲染层每帧只读不写。
 * 这是逻辑与渲染之间唯一的耦合面。
 */
export interface VisualSource {
	readonly asset: TextureAsset;
	/** 当前帧在图集表中的索引 */
	readonly frameIndex: number;
	readonly blend: BlendMode;
	/** 显式排序层, 实例化渲染下batch内不再逐实体排序 */
	readonly layer: number;
	/** 是否走实例化渲染, 海量同类对象(子弹)应为true */
	readonly instanced: boolean;
	/** 染色, 0xRRGGBB, 省略为白色 */
	readonly tint?: number;
	/** 不透明度0-1, 省略为1 */
	readonly opacity?: number;
}

export function isVisualSource(obj: unknown): obj is VisualSource {
	return typeof obj === "object" && obj !== null && "asset" in obj && "frameIndex" in obj;
}

/**
 * 渲染后端
 *
 * Discrete实现一实体一网格(角色、立绘), Instanced实现一batch一draw call(子弹)。
 * 上层只面对这一个接口。
 */
export interface VisualBackend {
	/** 把后端的节点挂到给定父节点下 */
	attach(parent: Object3D): void;
	/** 为实体建立视觉节点, 重复调用应幂等 */
	acquire(id: string, source: VisualSource): void;
	release(id: string): void;
	/** 每渲染帧调用一次, 从MotionStore插值并写入节点/GPU数据 */
	commit(store: MotionStore, alpha: number): void;
	/** 释放全部节点并从父节点摘除 */
	detach(): void;
}
