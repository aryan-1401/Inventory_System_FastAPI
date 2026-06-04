from typing import Generic, Type, TypeVar

from sqlalchemy.orm import Session

from app.models.base import Base

ModelType = TypeVar("ModelType", bound=Base)


class BaseRepository(Generic[ModelType]):
    def __init__(self, model: Type[ModelType]) -> None:
        self.model = model

    def get(self, db: Session, *, entity_id: int) -> ModelType | None:
        return db.query(self.model).filter(self.model.id == entity_id).first()

    def get_for_update(self, db: Session, *, entity_id: int) -> ModelType | None:
        return (
            db.query(self.model)
            .filter(self.model.id == entity_id)
            .with_for_update()
            .first()
        )

    def get_all(self, db: Session, *, skip: int = 0, limit: int = 100) -> list[ModelType]:
        return db.query(self.model).offset(skip).limit(limit).all()

    def create(self, db: Session, *, obj_in: dict) -> ModelType:
        db_obj = self.model(**obj_in)
        db.add(db_obj)
        db.commit()
        db.refresh(db_obj)
        return db_obj

    def delete(self, db: Session, *, entity_id: int) -> ModelType | None:
        obj = self.get(db, entity_id=entity_id)
        if obj:
            db.delete(obj)
            db.commit()
        return obj
