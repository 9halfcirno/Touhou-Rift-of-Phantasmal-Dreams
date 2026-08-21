import { Camera, PerspectiveCamera } from "three";
import { GameObject } from "./GameObject";

export class GameCamera extends GameObject {
	camera: PerspectiveCamera;
	constructor(fov: number, aspect: number, near: number, far: number) {
		const camera = new PerspectiveCamera(fov, aspect, near, far);
		super(camera);
		this.camera = camera;
	}

}