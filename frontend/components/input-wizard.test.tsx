import {
  act,
  fireEvent,
  getDefaultNormalizer,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import { InputWizard } from "@/components/input-wizard";
import {
  ANALYSE,
  ANALYSING,
  CV_KEPT,
  EDIT,
  EXAMPLE_BADGE,
  FIELD_LABEL_ANNONSE,
  FIELD_LABEL_CV,
  NEXT_ANALYSER,
  NEXT_ANNONSE,
  PRIVACY_NOTICE,
  STEP_ANALYSER,
  STEP_ANNONSE,
  STEP_CV,
  STEPPER_LABEL,
  TEXT_TOO_LONG,
  UPCOMING_ANNONSE,
  USE_EXAMPLE,
  formatCharCount,
  formatStepPrefix,
} from "@/lib/messages";
import { STORAGE_KEY } from "@/lib/storage";

const MAX = 15000; // fixture value; the real limit comes from /api/status

/** Matches the counter exactly, so the no-break space is verified too. */
const EXACT = { normalizer: getDefaultNormalizer({ collapseWhitespace: false }) };

const EXAMPLE = {
  cv: "Yvonne Berg\nBachelor i IT\nExcel",
  annonse: "Trainee – økonomi og analyse\nKrav: Excel",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function stubFetch(example: () => Promise<Response> = async () => jsonResponse(EXAMPLE)) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    if (String(input) === "/api/example") return example();
    return jsonResponse({}, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function store(cv: string, annonse: string) {
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, cv, annonse }));
}

function stored() {
  return JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "null");
}

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

/** The «Analyser» button of step 3 (the stepper may also have an «Analyser» button). */
function analyseButton() {
  const buttons = screen
    .getAllByRole("button", { name: ANALYSE })
    .filter((element) => !stepper().contains(element));
  expect(buttons).toHaveLength(1);
  return buttons[0];
}

function stepper() {
  return screen.getByRole("list", { name: STEPPER_LABEL });
}

function renderWizard(props: Partial<React.ComponentProps<typeof InputWizard>> = {}) {
  return render(<InputWizard demo={false} maxChars={MAX} {...props} />);
}

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe("empty start", () => {
  it("opens step 1 with «Neste: Annonse» and «Analyser» disabled", () => {
    stubFetch();
    renderWizard();

    expect(screen.getByLabelText(FIELD_LABEL_CV)).toHaveValue("");
    expect(screen.queryByLabelText(FIELD_LABEL_ANNONSE)).not.toBeInTheDocument();
    expect(button(NEXT_ANNONSE)).toBeDisabled();
    expect(analyseButton()).toBeDisabled();
    expect(within(stepper()).getByText(STEP_CV).closest("[aria-current]")).toHaveAttribute(
      "aria-current",
      "step",
    );
    // Upcoming steps are plain text, not buttons.
    expect(within(stepper()).queryAllByRole("button")).toHaveLength(0);
  });

  it("keeps «Neste: Annonse» disabled for a whitespace-only CV", () => {
    stubFetch();
    renderWizard();
    type(FIELD_LABEL_CV, "   \n");
    expect(button(NEXT_ANNONSE)).toBeDisabled();
  });

  it("has no maxLength on the textarea", () => {
    stubFetch();
    renderWizard();
    expect(screen.getByLabelText(FIELD_LABEL_CV)).not.toHaveAttribute("maxlength");
  });
});

describe("stepping through", () => {
  it("collapses step 1 on «Neste: Annonse» and reopens it with «Endre» or the stepper", () => {
    stubFetch();
    renderWizard();

    type(FIELD_LABEL_CV, "\n  Yvonne Berg\nBachelor i IT");
    fireEvent.click(button(NEXT_ANNONSE));

    // Step 2 is open and focused.
    const annonse = screen.getByLabelText(FIELD_LABEL_ANNONSE);
    expect(annonse).toHaveFocus();
    expect(screen.queryByRole("textbox", { name: FIELD_LABEL_CV })).not.toBeInTheDocument();

    // Step 1 is a collapsed row: label, first non-empty line, counter, «Endre».
    expect(screen.getByText(FIELD_LABEL_CV)).toBeInTheDocument();
    expect(screen.getByText("Yvonne Berg")).toBeInTheDocument();
    expect(screen.getByText(formatCharCount(28, MAX), EXACT)).toBeInTheDocument();

    // Stepper: «CV» is a button, «Annonse» is current, «Analyser» is not a button.
    const steps = within(stepper());
    expect(
      steps.getByRole("button", { name: `${formatStepPrefix(1)}${STEP_CV}` }),
    ).toBeInTheDocument();
    expect(steps.getByText(STEP_ANNONSE).closest("[aria-current]")).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(
      steps.queryByRole("button", { name: `${formatStepPrefix(3)}${STEP_ANALYSER}` }),
    ).not.toBeInTheDocument();

    // «Endre» reopens step 1 with the text intact.
    fireEvent.click(button(EDIT));
    const cv = screen.getByLabelText(FIELD_LABEL_CV);
    expect(cv).toHaveValue("\n  Yvonne Berg\nBachelor i IT");
    expect(cv).toHaveFocus();

    // The reached step 2 can be opened again from the stepper.
    fireEvent.click(
      within(stepper()).getByRole("button", { name: `${formatStepPrefix(2)}${STEP_ANNONSE}` }),
    );
    expect(screen.getByLabelText(FIELD_LABEL_ANNONSE)).toHaveFocus();

    // And the done step 1 from the stepper.
    fireEvent.click(
      within(stepper()).getByRole("button", { name: `${formatStepPrefix(1)}${STEP_CV}` }),
    );
    expect(screen.getByLabelText(FIELD_LABEL_CV)).toHaveFocus();
  });

  it("makes the steps after a cleared field upcoming again until it is filled", () => {
    stubFetch();
    store("Min CV", "Min annonse");
    renderWizard();
    const steps = () => within(stepper());
    const stepButton = (step: 1 | 2 | 3, name: string) =>
      steps().queryByRole("button", { name: `${formatStepPrefix(step)}${name}` });

    // Both fields filled: step 3 is open, steps 1 and 2 are reachable.
    fireEvent.click(stepButton(1, STEP_CV) as HTMLElement);
    type(FIELD_LABEL_CV, "");

    // The CV is blank: «Annonse» and «Analyser» are upcoming, with no «Endre» to leave step 1.
    expect(stepButton(2, STEP_ANNONSE)).not.toBeInTheDocument();
    expect(stepButton(3, STEP_ANALYSER)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: EDIT })).not.toBeInTheDocument();
    expect(analyseButton()).toBeDisabled();
    // The ad is kept, so the hint asking for one is not shown.
    expect(stored()).toEqual({ v: 1, cv: "", annonse: "Min annonse" });
    expect(screen.queryByText(UPCOMING_ANNONSE)).not.toBeInTheDocument();

    // Filling the CV again brings the reached steps back.
    type(FIELD_LABEL_CV, "Ny CV");
    expect(stepButton(2, STEP_ANNONSE)).toBeInTheDocument();
    expect(stepButton(3, STEP_ANALYSER)).toBeInTheDocument();

    // Clearing the ad keeps «CV» done but makes «Analyser» upcoming.
    fireEvent.click(stepButton(2, STEP_ANNONSE) as HTMLElement);
    type(FIELD_LABEL_ANNONSE, " ");
    expect(stepButton(1, STEP_CV)).toBeInTheDocument();
    expect(stepButton(3, STEP_ANALYSER)).not.toBeInTheDocument();
    expect(steps().getByText(STEP_ANNONSE).closest("[aria-current]")).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(analyseButton()).toBeDisabled();
  });

  it("reports an edit with onEdit, also for «Bruk eksempel»", async () => {
    stubFetch();
    const onEdit = vi.fn();
    renderWizard({ demo: true, onEdit });
    type(FIELD_LABEL_CV, "Min CV");
    expect(onEdit).toHaveBeenCalledTimes(1);

    fireEvent.click(button(USE_EXAMPLE));
    await waitFor(() => expect(onEdit).toHaveBeenCalledTimes(2));
  });

  it("enables «Analyser» once both fields are filled and puts the privacy notice before it", () => {
    stubFetch();
    const onAnalyze = vi.fn();
    renderWizard({ onAnalyze });

    type(FIELD_LABEL_CV, "Min CV");
    fireEvent.click(button(NEXT_ANNONSE));
    expect(button(NEXT_ANALYSER)).toBeDisabled();
    type(FIELD_LABEL_ANNONSE, "Annonse");
    fireEvent.click(button(NEXT_ANALYSER));

    expect(within(stepper()).getByText(STEP_ANALYSER).closest("[aria-current]")).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(screen.getAllByRole("button", { name: EDIT })).toHaveLength(2);

    const analyse = analyseButton();
    expect(analyse).toBeEnabled();
    const notice = screen.getByText(PRIVACY_NOTICE);
    expect(notice.compareDocumentPosition(analyse) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(analyse);
    expect(onAnalyze).toHaveBeenCalledWith({ cv: "Min CV", annonse: "Annonse" });
  });

  it("keeps «Analyser» disabled while the limit is unknown", () => {
    stubFetch();
    store("Min CV", "Annonse");
    renderWizard({ maxChars: null });

    expect(analyseButton()).toBeDisabled();
    expect(screen.getAllByText(formatCharCount(6, null), EXACT).length).toBeGreaterThan(0);
  });
});

describe("character limit", () => {
  it.each([
    ["14 999 chars", "a".repeat(14999), 14999, false],
    ["15 000 chars", "a".repeat(15000), 15000, false],
    ["15 001 chars", "a".repeat(15001), 15001, true],
    ["15 000 emoji", "😀".repeat(15000), 15000, false],
  ])("%s", (_name, text, count, over) => {
    stubFetch();
    renderWizard();
    type(FIELD_LABEL_CV, text);
    const field = screen.getByLabelText(FIELD_LABEL_CV);
    expect(screen.getByText(formatCharCount(count, MAX), EXACT)).toBeInTheDocument();
    if (over) {
      expect(field).toHaveAttribute("aria-invalid", "true");
    } else {
      expect(field).not.toHaveAttribute("aria-invalid");
      expect(screen.queryByText(TEXT_TOO_LONG)).not.toBeInTheDocument();
    }
  });

  it("marks an over-limit CV without cutting it and disables «Analyser»", () => {
    stubFetch();
    store("a".repeat(15001), "Annonse");
    renderWizard();

    fireEvent.click(
      within(stepper()).getByRole("button", { name: `${formatStepPrefix(1)}${STEP_CV}` }),
    );
    const field = screen.getByLabelText(FIELD_LABEL_CV);
    expect((field as HTMLTextAreaElement).value).toHaveLength(15001);
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(expect.stringContaining(TEXT_TOO_LONG));

    const error = screen.getByText(TEXT_TOO_LONG);
    expect(field.getAttribute("aria-describedby")?.split(" ")).toContain(error.id);
    expect(error).toHaveClass("text-status-missing");
    expect(screen.getByText(formatCharCount(15001, MAX), EXACT)).toHaveClass("text-status-missing");
    expect(field).toHaveClass("aria-invalid:border-status-missing");

    // Over-limit text may still move on, but cannot be analysed.
    expect(button(NEXT_ANNONSE)).toBeEnabled();
    expect(analyseButton()).toBeDisabled();
  });
});

describe("character limit, annonse", () => {
  it("disables «Analyser» for a valid CV and an over-limit annonse", () => {
    stubFetch();
    store("Min CV", "a".repeat(15001));
    renderWizard();

    fireEvent.click(
      within(stepper()).getByRole("button", { name: `${formatStepPrefix(2)}${STEP_ANNONSE}` }),
    );
    const field = screen.getByLabelText(FIELD_LABEL_ANNONSE);
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(expect.stringContaining(TEXT_TOO_LONG));
    expect(screen.getByText(TEXT_TOO_LONG)).toBeInTheDocument();
    expect(analyseButton()).toBeDisabled();
  });
});

describe("tab storage", () => {
  it("restores both fields with steps 1–2 collapsed and step 3 open", () => {
    stubFetch();
    store("CV-tekst", "Annonsetekst");
    renderWizard();

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("CV-tekst")).toBeInTheDocument();
    expect(screen.getByText("Annonsetekst")).toBeInTheDocument();
    expect(within(stepper()).getByText(STEP_ANALYSER).closest("[aria-current]")).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(analyseButton()).toBeEnabled();
  });

  it("keeps the top rule on the step-3 block without a message", () => {
    stubFetch();
    store("CV-tekst", "Annonsetekst");
    const { container } = renderWizard();
    const live = container.querySelector('[aria-live="polite"]');
    expect(live?.nextElementSibling).toHaveClass("border-t", "border-rule");
  });

  it("opens step 1 with both fields kept and focuses the CV field when startAtCv is set", () => {
    stubFetch();
    store("CV-tekst", "Annonsetekst");
    renderWizard({ startAtCv: true });

    const cv = screen.getByLabelText(FIELD_LABEL_CV);
    expect(cv).toHaveValue("CV-tekst");
    expect(cv).toHaveFocus();
    expect(screen.queryByLabelText(FIELD_LABEL_ANNONSE)).not.toBeInTheDocument();
    expect(screen.getByText("Annonsetekst")).toBeInTheDocument();
    expect(within(stepper()).getByText(STEP_CV).closest("[aria-current]")).toHaveAttribute(
      "aria-current",
      "step",
    );
    // Steps 2 and 3 stay reachable from the stepper.
    expect(
      within(stepper()).getByRole("button", { name: `${formatStepPrefix(2)}${STEP_ANNONSE}` }),
    ).toBeEnabled();
    expect(
      within(stepper()).getByRole("button", { name: `${formatStepPrefix(3)}${STEP_ANALYSER}` }),
    ).toBeEnabled();
  });

  it("names only the main button exactly «Analyser» when step 3 is reachable but not open", () => {
    stubFetch();
    store("CV-tekst", "Annonsetekst");
    renderWizard({ startAtCv: true });

    const step3 = within(stepper()).getByRole("button", {
      name: `${formatStepPrefix(3)}${STEP_ANALYSER}`,
    });
    expect(step3).toHaveAccessibleName("Steg 3: Analyser");
    const exact = screen.getAllByRole("button", { name: ANALYSE });
    expect(exact).toHaveLength(1);
    expect(stepper().contains(exact[0])).toBe(false);
  });

  it("does not move focus on a normal start", () => {
    stubFetch();
    store("CV-tekst", "Annonsetekst");
    renderWizard();
    expect(document.body).toHaveFocus();
  });

  it("opens step 2 when only the CV is stored", () => {
    stubFetch();
    store("CV-tekst", "  ");
    renderWizard();
    expect(screen.getByLabelText(FIELD_LABEL_ANNONSE)).toBeInTheDocument();
  });

  it.each([
    ["invalid JSON", "{oops"],
    ["v: 2", JSON.stringify({ v: 2, cv: "c", annonse: "a" })],
    ["cv: 5", JSON.stringify({ v: 1, cv: 5, annonse: "a" })],
  ])("starts empty for %s", (_name, raw) => {
    stubFetch();
    window.sessionStorage.setItem(STORAGE_KEY, raw);
    renderWizard();
    expect(screen.getByLabelText(FIELD_LABEL_CV)).toHaveValue("");
  });

  it("starts empty when sessionStorage throws", () => {
    stubFetch();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    renderWizard();
    expect(screen.getByLabelText(FIELD_LABEL_CV)).toHaveValue("");
  });

  it("saves every change to sessionStorage only, without network or console output", () => {
    const fetchMock = stubFetch();
    const localSet = vi.spyOn(window.localStorage, "setItem");
    const consoleSpies = (["log", "info", "warn", "error", "debug"] as const).map((method) =>
      vi.spyOn(console, method),
    );
    renderWizard();
    const callsBefore = fetchMock.mock.calls.length;

    type(FIELD_LABEL_CV, "Hemmelig CV");
    expect(stored()).toEqual({ v: 1, cv: "Hemmelig CV", annonse: "" });
    type(FIELD_LABEL_CV, "Hemmelig CV 2");
    expect(stored()).toEqual({ v: 1, cv: "Hemmelig CV 2", annonse: "" });

    expect(fetchMock.mock.calls.length).toBe(callsBefore);
    expect(localSet).not.toHaveBeenCalled();
    expect(document.cookie).not.toContain("Hemmelig");
    for (const spy of consoleSpies) {
      for (const args of spy.mock.calls) expect(args.join(" ")).not.toContain("Hemmelig");
    }
  });
});

describe("demo mode", () => {
  it("fills both fields from «Bruk eksempel», opens step 3 and badges both fields", async () => {
    const fetchMock = stubFetch();
    renderWizard({ demo: true });

    fireEvent.click(button(USE_EXAMPLE));
    await waitFor(() => expect(screen.getAllByText(EXAMPLE_BADGE)).toHaveLength(2));

    expect(stored()).toEqual({ v: 1, ...EXAMPLE });
    expect(within(stepper()).getByText(STEP_ANALYSER).closest("[aria-current]")).toHaveAttribute(
      "aria-current",
      "step",
    );
    expect(analyseButton()).toBeEnabled();
    expect(screen.getByText(PRIVACY_NOTICE).parentElement).toHaveFocus();
    expect(fetchMock).toHaveBeenCalledWith("/api/example", { cache: "no-store" });

    // Editing one character removes that field's badge only.
    const [, annonseEdit] = screen.getAllByRole("button", { name: EDIT });
    fireEvent.click(annonseEdit);
    type(FIELD_LABEL_ANNONSE, EXAMPLE.annonse + ".");
    expect(screen.getAllByText(EXAMPLE_BADGE)).toHaveLength(1);
  });

  it("puts «Bruk eksempel» before the stepper", () => {
    stubFetch();
    renderWizard({ demo: true });
    expect(
      button(USE_EXAMPLE).compareDocumentPosition(stepper()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps the badges after a reload, comparing with CRLF normalized", async () => {
    stubFetch();
    store(EXAMPLE.cv.replace(/\n/g, "\r\n"), EXAMPLE.annonse);
    renderWizard({ demo: true });
    await waitFor(() => expect(screen.getAllByText(EXAMPLE_BADGE)).toHaveLength(2));
  });

  it("changes nothing when the example fetch fails", async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ detail: "boom" }, 500));
    renderWizard({ demo: true });

    await act(async () => {
      fireEvent.click(button(USE_EXAMPLE));
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    expect(screen.getByLabelText(FIELD_LABEL_CV)).toHaveValue("");
    expect(screen.queryByText(EXAMPLE_BADGE)).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("changes nothing when the example fetch is rejected", async () => {
    stubFetch(async () => {
      throw new TypeError("network down");
    });
    renderWizard({ demo: true });
    await act(async () => {
      fireEvent.click(button(USE_EXAMPLE));
    });
    expect(screen.getByLabelText(FIELD_LABEL_CV)).toHaveValue("");
  });
});

describe("outside demo mode", () => {
  it("shows no «Bruk eksempel», no badges and never asks for the example", async () => {
    const fetchMock = stubFetch();
    store(EXAMPLE.cv, EXAMPLE.annonse);
    renderWizard({ demo: false });
    await act(async () => {});

    expect(screen.queryByRole("button", { name: USE_EXAMPLE })).not.toBeInTheDocument();
    expect(screen.queryByText(EXAMPLE_BADGE)).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("analysing and messages", () => {
  it("disables every control while analysing and keeps the collapsed rows intact", async () => {
    stubFetch();
    store("Min CV\nandre linje", "Min annonse");
    const onAnalyze = vi.fn();
    renderWizard({ demo: true, analyzing: true, onAnalyze });

    const analysing = screen.getByRole("button", { name: ANALYSING });
    expect(analysing).toBeDisabled();
    expect(screen.queryByRole("button", { name: ANALYSE })).toBeNull();
    for (const edit of screen.getAllByRole("button", { name: EDIT })) expect(edit).toBeDisabled();
    for (const done of within(stepper()).getAllByRole("button")) expect(done).toBeDisabled();
    expect(button(USE_EXAMPLE)).toBeDisabled();

    expect(screen.getByText("Min CV")).toBeInTheDocument();
    expect(screen.getByText(formatCharCount(18, MAX), EXACT)).toBeInTheDocument();
    expect(screen.getByText("Min annonse")).toBeInTheDocument();

    const live = screen.getByText(ANALYSING, { selector: "p" }).parentElement;
    expect(live).toHaveAttribute("aria-live", "polite");

    fireEvent.click(analysing);
    fireEvent.keyDown(analysing, { key: "Enter" });
    expect(onAnalyze).not.toHaveBeenCalled();
    await act(async () => {});
  });

  it("makes an open field read-only and disables its «Neste» button while analysing", () => {
    stubFetch();
    store("Min CV", "Min annonse");
    const { rerender } = renderWizard();
    fireEvent.click(
      within(stepper()).getByRole("button", { name: `${formatStepPrefix(1)}${STEP_CV}` }),
    );

    rerender(<InputWizard demo={false} maxChars={MAX} analyzing />);
    expect(screen.getByLabelText(FIELD_LABEL_CV)).toHaveAttribute("readonly");
    expect(button(NEXT_ANNONSE)).toBeDisabled();

    rerender(<InputWizard demo={false} maxChars={MAX} />);
    expect(screen.getByLabelText(FIELD_LABEL_CV)).not.toHaveAttribute("readonly");
    expect(button(NEXT_ANNONSE)).toBeEnabled();
  });

  it("renders an empty polite live region directly before the step-3 block", () => {
    stubFetch();
    store("Min CV", "Min annonse");
    const { container } = renderWizard();

    const live = container.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    expect(live).toBeEmptyDOMElement();
    expect(live?.nextElementSibling).toContainElement(analyseButton());
  });

  it("shows a message between hairlines in the live region and keeps «Analyser» enabled", () => {
    stubFetch();
    store("Min CV", "Min annonse");
    const onAnalyze = vi.fn();
    const { container } = renderWizard({ message: "Teksten er for lang", onAnalyze });

    const live = container.querySelector('[aria-live="polite"]');
    const message = within(live as HTMLElement).getByText("Teksten er for lang");
    expect(message).toHaveClass("border-y", "border-rule", "font-serif", "text-lede");
    expect(live?.nextElementSibling).toContainElement(analyseButton());
    // Exactly two hairlines frame the message: the step-3 block drops its own top rule.
    expect(live?.nextElementSibling).not.toHaveClass("border-t");
    expect(screen.getByText("Min CV")).toBeInTheDocument();
    expect(screen.getByText("Min annonse")).toBeInTheDocument();

    expect(analyseButton()).toBeEnabled();
    fireEvent.click(analyseButton());
    expect(onAnalyze).toHaveBeenCalledWith({ cv: "Min CV", annonse: "Min annonse" });
  });
});

describe("after «Analyser ny annonse» (cvKept)", () => {
  it("opens step 2 with the empty ad focused and marks the collapsed CV row as kept", () => {
    stubFetch();
    store("CV-tekst", "");
    renderWizard({ cvKept: true });

    const annonse = screen.getByLabelText(FIELD_LABEL_ANNONSE);
    expect(annonse).toHaveValue("");
    expect(annonse).toHaveFocus();
    expect(screen.queryByLabelText(FIELD_LABEL_CV)).not.toBeInTheDocument();
    const kept = screen.getByText(CV_KEPT);
    expect(kept).toHaveClass("text-label", "text-status-met");
    // Beside the CV label in the collapsed row.
    expect(kept.parentElement).toContainElement(screen.getByText(FIELD_LABEL_CV));
    expect(analyseButton()).toBeDisabled();

    type(FIELD_LABEL_ANNONSE, "Ny annonse");
    expect(analyseButton()).toBeEnabled();
    expect(screen.getByText(CV_KEPT)).toBeInTheDocument();
  });

  it("drops «CV-en er beholdt» once the CV is edited", () => {
    stubFetch();
    store("CV-tekst", "");
    renderWizard({ cvKept: true });

    fireEvent.click(screen.getByRole("button", { name: EDIT }));
    type(FIELD_LABEL_CV, "CV-tekst endret");
    fireEvent.click(button(NEXT_ANNONSE));
    expect(screen.queryByText(CV_KEPT)).not.toBeInTheDocument();
  });

  it("shows no «CV-en er beholdt» without the prop", () => {
    stubFetch();
    store("CV-tekst", "");
    renderWizard();
    expect(screen.queryByText(CV_KEPT)).not.toBeInTheDocument();
    expect(document.body).toHaveFocus();
  });

  it("goes away when the parent stops passing cvKept", () => {
    stubFetch();
    store("CV-tekst", "");
    const { rerender } = renderWizard({ cvKept: true });
    expect(screen.getByText(CV_KEPT)).toBeInTheDocument();
    rerender(<InputWizard demo={false} maxChars={MAX} analyzing />);
    expect(screen.queryByText(CV_KEPT)).not.toBeInTheDocument();
  });
});
