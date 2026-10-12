/**
 * 变换存储(SoA)
 *
 * 逻辑每tick写入"当前"位置, 渲染帧用alpha在prev与cur之间插值。
 * 插值这件事从此与逻辑对象无关, 也为将来实例化渲染提供了连续内存布局。
 */
export class MotionStore {
	private cur = new Float32Array(0);
	private prev = new Float32Array(0);
	private index = new Map<string, number>();
	private free: number[] = [];

	create(id: string): void {
		if (this.index.has(id)) return;

		let slot = this.free.pop();
		if (slot === undefined) {
			slot = this.index.size;
			this.grow(slot + 1);
		}
		this.index.set(id, slot);
	}

	destroy(id: string): void {
		const slot = this.index.get(id);
		if (slot === undefined) return;
		this.index.delete(id);
		this.free.push(slot);
	}

	set(id: string, x: number, y: number, z: number): void {
		const slot = this.index.get(id);
		if (slot === undefined) return;
		this.write(this.cur, slot, x, y, z);
	}

	/**
	 * 瞬移: 同时写入prev与cur
	 *
	 * 只写cur的话, 渲染帧会在旧位置与新位置之间插值, 表现为一条高速拖影。
	 * 出生定位也应走这里, 否则新对象会从上一个占用该槽位的对象的位置飞出来。
	 */
	teleport(id: string, x: number, y: number, z: number): void {
		const slot = this.index.get(id);
		if (slot === undefined) return;
		this.write(this.cur, slot, x, y, z);
		this.write(this.prev, slot, x, y, z);
	}

	private write(buf: Float32Array, slot: number, x: number, y: number, z: number): void {
		const base = slot * 3;
		buf[base] = x;
		buf[base + 1] = y;
		buf[base + 2] = z;
	}

	/** 在逻辑tick开始时调用, 把当前值固化为上一帧值 */
	snapshot(): void {
		this.prev.set(this.cur);
	}

	/**
	 * 读取插值后的位置
	 * @param alpha 插值数值, 范围0-1
	 */
	read(id: string, alpha: number, out: { x: number; y: number; z: number }): void {
		const slot = this.index.get(id);
		if (slot === undefined) {
			out.x = out.y = out.z = 0;
			return;
		}
		const a = alpha > 1 ? 1 : alpha;
		const base = slot * 3;
		out.x = this.prev[base] + (this.cur[base] - this.prev[base]) * a;
		out.y = this.prev[base + 1] + (this.cur[base + 1] - this.prev[base + 1]) * a;
		out.z = this.prev[base + 2] + (this.cur[base + 2] - this.prev[base + 2]) * a;
	}

	private grow(slots: number): void {
		let capacity = Math.max(8, this.cur.length / 3);
		while (capacity < slots) capacity *= 2;

		const cur = new Float32Array(capacity * 3);
		const prev = new Float32Array(capacity * 3);
		cur.set(this.cur);
		prev.set(this.prev);
		this.cur = cur;
		this.prev = prev;
	}
}
