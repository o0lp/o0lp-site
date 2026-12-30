// guide:own-check
// checks.ts
import { verify } from "@o0lp/softly";
import type { Order } from "./orders.ts";

/** Checks everything that must be true of a paid order. */
export function verifyPaid(order: Order): Order {
    const name = `order ${order.id}`;
    verify(order.status, `status of ${name}`).isEqualTo("paid");
    verify(order.total, `total of ${name}`).isGreaterThan(0);
    verify(order.items, `items of ${name}`).isNotEmpty();
    return order;
}
// guide:end
