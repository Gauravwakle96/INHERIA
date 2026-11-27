"""Authentication endpoints with narrow response schemas and opaque cookie sessions."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import Organisation, User
from app.security import (
    COOKIE_NAME,
    create_session,
    current_user,
    hash_password,
    login_rate_limit,
    user_payload,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
Db = Annotated[Session, Depends(get_db)]
Current = Annotated[User, Depends(current_user)]


class PublicUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    org_id: str
    name: str
    email: str
    title: str
    role: str


class SessionResponse(BaseModel):
    user: PublicUser
    csrf_token: str


class LoginBody(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=1024)


class RegisterBody(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=12, max_length=1024)
    organisation: str = Field(min_length=2, max_length=150)

    @field_validator("name", "organisation")
    @classmethod
    def meaningful_label(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Use at least two visible characters")
        return value


class DemoBody(BaseModel):
    user_id: str = Field(min_length=1, max_length=36)


@router.get("/judge-demo")
def judge_demo_info():
    return {
        "enabled": settings.judge_demo_enabled,
        "expires_hours": settings.judge_demo_hours,
        "modes": ["completed", "fresh"],
    }


@router.get("/judge-demo/preview")
def judge_demo_preview():
    from app.completed_demo import public_case_study_preview

    return public_case_study_preview()


@router.get("/judge-demo/local-exercise")
def local_exercise_record():
    from pathlib import Path

    from fastapi.responses import FileResponse

    path = Path(__file__).parents[1] / "data" / "local-operational-exercise.md"
    if not path.exists():
        raise HTTPException(404, "Local exercise evidence is not available.")
    return FileResponse(path, media_type="text/markdown", filename="Executed-local-test-evidence.md")


class JudgeDemoStart(BaseModel):
    mode: Literal["fresh", "completed"] = "fresh"


@router.post("/judge-demo/start", response_model=SessionResponse, status_code=201)
def judge_demo_start(request: Request, response: Response, db: Db, payload: JudgeDemoStart | None = None):
    from app.judge_demo import VISIT_COOKIE, create_demo

    login_rate_limit(request)
    if not settings.judge_demo_enabled:
        raise HTTPException(404, "Judge demo is unavailable")
    person, token = create_demo(db, payload.mode if payload else "fresh")
    response.set_cookie(
        VISIT_COOKIE,
        token,
        httponly=True,
        secure=settings.secure_cookies,
        samesite="strict",
        max_age=settings.judge_demo_hours * 3600,
        path="/",
    )
    return create_session(db, person, response, request)


@router.get("/judge-demo/people", response_model=list[PublicUser])
def judge_demo_people(request: Request, db: Db, user: Current):
    from app.judge_demo import PEOPLE, visitor

    visit = visitor(db, request)
    if not settings.judge_demo_enabled or user.org_id != visit.org_id:
        raise HTTPException(404, "No active judge demo")
    return list(
        db.scalars(
            select(User)
            .where(
                User.org_id == visit.org_id,
                User.active.is_(True),
                User.title.in_([p[1] for p in PEOPLE]),
                User.email.like("%@judge.inheria.example"),
            )
            .order_by(User.name)
        )
    )


@router.post("/judge-demo/switch", response_model=SessionResponse)
def judge_demo_switch(body: DemoBody, request: Request, response: Response, db: Db, user: Current):
    from app.judge_demo import PEOPLE, visitor

    login_rate_limit(request)
    visit = visitor(db, request)
    person = db.get(User, body.user_id)
    if (
        not settings.judge_demo_enabled
        or user.org_id != visit.org_id
        or not person
        or not person.active
        or person.org_id != visit.org_id
        or person.title not in {p[1] for p in PEOPLE}
        or not person.email.endswith("@judge.inheria.example")
    ):
        raise HTTPException(404, "This persona is unavailable in your demo")
    return create_session(db, person, response, request)


@router.get("/demo-users", response_model=list[PublicUser])
def demo_users(db: Db):
    if not settings.demo_mode:
        raise HTTPException(404, "Demonstration accounts are disabled")
    return db.scalars(
        select(User)
        .join(Organisation, Organisation.id == User.org_id)
        .where(Organisation.is_demo.is_(True), User.active.is_(True), User.email.like("%@nexora.example"))
        .order_by(User.name)
    ).all()


@router.post("/demo-login", response_model=SessionResponse)
def demo_login(body: DemoBody, request: Request, response: Response, db: Db):
    login_rate_limit(request)
    if not settings.demo_mode:
        raise HTTPException(404, "Demonstration accounts are disabled")
    user = db.get(User, body.user_id)
    org = db.get(Organisation, user.org_id) if user else None
    if (
        not user
        or not user.active
        or not org
        or not org.is_demo
        or not user.email.endswith("@nexora.example")
    ):
        raise HTTPException(403, "This account is not an authorised demonstration identity")
    return create_session(db, user, response, request)


@router.post("/login", response_model=SessionResponse)
def login(body: LoginBody, request: Request, response: Response, db: Db):
    login_rate_limit(request)
    user = db.scalar(select(User).where(User.email == str(body.email).lower()))
    # Use a dummy hash to avoid the fast missing-user branch exposing account existence.
    encoded = user.password_hash if user else _dummy_hash
    valid = verify_password(encoded, body.password)
    if not valid or not user or not user.active:
        raise HTTPException(401, "Email or password is incorrect")
    return create_session(db, user, response, request)


@router.post("/register", response_model=SessionResponse, status_code=201)
def register(body: RegisterBody, request: Request, response: Response, db: Db):
    login_rate_limit(request)
    org = Organisation(name=body.organisation.strip(), industry="technology", is_demo=False)
    db.add(org)
    db.flush()
    user = User(
        org_id=org.id,
        name=body.name.strip(),
        email=str(body.email).lower(),
        password_hash=hash_password(body.password),
        role="admin",
        title="Organisation Administrator",
    )
    db.add(user)
    try:
        db.flush()
        return create_session(db, user, response, request)
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "An account with that email already exists") from None


@router.get("/me", response_model=SessionResponse)
def me(request: Request, user: Current):
    return {"user": user_payload(user), "csrf_token": request.state.session_record.csrf_token}


@router.post("/logout")
def logout(request: Request, response: Response, db: Db, user: Current):
    db.delete(request.state.session_record)
    db.commit()
    response.delete_cookie(
        COOKIE_NAME, path="/", secure=settings.secure_cookies, httponly=True, samesite="strict"
    )
    return {"ok": True}


_dummy_hash = hash_password("timing-only-not-a-login-credential")
