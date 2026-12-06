<div align="center">

![Project Roadmap dashboard showing in-progress bars and live project cards](docs/roadmap.png)

[![Live](https://img.shields.io/badge/Live_page-GitHub_Pages-e3b04a?style=flat-square&labelColor=0c1017)](https://bigo47025.github.io/project-roadmap/)
[![License](https://img.shields.io/badge/License-MIT-lightgrey?style=flat-square&labelColor=0c1017)](LICENSE)

</div>

# Project Roadmap

A public dashboard of the projects on [Bigo47025](https://github.com/Bigo47025). The page loads the live repository list from GitHub, and reads a `status.json` file in this repo for work that is still in progress.

**[Open the live page](https://bigo47025.github.io/project-roadmap/)**

## What you can do

- See every public project as a card, with its description, language, last update, topics, star count, and links to the code and the live site
- Filter by **Art**, **Games**, **Tools**, **Sports**, or **Local**, or search by name or topic
- Track in-progress work with a percent bar
- Keep using the page if GitHub's public request limit is reached: a copy of the last good list is saved in the browser, and a snapshot ships in `data/repos-fallback.json`

## Progress scale

| Percent | Meaning |
| --- | --- |
| 10 | Started |
| 40 | Core working |
| 70 | Tested and documented |
| 90 | Live |
| 100 | Verified live |

If a project in `status.json` later appears on GitHub with a live site, the page shows it as at least 90% / Live.

## Examples

| Full dashboard | Art filter |
| :---: | :---: |
| <img src="docs/roadmap.png" width="440" alt="Full project roadmap with progress bars and cards"> | <img src="docs/art-filter.png" width="440" alt="Roadmap filtered to art projects"> |

## How it works

1. The page fetches `https://api.github.com/users/Bigo47025/repos` (public, no login).
2. It also loads `status.json` and `catalog.json` from this site. The catalog holds display titles, categories, and known GitHub Pages URLs.
3. Cards are built from the live list. In-progress rows come from `status.json`.
4. If the GitHub request fails or is rate-limited, the page uses a saved list from this browser, or the snapshot in `data/repos-fallback.json`, and says so at the top.

The page is static. There is no build step and no server of its own.

## Run it yourself

```bash
git clone https://github.com/Bigo47025/project-roadmap
cd project-roadmap
python3 -m http.server 8000     # then open http://localhost:8000
```

## Files

| File | What it is |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | The page |
| `status.json` | In-progress projects, percents, and the milestone labels |
| `catalog.json` | Titles, categories, and live site URLs |
| `data/repos-fallback.json` | A saved copy of the public repo list |
| `docs/` | Screenshots used in this README |
| `tests/shots.js` | Headless Chrome script that captures those screenshots |

## License

MIT. See [LICENSE](LICENSE).
