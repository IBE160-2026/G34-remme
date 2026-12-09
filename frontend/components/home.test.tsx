import {
  act,
  fireEvent,
  getDefaultNormalizer,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import { Home } from "@/components/home";
import {
  ANALYSE,
  ANALYSING,
  BACK_TO_INPUT,
  CV_KEPT,
  DEMO_BANNER_LINK_TEXT,
  BACKEND_UNAVAILABLE,
  DEMO_BANNER_TEXT,
  DEMO_MARGIN_LINE,
  EDIT_CV_OR_AD,
  EXAMPLE_BADGE,
  EDIT,
  FIELD_LABEL_ANNONSE,
  FIELD_LABEL_CV,
  FOOTER_TEXT,
  formatCharCount,
  formatScore,
  GOOD_MATCH_NO,
  GOOD_MATCH_QUESTION,
  GOOD_MATCH_YES,
  INTRO_HEADLINE,
  NEW_AD,
  NEXT_ANNONSE,
  ONE_PER_ANALYSIS,
  OUTCOME_MESSAGES,
  PRINCIPLES,
  README_URL,
  STEP_ANALYSER,
  STEP_ANNONSE,
  STEP_CV,
  STEPPER_LABEL,
  USE_EXAMPLE,
  formatStepPrefix,
} from "@/lib/messages";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Matches exactly, so the no-break space is verified too. */
const EXACT = { normalizer: getDefaultNormalizer({ collapseWhitespace: false }) };

const EXAMPLE = { cv: "Eksempel-CV", annonse: "Eksempelannonse" };

function stubFetch(status: () => Promise<Response>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/status") return status();
    if (url === "/api/example") return jsonResponse(EXAMPLE);
    return jsonResponse({}, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  window.sessionStorage.clear();
});

describe("Home status fetch and banner", () => {
  it("shows the banner with the README link when demo is true", async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ demo: true, max_chars: 15000 }));
    render(<Home />);

    expect(await screen.findByText(DEMO_BANNER_TEXT)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: DEMO_BANNER_LINK_TEXT });
    expect(link).toHaveAttribute("href", README_URL);
    expect(fetchMock).toHaveBeenCalledWith("/api/status", { cache: "no-store" });
    expect(fetchMock.mock.calls.filter(([url]) => url === "/api/status")).toHaveLength(1);
  });

  it("shows no banner when demo is false", async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ demo: false, max_chars: 15000 }));
    render(<Home />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await settle();
    expect(screen.queryByText(DEMO_BANNER_TEXT)).not.toBeInTheDocument();
  });

  it("shows no banner and keeps the limit unknown when the fetch is rejected", async () => {
    const fetchMock = stubFetch(async () => {
      throw new TypeError("network down");
    });
    render(<Home />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await settle();
    expect(screen.queryByText(DEMO_BANNER_TEXT)).not.toBeInTheDocument();
    expect(
      screen.getByText(formatCharCount(0, null), {
        normalizer: getDefaultNormalizer({ collapseWhitespace: false }),
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: ANALYSE })).toBeDisabled();
    // «Analyser» cannot be enabled without the limit: the page says why, in the live region.
    const message = screen.getByText(BACKEND_UNAVAILABLE);
    expect(message.closest('[aria-live="polite"]')).not.toBeNull();
  });

  it("shows no «Fant ikke backenden» message when the status fetch succeeds", async () => {
    stubFetch(async () => jsonResponse({ demo: false, max_chars: 15000 }));
    render(<Home />);
    await settle();
    expect(screen.queryByText(BACKEND_UNAVAILABLE)).not.toBeInTheDocument();
  });

  it("shows no banner on a non-200 response", async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ detail: "boom" }, 500));
    render(<Home />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await settle();
    expect(screen.queryByText(DEMO_BANNER_TEXT)).not.toBeInTheDocument();
    expect(
      screen.getByText(formatCharCount(0, null), {
        normalizer: getDefaultNormalizer({ collapseWhitespace: false }),
      }),
    ).toBeInTheDocument();
  });
});

describe("Home layout", () => {
  it("renders the intro, the wizard on step 1 and the footer", async () => {
    stubFetch(async () => jsonResponse({ demo: false, max_chars: 15000 }));
    render(<Home />);

    expect(screen.getByRole("heading", { level: 1, name: INTRO_HEADLINE })).toBeInTheDocument();
    for (const principle of PRINCIPLES) {
      expect(screen.getByText(principle.title)).toBeInTheDocument();
      expect(screen.getByText(principle.description)).toBeInTheDocument();
    }
    const stepper = screen.getByRole("list", { name: STEPPER_LABEL });
    expect(stepper).toBeInTheDocument();
    for (const label of [STEP_CV, STEP_ANNONSE, STEP_ANALYSER]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
    expect(
      await screen.findByText(formatCharCount(0, 15000), {
        normalizer: getDefaultNormalizer({ collapseWhitespace: false }),
      }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(FIELD_LABEL_CV)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: NEXT_ANNONSE })).toBeDisabled();
    expect(screen.getByRole("button", { name: ANALYSE })).toBeDisabled();
    expect(screen.getByText(ONE_PER_ANALYSIS)).toBeInTheDocument();
    expect(screen.getByText(FOOTER_TEXT)).toBeInTheDocument();
  });

  it("orders focusable elements banner link, «Bruk eksempel», stepper, field, buttons in demo mode", async () => {
    window.sessionStorage.setItem(
      "cvjobb:fields",
      JSON.stringify({ v: 1, cv: "Min CV", annonse: "" }),
    );
    stubFetch(async () => jsonResponse({ demo: true, max_chars: 15000 }));
    const { container } = render(<Home />);
    await screen.findByText(DEMO_BANNER_TEXT);

    const focusable = Array.from(
      container.querySelectorAll<HTMLElement>("a[href], button, textarea, [tabindex]"),
    ).filter((el) => !(el as HTMLButtonElement).disabled && el.tabIndex >= 0);
    expect(focusable.every((el) => el.tabIndex === 0)).toBe(true);

    const names = focusable.map((el) =>
      el.tagName === "TEXTAREA" ? "textarea" : (el.textContent ?? "").replace(/\s+/g, " ").trim(),
    );
    expect(names[0]).toBe(DEMO_BANNER_LINK_TEXT);
    expect(names[1]).toBe(USE_EXAMPLE);
    // Step 1 is done, so the stepper button for «CV» comes before the open field.
    const cvStep = `${formatStepPrefix(1)}${STEP_CV}`;
    expect(names.indexOf(cvStep)).toBeGreaterThan(1);
    expect(names.indexOf(cvStep)).toBeLessThan(names.indexOf("textarea"));
    // The upcoming «Analyser» step in the stepper is not focusable; the only «Analyser» stop is
    // the button after the field (disabled here, so not in the list).
    expect(names.filter((name) => name.endsWith(STEP_ANALYSER))).toHaveLength(0);
  });
});

function result(score: number, showGoodMatch = false) {
  return {
    match_score: score,
    potential_score: null,
    show_good_match: showGoodMatch,
    points_achieved: 4,
    points_max: 8,
    requirements: [],
    counts: {
      met: { must: 1, should: 0, total: 1 },
      partial: { must: 0, should: 0, total: 0 },
      missing: { must: 1, should: 1, total: 2 },
      downgraded: 0,
    },
  };
}

/** Stubs status and a scripted queue of `/api/analyze` responses. */
function stubAnalyze(...responses: (() => Promise<Response>)[]) {
  const queue = [...responses];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    void init;
    const url = String(input);
    if (url === "/api/status") return jsonResponse({ demo: false, max_chars: 15000 });
    if (url === "/api/analyze") {
      const next = queue.shift();
      if (!next) throw new Error("unexpected analyze call");
      return next();
    }
    return jsonResponse({}, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function analyzeCalls(fetchMock: ReturnType<typeof stubAnalyze>) {
  return fetchMock.mock.calls.filter(([url]) => url === "/api/analyze");
}

function storeFields() {
  window.sessionStorage.setItem(
    "cvjobb:fields",
    JSON.stringify({ v: 1, cv: "Min CV", annonse: "Min annonse" }),
  );
}

async function analyseButtonReady() {
  const button = await screen.findByRole("button", { name: ANALYSE });
  await waitFor(() => expect(button).toBeEnabled());
  return button;
}

const never = () => new Promise<Response>(() => {});

const CONSOLE_METHODS = ["log", "info", "warn", "error", "debug"] as const;

describe("Home result layout", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("passes demo mode to the overview and lays out the three margins", async () => {
    storeFields();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === "/api/status") return jsonResponse({ demo: true, max_chars: 15000 });
        if (url === "/api/example") return jsonResponse(EXAMPLE);
        if (url === "/api/analyze") return jsonResponse({ outcome: "result", result: result(59) });
        return jsonResponse({}, 404);
      }),
    );
    const { container } = render(<Home />);
    await screen.findByText(DEMO_BANNER_TEXT);
    fireEvent.click(await analyseButtonReady());

    await screen.findByText(formatScore(59), EXACT);
    expect(screen.getByText(DEMO_MARGIN_LINE)).toBeInTheDocument();
    expect(screen.getByText(EXAMPLE_BADGE)).toBeInTheDocument();
    const main = container.querySelector("main")!;
    expect(main.className).toContain(
      "min-[1280px]:grid-cols-[var(--spacing-margin-left-width)_var(--spacing-reading-column)_var(--spacing-margin-right-width)]",
    );
    expect(main).toHaveClass("gap-column-gap", "px-5", "min-[1440px]:px-page-margin");
    expect(main.children).toHaveLength(3);
  });
});

describe("Home analysis", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("shows «Analyserer …» with everything disabled and sends exactly one request", async () => {
    storeFields();
    const fetchMock = stubAnalyze(never);
    const { container } = render(<Home />);
    fireEvent.click(await analyseButtonReady());

    const busy = await screen.findByRole("button", { name: ANALYSING });
    expect(busy).toBeDisabled();
    for (const edit of screen.getAllByRole("button", { name: EDIT })) expect(edit).toBeDisabled();
    const stepper = screen.getByRole("list", { name: STEPPER_LABEL });
    for (const done of within(stepper).getAllByRole("button")) expect(done).toBeDisabled();
    expect(screen.getByText("Min CV")).toBeInTheDocument();
    expect(screen.getByText("Min annonse")).toBeInTheDocument();
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(ANALYSING);

    fireEvent.click(busy);
    fireEvent.keyDown(busy, { key: "Enter" });
    fireEvent.click(busy);
    await settle();
    expect(analyzeCalls(fetchMock)).toHaveLength(1);

    const [, init] = analyzeCalls(fetchMock)[0];
    expect(init?.method).toBe("POST");
    expect(init?.headers).toEqual({ "Content-Type": "application/json" });
    expect(JSON.parse(String(init?.body))).toEqual({ cv: "Min CV", annonse: "Min annonse" });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it("shows the score, sets #oversikt and keeps the result out of storage and the console", async () => {
    storeFields();
    const spies = CONSOLE_METHODS.map((method) => vi.spyOn(console, method));
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    stubAnalyze(async () => jsonResponse({ outcome: "result", result: result(59) }));
    render(<Home />);
    fireEvent.click(await analyseButtonReady());

    const score = await screen.findByText(formatScore(59), EXACT);
    expect(score.tagName).toBe("H1");
    expect(score.closest('[aria-live="polite"]')).not.toBeNull();
    expect(score).toHaveFocus();
    expect(window.location.hash).toBe("#oversikt");
    expect(screen.queryByLabelText(FIELD_LABEL_CV)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: ANALYSE })).not.toBeInTheDocument();
    expect(screen.getByText(FOOTER_TEXT)).toBeInTheDocument();

    for (const storage of [window.sessionStorage, window.localStorage]) {
      for (let i = 0; i < storage.length; i++) {
        const value = storage.getItem(storage.key(i) ?? "") ?? "";
        expect(value).not.toContain("match_score");
        expect(value).not.toContain("59");
      }
    }
    for (const [, value] of setItem.mock.calls) expect(value).not.toContain("59");
    expect(window.location.href).not.toContain("59");
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it.each([
    ["no_requirements", { outcome: "no_requirements" }, 200],
    ["demo_requires_key", { outcome: "demo_requires_key" }, 200],
    ["text_too_long", { outcome: "text_too_long" }, 200],
    ["analysis_failed", { outcome: "analysis_failed" }, 200],
    ["empty_input", { outcome: "empty_input" }, 200],
    ["422", { detail: [] }, 422],
    ["500", { detail: "boom" }, 500],
    ["unknown outcome", { outcome: "surprise" }, 200],
    ["empty object", {}, 200],
    ["malformed result", { outcome: "result", result: { match_score: "59" } }, 200],
    [
      "result without counts.met",
      {
        outcome: "result",
        result: { ...result(59), counts: { ...result(59).counts, met: undefined } },
      },
      200,
    ],
    [
      "requirement without status",
      {
        outcome: "result",
        result: {
          ...result(59),
          requirements: [{ text: "Python", type: "must", downgraded: false, rejected_quote: null }],
        },
      },
      200,
    ],
  ])("shows the message for %s and keeps the input", async (name, body, status) => {
    storeFields();
    stubAnalyze(async () => jsonResponse(body, status));
    const { container } = render(<Home />);
    fireEvent.click(await analyseButtonReady());

    const text =
      name in OUTCOME_MESSAGES
        ? OUTCOME_MESSAGES[name as keyof typeof OUTCOME_MESSAGES]
        : OUTCOME_MESSAGES.analysis_failed;
    const message = await screen.findByText(text, { selector: "p.text-lede" });

    expect(container.querySelector('[aria-live="polite"]')).toContainElement(message);
    const analyse = screen.getByRole("button", { name: ANALYSE });
    expect(
      message.compareDocumentPosition(analyse) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(analyse).toBeEnabled();
    expect(screen.getByText("Min CV")).toBeInTheDocument();
    expect(screen.getByText("Min annonse")).toBeInTheDocument();
    expect(screen.queryByText(/Du er på/)).not.toBeInTheDocument();
    expect(window.location.hash).toBe("");
  });

  it.each([
    ["a rejected fetch", new TypeError("network down")],
    ["a timeout abort", new DOMException("The operation timed out.", "TimeoutError")],
  ])("shows the failure message on %s", async (_name, error) => {
    storeFields();
    stubAnalyze(async () => {
      throw error;
    });
    render(<Home />);
    fireEvent.click(await analyseButtonReady());

    expect(await screen.findByText(OUTCOME_MESSAGES.analysis_failed)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: ANALYSE })).toBeEnabled();
    expect(screen.getByText("Min CV")).toBeInTheDocument();
    expect(screen.getByText("Min annonse")).toBeInTheDocument();
    expect(screen.queryByText(/Du er på/)).not.toBeInTheDocument();
  });

  it("sends one request when «Analyser» is clicked twice before the page re-renders", async () => {
    storeFields();
    const fetchMock = stubAnalyze(never);
    render(<Home />);
    const analyse = await analyseButtonReady();

    // Inside one act() React renders only after both clicks, so the button is still enabled for
    // the second one: only the in-flight guard in Home stops the second request.
    act(() => {
      analyse.click();
      expect(analyse).toBeEnabled();
      analyse.click();
    });
    await settle();
    expect(analyzeCalls(fetchMock)).toHaveLength(1);
  });

  it("clears an earlier message when a new analysis starts", async () => {
    storeFields();
    stubAnalyze(async () => jsonResponse({ outcome: "no_requirements" }), never);
    render(<Home />);
    fireEvent.click(await analyseButtonReady());
    await screen.findByText(OUTCOME_MESSAGES.no_requirements);

    fireEvent.click(screen.getByRole("button", { name: ANALYSE }));
    await screen.findByRole("button", { name: ANALYSING });
    expect(screen.queryByText(OUTCOME_MESSAGES.no_requirements)).not.toBeInTheDocument();
  });

  it("moves focus to the step-3 block when the analysis ends in a message", async () => {
    storeFields();
    stubAnalyze(async () => jsonResponse({ outcome: "no_requirements" }));
    render(<Home />);
    const analyse = await analyseButtonReady();
    analyse.focus();
    fireEvent.click(analyse);

    const message = await screen.findByText(OUTCOME_MESSAGES.no_requirements);
    // The focused block follows the message and holds «Analyser».
    await waitFor(() => expect(document.activeElement).toContainElement(analyse));
    expect(document.activeElement).toHaveAttribute("tabindex", "-1");
    expect(
      message.compareDocumentPosition(document.activeElement as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("clears the message as soon as a field is edited", async () => {
    storeFields();
    stubAnalyze(async () => jsonResponse({ outcome: "no_requirements" }));
    render(<Home />);
    fireEvent.click(await analyseButtonReady());
    await screen.findByText(OUTCOME_MESSAGES.no_requirements);

    // Opening a step is not an edit: the message stays.
    fireEvent.click(
      within(screen.getByRole("list", { name: STEPPER_LABEL })).getByRole("button", {
        name: `${formatStepPrefix(2)}${STEP_ANNONSE}`,
      }),
    );
    expect(screen.getByText(OUTCOME_MESSAGES.no_requirements)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(FIELD_LABEL_ANNONSE), {
      target: { value: "Min annonse, med krav" },
    });
    expect(screen.queryByText(OUTCOME_MESSAGES.no_requirements)).not.toBeInTheDocument();
    expect(screen.getByLabelText(FIELD_LABEL_ANNONSE)).toHaveValue("Min annonse, med krav");
  });

  it("goes back, clears the hash and shows only the new score after re-analysis", async () => {
    storeFields();
    const fetchMock = stubAnalyze(
      async () => jsonResponse({ outcome: "result", result: result(59) }),
      async () => jsonResponse({ outcome: "result", result: result(91) }),
    );
    render(<Home />);
    fireEvent.click(await analyseButtonReady());
    await screen.findByText(formatScore(59), EXACT);

    fireEvent.click(screen.getByRole("button", { name: BACK_TO_INPUT }));
    expect(window.location.hash).toBe("");
    expect(screen.queryByText(formatScore(59), EXACT)).not.toBeInTheDocument();
    // Step 1 is open with the CV restored and focused; the annonse row stays collapsed.
    const cv = await screen.findByLabelText(FIELD_LABEL_CV);
    expect(cv).toHaveValue("Min CV");
    expect(cv).toHaveFocus();
    expect(screen.getByText("Min annonse")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /annonse/ })).not.toBeInTheDocument();

    // Step 3 stays reachable, so the stepper has an «Analyser» button too; use the step-3 one.
    const stepper = screen.getByRole("list", { name: STEPPER_LABEL });
    const analyse = screen
      .getAllByRole("button", { name: ANALYSE })
      .filter((button) => !stepper.contains(button));
    expect(analyse).toHaveLength(1);
    expect(analyse[0]).toBeEnabled();
    fireEvent.click(analyse[0]);
    expect(await screen.findByText(formatScore(91), EXACT)).toBeInTheDocument();
    expect(screen.queryByText(formatScore(59), EXACT)).not.toBeInTheDocument();
    expect(screen.getAllByText(/Du er på/)).toHaveLength(1);
    expect(window.location.hash).toBe("#oversikt");
    expect(analyzeCalls(fetchMock)).toHaveLength(2);
  });

  it("steps to «Dette mangler» and goes back from the closing with the hash cleared", async () => {
    storeFields();
    stubAnalyze(async () => jsonResponse({ outcome: "result", result: result(59) }));
    render(<Home />);
    fireEvent.click(await analyseButtonReady());
    await screen.findByText(formatScore(59), EXACT);

    fireEvent.click(screen.getAllByRole("link", { name: /^Dette mangler/ })[0]);
    const heading = await screen.findByRole("heading", { level: 1, name: "Dette mangler." });
    await waitFor(() => expect(heading).toHaveFocus());
    expect(window.location.hash).toBe("#mangler");

    fireEvent.click(screen.getByRole("button", { name: EDIT_CV_OR_AD }));
    expect(window.location.hash).toBe("");
    const cv = await screen.findByLabelText(FIELD_LABEL_CV);
    expect(cv).toHaveValue("Min CV");
    expect(screen.getByText("Min annonse")).toBeInTheDocument();
  });

  it("clears a stale #oversikt hash on mount and shows the stored fields", async () => {
    window.history.replaceState(null, "", "/#oversikt");
    expect(window.location.hash).toBe("#oversikt");
    storeFields();
    stubAnalyze();
    render(<Home />);

    await waitFor(() => expect(window.location.hash).toBe(""));
    expect(screen.getByText("Min CV")).toBeInTheDocument();
    expect(screen.getByText("Min annonse")).toBeInTheDocument();
    await analyseButtonReady();
  });
});

describe("Home good match and new ad", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/");
  });

  function stepThreeAnalyse() {
    const stepper = screen.getByRole("list", { name: STEPPER_LABEL });
    const buttons = screen
      .getAllByRole("button", { name: ANALYSE })
      .filter((button) => !stepper.contains(button));
    expect(buttons).toHaveLength(1);
    return buttons[0];
  }

  it("goes from «Ja» to «Analyser ny annonse» to step 2 with the CV kept and the ad cleared", async () => {
    storeFields();
    const fetchMock = stubAnalyze(
      async () => jsonResponse({ outcome: "result", result: result(92, true) }),
      async () => jsonResponse({ outcome: "result", result: result(70) }),
    );
    render(<Home />);
    fireEvent.click(await analyseButtonReady());
    await screen.findByRole("heading", { level: 2, name: GOOD_MATCH_QUESTION });

    fireEvent.click(screen.getByRole("button", { name: GOOD_MATCH_YES }));
    const newAd = screen.getByRole("button", { name: NEW_AD });
    expect(newAd).toHaveFocus();
    fireEvent.click(newAd);

    expect(window.location.hash).toBe("");
    expect(screen.queryByText(formatScore(92), EXACT)).not.toBeInTheDocument();
    expect(JSON.parse(window.sessionStorage.getItem("cvjobb:fields")!)).toEqual({
      v: 1,
      cv: "Min CV",
      annonse: "",
    });
    const annonse = await screen.findByLabelText(FIELD_LABEL_ANNONSE);
    expect(annonse).toHaveValue("");
    await waitFor(() => expect(annonse).toHaveFocus());
    expect(screen.queryByLabelText(FIELD_LABEL_CV)).not.toBeInTheDocument();
    expect(screen.getByText("Min CV")).toBeInTheDocument();
    expect(screen.getByText(CV_KEPT)).toBeInTheDocument();
    await waitFor(() => expect(stepThreeAnalyse()).toBeDisabled());

    fireEvent.change(annonse, { target: { value: "Ny annonse" } });
    expect(stepThreeAnalyse()).toBeEnabled();
    fireEvent.click(stepThreeAnalyse());
    await screen.findByText(formatScore(70), EXACT);
    expect(analyzeCalls(fetchMock)).toHaveLength(2);
    const body = JSON.parse(String(analyzeCalls(fetchMock)[1][1]?.body));
    expect(body).toMatchObject({ cv: "Min CV", annonse: "Ny annonse" });
    expect(screen.queryByText(CV_KEPT)).not.toBeInTheDocument();
  });

  it("asks again on the next good result after «Nei» and «Endre CV eller annonse»", async () => {
    storeFields();
    stubAnalyze(
      async () => jsonResponse({ outcome: "result", result: result(92, true) }),
      async () => jsonResponse({ outcome: "result", result: result(93, true) }),
    );
    render(<Home />);
    fireEvent.click(await analyseButtonReady());
    await screen.findByRole("heading", { level: 2, name: GOOD_MATCH_QUESTION });

    fireEvent.click(screen.getByRole("button", { name: GOOD_MATCH_NO }));
    expect(
      screen.queryByRole("heading", { level: 2, name: GOOD_MATCH_QUESTION }),
    ).not.toBeInTheDocument();
    expect(window.location.hash).toBe("#oversikt");

    fireEvent.click(screen.getByRole("button", { name: BACK_TO_INPUT }));
    await screen.findByLabelText(FIELD_LABEL_CV);
    expect(screen.queryByText(CV_KEPT)).not.toBeInTheDocument();
    fireEvent.click(stepThreeAnalyse());
    await screen.findByText(formatScore(93), EXACT);
    expect(screen.getByRole("heading", { level: 2, name: GOOD_MATCH_QUESTION })).toBeVisible();
  });

  it("shows no question for a result without the flag", async () => {
    storeFields();
    stubAnalyze(async () => jsonResponse({ outcome: "result", result: result(95) }));
    render(<Home />);
    fireEvent.click(await analyseButtonReady());
    await screen.findByText(formatScore(95), EXACT);
    expect(
      screen.queryByRole("heading", { level: 2, name: GOOD_MATCH_QUESTION }),
    ).not.toBeInTheDocument();
  });
});
