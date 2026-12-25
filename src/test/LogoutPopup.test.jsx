import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";

const { mockLogout } = vi.hoisted(() => ({ mockLogout: vi.fn() }));
vi.mock("../context/AuthContext", () => ({ useAuth: () => ({ logout: mockLogout }) }));

import { LogoutPopup } from "../components/common/LogoutPopup";

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderPopup(open, onClose = vi.fn()) {
  return render(
    <MemoryRouter initialEntries={["/dashboard"]}>
      <LogoutPopup open={open} onClose={onClose} />
      <LocationDisplay />
    </MemoryRouter>
  );
}

beforeEach(() => vi.clearAllMocks());

describe("LogoutPopup", () => {
  it("shows the confirmation title and message", () => {
    renderPopup(true);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Logout" })).toBeInTheDocument();
    expect(screen.getByText("Are you sure you want to log out?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
  });

  it("Cancel closes the popup and keeps the session and page", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPopup(true, onClose);
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
    expect(mockLogout).not.toHaveBeenCalled();
    expect(screen.getByTestId("location").textContent).toBe("/dashboard");
  });

  it("Escape cancels without logout", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPopup(true, onClose);
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
    expect(mockLogout).not.toHaveBeenCalled();
  });

  it("Logout confirms, revokes session and redirects to the landing page", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    mockLogout.mockResolvedValueOnce(undefined);
    renderPopup(true, onClose);
    await user.click(screen.getByRole("button", { name: "Logout" }));
    await waitFor(() => expect(mockLogout).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByTestId("location").textContent).toBe("/"));
    expect(onClose).toHaveBeenCalled();
  });

  it("does not allow duplicate logout requests while processing", async () => {
    const user = userEvent.setup();
    let resolve;
    mockLogout.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
    renderPopup(true, vi.fn());
    const button = screen.getByRole("button", { name: "Logout" });
    await user.click(button);
    await user.click(button);
    expect(mockLogout).toHaveBeenCalledTimes(1);
    resolve();
    await waitFor(() => expect(screen.getByTestId("location").textContent).toBe("/"));
  });
});
