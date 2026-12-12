import { test } from "node:test";
import assert from "node:assert/strict";
import { checked } from "../src/checks.ts";
import { Refusal } from "../src/refusal.ts";

type RecordName = Parameters<typeof checked>[0];
const refusedBy = (sid: string) => (e: unknown) => e instanceof Refusal && e.rule === sid;
// Asserts that `checked` returns, unchanged, a record that conforms to its RecordFormat. Then asserts that `checked` refuses
// each copy of the record in which one of its fields is missing, and a copy with a field that its RecordFormat does
// not declare.
const holdsItsFields = (record: RecordName, sid: string, value: { [field: string]: unknown }) => {
  assert.deepEqual(checked(record, value), value);
  for (const field of Object.keys(value)) {
    const without = { ...value };
    delete without[field];
    assert.throws(() => checked(record, without), refusedBy(sid), `${record} without ${field}`);
  }
  assert.throws(() => checked(record, { ...value, note: "on the house" }), refusedBy(sid), `${record} with another field`);
};
const EIGHT_PM = "2026-11-01T20:00:00.000Z";

test("@spec s-pnwehzrzuhuem8y accepts a room only with a door number of at least 1, a price above zero and no other field", () => {
  holdsItsFields("Room", "s-pnwehzrzuhuem8y", { number: 3, price: 300 });
  assert.deepEqual(checked("Room", { number: 1, price: 1 }), { number: 1, price: 1 });
  assert.throws(() => checked("Room", { number: 0, price: 300 }), refusedBy("s-pnwehzrzuhuem8y"));
  assert.throws(() => checked("Room", { number: 3.5, price: 300 }), refusedBy("s-pnwehzrzuhuem8y"));
  assert.throws(() => checked("Room", { number: 3, price: 0 }), refusedBy("s-pnwehzrzuhuem8y"));
});

test("@spec s-sypqtqmjnaadg9g accepts a booking only with a room, the instant it was made, a regular and no other field", () => {
  holdsItsFields("Booking", "s-sypqtqmjnaadg9g", { room: 3, madeAt: EIGHT_PM, regular: "Doc" });
  assert.throws(() => checked("Booking", { room: 0, madeAt: EIGHT_PM, regular: "Doc" }), refusedBy("s-sypqtqmjnaadg9g"));
  assert.throws(() => checked("Booking", { room: 3, madeAt: "eight in the evening", regular: "Doc" }), refusedBy("s-sypqtqmjnaadg9g"));
});

test("@spec s-f3kv8352za6w2un accepts a supply only with its name, a price above zero, how many of it the saloon holds and no other field", () => {
  holdsItsFields("Supply", "s-f3kv8352za6w2un", { name: "whiskey", price: 150, inStock: 4 });
  assert.deepEqual(checked("Supply", { name: "gin", price: 1, inStock: 0 }), { name: "gin", price: 1, inStock: 0 });
  assert.throws(() => checked("Supply", { name: "whiskey", price: 0, inStock: 4 }), refusedBy("s-f3kv8352za6w2un"));
  assert.throws(() => checked("Supply", { name: "whiskey", price: 150, inStock: -1 }), refusedBy("s-f3kv8352za6w2un"));
});

test("@spec s-vugzkbduqu86uhr accepts an order line only with a supply, a quantity of at least 1 and no other field", () => {
  holdsItsFields("OrderLine", "s-vugzkbduqu86uhr", { supply: "whiskey", quantity: 2 });
  assert.deepEqual(checked("OrderLine", { supply: "whiskey", quantity: 1 }), { supply: "whiskey", quantity: 1 });
  assert.throws(() => checked("OrderLine", { supply: "whiskey", quantity: 0 }), refusedBy("s-vugzkbduqu86uhr"));
});

test("@spec s-6zwzkthktpq6c3c accepts a tab only with its regular, a limit of zero or more and no other field", () => {
  holdsItsFields("Tab", "s-6zwzkthktpq6c3c", { regular: "Doc", limit: 1000 });
  assert.deepEqual(checked("Tab", { regular: "Kate", limit: 0 }), { regular: "Kate", limit: 0 });
  assert.throws(() => checked("Tab", { regular: "Doc", limit: -1 }), refusedBy("s-6zwzkthktpq6c3c"));
});

test("@spec s-2896rux5emnnwpy accepts a journal entry only with a regular, its kind (a charge or a repayment), an amount above zero, the instant it was accepted and no other field", () => {
  const entry = { regular: "Doc", entryKind: "charge", amount: 150, acceptedAt: EIGHT_PM };
  holdsItsFields("JournalEntry", "s-2896rux5emnnwpy", entry);
  assert.deepEqual(checked("JournalEntry", { ...entry, entryKind: "repayment" }), { ...entry, entryKind: "repayment" });
  assert.throws(() => checked("JournalEntry", { ...entry, entryKind: "refund" }), refusedBy("s-2896rux5emnnwpy"));
  assert.throws(() => checked("JournalEntry", { ...entry, amount: 0 }), refusedBy("s-2896rux5emnnwpy"));
  assert.throws(() => checked("JournalEntry", { ...entry, acceptedAt: "eight in the evening" }), refusedBy("s-2896rux5emnnwpy"));
});

test("@spec s-ehcz87hd3ygcjtp accepts a charge only with a regular, an amount above zero and no other field", () => {
  holdsItsFields("Charge", "s-ehcz87hd3ygcjtp", { regular: "Doc", amount: 150 });
  assert.throws(() => checked("Charge", { regular: "Doc", amount: 0 }), refusedBy("s-ehcz87hd3ygcjtp"));
});

test("@spec s-gj3c6xu7mtvmgfm accepts a repayment only with a regular, an amount above zero and no other field", () => {
  holdsItsFields("Repayment", "s-gj3c6xu7mtvmgfm", { regular: "Doc", amount: 150 });
  assert.throws(() => checked("Repayment", { regular: "Doc", amount: 0 }), refusedBy("s-gj3c6xu7mtvmgfm"));
});

test("@spec s-6dg6rvnzg7xmcm9 accepts an order only with a regular, at least one line that passes the order line's check, and no other field", () => {
  const order = { regular: "Doc", lines: [{ supply: "whiskey", quantity: 2 }] };
  holdsItsFields("Order", "s-6dg6rvnzg7xmcm9", order);
  assert.throws(() => checked("Order", { regular: "Doc", lines: [] }), refusedBy("s-6dg6rvnzg7xmcm9"));
  assert.throws(() => checked("Order", { regular: "Doc", lines: [{ supply: "whiskey", quantity: 0 }] }), refusedBy("s-6dg6rvnzg7xmcm9"));
  assert.throws(() => checked("Order", { regular: "Doc", lines: [{ supply: "whiskey" }] }), refusedBy("s-6dg6rvnzg7xmcm9"));
});
