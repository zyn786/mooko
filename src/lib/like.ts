/** Escape LIKE/ILIKE wildcards so user search text is matched literally (default `\` escape). */
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`)
