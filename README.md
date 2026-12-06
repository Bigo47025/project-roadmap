<div align="center">

<a href="https://bigo47025.github.io/project-roadmap/"><img src="docs/hero.png" alt="Project Roadmap screenshot" width="100%"></a>

# Project Roadmap

**A live dashboard of every public project here, read straight from the GitHub API.**

<a href="https://bigo47025.github.io/project-roadmap/"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-open-a78bfa?style=for-the-badge&logo=githubpages&logoColor=white"></a>
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
<img alt="GitHub API" src="https://img.shields.io/badge/GitHub_API-181717?style=for-the-badge&logo=github&logoColor=white">
<a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-3fb950?style=for-the-badge"></a>

### [Open the live site →](https://bigo47025.github.io/project-roadmap/)

</div>

A public dashboard of the projects on [Bigo47025](https://github.com/Bigo47025). The page loads the live repository list from GitHub, and reads a `data/status.json` file in this repo for work that is still in progress.

## Features

- See every public project as a card, with its description, language, last update, topics, star count, and links to the code and the live site
- Filter by **Art**, **Games**, **Tools**, **Sports**, or **Local**, or search by name or topic
- Track in-progress work with a percent bar
- Keep using the page if GitHub's public request limit is reached: a copy of the last good list is saved in the browser, and a snapshot ships in `data/repos-fallback.json`

## Screenshots

| Full dashboard | Art filter |
| :---: | :---: |
| <img src="docs/screenshots/roadmap.png" width="440" alt="Full project roadmap with progress bars and cards"> | <img src="docs/screenshots/art-filter.png" width="440" alt="Roadmap filtered to art projects"> |

## How it works

1. The page fetches `https://api.github.com/users/Bigo47025/repos` (public, no login).
2. It also loads `data/status.json` and `data/catalog.json` from this site. The catalog holds display titles, categories, and known GitHub Pages URLs.
3. Cards are built from the live list. In-progress rows come from `data/status.json`.
4. If the GitHub request fails or is rate-limited, the page uses a saved list from this browser, or the snapshot in `data/repos-fallback.json`, and says so at the top.

The page is static. There is no build step and no server of its own.

### Progress scale

| Percent | Meaning |
| --- | --- |
| 10 | Started |
| 40 | Core working |
| 70 | Tested and documented |
| 90 | Live |
| 100 | Verified live |

If a project in `data/status.json` later appears on GitHub with a live site, the page shows it as at least 90% / Live.

## Tech

- JavaScript
- GitHub REST API
- No build step, no framework, no server: static files on GitHub Pages

## Run locally

```sh
git clone https://github.com/Bigo47025/project-roadmap.git
cd project-roadmap
```

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

## Project structure

```text
project-roadmap/
├── assets/
│   ├── css/  # styles
│   │   └── styles.css  # The page
│   ├── img/  # icons and images
│   │   └── icon.svg
│   └── js/  # app code
│       └── app.js  # The page
├── data/  # data files the app reads
│   ├── catalog.json  # Titles, categories, and live site URLs
│   ├── repos-fallback.json  # A saved copy of the public repo list
│   └── status.json  # In-progress projects, percents, and the milestone labels
├── docs/  # Screenshots used in this README
│   ├── screenshots/  # screenshots used in this README
│   │   ├── art-filter.png
│   │   ├── mobile.png
│   │   └── roadmap.png
│   ├── hero.png  # README hero image
│   └── social-preview.png  # 1280×640 link preview image
├── tests/  # automated tests
│   └── shots.js  # Headless Chrome script that captures those screenshots
├── index.html  # the page (GitHub Pages serves it from the repo root)
├── LICENSE  # MIT
└── README.md
```

## License

Released under the [MIT License](LICENSE).

MIT. See [LICENSE](LICENSE).
