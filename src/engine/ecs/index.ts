/**
 * ECS 框架统一导出
 */

// Component 是 type-only（interface），registerComponent/createComponent 是值
export type { Component } from './Component.js';
export { registerComponent, createComponent } from './Component.js';

export { System } from './System.js';
export { Entity } from './Entity.js';
export { EntityQuery } from './EntityQuery.js';
export { EntityManager } from './EntityManager.js';
export { SystemManager } from './SystemManager.js';
