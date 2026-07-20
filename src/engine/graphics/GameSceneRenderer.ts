import { Config } from "@engine/configs/Config";
import { GameCamera } from "@engine/objects";
import * as THREE from "three";
import { EffectComposer, Pass } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/Addons.js";
import { WebGPURenderer } from "three/webgpu";

export class GameSceneRenderer {
	readonly renderer: THREE.WebGLRenderer | WebGPURenderer;
	readonly composer: EffectComposer | null = null;
	private renderPass: RenderPass | null = null;

	resolution: number = 1;

	private _scene: THREE.Scene;
	private _camera: THREE.Camera;

	domElement: HTMLCanvasElement;

	renderMode: "normal" | "composer" = "normal";
	constructor(scene: THREE.Scene, camera: THREE.Camera | GameCamera) {
		if (camera instanceof GameCamera) camera = camera.three.camera;


		// this.renderer = new THREE.WebGLRenderer({
		// 	antialias: true
		// });
		this.renderer = Config["three_renderer"] === "webgl"
			? new THREE.WebGLRenderer({ antialias: true })
			: new WebGPURenderer({ antialias: true })
		this.renderer.setClearColor(new THREE.Color(0x000000));
		this.renderer.setPixelRatio(window.devicePixelRatio);
		this.domElement = this.renderer.domElement;

		if (this.renderer instanceof THREE.WebGLRenderer) {
			this.composer = new EffectComposer(this.renderer);
			this.renderPass = new RenderPass(scene, camera)
			this.composer.addPass(this.renderPass);
		}
		this._camera = camera;
		this._scene = scene;
	}

	async init() {
		if (this.renderer instanceof WebGPURenderer) await this.renderer.init()
	}

	setSize(w: number, h: number, resolution: number = this.resolution) {
		this.composer && this.composer.setSize(w * resolution, h * resolution);

		this.renderer.setSize(w * resolution, h * resolution, false);
		this.renderer.domElement.style.width = "100%";
		this.renderer.domElement.style.height = "100%";
	}

	usePass(pass: Pass) {
		if (this.renderMode === "normal") {
			console.warn(`[GameSceneRenderer:usePass] 正在使用 normal 渲染模式, 后期处理将不会生效`)
		}
		this.composer?.addPass(pass)
	}

	get camera(): THREE.Camera { return this._camera }

	set camera(cam: THREE.Camera | GameCamera) {
		if (cam instanceof GameCamera) cam = cam.three.camera;
		this._camera = cam;
		this.renderPass && (this.renderPass.camera = cam);
	}

	get scene() { return this._scene }

	set scene(scene: THREE.Scene) {
		this._scene = scene;
		this.renderPass && (this.renderPass.scene = scene);
	}


	render(delta?: number) {
		if (this.renderMode === "composer" && this.composer) {
			this.composer.render(delta);
		} else {
			this.renderer.render(this.scene, this.camera);
		}
	}
}