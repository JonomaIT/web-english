import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { routes } from "../app/router";
import { StudyProvider } from "../app/study";
import { cards, lessonBySlug } from "../content/content";
import { conceptBySlug, conceptCardIds, concepts } from "../content/grammar";
import { allMistakes, isFrequent } from "../content/mistakes";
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

  it("review: the week's goal in the status line (5 cards make a day), no week section or year graph", async () => {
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
    expect(await screen.findByText("today done · 1/5 days this week")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /days this week/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("list", { name: /This week/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Practice in the last year/ })).not.toBeInTheDocument();
    expect(screen.queryByText(/in a row|streak/i)).not.toBeInTheDocument();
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
    // The main button resumes the day: the 4 cards left, as one short session.
    expect(screen.getByRole("link", { name: "Resume review · 4 left" })).toHaveAttribute(
      "href",
      "/study?count=4",
    );
  });

  it("review: the main button is one short session of 5; the whole queue is a second button", async () => {
    renderAt("/");
    expect(await screen.findByRole("link", { name: "Start review · 5 cards" })).toHaveAttribute(
      "href",
      "/study?count=5",
    );
    expect(screen.getByRole("link", { name: /^Review all · \d+$/ })).toHaveAttribute("href", "/study");
  });

  it("review: once today counts, the main button offers 5 more", async () => {
    const at = new Date().toISOString();
    localStorage.setItem(
      KEY,
      JSON.stringify({
        ...emptyProgress(),
        log: Array.from({ length: 5 }, (_, i) => ({ cardId: `c${i}`, rating: 3, at })),
      }),
    );
    renderAt("/");
    expect(await screen.findByRole("link", { name: "Review 5 more" })).toHaveAttribute(
      "href",
      "/study?count=5",
    );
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

  it("lessons: a story in our own words credits its author, has no PDF and ends with a question", async () => {
    renderAt("/lessons/the-squiggly-career-creating-your-own-path");
    expect(
      await screen.findByRole("heading", { name: "The Squiggly Career – Creating Your Own Path" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Vinayak K Ramachandran/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Read PDF/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Have you ever felt disconnected from a role or project\?/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /study these 8 cards/i })).toBeInTheDocument();
  });

  it("lessons: career ladders studies the three meanings of render, with a credit and a question", async () => {
    renderAt("/lessons/career-ladders-and-the-three-meanings-of-render");
    expect(
      await screen.findByRole("heading", { name: "Career Ladders and the Three Meanings of “Render”" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Vinayak K Ramachandran/)).toBeInTheDocument();
    const focus = screen.getByRole("region", { name: "Word focus: render" });
    expect(within(focus).getByText(/^The heavy rain rendered the roads impassable\./)).toBeInTheDocument();
    expect(within(focus).getByText(/rendered immediate assistance to the injured man/)).toBeInTheDocument();
    expect(
      within(focus).getByText("My computer is taking a long time to render the video."),
    ).toBeInTheDocument();
    expect(screen.getByText(/more like a ladder or a squiggle\?/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /study these 15 cards/i })).toBeInTheDocument();
  });

  it("lessons: the videos have a group of their own", async () => {
    renderAt("/lessons");
    expect(await screen.findByRole("heading", { name: "Videos" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /The best career path isn't always a straight line/ }),
    ).toHaveAttribute("href", "/lessons/the-best-career-path-isnt-always-a-straight-line");
  });

  it("video: the whole transcript; a word or an expression shows its Portuguese; it can be hidden", async () => {
    const user = renderAt("/lessons/the-best-career-path-isnt-always-a-straight-line");
    const transcript = await screen.findByRole("region", { name: "Transcript" });
    // Text queries, not role ones: the transcript has about 2,000 buttons and role queries are slow there.
    expect(within(transcript).getByText("0:13 · Helen Tupper").tagName).toBe("BUTTON");
    expect(transcript.textContent).toContain("It's finally time for us all to step off the ladder");

    await user.click(within(transcript).getAllByText("intimidating", { selector: "button" })[0]!);
    const gloss = screen.getByRole("complementary", { name: "Translation" });
    expect(gloss).toHaveTextContent("intimidador");
    expect(within(gloss).getByRole("link", { name: "Cambridge dictionary" })).toHaveAttribute(
      "href",
      "https://dictionary.cambridge.org/dictionary/english-portuguese/intimidating",
    );

    await user.click(within(transcript).getByText("climb the ladder", { selector: "button" }));
    expect(screen.getByRole("complementary", { name: "Translation" })).toHaveTextContent(
      "subir na carreira, de cargo em cargo",
    );

    await user.click(screen.getByRole("button", { name: /hide transcript/i }));
    expect(screen.getByText(/Transcript hidden/)).toBeInTheDocument();
    expect(screen.getByText("Aprender uns com os outros")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /study these 27 cards/i })).toBeInTheDocument();
  }, 15_000);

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

  it("classes: a fix whose rule I keep breaking has the frequent tag, and its rule", async () => {
    renderAt("/classes/class-2026-11-25");
    await screen.findByRole("navigation", { name: "Sections of this class" });
    const fixes = within(document.getElementById("class-corrections")!).getAllByRole("listitem");
    const fix = (text: string) => fixes.find((li) => li.textContent?.includes(text))!;

    const tryTo = fix("Every day I try to wake up early");
    expect(within(tryTo).getByText(/^Frequente · \d+×$/)).toBeInTheDocument();
    expect(within(tryTo).getByText("to antes do verbo")).toBeInTheDocument();
    // No rule, or a rule broken once: no tag.
    expect(within(fix("I'm setting up my PC")).queryByText(/Frequente/)).not.toBeInTheDocument();
  });

  // Practice sentences of a class: exercises to read, never cards nor confirmed mistakes.
  it.each([
    ["class-2026-12-22", 29],
    ["class-2026-12-24", 34],
  ])(
    "classes: %s shows its %i homework exercises, with no card or mistake from them",
    async (slug, total) => {
      renderAt(`/classes/${slug}`);
      const homework = (await screen.findByRole("heading", { name: "Homework" })).closest("section")!;
      expect(within(homework).getAllByRole("listitem")).toHaveLength(total);
      expect(cards.filter((c) => c.sources.includes(`class:${slug}`))).toEqual([]);
      expect(allMistakes.filter((m) => m.lesson.slug === slug)).toEqual([]);
    },
  );

  it("mistakes: every class's mistakes, frequent first, a filter, a search and a practice mode", async () => {
    const user = renderAt("/mistakes");
    expect(await screen.findByRole("heading", { name: "My mistakes" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mistakes" })).toHaveAttribute("href", "/mistakes");

    const items = () => within(screen.getByRole("list", { name: "Mistakes" })).queryAllByRole("listitem");
    const total = allMistakes.length;
    expect(items()).toHaveLength(total);
    // The ones I keep making come first: a rule I keep breaking, with how many times.
    expect(within(items()[0]!).getByText(/^Frequente · \d+×$/)).toBeInTheDocument();
    expect(within(items()[0]!).getByRole("link", { name: /^Class of/ })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/classes\/class-[\d-]+#class-corrections$/),
    );

    const filter = screen.getByRole("group", { name: "Filter the mistakes" });
    const frequent = allMistakes.filter(isFrequent).length;
    await user.click(within(filter).getByRole("button", { name: `Frequente (${frequent})` }));
    expect(items()).toHaveLength(frequent);
    for (const li of items()) expect(within(li).getByText(/^Frequente · \d+×$/)).toBeInTheDocument();
    await user.click(within(filter).getByRole("button", { name: "pronunciation" }));
    const sounds = allMistakes.filter((m) => m.kind === "pronunciation").length;
    expect(items()).toHaveLength(sounds);
    expect(screen.getByText(`${sounds} of ${total} mistakes`)).toBeInTheDocument();
    await user.click(within(filter).getByRole("button", { name: "All" }));

    await user.type(screen.getByRole("searchbox", { name: "Search the mistakes" }), "inspired");
    expect(screen.getByText("I was inspired by you.")).toBeInTheDocument();
    expect(items().length).toBeLessThan(total);

    await user.click(screen.getByRole("button", { name: /hide the fixes/i }));
    expect(screen.queryByText("I was inspired by you.")).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /say it better, then reveal/i })[0]!);
    expect(screen.getByText("I was inspired by you.")).toBeInTheDocument();
  });

  it("grammar: Preply's concepts weakest first, each with its band, mastery and mistakes", async () => {
    renderAt("/grammar");
    expect(await screen.findByRole("heading", { name: "Grammar to practise" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Grammar" })).toHaveAttribute("href", "/grammar");
    const rows = within(screen.getByRole("list", { name: "Grammar concepts" })).getAllByRole("link");
    expect(rows).toHaveLength(concepts.length);
    const weakest = concepts[0]!;
    expect(rows[0]).toHaveAttribute("href", `/grammar/${weakest.slug}`);
    expect(rows[0]).toHaveTextContent(`${weakest.mastery}%`);
    expect(screen.getByRole("link", { name: `Practise ${weakest.name.toLowerCase()}` })).toHaveAttribute(
      "href",
      `/grammar/${weakest.slug}`,
    );
    const reported = rows.find((r) => r.textContent?.startsWith("Reported speech"))!;
    expect(reported).toHaveTextContent("Needs practice · 10 mistakes");
  });

  it("grammar: a concept shows its rule, hides each fix until asked and reviews its cards", async () => {
    const user = renderAt("/grammar/first-conditional");
    expect(await screen.findByRole("heading", { name: "First conditional" })).toBeInTheDocument();
    expect(screen.getByText("19% mastered on Preply")).toBeInTheDocument();
    expect(screen.getByText("If it rains, we'll stay at home.")).toBeInTheDocument();
    const fix = "When Christmas Day arrives, they can open our gift.";
    expect(screen.queryByText(fix)).not.toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /say it better, then reveal/i })[0]!);
    expect(screen.getByText(fix)).toBeInTheDocument();
    const count = conceptCardIds(conceptBySlug.get("first-conditional")!).length;
    expect(count).toBe(3); // its site card and the two written for it
    expect(screen.getByRole("link", { name: `Review ${count} cards` })).toHaveAttribute(
      "href",
      "/study?concept=first-conditional",
    );
  });

  it("grammar: the practice comes before the cards, also for the keyboard", async () => {
    const user = renderAt("/grammar/first-conditional");
    const rule = await screen.findByRole("heading", { name: "The rule" });
    const fixes = screen.getAllByRole("button", { name: /say it better, then reveal/i });
    const review = screen.getByRole("link", { name: "Review 3 cards" });
    const follows = (a: HTMLElement, b: HTMLElement) =>
      Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(rule, fixes[0]!)).toBe(true);
    expect(follows(fixes.at(-1)!, review)).toBe(true);
    // Tab goes from the last fix to the cards; a reveal keeps the focus on its button.
    fixes.at(-1)!.focus();
    await user.keyboard("{Enter}");
    expect(fixes.at(-1)).toHaveFocus();
    expect(fixes.at(-1)).toHaveAttribute("aria-expanded", "true");
    await user.tab();
    expect(review).toHaveFocus();
  });

  it("grammar: a concept with no recent mistake goes straight to its cards", async () => {
    renderAt("/grammar/second-conditional");
    expect(await screen.findByText(/no recent mistake of mine on Preply: go straight/i)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Fix my mistakes" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review 2 cards" })).toHaveAttribute(
      "href",
      "/study?concept=second-conditional",
    );
  });

  // No concept is without cards today, so these two are made up.
  it.each([
    {
      mistakes: [{ date: "2026-01-02", said: "He go.", better: "He goes.", why: "" }],
      says: /has no cards yet/,
    },
    { mistakes: [], says: /and no cards yet/ },
  ])("grammar: a concept without cards offers no review ($mistakes.length mistakes)", async (given) => {
    conceptBySlug.set("made-up", { slug: "made-up", name: "Made up", mastery: 10, mistakes: given.mistakes });
    try {
      renderAt("/grammar/made-up");
      expect(await screen.findByText(given.says)).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /^Review \d/ })).not.toBeInTheDocument();
      expect(screen.getByRole("link", { name: "All concepts" })).toHaveAttribute("href", "/grammar");
    } finally {
      conceptBySlug.delete("made-up");
    }
  });

  it("grammar: a concept's review shows only its cards", async () => {
    const user = renderAt("/study?concept=second-conditional");
    expect(
      await screen.findByText("Second conditional", { selector: ".study__meta span" }),
    ).toBeInTheDocument();
    const ids = conceptCardIds(conceptBySlug.get("second-conditional")!);
    const ptOf = (id: string) => cards.find((c) => c.id === id)!.pt;
    for (const id of ids) {
      expect(screen.getByText(ptOf(id))).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: /show answer/i }));
      await user.click(screen.getByRole("button", { name: /^easy/i }));
    }
    expect(await screen.findByRole("heading", { name: /caught up/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to second conditional" })).toHaveAttribute(
      "href",
      "/grammar/second-conditional",
    );
  });

  it("grammar: an unknown concept says so", async () => {
    renderAt("/grammar/nope");
    expect(await screen.findByRole("heading", { name: "Concept not found" })).toBeInTheDocument();
  });

  it("mistakes: in practice, the keyboard reveals a fix and keeps its place in the list", async () => {
    const user = renderAt("/mistakes");
    await user.type(await screen.findByRole("searchbox", { name: "Search the mistakes" }), "inspired");
    const practice = screen.getByRole("button", { name: /hide the fixes/i });
    practice.focus();
    await user.keyboard("{Enter}");
    expect(screen.queryByText("I was inspired by you.")).not.toBeInTheDocument();

    const item = within(screen.getByRole("list", { name: "Mistakes" })).getAllByRole("listitem")[0]!;
    const reveal = within(item).getByRole("button", { name: /say it better, then reveal/i });
    expect(reveal).toHaveAttribute("aria-expanded", "false");
    reveal.focus();
    await user.keyboard("{Enter}");

    // The fix shows, the focus stays on the same button, and Tab goes on to the next thing in this item.
    expect(screen.getByText("I was inspired by you.")).toBeVisible();
    expect(reveal).toHaveFocus();
    expect(reveal).toHaveAttribute("aria-expanded", "true");
    expect(reveal).toHaveAccessibleName(/hide the fix/i);
    await user.tab();
    expect(within(item).getByRole("link", { name: /^Class of/ })).toHaveFocus();

    await user.keyboard("{Shift>}{Tab}{/Shift}{Enter}");
    expect(reveal).toHaveFocus();
    expect(screen.queryByText("I was inspired by you.")).not.toBeInTheDocument();
  });

  it("review: a way to my mistakes, with how many there are", async () => {
    renderAt("/");
    expect(await screen.findByRole("link", { name: `My mistakes · ${allMistakes.length}` })).toHaveAttribute(
      "href",
      "/mistakes",
    );
  });
});
