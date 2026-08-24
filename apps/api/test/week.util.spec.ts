import {
  currentWeekStart,
  localDateOnly,
  weekDates,
  weekEndOf,
  weekStartOf,
} from "../src/disciple-evaluations/week.util";

describe("weekStartOf", () => {
  it("renvoie la même date pour un lundi", () => {
    expect(weekStartOf("2026-08-24")).toBe("2026-08-24"); // lundi
  });

  it("remonte au lundi précédent pour un jour en milieu de semaine", () => {
    expect(weekStartOf("2026-08-27")).toBe("2026-08-24"); // jeudi
  });

  it("remonte au lundi précédent pour un dimanche (cas limite dimanche-first)", () => {
    expect(weekStartOf("2026-08-30")).toBe("2026-08-24"); // dimanche
  });

  it("traverse correctement une frontière de mois", () => {
    expect(weekStartOf("2026-09-01")).toBe("2026-08-31"); // mardi 1er septembre
  });
});

describe("weekEndOf", () => {
  it("renvoie le dimanche, 6 jours après le lundi", () => {
    expect(weekEndOf("2026-08-24")).toBe("2026-08-30");
  });
});

describe("weekDates", () => {
  it("renvoie les 7 dates lundi → dimanche dans l'ordre", () => {
    expect(weekDates("2026-08-24")).toEqual([
      "2026-08-24",
      "2026-08-25",
      "2026-08-26",
      "2026-08-27",
      "2026-08-28",
      "2026-08-29",
      "2026-08-30",
    ]);
  });
});

describe("localDateOnly", () => {
  it("formate en AAAA-MM-JJ dans le fuseau donné", () => {
    // 2026-08-24T23:30:00Z est déjà le 25 à Paris (UTC+2 en été).
    const date = new Date("2026-08-24T23:30:00Z");
    expect(localDateOnly(date, "Europe/Paris")).toBe("2026-08-25");
    expect(localDateOnly(date, "UTC")).toBe("2026-08-24");
  });
});

describe("currentWeekStart", () => {
  it("combine localDateOnly et weekStartOf", () => {
    const date = new Date("2026-08-24T23:30:00Z"); // lundi UTC, mardi à Paris
    expect(currentWeekStart(date, "UTC")).toBe("2026-08-24");
    expect(currentWeekStart(date, "Europe/Paris")).toBe("2026-08-24"); // mardi -> même lundi
  });
});
