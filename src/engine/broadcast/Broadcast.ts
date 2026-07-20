import { GameObject } from "@engine/objects";
import { uuid } from "@engine/utils/uuid";

export class Broadcast {
	uuid = uuid();
	id: string;
	target: unknown;
	data: Record<string, any>;
	readonly cancelable: boolean; // 在创建时就无法修改
	private _canceled: boolean;
	constructor(id: string, Data: {
		target: unknown;
		data?: Record<string, any>;
		cancelable?: boolean;
	}) { 
		this.id = id;
		this.target = Data.target;
		this.data = Data.data ?? {};
		this.cancelable = Data.cancelable ?? true;
		this._canceled = false;
	}

	get canceled(): boolean {
		return this._canceled;
	}

	cancel() {
		if (!this.cancelable) {
			console.error(`[Broadcast:cancel] Broadcast ${this.id} is not cancelable`);

			return false;
		}
		this._canceled = true;
		return true;
	}
}