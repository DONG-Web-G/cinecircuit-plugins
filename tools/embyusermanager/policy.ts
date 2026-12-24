// Keep the configuration editor and statistics dialog consistent.
export function parseList(raw: string): string[] {
  return [...new Set((raw || '').split(/[,，\r\n]/).map(value => value.trim()).filter(Boolean))]
}
