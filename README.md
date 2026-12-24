# Canadian Data Centre Tracker

**Which Canadian data centres are really getting built?** Twenty projects, with who is paying, what has been approved, and which dates have moved. Every project links to its sources.

**[Open the tracker](https://seansong6.github.io/datacentre-tracker/)**

## Run it

```sh
python3 -m http.server 8770
```

Open http://localhost:8770.

## Update it

Edit `data/projects.json`, then change `checked`. The totals, findings and chart are worked out from that file. Two statements in the findings are written by hand in `app.js`: why projects were refused, and which project slipped most. Recheck those when the data changes.

- `mw` and `cost` (billions of Canadian dollars) stay `null` when no figure was found.
- `was` and `now` are filled only when both dates were found. `t` is a decimal year used to place the dot, so "late 2027" is an approximate position.
- `funding`, `power`, `permits` and `build` are `yes`, `part`, `no` or `unknown`.

## Limits

This is a selection, so its totals are not national totals. Sizes and costs don't all measure the same thing. Several facts rely on trade press or other trackers. Microsoft, Amazon and TELUS are not covered yet.

Research and code were done with Claude Code.
