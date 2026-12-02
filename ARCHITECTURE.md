
# CollabDocs — Architecture Note

## 1. Product Objective

Build a focused collaborative document editor that
demonstrates practical full-stack engineering within
a constrained assignment timebox.

The priority was to deliver a complete document
lifecycle rather than replicate Google Docs.

## 2. Architecture Overview

```mermaid
flowchart TD
    U[Browser / Demo User]
    F[React + TipTap]
    A[FastAPI REST API]
    V[Pydantic Validation]
    P[Document Permission Checks]
    O[SQLAlchemy ORM]
    D[(SQLite Database)]

    U --> F
    F --> A
    A --> V
    A --> P
    P --> O
    O --> D
```

The frontend and backend are independently runnable
during development.

In production, FastAPI serves the compiled React
application and REST endpoints from one Docker
container.

This reduces deployment complexity and eliminates
the need for separate production API origins.

## 3. Technology Decisions

### React and TipTap

TipTap provides an extensible rich-text editing
framework without requiring a custom editor engine.

Document content is represented as structured JSON,
allowing formatting to be preserved after saving
and reopening.

### FastAPI

FastAPI provides structured REST endpoints,
request validation, dependency injection, and
automatically generated API documentation.

### SQLAlchemy and SQLite

SQLite was selected because it is lightweight,
requires minimal configuration, and is appropriate
for the single-instance MVP.

SQLAlchemy separates the database models from the
API implementation.

## 4. Data Model

### Users

- id
- name
- email

### Documents

- id
- title
- content
- owner_id
- created_at
- updated_at

### Document Shares

- id
- document_id
- user_id
- permission
- created_at

A unique constraint prevents duplicate sharing
relationships for the same document and user.

Foreign keys maintain relationships between users,
documents, and sharing records.

## 5. Document Editing and Persistence

The editor generates structured JSON containing
paragraphs, headings, lists, and formatting marks.

The frontend schedules document updates using an
800-millisecond debounce.

A save queue serializes outgoing update requests.

Save status is displayed to users, and a failed
save can be retried.

Pending saves are flushed before switching users
or opening another document.

This reduces unnecessary network requests while
providing visible feedback about persistence.

## 6. Sharing and Authorization

The application provides three permission levels:

| Capability | Owner | Editor | Viewer |
|------------|-------|--------|--------|
| Read | Yes | Yes | Yes |
| Edit | Yes | Yes | No |
| Rename | Yes | Yes | No |
| Share | Yes | No | No |
| Revoke | Yes | No | No |
| Delete | Yes | No | No |

Permissions are checked by the backend rather
than relying only on disabled UI controls.

The frontend distinguishes owned documents
from documents shared with the current user.

Authentication is intentionally simulated through
the X-User-ID request header.

This is not a production authentication boundary.

## 7. File Import

TXT and Markdown files are converted into editable
TipTap JSON documents.

The backend validates:

- Supported file extensions.
- Maximum file size.
- UTF-8 encoding.
- Non-empty content.
- Serialized document size.

Raw uploaded files are not retained separately.

This approach delivers a useful import workflow
without introducing object storage or complex
document conversion dependencies.

## 8. Deployment Architecture

```mermaid
flowchart TD
    R[Reviewer]
    H[Railway HTTPS Domain]
    C[Docker Container]
    F[React Static Assets]
    A[FastAPI Port 8080]
    D[(SQLite Volume /data)]

    R --> H
    H --> C
    C --> F
    C --> A
    A --> D
```

The Dockerfile uses a multi-stage build.

The first stage compiles the React frontend.
The second stage installs the Python backend
and includes the compiled frontend assets.

Railway is configured to mount persistent storage
at /data for the SQLite database.

## 9. Testing Strategy

The backend test suite contains 12 automated tests
covering:

- Health checks.
- Document creation.
- Rich-text JSON persistence.
- Input validation.
- Shared document visibility.
- Editor and viewer permissions.
- Owner-only sharing.
- Access revocation.
- Markdown import.
- Unsupported file handling.
- File size limits.

All 12 tests passed locally in 0.91 seconds.

Each test receives an isolated temporary database.

Manual browser checks demonstrated document
creation, rich-text rendering, sharing,
read-only presentation, and Markdown import.

## 10. Scope and Tradeoffs

The following features were deliberately
deprioritized:

- Real-time simultaneous editing.
- CRDT or operational transformation systems.
- Production identity management.
- Comments and suggestion mode.
- Version history.
- Advanced document import and export.
- Multi-instance database architecture.

These would increase implementation complexity
without being necessary for the core assignment.

Viewer and editor permissions were included as
a small, product-relevant stretch feature.

## 11. Next 2-4 Hours

With additional development time, the priorities
would be:

1. Optimistic concurrency control to detect
   stale document updates.

2. Production-style authentication with
   authenticated sessions.

3. Browser-based end-to-end automated tests
   for editing, autosave, and sharing.

4. Improved error recovery and accessibility.

These improvements would strengthen reliability
before expanding the product feature set.
