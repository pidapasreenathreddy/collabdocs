
# CollabDocs

A lightweight collaborative document editor built for
the Ajaia AI-Native Full Stack Developer Assignment.

CollabDocs provides a simple workspace where users can
create, edit, import, save, and share rich-text documents.

## Live Application

https://collabdocs-production-1bf0b5f9.up.railway.app

## Features

- Create, rename, edit, reopen, and delete documents.
- Rich-text formatting with bold, italic, underline,
  headings, bulleted lists, and numbered lists.
- Undo, redo, and strikethrough.
- Debounced autosaving and manual save.
- Persistent SQLite document storage.
- TXT and Markdown file import.
- Document search.
- Owned and shared document views.
- Owner, editor, and viewer permissions.
- Grant, update, and revoke document access.
- Responsive user interface.
- Server-side validation and error handling.

## Demo Accounts

No password or registration is required.

Use the account selector in the top-right corner.

| User | Email | Suggested demo role |
|------|-------|---------------------|
| Alice | alice@collabdocs.demo | Owner |
| Bob | bob@collabdocs.demo | Editor |
| Charlie | charlie@collabdocs.demo | Viewer |

These roles are assigned per document rather than
permanently assigned to each user.

## Technology Stack

### Frontend

- React
- Vite
- TipTap
- Axios
- Lucide React
- CSS

### Backend

- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Uvicorn

### Database and Deployment

- SQLite
- Docker
- Railway
- GitHub

## Local Setup

### Prerequisites

- Python 3.13
- Node.js 24 or compatible newer version
- npm
- Git

### 1. Backend Setup

From the project root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

For Windows, activate the virtual environment using:

```powershell
.venv\Scripts\activate
```

The backend automatically initializes the database
and seeds the three demo accounts.

Backend URL:

http://localhost:8000

API documentation:

http://localhost:8000/docs

### 2. Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm ci
npm run dev
```

Open:

http://localhost:5173

Vite proxies API requests to the FastAPI backend.

## Production Build

From the project root:

```bash
cd frontend
npm ci
npm run build
cd ../backend
source .venv/bin/activate
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Open http://localhost:8000

FastAPI serves both the compiled React frontend and
the REST API from a single service.

## Docker Deployment

From the project root:

```bash
docker build -t collabdocs .
docker run --rm -p 8000:8000 \
  -e PORT=8000 \
  -e DATABASE_URL=sqlite:////data/collabdocs.db \
  -v collabdocs-data:/data \
  collabdocs
```

Open http://localhost:8000

## Environment Variables

| Variable | Purpose |
|----------|---------|
| PORT | Application listening port in Docker |
| DATABASE_URL | Database connection string |

Without DATABASE_URL, the application uses
backend/collabdocs.db.

The Railway deployment is configured with:

- PORT=8080
- DATABASE_URL=sqlite:////data/collabdocs.db
- Persistent volume mount: /data

## Reviewer Walkthrough

1. Select Alice using the account dropdown.
2. Create a document.
3. Rename the document and add formatted text.
4. Wait for the "All changes saved" status.
5. Refresh the browser and reopen the document.
6. Share the document with Bob as an editor.
7. Switch to Bob and modify the shared document.
8. Switch back to Alice and verify the changes.
9. Share the document with Charlie as a viewer.
10. Switch to Charlie and verify read-only access.
11. Import a TXT or Markdown file.
12. Switch to Alice and revoke a user's access.

## File Import

Supported formats:

- .txt
- .md

Maximum file size: 1 MB.

Files must contain UTF-8 text.

Markdown imports preserve basic H1 and H2 headings
and paragraph structure. Full Markdown parsing and
DOCX import are outside the current scope.

## Automated Testing

From the project root:

```bash
cd backend
source .venv/bin/activate
python -m pytest tests/test_api.py -v
```

Latest local test result:

- 12 tests passed.
- 0 tests failed.
- Execution time: 0.91 seconds.
- One non-blocking Starlette deprecation warning.

The tests use isolated temporary SQLite databases.

Test coverage includes document persistence,
validation, access control, sharing, access
revocation, and file import.

## Project Structure

```text
collabdocs/
├── backend/
│   ├── app/
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── schemas.py
│   ├── tests/
│   │   └── test_api.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── package.json
│   └── vite.config.js
├── screenshots/
├── Dockerfile
├── README.md
├── ARCHITECTURE.md
├── AI_WORKFLOW.md
├── SUBMISSION.md
└── WALKTHROUGH.txt
```

## Known Limitations

- Authentication is simulated using demo user IDs.
- The application is intended for evaluation,
  not confidential or production data.
- All visitors can switch between demo accounts.
- Collaboration is based on saved document changes.
- Simultaneous real-time editing is not implemented.
- Concurrent updates may overwrite previous changes.
- Markdown import supports limited formatting.
- Automated tests focus on backend functionality.
- Cloud availability depends on Railway hosting limits.

## Future Improvements

- Production authentication and session management.
- Optimistic concurrency control.
- Real-time collaboration with WebSockets and CRDTs.
- Document version history.
- Full Markdown and DOCX import.
- Frontend end-to-end automated testing.
- Improved accessibility and keyboard navigation.
