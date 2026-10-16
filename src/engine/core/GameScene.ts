import { AxesHelper, GridHelper, PerspectiveCamera, Scene, Vector3 } from "three";
import { GameSceneRenderer } from "./GameSceneRenderer";
import { type Game } from "./Game";
import { GameMap } from "../maps/GameMap";
import { EngineError } from "../errors/EngineError";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { LayeredVisualBackend } from "../render/LayeredVisualBackend";
import { MapRenderLayer } from "../render/MapRenderLayer";
import { GameCamera } from "./GameCamera";
import { Position } from "../math/Position";
import { type Vector2Like } from "../math/types";
import { GameSceneInitOptions } from "./types";

export class GameScene {
	scene = new Scene();
	/** 全场唯一的渲染相机, 只由逻辑相机镜像驱动 */
	renderCamera = new PerspectiveCamera(64, 1 / 1, 0.1, 1000);
	renderer: GameSceneRenderer;
	renderLayer = new MapRenderLayer(new LayeredVisualBackend());

	/** 尚未进入任何地图时使用的相机 */
	defaultCamera = new GameCamera();
	/** free时逻辑相机不再驱动渲染相机, 供调试轨道控制使用 */
	cameraControlMode: "logic" | "free" = "logic";

	canvas: HTMLCanvasElement;
	game: Game;

	constructor(game: Game, options: GameSceneInitOptions) {
		this.game = game;
		this.renderer = new GameSceneRenderer({
			scene: this.scene,
			camera: this.renderCamera,
			useWebGPU: options.renderer === "webgpu",
			canvas: options.canvas,
			antialias: options.antialias || true
		});
		this.canvas = this.renderer.domElement;
	}

	async init() {
		await this.renderer.init();
		this.scene.add(this.renderCamera);
		this.scene.add(this.renderLayer.group);
		this.defaultCamera.snapshot();
		this.syncRenderCamera(1); // 渲染相机从默认相机姿态起步
	}

	/** 当前生效的相机: 进入地图后用地图相机, 否则用默认相机 */
	get activeCamera(): GameCamera {
		return this.currentMap?.camera ?? this.defaultCamera;
	}

	update() {
		const camera = this.activeCamera;
		camera.snapshot();
		const map = this.currentMap;
		if (map) {
			map.frame = this.game.TickSystem.frame;
			map.update();
		}
		camera.update(map);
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
		// 晃动沿相机右/上轴平移施加: 只挪视口, 不转镜头
		if (view.shake.x !== 0 || view.shake.y !== 0) cam.translateX(view.shake.x).translateY(view.shake.y);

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

	private _pickPoint = new Vector3();

	/**
	 * 把屏幕NDC坐标投到地面(y=0)上, 返回逻辑坐标
	 *
	 * 用renderCamera而不是逻辑相机: 震屏偏移与调试轨道都只作用在渲染相机上,
	 * 只有它才能保证"点哪打哪"落在玩家看到的那个像素上。
	 * @param ndc 归一化设备坐标, x/y均为[-1,1]
	 * @param out 省略则新建Position
	 * @returns 射线与地面平行或地面在镜头背后时为null
	 */
	pickGround(ndc: Vector2Like, out = new Position(0, 0, 0)): Position | null {
		const cam = this.renderCamera;
		cam.updateMatrixWorld();

		const p = this._pickPoint.set(ndc.x, ndc.y, 0.5).unproject(cam);
		const dy = p.y - cam.position.y;
		if (Math.abs(dy) < 1e-6) return null;

		const t = -cam.position.y / dy;
		if (t <= 0) return null;

		const x = cam.position.x + (p.x - cam.position.x) * t;
		const z = cam.position.z + (p.z - cam.position.z) * t;
		// 渲染侧+z朝屏幕内, 与逻辑约定的+z相反, 与VisualBackend的翻转对称
		return out.set(x, 0, -z);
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

		this.game.InputStack.bottom.keyboard.onKey("F2", k => {
			let mode = this.cameraControlMode === "free" ? "logic" : "free";
			this.cameraControlMode = mode as "free" | "logic";

			if (mode === "free") controls.enabled = true;
			else controls.enabled = false;
		})
	}
}
