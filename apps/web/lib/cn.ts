/** 极简 className 合并（避免为骨架期引入 clsx 之外的工具） */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
