export type AppError = { code: string; message: string };
export type Result<T> = { ok: true; data: T } | { ok: false; error: AppError };
export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const err = (code: string, message: string): { ok: false; error: AppError } => ({ ok: false, error: { code, message } });
