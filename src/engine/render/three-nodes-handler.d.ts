import type { WebGLNodesHandler } from "three/addons/tsl/WebGLNodesHandler.js";

declare module "three" {
	interface WebGLRenderer {
		setNodesHandler(handler: WebGLNodesHandler): void;
	}
}
