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