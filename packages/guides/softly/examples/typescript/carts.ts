// guide:cart
export class Cart {
    add(product: string, count: number): void {
        if (count < 1) throw new RangeError("The count must be at least 1.");
    }

    async pay(): Promise<void> {
        throw new Error("The cart is empty.");
    }
}
// guide:end
