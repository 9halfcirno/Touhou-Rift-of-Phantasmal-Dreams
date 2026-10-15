import { Game } from "@/engine";
import { GameObject } from "@/engine/world";

export abstract class Controls {

	constructor(...objects: GameObject[]) {

	}

	abstract update(game: Game): void;
}