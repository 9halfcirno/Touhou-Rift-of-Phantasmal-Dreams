import { SettingValue } from "@engine/core/Setting";

const defaultSetting/* : Record<string, SettingValue> */= {
	"display.resolution": 0.7,

	"window.aspect": "window", //16 / 9,
	"window.full_screen": false
} as const

export { defaultSetting }