
# AI-Native Development Workflow

## AI Tools Used

ChatGPT was used as an AI development assistant
throughout the assignment.

Visual Studio Code, Terminal, GitHub, Pytest,
and Railway were used for implementation,
execution, testing, and deployment.

## Where AI Accelerated Development

AI assistance contributed substantially to:

- Translating the assignment into implementation
  milestones and a focused MVP scope.
- Designing the database schema and REST API.
- Generating initial backend implementation code.
- Generating React and TipTap components.
- Implementing frontend API integration.
- Designing autosave and document sharing flows.
- Creating the initial CSS styling.
- Generating automated API tests.
- Preparing Docker deployment configuration.
- Troubleshooting local and cloud errors.
- Drafting technical documentation.

This reduced the time required to establish a
working full-stack implementation.

## Implementation Decisions and Revisions

Several implementation decisions were refined
during the AI-assisted workflow.

### Styling Complexity

Tailwind CSS was initially considered.

The implementation instead used plain CSS to
reduce configuration requirements and simplify
the production build.

### Editor Integration

The initial frontend encountered a missing
default export error in DocumentEditor.jsx.

The browser developer console identified the
failing module.

The editor component was corrected, and its
editable state was explicitly synchronized
with document permissions.

An empty API service file was also identified
and populated before frontend verification.

### Deployment Port Configuration

The initial public deployment returned a
502 Bad Gateway error.

Deployment logs showed that Uvicorn was
listening on port 8080 in the cloud.

The Railway networking configuration was
aligned with the actual listening port.

The public application subsequently loaded
successfully.

### Feature Prioritization

Real-time collaboration and production
authentication were deliberately excluded from
the MVP.

Instead, the implementation focused on
persistent editing, file import, document
sharing, and role-based permissions.

## Verification Process

AI-generated implementation suggestions were
not treated as proof of correctness.

The application was executed locally and
verified through browser interaction and
server logs.

Manual checks included:

- Creating and renaming documents.
- Applying rich-text formatting.
- Observing successful autosave status.
- Sharing documents with another demo user.
- Editing shared documents as Bob.
- Opening read-only documents as Charlie.
- Importing Markdown files.

The automated backend test suite was executed
using Pytest.

Results:

- 12 tests passed.
- 0 failures.
- Execution time: 0.91 seconds.
- One non-blocking deprecation warning.

Cloud deployment was verified by inspecting
Railway deployment logs and opening the
public application URL.

## Human and AI Responsibilities

ChatGPT provided substantial implementation
guidance, initial code, debugging assistance,
and documentation drafts.

I performed the local environment setup,
integrated the code, executed the application,
tested user flows, reviewed errors, ran the
automated tests, configured GitHub, and
deployed the application.

Final implementation acceptance was based on
observed execution results rather than AI
assertions.

## Remaining Limitations

The implementation does not claim production
security or simultaneous real-time editing.

The current automated test suite is focused on
backend behavior rather than comprehensive
frontend testing.

Concurrency handling, production authentication,
and additional end-to-end testing remain
important future improvements.
