import { Material, Mesh, MeshBasicMaterial } from "three";
import { GameObject } from "./GameObject";
import { PlaneGeometry } from "three";
import { Texture } from "../textures/Texture";
import { GameMap } from "../maps/GameMap";

export class GameObject2D extends GameObject {
	material: Material;
	geometry: PlaneGeometry;

	texture: Texture  = Texture.ERROR_TEXTURE;

	constructor(texture?: Texture) {
		const mat = new MeshBasicMaterial({
			color: 0xaaaaaa,
			transparent: true
		});
		const geo = new PlaneGeometry(1, 1);
		super(new Mesh(geo, mat))
		texture && (mat.map = texture.three, this.texture = texture);
		this.geometry = geo;
		this.material = mat;
	}

	override update(map: GameMap) {
		super.update(map);

		this.texture.render();
		this._updateMesh();
	}

	private _updateMesh() {
		if (this.destroyed) return;
		if (!this.object3d) return;

		const tex = this.texture;
		const unit = 16;
		const w = tex.width * tex.repeat.x / unit;
		const h = tex.height * tex.repeat.y / unit;

		this.object3d.scale.set(w, h, 1);
	}
}