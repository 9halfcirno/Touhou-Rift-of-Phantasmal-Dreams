import { Game } from "@/engine";
import { AnimationTexture } from "@/engine/textures/AnimationTexture";
import { GameMap } from "@/engine/maps/GameMap";
import { GameObject2D } from "@/engine/objects/GameObject2D.ts";
import { TextureLoader } from "@/engine/textures/TextureLoader";
import { GameDefaultMap } from "@/engine/maps/GameDefaultMap";

const game = new Game()

document.body.append(game.domElement);
await game.init();
game.$debug({
	scene: true,
	globalVar: true,
	debugDiv: true
})


game.run();

const data = {
	version: 1,
	"animations": {
		"walk": {
			"frames": [
				{
					"x": 0,
					"y": 0,
					"width": 18,
					"height": 26,
					"duration": 10
				},
				{
					"x": 32,
					"y": 0,
					"width": 18,
					"height": 26,
					"duration": 10
				}, {
					"x": 64,
					"y": 0,
					"width": 18,
					"height": 26,
					"duration": 10
				}
			]
		}
	}
}

//const tex = new AnimationTexture((await Texture.load("test", "/assets/textures/entity/reimu/reimu.png")).source, data)
const tex = await new TextureLoader().load({
	src: "/assets/textures/entity/reimu/reimu.png",
	animation: data,

}) as AnimationTexture
tex.switch("walk")
let obj = new GameObject2D(tex);
let map = new GameDefaultMap();
map.add(obj);

game.scene.addMap(map);
game.scene.switchMap(map);


let frameUpdate = game.$addDebugItem("frame", (game) => {
	return game.TickSystem.frame;
})

game.afterTick(() => {
	frameUpdate();
	tex.update(game);
})