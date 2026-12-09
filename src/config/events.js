// Events live as JSON files in content/events/ — edit them at /admin (Decap CMS).
// Past vs upcoming is derived from each event's machine-readable `startDate`
// (this closes the old "Planned: auto-archive" note that used to live in site.js).

const modules = import.meta.glob("../../content/events/*.json", { eager: true });

// "2027-06-05" -> "Saturday 5 June 2027" (parsed as local time, so no UTC day-shift)
function humanDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export const allEvents = Object.entries(modules)
  .map(([path, mod]) => {
    const event = mod.default ?? mod;
    const slug = path.split("/").pop().replace(/\.json$/, "");
    return {
      ...event,
      id: event.id ?? slug,
      date: event.date || (event.startDate ? humanDate(event.startDate) : ""),
    };
  })
  .sort((a, b) => (a.startDate ?? "").localeCompare(b.startDate ?? ""));

const today = new Date().toISOString().slice(0, 10);

export const upcomingEvents = allEvents.filter(
  (e) => (e.startDate ?? "9999-12-31") >= today,
);
export const pastEvents = allEvents
  .filter((e) => (e.startDate ?? "9999-12-31") < today)
  .reverse();