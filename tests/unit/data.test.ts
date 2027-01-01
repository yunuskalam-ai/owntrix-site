import { describe, expect, it } from "vitest";
import { ACCOUNTS, bucketOf, makeData, type Task } from "../../src/demo/data.ts";

const now = new Date(2027, 0, 1, 9, 0);
const data = makeData(ACCOUNTS[0]!, now);

describe("sample data", () => {
  it("names the workspaces after the account", () => {
    expect(data.workspaces.map((w) => w.name)).toEqual(["Sam's Personal", "Sam's Work"]);
    expect(makeData(ACCOUNTS[1]!, now).workspaces[0]!.name).toBe("Lee's Personal");
  });

  it("gives every item a unique id", () => {
    const ids = [...data.tasks, ...data.notes, ...data.events, ...data.vault].map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("puts every note in a folder of its own workspace, or none", () => {
    for (const n of data.notes) {
      if (n.folder) expect(data.folders.find((f) => f.id === n.folder)?.ws).toBe(n.ws);
    }
  });

  it("gives both workspaces tasks, notes and events", () => {
    for (const ws of ["personal", "work"] as const) {
      expect(data.tasks.some((t) => t.ws === ws)).toBe(true);
      expect(data.notes.some((n) => n.ws === ws)).toBe(true);
      expect(data.events.some((e) => e.ws === ws)).toBe(true);
    }
  });

  it("has only one revealable secret, and it is in the Vault", () => {
    expect(data.vault.filter((v) => v.secret).map((v) => v.kind)).toEqual(["secret"]);
  });

  it("is dated relative to today, so the demo never looks stale", () => {
    const later = makeData(ACCOUNTS[0]!, new Date(2027, 5, 1, 9, 0));
    expect(later.events[0]!.start.getMonth()).toBe(5);
  });
});

describe("bucketOf", () => {
  const task = (due: Date | null, status: Task["status"] = "New"): Task => ({
    id: 1,
    ws: "personal",
    title: "t",
    due,
    hasTime: false,
    status,
    priority: "Normal",
  });

  it("groups by due day", () => {
    expect(bucketOf(task(new Date(2026, 11, 31)), now)).toBe("Overdue");
    expect(bucketOf(task(new Date(2027, 0, 1, 23, 59)), now)).toBe("Today");
    expect(bucketOf(task(new Date(2027, 0, 2)), now)).toBe("Tomorrow");
    expect(bucketOf(task(new Date(2027, 0, 7)), now)).toBe("This week");
    expect(bucketOf(task(new Date(2027, 0, 8)), now)).toBe("Later");
    expect(bucketOf(task(null), now)).toBe("No date");
  });

  it("puts a completed task under Completed, whatever its date", () => {
    expect(bucketOf(task(new Date(2026, 11, 1), "Completed"), now)).toBe("Completed");
  });
});
