from fastapi import APIRouter

from app.api.v1 import customers, orders, products

api_v1_router = APIRouter()
api_v1_router.include_router(products.router)
api_v1_router.include_router(customers.router)
api_v1_router.include_router(orders.router)
