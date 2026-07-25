import { System } from '../ecs/System.js';
import type { SystemUpdateContext } from '../core/types.js';
import type { DisplayData } from '../components/DisplayComponent.js';
import { TextureLoader } from '@engine/graphics/TextureLoader.js';
import { Texture } from '@engine/graphics/Texture.js';

export class DisplaySystem extends System {
	constructor() {
		super({
			name: 'DisplaySystem',
			requireComponents: ['th:display'],
			priority: 1,
		});
	}

	override update({ entities }: SystemUpdateContext): void {
		for (const entity of entities) {
			const com = entity.getComponent('th:display');
			if (!com) continue;
			const data = com.data as DisplayData;

			if (!data.needUpdate) continue;

			const { texture: tex, material: mat } = data;
			const oldTex = entity.texture!.id;
			if (tex !== oldTex) {
				entity.texture = TextureLoader.get(tex) as Texture;
			}
			if (mat !== entity.three.material?.type) {
				// TODO
			}
			data.needUpdate = false;
		}
	}
}

System.register('th:system=display_system', DisplaySystem);
