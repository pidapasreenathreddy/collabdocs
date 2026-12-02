
from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    CheckConstraint,
)
from sqlalchemy.orm import relationship

from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, nullable=False)

    documents = relationship(
        "Document",
        back_populates="owner"
    )


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(
        String(200),
        nullable=False,
        default="Untitled Document"
    )

    content = Column(
        Text,
        nullable=False,
        default='{"type":"doc","content":[{"type":"paragraph"}]}'
    )

    owner_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    created_at = Column(
        DateTime(timezone=True),
        default=utc_now
    )

    updated_at = Column(
        DateTime(timezone=True),
        default=utc_now,
        onupdate=utc_now
    )

    owner = relationship(
        "User",
        back_populates="documents"
    )

    shares = relationship(
        "DocumentShare",
        back_populates="document",
        cascade="all, delete-orphan"
    )


class DocumentShare(Base):
    __tablename__ = "document_shares"

    __table_args__ = (
        UniqueConstraint(
            "document_id",
            "user_id",
            name="unique_document_share"
        ),
        CheckConstraint(
            "permission IN ('viewer', 'editor')",
            name="valid_share_permission"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    document_id = Column(
        Integer,
        ForeignKey("documents.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    permission = Column(
        String(20),
        nullable=False,
        default="editor"
    )

    created_at = Column(
        DateTime(timezone=True),
        default=utc_now
    )

    document = relationship(
        "Document",
        back_populates="shares"
    )

    user = relationship("User")
