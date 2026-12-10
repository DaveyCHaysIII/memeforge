import { describe, expect, it } from "vitest";
import { checkQaAttached, checkQaComplete, newlyTicked, parseQaFile } from "../../scripts/qa-lib";

const file = (path: string, content: string) => ({ path, content });

describe("parseQaFile", () => {
  it("reads the title and checked/unchecked tasks", () => {
    const f = parseQaFile("qa/pending/x.md", "# QA: Scissors\n\n- [ ] one\n- [x] two\n* [X] three\nnot a task\n");
    expect(f.title).toBe("Scissors");
    expect(f.tasks.map((t) => [t.text, t.done])).toEqual([
      ["one", false],
      ["two", true],
      ["three", true],
    ]);
    expect(f.tasks[0]?.line).toBe(3);
  });

  it("handles CRLF line endings", () => {
    expect(parseQaFile("a", "# QA: A\r\n- [ ] x\r\n").tasks).toHaveLength(1);
  });
});

describe("gate 1: QA attached", () => {
  it("fails when the PR has no QA file", () => {
    expect(checkQaAttached([]).ok).toBe(false);
  });

  it("ignores files outside qa/pending and the README", () => {
    expect(checkQaAttached([file("qa/done/a.md", "# QA: A\n- [ ] x"), file("qa/pending/README.md", "- [ ] x")]).ok).toBe(
      false,
    );
  });

  it("passes with a titled file that has an unchecked task", () => {
    expect(checkQaAttached([file("qa/pending/a.md", "# QA: A\n- [ ] works")]).ok).toBe(true);
  });

  it("fails when the file has no title", () => {
    expect(checkQaAttached([file("qa/pending/a.md", "- [ ] works")]).ok).toBe(false);
  });

  it("fails when every task is already checked", () => {
    expect(checkQaAttached([file("qa/pending/a.md", "# QA: A\n- [x] works")]).ok).toBe(false);
  });
});

describe("gate 2: QA complete", () => {
  it("passes with no pending files", () => {
    expect(checkQaComplete([]).ok).toBe(true);
  });

  it("fails while any task is unchecked, and names it", () => {
    const r = checkQaComplete([file("qa/pending/a.md", "# QA: A\n- [x] done\n- [ ] still open")]);
    expect(r.ok).toBe(false);
    expect(r.messages.join("\n")).toContain("still open");
  });

  it("passes when everything is checked", () => {
    expect(checkQaComplete([file("qa/pending/a.md", "# QA: A\n- [x] done")]).ok).toBe(true);
  });
});

describe("newlyTicked", () => {
  it("lists tasks that changed from unchecked to checked", () => {
    expect(newlyTicked("- [ ] a\n- [ ] b\n- [x] c", "- [x] a\n- [ ] b\n- [x] c")).toEqual(["a"]);
  });
});
