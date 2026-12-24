/** Minimal class-name join for the forked sidebar components. */
export type ClassValue = string | false | null | undefined

export default function clsx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ')
}
