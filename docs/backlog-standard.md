# Backlog standard

Every project keeps its planned work in `docs/BACKLOG.md`, in the same format. Somebody who opens it can see what is planned, what is built but unproven, how we know that an item is done, and what comes next.

## The file

```markdown
# Backlog

Work that is planned or unfinished. Being on the list is no promise: the owner picks what is built.
Items follow the [backlog standard](https://github.com/o0lp/o0lp-site/blob/main/docs/backlog-standard.md).

## Waiting for a person

- [ ] **Publish version 1.2.0 (Release).** ...

## <An area of the project>

- [ ] **Export to a spreadsheet (Reports).** Asked for by the owner on 2026-12-27. Built: CSV. Still needed: XLSX. Acceptance criteria: the file opens in Excel; every amount is a number; the total matches the report.
- [x] **Print a report (Reports).** Done on 2026-12-20: checked on paper in A4 and Letter.

## Future ideas (not commitments)

- [ ] **Work together on one file (Sharing).** Explore what it would cost.

## Suggested order

1. **Release what is finished:** version 1.2.0.
2. **Reports:** the spreadsheet export.
```

- **Waiting for a person** comes first. It holds what is finished except for something that only a person can do, such as publishing, looking, listening, or trying a real device.
- **Areas** are the project's own, such as *Import* or *Reports*. Two or three are enough for a small project.
- **Future ideas** need no acceptance criteria. No work starts from here before the owner picks it.
- **Suggested order** is last. It names items or groups of items and doesn't repeat their text. A direct request from the owner comes before it.
- Leave out a section that has nothing in it, except the suggested order.

## An item

An item has a box, a short title in bold with the part of the project it touches, and then only what applies:

1. What somebody gets from it, and why.
2. **Asked for by the owner on** a date, if that is where it came from.
3. **Built:** and **Still needed:** when part of it exists.
4. **Acceptance criteria:** what can be checked to say that it is done. Every open item has them, except future ideas.

## Rules

- New work that isn't in the backlog goes in before it is built.
- One pull request does one item where that is practical, and updates the item.
- Tick a box only when every acceptance criterion was checked. "The code is written" is not done. Shorten a ticked item to one or two sentences with the date and what was checked.
- Work that you find but don't do becomes a new item.
- An item lives in the repository whose files it changes. Other repositories link to it.
- Write each fact in one place. Long plans get their own document, and the item links to it.
- Many of these repositories are public. Never write secrets, personal details, undecided prices or anything about an unannounced project in a backlog.

## Agent instructions

The `AGENTS.md` of each project has a short **Backlog** section that says these rules and links here. A new project gets both files.
