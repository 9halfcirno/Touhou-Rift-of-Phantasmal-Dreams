### TODO

> 留空代表暂未完工, "x"代表已放弃, "o"代表已完成, "t"代表非重要功能推迟到以后再完成, "p"代表暂停

> 每个已完成的TODO都会在下下次更新TODO时删掉

- [] 将引擎与游戏内容解耦

  - [] 查找剩余耦合代码

  - [] 更正早期代码问题

- [o] 重构InputSystem, 以解决由于架构导致的输入不切断bug

  - [o] Keyboard

  - [o] Mouse

- [] 实现基于PIXI的GUI渲染 **已由@pixi/layout, @pixi/ui解决**

  - [p] 接管PIXI的事件触发器

- [p] 实现2D贴图动画

- [t] 实现粒子系统

- [t] 实现引擎3D模型格式

### 优化

> 内存管理与泄漏修复

- [ ] **P0: `GameMap.destroy()` 不调用 `entity.die()`** — 地图切换时只调用 `removeEntity` 跳过 `dispose()` 链，导致实体的 Three.js 材质/纹理/几何体泄漏 GPU 内存

- [ ] **P0: `BroadcastTarget` 无 `off()`/`removeListener()`** — 通过 `before()`/`after()`/`handle()` 注册的回调无可逆操作，非 `once` 监听器永久累积

- [ ] **P0: `Setting.onChange()` 无取消注册** — 如 `GameScene` 注册的 `display.resolution` 回调持有 `this` 闭包，`GameScene` 被销毁后该回调仍存活导致对象无法 GC

- [ ] **P1: `Game.afterTick()`/`afterRender()` 无取消注册** — 回调数组无限增长，如 `GameScene.$debug()` 注册的 `afterRender` 回调持有关闭包

- [ ] **P1: `GameScene.$debug()` 的 F1 键盘监听器永不移除** — 注册在 `InputStack.bottom` 层，闭包捕获 `this`(GameScene)，无清理路径

- [ ] **P1: `UIStack.push()` 注释了 `InputStack.push(layer.input)` 但 `remove()` 仍尝试移除** — 逻辑不一致，InputLayer 处于无人管理的游离状态

- [ ] **P2: `TextureLoader.cache` 无淘汰策略** — 所有加载的纹理永久驻留，无引用计数或 LRU 淘汰，动态加载大量纹理时内存无限增长

- [ ] **P2: `InputLayer.mouse.onButton()`/`onWheel()` 无取消注册** — 与 `Keyboard.offKey()` 不对等，回调只增不减

- [ ] **P2: ECS 静态注册表无清理入口** — `Component._registry` / `System._registry` / `EntityManager.entityDefinitions` 在页面生命期内持续增长

- [ ] **P3: `Storage extends EventTarget` 无 `destroy()`** — 作为基类没有清理入口

- [ ] **P3: `CollisionSystem` 每帧分配大量临时对象** — `[...entities]`、`buildShape()` 每帧创建新对象，高实体数下增加 GC 压力