import { describe, expect, it } from "vitest";
import {
  ACCOUNTS,
  bucketOf,
  inPeriod,
  makeData,
  secretKinds,
  type Task,
} from "../../src/demo/data.ts";

// Friday 1 January 2027, 09:00 local time.
const now = new Date(2027, 0, 1, 9, 0);
const data = makeData(ACCOUNTS[0]!, now);

describe("sample data", () => {
  it("names the workspaces after the account", () => {
    expect(data.workspaces.map((w) => w.name)).toEqual(["Sam's Personal", "Sam's Work"]);
    expect(makeData(ACCOUNTS[1]!, now).workspaces[0]!.name).toBe("Lee's Personal");
  });

  it("gives every item a unique id", () => {
    const ids = [
      ...data.tasks,
      ...data.notes,
      ...data.events,
      ...data.meetings,
      ...data.meetings.flatMap((m) => m.actions),
      ...data.vault,
      ...data.todos,
      ...data.history,
      ...data.sessions,
      ...data.passkeys,
    ].map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("puts every note in a folder of its own workspace, or none", () => {
    for (const n of data.notes) {
      if (n.folder) expect(data.folders.find((f) => f.id === n.folder)?.ws).toBe(n.ws);
    }
  });

  it("links tasks only to meetings of the same workspace", () => {
    for (const t of data.tasks.filter((x) => x.meeting)) {
      expect(data.meetings.find((m) => m.id === t.meeting)?.ws).toBe(t.ws);
    }
  });

  it("gives both workspaces tasks, notes, events and meetings", () => {
    for (const ws of ["personal", "work"] as const) {
      for (const list of [data.tasks, data.notes, data.events, data.meetings]) {
        expect(list.some((x) => x.ws === ws)).toBe(true);
      }
    }
  });

  it("keeps a reason on every completed or on-hold task, as the product asks for one", () => {
    for (const t of data.tasks.filter((x) => x.status === "Completed" || x.status === "On hold")) {
      expect(t.reason).toBeTruthy();
    }
  });

  it("has only one revealable secret, and it is in the Vault", () => {
    expect(data.vault.filter((v) => v.secret).map((v) => v.kind)).toEqual(["secret"]);
  });

  it("has five guardians, as recovery needs three of five", () => {
    expect(data.guardians).toHaveLength(5);
  });

  it("is dated relative to today, so the demo never looks stale", () => {
    const later = makeData(ACCOUNTS[0]!, new Date(2027, 5, 1, 9, 0));
    expect(later.events[0]!.start.getMonth()).toBe(5);
  });
});

describe("bucketOf", () => {
  const task = (due: Date | null, status: Task["status"] = "New") => ({ due, status });

  it("groups by due day, as the product's list does", () => {
    expect(bucketOf(task(new Date(2026, 11, 31)), now)).toBe("Overdue");
    expect(bucketOf(task(new Date(2027, 0, 1, 23, 59)), now)).toBe("Today");
    expect(bucketOf(task(new Date(2027, 0, 2)), now)).toBe("Upcoming");
    expect(bucketOf(task(null), now)).toBe("No due date");
  });

  it("puts a completed task under Done, whatever its date", () => {
    expect(bucketOf(task(new Date(2026, 11, 1), "Completed"), now)).toBe("Done");
  });
});

describe("inPeriod", () => {
  // 1 January 2027 is a Friday; the week runs Monday 28 December to Sunday 3 January.
  it("keeps everything for Any time, even no date", () => {
    expect(inPeriod(null, "any", now)).toBe(true);
  });

  it("drops tasks with no date from every other period", () => {
    expect(inPeriod(null, "today", now)).toBe(false);
  });

  it("uses weeks that start on Monday", () => {
    expect(inPeriod(new Date(2026, 11, 28), "this-week", now)).toBe(true);
    expect(inPeriod(new Date(2027, 0, 3, 23, 0), "this-week", now)).toBe(true);
    expect(inPeriod(new Date(2027, 0, 4), "this-week", now)).toBe(false);
    expect(inPeriod(new Date(2027, 0, 4), "next-week", now)).toBe(true);
    expect(inPeriod(new Date(2026, 11, 27), "last-week", now)).toBe(true);
  });

  it("uses calendar months", () => {
    expect(inPeriod(new Date(2027, 0, 31), "this-month", now)).toBe(true);
    expect(inPeriod(new Date(2027, 1, 1), "next-month", now)).toBe(true);
    expect(inPeriod(new Date(2026, 11, 15), "last-month", now)).toBe(true);
    expect(inPeriod(new Date(2026, 11, 15), "this-month", now)).toBe(false);
  });
});

describe("secretKinds", () => {
  it("spots passwords, PINs, keys and card numbers", () => {
    expect(secretKinds("Bank password: hunter22")).toEqual(["a password"]);
    expect(secretKinds("door code 4719")).toEqual(["a PIN or code"]);
    expect(secretKinds("api key: abc123")).toEqual(["a key or token"]);
    expect(secretKinds("card 4111 1111 1111 1111")).toEqual(["a card number"]);
  });

  it("leaves ordinary notes alone", () => {
    expect(secretKinds("Call Alex tomorrow 4pm about the password reset email")).toEqual([]);
    expect(secretKinds("Meeting at 10:30 in room 4")).toEqual([]);
  });
});
