/**
 * three 0.185 的WebGL-TSL兼容层类型垫片(ambient声明)
 *
 * @types/three 尚未跟上 WebGLNodesHandler, 这里补齐最小签名。
 * 本文件必须保持无顶层import/export, 否则declare module会变成增强而非声明。
 */
declare module "three/addons/tsl/WebGLNodesHandler.js" {
	export class WebGLNodesHandler {
		setRenderer(renderer: unknown): void;
	}
}
