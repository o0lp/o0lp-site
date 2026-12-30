# guide:cart
class Cart:
    def add(self, product: str, count: int) -> None:
        if count < 1:
            raise ValueError("The count must be at least 1.")

    async def pay(self) -> None:
        raise RuntimeError("The cart is empty.")


# guide:end
