import type * as THREE from "three";
import { BackendCtor } from "../storage/Storage";

export type GameInitOptions = {
  /** 游戏DOM元素id */
  domId?: string;
  /** 画面长宽比 */
  aspect?: number;
  /** 游戏渲染器 */
  renderer?: "webgl" | "webgpu";
  /** Canvas画布 */
  canvas?: HTMLCanvasElement;
  /** 游戏每秒tick次数 */
  tps?: number;
  /** 额外的存储后端 */
  storageBackends?: BackendCtor[]
}

export type GameSceneInitOptions = {
  renderer: "webgl" | "webgpu",
  canvas?: HTMLCanvasElement | void;
  antialias?: boolean;
}

export type GameSceneRendererInitOptions = {
  scene: THREE.Scene, camera: THREE.Camera, useWebGPU: boolean,

  canvas?: HTMLCanvasElement | void;
  antialias?: boolean;
}

export type TickSystemConfig = {
  tps: number;
  
}

