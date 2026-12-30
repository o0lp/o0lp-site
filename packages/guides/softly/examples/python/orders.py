"""An order of the example shop."""

# guide:order
from dataclasses import dataclass, field


@dataclass
class Order:
    id: int
    status: str
    total: float
    currency: str = "EUR"
    items: list[str] = field(default_factory=lambda: ["tea", "cup"])


# guide:end


def find(number: int) -> Order | None:
    return Order(42, "paid", 10, items=["tea"]) if number == 42 else None
