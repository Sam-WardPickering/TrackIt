# TrackIt Issues Page Test Plan

## Application Overview

Test plan for /issues in TrackIt (React SPA, API under /api/issues). The page has a Create issue form (Title, Priority, Assignee, Add issue), a Filter by status select, and a list of issues. Each issue shows title, assignee, priority and status badges, a Change status select, a Reassign select and a Delete button. Seeded data is 4 issues: Login button misaligned on mobile (High, In Progress, Ada), Search returns stale results (Critical, In Progress, Unassigned), Typo in onboarding email (Low, Resolved, Moe), Dashboard slow to load with many issues (Medium, Closed, Ada). Users are admin and member, both with password Password123. There is no pagination, free-text search, sorting control, edit-title feature or detail view. Observed rules: title must be 3 to 120 characters, delete has no confirmation and shows "Issue #N deleted.", and the empty state reads "No issues found.". Data persists on the backend across runs, so a reset is needed for a fresh state.

## Test Scenarios

### 1. Listing and Display

**Seed:** `tests/e2e/seed.spec.ts`

#### 1.1. Seeded issues are listed with details

**File:** `tests/e2e/issues/listing.spec.ts`

**Steps:**
  1. Run the seed (log in as admin).
    - expect: URL is /issues and the heading 'Issues' is visible
    - expect: 4 list items are shown
  2. Inspect each row.
    - expect: Each row shows title, assignee (or 'Unassigned'), priority badge, status badge, Change status select, Reassign select, and Delete button
    - expect: Values match the seed data

#### 1.2. Change status options depend on current status

**File:** `tests/e2e/issues/listing.spec.ts`

**Steps:**
  1. Open the Change status select on each seeded issue.
    - expect: In Progress offers Resolved, Open, Closed
    - expect: Resolved offers Closed, Open
    - expect: Closed offers only Open
    - expect: Open offers In Progress, Closed
    - expect: Each select has a 'Change status…' placeholder selected by default

#### 1.3. Special characters and HTML in titles are rendered as text

**File:** `tests/e2e/issues/listing.spec.ts`

**Steps:**
  1. Create an issue titled '<b>bold</b> & "q"'.
    - expect: The title appears literally with no bold formatting and no injected DOM

#### 1.4. Issues persist after reload

**File:** `tests/e2e/issues/listing.spec.ts`

**Steps:**
  1. Create an issue, then reload the page.
    - expect: The new issue is still listed with the same priority, status and assignee

#### 1.5. Long valid title does not break layout

**File:** `tests/e2e/issues/listing.spec.ts`

**Steps:**
  1. Create an issue with a 120-character title.
    - expect: The issue is created and the row remains usable (Delete and selects visible, no horizontal page overflow)

### 2. Create Issue

**Seed:** `tests/e2e/seed.spec.ts`

#### 2.1. Create issue with all fields

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Enter title 'My new issue', set Priority to Critical, set Assignee to Moe Member, click Add issue.
    - expect: The issue appears in the list with Moe Member, CRITICAL, OPEN
    - expect: The Title field is cleared
    - expect: Priority resets to Medium

#### 2.2. Create issue with defaults

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Enter only a title 'Default issue' and click Add issue.
    - expect: The issue is created as Unassigned, MEDIUM, OPEN

#### 2.3. Empty title is blocked by native validation

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Click Add issue with an empty title.
    - expect: No request is sent, no issue is added, and the browser required-field validation shows

#### 2.4. Title below minimum length is rejected

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Submit titles 'a' and 'ab'.
    - expect: No issue is created and a 'Validation failed' message is shown (the API returns 400)
  2. Submit 'abc'.
    - expect: The issue is created (3 characters is the minimum)

#### 2.5. Title above maximum length is rejected

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Submit a 120-character title.
    - expect: The issue is created
  2. Submit a 121-character title (and a 300-character title).
    - expect: No issue is created and 'Validation failed' is shown

#### 2.6. Whitespace-only title (known defect)

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Enter three spaces as the title and click Add issue.
    - expect: Expected: rejected with a validation message
    - expect: Observed: a blank-titled issue is created (API returns 201)

#### 2.7. Every priority option can be created

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Create one issue each with Low, Medium, High and Critical.
    - expect: Each row shows the correct priority badge

#### 2.8. Duplicate titles are allowed

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Create two issues with the same title.
    - expect: Two separate rows exist (or a clear duplicate message if the product decides otherwise)

#### 2.9. Rapid double submit creates only one issue

**File:** `tests/e2e/issues/create.spec.ts`

**Steps:**
  1. Fill a title and double-click Add issue.
    - expect: Only one issue is created

### 3. Filtering by Status

**Seed:** `tests/e2e/seed.spec.ts`

#### 3.1. Filter by each status

**File:** `tests/e2e/issues/filter.spec.ts`

**Steps:**
  1. Select Open, In Progress, Resolved and Closed in turn.
    - expect: Only issues with the selected status are shown
    - expect: In Progress shows 2 seeded issues, Resolved 1, Closed 1
  2. Select All.
    - expect: All issues are shown again

#### 3.2. Filter empty state

**File:** `tests/e2e/issues/filter.spec.ts`

**Steps:**
  1. Select Open on a fresh seed (no Open issues).
    - expect: The text 'No issues found.' is shown and the list is empty

#### 3.3. Filter persists when status changes or an issue is created

**File:** `tests/e2e/issues/filter.spec.ts`

**Steps:**
  1. Select In Progress, then change one issue to Resolved.
    - expect: The issue disappears from the filtered view and the filter stays on In Progress
  2. With filter Closed, create a new (Open) issue.
    - expect: The new issue is not shown in the Closed view; switching to All or Open shows it

### 4. Status Change and Reassignment

**Seed:** `tests/e2e/seed.spec.ts`

#### 4.1. Change status of an issue

**File:** `tests/e2e/issues/update.spec.ts`

**Steps:**
  1. On 'Login button misaligned on mobile', choose Resolved in Change status.
    - expect: The status badge changes to RESOLVED
    - expect: The status options update to Closed and Open
    - expect: The change persists after reload

#### 4.2. Reopen a closed issue

**File:** `tests/e2e/issues/update.spec.ts`

**Steps:**
  1. On the Closed issue, choose Open.
    - expect: Status becomes OPEN

#### 4.3. Reassign an issue

**File:** `tests/e2e/issues/update.spec.ts`

**Steps:**
  1. Change the assignee of 'Search returns stale results' to Moe Member.
    - expect: The assignee label changes to Moe Member and persists after reload
  2. Change it to Unassigned.
    - expect: The label shows 'Unassigned'

#### 4.4. Status change and reassignment are independent

**File:** `tests/e2e/issues/update.spec.ts`

**Steps:**
  1. Change an issue's status and then its assignee.
    - expect: Each change keeps the other value and the priority intact

#### 4.5. Update failure handling

**File:** `tests/e2e/issues/update.spec.ts`

**Steps:**
  1. Block PUT/PATCH on /api/issues/* (route abort), then change a status.
    - expect: The UI shows an error and does not show the new status as saved

#### 4.6. Stale item updated after another session deleted it

**File:** `tests/e2e/issues/update.spec.ts`

**Steps:**
  1. Delete an issue through the API, then change its status in the UI.
    - expect: A graceful error is shown with no crash

### 5. Delete Issue

**Seed:** `tests/e2e/seed.spec.ts`

#### 5.1. Delete an issue

**File:** `tests/e2e/issues/delete.spec.ts`

**Steps:**
  1. Click Delete on 'Typo in onboarding email'.
    - expect: The row is removed immediately with no confirmation dialog
    - expect: A status message such as 'Issue #N deleted.' is shown
    - expect: The issue stays gone after reload

#### 5.2. Delete all issues shows empty state

**File:** `tests/e2e/issues/delete.spec.ts`

**Steps:**
  1. Delete all four seeded issues.
    - expect: 'No issues found.' is shown and the filter and create form remain usable

#### 5.3. Delete within a filtered view

**File:** `tests/e2e/issues/delete.spec.ts`

**Steps:**
  1. Filter by Closed and delete the only item.
    - expect: The empty state shows, and switching to All shows the remaining 3 issues

#### 5.4. Delete API failure

**File:** `tests/e2e/issues/delete.spec.ts`

**Steps:**
  1. Abort DELETE /api/issues/* and click Delete.
    - expect: An error is displayed and the row remains

### 6. Auth, Roles and Session

**Seed:** `tests/e2e/seed.spec.ts`

#### 6.1. Unauthenticated access redirects to login

**File:** `tests/e2e/issues/auth.spec.ts`

**Steps:**
  1. In a fresh context, open /issues directly.
    - expect: The user is redirected to /login

#### 6.2. Logout

**File:** `tests/e2e/issues/auth.spec.ts`

**Steps:**
  1. Click Log out.
    - expect: The user lands on /login and opening /issues redirects back to /login

#### 6.3. Member user sees and can use the issues page

**File:** `tests/e2e/issues/auth.spec.ts`

**Steps:**
  1. Log in as member@trackit.test.
    - expect: The issues list and create form are visible
    - expect: Observation: Delete and Reassign controls are available to the member (confirm whether this is intended)

#### 6.4. Expired or invalid token

**File:** `tests/e2e/issues/auth.spec.ts`

**Steps:**
  1. Corrupt the stored auth token and reload /issues.
    - expect: The user is redirected to /login or shown an error, and no data is exposed

### 7. Accessibility and Keyboard

**Seed:** `tests/e2e/seed.spec.ts`

#### 7.1. Form can be completed by keyboard

**File:** `tests/e2e/issues/a11y.spec.ts`

**Steps:**
  1. Tab to Title, type, Tab to Priority and Assignee (use arrow keys), then press Enter on Add issue.
    - expect: The issue is created and every control has a visible focus state

#### 7.2. Controls have accessible names

**File:** `tests/e2e/issues/a11y.spec.ts`

**Steps:**
  1. Inspect the accessibility tree.
    - expect: Each row's selects and Delete button are labelled with the issue title
    - expect: Status messages are announced (role status or alert)
