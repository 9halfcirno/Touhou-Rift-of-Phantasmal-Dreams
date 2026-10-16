import { TickSystem } from './TickSystem.js';
import { RenderSystem } from './RenderSystem.js';

import { InputStack } from '@engine/input/InputStack.js';
import { Storage } from '@engine/storage/Storage.js';
import { Setting } from './Setting.js';
import { GameScene } from './GameScene.js';
import { AudioSystem } from '../audio/AudioSystem.js';
import { EngineError } from '../errors/EngineError.js';
import { GameInitOptions } from './types.js';

const DEFAULT_OPTIONS: GameInitOptions = {
	tps: 30,
	domId: "THGame",
	aspect: 16 / 9,
	renderer: "webgl"
}

/**
 * 游戏入口类
 */
export class Game {
	readonly TickSystem: TickSystem;
	readonly RenderSystem: RenderSystem;
	readonly AudioSystem = new AudioSystem();

	readonly scene: GameScene;

	readonly InputStack: InputStack;
	readonly storage: Storage;
	readonly setting: Setting;
	readonly domElement: HTMLDivElement;
	private _inited: boolean = false;
	private _options: GameInitOptions;

	_aspect: number | "window";

	private _afterTickCallbacks: Array<(ctx: { frame: number; game: Game }) => void> = [];
	private _afterRenderCallbacks: Array<(ctx: { frame: number; progress: number }) => void> = [];
	private _onTickCallbacks: Array<(ctx: { frame: number; game: Game }) => void> = [];

	constructor(options: GameInitOptions = {}) {
		options = Object.assign(DEFAULT_OPTIONS, options);
		this._options = options;

		this._aspect = options.aspect || 16 / 9;

		this.domElement = document.createElement('div');
		let domId = options?.domId ?? `THGame`;
		this.domElement.id = domId;
		this.domElement.style.position = "relative";

		this.storage = new Storage();

		this.setting = new Setting(this.storage);

		this.InputStack = new InputStack(this.domElement);

		this.TickSystem = new TickSystem({ tps: options.tps || 30 });
		this.RenderSystem = new RenderSystem();

		this.scene = new GameScene(this, {
			renderer: options.renderer ?? "webgl",
			canvas: options.canvas
		});
		this.domElement.appendChild(this.scene.canvas);


		this._bindEvents();
	}

	async init() {		
		if (this._inited) {
			console.error(`[Game.init] 已经初始化, 无需再次调用该方法`)
		}

		await this.scene.init();

		await this.storage.init(this._options.storageBackends || []);

		this.updateGameSize();

		// 注入更新回调
		this.TickSystem.update = () => this.tick();
		this.RenderSystem.update = () => this.render();

		this._inited = true;
	}

	run(): void {
		if (!this._inited) {
			throw new EngineError("Game", "尚未初始化, 请先调用init方法")
		}
		this.startRender();
		this.startTick();
	}

	startTick(): void {
		this.TickSystem.startTick();
	}

	private tick(): void {
		for (const f of this._onTickCallbacks) {
			f?.({ frame: this.TickSystem.frame, game: this });
		}

		this.scene.update();

		for (const f of this._afterTickCallbacks) {
			f?.({ frame: this.TickSystem.frame, game: this });
		}
	}

	afterTick(f: (ctx: { frame: number; game: Game }) => void): void {
		this._afterTickCallbacks.push(f);
	}

	onTick(fn: (ctx: { frame: number; game: Game }) => void) {
		this._onTickCallbacks.push(fn);
	}

	startRender(): void {
		this.RenderSystem.startRender();
	}

	private render(): void {
		this.scene.render(this.TickSystem.tickP);
		// 听点落在生效相机的跟随目标上: 逻辑相机里它已是three空间坐标, 也不吃屏幕震动。
		// 用当前值而不是插值后的view, 免得调试用的free镜头把听点冻在原地;
		// 25tps的台阶由Web Audio自己的ramp抹平。
		this.AudioSystem.setListenerPose(this.scene.activeCamera.target);
		for (const f of this._afterRenderCallbacks) {
			f?.({ frame: this.RenderSystem.frame, progress: this.TickSystem.tickP });
		}
	}

	afterRender(f: (ctx: { frame: number; progress: number }) => void): void {
		this._afterRenderCallbacks.push(f);
	}

	stop(): void {
		this.TickSystem.stopTick();
		this.RenderSystem.stopRender();
	}

	private _bindEvents(): void {
		document.addEventListener('contextmenu', (event) => event.preventDefault());
		window.addEventListener("resize", () => {
			this.updateGameSize();
		})

		// 浏览器只认用户手势, 手势之前音频上下文是suspended、整个图都哑火(流式模式同样, 因为元素输出被接进了图)
		window.addEventListener("pointerdown", () => void this.AudioSystem.unlock(), { once: true });
		this.InputStack.bottom.keyboard.onKey("all", () => void this.AudioSystem.unlock());
	}

	get fullScreen() {
		return document.fullscreenElement === this.domElement;
	}

	enterFullScreen() {
		if (!this.fullScreen) this.domElement.requestFullscreen();
	}

	exitFullScreen() {
		if (this.fullScreen) document.exitFullscreen();
	}

	updateGameSize(aspect: number | "window" = this._aspect) {
		this._aspect = aspect;
		const maxWidth = window.innerWidth;
		const maxHeight = window.innerHeight;
		if (aspect === "window" || this.fullScreen)
			aspect = window.innerWidth / window.innerHeight;
		else aspect = aspect as number;

		let stageWidth: number, stageHeight: number;
		if (maxWidth / maxHeight > aspect) {
			stageHeight = maxHeight;
			stageWidth = maxHeight * aspect;
		} else {
			stageWidth = maxWidth;
			stageHeight = maxWidth / aspect;
		}

		this.domElement.style.width = `${stageWidth}px`;
		this.domElement.style.height = `${stageHeight}px`;

		this.scene.updateSize(stageWidth, stageHeight)
	}

	async $debug(opts: {
		scene?: boolean;
		console?: boolean;
		fpsAndTps?: boolean;
		debugDiv?: boolean;
		globalVar?: boolean;
	} = {}) {
		if (opts.console && window.navigator.platform !== "Win32") await import("eruda").then((module) => module.default.init())

		opts.scene && this.scene.$debug();

		if (opts.debugDiv) {
			let debugDiv = document.createElement("div");
			debugDiv.id = `${this.domElement.id}-debug`;
			debugDiv.style.position = 'absolute';
			debugDiv.style.bottom = "0";
			debugDiv.style.left = "0";
			debugDiv.style.opacity = "0.7";
			debugDiv.style.fontSize = `16%`;
			debugDiv.style.backgroundColor = "white";
			debugDiv.style.padding = "5px";
			this.domElement.appendChild(debugDiv);
		}

		if (opts.globalVar) {
			Object.defineProperty(globalThis, "game", {
				value: this
			})
		}

		if (opts.fpsAndTps) {

			// ─── Stats 面板 ──────────────────────────────────

			import("three/examples/jsm/libs/stats.module.js").then((mod) => {
				let Stats = mod.default
				const statsTps = new Stats();
				statsTps.showPanel(0);
				statsTps.dom.style.cssText = `position:fixed;top:0;right:0;left:auto;z-index:10000`;
				this.domElement.appendChild(statsTps.dom);

				const statsFps = new Stats();
				statsFps.showPanel(0);
				statsFps.dom.style.cssText = 'position:fixed;top:0;left:0;z-index:10000';
				this.domElement.appendChild(statsFps.dom);
				this.afterRender(() => {
					statsFps.update();
				});
				this.afterTick(() => {
					statsTps.update();
				})
			})
		}
	}

	$addDebugItem(name: string, func: (game: Game) => string | number | boolean): () => void {
		let span = document.createElement("span");
		span.style.whiteSpace = "pre-warp";
		span.style.display = "block";

		let div = document.querySelector(`#${this.domElement.id}-debug`);
		if (div) {
			div.appendChild(span);
		}

		const update = () => {
			let str = func(this);

			span.innerText = `${name}: ${str}`;
		}
		update();
		return update;
	}
}
