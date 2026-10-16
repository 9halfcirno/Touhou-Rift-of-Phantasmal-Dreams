import { Game } from "@/engine";
import { AudioRegistry } from "@/engine/audio";
import type { AudioAsset, AudioVoice } from "@/engine/audio";
import { AnimationAsset, TextureRegistry } from "@/engine/media";
import { LayeredVisualBackend } from "@/engine/render/LayeredVisualBackend";
import { GameDefaultMap } from "@/engine/maps/GameDefaultMap";
import { Bullet } from "./Bullet";
import { defaultSetting } from "./defaultSetting";
import { PlayerControls } from "./controls/PlayerControls";
import { Entity } from "./entities/Entity";
import { Vector3Like } from "@/engine/math/types";
import { NPC } from "./entities/NPC";
import { NeuFileSystemBackend } from "./storage/NeuStorageBackend";

const game = new Game({
	tps: 30,
	aspect: 16 / 9,
	domId: "Touhou-RPD",
	renderer: "webgpu",
	storageBackends: [NeuFileSystemBackend]
})

game.setting.setDefaults(defaultSetting);

document.body.append(game.domElement);
await game.init();

game.$debug({
	scene: true,
	globalVar: true,
	debugDiv: true,
	fpsAndTps: true
})
const debugUpdates: (() => void)[] = [];

console.log('☯️ 东方幻梦裂隙 ~Touhou Rift of Phantasmal Dreams~');
game.run();


const data = {
	version: 1,
	"animations": {
		"walk_down": {
			"frames": [
				{ "x": 32, "y": 0, "width": 18, "height": 26, "duration": 4, "keyframe": "footstep_l" },
				{ "x": 64, "y": 0, "width": 18, "height": 26, "duration": 4, "keyframe": "footstep_r" },
			],
			"loop": true
		},
		"walk_left": {
			"frames": [
				{ "x": 32, "y": 32, "width": 18, "height": 25, "duration": 4 },
				{ "x": 64, "y": 32, "width": 18, "height": 25, "duration": 4 },
			],
			"loop": true
		},
		"walk_right": {
			"frames": [
				{ "x": 32, "y": 64, "width": 18, "height": 25, "duration": 4 },
				{ "x": 64, "y": 64, "width": 18, "height": 25, "duration": 4 },
			],
			"loop": true
		},
		"walk_up": {
			"frames": [
				{ "x": 32, "y": 96, "width": 18, "height": 26, "duration": 4 },
				{ "x": 64, "y": 96, "width": 18, "height": 26, "duration": 4 },
			],
			"loop": true
		},

		"idle_down": {
			"frames": [
				{ "x": 0, "y": 0, "width": 18, "height": 25, "duration": 4 }
			]
		},
		"idle_left": {
			"frames": [
				{ "x": 0, "y": 32, "width": 18, "height": 25, "duration": 4 }
			]
		},
		"idle_right": {
			"frames": [
				{ "x": 0, "y": 64, "width": 18, "height": 25, "duration": 4 }
			]
		},
		"idle_up": {
			"frames": [
				{ "x": 0, "y": 96, "width": 18, "height": 25, "duration": 4 }
			]
		}
	}
}

const asset = await new TextureRegistry().load({
	src: "/assets/textures/entity/reimu/reimu.png",
	animation: data,
})
const anim = new AnimationAsset(asset)

let player = new Entity({
	asset,
	animation: anim,
	speed: 0.2
});
let map = new GameDefaultMap();
map.add(player);

let controls = new PlayerControls(player);

game.scene.addMap(map);
game.scene.switchMap(map);


debugUpdates.push(game.$addDebugItem("frame", (game) => {
	return game.TickSystem.frame;
}))

map.camera.followDamping = 0.08;
map.camera.follow(player, { x: 0, y: 8, z: 10 })

let npcAnim = new AnimationAsset(asset);
npcAnim.switch("idle_down")
const npc = new NPC({
	asset: asset,
	animation: npcAnim,
	speed: 0.4
})
map.add(npc);
let npcControls = new PlayerControls(npc);


let shootT = 0;
const cooldown = 4;

game.onTick(() => {
	controls.update(game);
	npcControls.update(game);

	if (game.InputStack.bottom.mouse.button("left").down) {
		if (game.TickSystem.frame - shootT < cooldown) return;
		const target = game.scene.pickGround(game.InputStack.bottom.mouse.ndc());
		if (target) {
			let b = createBullet(target);
			b.teleport(player);
			map.add(b);
			shootT = game.TickSystem.frame;
			{let b = createBullet(target);
			b.teleport(npc);
			map.add(b);
			shootT = game.TickSystem.frame;}
		}
	}

	for (let i of debugUpdates) i();
})

game.InputStack.bottom.keyboard.onKey("t", k => {
	map.camera.shake(0.6, 250)
})

game.InputStack.bottom.keyboard.onKey("r", k => {
	game.storage.write("test.a", Date.now().toString())
})

game.InputStack.bottom.keyboard.onKey("f", k => {
	game.fullScreen ? game.exitFullScreen() : game.enterFullScreen()
})

const bulletAsset = await new TextureRegistry().load({
	src: "/assets/textures/bullet/小玉.png",
});

function createBullet(target: Vector3Like) {
	let b = new Bullet(bulletAsset);
	const dx = target.x - player.position.x;
	const dz = target.z - player.position.z;
	const speed = 0.5;
	const len = Math.hypot(dx, dz) || 1;
	b.velocity = { x: (dx / len) * speed, y: (dz / len) * speed };
	return b;
}

// ─── 音频演示: BGM用 b p [ ] - = o, 场景声源用 n ────
const TEST_SRC = "/assets/audios/bg-test.mp3";
/** 测试素材是完整歌曲, 两路同时出声时总音量的上限, 刻意压在10%以下 */
const BGM_MAX_VOLUME = 0.06;
const SFX_VOLUME = 0.03;
const audioRegistry = new AudioRegistry();

let bgmStream = true;
let bgmVolume = 0.05;
let bgmRate = 1;
let bgmBusy = false;
let bgmAsset: AudioAsset | undefined;
let bgmVoice: AudioVoice | undefined;

function bgmDispose(): void {
	bgmVoice?.stop();
	bgmVoice = undefined;
	if (!bgmAsset) return;
	game.AudioSystem.disposeAsset(bgmAsset);
	bgmAsset.release();
	bgmAsset = undefined;
}

async function bgmPlay(): Promise<void> {
	if (!bgmAsset) return;
	const voice = await game.AudioSystem.play(bgmAsset);
	if (!voice) return;
	// 每次发声都按当前状态重设, asset上的音量速率只在建柄时带入一次
	voice.setVolume(bgmVolume);
	voice.setRate(bgmRate);
	bgmVoice = voice;
}

async function bgmReload(autoplay: boolean): Promise<void> {
	if (bgmBusy) return;
	bgmBusy = true;
	bgmDispose();
	bgmAsset = await audioRegistry.load({
		src: TEST_SRC,
		stream: bgmStream,
		loop: true,
		volume: bgmVolume,
		rate: bgmRate
	});
	bgmBusy = false;
	if (autoplay) await bgmPlay();
}

// ─── 场景声源: 流式+空间音频, 听者跟着角色走, 走远就变小 ────
let sfxAsset: AudioAsset | undefined;
let sfxVoice: AudioVoice | undefined;

async function sfxToggle(): Promise<void> {
	if (sfxVoice) {
		sfxVoice.stop();
		sfxVoice = undefined;
		return;
	}
	if (!sfxAsset) {
		sfxAsset = await audioRegistry.load({
			src: TEST_SRC,
			stream: true,
			loop: true,
			volume: SFX_VOLUME,
			positional: true,
			// 地面只有20x20个单位, 3个单位内不衰减, 再远按inverse递减
			panner: { refDistance: 3, maxDistance: 30, distanceModel: "inverse", rolloffFactor: 1 }
		});
	}
	if (!sfxAsset) return;
	sfxVoice = await game.AudioSystem.play(sfxAsset, { x: 0, y: 0, z: 0 });
}

const keys = game.InputStack.bottom.keyboard;
keys.onKey("b", async () => {
	if (bgmVoice) {
		bgmVoice.stop();
		bgmVoice = undefined;
	} else if (bgmAsset) {
		await bgmPlay();
	} else await bgmReload(true);
});
keys.onKey("p", () => {
	if (!bgmVoice) return;
	bgmVoice.playing ? bgmVoice.pause() : bgmVoice.resume();
});
keys.onKey("[", () => {
	bgmVolume = Math.max(0, bgmVolume - 0.02);
	bgmVoice?.setVolume(bgmVolume);
});
keys.onKey("]", () => {
	bgmVolume = Math.min(BGM_MAX_VOLUME, bgmVolume + 0.02);
	bgmVoice?.setVolume(bgmVolume);
});
keys.onKey("-", () => {
	bgmRate = Math.max(0.5, bgmRate - 0.1);
	bgmVoice?.setRate(bgmRate);
});
keys.onKey("=", () => {
	bgmRate = Math.min(2, bgmRate + 0.1);
	bgmVoice?.setRate(bgmRate);
});
keys.onKey("o", () => {
	bgmStream = !bgmStream;
	bgmReload(!!bgmVoice);
});
keys.onKey("n", () => { void sfxToggle(); });

console.log("音频键位: b 播放/停止, p 暂停/继续, [ ] 音量, - = 速率, o 切换流式/缓冲, n 场景声源");
game.afterTick(game.$addDebugItem("audio", () => {
	const bgm = bgmBusy ? "loading" : bgmVoice ? (bgmVoice.playing ? `play ${bgmVoice.duration.toFixed(0)}s` : "pause") : "stop";
	return `${bgmStream ? "stream" : "buffer"} ${bgm} vol=${bgmVolume.toFixed(2)} rate=${bgmRate.toFixed(1)}`
		+ ` | sfx=${sfxVoice ? (sfxVoice.playing ? "play" : "pause") : "stop"}`;
}));

const layered = game.scene.renderLayer.backend as LayeredVisualBackend;

debugUpdates.push(game.$addDebugItem("drawcalls", () => (game.scene.renderer.renderer.info.render as { drawCalls: number }).drawCalls));
debugUpdates.push(game.$addDebugItem("instances", () => layered.instanced.instanceCount));
