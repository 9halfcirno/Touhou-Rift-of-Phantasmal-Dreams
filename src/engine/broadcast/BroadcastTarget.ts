import { Broadcast } from "./Broadcast";

type cb = {
	once: boolean;
	fn: (broadcast: Broadcast) => void;
}

export class BroadcastTarget {
	parent: BroadcastTarget | null = null;

	/** 
	 * 逻辑前回调
	 */
	private _bCbs: Map<string, Array<cb>> = new Map();
	/** 
	 * 逻辑后回调
	 */
	private _aCbs: Map<string, Array<cb>> = new Map();

	private _handler: Map<string, Array<(broadcast: Broadcast) => void>> = new Map();

	constructor(parent: BroadcastTarget | null = null) {
		this.parent = parent;
	}

	/**
	 * 
	 * @param broadcast 广播事件对象
	 * @param stage 广播执行的阶段
	 * - before: 执行处理逻辑前
	 * - handle: 执行具体处理逻辑
	 * - after: 广播完成处理后
	 * @returns 
	 */
	broadcast(broadcast: Broadcast, stage?: 'before' | 'after' | 'handle'): void {
		if (broadcast.canceled) return;

		if (stage) {
			if (stage !== "handle") {
				const cbs = stage === 'before' ? this._bCbs : this._aCbs;
				const list = cbs.get(broadcast.id);
				if (list) {
					// 快照后遍历: once监听器会在回调里把自己从原数组移除,
					// 直接遍历原数组会跳过被移除元素的后一个
					for (const cb of list.slice()) {
						if (broadcast.canceled) break;
						cb.fn(broadcast);
						if (cb.once) {
							const i = list.indexOf(cb);
							if (i >= 0) list.splice(i, 1);
						}
					}
				}
			} else {
				let handles = this._handler.get(broadcast.id) || [];
				for (let handler of handles) {
					try {
						handler(broadcast)
					} catch (e) {
						console.error(`[Broadcast:broadcast] 在处理 "${broadcast.id}" 的处理器时出现错误`, e)
					}
				}
			}
		} else {
			this.broadcast(broadcast, 'before');
			if (!broadcast.canceled) {
				this.broadcast(broadcast, 'after');
			}
		}
		this.parent?.broadcast(broadcast, stage);
	}


	/**
	 * 为广播添加前置监听器
	 * @param id 监听的广播ID
	 * @param cb 触发的回调
	 * @param once 是否仅执行一次
	 */
	before(id: string, cb: (broadcast: Broadcast) => void, once?: boolean): void {
		if (!this._bCbs.has(id)) {
			this._bCbs.set(id, []);
		}
		this._bCbs.get(id)!.push({ once: once || false, fn: cb });
	}


	/**
	 * 为广播添加后置监听器
	 * @param id 监听的广播ID
	 * @param cb 触发的回调
	 * @param once 是否仅执行一次
	 */
	after(id: string, cb: (broadcast: Broadcast) => void, once?: boolean): void {
		if (!this._aCbs.has(id)) {
			this._aCbs.set(id, []);
		}
		this._aCbs.get(id)!.push({ once: once || false, fn: cb });
	}

	/**
	 * 为广播事件添加处理器
	 * @param id 监听的广播ID
	 * @param cb 广播处理器
	 */
	handle(id: string, cb: (broadcast: Broadcast) => void): void {
		// this._handler.set(id, cb);
		if (!this._handler.has(id)) { this._handler.set(id, []) }
		let arr = this._handler.get(id)
		arr?.push(cb);
	}
}