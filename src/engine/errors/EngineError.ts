export class EngineError extends Error {
	constructor(cls: string, message: string) {
		super(`[Engine ${cls}] ${message}`);
	}
}