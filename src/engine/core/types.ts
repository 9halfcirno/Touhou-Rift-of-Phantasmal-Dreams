import { BackendCtor } from "../storage/Storage";

export type GameInitOptions = {
  /** 游戏DOM元素id */
  domId?: string;
  /** 画面长宽比 */
  aspect?: number;
  /** 游戏渲染器 */
  renderer?: "webgl" | "webgpu";
  /** 游戏每秒tick次数 */
  tps?: number;
  /** 额外的存储后端 */
  storageBackends?: BackendCtor[]
}

export type GameSceneInitOptions = {
  renderer: "webgl" | "webgpu"
}

export type TickSystemConfig = {
  tps: number;
  
}

