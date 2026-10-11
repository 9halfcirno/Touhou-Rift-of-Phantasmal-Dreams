import { Storage } from "@engine/storage";

export type SettingValue = string | number | boolean | null;
export type SettingChangeObject = {
	key: string,
	oldValue: SettingValue,
	value: SettingValue
}

export class Setting {
	private storage: Storage;
	private kv: Map<string, SettingValue> = new Map();

	private onChangeCB: Map<string, Array<(change: SettingChangeObject) => void>> = new Map();

	constructor(storage: Storage) {
		this.storage = storage;
	}

	set(key: string, value: SettingValue) {
		const old = this.kv.get(key) ?? null;
		this.kv.set(key, value);
		if (old !== value) this._handleChange(key, old, value);
	}

	get(key: string): SettingValue | undefined {
		return this.kv.get(key);
	}

	/**
	 * 补齐缺失的键, 不触发onChange
	 *
	 * 默认值表由游戏侧提供, 引擎不内置任何设置项。
	 */
	setDefaults(defaults: Record<string, SettingValue>) {
		for (const key in defaults) {
			if (!this.kv.has(key)) this.kv.set(key, defaults[key]);
		}
	}

	onChange(key: string, callback: (change: SettingChangeObject) => void) {
		if (!this.onChangeCB.has(key)) {
			this.onChangeCB.set(key, []);
		}
		let arr = this.onChangeCB.get(key)!;
		arr.push(callback);
	}

	private _handleChange(k: string, old: SettingValue, value: SettingValue) {
		let arr = this.onChangeCB.get(k);
		if (!arr) return;
		for (let cb of arr) {
			try {
				cb({
					key: k,
					oldValue: old,
					value: value
				})
			} catch (e) {
				console.error(`[Setting] "${k}" Callback error:`, e);
			}
		}
	}

	/**
	 * 
	 * @param path 设置读取的路径
	 * @returns 
	 */
	async load(path: string) {
		let file = await this.storage.read(path);
		if (!file) return;

		try {
			let obj = JSON.parse(file);

			// 合并而非替换, 让游戏侧预设的默认值在存档缺键时仍然生效
			for (const [key, value] of Object.entries(obj)) {
				this.kv.set(key, value as SettingValue);
			}
		} catch (e) {
			console.error("[Setting] 解析 setting.json 失败:", e);
		}
	}

	async save(path: string) {
		let obj = Object.fromEntries(this.kv.entries());

		let file = JSON.stringify(obj, null, 4);

		let suc = await this.storage.write(path, file);

		if (suc) {
			// 保存成功
		} else {
			// 失败
		}
	}
}