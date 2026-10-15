import { SettingValue } from "@/engine/core/Setting";

/** 本游戏的设置默认值, 引擎不内置任何设置项 */
export const defaultSetting: Record<string, SettingValue> = {
	"display.resolution": 0.7,

	"window.aspect": 16 / 9,
	"window.full_screen": false
}
