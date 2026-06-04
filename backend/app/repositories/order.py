from sqlalchemy.orm import Session, joinedload

from app.models.order import Order
from app.repositories.base import BaseRepository


class OrderRepository(BaseRepository[Order]):
    def __init__(self) -> None:
        super().__init__(Order)

    def get_with_items(self, db: Session, *, entity_id: int) -> Order | None:
        return (
            db.query(Order)
            .options(joinedload(Order.items))
            .filter(Order.id == entity_id)
            .first()
        )

    def list_with_items(
        self, db: Session, *, skip: int = 0, limit: int = 100
    ) -> list[Order]:
        return (
            db.query(Order)
            .options(joinedload(Order.items))
            .offset(skip)
            .limit(limit)
            .all()
        )


order_repository = OrderRepository()
