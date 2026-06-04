class DomainException(Exception):
    def __init__(self, message: str) -> None:
        self.message = message
        super().__init__(message)


class EntityNotFoundException(DomainException):
    pass


class BusinessRuleViolationException(DomainException):
    pass


class ConflictException(DomainException):
    pass


NotFoundError = EntityNotFoundException
