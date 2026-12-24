# Canadian Data Centre Tracker

**Which Canadian data centres are really getting built?** 110 projects and operators, with who is paying, what has been approved, and which dates have moved. Every project links to its sources.

**[Open the tracker](https://seansong6.github.io/datacentre-tracker/)**

## Run it

```sh
python3 -m http.server 8770
```

Open http://localhost:8770.

## Update it

Edit `data/projects.json`, then change `checked`. If you change `app.js` or `app.css`, also change the `?v=` value in `index.html` so browsers don't use an old copy. The totals, findings and chart are worked out from that file. Some statements in the findings are written by hand in `app.js`: the EverWind and Cambridge deals, why projects were stopped, and which project slipped most. Recheck those when the data changes.

- `mw` and `cost` (billions of Canadian dollars) stay `null` when no figure was found.
- `was` and `now` are filled only when both dates were found. `t` is a decimal year used to place the dot, so "late 2027" is an approximate position.
- `supply` is how a site gets its electricity. The `power` block holds city prices, grid mixes and the assumptions behind the megawatt section.
- `data/map.json` holds the map outline (Natural Earth, public domain) and a dot position for each project `id`. New projects need one to show on the map.
- `funding`, `power`, `permits` and `build` are `yes`, `part`, `no` or `unknown`.

## Limits

It covers cloud companies, AI sites, large shared data centres and crypto mines in the public record. Small server rooms and many older sites are missing, and several big companies don't publish sizes, so the totals are not national totals. Sizes and costs don't all measure the same thing. Several facts rely on trade press or other trackers.

[York Street Power's project index](https://www.yorkstreetpower.com/) was the starting point for many projects.

Research and code were done with Claude Code.
