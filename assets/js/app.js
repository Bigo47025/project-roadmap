(function () {
  "use strict";

  var USER = "Bigo47025";
  var API_URL = "https://api.github.com/users/" + USER + "/repos?per_page=100&sort=pushed&type=owner";
  var CACHE_KEY = "project-roadmap-cache-v1";
  var CACHE_MS = 30 * 60 * 1000;
  var FILTERS = ["All", "Art", "Games", "Tools", "Sports", "Local"];
  var LANG_COLORS = { JavaScript: "#f1e05a", Python: "#3572a5", HTML: "#e34c26", CSS: "#563d7c" };

  var state = {
    catalog: { categories: {}, pages: {}, titles: {}, hidden: ["Bigo47025"] },
    status: { milestones: [], projects: [], updated: "" },
    repos: [],
    source: "fallback",
    fetchedAt: null,
    filter: "All",
    query: ""
  };

  function $(id) { return document.getElementById(id); }

  function titleize(name) {
    return String(name || "").split("-").map(function (w) {
      var lower = w.toLowerCase();
      if (lower === "gta6") return "GTA 6";
      if (lower === "ascii") return "ASCII";
      if (lower === "ps4" || lower === "ps5") return lower.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(" ");
  }

  function displayName(name, catalog, statusProj) {
    if (statusProj && statusProj.title) return statusProj.title;
    if (catalog.titles && catalog.titles[name]) return catalog.titles[name];
    return titleize(name);
  }

  function formatWhen(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    var sec = Math.round((Date.now() - d.getTime()) / 1000);
    if (sec < 60) return "just now";
    if (sec < 3600) return Math.floor(sec / 60) + " min ago";
    if (sec < 86400) {
      var h = Math.floor(sec / 3600);
      return h === 1 ? "1 hour ago" : h + " hours ago";
    }
    if (sec < 86400 * 7) {
      var days = Math.floor(sec / 86400);
      return days === 1 ? "1 day ago" : days + " days ago";
    }
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  function formatStamp(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString("en-US", {
      month: "short", day: "numeric", year: "numeric",
      hour: "numeric", minute: "2-digit", timeZoneName: "short"
    });
  }

  function milestoneFor(pct, milestones) {
    var list = (milestones || []).slice().sort(function (a, b) { return a.pct - b.pct; });
    var cur = { pct: 0, label: "Not started" };
    for (var i = 0; i < list.length; i++) {
      if (pct >= list[i].pct) cur = list[i];
    }
    return cur;
  }

  function categoriesOf(name, topics, catalog, statusProj) {
    if (statusProj && statusProj.categories && statusProj.categories.length) return statusProj.categories.slice();
    if (catalog.categories && catalog.categories[name]) return catalog.categories[name].slice();
    var t = (topics || []).map(function (x) { return String(x).toLowerCase(); });
    var cats = [];
    function add(c) { if (cats.indexOf(c) === -1) cats.push(c); }
    t.forEach(function (x) {
      if (/art|mosaic|pixel|ascii|generative|procedural/.test(x)) add("Art");
      if (/game|gaming|playstation|arcade|elden/.test(x)) add("Games");
      if (/nfl|bengals|sport|golf|playoff/.test(x)) add("Sports");
      if (/cincinnati|indiana|civic|homestead|local/.test(x)) add("Local");
    });
    if (!cats.length) add("Tools");
    return cats;
  }

  function pagesUrl(repo, catalog) {
    var home = ((repo && repo.homepage) || "").trim();
    if (/^https?:\/\//i.test(home)) return home;
    if (catalog.pages && catalog.pages[repo.name]) return catalog.pages[repo.name];
    var topics = repo.topics || [];
    if (topics.indexOf("github-pages") !== -1) {
      return "https://bigo47025.github.io/" + repo.name + "/";
    }
    return null;
  }

  function getJson(url) {
    return fetch(url, { headers: { Accept: "application/json" } }).then(function (res) {
      if (!res.ok) throw new Error("http " + res.status);
      return res.json();
    });
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.repos)) return null;
      return data;
    } catch (e) {
      return null;
    }
  }

  function writeCache(repos, fetchedAt) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ repos: repos, fetchedAt: fetchedAt }));
    } catch (e) { /* ignore quota */ }
  }

  function loadGithubRepos() {
    var cache = readCache();
    var cacheIsFresh = cache && cache.fetchedAt && (Date.now() - new Date(cache.fetchedAt).getTime() < CACHE_MS);

    function fallback(reason) {
      if (cache && cache.repos && cache.repos.length) {
        return {
          repos: cache.repos,
          source: "browser-cache",
          fetchedAt: cache.fetchedAt,
          reason: reason
        };
      }
      return getJson("data/repos-fallback.json").then(function (fb) {
        return {
          repos: fb.repos || [],
          source: "fallback",
          fetchedAt: fb.fetchedAt,
          reason: reason
        };
      });
    }

    if (cacheIsFresh) {
      // Still try a live refresh in the background later; show fresh cache immediately
      // by attempting network first only when cache is stale. Fresh cache: return it,
      // then optionally refresh. For simplicity, use cache and skip a request to be kind
      // to the unauthenticated rate limit.
      return Promise.resolve({
        repos: cache.repos,
        source: "browser-cache",
        fetchedAt: cache.fetchedAt
      });
    }

    return fetch(API_URL, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (res) {
        if (res.status === 403 || res.status === 429) throw new Error("rate-limit");
        if (!res.ok) throw new Error("http " + res.status);
        return res.json();
      })
      .then(function (repos) {
        if (!Array.isArray(repos)) throw new Error("bad-shape");
        var fetchedAt = new Date().toISOString();
        writeCache(repos, fetchedAt);
        return { repos: repos, source: "live", fetchedAt: fetchedAt };
      })
      .catch(function (err) {
        return fallback(String(err && err.message ? err.message : err));
      });
  }

  function statusByName() {
    var map = {};
    (state.status.projects || []).forEach(function (p) { map[p.name] = p; });
    return map;
  }

  function mergedProgress() {
    var repos = {};
    state.repos.forEach(function (r) { repos[r.name] = r; });
    return (state.status.projects || []).map(function (p) {
      var repo = repos[p.name];
      var pct = Number(p.pct) || 0;
      var statusText = p.status || "In progress";
      var live = null;
      if (repo) {
        live = pagesUrl(repo, state.catalog);
        if (live && pct < 90) {
          pct = 90;
          statusText = "Live";
        }
        if (!live) live = repo.html_url;
      }
      return {
        name: p.name,
        title: displayName(p.name, state.catalog, p),
        description: p.description || (repo && repo.description) || "",
        categories: categoriesOf(p.name, (repo && repo.topics) || [], state.catalog, p),
        pct: pct,
        status: statusText,
        repo: repo || null,
        live: live,
        milestone: milestoneFor(pct, state.status.milestones)
      };
    });
  }

  function liveCards() {
    var sMap = statusByName();
    var hidden = state.catalog.hidden || [];
    return state.repos.filter(function (r) {
      if (r.fork) return false;
      if (hidden.indexOf(r.name) !== -1) return false;
      return true;
    }).map(function (r) {
      var sp = sMap[r.name];
      return {
        name: r.name,
        title: displayName(r.name, state.catalog, sp),
        description: (r.description || (sp && sp.description) || "").trim(),
        categories: categoriesOf(r.name, r.topics || [], state.catalog, sp),
        language: r.language,
        stars: r.stargazers_count || 0,
        pushed: r.pushed_at,
        topics: r.topics || [],
        repoUrl: r.html_url,
        live: pagesUrl(r, state.catalog)
      };
    });
  }

  function matches(item) {
    if (state.filter !== "All" && item.categories.indexOf(state.filter) === -1) return false;
    var q = state.query.trim().toLowerCase();
    if (!q) return true;
    var hay = [item.title, item.name, item.description].concat(item.categories, item.topics || []).join(" ").toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function chips(cats) {
    return cats.map(function (c) {
      return '<span class="chip ' + escapeHtml(c) + '">' + escapeHtml(c) + "</span>";
    }).join("");
  }

  function renderStats(progress, cards) {
    var liveCount = cards.filter(function (c) { return c.live; }).length;
    var inFlight = progress.filter(function (p) { return p.pct < 90; }).length;
    var sourceLabel = "Live from GitHub";
    if (state.source === "browser-cache") sourceLabel = "Saved in this browser";
    if (state.source === "fallback") sourceLabel = "Saved copy";
    $("stats").innerHTML =
      '<div class="stat"><span>Live sites</span><strong>' + liveCount + "</strong></div>" +
      '<div class="stat"><span>In progress</span><strong>' + inFlight + "</strong></div>" +
      '<div class="stat"><span>Public repos</span><strong>' + cards.length + "</strong></div>" +
      '<div class="stat"><span>List source</span><strong style="font-size:1.05rem">' + escapeHtml(sourceLabel) + "</strong></div>";
  }

  function renderBanner() {
    var el = $("banner");
    if (state.source === "live") {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    var when = formatStamp(state.fetchedAt);
    if (state.source === "rate-limit" || state.source === "fallback" || state.source === "browser-cache") {
      var reason = state.reason === "rate-limit"
        ? "GitHub's public request limit was reached, so this page is showing a saved project list"
        : "This page could not refresh the live project list, so it is showing a saved copy";
      if (state.source === "browser-cache" && state.reason == null) {
        reason = "Showing a recently saved project list from this browser to stay under GitHub's public request limit";
      }
      el.textContent = reason + (when ? " (from " + when + "). Live project links still work." : ". Live project links still work.");
      el.hidden = false;
    }
  }

  function renderProgress(progress) {
    var section = $("progress-section");
    var list = $("progress-list");
    var visible = progress.filter(matches).filter(function (p) { return p.pct < 100; });
    // Always show in-progress (pct < 90) even if also live; hide verified-complete ones
    visible = progress.filter(function (p) { return p.pct < 100; }).filter(matches);
    if (!visible.length) {
      section.hidden = true;
      list.innerHTML = "";
      return;
    }
    section.hidden = false;
    list.innerHTML = visible.map(function (p) {
      var width = Math.max(0, Math.min(100, p.pct));
      var link = p.live
        ? ' · <a href="' + escapeHtml(p.live) + '">' + (p.pct >= 90 ? "Open live site" : "Open") + "</a>"
        : "";
      return '<article class="p-card">' +
        '<div class="p-top"><h3>' + escapeHtml(p.title) + '</h3><span class="pct">' + width + "%</span></div>" +
        "<p>" + escapeHtml(p.description) + "</p>" +
        '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + width +
        '" aria-label="' + escapeHtml(p.title) + ' progress"><i style="width:' + width + '%"></i></div>' +
        '<div class="p-meta"><span>' + escapeHtml(p.status) + "</span><span>" +
        escapeHtml(p.milestone.label) + " · " + p.milestone.pct + "%</span>" +
        '<span class="tags" style="margin:0">' + chips(p.categories) + "</span>" + link + "</div>" +
        "</article>";
    }).join("");
  }

  function renderFilters() {
    $("filters").innerHTML = FILTERS.map(function (f) {
      var active = state.filter === f;
      return '<button type="button" role="tab" aria-selected="' + active +
        '" data-filter="' + f + '"' + (active ? ' class="on"' : "") + ">" +
        escapeHtml(f) + "</button>";
    }).join("");
  }

  function renderGrid(cards) {
    var visible = cards.filter(matches);
    $("empty").hidden = visible.length > 0;
    $("grid").innerHTML = visible.map(function (c) {
      var lang = c.language
        ? '<span class="lang"><i class="dot ' + escapeHtml(c.language) + '" style="' +
          (LANG_COLORS[c.language] ? "background:" + LANG_COLORS[c.language] : "") +
          '"></i>' + escapeHtml(c.language) + "</span>"
        : "";
      var stars = '<span>' + c.stars + (c.stars === 1 ? " star" : " stars") + "</span>";
      var pushed = c.pushed ? "<span>Updated " + escapeHtml(formatWhen(c.pushed)) + "</span>" : "";
      var topicChips = (c.topics || []).slice(0, 4).map(function (t) {
        return '<span class="chip">' + escapeHtml(t) + "</span>";
      }).join("");
      var liveBtn = c.live
        ? '<a class="btn primary" href="' + escapeHtml(c.live) + '">Live site</a>'
        : "";
      var repoBtn = c.repoUrl
        ? '<a class="btn" href="' + escapeHtml(c.repoUrl) + '">Code</a>'
        : "";
      return '<article class="card">' +
        '<div class="tags">' + chips(c.categories) + "</div>" +
        "<h3>" + (c.live || c.repoUrl
          ? '<a href="' + escapeHtml(c.live || c.repoUrl) + '">' + escapeHtml(c.title) + "</a>"
          : escapeHtml(c.title)) + "</h3>" +
        '<p class="desc">' + escapeHtml(c.description || "Public repository.") + "</p>" +
        (topicChips ? '<div class="tags">' + topicChips + "</div>" : "") +
        '<div class="meta">' + lang + stars + pushed + "</div>" +
        '<div class="actions">' + liveBtn + repoBtn + "</div>" +
        "</article>";
    }).join("");
  }

  function render() {
    var progress = mergedProgress();
    var cards = liveCards();
    renderStats(progress, cards);
    renderBanner();
    renderProgress(progress);
    renderFilters();
    renderGrid(cards);
  }

  function bind() {
    $("filters").addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      state.filter = btn.getAttribute("data-filter");
      render();
    });
    $("search").addEventListener("input", function (e) {
      state.query = e.target.value;
      render();
    });
  }

  function init() {
    bind();
    renderFilters();
    Promise.all([
      getJson("data/catalog.json").catch(function () { return state.catalog; }),
      getJson("data/status.json").catch(function () { return state.status; }),
      loadGithubRepos()
    ]).then(function (parts) {
      var catalog = parts[0];
      var status = parts[1];
      var gh = parts[2];
      state.catalog = Object.assign({}, state.catalog, catalog || {});
      state.status = status || state.status;
      var hidden = state.catalog.hidden || [];
      state.repos = (gh.repos || []).filter(function (r) {
        return r && !r.fork && hidden.indexOf(r.name) === -1;
      });
      state.source = gh.source;
      state.fetchedAt = gh.fetchedAt;
      state.reason = gh.reason;
      render();
    }).catch(function () {
      $("banner").hidden = false;
      $("banner").textContent = "Could not load the project list. Try refreshing the page.";
    });
  }

  init();
})();
