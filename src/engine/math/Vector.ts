import { Vector3Like } from "./types";

export class Vector3 {
	constructor(public x = 0, public y = 0, public z = 0) {
	}

	set(x: number = 0, y: number = 0, z: number = 0) {
		this.x = x;
		this.y = y;
		this.z = z;;
		return this;
	}

	setX(v: number = 0) {
		this.x = v;
		return this;
	}
	setY(v: number = 0) {
		this.y = v;
		return this;
	}
	setZ(v: number = 0) {
		this.z = v;
		return this;
	}

	copy(vec3: Vector3Like) {
		this.x = vec3.x;
		this.y = vec3.y;
		this.z = vec3.z;
	}
	clone() {
		return new Vector3(this.x, this.y, this.z);
	}
}

export class Vector2 {
	constructor(public x = 0, public y = 0) {
	}

	set(x: number, y: number) {
		this.x = x;
		this.y = y;

		return this;
	}

	setX(v: number = 0) {
		this.x = v;
		return this;
	}
	setY(v: number = 0) {
		this.y = v;
		return this;
	}
	
	copy(vec3: Vector3Like) {
		this.x = vec3.x;
		this.y = vec3.y;
	}
	clone() {
		return new Vector3(this.x, this.y);
	}
}