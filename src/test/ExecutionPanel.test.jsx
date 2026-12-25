import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExecutionPanel } from "../pages/Practice/components/ExecutionPanel";
import { DebugSuggestionCard } from "../pages/Practice/components/DebugSuggestionCard";

vi.mock("../context/ThemeContext", () => ({
  useTheme: () => ({ theme: "dark", toggleTheme: () => {}, setTheme: () => {} }),
}));

describe("safe Run / Submit output", () => {
  it("Run shows actual program output", () => {
    render(
      <ExecutionPanel
        result={{ type: "run", data: { success: true, status: "Accepted", stdout: "30", stderr: "", executionTime: 0.02, memory: 1024 } }}
        busy={false}
        problem={{}}
      />
    );
    expect(screen.getByTestId("run-stdout")).toHaveTextContent("30");
    expect(screen.getByText("Accepted")).toBeInTheDocument();
  });

  it("Submit shows only safe verdict information and never hidden counts or test-case labels", () => {
    render(
      <ExecutionPanel
        result={{
          type: "submit",
          data: {
            verdict: "ACCEPTED",
            message: "Your solution passed the evaluation.",
            passedTestCases: 7,
            totalTestCases: 10,
            score: 70,
            testCaseResults: [{ hidden: true, input: "secret", expectedOutput: "42" }],
          },
        }}
        busy={false}
        problem={{}}
      />
    );
    expect(screen.getAllByText(/Accepted — Your solution passed the evaluation/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/7\/10/)).not.toBeInTheDocument();
    expect(screen.queryByText(/70%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hidden Test Case/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/secret/)).not.toBeInTheDocument();
  });

  it("Clear output removes the displayed result", async () => {
    const onClear = vi.fn();
    const user = userEvent.setup();
    render(
      <ExecutionPanel
        result={{ type: "run", data: { success: true, stdout: "15" } }}
        busy={false}
        problem={{}}
        onClear={onClear}
      />
    );
    await user.click(screen.getByRole("button", { name: /Clear output/i }));
    expect(onClear).toHaveBeenCalled();
  });
});

describe("AI debugging suggestion card", () => {
  it("renders structured suggestion and requires review before applying code", async () => {
    const onApply = vi.fn();
    const user = userEvent.setup();
    render(
      <DebugSuggestionCard
        suggestion={{
          category: "Compilation Error",
          lineNumber: 2,
          problemExplanation: "Line 2: missing semicolon.",
          suggestedFix: "Add the required semicolon at line 2.",
          learningTip: "Read the first compiler error first.",
          diagnostics: "Main.java:2: error: ';' expected",
          suggestedCode: "class Main { int x = 1; }",
          fallback: true,
          fallbackMessage: "AI suggestions are not configured on this server.",
        }}
        loading={false}
        error={null}
        currentCode="class Main { int x = 1 }"
        onApply={onApply}
      />
    );
    expect(screen.getAllByText("Compilation Error").length).toBeGreaterThan(0);
    expect(screen.getByText("Line 2")).toBeInTheDocument();
    expect(screen.getByText(/Add the required semicolon/i)).toBeInTheDocument();
    expect(screen.getByText(/AI suggestions are not configured/i)).toBeInTheDocument();
    // Code must not be overwritten when the suggestion appears.
    expect(onApply).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Apply suggestion" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Your current code is not changed until you confirm/i)).toBeInTheDocument();
    expect(onApply).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Apply to editor" }));
    expect(onApply).toHaveBeenCalledWith("class Main { int x = 1; }");
  });

  it("shows friendly fallback error when debugging is unavailable", () => {
    render(<DebugSuggestionCard suggestion={null} loading={false} error="Debugging suggestions are unavailable right now." onApply={vi.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Debugging suggestions are unavailable right now.");
  });
});
