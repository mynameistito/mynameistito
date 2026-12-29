const compactNumberFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** Shortens a token count, such as `62.7B`.
 * @param value - The token count.
 * @returns The compact label.
 */
export const compactTokens = (value: number): string =>
  compactNumberFormat.format(value);
