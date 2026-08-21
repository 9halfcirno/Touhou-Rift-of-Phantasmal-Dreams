import { TickSystemConfig } from './types.js';

/**
 * 固定步长逻辑循环
 *
 * 使用 requestAnimationFrame 驱动，内部保持固定 tick 间隔。
 *
 */
export class TickSystem {
	frame = 0;
	tickP = 0;
	tickDelta = 0;
	tps: number;

	private _lastTickTime = 0;
	private _maxTickNum = 5;
	private _tickId = 0;
	private _callbacks: { times: number; func: () => void }[] = [];

	constructor(config: TickSystemConfig) {
		this.tps = config.tps;
	}

	/** 由 Game 注入的更新回调 */
	update: (() => void) | null = null;

	private needTick(): boolean {
		return Date.now() - this._lastTickTime > 1000 / this.tps;
	}

	tick(): void {
		const now = Date.now();
		let tickCount = 0;
		this.tickDelta = (now - this._lastTickTime) / 1000;

		while (this.needTick() && tickCount < this._maxTickNum) {
			this.update?.();
			this._lastTickTime += 1000 / this.tps;
			this.frame++;
			tickCount++;

			if (now - this._lastTickTime > (1000 / this.tps) * this._maxTickNum) {
				this._lastTickTime = now - (1000 / this.tps);
			}
		}

		// 执行注册的持续回调
		if (this._callbacks.length > 0) {
			this._callbacks = this._callbacks.filter((cb) => {
				cb.func();
				return --cb.times > 0;
			});
		}
	}

	startTick(): void {
		if (this._tickId) {
			console.warn(`已在 tick 中，id: ${this._tickId}`);
			return;
		}

		this._lastTickTime = Date.now();

		const keepTick = () => {
			this.tick();
			this.tickP = (Date.now() - this._lastTickTime) / (1000 / this.tps);
			this._tickId = requestAnimationFrame(keepTick);
		};

		this._tickId = requestAnimationFrame(keepTick);
	}

	/**
	 * 注册一个持续执行的回调，在后续每次 tick 后调用，共执行指定次数。
	 * @param times 执行次数，必须为正整数
	 * @param func 要执行的回调函数
	 */
	registerCallback(times: number, func: () => void): void {
		if (times <= 0) return;
		this._callbacks.push({ times, func });
	}

	stopTick(): void {
		cancelAnimationFrame(this._tickId);
		this._tickId = 0;
	}
}
