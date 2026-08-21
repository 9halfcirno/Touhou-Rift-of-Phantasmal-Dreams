import { AxesHelper, GridHelper, Scene } from "three"
import { GameSceneRenderer } from "./GameSceneRenderer";
import { GameCamera } from "../objects";
import { type Game } from "./Game";
import { GameMap } from "../maps/GameMap";
import { EngineError } from "../errors/EngineError";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export class GameScene {
	scene = new Scene();
	camera = new GameCamera(64, 1 / 1, 0.1, 1000);
	renderer = new GameSceneRenderer(this.scene, this.camera)

	canvas: HTMLCanvasElement;
	game: Game;

	constructor(game: Game) {
		this.game = game;
		this.canvas = this.renderer.domElement;
	}

	async init() {
		this.scene.add(this.camera.camera)
		this.camera.camera.position.set(10, 10, 10);
		this.camera.camera.lookAt(0, 0, 0)
	}

	update() {
		this.currentMap?.update();
	}

	render(alpha: number) {
		this.currentMap?.lerp(alpha);
		this.renderer.render()
	}

	updateSize(width: number, height: number) {
		this.renderer.setSize(width, height)
		this.camera.camera.aspect = width / height;
		this.camera.camera.updateProjectionMatrix();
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
	}

	$debug() {
		let grid = new GridHelper(10, 10);
		this.scene.add(grid);

		let axe = new AxesHelper(10);
		this.scene.add(axe)
		axe.scale.z = -1

		const controls = new OrbitControls(this.camera.camera, this.canvas);
		
	}
}