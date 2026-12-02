
from typing import Any, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str


class DocumentCreate(BaseModel):
    title: str = Field(
        default="Untitled Document",
        min_length=1,
        max_length=200
    )

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Title cannot be empty")

        return value


class DocumentUpdate(BaseModel):
    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=200
    )

    content: dict[str, Any] | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        if value is not None:
            value = value.strip()

            if not value:
                raise ValueError("Title cannot be empty")

        return value

    @field_validator("content")
    @classmethod
    def validate_content(cls, value):
        if value is not None:
            if value.get("type") != "doc":
                raise ValueError("Invalid document structure")

            if not isinstance(value.get("content"), list):
                raise ValueError("Document content must be a list")

        return value


class ShareRequest(BaseModel):
    user_id: int = Field(gt=0)

    permission: Literal["viewer", "editor"] = "editor"
