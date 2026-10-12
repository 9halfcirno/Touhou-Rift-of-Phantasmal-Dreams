import { Audio as ThreeAudio, PositionalAudio } from "three";
import { Vector3Like } from "../math/types";

/**
 * 一次发声
 *
 * 指向一枚发声节点(缓冲模式下节点会被后续发声复用)。节点一旦转手, 旧voice的
 * 一切操作都会被token挡掉, 免得停掉别人的声音。
 * 这里刻意不提供mute: 音量本来就是一条gain参数, 直接setVolume(0)即可,
 * 不需要第二套开关。
 */
export class AudioVoice {
	/** 节点归属凭证, 与node.userData.token比对 */
	readonly token: number;

	private node: ThreeAudio<AudioNode>;
	/** 流式模式的播放元素; 缓冲模式为null, 播控走节点自身 */
	private element: HTMLAudioElement | null;
	/** 缓冲模式的解码结果, 只用来报时长 */
	private buffer: AudioBuffer | null;

	constructor(node: ThreeAudio<AudioNode>, element: HTMLAudioElement | null, token: number, buffer: AudioBuffer | null) {
		this.node = node;
		this.element = element;
		this.token = token;
		this.buffer = buffer;
	}

	/** 该声音源的总时长, 单位秒; 流式模式在元数据到达前为0 */
	get duration(): number {
		if (this.element) return this.element.duration || 0;
		return this.buffer ? this.buffer.duration : 0;
	}

	/** 是否正在发声(暂停与实际发声都算在此处); 节点转手后本voice已失效, 读作未发声 */
	get playing(): boolean {
		if (!this.owns()) return false;
		if (this.element) return this.element.paused === false;
		return this.node.isPlaying;
	}

	pause(): void {
		if (!this.owns()) return;
		if (this.element) {
			this.element.pause();
			return;
		}
		// three的pause()会把已播时长累进内部进度, resume()据此续播
		this.node.pause();
	}

	resume(): void {
		if (!this.owns() || this.playing) return;
		if (this.element) {
			void this.element.play().catch((e: unknown) => {
				console.error(`[AudioVoice.resume] 播放被拒: ${e}`);
			});
			return;
		}
		this.node.play();
	}

	/** 停止并放弃这次发声; 缓冲模式下节点随即归还发声池 */
	stop(): void {
		if (!this.owns()) return;
		if (this.element) {
			this.element.pause();
			this.element.currentTime = 0;
			return;
		}
		this.node.stop();
	}

	/** 设置音量, 取值0~1 */
	setVolume(volume: number): void {
		if (!this.owns()) return;
		// 两种模式都走Audio自己的gain, 媒体元素不直接碰(它的volume与图内gain是两级)
		this.node.setVolume(volume);
	}

	/**
	 * 设置播放速率, 1为原速
	 *
	 * 两种模式的听感并不一致: 缓冲模式改的是playbackRate, 会变调;
	 * 流式模式改媒体元素的playbackRate, 浏览器默认保持音调不变。
	 */
	setRate(rate: number): void {
		if (!this.owns()) return;
		if (this.element) {
			this.element.playbackRate = rate;
			return;
		}
		this.node.setPlaybackRate(rate);
	}

	/** 跳转到指定位置, 单位秒 */
	seek(position: number): void {
		if (!this.owns()) return;
		if (this.element) {
			this.element.currentTime = position;
			return;
		}
		const wasPlaying = this.node.isPlaying;
		// 缓冲模式没有"改当前进度"的接口, 只能停掉旧的发声源再从offset起播
		this.node.stop();
		this.node.offset = position;
		if (wasPlaying) this.node.play();
	}

	/**
	 * 移动发声位置(three空间坐标)
	 *
	 * 跟着动的声源每帧调一次即可; 非空间音频没有位置可言, 调用会被拒绝。
	 */
	setPosition(position: Vector3Like): void {
		if (!(this.node instanceof PositionalAudio)) {
			console.error(`[AudioVoice.setPosition] 该发声不是空间音频, 无法定位`);
			return;
		}
		this.node.position.set(position.x, position.y, position.z);
		// 节点不挂在任何Scene上, 位姿只能显式写入
		this.node.updateMatrixWorld(true);
	}

	/** 节点是否还归本次发声所有 */
	private owns(): boolean {
		return this.node.userData.token === this.token;
	}
}
