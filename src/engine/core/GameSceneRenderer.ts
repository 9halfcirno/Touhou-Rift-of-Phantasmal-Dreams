import * as THREE from "three";
import { WebGPURenderer } from "three/webgpu";
import { GameSceneRendererInitOptions } from "./types";

export class GameSceneRenderer {
	/**
	 * 两种模式共用WebGPURenderer: 0.182的WebGLRenderer不认节点材质,
	 * "webgl"只能走forceWebGL的WebGL2后端才能渲染TSL弹幕。
	 * 代价是addons/EffectComposer(仅支持WebGLRenderer)不可用, 后期处理要走TSL的PostProcessing。
	 */
	readonly renderer: WebGPURenderer;

	_resolution: number = 1;
	_width: number = 0;
	_height: number = 0;

	private _scene: THREE.Scene;
	private _camera: THREE.Camera;

	domElement: HTMLCanvasElement;

	constructor(options: GameSceneRendererInitOptions) {
		this.renderer = new WebGPURenderer(Object.assign({
			antialias: false,
			canvas: undefined
		}, options, {
			forceWebGL: !options.useWebGPU
		}))

		this.renderer.setClearColor(new THREE.Color(0x000000));
		this.renderer.setPixelRatio(window.devicePixelRatio);
		this.domElement = this.renderer.domElement;

		this._camera = options.camera;
		this._scene = options.scene;
	}

	async init() {
		await this.renderer.init()
	}

	setSize(w: number, h: number, resolution: number = this._resolution) {
		this._width = w; this._height = h;

		this.renderer.setSize(w * resolution, h * resolution, false);
		this.renderer.domElement.style.width = "100%";
		this.renderer.domElement.style.height = "100%";
	}

	set resolution(v: number) {
		this._resolution = v;
		this.setSize(this._width, this._height, v);
	}

	get resolution() {
		return this._resolution;
	}

	get camera(): THREE.Camera { return this._camera }

	set camera(cam: THREE.Camera) {
		this._camera = cam;
	}

	get scene() { return this._scene }

	set scene(scene: THREE.Scene) {
		this._scene = scene;
	}


	render() {
		this.renderer.render(this.scene, this.camera);
	}
}