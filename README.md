# Project Armageddon 2027

The website for the monthly build competition run by DevGrowth Club at SMVDU, Katra.

Live at https://dev-growth-smvdu.github.io/project-armageddon/

It is plain HTML, CSS and JavaScript. There is nothing to install or build.

## Post a round's results

1. Open [`data/results.json`](data/results.json) on GitHub and click the pencil to edit it.
2. Add the round inside `"rounds"`, following the example below.
3. Commit to `main`. The site updates in a minute or two.

The example below shows the shape. Replace every value with real ones.

```json
{
  "rounds": [
    {
      "n": 1,
      "entries": [
        {
          "rank": 1,
          "project": "Project name",
          "summary": "One line on what it does",
          "team": ["First member", "Second member"],
          "score": 0,
          "code": "https://github.com/someone/project",
          "demo": "https://example.com"
        },
        {
          "rank": 2,
          "project": "Another project",
          "summary": "One line on what it does",
          "team": ["Only member"],
          "score": 0,
          "code": "https://github.com/someone/another",
          "demo": ""
        }
      ]
    }
  ],
  "halves": [],
  "champions": []
}
```

- `n` is the round number from 1 to 11. June and July together are round 6.
- To add the next round, put a comma after the last round's closing `}` and paste a new block after it.
- If two projects share a rank, give both the same `rank`. The site marks them as tied.
- `code` and `demo` must start with `https://` or `http://`. Leave them as `""` if there is no link.
- Don't put a comma after the last item in a list. If the rankings stop loading, look for a missing or extra comma first. Pasting the file into [jsonlint.com](https://jsonlint.com) shows the line.

### Project of the Half

Add these to `"halves"`: the first in August, the second in December.

```json
"halves": [
  { "label": "January to July", "project": "Project name", "team": ["First member"] },
  { "label": "August to December", "project": "Project name", "team": ["First member"] }
]
```

### Champions

Add these to `"champions"` on 31 December. `place` is 1, 2 or 3.

```json
"champions": [
  { "place": 1, "project": "Project name", "team": ["First member"] },
  { "place": 2, "project": "Project name", "team": ["First member"] },
  { "place": 3, "project": "Project name", "team": ["First member"] }
]
```

## Set the submission link

Open [`config.js`](config.js) and paste the link between the quotes:

```js
submitUrl: "https://forms.gle/your-form"
```

The main button changes from "See the rules" to "Submit your project". Set it back to `""` to undo that. After the last round closes on 15 December, the button goes back to "See the rules" by itself.

## Run it on your computer

Opening `index.html` directly won't load the dates, so start a small server in this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

To see the site on another date, add `?now=` to the address:

```
http://localhost:8000/?now=2027-07-15T12:00:00+05:30
```

## Deploy

GitHub Pages serves this repo from the `main` branch, so every push to `main` goes live. To set it up again, go to Settings, then Pages, choose "Deploy from a branch", pick `main` and `/ (root)`, and save.

If the address ever changes, update the four full `https://` links in the `<head>` of `index.html`. WhatsApp uses them for the link preview.

## What's where

| Path | What it is |
| --- | --- |
| `index.html` | The page, including all rules, scoring and dates |
| `config.js` | The submission link |
| `data/rounds.json` | Round dates, used for the countdown and the year strip |
| `data/results.json` | Rankings, Project of the Half and champions |
| `RULES.md` | The official rules. If they change, update `index.html` to match |
| `video/reel.mp4` | The 20-second reel behind the "Click this" button. It has no dates in it, so it stays right all year |
| `css/`, `js/`, `img/`, `fonts/` | Styles, script, artwork and fonts |

The fonts are Anton, Barlow and Barlow Condensed, under the SIL Open Font License. The licences are in `fonts/`.
