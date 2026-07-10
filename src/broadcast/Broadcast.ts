import { GameObject } from "@/objects";
import { uuid } from "@/utils/uuid";

export class Broadcast {
	uuid = uuid();
	id: string;
	target: unknown;
	data: Record<string, any>;
	cancelable: boolean;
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

	cancel(): void {
		if (!this.cancelable) {
			throw new Error(`Broadcast ${this.id} is not cancelable`);
		}
		this._canceled = true;
	}
}