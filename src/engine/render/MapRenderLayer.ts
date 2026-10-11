import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { GameMap } from "../maps/GameMap";
import { GameObject } from "../world/GameObject";
import { isVisualSource, VisualBackend } from "./VisualBackend";

/**
 * 一张地图对应的渲染层
 *
 * 负责把地图里的逻辑对象登记到渲染后端, 并在每帧提交插值后的变换。
 * 地图的装饰物(如地面)在这里由纯数据描述构建, 逻辑层不接触three。
 */
export class MapRenderLayer {
	readonly group = new Group();
	readonly backend: VisualBackend;

	private map: GameMap | null = null;
	private decor: { mesh: Mesh; material: MeshBasicMaterial; geometry: PlaneGeometry }[] = [];

	constructor(backend: VisualBackend) {
		this.backend = backend;
		this.backend.attach(this.group);
	}

	attach(map: GameMap): void {
		if (this.map === map) return;
		this.detach();

		this.map = map;
		map.onObjectAdded = (obj) => this.track(obj);
		map.onObjectRemoved = (obj) => this.untrack(obj);
		for (const obj of map.objects.values()) this.track(obj);
		this.buildDecor(map);
	}

	detach(): void {
		const map = this.map;
		if (!map) return;

		map.onObjectAdded = null;
		map.onObjectRemoved = null;
		for (const obj of map.objects.values()) this.untrack(obj);

		for (const entry of this.decor) {
			this.group.remove(entry.mesh);
			entry.material.dispose();
			entry.geometry.dispose();
		}
		this.decor = [];
		this.map = null;
	}

	commit(alpha: number): void {
		if (this.map) this.backend.commit(this.map.motion, alpha);
	}

	private track(obj: GameObject): void {
		if (isVisualSource(obj)) this.backend.acquire(obj.uuid, obj);
	}

	private untrack(obj: GameObject): void {
		this.backend.release(obj.uuid);
	}

	private buildDecor(map: GameMap): void {
		const ground = map.decor?.ground;
		if (!ground) return;

		const geometry = new PlaneGeometry(ground.width, ground.height);
		const material = new MeshBasicMaterial({ color: 0x555555 });
		const mesh = new Mesh(geometry, material);
		mesh.rotation.x = Math.PI / -2;
		this.group.add(mesh);
		this.decor.push({ mesh, material, geometry });
	}
}
