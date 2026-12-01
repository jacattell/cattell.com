---
title: "How the agile tool works"
description: "How the 'Choose an agile approach' tool turns your answers into a suggestion, with a flow chart of every question and answer."
lede: "Everyone answers the same 10 questions, in the same order. Each answer adds points to some approaches and takes points away from others. The approach with the most points is the suggestion."
---

## Flow chart

The questions do not change based on your earlier answers. Only the points change.

{{< agile-flow >}}

## How the points work

- Each question counts the same. If you select more than one answer to a question, their points are averaged.
- The approach with the most points is the suggestion.
- The approach with the second most points is shown under "Also consider", if it has more than 0 points.
- Extras, such as Extreme Programming (XP) practices, are added when their points are high enough.
- If 2 approaches have the same points, the one higher in [the list of approaches](/agile/result/#all-approaches) wins.

All the questions, answers and points are in [the source code on GitHub](https://github.com/jacattell/cattell.com/blob/main/data/agile.yaml).

## Every possible result

I tested every possible combination of answers. There are 3,483,648 of them.

| Suggestion | Combinations | Share |
| --- | --- | --- |
| Reduce the links between teams (descaling) | 2,611,872 | 75.0% |
| Kanban | 422,232 | 12.1% |
| Scrum with Kanban practices | 307,440 | 8.8% |
| A plan-driven (waterfall) approach | 117,360 | 3.4% |
| Lean UX (build, measure, learn) | 24,744 | 0.7% |
| Nexus or LeSS (light scaling) | 0 | 0% |

These numbers do not show how often each result happens in real life. Some combinations of answers are much more likely than others.

## What this shows

**The number of teams decides most results.** If you have 2 or more teams, the suggestion is almost always to reduce the links between teams. The only exception is 864 combinations where the suggestion is a plan-driven approach. These all have 2 or 3 teams and work you know exactly.

**With 1 team, a plan-driven approach needs work you know exactly.** It is the suggestion in 116,496 of the 290,304 combinations with 1 team and work you know exactly. It is never the suggestion with 1 team and any other answer about how well you know the work.

**Nexus or LeSS is never the main suggestion.** Reducing the links between teams always gets more points from the number of teams. Nexus or LeSS can still appear under "Also consider".

**SAFe is never suggested.** This is on purpose. Your organisation may still require it.

I last checked these numbers on 1 December 2026. They may change when I change the points.

[Choose an agile approach](/agile/)
