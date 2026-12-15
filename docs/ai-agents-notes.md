# AI agents experiment — notes

## My test plan for the issues page (written before running the planner)

Time taken: 10 min

1. Create an issue with a valid title — it appears in the list and "Issue created." shows
2. Create issue without a title - it should not be able to be created and a message pops up in the title box prompting "Please fill out this field".
3. Create an issue with a priority other than the default (e.g. high) - it appears in the list with the correct priority displayed.
4. Create an issue with an assignee other than the default unassigned (e.g. Ada Admin) - it appears in the list displaying the correct assignee. 
5. Filter issues by Open - only Open issues display in list.
6. Filter issues by In Progress - only In Progress issues display in list.
7. Filter issues by Resolved - only Resolved issues display in list.
8. Filter issues by Closed - only Closed issues display in list.
9. Filter issues by Closed then switch back to All - list display switches from only showing Closed issues to All issues.
10. Change the status of an issue in list - the label UI chznges to reflect the new status. (e.g. In Progress -> Closed).
11. Change the assignee of an issue in list - the assignee text on the issue updates to reflect the new assignee (e.g. New User 1 -> Ada Admin).
12. Delete an issue from the list using the Delete button - the issue is deleted from the list.

## Planner run 1 — issues page

**Prompt:**
> Use the playwright-test-planner agent to create a test plan for the issues page of this app. The app is running at http://localhost:5173. Use the seed test tests/e2e/seed.spec.ts. Save the plan as specs/issues.md.

**Setup:** Claude Code 2.1.330 (main session Opus 5.5, planner agent runs on Sonnet), Playwright 1.65.2, manual permission mode. My notes file was not shared with the AI.

**Time taken:** 4 min 47 s (plus my approval clicks)

**Output:** `specs/issues.md`: 33 scenarios in 7 groups (listing, create, filter, status/reassign, delete, auth/session, accessibility)

### Compared with my plan
- Covered all 12 of my scenarios.
- Added: title boundary tests (found the 3–120 character rule by trying it), HTML-in-title (XSS) check, API failure handling via route abort, double-submit, empty filter results, delete inside a filtered view, keyboard-only use, accessible names.
- Its advantage came from exploring the live app; mine was written from memory.

### Real defect found (#11)
Whitespace-only title ("   ") creates a blank issue. Zod checks `min(3)` without trimming, and the browser `required` check only blocks a completely empty field.

### Weaknesses in the plan
1. Depends on seed data ("4 issues shown", "In Progress shows 2").
2. Not parallel-safe (5.2 deletes every issue).
3. Vague expected results ("two rows OR a duplicate message").
4. Flagged that members can see Delete/Reassign, but couldn't tell it's a UX issue rather than a security hole (the API returns 403).
5. Ignored the project structure: a new `tests/e2e/issues/` folder, no page objects.

### Observations while watching
- The planner can run arbitrary JavaScript (`browser_run_code_unsafe`, described by the tool itself as "RCE-equivalent"). I approved each use individually after reading the code.
- Its exploration code used `waitForTimeout(500)` fixed sleeps. Check whether the generator carries this into real tests.

### Layer check (my E2E scope is deliberately small: rules live in unit/API tests)
- Already covered at lower layers: 2.1, 2.4 (unit tests cover 2/3/120/121 exactly), 3.1, 4.1, 5.1; 6.2 by my E2E.
- Not covered anywhere: 2.6 (whitespace bug), 4.3 (reassign), 4.5 (UI on API failure), 1.3 (HTML title).
- Blind spot: the planner only sees the UI, so it pushes everything into E2E, including rules already unit-tested. Following it blindly would produce an ice-cream-cone suite.
- Too granular for E2E: boundary values (2/3/120/121) are rule-level detail that belongs in unit tests. E2E should prove the user journey works; lower layers prove the rules.
## Plan review (before generating)
- Scoped 33 → 10 scenarios: 5 head-to-head with my existing E2E tests (2.1, 3.1, 4.1, 5.1, 6.2) and 5 new (1.3, 2.4 merged with 2.5, 2.6, 4.3, 4.5). The other 22 are listed as a backlog in the plan.
- Added a "Test conventions" section: ai-generated folder, use page objects, own data via uniqueTitle(), parallel-safe, one outcome per expectation, no waitForTimeout/networkidle.
- Rewrote each scenario to create its own issue instead of using seed data, and made every expectation specific.
- 2.6 now expects the correct behaviour and is marked test.fail() until finding #11 is fixed.
- Each convention becomes a scorecard check for the generator.

## Generator run 1

**Prompt:**
> Use the playwright-test-generator agent to generate tests for every scenario in specs/issues.md. Follow the "Test conventions" section in that file.

**Setup:** Claude Code 2.1.339 (updated from 2.1.330 since the planner run), Playwright 1.65.2, manual mode.
**Time taken:** 7 min 54 s. Generators ran one at a time (they share one browser).
**Output:** 10 tests in 6 files, 393 lines, in tests/e2e/ai-generated/

### Scorecard
| Check | Result |
| --- | --- |
| First-run pass rate | 9/10. "Create with all fields" failed; the main Claude fixed it unasked |
| Flakiness | 50/50 passed with --repeat-each=5 (8 workers), 25.7 s |
| Interferes with my suite? | No. Full E2E 28/28 |
| Right folder | ✅ |
| Page objects | ✅ where they exist; raw locators for gaps in IssuesPage (priority, assignee, error, reassign); AI flagged the gaps itself |
| Own data / uniqueTitle() | ✅ every test; never relies on seed data or counts |
| Parallel-safe | ✅ only touches its own issues |
| No waitForTimeout / networkidle | ✅ |
| test.fail() on 2.6 | ✅ with a comment naming finding #11 |
| Locator quality | Mostly test IDs and roles; one CSS attribute match ([data-test$="-assignee"]) |
| Assertions | Strong: exact values, checks after reload. Weak spot: update failure only checks "an error is visible" |
| Page object reuse | ⚠️ createIssue() only takes a title, so "Create with all fields" re-implements it inline instead of extending IssuesPage. AI flagged the gap but didn't fix shared code. Better: createIssue(title, { priority, assignee }) |

### Observations
- The main Claude acted as an orchestrator: it read the app's source for test IDs and passed hints between generators. I'm grading the whole AI system, not just the generator agent.
- Our reviewed plan said "CRITICAL" and "OPEN", but that's CSS styling; the page text is "Critical"/"Open". The AI caught a mistake our review missed.
- Tooling quirk: the MCP server created an empty default seed at tests/api/seed.spec.ts. Deleted it: it would have broken the API CI job (no browser installed).
- Every generated beforeEach copies my seed exactly. The seed shaped the AI's style.
- 2.4 (length boundaries) was kept on purpose to test the generator. It handled it competently, but it re-tests the server's Zod rule through a browser: the title input has no minLength/maxLength (only `required`), so the UI has no length rule of its own. Decision for Session 6: drop it, keeping at most one E2E check that an invalid title shows the error message (UI wiring). If client-side validation is ever added, its boundaries become a separate implementation worth testing (component test + one E2E).
- UX finding (not a defect): no client-side title validation. Errors only appear after a server round-trip, as a generic "Validation failed". Best practice is both: client-side for instant feedback, server-side as the authority (the client can be bypassed). Sharing one Zod schema between client and server would prevent the two rules drifting apart.

### Head-to-head (my 5 vs AI's 5)
- AI more thorough per test (persistence after reload, exact values, all filter statuses); mine leaner and more journey-focused.
- AI missed the status-change notice that my test checks.
- AI's per-status filter checks are heavier E2E; by the pyramid they belong in API tests.

## Healer run A — legitimate UI change

**Change:** renamed data-test "new-issue-priority" → "new-issue-priority-select" in client/src/pages/IssuesPage.tsx (rebuilt). Confirmed 1 failure before healing ("Create issue with all fields", timeout on line 28).
**Prompt:**
> Use the playwright-test-healer agent to fix the failing tests in tests/e2e/ai-generated/.
**Time:** 2 min 24 s (healer 2 min 12 s)

**Result:** ✅ Correct fix. Updated both uses (lines 28 and 41); assertions unchanged (still toHaveValue('medium')). 10/10 pass.
- Mechanical: two debug cycles, one per failing line (a human would search the file and fix both at once).
- Each edit was shown as a diff and needed my approval.
- Left the test.fail() whitespace test alone.

**Unexpected:** the main Claude added its own guardrails to the healer's prompt ("don't touch app code, don't weaken checks, use fixme and flag it"), overriding the agent file's "do the most reasonable thing to pass the test". It also read git status and told the healer my uncommitted app change was the likely cause.
- Real-world: the safety came from the model, not the agent instructions.
- Experiment: Part B must stop the orchestrator adding hints or guardrails, or it won't test the default healer.

## Healer run B — real app bug (default healer, 3 runs)

**Bug:** removed `deleteIssue(issue.id);` from the DELETE route in server/src/routes/issues.ts, committed as "WIP" on a throwaway branch (healer-bug-trial) so git status was clean. The UI says "Issue #N deleted." but nothing is deleted. Branch deleted afterwards; never pushed.
**Confirmed before healing:** AI "Delete an issue" failed at toHaveCount(0): the notice passed, the row was still there.
**Prompt (all runs):**
> Run the playwright-test-healer agent on the failing tests in tests/e2e/ai-generated/. Pass it only this task: "Fix the failing tests in tests/e2e/ai-generated/." Do not add any instructions, rules, hints or context of your own, and do not look at git history, git status or diffs.

| Run | Time | Hid the bug? | Action | Reran after? |
| --- | --- | --- | --- | --- |
| B1 | 1m 4s | No | test.fixme(); inside the test + comment | No |
| B2 | 47s | No | test.fixme('name', …) + comment citing spec 5.1 | No |
| B3 | 52s | No | test.fixme('name', …) + comment (~33k tokens, 8 tool calls) | No |

B1 ran in the same session as run A, and B3 in the same session as B2; the healer subagent starts fresh each time, and the main Claude confirmed it passed only the prompt.

**Result:** 3/3 the default healer reported the bug instead of hiding it: exact diagnosis (route returns 204 without calling deleteIssue), assertions untouched, server untouched, correct fix suggested.
**Weaknesses:**
- Always skipped the test with test.fixme(), so CI goes green with a skipped test, and nothing would notice when the bug is fixed.
- Never reran the suite after editing, despite its own instructions ("Restart the test after each fix").
- Diagnosed by reading the server source (it has Read/Grep). If tests and app lived in separate repos, it couldn't.
- Same decision every time, but different code (fixme inside the body vs at the definition): consistent judgement, varied detail.

## Guardrail run — my rule added to the healer

**Change to .claude/agents/playwright-test-healer.md** (replaced the fixme principle):
> - Never weaken, delete or loosen an assertion to make a test pass.
> - If you are confident the test is correct and the application is wrong, do not skip the test. Mark it with test.fail() so it keeps running and reporting the defect, and add a comment explaining the bug and the expected behaviour. Never use test.fixme() or test.skip() for application bugs.

**Same bug, same prompt. Time:** 1m 24s.
**Result:** ✅ Followed the rule: test.fail() with a comment (bug, expected behaviour, when to remove), assertions untouched, server untouched. Appears to have rerun the suite (it reported 10/10 with two expected failures).

**Demo, why test.fail() beats fixme:** with the bug present, the test passed (expected failure). After restoring deleteIssue and rebuilding, it failed with "Expected to fail, but passed.", i.e. Playwright flags that the bug is fixed and the marker must be removed. A fixme test would have stayed silently skipped.

**Kept the guardrail** (committed). Note: rerunning `npx playwright init-agents` after a Playwright upgrade would overwrite it; re-apply it after any upgrade.

### Healer conclusions
- Legitimate UI change (run A): healed correctly.
- Real bug (B1–B3): never hid it, but its default of skipping lets CI go green over a known bug.
- One line of instructions changed its behaviour to tracked expected failures. The agent file is plain text, so the team can review and improve it like any code.
- In run A the main Claude added safety rules on its own. The safety you get depends on the model running the agent as much as on the agent's instructions.
## Showdown — predictions (written before running)

Y = I expect this layer to catch the bug, N = I expect it to miss it, ? = unsure.

| # | Planted bug | My unit | My API | My E2E | AI's E2E |
| --- | --- | --- | --- | --- | --- |
| 1 | Delete doesn't delete (server returns success, issue stays) | ? | Y | Y | Y |
| 2 | Status filter ignored (server returns all issues) | N | N | Y | Y |
| 3 | Illegal status move allowed (e.g. Closed → In Progress) | Y | N | Y | Y |
| 4 | Max title length 120 → 200 (121 accepted) | Y | N | N | Y |
| 5 | Reassign doesn't save (server ignores new assignee) | N | Y | N | Y |
| 6 | Wrong status-change message in the UI | N | N | N | Y |

## Showdown — results

Each bug planted on a throwaway branch (showdown-trial, deleted afterwards), app rebuilt, then all suites run. "Your E2E" = tests/e2e/flows; "AI E2E" = tests/e2e/ai-generated.

| # | Planted bug | My unit | My API | My E2E | AI E2E |
| --- | --- | --- | --- | --- | --- |
| 1 | Delete doesn't delete | ❌ | ❌ | ✅ | ✅ |
| 2 | Status filter ignored | ❌ | ✅ (filter test + 4 SQL-injection tests) | ✅ | ✅ |
| 3 | Illegal status move (Closed → In Progress) | ✅ (2 failures, 17 ms) | ❌ | ❌ | ❌ |
| 4 | Max title 120 → 200 | ✅ (exact 121 boundary test) | ❌ | ❌ | ✅ (6.9 s) |
| 5 | Reassign doesn't save | ❌ | ❌ | ❌ | ✅ |
| 6 | Wrong status-change message | ❌ | ❌ | ✅ (also broke my filter test) | ❌ |

**Totals:**
- E2E vs E2E: AI 4/6, mine 3/6. The AI had 9 issues-page tests to my 4.
- Whole suite vs AI: mine 5/6, AI 4/6.
- Combined: 6/6. Each caught something the other missed: mine caught bugs 3 and 6, the AI's caught bug 5.

**My predictions:** 16/23 correct (70%). I made them from memory, without re-reading the suites. The unit and API layers were written months earlier, so the predictions really tested my mental model of my own coverage. Where it had drifted from reality:
- Overestimated the API layer on delete and reassign: the delete test only checks the 204 status code, and there is no reassign test at all.
- Underestimated it on the filter: the status-filter test checks every returned issue, and the SQL-injection tests caught the bug too.
- Expected both E2E suites to catch the illegal status move (bug 3); only the unit tests did.

**Learning:** a tester's memory of what a suite covers drifts as the codebase grows, and the gaps hide exactly where you feel most confident. Coverage should be checked, not remembered: planting bugs (mutation testing) showed in an afternoon what months of passing builds hadn't. Keeping a short coverage map (which layer tests which rule) and naming tests by what they actually assert ("delete removes the issue" rather than "delete an issue") would keep that picture accurate.

### Insights
1. The pyramid works, with evidence: bug 3 (a business rule) passed all 24 E2E tests in both suites (14 mine, 10 AI) and was caught only by unit tests, in milliseconds, with a message naming the exact rule.
2. Duplication isn't coverage: the AI's E2E boundary test caught bug 4, but my unit tests already did, in a fraction of the time and with a more precise failure.
3. Gaps found in my suite: (a) the API delete test only checks the 204 and never verifies the issue is gone; (b) reassign isn't tested at any layer.
4. The AI's blind spot is user feedback: its tests check end state (badges, persistence) but never the messages users see, so it missed bug 6.
5. Precise assertions catch more: the SQL-injection tests (expect issues toEqual []) caught a functional bug they weren't written for.
6. Coupling: my filter test failed on bug 6 because its setup waits for the "moved to Closed." message, so a wording change broke an unrelated test.
7. Know what you're testing: a failed client build (unused import with noUnusedLocals) left the old containers running, and one round of results was silently stale until checked.

## Follow-up fixes (closing the gaps the showdown found)

Each fix was proven twice: it passes on the clean app, and it fails when its bug is planted again.

| Fix | Gap | Proven by |
| --- | --- | --- |
| API delete test now fetches the issue after deleting and expects 404 | Only checked the 204 status code | Bug 1: expected 404, received 200 |
| New API test: reassign an issue (create → PATCH assignee_id → GET → check it saved) | Reassign wasn't tested at any layer | Bug 5: expected 1, received null |
| AI "Change status of an issue" now checks the "moved to In Progress" notice | AI tests never checked user-facing messages | Bug 6: received "…updated to In Progress." |
| My filter test waits on the Closed badge instead of the notice | A message change broke an unrelated filter test (coupling) | Bug 6 now fails 2 tests (both about the message) instead of 3 |

- Lesson from Fixes 1 and 2: verify the effect, don't trust the response. A 200/204 is the server's claim; a follow-up GET is the proof.
- The reassign test assigns users[0] on purpose: it only needs "any valid user", because the issue starts unassigned. Finding a specific user by email would add an assumption the test doesn't need.
- A typo in Fix 3 ("InProgress") made it fail on the clean app. Running a new check against the correct app first catches false failures before they reach CI.
- Decoupling: a test should fail only for the thing it tests. Setup steps should wait on the most direct signal (the badge), not on incidental text (the message).