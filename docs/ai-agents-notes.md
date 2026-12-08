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
