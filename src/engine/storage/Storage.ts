import { StorageBackend } from "./Backend";
import { LocalStorage } from "./LocalStorageBackend";
import { MemoryStorage } from "./MemoryBackend";

export type BackendCtor = {
	new(): StorageBackend;
	available(): boolean;
  };

let BACKENDS = [
	LocalStorage,
	MemoryStorage
]

export class Storage {
	backend: StorageBackend | null = null;
	constructor() {
	}

	/**
	 * 检查储存可用性并初始化储存后端
	 * @param [backends=[]] 自定义的持久化存储后端
	 * @returns 返回是否为持久化存储后端
	 */
	async init(backends: (BackendCtor)[] = []): Promise<boolean> {
		backends.push(...BACKENDS)
		let usable: ({ new(): StorageBackend; available(): boolean }) | null = null;
		for (let b of backends) {
			if (b.available() === true) {
				usable = b;
				break;
			}
		}
		if (!usable) { // 一般来说你遇不到这个错误...
			throw new Error("[Storage] No available storage backend found.");
		}
		this.backend = new usable();
		if (this.backend instanceof MemoryStorage) {
			console.warn(`[Storage:init] 未找到持久化存储, 将采用内存存储`)
			return false;
		}
		return true;
	}

	private ensureBackend(): StorageBackend {
		if (!this.backend) {
			throw new Error("[Storage.ensureBackend] Storage backend is not initialized.");
		}
		return this.backend;
	}

	/**
	 * 
	 * @param key 读取的键名
	 */
	async read(key: string) {
		return await this.ensureBackend().read(key);
	}

	/**
	 * 
	 * @param key 写入的键名
	 * @param content 写入内容
	 */
	async write(key: string, content: string) {
		return await this.ensureBackend().write(key, content);
	}

	async delete(key: string) {
		return await this.ensureBackend().delete(key);
	}

	async exists(key: string) {
		return await this.ensureBackend().exists(key);
	}

	async list(key: string) {
		return await this.ensureBackend().list(key);
	}
}