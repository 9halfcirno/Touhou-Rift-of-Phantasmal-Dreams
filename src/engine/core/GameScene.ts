import { AxesHelper, GridHelper, PerspectiveCamera, Scene } from "three";
import { GameSceneRenderer } from "./GameSceneRenderer";
import { type Game } from "./Game";
import { GameMap } from "../maps/GameMap";
import { EngineError } from "../errors/EngineError";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { LayeredVisualBackend } from "../render/LayeredVisualBackend";
import { MapRenderLayer } from "../render/MapRenderLayer";
import { GameCamera } from "./GameCamera";

export class GameScene {
	scene = new Scene();
	/** 全场唯一的渲染相机, 只由逻辑相机镜像驱动 */
	renderCamera = new PerspectiveCamera(64, 1 / 1, 0.1, 1000);
	renderer = new GameSceneRenderer(this.scene, this.renderCamera, true);
	renderLayer = new MapRenderLayer(new LayeredVisualBackend());

	/** 地图未提供相机时使用的相机 */
	defaultCamera = new GameCamera();
	/** free时逻辑相机不再驱动渲染相机, 供调试轨道控制使用 */
	cameraControlMode: "logic" | "free" = "logic";

	canvas: HTMLCanvasElement;
	game: Game;

	constructor(game: Game) {
		this.game = game;
		this.canvas = this.renderer.domElement;
	}

	async init() {
		await this.renderer.init();
		this.scene.add(this.renderCamera);
		this.scene.add(this.renderLayer.group);
		this.defaultCamera.snapshot();
		this.syncRenderCamera(1); // 渲染相机从默认相机姿态起步
	}

	/** 当前生效的相机: 地图相机优先, 无则回退默认相机 */
	get activeCamera(): GameCamera {
		return this.currentMap?.camera ?? this.defaultCamera;
	}

	update() {
		this.activeCamera.snapshot();
		this.currentMap?.update();
	}

	render(alpha: number) {
		this.renderLayer.commit(alpha);
		this.syncRenderCamera(alpha);
		this.renderer.render();
	}

	/** 把生效的逻辑相机镜像到唯一的渲染相机上 */
	private syncRenderCamera(alpha: number) {
		if (this.cameraControlMode === "free") return;

		const src = this.activeCamera;
		src.applyView(alpha);
		const view = src.view;
		const cam = this.renderCamera;

		cam.position.set(view.position.x, view.position.y, view.position.z);
		cam.lookAt(view.target.x, view.target.y, view.target.z);
		// lookAt每帧重置朝向, 故这里的滚转不会逐帧累积
		if (view.roll !== 0) cam.rotateZ(view.roll);

		if (cam.fov !== view.fov || cam.near !== src.near || cam.far !== src.far) {
			cam.fov = view.fov;
			cam.near = src.near;
			cam.far = src.far;
			cam.updateProjectionMatrix();
		}
	}

	updateSize(width: number, height: number) {
		this.renderer.setSize(width, height);
		this.renderCamera.aspect = width / height;
		this.renderCamera.updateProjectionMatrix();
	}

	maps = new Map<string, GameMap>();
	currentMap: GameMap | null = null;

	addMap(map: GameMap) {
		if (this.maps.has(map.uuid)) {
			return;
		}
		this.maps.set(map.uuid, map);
	}

	switchMap(map: GameMap | string) {
		let uuid = typeof map === "string" ? map : map.uuid;
		if (!this.maps.has(uuid)) throw new EngineError("GameScene", `目标GameMap不存在`)
		map = this.maps.get(uuid)!;
		let oldmap = this.currentMap;
		if (oldmap) {
			oldmap.exit(this);
		}
		map.enter(this);
		this.currentMap = map;
		this.activeCamera.snapshot(); // 相机随地图切换, 不做跨地图插值
	}

	$debug() {
		let grid = new GridHelper(10, 10);
		this.scene.add(grid);

		let axe = new AxesHelper(10);
		this.scene.add(axe);
		axe.scale.z = -1;

		this.cameraControlMode = "free";
		const controls = new OrbitControls(this.renderCamera, this.canvas);
	}
}
