import { type DemoData } from "../data.ts";
import { fmtDay, fmtTime } from "../format.ts";
import { html, type Safe } from "../html.ts";
import { startOfDay } from "../quick-add.ts";
import { inWs } from "../state.ts";

export function calendarView(data: DemoData): Safe {
  const start = startOfDay(new Date());
  const days = Array.from(
    { length: 7 },
    (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
  const events = inWs(data.events);
  return html`<div class="page-head">
      <div>
        <h1 tabindex="-1">Calendar</h1>
        <p class="muted">A sample week. Without a connection, the calendar shows sample events.</p>
      </div>
    </div>
    <section class="card panel connect" aria-labelledby="conn-h">
      <h2 id="conn-h">Connect a calendar</h2>
      <p>
        Owntrix asks Google or Outlook for read-only access and copies only each event's title,
        times and location, from 7 days back to 60 days ahead. Descriptions, guests and attachments
        are never copied. It syncs every 15 minutes.
      </p>
      <div class="row">
        <button class="btn" type="button" data-action="connect-calendar" data-id="Google">
          Connect Google Calendar
        </button>
        <button class="btn" type="button" data-action="connect-calendar" data-id="Outlook">
          Connect Outlook
        </button>
      </div>
    </section>
    <div class="week">
      ${days.map((d) => {
        const list = events
          .filter((e) => startOfDay(e.start).getTime() === d.getTime())
          .sort((a, b) => +a.start - +b.start);
        const id = `day-${d.getDate()}`;
        return html`<section
          class="card day ${d.getTime() === start.getTime() ? "is-today" : ""}"
          aria-labelledby="${id}"
        >
          <h2 id="${id}">${fmtDay.format(d)}</h2>
          ${
            list.length
              ? html`<ul class="agenda">
                  ${list.map(
                    (e) =>
                      html`<li>
                        <time>${fmtTime.format(e.start)}–${fmtTime.format(e.end)}</time
                        ><span>${e.title}<small>${e.location}</small></span>
                      </li>`,
                  )}
                </ul>`
              : html`<p class="muted">Nothing planned.</p>`
          }
        </section>`;
      })}
    </div>`;
}
