import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DemoStatus } from "@/components/demo-status";
import { DEMO_BANNER_LINK_TEXT, DEMO_BANNER_TEXT, README_URL } from "@/lib/messages";

function stubFetch(impl: () => Promise<Response>) {
  const fetchMock = vi.fn(impl);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("DemoStatus", () => {
  it("shows the banner with the README link when demo is true", async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ demo: true, max_chars: 15000 }));
    render(<DemoStatus />);

    expect(await screen.findByText(DEMO_BANNER_TEXT)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: DEMO_BANNER_LINK_TEXT });
    expect(link).toHaveAttribute("href", README_URL);
    expect(fetchMock).toHaveBeenCalledWith("/api/status", { cache: "no-store" });
  });

  it("shows no banner when demo is false", async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ demo: false, max_chars: 15000 }));
    render(<DemoStatus />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByText(DEMO_BANNER_TEXT)).not.toBeInTheDocument();
  });

  it("shows no banner and does not throw when the fetch is rejected", async () => {
    const fetchMock = stubFetch(async () => {
      throw new TypeError("network down");
    });
    render(<DemoStatus />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByText(DEMO_BANNER_TEXT)).not.toBeInTheDocument();
  });

  it("shows no banner on a non-200 response", async () => {
    const fetchMock = stubFetch(async () => jsonResponse({ detail: "boom" }, 500));
    render(<DemoStatus />);

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByText(DEMO_BANNER_TEXT)).not.toBeInTheDocument();
  });
});
