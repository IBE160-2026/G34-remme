import { getDefaultNormalizer, render, screen, waitFor } from "@testing-library/react";

import { Home } from "@/components/home";
import {
  ANALYSE,
  DEMO_BANNER_LINK_TEXT,
  DEMO_BANNER_TEXT,
  FIELD_LABEL_CV,
  FOOTER_TEXT,
  formatCharCount,
  INTRO_HEADLINE,
  NEXT_ANNONSE,
  ONE_PER_ANALYSIS,
  PRINCIPLES,
  README_URL,
  STEP_ANALYSER,
  STEP_ANNONSE,
  STEP_CV,
  STEPPER_LABEL,
  USE_EXAMPLE,
} from "@/lib/messages";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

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
      el.tagName === "TEXTAREA" ? "textarea" : (el.textContent ?? "").trim(),
    );
    expect(names[0]).toBe(DEMO_BANNER_LINK_TEXT);
    expect(names[1]).toBe(USE_EXAMPLE);
    // Step 1 is done, so the stepper button for «CV» comes before the open field.
    expect(names.indexOf(STEP_CV)).toBeGreaterThan(1);
    expect(names.indexOf(STEP_CV)).toBeLessThan(names.indexOf("textarea"));
    // The upcoming «Analyser» step in the stepper is not focusable; the only «Analyser» stop is
    // the button after the field (disabled here, so not in the list).
    expect(names.filter((name) => name === STEP_ANALYSER)).toHaveLength(0);
  });
});
