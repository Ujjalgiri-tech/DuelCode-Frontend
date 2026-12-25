import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PasswordRequirements } from "../components/auth/PasswordRequirements";
import {
  getFirstPasswordError,
  PASSWORD_INITIAL_HINT,
  PASSWORD_RULE_MESSAGES,
} from "../utils/passwordPolicy";

describe("one-at-a-time password feedback", () => {
  it("shows only the simple initial hint for an empty password", () => {
    render(<PasswordRequirements password="" />);
    expect(screen.getByText(PASSWORD_INITIAL_HINT)).toBeInTheDocument();
  });

  it("returns rules in a predictable order, one at a time", () => {
    expect(getFirstPasswordError("")).toBe(PASSWORD_RULE_MESSAGES.minLength);
    expect(getFirstPasswordError("Abc@123")).toBe(PASSWORD_RULE_MESSAGES.minLength);
    expect(getFirstPasswordError("abcdefghij@12345")).toBe(PASSWORD_RULE_MESSAGES.maxLength);
    expect(getFirstPasswordError("abcdefgh@1")).toBe(PASSWORD_RULE_MESSAGES.uppercase);
    expect(getFirstPasswordError("ABCDEFGH@1")).toBe(PASSWORD_RULE_MESSAGES.lowercase);
    expect(getFirstPasswordError("Abcdefgh@")).toBe(PASSWORD_RULE_MESSAGES.number);
    expect(getFirstPasswordError("Abcdefgh1")).toBe(PASSWORD_RULE_MESSAGES.special);
    expect(getFirstPasswordError("DuelCode@1")).toBeNull();
  });

  it("renders only the first unmet requirement while typing", () => {
    const { rerender } = render(<PasswordRequirements password="abc" />);
    expect(screen.getByText(PASSWORD_RULE_MESSAGES.minLength)).toBeInTheDocument();
    expect(screen.queryByText(PASSWORD_RULE_MESSAGES.uppercase)).not.toBeInTheDocument();

    rerender(<PasswordRequirements password="abcdefgh" />);
    expect(screen.getByText(PASSWORD_RULE_MESSAGES.uppercase)).toBeInTheDocument();

    rerender(<PasswordRequirements password="Abcdefgh@1" />);
    expect(screen.getByText("Password meets all requirements.")).toBeInTheDocument();
  });
});
