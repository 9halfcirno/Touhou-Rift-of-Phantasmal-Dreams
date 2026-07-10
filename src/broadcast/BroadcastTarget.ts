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

	private _handler: Map<string, cb["fn"]> = new Map();

	constructor(parent: BroadcastTarget | null = null) {
		this.parent = parent;
	}

	broadcast(broadcast: Broadcast, stage?: 'before' | 'after'): void {
		if (broadcast.canceled) return;

		if (stage) {
			if (stage === "after") {
				broadcast.cancelable = false;
			}
			const cbs = stage === 'before' ? this._bCbs : this._aCbs;
			const list = cbs.get(broadcast.id);
			for (const cb of list ?? []) {
				if (broadcast.canceled) break;
				cb.fn(broadcast);
				if (cb.once) {
					list?.splice(list.indexOf(cb), 1);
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



	before(id: string, cb: (broadcast: Broadcast) => void, once?: boolean): void {
		if (!this._bCbs.has(id)) {
			this._bCbs.set(id, []);
		}
		this._bCbs.get(id)!.push({ once: once || false, fn: cb });
	}

	after(id: string, cb: (broadcast: Broadcast) => void, once?: boolean): void {
		if (!this._aCbs.has(id)) {
			this._aCbs.set(id, []);
		}
		this._aCbs.get(id)!.push({ once: once || false, fn: cb });
	}
}