import { THID } from "@engine/protocol/THID";

/**
 * 组件 —— 纯数据对象
 *
 * 每个组件就是一个 { type, data } 的普通对象。
 * type 用 THID 组件标识（如 "th:hitbox"），
 * data 存放组件全部载荷数据。
 *
 * 组件使用注册的工厂函数创建，不再依赖类继承。
 */
export interface Component<D = unknown> {
  type: string;
  data: D;
}

// ─── 注册表：type → 工厂函数 ────────────────────

const _registry = new Map<string, (data: unknown) => Component>();

/**
 * 注册组件工厂函数
 *
 * @param id      THID 组件标识，如 "th:hitbox"
 *   @param factory  (data: any) => Component
 */
export function registerComponent(
  id: string,
  factory: (data: any) => Component,
): void {
  let thid = THID.parse(id);
  if (thid.type !== null && thid.type !== "component") {
    console.error(`[Component] 注册的组件的 thid 类型必须为 "component" 或自动推断!`);
    return;
  }
  _registry.set(`${thid.namespace}:${thid.id}`, factory);
}

/**
 * 创建组件实例
 *
 * 优先查注册表，若未注册则直接返回 { type, data } 作为 fallback。
 *
 * @param type  组件类型标识
 * @param data  组件数据
 * @returns     组件对象
 */
export function createComponent(type: string, data: unknown): Component {
  const factory = _registry.get(type);
  if (factory) {
    return factory(data);
  }
  console.warn(`[Component] 未注册的组件类型: "${type}"，将使用默认行为`);
  return { type, data };
}
