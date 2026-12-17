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

let shootT = 0;
const cooldown = 4;

game.onTick(() => {
	controls.update(game);

	if (game.InputStack.bottom.mouse.button("left").down) {
		if (game.TickSystem.frame - shootT >= cooldown) {
			const target = game.scene.pickGround(game.InputStack.bottom.mouse.ndc());
			if (target) {
				let b = createBullet(target, player);
				b.teleport(player);
				map.add(b);
				shootT = game.TickSystem.frame;
			}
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

function createBullet(target: Vector3Like, shooter: Entity) {
	let b = new Bullet(bulletAsset);
	const dx = target.x - shooter.position.x;
	const dz = target.z - shooter.position.z;
	const speed = 0.5;
	const len = Math.hypot(dx, dz) || 1;
	b.velocity = { x: (dx / len) * speed, y: (dz / len) * speed };
	return b;
}

const layered = game.scene.renderLayer.backend as LayeredVisualBackend;

debugUpdates.push(game.$addDebugItem("drawcalls", () => (game.scene.renderer.renderer.info.render as { drawCalls: number }).drawCalls));
debugUpdates.push(game.$addDebugItem("instances", () => layered.instanced.instanceCount));
