/**
 * The world's land as dots: 7,000 evenly spread points on a sphere (a Fibonacci lattice, worked out
 * here), and one bit per point that says whether it is on land. The whole map is about 1 KB.
 * Made from Natural Earth 1:110m land (public domain); Antarctica is left out.
 */
const N = 7000;
const LAND =
  "AAAABJCQEBICAkLICYk6AAdgZEDMHJEhMfNsZp3Ft732tv/+yt9ffzv/f+XtvL21tf/3Vt7Oylv5Oytj5+Wk3J2VnTNzWmZOyMu5OSE7Z+7kzJyQm3Nzem7Oy825OT03p+b23Jyak3Nzcm5Ozc2pOT0np+bm3Iyek1MzOm5Ozcm4GTUnp2ZEnIye03Mzak5GzagYGTGnJ+ZUnJyYUzNiYk5MyKkYMTGjpuREjJiYUzMyakZOyMgZMTWjJmTUjJiS0RNiakZPyKgJMSWjpuTUnJqSUxNiSk5NyakpMSWnoOTUlJKSU1JiSk5JySgpJSWnpMSUnJKSU1BKSkpJiSgpJQWnpNQUlJICU1JKCkpJoagpJQWmpNRUkJoCQ0JKKkhJoSAoJRWGhFQQkJqKQ0JqCghJoSAgNQWEoFQUEJJCQkBqCAhFISEgNIWEoBQQEIrCQkAKCghFISEgBISEoBQQEIrCQkBKKAgBJaEgJBSFgpRQFALKQkFKKAgFJaEgBBSEgJJQEAJKQkEJKggAJamoABSEgIJQEAAKQlEBKggABamgABQEogJUEAAKQlEBKApEBaggABSEogJUEIgKQEEBKAhERaCoABSAogJUUAgKQEERKCAEBaCoGBSQggJUQAwKSEERKCAGBeCgGBWQggJQQIwKSEERKCAEBaCgEBSQogJQQAgKQEEBOCAEBaCgEBSBggJQQAiKQEERKCIFBaCAEBSFggJQQAgKQEERKAoFBaDIABSBgiJQVAKKQJERKAoFRaCIABSBIiJQFAKKQBERKAJFRKAoABWBIiJQFIqKQBERKgJFRKAoCBWBIiBQBIqIQBEQKgJFQKAIGBGBIiBUBIqAQBEQIgJFQKAIGAGBIiBUBIqAQBEwIgJFQKAIEAGBAiBEBAqAAAEgAgIEQIAAEAABAkAAAAiAAAAgAAIEQAAAEAgBAkAAAAgAAAAgAAAAgAAAEAABAEAgAACAAAAgAAAAgEAAAAAAAEAAAAAAgQAAAAAAgAAAAAAAAEAAAAAAAQAAAAAAgAAAAAACAAAAAAAAAQAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

/** Land points as unit vectors, 3 numbers each: east, north, towards latitude 0 longitude 0. */
export function landPoints(): Float32Array {
  const bits = atob(LAND);
  const out: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    if (!(bits.charCodeAt(i >> 3) & (1 << (i & 7)))) continue;
    const y = 1 - (2 * (i + 0.5)) / N;
    const r = Math.sqrt(1 - y * y);
    const lon = i * golden;
    out.push(r * Math.sin(lon), y, r * Math.cos(lon));
  }
  return new Float32Array(out);
}
