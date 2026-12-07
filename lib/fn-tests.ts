/**
 * Function-graded Python: the learner writes a function, and the grader
 * calls it on test cases, some shown as examples and some hidden
 * (2026-12-07, from the bank audit's first gap: every Python question was
 * pandas, graded on what it printed, and printed output can't test an empty
 * list or a tie).
 *
 * Each test is a call, like `top_scorer({})`, and the repr() of what the
 * answer key returns for it. The verifier runs the key on every call and
 * fails if any `expect` here disagrees with it, so the browser grades against
 * the stored values and never has to run the key.
 *
 * The learner's code runs in a fresh namespace every time. Pyodide keeps one
 * interpreter for the whole page, so without that a function left over from
 * an earlier run could answer for code that no longer defines it.
 *
 * Pure and data-free; lib/runtimes.ts runs the harness, and the verifier
 * runs the same one in Node.
 */

export type FnTest = {
  /** A Python expression calling the learner's function. */
  call: string;
  /** repr() of the answer key's return value for this call. */
  expect: string;
  /**
   * Set on a hidden test: what it checks, in a few words ("an empty
   * roster"). Shown only once it fails. Visible tests are the examples.
   */
  hidden?: string;
};

export type FnResult = {
  /** The test as written. */
  test: FnTest;
  /** repr() of the return value, or the exception as "TypeError: …". */
  got: string;
  raised: boolean;
  pass: boolean;
};

/** A sentinel no learner prints by accident, so their own prints stay theirs. */
export const FN_MARK = "\u0001DD-TESTS\u0001";

/**
 * Python that runs `src` in a fresh namespace, then evaluates each call and
 * prints one line: the mark and a JSON list of [ok, repr-or-error]. Strings
 * go in as JSON, which Python reads as string literals unchanged.
 */
export function fnHarness(src: string, calls: string[]): string {
  return [
    "def __dd_tests(__src, __calls):",
    "    import json as __json",
    "    __ns = {'__name__': '__main__'}",
    "    exec(compile(__src, 'your_code.py', 'exec'), __ns)",
    "    __out = []",
    "    for __c in __calls:",
    "        try:",
    "            __out.append([1, repr(eval(__c, __ns))])",
    "        except Exception as __e:",
    "            __msg = str(__e)",
    "            __out.append([0, type(__e).__name__ + (': ' + __msg if __msg else '')])",
    `    print(${JSON.stringify(FN_MARK)} + __json.dumps(__out))`,
    `__dd_tests(${JSON.stringify(src)}, ${JSON.stringify(calls)})`,
  ].join("\n");
}

/** Split what the harness printed into the learner's own output and the results. */
export function readHarness(stdout: string): { printed: string; raw: [number, string][] | null } {
  const at = stdout.lastIndexOf(FN_MARK);
  if (at < 0) return { printed: stdout.trim(), raw: null };
  const printed = stdout.slice(0, at).trim();
  const line = stdout.slice(at + FN_MARK.length).split("\n")[0];
  try {
    return { printed, raw: JSON.parse(line) };
  } catch {
    return { printed, raw: null };
  }
}

const NUMBER = /^-?\d+(\.\d+)?(e[-+]?\d+)?$/;

/**
 * Two reprs as the same answer: exactly equal, or two numbers within a
 * hair (0.1 + 0.2 prints 0.30000000000000004). 3 and 3.0 are equal too,
 * since a question that wants an int says so in its Return line, and a
 * float that happens to be whole is still the right number.
 */
export function reprsMatch(got: string, expect: string): boolean {
  if (got === expect) return true;
  if (NUMBER.test(got) && NUMBER.test(expect)) {
    return Math.abs(Number(got) - Number(expect)) < 1e-9;
  }
  return false;
}

export function gradeTests(tests: FnTest[], raw: [number, string][]): FnResult[] {
  return tests.map((test, i) => {
    const [ok, got] = raw[i] ?? [0, "no result"];
    return { test, got, raised: !ok, pass: Boolean(ok) && reprsMatch(got, test.expect) };
  });
}

/** The examples a question shows, in order. */
export function visibleTests(tests: FnTest[]): FnTest[] {
  return tests.filter((t) => !t.hidden);
}

/** The function a question asks for, read off its first test's call. */
export function fnName(tests: FnTest[]): string {
  return tests[0]?.call.match(/^([A-Za-z_]\w*)\s*\(/)?.[1] ?? "your function";
}

/**
 * One sentence on the first failure. A shown example says what it expected;
 * a hidden test says what it checks and what came back, never the answer.
 */
export function failSentence(results: FnResult[]): string | null {
  const failed = results.filter((r) => !r.pass);
  if (!failed.length) return null;
  const first = failed[0];
  const count = `${results.length - failed.length} of ${results.length} tests passed.`;
  if (first.raised && /^NameError: name '([^']+)' is not defined/.test(first.got)) {
    const name = first.got.match(/'([^']+)'/)![1];
    if (name === fnName(results.map((r) => r.test))) {
      return `There's no function called ${name} to call. Define it with def ${name}(…): and return the answer.`;
    }
  }
  const what = first.raised ? `raised ${first.got}` : `returned ${first.got}`;
  if (first.test.hidden) {
    return `${count} A hidden test on ${first.test.hidden} failed: your function ${what}.`;
  }
  return `${count} ${first.test.call} ${what}; it should return ${first.test.expect}.`;
}
