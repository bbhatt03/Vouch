export type TextItem = { page: number; str: string; x: number; y: number; w: number; h: number; fontSize: number }; // PDF user-space, origin bottom-left
export type PageInfo = { page: number; width: number; height: number };
export type RedactionBox = { page: number; x: number; y: number; w: number; h: number; reason: RedactionReason };
export type RedactionReason = 'email' | 'phone' | 'url' | 'linkedin' | 'github' | 'address' | 'name' | 'manual';
