from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from app.api.v1.router import api_v1_router
from app.config import settings
from app.core.exceptions import (
    BusinessRuleViolationException,
    ConflictException,
    EntityNotFoundException,
)
from app.database import engine
from app.models import Customer, Order, OrderItem, Product  # noqa: F401
from app.models.base import Base

_ = (Customer, Order, OrderItem, Product)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title=settings.PROJECT_NAME, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _error_response(code: str, message: str, status_code: int) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"code": code, "message": message},
    )


@app.exception_handler(EntityNotFoundException)
async def entity_not_found_handler(_: Request, exc: EntityNotFoundException):
    return _error_response("NOT_FOUND", exc.message, status.HTTP_404_NOT_FOUND)


@app.exception_handler(BusinessRuleViolationException)
async def business_rule_handler(_: Request, exc: BusinessRuleViolationException):
    return _error_response("BAD_REQUEST", exc.message, status.HTTP_400_BAD_REQUEST)


@app.exception_handler(ConflictException)
async def conflict_handler(_: Request, exc: ConflictException):
    return _error_response("CONFLICT", exc.message, status.HTTP_409_CONFLICT)


@app.exception_handler(IntegrityError)
async def integrity_error_handler(_: Request, exc: IntegrityError):
    detail = str(exc.orig).lower()
    if "sku" in detail or "products" in detail:
        message = "A product with this SKU already exists."
    elif "email" in detail or "customers" in detail:
        message = "A customer with this email already exists."
    else:
        message = "This value conflicts with an existing record."
    return _error_response("CONFLICT", message, status.HTTP_409_CONFLICT)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError):
    messages = []
    for err in exc.errors():
        loc = " → ".join(str(part) for part in err.get("loc", []) if part != "body")
        messages.append(f"{loc}: {err['msg']}" if loc else err["msg"])
    return _error_response(
        "VALIDATION_ERROR",
        "; ".join(messages) or "Invalid request data.",
        status.HTTP_422_UNPROCESSABLE_ENTITY,
    )


app.include_router(api_v1_router, prefix=settings.API_V1_STR)


@app.get("/health")
def health_check():
    return {"status": "ok"}
