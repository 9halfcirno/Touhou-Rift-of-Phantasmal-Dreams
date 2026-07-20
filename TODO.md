### TODO

> 留空代表暂未完工, "x"代表已放弃, "o"代表已完成, "t"代表非重要功能推迟到以后再完成, "p"代表暂停

- [o] 将引擎与游戏内容解耦

- [o] 完成Setting类
  
  - [o] 实现跨平台数据IO

- [] 重构InputSystem, 以解决由于架构导致的输入不切断bug

  - [o] Keyboard

  - [o] Mouse

  - [p] Pointer

- [o] 实现基于PIXI的GUI渲染 **已由@pixi/layout, @pixi/ui解决**

  - [p] 接管PIXI的事件触发器

- [p] 实现2D贴图动画

- [t] 实现粒子系统

- [t] 实现引擎3D模型格式