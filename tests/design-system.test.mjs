import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync("src/styles/globals.css", "utf8");
function theme(selector) {
  const start = css.indexOf(selector + " {") + selector.length + 2;
  return Object.fromEntries([...css.slice(start, css.indexOf("}", start)).matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
function luminance(tokens, key) {
  let value = tokens[key];
  for (let i = 0; value?.startsWith("var(") && i < 10; i++) value = tokens[value.slice(6, -1)];
  assert.ok(value, `Missing ${key}`);
  let [h, s, l] = value.replaceAll("%", "").split(/\s+/).map(Number);
  h /= 360; s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const rgb = [0, 8, 4].map((n) => {const k = (n + h * 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));});
  return rgb.map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
}
const pairs = [["sidebar-foreground", "sidebar"], ["sidebar-accent-foreground", "sidebar-accent"], ["sidebar-primary-foreground", "sidebar-primary"], ["foreground", "background"], ["card-foreground", "card"], ["primary-foreground", "primary"], ["secondary-foreground", "secondary"], ["accent-foreground", "accent"], ["muted-foreground", "muted"], ["destructive-foreground", "destructive"], ["surface-inverse-foreground", "surface-inverse"], ...["success", "warning", "error", "info", "neutral"].map((s) => [s, s + "-background"])];
for (const selector of [":root", ".dark"]) test(`${selector} semantic text pairs meet WCAG AA contrast`, () => {
  const tokens = theme(selector);
  for (const [fg, bg] of pairs) {
    const values = [luminance(tokens, fg), luminance(tokens, bg)].sort((a,b) => b-a);
    const ratio = (values[0] + .05) / (values[1] + .05);
    assert.ok(ratio >= 4.5, `${fg}/${bg}: ${ratio.toFixed(2)}`);
  }
});
test("the showcase is explicitly restricted to development", () => {
  const route = readFileSync("src/app/design-system/page.js", "utf8");
  assert.match(route, /process.env.NODE_ENV !== "development"/);
  assert.match(route, /notFound\(\)/);
});

for (const selector of [":root", ".dark"]) test(`${selector} focus, input boundaries and chart marks have non-text contrast`, () => {
  const tokens = theme(selector);
  for (const [fg, bg] of [["ring", "background"], ["sidebar-ring", "sidebar"], ["sidebar-ring", "sidebar-accent"], ["input", "surface-subtle"], ["chart-1", "card"]]) {
    const values = [luminance(tokens, fg), luminance(tokens, bg)].sort((a,b) => b-a);
    assert.ok((values[0] + .05) / (values[1] + .05) >= 3, `${fg}/${bg}`);
  }
});
