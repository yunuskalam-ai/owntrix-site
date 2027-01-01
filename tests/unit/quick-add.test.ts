import { describe, expect, it } from "vitest";
import { parseTask } from "../../src/demo/quick-add.ts";

// Friday 1 January 2027, 09:00 local time.
const now = new Date(2027, 0, 1, 9, 0);

describe("parseTask", () => {
  it("reads the product's example: tomorrow at 16:00", () => {
    const t = parseTask("Call Alex tomorrow 4pm", now);
    expect(t.title).toBe("Call Alex");
    expect(t.due).toEqual(new Date(2027, 0, 2, 16, 0));
    expect(t.hasTime).toBe(true);
  });

  it("reads today without a time as a day only", () => {
    const t = parseTask("Book the dentist today", now);
    expect(t).toEqual({ title: "Book the dentist", due: new Date(2027, 0, 1), hasTime: false });
  });

  it("reads a weekday as the next one, never today", () => {
    expect(parseTask("Gym monday", now).due).toEqual(new Date(2027, 0, 4));
    expect(parseTask("Report on friday", now).due).toEqual(new Date(2027, 0, 8));
  });

  it("reads 24-hour and am/pm times", () => {
    expect(parseTask("Stand-up at 09:30 tomorrow", now).due).toEqual(new Date(2027, 0, 2, 9, 30));
    expect(parseTask("Lunch 12pm today", now).due).toEqual(new Date(2027, 0, 1, 12, 0));
    expect(parseTask("Train 12am tomorrow", now).due).toEqual(new Date(2027, 0, 2, 0, 0));
  });

  it("moves a time alone that has passed to tomorrow", () => {
    expect(parseTask("Call the bank 8am", now).due).toEqual(new Date(2027, 0, 2, 8, 0));
    expect(parseTask("Call the bank 10am", now).due).toEqual(new Date(2027, 0, 1, 10, 0));
  });

  it("leaves text with no date alone", () => {
    expect(parseTask("  Update   the wiki ", now)).toEqual({
      title: "Update the wiki",
      due: null,
      hasTime: false,
    });
  });

  it("refuses an impossible am/pm time and keeps the words", () => {
    const t = parseTask("Meet 13pm", now);
    expect(t.due).toBeNull();
    expect(t.title).toBe("Meet 13pm");
  });

  it("keeps the input as the title when only a date was typed", () => {
    expect(parseTask("tomorrow", now).title).toBe("tomorrow");
  });
});
