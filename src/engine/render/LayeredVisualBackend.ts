import { Object3D } from "three";
import { MotionStore } from "../world/MotionStore";
import { DiscreteVisualBackend } from "./DiscreteVisualBackend";
import { InstancedVisualBackend } from "./InstancedVisualBackend";
import { VisualBackend, VisualSource } from "./VisualBackend";

/**
 * 路由后端
 *
 * 按VisualSource.instanced把实体分派到单网格后端或实例化后端。
 * 上层(GameScene/MapRenderLayer)只面对这一个对象。
 */
export class LayeredVisualBackend implements VisualBackend {
	readonly discrete: VisualBackend;
	readonly instanced: InstancedVisualBackend;

	private owner = new Map<string, VisualBackend>();

	constructor(discrete?: VisualBackend, instanced?: InstancedVisualBackend) {
		this.discrete = discrete ?? new DiscreteVisualBackend();
		this.instanced = instanced ?? new InstancedVisualBackend();
	}

	attach(parent: Object3D): void {
		this.discrete.attach(parent);
		this.instanced.attach(parent);
	}

	acquire(id: string, source: VisualSource): void {
		const backend = source.instanced ? this.instanced : this.discrete;
		this.owner.set(id, backend);
		backend.acquire(id, source);
	}

	release(id: string): void {
		this.owner.get(id)?.release(id);
		this.owner.delete(id);
	}

	commit(store: MotionStore, alpha: number): void {
		this.discrete.commit(store, alpha);
		this.instanced.commit(store, alpha);
	}

	detach(): void {
		this.discrete.detach();
		this.instanced.detach();
		this.owner.clear();
	}
}
