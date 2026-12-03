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

  it("review: the streak, with a square for each day of the last year", async () => {
    const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...emptyProgress(),
        log: [
          { cardId: "a", rating: 3, at: at(1) },
          { cardId: "b", rating: 3, at: at(2) },
        ],
      }),
    );
    renderAt("/");
    expect(await screen.findByRole("heading", { name: "Practice every day" })).toBeInTheDocument();
    expect(screen.getByText("practice today to keep your 2 days in a row")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /Practice in the last year: 2 days/ })).toBeInTheDocument();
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
