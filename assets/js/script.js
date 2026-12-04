"use strict";

// Sidebar toggle (mobile)
var sidebar = document.querySelector("[data-sidebar]");
var sidebarBtn = document.querySelector("[data-sidebar-btn]");
if (sidebar && sidebarBtn) {
  sidebarBtn.addEventListener("click", function () {
    sidebar.classList.toggle("active");
  });
}

// Portfolio - live GitHub repositories
var portfolioList = document.querySelector("[data-projects-list]");
var portfolioPrevBtn = document.querySelector("[data-project-prev]");
var portfolioNextBtn = document.querySelector("[data-project-next]");
var portfolioPageStatus = document.querySelector("[data-project-page-status]");
var portfolioFilterBtns = document.querySelectorAll("[data-portfolio-filter-btn]");

var GITHUB_REPOS_URL = "https://api.github.com/users/pikadv/repos?sort=pushed&per_page=100&type=owner";
var PINNED_REPO_NAMES = ["pikadv.github.io", "leaderboard-react", "jakeelwood-webproject", "simple-calculator", "basketball-scoreboard"];
var portfolioState = { repos: [], currentPage: 0, pageSize: 6, activeFilter: "pinned" };

function getVisibleRepos() {
  if (portfolioState.activeFilter === "pinned") {
    return portfolioState.repos.filter(function (repo) { return PINNED_REPO_NAMES.indexOf(repo.name) !== -1; });
  }
  return portfolioState.repos;
}

function createRepoCard(repo) {
  var li = document.createElement("li");
  li.className = "project-item active";
  var link = document.createElement("a");
  link.href = repo.homepage && repo.homepage.trim() ? repo.homepage : repo.html_url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.title = repo.description || repo.name;
  var figure = document.createElement("figure");
  figure.className = "project-img";
  var iconBox = document.createElement("div");
  iconBox.className = "project-item-icon-box";
  iconBox.innerHTML = '<ion-icon name="eye-outline"></ion-icon>';
  var image = document.createElement("img");
  var imageUrl = "https://opengraph.githubassets.com/1/" + repo.full_name;
  image.alt = repo.name + " repository preview";
  image.loading = "lazy";
  var imageAttempts = 0;
  image.addEventListener("error", function () {
    imageAttempts += 1;
    if (imageAttempts <= 3) {
      window.setTimeout(function () {
        image.src = imageUrl + "?retry=" + imageAttempts;
      }, 900 * imageAttempts);
    } else {
      var fallback = document.createElement("div");
      fallback.className = "project-img-fallback";
      fallback.textContent = repo.name.charAt(0).toUpperCase();
      figure.replaceChild(fallback, image);
    }
  });
  image.src = imageUrl;
  figure.appendChild(iconBox);
  figure.appendChild(image);
  var title = document.createElement("h3");
  title.className = "project-title";
  title.textContent = repo.name;
  var category = document.createElement("p");
  category.className = "project-category";
  category.textContent = repo.language || "Other";
  link.appendChild(figure);
  link.appendChild(title);
  link.appendChild(category);
  li.appendChild(link);
  return li;
}

function updatePagination() {
  if (!portfolioPageStatus) return;
  var totalPages = Math.max(1, Math.ceil(getVisibleRepos().length / portfolioState.pageSize));
  if (portfolioState.currentPage > totalPages - 1) portfolioState.currentPage = totalPages - 1;
  portfolioPageStatus.textContent = "Page " + (portfolioState.currentPage + 1) + " of " + totalPages;
  if (portfolioPrevBtn) portfolioPrevBtn.disabled = portfolioState.currentPage <= 0;
  if (portfolioNextBtn) portfolioNextBtn.disabled = portfolioState.currentPage >= totalPages - 1;
}

function renderRepos() {
  if (!portfolioList) return;
  portfolioList.innerHTML = "";
  var visible = getVisibleRepos();
  var start = portfolioState.currentPage * portfolioState.pageSize;
  visible.slice(start, start + portfolioState.pageSize).forEach(function (repo) {
    portfolioList.appendChild(createRepoCard(repo));
  });
  updatePagination();
}

function processRepos(data) {
  portfolioState.repos = data
    .filter(function (repo) { return !repo.fork && !repo.archived; })
    .sort(function (a, b) { return new Date(b.pushed_at) - new Date(a.pushed_at); });
  var loading = document.querySelector("[data-project-loading]");
  if (portfolioState.repos.length === 0) {
    if (loading) loading.innerHTML = '<p class="project-category">No public repositories were found.</p>';
    return;
  }
  portfolioState.currentPage = 0;
  renderRepos();
}


var FALLBACK_REPOS = [
  { name: "pikadv.github.io", full_name: "pikadv/pikadv.github.io", html_url: "https://github.com/pikadv/pikadv.github.io", homepage: "https://pikadv.app", description: null, language: "HTML", fork: false, archived: false, pushed_at: "2026-09-17T13:15:12Z" },
  { name: "leaderboard-react", full_name: "pikadv/leaderboard-react", html_url: "https://github.com/pikadv/leaderboard-react", homepage: "", description: null, language: "JavaScript", fork: false, archived: false, pushed_at: "2024-10-11T00:00:00Z" },
  { name: "jakeelwood-webproject", full_name: "pikadv/jakeelwood-webproject", html_url: "https://github.com/pikadv/jakeelwood-webproject", homepage: "", description: "Project of Keven Powell's course.", language: "HTML", fork: false, archived: false, pushed_at: "2023-09-25T10:42:53Z" },
  { name: "simple-calculator", full_name: "pikadv/simple-calculator", html_url: "https://github.com/pikadv/simple-calculator", homepage: "", description: null, language: "JavaScript", fork: false, archived: false, pushed_at: "2024-10-11T00:00:00Z" },
  { name: "basketball-scoreboard", full_name: "pikadv/basketball-scoreboard", html_url: "https://github.com/pikadv/basketball-scoreboard", homepage: "", description: null, language: "JavaScript", fork: false, archived: false, pushed_at: "2024-10-11T12:56:44Z" }
];

function loadRepos() {
  if (!portfolioList) return;
  var cacheKey = "github_portfolio_repos";
  var cacheTimeKey = "github_portfolio_time";
  var cacheDuration = 6 * 60 * 60 * 1000;
  var cached = null;
  var cachedTime = null;
  try {
    cached = localStorage.getItem(cacheKey);
    cachedTime = localStorage.getItem(cacheTimeKey);
  } catch (e) { /* storage unavailable */ }
  if (cached && cachedTime && Date.now() - Number(cachedTime) < cacheDuration) {
    processRepos(JSON.parse(cached));
    return;
  }
  fetch(GITHUB_REPOS_URL, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("GitHub request failed: " + response.status);
      return response.json();
    })
    .then(function (repos) {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(repos));
        localStorage.setItem(cacheTimeKey, String(Date.now()));
      } catch (e) { /* storage unavailable */ }
      processRepos(repos);
    })
    .catch(function () {
      if (cached) {
        processRepos(JSON.parse(cached));
      } else {
        processRepos(FALLBACK_REPOS);
      }
    });
}

portfolioFilterBtns.forEach(function (btn) {
  btn.addEventListener("click", function () {
    portfolioState.activeFilter = btn.dataset.portfolioFilter || "pinned";
    portfolioState.currentPage = 0;
    portfolioFilterBtns.forEach(function (b) { b.classList.remove("active"); });
    btn.classList.add("active");
    renderRepos();
  });
});
if (portfolioPrevBtn) portfolioPrevBtn.addEventListener("click", function () {
  if (portfolioState.currentPage > 0) { portfolioState.currentPage -= 1; renderRepos(); }
});
if (portfolioNextBtn) portfolioNextBtn.addEventListener("click", function () {
  var totalPages = Math.max(1, Math.ceil(getVisibleRepos().length / portfolioState.pageSize));
  if (portfolioState.currentPage < totalPages - 1) { portfolioState.currentPage += 1; renderRepos(); }
});

// Contact form - enable submit only when valid
var form = document.querySelector("[data-form]");
var formBtn = document.querySelector("[data-form-btn]");
if (form && formBtn) {
  form.querySelectorAll("[data-form-input]").forEach(function (input) {
    input.addEventListener("input", function () {
      if (form.checkValidity()) formBtn.removeAttribute("disabled");
      else formBtn.setAttribute("disabled", "");
    });
  });
}

// Blog - live Blogger feed
var blogList = document.querySelector("[data-blog-posts-list]");
var blogTimeoutId = null;

function stripHtml(html) {
  var tmp = document.createElement("div");
  tmp.innerHTML = String(html)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|h[1-6]|li|div|blockquote|section|article)>/gi, " </$1>");
  return tmp.textContent || tmp.innerText || "";
}

function renderBlogPosts(entries) {
  if (!blogList) return;
  blogList.innerHTML = "";
  entries.forEach(function (entry) {
    var title = entry.title && entry.title.$t ? entry.title.$t : "Untitled post";
    var altLink = (entry.link || []).filter(function (l) { return l.rel === "alternate"; })[0];
    var postLink = altLink ? altLink.href : "#";
    var category = entry.category && entry.category.length ? entry.category[0].term : "Blog";
    var published = entry.published && entry.published.$t ? new Date(entry.published.$t) : null;
    var dateDisplay = "";
    var dateIso = "";
    if (published && !isNaN(published.getTime())) {
      dateIso = published.toISOString().split("T")[0];
      dateDisplay = published.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
    var content = entry.content && entry.content.$t ? entry.content.$t : "";
    var imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
    var image = imgMatch ? imgMatch[1] : (entry["media$thumbnail"] ? entry["media$thumbnail"].url : "");
    var summarySource = (entry.summary && entry.summary.$t) || content || "";
    var summary = stripHtml(summarySource).replace(/\s+/g, " ").trim();
    if (summary.length > 140) {
      var cut = summary.slice(0, 140);
      var lastSpace = cut.lastIndexOf(" ");
      summary = (lastSpace > 60 ? cut.slice(0, lastSpace) : cut).trim() + "...";
    }
    var li = document.createElement("li");
    li.className = "blog-post-item";
    var a = document.createElement("a");
    a.href = postLink;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    var figure = document.createElement("figure");
    figure.className = "blog-banner-box";
    if (image) {
      var img = document.createElement("img");
      img.src = image;
      img.alt = title;
      img.loading = "lazy";
      figure.appendChild(img);
    }
    var contentDiv = document.createElement("div");
    contentDiv.className = "blog-content";
    var meta = document.createElement("div");
    meta.className = "blog-meta";
    var cat = document.createElement("p");
    cat.className = "blog-category";
    cat.textContent = category;
    var dot = document.createElement("span");
    dot.className = "dot";
    var time = document.createElement("time");
    time.setAttribute("datetime", dateIso);
    time.textContent = dateDisplay;
    meta.appendChild(cat);
    meta.appendChild(dot);
    meta.appendChild(time);
    var h3 = document.createElement("h3");
    h3.className = "h3 blog-item-title";
    h3.textContent = title;
    var p = document.createElement("p");
    p.className = "blog-text";
    p.textContent = summary;
    contentDiv.appendChild(meta);
    contentDiv.appendChild(h3);
    contentDiv.appendChild(p);
    a.appendChild(figure);
    a.appendChild(contentDiv);
    li.appendChild(a);
    blogList.appendChild(li);
  });
}

window.handleBloggerFeed = function (feedData) {
  window.clearTimeout(blogTimeoutId);
  var entries = feedData && feedData.feed && feedData.feed.entry ? feedData.feed.entry : [];
  var loading = document.querySelector("[data-blog-loading]");
  if (!entries.length) {
    if (loading) loading.innerHTML = '<p class="blog-text">No blog posts were found.</p>';
    return;
  }
  renderBlogPosts(entries);
};

function loadBlogPosts() {
  if (!blogList) return;
  var script = document.createElement("script");
  script.src = "https://pikadv.blogspot.com/feeds/posts/default?alt=json-in-script&max-results=6&callback=handleBloggerFeed";
  script.async = true;
  script.onerror = function () {
    window.clearTimeout(blogTimeoutId);
    var loading = document.querySelector("[data-blog-loading]");
    if (loading) loading.innerHTML = '<p class="blog-text">Latest posts could not be loaded right now.</p>';
  };
  blogTimeoutId = window.setTimeout(function () {
    var loading = document.querySelector("[data-blog-loading]");
    if (loading) loading.innerHTML = '<p class="blog-text">Latest posts could not be loaded right now.</p>';
  }, 10000);
  document.body.appendChild(script);
}

// FAQ - keep only one answer open at a time
var faqItems = document.querySelectorAll(".faq-item");
faqItems.forEach(function (item) {
  item.addEventListener("toggle", function () {
    if (item.open) {
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    }
  });
});

// Page navigation
var navLinks = document.querySelectorAll("[data-nav-link]");
var pages = document.querySelectorAll("[data-page]");
navLinks.forEach(function (link) {
  link.addEventListener("click", function () {
    var target = link.innerText.trim().toLowerCase();
    pages.forEach(function (page) {
      page.classList.toggle("active", page.dataset.page === target);
    });
    navLinks.forEach(function (l) {
      l.classList.toggle("active", l === link);
    });
    window.scrollTo(0, 0);
  });
});

document.addEventListener("DOMContentLoaded", function () {
  loadRepos();
  loadBlogPosts();
});
