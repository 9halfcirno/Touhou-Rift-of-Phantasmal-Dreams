/** 贴图像素与游戏世界单位的换算比例, 全项目仅此一处定义 */
export const PIXELS_PER_UNIT = 16;

/**
 * 2D精灵网格绕x轴的倾斜角(弧度), 负值让精灵顶部朝屏幕内(-z)倒、牌面朝上抬起
 *
 * 相机从斜上方俯视地面, 牌面抬起才能正对镜头, 同时避免精灵嵌进地面。
 * 暂时放在引擎侧, 将来需要按对象调整时应移入VisualSource。
 */
export const SPRITE_TILT_X = -35 * (Math.PI / 180);
