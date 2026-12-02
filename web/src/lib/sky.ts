/** Sky colours through the working day, top and bottom of the gradient. */
type Stop = [number, string, string];
const SKY: Stop[] = [
  [8.9, "#24305a", "#d9a07c"],
  [10.5, "#3e6aa3", "#a9c9df"],
  [15.5, "#3a64a0", "#b9d0dc"],
  [17.6, "#3b3f78", "#e39a6f"],
  [18.4, "#161a2b", "#2b2f52"],
];
function mix(a: string, b: string, t: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}
export function skyAt(clock: string): [string, string] {
  const [h, m] = clock.split(":").map(Number);
  const t = h + m / 60;
  if (t <= SKY[0][0]) return [SKY[0][1], SKY[0][2]];
  for (let i = 1; i < SKY.length; i++) {
    if (t <= SKY[i][0]) {
      const k = (t - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]);
      return [mix(SKY[i - 1][1], SKY[i][1], k), mix(SKY[i - 1][2], SKY[i][2], k)];
    }
  }
  const last = SKY[SKY.length - 1];
  return [last[1], last[2]];
}
