from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class ProductBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    sku: str = Field(..., min_length=1, max_length=64)
    description: str | None = Field(None, max_length=512)
    quantity_in_stock: int = Field(0, ge=0)
    unit_price: Decimal = Field(..., ge=0)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    """Full product body for PUT /products/{id} (SKU is immutable after create)."""

    name: str = Field(..., min_length=1, max_length=255)
    description: str | None = Field(None, max_length=512)
    quantity_in_stock: int = Field(0, ge=0)
    unit_price: Decimal = Field(..., ge=0)


class ProductRead(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
