from sqlalchemy.orm import Session

from app.core.exceptions import EntityNotFoundException
from app.models.product import Product
from app.repositories.product import product_repository
from app.schemas.product import ProductCreate, ProductUpdate


class ProductService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = product_repository

    def list_products(self, skip: int = 0, limit: int = 100) -> list[Product]:
        return self.repo.get_all(self.db, skip=skip, limit=limit)

    def get_product(self, product_id: int) -> Product:
        product = self.repo.get(self.db, entity_id=product_id)
        if not product:
            raise EntityNotFoundException(message=f"Product {product_id} not found.")
        return product

    def create_product(self, data: ProductCreate) -> Product:
        return self.repo.create(self.db, obj_in=data.model_dump())

    def update_product(self, product_id: int, data: ProductUpdate) -> Product:
        product = self.get_product(product_id)
        for field, value in data.model_dump().items():
            setattr(product, field, value)
        self.db.commit()
        self.db.refresh(product)
        return product

    def delete_product(self, product_id: int) -> None:
        if not self.repo.delete(self.db, entity_id=product_id):
            raise EntityNotFoundException(message=f"Product {product_id} not found.")
