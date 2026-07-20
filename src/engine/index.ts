/**
 * 桶导出
 *
 * 命名空间 "th" 保留为游戏主命名空间。
 */
// --- 前置库 -----------------------------------
import '@pixi/layout';
import '@pixi/layout/devtools'

// 初始化Neu
if (window.Neutralino !== undefined) {
  window.Neutralino.init();
}


// ─── 核心引擎 ───────────────────────────────────
export { Game } from './core/Game.js';
export { GameScene } from './core/GameScene.js';
export { Config } from './configs/Config.js';
export { TickSystem } from './core/TickSystem.js';
export { RenderSystem } from './core/RenderSystem.js';
export { Setting } from "./core/Setting.ts";

// ─── 类型 ───────────────────────────────────────
export type {
  ParsedTHID,
  ComponentType,
  ComponentTypeMap,
  EntityDefinition,
  GameMapDefinition,
  SplicingBlock,
  RuntimeConfig,
  SystemUpdateContext,
  CollisionResult,
  CollisionShape,
} from './core/types.js';
export type {
  HitboxData,
  HitboxCircle,
  HitboxBox,
} from './components/HitboxComponent.js';
export type { HealthData } from '../game/components/HealthyComponent.js';

// ─── 资源 ───────────────────────────────────────
export { THID } from './protocol/THID.js';
export { Texture } from './graphics/Texture.js';
export { TextureLoader } from './graphics/TextureLoader.js';

// --- 存储 ---------------------------------------
export { Storage } from "./storage/index.ts";

// ─── 工具 ───────────────────────────────────────
export { uuid } from './utils/uuid.ts';

// ─── 数学 ───────────────────────────────────────
export { Position, Vector2, Vector3 } from './math/Position.js';
export { SAT } from './math/SAT.js';
export type { SATResult, Shape } from './math/SAT.js';

// ─── 管理器 ─────────────────────────────────────
export { THREEManager } from './managers/THREEManager.js';

// ─── 游戏对象 ─────────────────────────────────
export { GameObject, GameObject2D, GameCamera } from './objects/index.js';

// --- UI相关 ---------------------------------
export {
  UILayer,
  UIStack,
 } from "./ui/index.js"

// ─── ECS 框架 ─────────────────────────────────
export {
  Component,
  System,
  Entity,
  EntityQuery,
  EntityManager,
  SystemManager,
} from './ecs/index.js';

// ─── 组件 ───────────────────────────────────────
export {
  HealthyComponent,
  SpeedComponent,
  FamilyComponent,
  PlayerControlsComponent,
  BulletComponent,
} from '../game/components/index.js';
export {
  HitboxComponent,
  MaxLifeTimeComponent,
  DisplayComponent,
} from './components/index.js';

// ─── 系统 ───────────────────────────────────────
export {
  MovementSystem,
  MaxLifeTimeSystem,
  CollisionSystem,
  DisplaySystem,
} from './systems/index.js';
export {
  BulletMovementSystem,
  HealthySystem,
  PlayerControlsSystem,
} from '../game/systems/index.js';

// ─── 地图 ───────────────────────────────────────
export { GameMap } from './map/index.js';
export { GameSplicingMap } from '../game/map/GameSplicingMap.js';

// ─── 输入 ───────────────────────────────────────
export {
  KeyboardInput,
  MouseInput,
  PointerInput,
  InputLayer,
  KeyBindManager
} from './input/index.js';

// ─── 副作用注册 ──────────────────────────────
import './components/index.js';
import './systems/index.js';
