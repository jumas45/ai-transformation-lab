import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import StatusNotice from "../StatusNotice";

describe("StatusNotice", () => {
  it("dismisses itself after the notification interval", () => {
    vi.useFakeTimers();
    const onDismiss = vi.fn();
    render(
      <StatusNotice
        message="Progress saved on this device."
        onDismiss={onDismiss}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(5_000);
    });

    expect(onDismiss).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
