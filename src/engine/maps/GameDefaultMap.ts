import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { GameMap } from "./GameMap";

export class GameDefaultMap extends GameMap {
	plane: Mesh;
	ground = new Group();
	constructor(x: number = 20, y: number = 20) {
		super()
		this.ground.rotation.x = Math.PI / -2;
		let geo = new PlaneGeometry(x, y);

		this.plane = new Mesh(geo, new MeshBasicMaterial({color: 0x555555}));
		this.ground.add(this.plane);
		this.group.add(this.ground)
		
	}
}