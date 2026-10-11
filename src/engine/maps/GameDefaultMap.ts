import { GameMap } from "./GameMap";

export class GameDefaultMap extends GameMap {
	constructor(x: number = 20, y: number = 20) {
		super();
		this.decor = { ground: { width: x, height: y } };
	}
}
