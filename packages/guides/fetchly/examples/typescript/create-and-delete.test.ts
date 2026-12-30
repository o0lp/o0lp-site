// guide:create-and-delete
import { Client } from "@o0lp/fetchly";
import { verify } from "@o0lp/softly";
import { test } from "vitest";
import * as practice from "./practice.ts";
import type { Todo } from "./todo.ts";

const api = new Client(practice.api, { headers: { "X-Sandbox-Id": practice.sandbox } });

test("creates, reads and deletes a todo", async () => {
    // Create
    const created = await api.post("todos", { json: { title: "Buy tea", priority: "high" } });
    const todo = created.ensureSuccess().json<Todo>();
    verify(created).isCreated();
    verify(todo.status).isEqualTo("todo");

    // Read
    const read = await api.get("todos/{id}", { path: { id: todo.id } });
    verify(read.json(), "the todo that was read").isEquivalentTo(todo);

    // Delete
    const deleted = await api.delete("todos/{id}", { path: { id: todo.id } });
    verify(deleted).isNoContent();

    // It is gone
    const gone = await api.get("todos/{id}", { path: { id: todo.id } });
    verify(gone).isNotFound();
});
// guide:end
