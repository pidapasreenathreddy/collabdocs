
import json
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    Header,
    UploadFile,
    File,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import or_, select

from .database import Base, engine, SessionLocal, get_db
from .models import User, Document, DocumentShare
from .schemas import (
    UserResponse,
    DocumentCreate,
    DocumentUpdate,
    ShareRequest,
)


# --------------------------------------------------
# Application startup and demo users
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        demo_users = [
            ("Alice", "alice@collabdocs.demo"),
            ("Bob", "bob@collabdocs.demo"),
            ("Charlie", "charlie@collabdocs.demo"),
        ]

        for name, email in demo_users:
            existing = db.query(User).filter(
                User.email == email
            ).first()

            if not existing:
                db.add(User(name=name, email=email))

        db.commit()

    yield


app = FastAPI(
    title="CollabDocs API",
    description="Collaborative document editing and sharing",
    version="1.0.0",
    lifespan=lifespan,
)


# --------------------------------------------------
# CORS configuration
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# Demo authentication
# --------------------------------------------------

def get_current_user(
    x_user_id: int = Header(..., alias="X-User-ID"),
    db: Session = Depends(get_db),
):
    user = db.get(User, x_user_id)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid demo user"
        )

    return user


# --------------------------------------------------
# Permission helpers
# --------------------------------------------------

def get_permission(document, user, db):
    if document.owner_id == user.id:
        return "owner"

    share = db.query(DocumentShare).filter(
        DocumentShare.document_id == document.id,
        DocumentShare.user_id == user.id,
    ).first()

    return share.permission if share else None


def get_accessible_document(document_id, user, db):
    document = db.get(Document, document_id)

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    permission = get_permission(document, user, db)

    if permission is None:
        raise HTTPException(
            status_code=403,
            detail="You do not have access to this document"
        )

    return document, permission


def serialize_document(document, permission):
    return {
        "id": document.id,
        "title": document.title,
        "content": json.loads(document.content),
        "owner_id": document.owner_id,
        "owner_name": document.owner.name,
        "permission": permission,
        "created_at": document.created_at.isoformat(),
        "updated_at": document.updated_at.isoformat(),
    }


# --------------------------------------------------
# Health check
# --------------------------------------------------

@app.get("/api/health")
def health_check():
    return {"status": "healthy"}


# --------------------------------------------------
# User endpoints
# --------------------------------------------------

@app.get("/api/users", response_model=list[UserResponse])
def list_users(db: Session = Depends(get_db)):
    return db.query(User).order_by(User.id).all()


@app.get("/api/me", response_model=UserResponse)
def get_me(user: User = Depends(get_current_user)):
    return user


# --------------------------------------------------
# Document endpoints
# --------------------------------------------------

@app.get("/api/documents")
def list_documents(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    shared_ids = select(DocumentShare.document_id).where(
        DocumentShare.user_id == user.id
    )

    documents = db.query(Document).filter(
        or_(
            Document.owner_id == user.id,
            Document.id.in_(shared_ids),
        )
    ).order_by(Document.updated_at.desc()).all()

    return [
        serialize_document(
            document,
            get_permission(document, user, db)
        )
        for document in documents
    ]


@app.post("/api/documents", status_code=201)
def create_document(
    payload: DocumentCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document = Document(
        title=payload.title,
        owner_id=user.id,
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return serialize_document(document, "owner")


@app.get("/api/documents/{document_id}")
def get_document(
    document_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document, permission = get_accessible_document(
        document_id, user, db
    )

    return serialize_document(document, permission)


@app.patch("/api/documents/{document_id}")
def update_document(
    document_id: int,
    payload: DocumentUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document, permission = get_accessible_document(
        document_id, user, db
    )

    if permission not in ("owner", "editor"):
        raise HTTPException(
            status_code=403,
            detail="You have read-only access"
        )

    if payload.title is not None:
        document.title = payload.title

    if payload.content is not None:
        content = json.dumps(payload.content)

        if len(content.encode("utf-8")) > 2_000_000:
            raise HTTPException(
                status_code=413,
                detail="Document is too large"
            )

        document.content = content

    db.commit()
    db.refresh(document)

    return serialize_document(document, permission)


@app.delete("/api/documents/{document_id}")
def delete_document(
    document_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document, permission = get_accessible_document(
        document_id, user, db
    )

    if permission != "owner":
        raise HTTPException(
            status_code=403,
            detail="Only the owner can delete a document"
        )

    db.delete(document)
    db.commit()

    return {"message": "Document deleted"}


# --------------------------------------------------
# File import
# --------------------------------------------------

@app.post("/api/import", status_code=201)
async def import_document(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filename = file.filename or "Untitled.txt"
    extension = Path(filename).suffix.lower()

    if extension not in (".txt", ".md"):
        raise HTTPException(
            status_code=400,
            detail="Only TXT and Markdown files are supported"
        )

    raw = await file.read(1_000_001)

    if len(raw) > 1_000_000:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 1 MB"
        )

    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="File must contain UTF-8 text"
        )

    if not text.strip():
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty"
        )

    nodes = []

    for line in text.splitlines():
        if not line.strip():
            nodes.append({"type": "paragraph"})
            continue

        if extension == ".md" and line.startswith("# "):
            nodes.append({
                "type": "heading",
                "attrs": {"level": 1},
                "content": [
                    {"type": "text", "text": line[2:]}
                ],
            })

        elif extension == ".md" and line.startswith("## "):
            nodes.append({
                "type": "heading",
                "attrs": {"level": 2},
                "content": [
                    {"type": "text", "text": line[3:]}
                ],
            })

        else:
            nodes.append({
                "type": "paragraph",
                "content": [
                    {"type": "text", "text": line}
                ],
            })

    content = {
        "type": "doc",
        "content": nodes
    }

    serialized = json.dumps(content)

    if len(serialized.encode("utf-8")) > 2_000_000:
        raise HTTPException(
            status_code=413,
            detail="Imported document is too large"
        )

    document = Document(
        title=Path(filename).stem.strip()[:200]
        or "Imported Document",
        content=serialized,
        owner_id=user.id,
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return serialize_document(document, "owner")


# --------------------------------------------------
# Sharing endpoints
# --------------------------------------------------

@app.get("/api/documents/{document_id}/shares")
def list_shares(
    document_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document, permission = get_accessible_document(
        document_id, user, db
    )

    if permission != "owner":
        raise HTTPException(
            status_code=403,
            detail="Only the owner can manage sharing"
        )

    return [
        {
            "user_id": share.user_id,
            "name": share.user.name,
            "email": share.user.email,
            "permission": share.permission,
        }
        for share in document.shares
    ]


@app.post("/api/documents/{document_id}/shares")
def share_document(
    document_id: int,
    payload: ShareRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document, permission = get_accessible_document(
        document_id, user, db
    )

    if permission != "owner":
        raise HTTPException(
            status_code=403,
            detail="Only the owner can share this document"
        )

    recipient = db.get(User, payload.user_id)

    if not recipient:
        raise HTTPException(
            status_code=404,
            detail="Recipient not found"
        )

    if recipient.id == user.id:
        raise HTTPException(
            status_code=400,
            detail="You already own this document"
        )

    share = db.query(DocumentShare).filter(
        DocumentShare.document_id == document_id,
        DocumentShare.user_id == recipient.id,
    ).first()

    if share:
        share.permission = payload.permission
    else:
        db.add(DocumentShare(
            document_id=document_id,
            user_id=recipient.id,
            permission=payload.permission,
        ))

    db.commit()

    return {
        "message": "Sharing permission updated",
        "user_id": recipient.id,
        "permission": payload.permission,
    }


@app.delete("/api/documents/{document_id}/shares/{user_id}")
def revoke_share(
    document_id: int,
    user_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    document, permission = get_accessible_document(
        document_id, user, db
    )

    if permission != "owner":
        raise HTTPException(
            status_code=403,
            detail="Only the owner can revoke access"
        )

    share = db.query(DocumentShare).filter(
        DocumentShare.document_id == document_id,
        DocumentShare.user_id == user_id,
    ).first()

    if not share:
        raise HTTPException(
            status_code=404,
            detail="Sharing permission not found"
        )

    db.delete(share)
    db.commit()

    return {"message": "Access revoked"}


# --------------------------------------------------
# Serve production frontend when available
# --------------------------------------------------

frontend_dist = (
    Path(__file__).resolve().parents[2]
    / "frontend"
    / "dist"
)

if frontend_dist.exists():
    app.mount(
        "/",
        StaticFiles(directory=frontend_dist, html=True),
        name="frontend",
    )
