from __future__ import annotations

import datetime
import hashlib
import hmac
import secrets

from sqlalchemy import Column, Integer, String, select
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.types import DateTime

from dbconfig import dbsession


class Base(DeclarativeBase):
    pass


class UserAccount(Base):
    __tablename__ = "user_accounts"
    __table_args__ = {"extend_existing": True}

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(100), nullable=False, unique=True, index=True)
    email = Column(String(255), nullable=False, unique=True, index=True)
    password_hash = Column(String(128), nullable=False)
    password_salt = Column(String(64), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.datetime.utcnow)


def _hash_password(password: str, salt: str) -> str:
    return hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()


def create_account(username: str, email: str, password: str) -> dict:
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        existing_user = session.execute(
            select(UserAccount).where(UserAccount.username == username)
        ).scalar_one_or_none()
        if existing_user:
            raise ValueError("Username already exists.")

        existing_email = session.execute(
            select(UserAccount).where(UserAccount.email == email)
        ).scalar_one_or_none()
        if existing_email:
            raise ValueError("Email already exists.")

        salt = secrets.token_hex(16)
        password_hash = _hash_password(password, salt)
        account = UserAccount(
            username=username,
            email=email,
            password_hash=password_hash,
            password_salt=salt,
        )
        session.add(account)
        session.commit()
        session.refresh(account)
        return {
            "id": account.id,
            "username": account.username,
            "email": account.email,
            "created_at": account.created_at.isoformat(),
        }
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


def authenticate(username: str, password: str) -> dict | None:
    session_obj, engine = dbsession.DBSession()
    Base.metadata.create_all(bind=engine)
    session = session_obj()
    try:
        account = session.execute(
            select(UserAccount).where(UserAccount.username == username)
        ).scalar_one_or_none()
        if not account:
            return None

        expected_hash = _hash_password(password, account.password_salt)
        if not hmac.compare_digest(expected_hash, account.password_hash):
            return None

        return {
            "id": account.id,
            "username": account.username,
            "email": account.email,
            "created_at": account.created_at.isoformat(),
        }
    finally:
        session.close()
