export type GameInitOptions = {
  /** 游戏DOM元素id */
  domId?: string;
  /** 画面长宽比 */
  aspect?: number;
  /** 游戏渲染器 */
  renderer?: "webgl" | "webgpu";
  /** 游戏每秒tick次数 */
  tps?: number;
}

export type GameSceneInitOptions = {
  renderer: "webgl" | "webgpu"
}

export type TickSystemConfig = {
  tps: number;
  
}

