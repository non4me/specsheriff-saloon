# The saloon

The worked example of [SpecSheriff](https://github.com/non4me/SpecSheriff): the saloon of a frontier
town — its stock, the tabs its regulars run, and the rooms upstairs — specified, tested and built with
the method, set up the way any project adopts it.

The saloon is small on purpose; what it shows is the audit trail. Every rule of its specification was read
and approved by its owner one node at a time. Every symbol of its code carries a SpecTag naming the
rules it implements. Every test was written before the code, and its name begins with the SpecTag of
the rule it is written from. Every commit names the rules it serves, has passed the git hooks and has
been reviewed by an independent reviewer. [The recorded run](recorded-run/README.md) shows a change that
every test and every deterministic check let through, and that the reviewer refused.

## What it does

| Domain | Level | What it keeps |
|---|---|---|
| stock | goods | how many of each supply item the saloon holds and what each costs, with no more of an item ever taken out than the saloon holds |
| tabs | service | each regular's tab: one per regular, a limit on the debt, a journal of every charge and repayment, orders priced by their lines and added to the tab in full or not at all |
| rooms | service | the rooms upstairs, each let for 24 hours from the instant its booking is made and never twice for the same hours, the booking charged to the tab as one operation |

It is a library in TypeScript on Node, with everything it holds kept in memory. Money is counted in
whole cents.

```ts
import { Rooms } from "./src/rooms/rooms.ts";
import { Stock } from "./src/stock/stock.ts";
import { Tabs } from "./src/tabs/tabs.ts";

const clock = () => new Date().toISOString();
const stock = new Stock([{ name: "whiskey", price: 150, inStock: 4 }, { name: "beans", price: 80, inStock: 10 }]);
const tabs = new Tabs(clock);
const rooms = new Rooms(clock, [{ number: 3, price: 300 }]);

tabs.open({ regular: "Doc", limit: 1000 });
tabs.putOrderOnTab({ regular: "Doc", lines: [{ supply: "whiskey", quantity: 2 }, { supply: "beans", quantity: 1 }] }, stock);
rooms.book(3, "Doc", tabs);
tabs.debtOf("Doc"); // 680
tabs.putOrderOnTab({ regular: "Doc", lines: [{ supply: "beans", quantity: 5 }] }, stock);
// throws a Refusal whose rule is s-n7wmxj35vnsc9uk:
// a charge of 400 would take the debt of Doc, 680, above the limit of 1000
```

## Where things are

| Path | What it holds |
|---|---|
| `specs/_guidelines/project.json` | the project's own guidelines: the levels of the domains, the rules of the stack that no symbol implements, the rule on when the tests run, and the saloon's own kind of node for a data format with its generator |
| `specs/contracts/` | the terms the domains share and the rules that hold between them |
| `specs/stock/`, `specs/tabs/`, `specs/rooms/` | each domain: its header in `00-*.json`, then its rules, the terms that it alone uses, and its RecordFormats |
| `specs/tech/` | the technical appendix: the stack, and how each domain is built |
| `specs/_approvals.jsonl` | the owner's approval of each node |
| `specs/_archive/` | the approved nodes removed from the specification |
| `src/` | the code; `src/generated/` holds the types and runtime checks generated from the data records |
| `test/` | the tests |
| `recorded-run/` | the recorded run |

## Reading it

Start from a rule and follow it. The rule on the limit, s-n7wmxj35vnsc9uk, is in
`specs/tabs/tabs.json`, with its reason, its links and the lists of the code and the tests bound to
it; the class `Tabs` in `src/tabs/tabs.ts` carries its SpecTag, and the tests in
`test/tabs.test.ts` whose names begin with its SpecTag are written from it. The history in `git log` follows the order in which the work was done: the specification,
then the stack, then each domain with its tests.

## Running it

With Node 24 or later:

```sh
npm install
npm test
```

`npm test` checks the code with the TypeScript compiler, then runs the tests.

## Changing it

Install the SpecSheriff plugin as [its guide](https://github.com/non4me/SpecSheriff/blob/main/skills/claude-code/README.md)
says, and open Claude Code in your clone of this repository. Once you trust the folder,
`.claude/settings.json` turns the plugin on in this repository, and the first session in the clone turns on
the git hooks in `.githooks/`. From then on every commit is checked as the ones in the history were. A
change begins with the specification: ask the agent for the change you want. The agent proposes a rule,
asks one of the rule's owners to approve it, and only then writes the rule's tests and code.

## License

[Apache License 2.0](LICENSE).
