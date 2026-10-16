import { Audio as ThreeAudio, AudioListener, Object3D, PositionalAudio, Quaternion, Vector3 } from "three";
import { Vector3Like } from "../math/types";
import { AudioAsset } from "./AudioAsset";
import { AudioVoice } from "./AudioVoice";
import { AudioPannerOptions } from "./types";

/** 位姿写入的ramp跨度上下限(秒) */
const MIN_RAMP = 0.0001;
const MAX_RAMP = 0.05;

const _position = new Vector3();
const _quaternion = new Quaternion();
const _scale = new Vector3();
const _forward = new Vector3();
const _up = new Vector3();

/**
 * 发声节点
 *
 * 输出端可能是普通gain也可能是panner(Audio的泛型参数), 本系统不区分, 统一按AudioNode处理。
 */
type VoiceNode = ThreeAudio<AudioNode>;

/**
 * 自带时间基准的监听器
 *
 * three的AudioListener用一只没接到document上的Timer算timeDelta, 渲染停摆N秒后
 * 第一帧的delta≈N, 期间所有声源的方位会在这N秒里慢慢ramp漂回新位置(实测停3秒得到3.01秒)。
 * 这里改为自己按context.currentTime取增量并钳进一个帧长, 位姿最多在一个帧长内到位。
 */
class GameAudioListener extends AudioListener {
	private lastAt = 0;

	override updateMatrixWorld(force: boolean): void {
		// 只借用Object3D的世界矩阵计算, 不走AudioListener那套Timer算出的delta
		Object3D.prototype.updateMatrixWorld.call(this, force);

		const now = this.context.currentTime;
		const delta = Math.min(Math.max(now - this.lastAt, MIN_RAMP), MAX_RAMP);
		this.lastAt = now;
		this.timeDelta = delta;

		this.matrixWorld.decompose(_position, _quaternion, _scale);
		_forward.set(0, 0, -1).applyQuaternion(_quaternion);
		_up.set(0, 1, 0).applyQuaternion(_quaternion);

		const ctx = this.context;
		if (!ctx) return;

		const listener = ctx.listener;

		// 双重保险：不仅防 listener 为空，也防 positionX 不存在
		if (!listener || !listener.positionX || typeof listener.positionX.linearRampToValueAtTime !== 'function') {
			if (listener && typeof listener.setPosition === 'function') {
				listener.setPosition(_position.x, _position.y, _position.z);
				if (typeof listener.setOrientation === 'function') {
					listener.setOrientation(
						_forward.x, _forward.y, _forward.z,
						_up.x, _up.y, _up.z
					);
				}
			}
			return;
		}

		const endTime = now + delta;
		listener.positionX.linearRampToValueAtTime(_position.x, endTime);
		listener.positionY.linearRampToValueAtTime(_position.y, endTime);
		listener.positionZ.linearRampToValueAtTime(_position.z, endTime);
		listener.forwardX.linearRampToValueAtTime(_forward.x, endTime);
		listener.forwardY.linearRampToValueAtTime(_forward.y, endTime);
		listener.forwardZ.linearRampToValueAtTime(_forward.z, endTime);
		listener.upX.linearRampToValueAtTime(_up.x, endTime);
		listener.upY.linearRampToValueAtTime(_up.y, endTime);
		listener.upZ.linearRampToValueAtTime(_up.z, endTime);
	}
}

/** asset与它建好的发声资源的对应记录 */
type Slot = {
	asset: AudioAsset;
	/** 缓冲模式的解码结果, 流式模式为null */
	buffer: AudioBuffer | null;
	/** 流式模式的播放元素, 缓冲模式为null */
	element: HTMLAudioElement | null;
	/** 发声节点池: 缓冲模式按需增长, 流式模式固定一枚 */
	nodes: VoiceNode[];
}

/**
 * three音频播放系统
 *
 * AudioAsset只描述资源, 这里把它翻译成Web Audio图上可播放的节点。
 * 后端选的是three自带的Audio/PositionalAudio, 因为它们直接吃AudioBuffer和
 * HTMLMediaElement, 于是asset层的字节可以原样复用, 不必再包一层blob URL。
 *
 * 与渲染场景完全解耦: 节点不add进任何Scene, 位姿靠显式调用写入。
 *
 * 位置一律用three空间的坐标(逻辑层的+z在渲染层取反, 由调用方换算), 朝向不旋转,
 * 因此监听者正前方就是逻辑层的-z。
 *
 * 由Game持有(game.AudioSystem), 全场只该有一个: 两只实例就是两条并联通往扬声器的主音量。
 */
export class AudioSystem {
	readonly listener = new GameAudioListener();

	private context = this.listener.context;
	private slots = new Map<string, Slot>();
	/** 建柄中的asset, 防止并发重复解码 */
	private pending = new Map<string, Promise<Slot>>;
	/** 解码结果按字节对象身份共享: 同一份字节的多个asset只解一次 */
	private decodes = new Map<ArrayBuffer, Promise<AudioBuffer | undefined>>();
	private failed = new Set<string>();
	private token = 0;

	/**
	 * 播放一次
	 *
	 * @param position 发声位置(three空间), 仅asset为空间音频时生效; 省略则放在原点
	 * @return 可继续操控的发声句柄, 资源不可用或超出同源发声上限时为undefined
	 */
	async play(asset: AudioAsset, position?: Vector3Like): Promise<AudioVoice | undefined> {
		if (this.failed.has(asset.id)) return undefined;

		let slot: Slot;
		try {
			slot = await this.getSlot(asset);
		} catch (e) {
			console.error(`[AudioSystem.play] "${asset.src}" ${e}`);
			this.failed.add(asset.id);
			return undefined;
		}

		const node = this.acquire(slot);
		if (!node) return undefined;

		const voice = new AudioVoice(node, slot.element, ++this.token, slot.buffer);
		// 池里的节点会被复用到别的位置, 所以每次都按本次请求写一遍, 省略即原点
		if (asset.positional) voice.setPosition(position ?? { x: 0, y: 0, z: 0 });

		// asset上的参数可以被game随改随用, 所以每次发声都重带一遍
		node.setVolume(asset.volume);
		if (slot.element) {
			slot.element.loop = asset.loop;
			slot.element.playbackRate = asset.rate;
			// 媒体元素的play()会被自动播放策略拒绝, 失败只打印, 不改变发声状态
			void slot.element.play().catch((e: unknown) => {
				console.error(`[AudioSystem.play] "${asset.src}" 播放被拒, 需先在用户手势里调用unlock(): ${e}`);
			});
		} else {
			// stop()把内部播放进度归零, 否则复用的节点会从上次停下的位置续播
			node.stop();
			node.offset = 0;
			node.setPlaybackRate(asset.rate);
			node.setLoop(asset.loop);
			node.play();
		}
		// 空间节点的panner在开播前不接收位姿(PositionalAudio.js:221), 所以开播后才写一次
		node.updateMatrixWorld(true);
		node.userData.token = voice.token;
		return voice;
	}

	/**
	 * 销毁某个asset的发声资源
	 *
	 * 可重复调用。解码结果按字节共享, 不在这里撤销, 由AudioRegistry的字节缓存管寿命。
	 */
	disposeAsset(asset: AudioAsset): void {
		const slot = this.slots.get(asset.id);
		if (slot) {
			this.slots.delete(asset.id);
			this.release(slot);
			return;
		}
		// 建柄还没完成就被销毁: 产物一落地就销毁, 否则会留下一条没人管的音频图
		const pending = this.pending.get(asset.id);
		if (!pending) return;
		this.pending.delete(asset.id);
		void pending.then(slot => this.release(slot)).catch(() => { });
	}

	/**
	 * 移动听者(three空间坐标)
	 *
	 * Game已在渲染循环里拿生效相机的跟随目标自动驱动它, 一般不用手动调;
	 * 听点停在被跟随的对象上而不是渲染相机上, 因为相机还带着屏幕震动。
	 */
	setListenerPose(position: Vector3Like): void {
		this.listener.position.set(position.x, position.y, position.z);
		this.listener.updateMatrixWorld(true);
	}

	/**
	 * 解锁浏览器的自动播放限制
	 *
	 * Web Audio的context在用户手势之前是suspended, 此刻一切声音都出不来
	 * (包括流式模式: 媒体元素的输出被接进了图里)。请在首次手势里调用。
	 */
	async unlock(): Promise<void> {
		if (this.context.state !== "suspended") return Promise.resolve();
		try {
			return await this.context.resume();
		} catch (e) {
			console.error(`[AudioSystem.unlock] 恢复音频上下文失败: ${e}`);
		}
	}

	/** 取已建好的资源记录, 没有则建立; 同asset的并发请求只会建一次 */
	private getSlot(asset: AudioAsset): Promise<Slot> {
		const cached = this.slots.get(asset.id);
		if (cached) return Promise.resolve(cached);

		const inFlight = this.pending.get(asset.id);
		if (inFlight) return inFlight;

		const task = this.prepare(asset);
		this.pending.set(asset.id, task);
		return task.then(slot => {
			// pending被disposeAsset摘走时销毁已由它接手, 这里不再登记
			if (this.pending.get(asset.id) === task) {
				this.pending.delete(asset.id);
				this.slots.set(asset.id, slot);
			}
			return slot;
		}, e => {
			if (this.pending.get(asset.id) === task) this.pending.delete(asset.id);
			throw e;
		});
	}

	/** 拆掉一条建好的音频图 */
	private release(slot: Slot): void {
		if (slot.element) {
			slot.element.onerror = null;
			slot.element.pause();
			// 断开图只能让声音出不了扬声器, 元素本身还在缓冲和播放, 必须显式弃源
			slot.element.removeAttribute("src");
			slot.element.load();
		}
		for (const node of slot.nodes) this.destroyNode(node);
	}

	private async prepare(asset: AudioAsset): Promise<Slot> {
		const data = asset.data;
		if (data === null) throw "音频数据已释放";

		const slot: Slot = { asset, buffer: null, element: null, nodes: [] };

		if (typeof data === "string") {
			// 流式: 一条流水对应一个元素, 同一元素不能再接第二个source
			const element = new Audio(data);
			element.loop = asset.loop;
			element.preload = "auto";
			slot.element = element;

			element.onerror = () => {
				console.error(`[AudioSystem.prepare] "${asset.src}" 流式加载失败`);
				this.failed.add(asset.id);
				this.disposeAsset(asset);
			};

			const node = this.makeNode(asset);
			node.setMediaElementSource(element);
			slot.nodes.push(node);
			return slot;
		}

		if (data.byteLength === 0) throw "音频字节为空";
		const buffer = await this.decode(data);
		if (!buffer) throw `"${asset.src}" 解码失败`;
		slot.buffer = buffer;
		return slot;
	}

	/** 拿一枚可用的发声节点, 缓冲模式下池子不够就扩容 */
	private acquire(slot: Slot): VoiceNode | undefined {
		const { asset, nodes } = slot;

		// 流式模式只有一枚元素节点, 再次播放等于从头重播同一元素
		if (slot.element) return nodes[0];

		const free = nodes.find(node => !node.isPlaying);
		if (free) return free;

		if (nodes.length >= asset.maxVoices) {
			console.warn(`[AudioSystem.acquire] "${asset.src}" 同时发声已达上限 ${asset.maxVoices}, 忽略本次播放`);
			return undefined;
		}
		const node = this.makeNode(asset);
		// 走到这里必然是缓冲模式, 而缓冲模式的slot在prepare里就已经拿到解码结果
		node.setBuffer(slot.buffer!);
		nodes.push(node);
		return node;
	}

	private makeNode(asset: AudioAsset): VoiceNode {
		if (!asset.positional) return new ThreeAudio<AudioNode>(this.listener);

		const node = new PositionalAudio(this.listener);
		// three默认HRTF, 实测CPU开销远高于equalpower; 这里要的是左右定位不是头部环绕
		node.panner.panningModel = "equalpower";
		this.applyPanner(node, asset.panner);
		return node;
	}

	private applyPanner(node: PositionalAudio, option: AudioPannerOptions | null): void {
		if (!option) return;
		const panner = node.panner;
		if (option.panningModel) panner.panningModel = option.panningModel;
		if (option.distanceModel) node.setDistanceModel(option.distanceModel);
		if (option.refDistance !== undefined) node.setRefDistance(option.refDistance);
		if (option.maxDistance !== undefined) node.setMaxDistance(option.maxDistance);
		if (option.rolloffFactor !== undefined) node.setRolloffFactor(option.rolloffFactor);
	}

	/**
	 * 解码字节
	 *
	 * decodeAudioData会把传进去的ArrayBuffer detach掉(实测byteLength变0),
	 * 而这份字节还被上层的按src缓存共用着, 所以必须复制一份再喂。
	 */
	private decode(bytes: ArrayBuffer): Promise<AudioBuffer | undefined> {
		const cached = this.decodes.get(bytes);
		if (cached) return cached;

		const task = this.context.decodeAudioData(bytes.slice(0)).then(
			buffer => buffer,
			(e: unknown) => {
				// 失败不留缓存, 下次播放可以重试
				this.decodes.delete(bytes);
				console.error(`[AudioSystem.decode] 解码失败: ${e}`);
				return undefined;
			}
		);
		this.decodes.set(bytes, task);
		return task;
	}

	/**
	 * 把一枚发声节点从音频图上剪掉
	 *
	 * three只提供了source→output这一级断开(Audio.disconnect),
	 * 而output(panner或gain)→listener的边在构造函数里就连上且没有任何反向API,
	 * 不手动断开就永久挂在总线上。
	 */
	private destroyNode(node: VoiceNode): void {
		if (node.hasPlaybackControl) node.stop();
		node.disconnect();
		if (node instanceof PositionalAudio) node.panner.disconnect();
		node.gain.disconnect();
		node.removeFromParent();
	}
}
