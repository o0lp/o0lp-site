// An order of the example shop.
// guide:order
export interface Order {
    id: number;
    status: string;
    total: number;
    currency: string;
    items: string[];
}
// guide:end

export const save = (): Order => ({ id: 108, status: "paid", total: 10, currency: "EUR", items: ["tea", "cup"] });

export const find = (id: number): Order | undefined => (id === 42 ? { ...save(), id, items: ["tea"] } : undefined);
