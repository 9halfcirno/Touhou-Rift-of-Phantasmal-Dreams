import { AudioFormat } from "./types";

/** 扩展名 → 编码格式 */
const EXT_FORMATS: Record<string, AudioFormat> = {
	mp3: "mp3",
	ogg: "ogg",
	oga: "ogg",
	opus: "opus",
	wav: "wav",
	m4a: "m4a",
	aac: "aac",
	webm: "webm",
	flac: "flac"
};

/**
 * 从资源路径推断编码
 *
 * 后端自己能嗅探格式, 这里是在源头把关: 认不出扩展名的src多半不是音频。
 */
export function guessAudioFormat(src: string): AudioFormat | undefined {
	const clean = src.split('?')[0].split('#')[0];
	const dot = clean.lastIndexOf('.');
	if (dot < 0) return undefined;
	return EXT_FORMATS[clean.slice(dot + 1).toLowerCase()];
}
