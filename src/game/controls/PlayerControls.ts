import { Controls } from "./Controls";
import { Game } from "@/engine";
import { Entity } from "../entities/Entity";


// 已严肃打表确定方向
const DIR = {
	"": null,
	w: 0,
	wa: 1.75,
	ws: null,
	wd: 0.25,
	was: 1.5,
	wad: 0,
	wsd: 0.5,
	wasd: null,
	a: 1.5,
	as: 1.25,
	ad: null,
	asd: 1,
	s: 1,
	sd: 0.75,
	d: 0.5,
}

// 已严肃打表确定行走动画
// 斜向就近归到相邻的正向，避免出现 8 种动画
const WALK_ANIM: Record<number, string> = {
	0: "up",
	0.25: "up",
	0.5: "right",
	0.75: "down",
	1: "down",
	1.25: "down",
	1.5: "left",
	1.75: "up",
};

export class PlayerControls extends Controls {
	private facing = "down";

	constructor(public player: Entity) {
		super(player);
	}

	override update(game: Game): void {
		let input = game.InputStack.bottom;

		const w = input.keyboard.key('w').down;
		const a = input.keyboard.key('a').down;
		const s = input.keyboard.key('s').down;
		const d = input.keyboard.key('d').down;

		let dir = DIR[`${w ? "w" : ""}${a ? "a" : ""}${s ? "s" : ""}${d ? "d" : ""}`];

		if (dir === null) {
			if (this.player.animation?.currentName !== `idle_${this.facing}`) {
				this.player.animation?.switch(`idle_${this.facing}`, game.TickSystem.frame);				
			}
			return;
		}

		this.facing = WALK_ANIM[dir];
		this.player.rotation.x = dir * Math.PI;

		let animKey = `walk_${WALK_ANIM[dir]}`;

		if (this.player.animation?.currentName !== animKey) {
			this.player.animation?.switch(animKey, game.TickSystem.frame);
		}
		this.player.step();
	}
}