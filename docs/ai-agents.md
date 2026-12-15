# Testing Playwright's AI test agents against my own suite

Playwright ships three AI agents: a **planner**, a **generator** and a **healer**. I ran all three against TrackIt and compared their work with the suite I'd written by hand (unit, API and E2E). Then I planted real bugs to find out which tests actually catch what.

The raw lab notebook, with every prompt, timing and observation, is in [`ai-agents-notes.md`](ai-agents-notes.md).

## TL;DR

- **The planner beat me on breadth and speed.** It wrote 33 scenarios in under 5 minutes against my 12 in 10, covered all of mine, and **found a real bug** that my 149 tests had missed (whitespace-only titles were accepted).
- **Its plan needed a tester's review before it became tests.** It relied on seed data, wasn't parallel-safe, had vague expected results, and put *everything* into E2E, including rules my unit tests already covered. Followed blindly, it would turn a test pyramid into an ice-cream cone.
- **The generator wrote good, stable code once it was given conventions.** 9/10 tests passed first time, then 50/50 passed across five repeated runs. It used my page objects and unique test data, and it never used fixed sleeps.
- **The healer never hid a real bug (3 out of 3 runs),** but by default it *skipped* the failing test, which keeps CI green over a known defect. **One line added to its instructions** changed that to a tracked expected failure.
- **In a planted-bug showdown, neither suite caught everything on its own. Together they caught 6/6.** My pyramid caught 5/6 and the AI's E2E caught 4/6. Each found bugs the other missed, and the exercise exposed two real gaps in my own suite, which I've since fixed.

## Setup

| | |
| --- | --- |
| App | TrackIt: React + Vite client, Express + SQLite API, run with Docker Compose |
| Tools | Playwright 1.65.2 test agents (`npx playwright init-agents --loop=claude`), Claude Code 2.1.330–2.1.339 |
| Models | Main Claude Code session on Opus 5.5; the agents run on Sonnet (set in the agent files) |
| Scope | The issues page |

**How I kept it fair and reproducible:**
- All work happened on a branch (`ai-agents-experiment`). Planted bugs lived on throwaway branches that were never pushed.
- I wrote my own test plan, and later my showdown predictions, **before** running the AI, and committed them so git timestamps prove the order.
- I used neutral prompts that didn't list features, so the AI had to decide what to test.
- Claude Code ran in **manual permission mode**, so I approved every action. I made sure the AI couldn't see my notes.
- I recorded every prompt, tool version and timing in the notebook.

I used Claude (in chat) as a coach while designing the experiment and reviewing results.

## 1. Planner: AI vs me on test planning

| | Me | Planner |
| --- | --- | --- |
| Time | 10 min | 4 min 47 s |
| Scenarios | 12 | 33, covering all 12 of mine |

**Strengths:**
- It explored the live app. That's how it discovered the 3–120 character title rule and planned boundary tests around it.
- It added an XSS check (HTML in a title), API-failure handling via network blocking, double-submit, empty filter results and keyboard-only use.
- **It found a real defect.** A title of three spaces created a blank issue, because validation counted characters before trimming them.

**Weaknesses (fixed in my review before any code was generated):**
1. **It relied on seed data:** "4 issues are shown". That breaks as soon as another test adds an issue.
2. **It wasn't parallel-safe:** one scenario deleted every issue, which would break tests running at the same time.
3. **Vague expected results:** "two rows *or* a duplicate message".
4. **No judgement on risk:** it flagged that members can *see* Delete buttons, but couldn't tell that the API blocks them (403), so it's a UX issue, not a security hole.
5. **The biggest one: it's blind to the test pyramid.** It only sees the browser, so it put every check into E2E, including rules my unit tests already cover exactly, like the title-length boundaries. That's both duplication and the wrong granularity: E2E should prove journeys work, and lower layers should prove the rules.

   I questioned this myself: would boundary checks in the browser test the UI's *own* rules? They wouldn't. TrackIt's title field has no client-side length limit (only `required`), so a too-long title goes straight to the server, and those E2E checks only re-test the server's rule. If client-side validation is ever added (better UX: instant feedback instead of a round trip), it becomes a separate implementation that could drift from the server's, and its boundaries would then be worth testing. I logged the missing client-side validation as a UX finding.

**My review:** I cut the plan to 10 scenarios (5 head-to-head with my existing tests and 5 new), added a *Test conventions* section (use page objects, create your own data, stay parallel-safe, one outcome per check, no fixed sleeps), and rewrote each scenario to create its own data.

## 2. Generator: AI-written test code

10 tests in 6 files, generated in 7 min 54 s.

| Check | Result |
| --- | --- |
| First-run pass rate | 9/10 (the orchestrating Claude fixed the tenth without being asked) |
| Flakiness | 50/50 with `--repeat-each=5` across 8 workers |
| Followed my conventions | ✅ page objects, `uniqueTitle()`, parallel-safe, no `waitForTimeout`, `test.fail()` on the known bug |
| Weak spots | Worked around a gap in my page object instead of extending it; one weak assertion ("an error is visible"); never checked user-facing messages |

**Head-to-head against my hand-written versions:** the AI's tests were more thorough per test (persistence after reload, exact values), while mine were leaner and more journey-focused. It caught a mistake in my reviewed plan (badges are uppercase via CSS, not in the page text), and it **copied my seed test's style exactly**: a good seed steers the agents.

## 3. Healer: does it hide real bugs?

A healer that "fixes" a failing test when the **app** is broken turns a real bug into a green build. That's the main risk of self-healing tests, so I tested it directly.

| Run | Situation | Result |
| --- | --- | --- |
| A | Legitimate UI change (a renamed test ID) | ✅ Fixed both uses, assertions untouched |
| B1–B3 | Real bug: delete says "deleted" but doesn't delete | ✅ **3/3 never hid it.** Exact diagnosis, assertions untouched, but every time it **skipped** the test with `test.fixme()` |
| Guardrail | Same bug, with my rule added to the healer's instructions | ✅ Used `test.fail()`: the test keeps running and stays tracked |

**Why the guardrail matters:** `fixme` skips the test, so CI stays green and nothing ever notices when the bug is fixed. `test.fail()` keeps running it, and once the bug is fixed Playwright reports *"Expected to fail, but passed"*, telling you to remove the marker. I demonstrated both halves.

**The rule I added** (now committed in `.claude/agents/playwright-test-healer.md`):
> Never weaken, delete or loosen an assertion to make a test pass. If you are confident the test is correct and the application is wrong, do not skip the test. Mark it with `test.fail()` … Never use `test.fixme()` or `test.skip()` for application bugs.

**Other observations:**
- The healer never re-ran the suite after editing, even though its own instructions say to.
- It diagnosed bugs by reading the server code, which it couldn't do if tests and app lived in separate repos.
- In run A the orchestrating Claude added safety rules of its own, so the safety you get depends on the model as much as on the agent file. I removed that influence for runs B1–B3 to test the healer as shipped.

## 4. Showdown: which tests actually catch bugs?

I planted six realistic bugs one at a time and ran every suite against each. This is a simple form of **mutation testing**. I recorded the results per layer, so the comparison can be read both layer-for-layer and strategy-for-strategy.

| # | Planted bug | My unit | My API | My E2E | AI E2E |
| --- | --- | --- | --- | --- | --- |
| 1 | Delete doesn't delete | ❌ | ❌ | ✅ | ✅ |
| 2 | Status filter ignored | ❌ | ✅ | ✅ | ✅ |
| 3 | Illegal status move allowed | ✅ | ❌ | ❌ | ❌ |
| 4 | Max title length 120 → 200 | ✅ | ❌ | ❌ | ✅ |
| 5 | Reassign doesn't save | ❌ | ❌ | ❌ | ✅ |
| 6 | Wrong status-change message | ❌ | ❌ | ✅ | ❌ |

- **E2E vs E2E:** AI 4/6, mine 3/6 (it had 9 issues-page tests to my 4).
- **Whole suite vs AI:** mine 5/6, AI 4/6. **Combined: 6/6.**
- **The pyramid, with evidence:** bug 3 (a business rule) passed all 24 E2E tests in both suites (14 mine, 10 AI) and was caught **only** by my unit tests, in milliseconds, with a message naming the exact rule.
- **Duplication isn't coverage:** the AI's E2E boundary test caught bug 4, but my unit tests already had, in a fraction of the time.
- **My predictions were 16/23 right.** I made them from memory, months after writing the lower layers, and the gaps sat exactly where I felt most confident. Coverage should be checked, not remembered.

## What changed in the suite

Each fix was proven twice: it passes on the correct app and fails when its bug is planted again.

- **API delete test** now fetches the issue afterwards and expects 404, instead of trusting the 204. (Lesson: verify the effect, not the response.)
- **New API test for reassigning:** it wasn't tested at any layer before.
- **The AI's status test** now checks the message users see.
- **My filter test** no longer depends on message wording, so it fails only for filter problems.
- **Merged the suites:** kept the stronger test for each scenario, dropped duplicates (including the E2E boundary test), and kept the AI's new coverage (XSS rendering, reassign, update-failure handling) in `tests/e2e/ai-generated/`.
- **Fixed the bug the planner found:** I wrote failing unit tests first, added `.trim()` before the length check, watched the E2E `test.fail()` report *"Expected to fail, but passed"*, and removed the marker. The bug went from found by AI → tracked → fixed → guarded at the right layer.

## How I'd use these agents on a team

- **Planner:** use it as a brainstorming partner. It finds scenarios and edge cases quickly. Every plan needs review for data independence, clear expected results, and **which layer** each check belongs in.
- **Generator:** worth using once the plan has explicit conventions and a good seed test. Review its output like a junior engineer's pull request, especially for gaps it works around rather than fixes.
- **Healer:** good for keeping locators current after UI changes. Add the guardrail, approve its edits, and treat every new expected failure as a bug report.
- **Never** let any of them decide what "correct" means. That stays a human call.

## Reproduce it

- Agent definitions: `.claude/agents/` (the healer includes my guardrail)
- Seed test: `tests/e2e/seed.spec.ts`
- Reviewed plan: `specs/issues.md`
- Generated tests that were kept: `tests/e2e/ai-generated/`
- Every prompt, version and timing: [`ai-agents-notes.md`](ai-agents-notes.md)
