
# Ajaia — AI-Native Full Stack Developer Assignment

## Project: CollabDocs

Submitted by: Sreenath Reddy Pidapa

## Live Product

https://collabdocs-production-1bf0b5f9.up.railway.app

Drive Link: https://drive.google.com/drive/folders/18wCuQGzqgcQA52v0OXvvEmgKrjVi0rOS?usp=sharing



## Source Code

The complete source code is included in the
submission folder.

GitHub repository (private):

https://github.com/pidapasreenathreddy/collabdocs

## Walkthrough Video

[INSERT WALKTHROUGH VIDEO URL]

## Google Drive Submission Folder

[INSERT GOOGLE DRIVE FOLDER URL]

## Included Materials

- Complete React frontend source code.
- Complete FastAPI backend source code.
- SQLAlchemy database models.
- Automated Pytest test suite.
- Dockerfile and deployment configuration.
- README.md with local setup instructions.
- ARCHITECTURE.md with implementation decisions.
- AI_WORKFLOW.md with AI usage and verification.
- SUBMISSION.md.
- WALKTHROUGH.txt with the video URL.
- Application and testing screenshots.

## Reviewer Access

No credentials or account registration required.

Select one of the seeded demo users from the
dropdown in the top-right corner:

- Alice
- Bob
- Charlie

Create a document as Alice and grant Bob editor
access or Charlie viewer access.

Switch between accounts to verify permissions.

## Implemented Functionality

- Document creation and renaming.
- Rich-text editing.
- Automatic and manual saving.
- Document reopening.
- SQLite persistence.
- TXT and Markdown file import.
- Document ownership.
- Document sharing.
- Owned and shared document views.
- Viewer and editor permissions.
- Access revocation.
- Document search and deletion.

## Automated Test Results

12 passed, 0 failed, 1 warning.

Execution time: 0.91 seconds.

Command:

```bash
cd backend
python -m pytest tests/test_api.py -v
```

## Deployment

The application is deployed on Railway using
a multi-stage Docker build.

The backend serves the production React frontend
and REST API through a single service.

Persistent SQLite storage is configured through
a Railway volume.

## Known Limitations

- Simulated authentication.
- No simultaneous real-time editing.
- No conflict detection for concurrent updates.
- Basic Markdown import only.
- No DOCX import.
- Limited frontend automated test coverage.
- Hosting availability subject to trial limits.

## Next Development Priorities

With another 2-4 hours, I would prioritize
concurrency protection, authenticated sessions,
browser-based automated testing, and improved
error recovery.

## Local Setup

Please refer to README.md for complete
installation, execution, testing, and Docker
instructions.
