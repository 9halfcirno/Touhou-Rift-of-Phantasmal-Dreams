import { Vector2Like, Vector3Like } from "./types";

export class Vector3 {
	constructor(public x = 0, public y = 0, public z = 0) {
	}

	set(x: number = 0, y: number = 0, z: number = 0) {
		this.x = x;
		this.y = y;
		this.z = z;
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

	copy(vec: Vector3Like) {
		this.x = vec.x;
		this.y = vec.y;
		this.z = vec.z;
		return this;
	}
	clone() {
		return new Vector3(this.x, this.y, this.z);
	}

	/** 数值形式用于避免产生临时对象 */
	add(vec: Vector3Like): this;
	add(x: number, y?: number, z?: number): this;
	add(vec: Vector3Like | number, y: number = 0, z: number = 0) {
		if (typeof vec === "number") {
			this.x += vec;
			this.y += y;
			this.z += z;
			return this;
		}
		this.x += vec.x;
		this.y += vec.y;
		this.z += vec.z;
		return this;
	}
	sub(vec: Vector3Like) {
		this.x -= vec.x;
		this.y -= vec.y;
		this.z -= vec.z;
		return this;
	}
	scale(scalar: number) {
		this.x *= scalar;
		this.y *= scalar;
		this.z *= scalar;
		return this;
	}
	negate() {
		this.x = -this.x;
		this.y = -this.y;
		this.z = -this.z;
		return this;
	}

	/** this += vec * scalar, 常用于按时间步推进 */
	addScaledVector(vec: Vector3Like, scalar: number) {
		this.x += vec.x * scalar;
		this.y += vec.y * scalar;
		this.z += vec.z * scalar;
		return this;
	}

	/** 数量积 */
	dot(vec: Vector3Like) {
		return this.x * vec.x + this.y * vec.y + this.z * vec.z;
	}

	/** 叉乘, this = this × vec, 结果垂直于两向量所张的平面 */
	cross(vec: Vector3Like) {
		const { x, y, z } = this;
		this.x = y * vec.z - z * vec.y;
		this.y = z * vec.x - x * vec.z;
		this.z = x * vec.y - y * vec.x;
		return this;
	}

	lengthSq() {
		return this.x * this.x + this.y * this.y + this.z * this.z;
	}
	length() {
		return Math.sqrt(this.lengthSq());
	}

	distanceToSq(vec: Vector3Like) {
		const dx = this.x - vec.x;
		const dy = this.y - vec.y;
		const dz = this.z - vec.z;
		return dx * dx + dy * dy + dz * dz;
	}
	distanceTo(vec: Vector3Like) {
		return Math.sqrt(this.distanceToSq(vec));
	}

	/** 归一化为单位向量, 零向量保持为零 */
	normalize() {
		const len = this.length();
		if (len === 0) return this;
		return this.scale(1 / len);
	}

	/** 朝vec插值, alpha范围0-1 */
	lerp(vec: Vector3Like, alpha: number) {
		this.x += (vec.x - this.x) * alpha;
		this.y += (vec.y - this.y) * alpha;
		this.z += (vec.z - this.z) * alpha;
		return this;
	}

	equals(vec: Vector3Like) {
		return this.x === vec.x && this.y === vec.y && this.z === vec.z;
	}

	toArray() {
		return [this.x, this.y, this.z];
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

	copy(vec: Vector2Like) {
		this.x = vec.x;
		this.y = vec.y;
		return this;
	}
	clone() {
		return new Vector2(this.x, this.y);
	}

	/** 数值形式用于避免产生临时对象 */
	add(vec: Vector2Like): this;
	add(x: number, y?: number): this;
	add(vec: Vector2Like | number, y: number = 0) {
		if (typeof vec === "number") {
			this.x += vec;
			this.y += y;
			return this;
		}
		this.x += vec.x;
		this.y += vec.y;
		return this;
	}
	sub(vec: Vector2Like) {
		this.x -= vec.x;
		this.y -= vec.y;
		return this;
	}
	scale(scalar: number) {
		this.x *= scalar;
		this.y *= scalar;
		return this;
	}
	negate() {
		this.x = -this.x;
		this.y = -this.y;
		return this;
	}

	/** this += vec * scalar, 常用于按时间步推进 */
	addScaledVector(vec: Vector2Like, scalar: number) {
		this.x += vec.x * scalar;
		this.y += vec.y * scalar;
		return this;
	}

	/** 数量积 */
	dot(vec: Vector2Like) {
		return this.x * vec.x + this.y * vec.y;
	}

	/** 叉乘的z分量, 正负表示vec在this的哪一侧 */
	cross(vec: Vector2Like) {
		return this.x * vec.y - this.y * vec.x;
	}

	lengthSq() {
		return this.x * this.x + this.y * this.y;
	}
	length() {
		return Math.sqrt(this.lengthSq());
	}

	distanceToSq(vec: Vector2Like) {
		const dx = this.x - vec.x;
		const dy = this.y - vec.y;
		return dx * dx + dy * dy;
	}
	distanceTo(vec: Vector2Like) {
		return Math.sqrt(this.distanceToSq(vec));
	}

	/** 归一化为单位向量, 零向量保持为零 */
	normalize() {
		const len = this.length();
		if (len === 0) return this;
		return this.scale(1 / len);
	}

	/** 朝vec插值, alpha范围0-1 */
	lerp(vec: Vector2Like, alpha: number) {
		this.x += (vec.x - this.x) * alpha;
		this.y += (vec.y - this.y) * alpha;
		return this;
	}

	equals(vec: Vector2Like) {
		return this.x === vec.x && this.y === vec.y;
	}

	toArray() {
		return [this.x, this.y];
	}
}
