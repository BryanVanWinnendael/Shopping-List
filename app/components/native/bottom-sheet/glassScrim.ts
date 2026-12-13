// At the smaller detents a sheet is native liquid glass. On its own it lets the
// screen behind show through too much to read text, so a translucent layer of
// the sheet color (about 55%) is painted over the glass. It keeps the blur but
// gives text a calm, theme-colored surface. Expects a 6-digit hex color.
export const glassScrim = (color: string) => `${color}8C`
