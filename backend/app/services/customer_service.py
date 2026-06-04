from sqlalchemy.orm import Session

from app.core.exceptions import EntityNotFoundException
from app.models.customer import Customer
from app.repositories.customer import customer_repository
from app.schemas.customer import CustomerCreate


class CustomerService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = customer_repository

    def list_customers(self, skip: int = 0, limit: int = 100) -> list[Customer]:
        return self.repo.get_all(self.db, skip=skip, limit=limit)

    def get_customer(self, customer_id: int) -> Customer:
        customer = self.repo.get(self.db, entity_id=customer_id)
        if not customer:
            raise EntityNotFoundException(message=f"Customer {customer_id} not found.")
        return customer

    def create_customer(self, data: CustomerCreate) -> Customer:
        return self.repo.create(self.db, obj_in=data.model_dump())

    def delete_customer(self, customer_id: int) -> None:
        if not self.repo.delete(self.db, entity_id=customer_id):
            raise EntityNotFoundException(message=f"Customer {customer_id} not found.")
