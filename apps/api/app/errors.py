"""Standard error shape: {error:{code,message,status}} everywhere."""
from __future__ import annotations


class ApiError(Exception):
    def __init__(self, code: str, message: str, status: int):
        super().__init__(message)
        self.code, self.message, self.status = code, message, status

    def body(self) -> dict:
        return {"error": {"code": self.code, "message": self.message, "status": self.status}}


def unauthenticated(msg="Authentication required"):
    return ApiError("UNAUTHENTICATED", msg, 401)


def forbidden(msg="Forbidden"):
    return ApiError("FORBIDDEN", msg, 403)


def forbidden_scope(msg="Member lacks required scope"):
    return ApiError("FORBIDDEN_SCOPE", msg, 403)


def not_found(what="Resource"):
    return ApiError("NOT_FOUND", f"{what} not found", 404)


def validation(msg):
    return ApiError("VALIDATION", msg, 422)


def invalid_transition(msg):
    return ApiError("INVALID_TRANSITION", msg, 409)
