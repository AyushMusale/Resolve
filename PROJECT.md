# Ticket Management System — Project Overview & Initial Implementation Guide

## 1. Project Overview

Build a web-based **Ticket Management System** that allows employees to report problems and administrators to manage, assign, track, and complete those tickets.

The application has two primary user groups:

1. **Employees:** Submit tickets and view the status of tickets they have raised.
2. **Administrators:** View incoming tickets, manage their status, assign responsibility, and monitor ticket statistics.

The system should support real-time ticket updates for administrators so newly submitted tickets appear without requiring a page refresh.

The initial goal is to build a functional foundation with a clean architecture that can be extended later.

---

## 2. User Roles and Permissions

### 2.1 Employee

Employees should be able to:

- Submit a new ticket without accessing the admin dashboard.
- Provide their name, email address, and problem description.
- View tickets associated with their email address.
- Check the current status of their submitted tickets.

Employees must not be able to:
- Access the admin dashboard.
- Assign tickets.
- Change ticket status.
- Modify administrative information.

### 2.2 Administrator

Administrators should be able to:

- Log in through the admin login page.
- View all pending and assigned tickets.
- Filter tickets by date and status.
- Open individual tickets and view their details.
- Assign tickets to a responsible person.
- Change ticket status.
- View completed tickets.
- See ticket statistics and reports.

Only authorized administrators should have access to administrative functionality.

---

## 3. Application Structure

The initial application should contain the following pages.

### Public / Employee Pages

| Page | Route | Purpose |
|---|---|---|
| Ticket submission | `/` | Employee ticket submission form |
| My tickets | `/my-tickets` | View tickets submitted by an employee |

### Admin Pages

| Page | Route | Purpose |
|---|---|---|
| Admin login | `/admin` | Administrator authentication |
| Admin dashboard | `/admin/home` | View and manage active tickets |
| Admin reports | `/admin/report` | View completed tickets and statistics |

Protect all admin routes on the backend, not just through frontend navigation.

---

## 4. Core Features and Workflows

### 4.1 Ticket Submission

The homepage should contain a ticket submission form with:

- Employee name
- Employee email
- Problem description
- Submit button

On submission:

1. Validate the submitted fields.
2. Send the request to the backend.
3. Create a new ticket in the database.
4. Set its initial status to `pending`.
5. Set `assignedTo` to `null`.
6. Store the creation timestamp.
7. Notify connected administrators through a real-time event.
8. Display a success message to the employee.

The employee should not be allowed to specify administrative fields such as status or assigned person.

### 4.2 Ticket Status

Use the following initial status values:

- `pending`: Ticket has been submitted but not assigned.
- `assigned`: Ticket has been assigned to someone.
- `complete`: The reported problem has been resolved.

Expected workflow:

`pending → assigned → complete`

The backend must validate status changes. Do not rely exclusively on frontend controls.

### 4.3 Admin Dashboard

Route: `/admin/home`

The dashboard should display tickets whose status is:

- `pending`
- `assigned`

Each ticket should display useful summary information, such as:

- Ticket ID
- Employee name
- Email
- Problem description (shortened if necessary)
- Creation date
- Assigned person
- Current status

Administrators should be able to:

- Filter tickets by status.
- Filter tickets by date.
- Open a ticket to see its complete details.
- Assign a ticket to a responsible person.
- Change the ticket's status.

Ticket details should include:

- Employee name
- Employee email
- Full problem description
- Creation date
- Assigned person
- Current status

The dashboard should update when a new ticket is submitted or an existing ticket is modified.

### 4.4 Admin Reports

Route: `/admin/report`

This page should provide an overview of ticket resolution.

Display:

- Total incomplete tickets (pending + assigned).
- Total completed tickets.
- A list of completed tickets.

Completed ticket records should include relevant details such as employee name, description, assigned person, and completion status.

Statistics should be calculated from actual database records rather than hardcoded frontend values.

### 4.5 My Tickets

Route: `/my-tickets`

Employees should be able to search for their submitted tickets using their email address.

The page should:

1. Accept an email address.
2. Request matching tickets from the backend.
3. Display the matching tickets.
4. Show their current statuses.

This page is read-only for employees.

**Important security consideration:** Email-only lookup is not sufficient proof of ownership. Do not expose private ticket information merely because someone knows an email address. Implement an appropriate verification mechanism, such as an email OTP or a secure access token. If this is deferred in the first prototype, clearly isolate the lookup behind a service/API boundary so proper verification can be added without redesigning the application.

---

## 5. Data Model

Start with a `Ticket` model.

Suggested initial structure:

```ts
Ticket {
  id: string;
  name: string;
  email: string;
  problemDescription: string;
  assignedTo: string | null;
  status: "pending" | "assigned" | "complete";
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}
```

### Field explanations

| Field | Purpose |
|---|---|
| `id` | Unique ticket identifier |
| `name` | Employee's name |
| `email` | Employee's email |
| `problemDescription` | Description of the reported problem |
| `assignedTo` | Person responsible for resolving the ticket |
| `status` | Current ticket status |
| `createdAt` | Ticket creation timestamp |
| `updatedAt` | Last modification timestamp |
| `completedAt` | When the ticket was completed |

Use database-generated timestamps where supported.

For the initial version, `assignedTo` may be a string. If the project requires multiple administrators or staff members to manage assignments, consider introducing a separate user model and a proper foreign-key relationship.

Do not create unnecessary models or abstractions before the requirements demand them.

---

## 6. Authentication and Authorization

### Admin Authentication

The admin login page should contain:

- Email
- Password
- Login button

After successful authentication, redirect the administrator to `/admin/home`.

Requirements:

- Store passwords securely using an established password-hashing mechanism.
- Use secure sessions or an established authentication library.
- Protect admin API endpoints using server-side authentication checks.
- Prevent unauthorized users from accessing admin pages and data.

The initial design mentions restricting admin email addresses to the `@company.xyz` domain.

Treat this as an additional validation rule, not as authentication itself.

**Important:** A domain check alone does not establish that someone is an authorized administrator. Use an admin allowlist, database role, or another trusted authorization mechanism. Enforce this on the backend.

Do not implement a public admin registration flow unless explicitly required.

---

## 7. Real-Time Updates

Use WebSockets (Socket.IO if compatible with the existing project) for real-time administrator updates.

### Initial connection flow

1. Administrator logs in.
2. Frontend establishes a WebSocket connection.
3. Backend authenticates the connection.
4. Backend joins the administrator to an authorized admin room.
5. Dashboard loads the initial ticket list through an API.
6. Subsequent ticket changes are received through WebSocket events.

### Suggested events

| Event | Direction | Purpose |
|---|---|---|
| `ticket:created` | Server → Admin | Notify administrators of a new ticket |
| `ticket:updated` | Server → Admin | Notify administrators of ticket changes |
| `ticket:assigned` | Server → Admin | Notify administrators of assignment changes |
| `ticket:status_changed` | Server → Admin | Notify administrators of status changes |

The backend should persist changes to the database before broadcasting successful updates.

The frontend should update its local dashboard state when it receives these events.

Avoid broadcasting sensitive ticket information to unauthorized connections. Authenticate and authorize room membership on the server.

The initial API response should remain the source for loading existing records. WebSockets should supplement it, not replace it.

---

## 8. Homepage Navigation

The homepage should have a simple navigation menu with:

- Raise Ticket
- My Tickets

Expected behavior:

- **Raise Ticket:** Scrolls to the ticket submission section on the homepage.
- **My Tickets:** Navigates to `/my-tickets`.

Keep the employee experience simple. Employees should not see administrative controls.

---

## 9. Suggested API Structure

Use the following as an initial API design. Adapt route naming to the conventions of the existing project.

### Public / Employee APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/tickets` | Create a ticket |
| POST | `/api/tickets/verify` | Verify employee ticket access |
| GET | `/api/tickets/my` | Retrieve verified employee's tickets |

### Admin APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/admin/login` | Authenticate administrator |
| GET | `/api/admin/tickets` | Get active tickets with filters |
| GET | `/api/admin/tickets/:id` | Get ticket details |
| PATCH | `/api/admin/tickets/:id` | Update assignment or status |
| GET | `/api/admin/reports` | Get report statistics |
| GET | `/api/admin/reports/completed` | Get completed tickets |

All admin endpoints must require valid admin authentication and authorization.

Validate request bodies, query parameters, and ticket IDs on the backend.

---

## 10. Initial Implementation Plan

Build the project incrementally. Do not attempt to implement every feature in one step.

### Phase 1 — Project Setup and Foundation

- Inspect the existing repository and understand its framework, dependencies, and conventions.
- Check existing authentication, database, and routing implementations.
- Reuse existing infrastructure wherever possible.
- Set up the basic application structure if the repository is empty.
- Configure database connectivity.
- Create the initial Ticket model and migration.
- Verify that the application starts and database operations work.

**Deliverable:** A running application with a working database and Ticket model.

### Phase 2 — Ticket Submission

- Build the homepage.
- Implement the ticket submission form.
- Implement the ticket creation API.
- Add server-side validation.
- Persist tickets with the default `pending` status.
- Add loading, success, and error states.

**Deliverable:** An employee can submit a ticket and see it saved in the database.

### Phase 3 — Admin Authentication

- Build the admin login page.
- Implement secure authentication.
- Establish administrator authorization.
- Protect admin routes and APIs.
- Verify that unauthorized users cannot access admin data.

**Deliverable:** A working and protected admin login flow.

### Phase 4 — Admin Dashboard

- Build the admin dashboard.
- Retrieve pending and assigned tickets.
- Display ticket information.
- Implement ticket details.
- Add date and status filters.
- Implement assignment and status updates.

**Deliverable:** Administrators can manage tickets through the dashboard.

### Phase 5 — Real-Time Updates

- Integrate Socket.IO or the existing real-time infrastructure.
- Authenticate socket connections.
- Implement the admin room.
- Broadcast newly created tickets.
- Broadcast ticket assignment and status changes.
- Update the frontend without requiring manual refreshes.

**Deliverable:** The dashboard receives live ticket updates.

### Phase 6 — Employee Ticket History

- Build the My Tickets page.
- Implement secure employee verification.
- Retrieve tickets belonging to the verified employee.
- Display ticket status and details.
- Ensure that employees cannot modify tickets.

**Deliverable:** Employees can securely view their own tickets.

### Phase 7 — Reports and Final Integration

- Build the reports page.
- Calculate ticket statistics from the database.
- Display completed tickets.
- Test the complete employee and admin workflows.
- Handle errors, loading states, and empty states.
- Verify authorization and data privacy.

**Deliverable:** A functional initial version of the Ticket Management System.

---

## 11. UI/UX Expectations

Keep the interface clean, straightforward, and easy to use.

### Employee Interface

- Simple navigation.
- Clear ticket submission form.
- Useful validation messages.
- Confirmation after successful submission.
- Readable ticket history with status indicators.

### Admin Interface

- Dashboard with clear ticket summaries.
- Separate visual indicators for pending, assigned, and completed tickets.
- Easy access to ticket details.
- Clear assignment and status controls.
- Date and status filters.
- Reports with meaningful statistics.

Ensure the interface works on desktop and mobile screens.

Do not spend excessive time polishing the UI before the core functionality works.

---

## 12. Important Engineering Requirements

Follow these principles throughout implementation:

1. **Inspect before implementing.** Understand the repository before creating or modifying files.
2. **Reuse existing infrastructure.** Avoid introducing new libraries when existing dependencies already solve the problem.
3. **Separate responsibilities.** Keep database operations and business logic out of UI components and route handlers where the existing architecture supports service layers.
4. **Validate on the backend.** Frontend validation improves UX but is not a security boundary.
5. **Enforce permissions server-side.** Never trust a frontend role check or hidden button.
6. **Handle errors properly.** Provide useful error responses and frontend feedback.
7. **Keep database state authoritative.** WebSocket events must represent persisted changes.
8. **Avoid unnecessary complexity.** Implement only what is needed for the current requirements.
9. **Use migrations.** Keep the database schema version-controlled.
10. **Test incrementally.** Run relevant tests and type checks after each major phase.

---

## 13. Initial Scope Boundaries

The following features are not required for the initial version unless the existing project already supports them:

- Email notifications.
- File attachments.
- Ticket comments or chat.
- Ticket priority levels.
- Advanced analytics.
- Automated ticket assignment.
- SLA tracking.
- Multiple departments and complex permission hierarchies.

Keep the architecture open to future additions, but do not implement these features prematurely.

---

**Immediate objective: Get the project foundation running, establish the Ticket data model, and prepare the application for ticket submission and administration.**