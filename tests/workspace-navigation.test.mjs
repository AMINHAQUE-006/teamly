import test from "node:test";
import assert from "node:assert/strict";
import { parseCookie } from "next/dist/compiled/@edge-runtime/cookies/index.js";
import { navigationFor } from "../src/lib/rbac.mjs";
import { SIDEBAR_COOKIE_NAME, sidebarDefaultOpen } from "../src/lib/sidebar-state.js";
import {
  isActiveRoute,
  matchNavigationLabel,
  workspaceNavigation,
} from "../src/components/teamly/navigation/navigation-config.js";

for (const role of ["admin", "manager", "employee"]) {
  test(`workspace navigation exposes exactly the authorized pages for ${role}`, () => {
    const user = { role };
    const { groups, items, profile } = workspaceNavigation(user);

    assert.deepEqual(items.map(({ href }) => href.slice(1)).sort(),
      navigationFor(user).map(([route]) => route).sort());
    assert.ok(groups.every((group) => group.items.every(({ href }) => href !== "/profile")));
    assert.equal(profile.href, "/profile");
    assert.equal(items.some(({ href }) => href === "/intelligence"), role === "admin" || role === "manager");
    assert.equal(items.find(({ href }) => href === "/calendar").label, "Team Calendar");

    if (role === "admin") assert.ok(items.some(({ href }) => href === "/settings"));
    if (role === "manager") {
      assert.equal(items.find(({ href }) => href === "/employees").label, "Employee Directory");
    }
    if (role === "employee") {
      assert.equal(items.find(({ href }) => href === "/balances").label, "My Balances");
    }
  });
}

test("navigation omits groups without authorized routes", () => {
  const { groups, profile } = workspaceNavigation({ role: "employee", active: false });
  assert.deepEqual(groups.map(({ label }) => label), ["Workspace", "Preferences"]);
  assert.equal(profile, undefined);
});

test("route matching handles exact paths and nested segments", () => {
  assert.equal(isActiveRoute("/leave", "/leave"), true);
  assert.equal(isActiveRoute("/leave/history/2026", "/leave"), true);
  assert.equal(isActiveRoute("/leave-balances", "/leave"), false);
  assert.equal(isActiveRoute("/my/leave", "/leave"), false);
  assert.equal(isActiveRoute(null, "/leave"), false);
});

test("the workspace restores a saved desktop sidebar preference", () => {
  const getDefault = (cookie) =>
    sidebarDefaultOpen(parseCookie(cookie).get(SIDEBAR_COOKIE_NAME));
  assert.equal(getDefault("theme=dark; sidebar:state=false"), false);
  assert.equal(getDefault("sidebar:state=true"), true);
  assert.equal(getDefault("sidebar:state=unknown"), true);
  assert.equal(getDefault("theme=dark"), true);
});

test("navigation search matches displayed labels within the authorized items", () => {
  const search = (role, query) =>
    workspaceNavigation({ role }).items
      .filter(({ label }) => matchNavigationLabel(label, query))
      .map(({ href }) => href);

  assert.deepEqual(search("manager", "  directory EMP "), ["/employees"]);
  assert.deepEqual(search("employee", "my bal"), ["/balances"]);
  assert.deepEqual(search("employee", "leav bal"), []);
  assert.deepEqual(search("manager", "settings"), []);
  assert.deepEqual(search("admin", "settings"), ["/settings"]);
  assert.deepEqual(search("employee", "team cal"), ["/calendar"]);
  assert.deepEqual(search("employee", "profile"), ["/profile"]);
  assert.deepEqual(search("employee", "   "), workspaceNavigation({ role: "employee" }).items.map(({ href }) => href));
});
