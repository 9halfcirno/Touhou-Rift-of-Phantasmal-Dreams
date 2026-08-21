import { Vector3Like } from "./types";
import { Vector3 } from "./Vector.ts";

export class Position extends Vector3 {
	constructor(x: number, y: number, z: number) {
		super(x, y, z);
	}

	override clone() {
		return new Position(this.x, this.y, this.z);
	}
}