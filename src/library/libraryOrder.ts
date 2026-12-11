/** Library cards use release dates, independently of calculator selection order. */
export function newestFirst<T extends { publishDate: string | null }>(entries: readonly T[]): T[] {
  const releaseTime = (date: string | null) => {
    const time = date ? Date.parse(date.replace(' ', 'T')) : NaN;
    return Number.isFinite(time) ? time : -Infinity;
  };
  return [...entries].sort((a, b) => {
    const left = releaseTime(a.publishDate);
    const right = releaseTime(b.publishDate);
    return right > left ? 1 : right < left ? -1 : 0;
  });
}
