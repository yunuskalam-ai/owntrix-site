import { describe, expect, it } from "vitest";
import { Safe, escape, html } from "../../src/demo/html.ts";

describe("html", () => {
  it("escapes every interpolated value", () => {
    const typed = `<img src=x onerror="alert(1)">'&`;
    expect(html`<p>${typed}</p>`.value).toBe(
      "<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&#39;&amp;</p>",
    );
  });

  it("escapes values inside attributes", () => {
    expect(html`<input value="${'" autofocus onfocus="x'}" />`.value).not.toContain('" autofocus');
  });

  it("keeps Safe fragments and nested templates as markup", () => {
    const inner = html`<b>${"<i>"}</b>`;
    expect(html`<p>${inner}${new Safe("<br>")}</p>`.value).toBe("<p><b>&lt;i&gt;</b><br></p>");
  });

  it("joins arrays and drops empty values", () => {
    expect(html`${["a", "<", null, undefined, false, 0]}`.value).toBe("a&lt;0");
  });

  it("escape leaves plain text alone", () => {
    expect(escape("Sam's notes")).toBe("Sam&#39;s notes");
    expect(escape("plain")).toBe("plain");
  });
});
