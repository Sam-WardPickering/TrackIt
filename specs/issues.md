# TrackIt Issues Page Test Plan

## Application Overview

Test plan for /issues in TrackIt (React SPA, API under /api/issues). The page has a Create issue form (Title, Priority, Assignee, Add issue), a Filter by status select, and a list of issues. Each issue shows title, assignee, priority and status badges, a Change status select, a Reassign select and a Delete button. Seeded data is 4 issues: Login button misaligned on mobile (High, In Progress, Ada), Search returns stale results (Critical, In Progress, Unassigned), Typo in onboarding email (Low, Resolved, Moe), Dashboard slow to load with many issues (Medium, Closed, Ada). Users are admin and member, both with password Password123. There is no pagination, free-text search, sorting control, edit-title feature or detail view. Observed rules: title must be 3 to 120 characters, delete has no confirmation and shows "Issue #N deleted.", and the empty state reads "No issues found.". Data persists on the backend across runs, so a reset is needed for a fresh state.

## Test conventions (added in review)

- Place generated tests in `tests/e2e/ai-generated/`.
- Use the existing page objects in `tests/e2e/pages/` (LoginPage, IssuesPage) instead of raw locators where a page object method exists.
- Each test creates its own data. Use `uniqueTitle()` from `tests/helpers/issues.ts` for issue titles. Never rely on seeded issues or on how many issues exist.
- Tests must be safe to run in parallel: never delete or modify data the test didn't create.
- Each expectation has exactly one correct outcome.
- Never use `waitForTimeout` or `networkidle`; use web-first assertions (`expect(...).toBeVisible()`, `toHaveText`, etc.).

## Test Scenarios

### 1. Listing and Display

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.3. HTML in a title is rendered as plain text

**File:** `tests/e2e/ai-generated/listing.spec.ts`

**Steps:**
  1. Create an issue titled `<b>bold</b> & "q"` followed by a unique suffix from `uniqueTitle('html')`.
    - expect: The issue's row shows the title text literally, including `<b>bold</b>`
    - expect: The row contains no `<b>` element

### 2. Create Issue

**Seed:** `tests/e2e/seed.spec.ts`

#### 2.1. Create issue with all fields

**File:** `tests/e2e/ai-generated/create.spec.ts`

**Steps:**
  1. Enter a title from `uniqueTitle('create')`, set Priority to Critical, set Assignee to Moe Member, click Add issue.
    - expect: The notice shows 'Issue created.'
    - expect: The new issue's row shows Moe Member, CRITICAL and OPEN
    - expect: The Title field is cleared
    - expect: Priority resets to Medium

#### 2.4. Title length boundaries (3 to 120 characters)

**File:** `tests/e2e/ai-generated/create.spec.ts`

**Steps:**
  1. Submit a 2-character title 'ab'.
    - expect: 'Validation failed' is shown and 'Issue created.' is not shown
  2. Submit a 3-character title 'abc'.
    - expect: The notice shows 'Issue created.'
  3. Submit a 120-character title made by padding `uniqueTitle('max')` to exactly 120 characters.
    - expect: The notice shows 'Issue created.' and the row is visible
  4. Submit a 121-character title made by padding `uniqueTitle('over')` to exactly 121 characters.
    - expect: 'Validation failed' is shown and no row with that title exists

#### 2.6. Whitespace-only title is rejected (known defect, finding #11)

**File:** `tests/e2e/ai-generated/create.spec.ts`

**Steps:**
  1. Enter three spaces as the title and click Add issue.
    - expect: 'Validation failed' is shown and 'Issue created.' is not shown

**Note:** This currently fails because of finding #11 (the server does not trim titles). Mark the test with `test.fail()` and a comment referencing finding #11.

### 3. Filtering by Status

**Seed:** `tests/e2e/seed.spec.ts`

#### 3.1. Filter by each status

**File:** `tests/e2e/ai-generated/filter.spec.ts`

**Steps:**
  1. Create four issues with unique titles. Leave one Open, change one to In Progress, change one to In Progress then Resolved, and change one to Closed.
  2. Filter by Open, then In Progress, then Resolved, then Closed.
    - expect: For each filter, only this test's issue with that status is visible; this test's other three issues are not
  3. Filter by All.
    - expect: All four of this test's issues are visible

### 4. Status Change and Reassignment

**Seed:** `tests/e2e/seed.spec.ts`

#### 4.1. Change status of an issue

**File:** `tests/e2e/ai-generated/update.spec.ts`

**Steps:**
  1. Create an issue with a unique title, then change its status to In Progress.
    - expect: Its status badge shows IN PROGRESS
    - expect: Its status options become Resolved, Open and Closed
  2. Reload the page.
    - expect: The issue still shows IN PROGRESS

#### 4.3. Reassign an issue

**File:** `tests/e2e/ai-generated/update.spec.ts`

**Steps:**
  1. Create an issue with a unique title, then reassign it to Moe Member.
    - expect: Its assignee shows Moe Member
  2. Reload the page.
    - expect: Its assignee still shows Moe Member
  3. Reassign it to Unassigned.
    - expect: Its assignee shows Unassigned

#### 4.5. Update failure is shown to the user

**File:** `tests/e2e/ai-generated/update.spec.ts`

**Steps:**
  1. Create an issue with a unique title.
  2. Block PATCH requests to /api/issues/* (route abort), then change its status to In Progress.
    - expect: An error message is shown
    - expect: Its status badge still shows OPEN

### 5. Delete Issue

**Seed:** `tests/e2e/seed.spec.ts`

#### 5.1. Delete an issue

**File:** `tests/e2e/ai-generated/delete.spec.ts`

**Steps:**
  1. Create an issue with a unique title, then click its Delete button.
    - expect: The notice matches 'Issue #<number> deleted.'
    - expect: Its row is no longer in the list
  2. Reload the page.
    - expect: Its row is still not in the list

### 6. Auth, Roles and Session

**Seed:** `tests/e2e/seed.spec.ts`

#### 6.2. Logout

**File:** `tests/e2e/ai-generated/auth.spec.ts`

**Steps:**
  1. Click Log out.
    - expect: The URL is /login
  2. Open /issues directly.
    - expect: The user is redirected to /login

## Backlog (not generated in this run)
1.1 Seeded issues are listed · 1.2 Status options per status · 1.4 Persist after reload · 1.5 Long title layout · 2.2 Create with defaults · 2.3 Empty title (native validation) · 2.7 Every priority · 2.8 Duplicate titles · 2.9 Double submit · 3.2 Filter empty state · 3.3 Filter persists after changes · 4.2 Reopen closed issue · 4.4 Status and assignee independent · 4.6 Update deleted issue · 5.2 Delete all → empty state · 5.3 Delete in filtered view · 5.4 Delete API failure · 6.1 Unauthenticated redirect · 6.3 Member permissions · 6.4 Invalid token · 7.1 Keyboard-only create · 7.2 Accessible names