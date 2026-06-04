from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleViolationException, EntityNotFoundException
from app.models.order import Order, OrderItem
from app.repositories.customer import customer_repository
from app.repositories.order import order_repository
from app.repositories.product import product_repository
from app.schemas.order import OrderCreate, OrderUpdate


class OrderService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_orders(self, skip: int = 0, limit: int = 100) -> list[Order]:
        return order_repository.list_with_items(self.db, skip=skip, limit=limit)

    def get_order(self, order_id: int) -> Order:
        order = order_repository.get_with_items(self.db, entity_id=order_id)
        if not order:
            raise EntityNotFoundException(message=f"Order with ID {order_id} not found.")
        return order

    def create_order(self, data: OrderCreate) -> Order:
        customer = customer_repository.get(self.db, entity_id=data.customer_id)
        if not customer:
            raise EntityNotFoundException(
                message=f"Customer with ID {data.customer_id} does not exist."
            )

        total_amount = Decimal("0")
        order = Order(customer_id=data.customer_id, status="pending", total_amount=0)
        self.db.add(order)
        self.db.flush()

        for line in data.items:
            product = product_repository.get_for_update(self.db, entity_id=line.product_id)
            if not product:
                raise EntityNotFoundException(
                    message=f"Product with ID {line.product_id} not found."
                )
            if product.quantity_in_stock < line.quantity:
                raise BusinessRuleViolationException(
                    message=(
                        f"Insufficient inventory for {product.name}: "
                        f"requested {line.quantity}, available {product.quantity_in_stock}"
                    )
                )

            total_amount += product.unit_price * line.quantity
            product.quantity_in_stock -= line.quantity

            self.db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=product.id,
                    quantity=line.quantity,
                    unit_price=product.unit_price,
                )
            )

        order.total_amount = total_amount
        self.db.commit()
        self.db.refresh(order)
        return self.get_order(order.id)

    def update_order(self, order_id: int, data: OrderUpdate) -> Order:
        order = self.get_order(order_id)
        if data.status is not None:
            order.status = data.status
        self.db.commit()
        self.db.refresh(order)
        return order

    def delete_order(self, order_id: int) -> None:
        order = self.get_order(order_id)
        for item in order.items:
            product = product_repository.get_for_update(self.db, entity_id=item.product_id)
            if product:
                product.quantity_in_stock += item.quantity
        self.db.delete(order)
        self.db.commit()
