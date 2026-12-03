import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { routes } from "../app/router";
import { StudyProvider } from "../app/study";
import { cards, lessonBySlug } from "../content/content";
import { emptyProgress, KEY } from "../progress/store";

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <StudyProvider>
      <RouterProvider router={router} />
    </StudyProvider>,
  );
  return userEvent.setup();
}

describe("pages", () => {
  it("review: today's cards only; settings and the sign-in are on their own page", async () => {
    renderAt("/");
    expect(await screen.findByRole("link", { name: /start review/i })).toBeInTheDocument();
    expect(screen.queryByLabelText("New cards per day")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
  });

  it("review: the week's goal first (5 cards make a day), the streak as a bonus, the year's graph", async () => {
    const now = Date.now();
    const answers = (n: number, at: string) =>
      Array.from({ length: n }, (_, i) => ({ cardId: `c${i}`, rating: 3, at }));
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...emptyProgress(),
        // 5 cards today count the day; 4 yesterday do not.
        log: [
          ...answers(4, new Date(now - 86_400_000).toISOString()),
          ...answers(5, new Date(now).toISOString()),
        ],
      }),
    );
    renderAt("/");
    expect(await screen.findByRole("heading", { name: "1/5 days this week" })).toBeInTheDocument();
    expect(screen.getByText("today done · 1/5 days this week")).toBeInTheDocument();
    expect(screen.getByText(/4 days to go/)).toBeInTheDocument();
    expect(screen.getByText(/in a row/).textContent).toMatch(/^Bonus: 1 day in a row · longest 1 day/);
    expect(
      screen.getByRole("img", { name: /Practice in the last year: 1 day with 5 cards/ }),
    ).toBeInTheDocument();
  });

  it("review: today short of 5 cards shows how many are left", async () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...emptyProgress(),
        log: [{ cardId: "a", rating: 3, at: new Date().toISOString() }],
      }),
    );
    renderAt("/");
    expect(await screen.findByText("1/5 cards today · 0/5 days this week")).toBeInTheDocument();
  });

  it("settings: the pace, the sign-in and the backup", async () => {
    renderAt("/settings");
    expect(await screen.findByLabelText("New cards per day")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export progress" })).toBeInTheDocument();
  });

  it("review: the grades are explained once the answer shows", async () => {
    const user = renderAt("/study");
    await user.click(await screen.findByRole("button", { name: /show answer/i }));
    expect(screen.getByText(/Again: missed it, back soon/)).toBeInTheDocument();
  });

  it("cards: no card ids, no file names, a search", async () => {
    renderAt("/cards");
    expect(await screen.findByRole("searchbox", { name: "Search cards" })).toBeInTheDocument();
    expect(screen.queryByText(new RegExp(cards[0]!.id))).not.toBeInTheDocument();
    expect(screen.queryByText(/audio-todo\.csv/)).not.toBeInTheDocument();
    if (!cards.some((c) => c.audio))
      expect(screen.queryByRole("button", { name: "Recording pending" })).not.toBeInTheDocument();
  });

  it("lessons: no link to exercises that no longer hold the story's expressions", async () => {
    renderAt("/lessons/the-decision-that-changed-everything");
    expect(await screen.findByRole("button", { name: "Reveal all" })).toBeInTheDocument();
    expect(screen.queryByText(/Its expressions/)).not.toBeInTheDocument();
  });

  it("lessons: a story with nothing but reading says so", async () => {
    renderAt("/lessons/the-last-train-home");
    expect(await screen.findByText(/Reading only:/)).toBeInTheDocument();
  });

  it("classes: a menu to each part, and each practice button names what it hides", async () => {
    const slug = "class-2026-11-25";
    expect(lessonBySlug.get(slug)?.mistakes?.[0]?.better).toBe("I was inspired by you.");
    renderAt(`/classes/${slug}`);
    const menu = await screen.findByRole("navigation", { name: "Sections of this class" });
    const links = within(menu).getAllByRole("link");
    expect(links.map((a) => a.textContent)).toEqual([
      "Corrections",
      "Reading",
      "Pronunciation",
      "Tips",
      "Cards",
    ]);
    expect(links[0]).toHaveAttribute("href", "#class-corrections");
    expect(screen.getByRole("button", { name: /hide the corrections/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /hide the reading fixes/i })).toBeInTheDocument();
  });
});
