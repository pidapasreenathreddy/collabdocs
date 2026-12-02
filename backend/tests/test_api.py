
import pytest

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db
from app.models import User


@pytest.fixture
def client(tmp_path):
    database_path = tmp_path / "test_collabdocs.db"

    engine = create_engine(
        f"sqlite:///{database_path}",
        connect_args={"check_same_thread": False},
    )

    TestSession = sessionmaker(
        bind=engine,
        autocommit=False,
        autoflush=False,
    )

    Base.metadata.create_all(bind=engine)

    with TestSession() as db:
        db.add_all([
            User(
                id=1,
                name="Alice",
                email="alice@test.com",
            ),
            User(
                id=2,
                name="Bob",
                email="bob@test.com",
            ),
            User(
                id=3,
                name="Charlie",
                email="charlie@test.com",
            ),
        ])
        db.commit()

    def override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    try:
        # Seed data is managed by this isolated fixture,
        # so the production lifespan is not invoked.
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


ALICE = {"X-User-ID": "1"}
BOB = {"X-User-ID": "2"}
CHARLIE = {"X-User-ID": "3"}


def create_document(client):
    response = client.post(
        "/api/documents",
        json={"title": "Project Proposal"},
        headers=ALICE,
    )

    assert response.status_code == 201

    return response.json()["id"]


# 1. Application health

def test_health_check(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


# 2. Document creation and ownership

def test_create_document(client):
    response = client.post(
        "/api/documents",
        json={"title": "Project Proposal"},
        headers=ALICE,
    )

    assert response.status_code == 201

    document = response.json()

    assert document["title"] == "Project Proposal"
    assert document["owner_id"] == 1
    assert document["permission"] == "owner"


# 3. Rename, save and reopen

def test_update_and_reopen_document(client):
    document_id = create_document(client)

    content = {
        "type": "doc",
        "content": [
            {
                "type": "paragraph",
                "content": [
                    {
                        "type": "text",
                        "text": "Formatted text",
                        "marks": [
                            {"type": "bold"},
                            {"type": "italic"},
                            {"type": "underline"},
                        ],
                    }
                ],
            }
        ],
    }

    response = client.patch(
        f"/api/documents/{document_id}",
        json={
            "title": "Updated Proposal",
            "content": content,
        },
        headers=ALICE,
    )

    assert response.status_code == 200

    reopened = client.get(
        f"/api/documents/{document_id}",
        headers=ALICE,
    )

    assert reopened.status_code == 200
    assert reopened.json()["title"] == "Updated Proposal"
    assert reopened.json()["content"] == content


# 4. Invalid title validation

def test_reject_empty_title(client):
    response = client.post(
        "/api/documents",
        json={"title": "   "},
        headers=ALICE,
    )

    assert response.status_code == 422


# 5. Unauthorized document access

def test_unshared_document_is_inaccessible(client):
    document_id = create_document(client)

    response = client.get(
        f"/api/documents/{document_id}",
        headers=BOB,
    )

    assert response.status_code == 403

    documents = client.get(
        "/api/documents",
        headers=BOB,
    )

    assert documents.json() == []


# 6. Editor access and shared document visibility

def test_editor_can_update_shared_document(client):
    document_id = create_document(client)

    response = client.post(
        f"/api/documents/{document_id}/shares",
        json={
            "user_id": 2,
            "permission": "editor",
        },
        headers=ALICE,
    )

    assert response.status_code == 200

    documents = client.get(
        "/api/documents",
        headers=BOB,
    ).json()

    assert len(documents) == 1
    assert documents[0]["permission"] == "editor"

    response = client.patch(
        f"/api/documents/{document_id}",
        json={"title": "Reviewed by Bob"},
        headers=BOB,
    )

    assert response.status_code == 200

    document = client.get(
        f"/api/documents/{document_id}",
        headers=ALICE,
    ).json()

    assert document["title"] == "Reviewed by Bob"


# 7. Viewer cannot modify a document

def test_viewer_cannot_edit(client):
    document_id = create_document(client)

    response = client.post(
        f"/api/documents/{document_id}/shares",
        json={
            "user_id": 3,
            "permission": "viewer",
        },
        headers=ALICE,
    )

    assert response.status_code == 200

    response = client.get(
        f"/api/documents/{document_id}",
        headers=CHARLIE,
    )

    assert response.status_code == 200
    assert response.json()["permission"] == "viewer"

    response = client.patch(
        f"/api/documents/{document_id}",
        json={"title": "Unauthorized update"},
        headers=CHARLIE,
    )

    assert response.status_code == 403


# 8. Only the owner can grant access

def test_editor_cannot_share(client):
    document_id = create_document(client)

    client.post(
        f"/api/documents/{document_id}/shares",
        json={
            "user_id": 2,
            "permission": "editor",
        },
        headers=ALICE,
    )

    response = client.post(
        f"/api/documents/{document_id}/shares",
        json={
            "user_id": 3,
            "permission": "editor",
        },
        headers=BOB,
    )

    assert response.status_code == 403


# 9. Revoking access

def test_revoke_access(client):
    document_id = create_document(client)

    client.post(
        f"/api/documents/{document_id}/shares",
        json={
            "user_id": 2,
            "permission": "editor",
        },
        headers=ALICE,
    )

    response = client.delete(
        f"/api/documents/{document_id}/shares/2",
        headers=ALICE,
    )

    assert response.status_code == 200

    response = client.get(
        f"/api/documents/{document_id}",
        headers=BOB,
    )

    assert response.status_code == 403

    response = client.get(
        "/api/documents",
        headers=BOB,
    )

    assert response.json() == []


# 10. Markdown file import

def test_markdown_import(client):
    response = client.post(
        "/api/import",
        files={
            "file": (
                "meeting.md",
                b"# Meeting Notes\n\nTeam discussion.",
                "text/markdown",
            )
        },
        headers=ALICE,
    )

    assert response.status_code == 201

    document = response.json()

    assert document["title"] == "meeting"
    assert document["owner_id"] == 1

    first_node = document["content"]["content"][0]

    assert first_node["type"] == "heading"
    assert first_node["attrs"]["level"] == 1


# 11. Unsupported file rejection

def test_reject_unsupported_file(client):
    response = client.post(
        "/api/import",
        files={
            "file": (
                "sample.pdf",
                b"unsupported content",
                "application/pdf",
            )
        },
        headers=ALICE,
    )

    assert response.status_code == 400


# 12. File size validation

def test_reject_oversized_file(client):
    response = client.post(
        "/api/import",
        files={
            "file": (
                "large.txt",
                b"x" * 1_000_001,
                "text/plain",
            )
        },
        headers=ALICE,
    )

    assert response.status_code == 413
