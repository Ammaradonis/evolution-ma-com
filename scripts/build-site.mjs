import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "public");
const sourceDir = path.join(root, "src");
const oldOrigin = "https://evolution-ma.com";
const heroImage =
  "https://marketmusclescdn.nyc3.digitaloceanspaces.com/wp-content/uploads/sites/792/2022/07/15161358/Jaimes-Martial-Arts-facebook-1.jpg";
const footerImage =
  "https://marketmusclescdn.nyc3.digitaloceanspaces.com/wp-content/uploads/sites/792/2022/07/15160742/Jaimes-Martial-Arts-footer-scaled.jpg";
const logoImage =
  "https://marketmusclescdn.nyc3.digitaloceanspaces.com/wp-content/uploads/sites/792/2022/07/15160534/favicon.png";
const defaultPostImage =
  "https://marketmusclescdn.nyc3.digitaloceanspaces.com/wp-content/uploads/sites/792/2023/09/29173212/Instagram_ProfilePicture_Image-removebg-1.png";

const programFiles = [
  "evolution_ma_com_wp_json_wp_v2_program_217.json",
  "evolution_ma_com_wp_json_wp_v2_program_240.json",
  "evolution_ma_com_wp_json_wp_v2_program_379.json",
  "evolution_ma_com_wp_json_wp_v2_program_27.json"
];

const locationFiles = [
  "evolution_ma_com_wp_json_wp_v2_location_879.json",
  "evolution_ma_com_wp_json_wp_v2_location_878.json",
  "evolution_ma_com_wp_json_wp_v2_location_134.json"
];

const postFiles = [
  "evolution_ma_com_wp_json_wp_v2_posts_440.json",
  "evolution_ma_com_wp_json_wp_v2_posts_437.json",
  "evolution_ma_com_wp_json_wp_v2_posts_435.json"
];

const crawlPages = {
  home: "evolution_ma_com.json",
  blog: "evolution_ma_com_blog.json",
  about: "evolution_ma_com_about_us.json",
  privacy: "evolution_ma_com_privacy_policy.json",
  terms: "evolution_ma_com_terms_and_conditions.json"
};

const requiredRoutes = new Set(["/"]);
const assets = new Set([heroImage, footerImage, logoImage, defaultPostImage]);

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
}

function readWp(file) {
  const crawl = readJson(file);
  return JSON.parse(crawl.content.visible_text);
}

function stripTags(html = "") {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&#8211;/g, "-")
    .replace(/&#038;/g, "&")
    .replace(/&amp;/g, "&")
    .replace(/&hellip;/g, "...")
    .replace(/&[#\w]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function excerpt(html, max = 210) {
  const text = stripTags(html);
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, "")}...`;
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}

function routeFromLink(link) {
  const url = new URL(link);
  let route = url.pathname;
  if (!route.endsWith("/")) route += "/";
  return route;
}

function fileForRoute(route) {
  if (route === "/") return path.join(outDir, "index.html");
  return path.join(outDir, route.replace(/^\/|\/$/g, ""), "index.html");
}

function writeRoute(route, html) {
  requiredRoutes.add(route);
  const file = fileForRoute(route);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

function copyStatic() {
  fs.mkdirSync(outDir, { recursive: true });
  fs.copyFileSync(path.join(sourceDir, "styles.css"), path.join(outDir, "styles.css"));
  fs.copyFileSync(path.join(sourceDir, "main.js"), path.join(outDir, "main.js"));
  fs.writeFileSync(
    path.join(outDir, "_headers"),
    [
      "/*",
      "  X-Content-Type-Options: nosniff",
      "  X-Frame-Options: SAMEORIGIN",
      "  Referrer-Policy: strict-origin-when-cross-origin",
      "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
      ""
    ].join("\n")
  );
}

function cleanHtml(html = "") {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(new RegExp(oldOrigin.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"), "")
    .replace(/http:\/\/jaimesma\.com/g, "")
    .replace(/\b(href|src)=["']([^"']+)["']/gi, (_match, attr, value) => {
      const cleaned = /^(https?:|\/|mailto:|tel:|#)/.test(value) ? value.replace(/\s+/g, "") : value;
      return `${attr}="${cleaned}"`;
    })
    .replace(/href="\/"/g, 'href="/"')
    .replace(/class="btn btn-solid btn-color-primary btn-font- pop-opt"/g, 'class="btn btn-solid btn-color-primary pop-opt"')
    .replace(/class="btn btn-solid btn-color-primary btn-font- "/g, 'class="btn btn-solid btn-color-primary"')
    .replace(/class="btn btn-outline btn-color-white btn-font- "/g, 'class="btn btn-outline btn-color-white"')
    .replace(/class="btn btn-solid btn-color-secondary btn-font- "/g, 'class="btn btn-solid btn-color-secondary"');
}

function collectAssetsFromHtml(html) {
  const patterns = [
    /(?:src|href)=["'](https?:\/\/[^"']+\.(?:png|jpe?g|gif|webp|svg)(?:\?[^"']*)?)["']/gi,
    /url\(["']?(https?:\/\/[^"')]+\.(?:png|jpe?g|gif|webp|svg)(?:\?[^"')]+)?)["']?\)/gi
  ];
  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) assets.add(match[1]);
  }
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function header() {
  return `
    <div class="site-topbar">
      <div class="container">
        <div class="topbar-locations">
          <a href="/location/lincoln-ca/">Lincoln, CA</a>
          <a href="/location/san-francisco-ca/">San Francisco, CA</a>
          <a href="/location/rocklin-ca/">Rocklin, CA</a>
        </div>
        <label>
          <span class="sr-only">Select location</span>
          <select class="location-select" data-location-select>
            <option value="">Select location</option>
            <option value="/location/lincoln-ca/">Lincoln, CA</option>
            <option value="/location/san-francisco-ca/">San Francisco, CA</option>
            <option value="/location/rocklin-ca/">Rocklin, CA</option>
          </select>
        </label>
      </div>
    </div>
    <header class="site-header">
      <div class="container">
        <a class="brand" href="/" aria-label="Evolution Martial Arts home">
          <span class="brand-badge">E</span>
          <span>
            <span class="brand-mark">Evolution Martial Arts</span>
            <span class="brand-subtitle">Rocklin, San Francisco, and Lincoln Martial Arts & Fitness for All Ages!</span>
          </span>
        </a>
        <button class="nav-toggle" type="button" aria-label="Open menu" aria-expanded="false"><span></span></button>
        <nav class="site-nav" aria-label="Main navigation">
          <a href="/">Home</a>
          <div class="menu">
            <button class="menu-trigger" type="button">Programs</button>
            <div class="menu-panel">
              ${programs
                .map((program) => `<a href="${routeFromLink(program.link)}">${program.title.rendered}</a>`)
                .join("")}
            </div>
          </div>
          <a href="/blog/">Blog</a>
          <a href="#contact">Contact</a>
          <a class="header-cta" href="#lead-modal" data-open-lead>Request Information</a>
        </nav>
      </div>
    </header>`;
}

function footer() {
  return `
    <section id="contact" class="quick-contact">
      <div class="container">
        <div class="section-head">
          <span class="content-sub-header">View our web special & access our schedule</span>
          <h2>Get Started Today</h2>
          <p>Secure your spot and request program information from Evolution Martial Arts.</p>
        </div>
        ${leadForm("footer")}
      </div>
    </section>
    <footer class="site-footer">
      <div class="footer-main">
        <div class="container footer-grid">
          <div>
            <div class="footer-title">Family owned and operated since 1989.</div>
            <p>Since opening our first location we've been committed to bringing confidence-building martial arts classes to the community!</p>
          </div>
          ${locations.map(locationFooter).join("")}
        </div>
      </div>
      <div class="footer-bottom">
        <div class="container">
          <span>&copy; Evolution Martial Arts</span>
          <span><a href="/privacy-policy/">Privacy Policy</a> | <a href="/terms-and-conditions/">Terms and Conditions</a></span>
        </div>
      </div>
    </footer>
    <div class="modal" id="lead-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="lead-modal-title">
      <div class="modal-panel">
        <button class="modal-close" type="button" aria-label="Close" data-close-modal>&times;</button>
        <span class="content-sub-header">Limited Time & Availability</span>
        <h2 id="lead-modal-title">Access Our Schedule</h2>
        <p>Request more information today to find out how you or your child can start training.</p>
        ${leadForm("modal")}
      </div>
    </div>`;
}

function leadForm(id) {
  return `
    <form class="lead-form" data-form="${id}">
      <div class="form-message" style="display:none"></div>
      <label class="field-label">
        Full Name
        <input type="text" name="full_name" autocomplete="name" required>
      </label>
      <label class="field-label">
        Email
        <input type="email" name="email" autocomplete="email" required>
      </label>
      <label class="field-label">
        Phone Number
        <input type="tel" name="phone" autocomplete="tel" required>
      </label>
      <label class="field-label">
        Program
        <select name="program" required>
          <option value="">Select a Program</option>
          ${programs.map((program) => `<option>${program.title.rendered}</option>`).join("")}
        </select>
      </label>
      <label class="field-label full">
        Location
        <select name="location" required>
          <option value="">Select Location</option>
          ${locations.map((location) => `<option>${location.title.rendered}</option>`).join("")}
        </select>
      </label>
      <button class="btn full" type="submit">Get Started Today!</button>
    </form>`;
}

function locationFooter(location) {
  const text = stripTags(location.content.rendered);
  const address = text.match(/Address (.*?) Phone Number/)?.[1] || "";
  const phone = text.match(/Phone Number (.*?) Email Address/)?.[1] || "";
  const email = text.match(/Email Address ([^\s]+@\S+)/)?.[1] || "";
  return `
    <div>
      <div class="footer-title">${location.title.rendered}</div>
      <address>${address}</address>
      <p><a href="tel:${phone.replace(/\D/g, "")}">${phone}</a><br><a href="mailto:${email}">${email}</a></p>
    </div>`;
}

function layout({ title, description, route, body, pageClass = "", hero = heroImage }) {
  const safeTitle = title.includes("Evolution Martial Arts") ? title : `${title} | Evolution Martial Arts`;
  collectAssetsFromHtml(body);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(safeTitle)}</title>
  <meta name="description" content="${escapeHtml(description || "Evolution Martial Arts classes for kids, teens, and adults in Rocklin, San Francisco, and Lincoln.")}">
  <meta name="robots" content="index,follow">
  <link rel="canonical" href="${route}">
  <link rel="preconnect" href="https://marketmusclescdn.nyc3.digitaloceanspaces.com">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&family=Ubuntu:wght@400;500;700&display=swap" rel="stylesheet">
  <link rel="icon" href="${logoImage}">
  <link rel="stylesheet" href="/styles.css">
  <style>.page-hero{--hero-image:url('${hero}')}</style>
</head>
<body class="${pageClass}">
  <a class="skip-link" href="#main">Skip to content</a>
  ${header()}
  <main id="main">
    ${body}
  </main>
  ${footer()}
  <script src="/main.js"></script>
</body>
</html>`;
}

function pageHero(title, sub = "", eyebrow = "") {
  return `
    <section class="page-hero">
      <div class="container">
        ${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ""}
        <h1>${title}</h1>
        ${sub ? `<p>${sub}</p>` : ""}
      </div>
    </section>`;
}

function buildWpModulePage(wp, crawl, route, type) {
  const html = cleanHtml(wp.content.rendered);
  const body = `<div class="${type}-modules">${html}</div>`;
  writeRoute(
    route,
    layout({
      title: crawl.page?.title || stripTags(wp.title.rendered),
      description: crawl.page?.meta_description || excerpt(wp.content.rendered),
      route,
      pageClass: `${type}-page`,
      body
    })
  );
}

function buildBlogPage(route = "/blog/") {
  const crawl = readJson(crawlPages.blog);
  const cards = posts
    .map((post) => {
      const postRoute = routeFromLink(post.link);
      return `
        <article class="blog-card">
          <a class="blog-card-image" href="${postRoute}">
            <img src="${defaultPostImage}" alt="${escapeHtml(stripTags(post.title.rendered))}">
          </a>
          <div class="blog-card-body">
            <div class="post-meta">Uncategorized · ${formatDate(post.date)}</div>
            <h3><a href="${postRoute}">${post.title.rendered}</a></h3>
            <p>${excerpt(post.excerpt?.rendered || post.content.rendered, 240)}</p>
            <a class="recent-post-read-more" href="${postRoute}">Read More</a>
          </div>
        </article>`;
    })
    .join("");
  const body = `
    ${pageHero("Blog", "Martial arts and life skill tips from Evolution Martial Arts.")}
    <section class="page-shell">
      <div class="container blog-grid">${cards}</div>
    </section>`;
  writeRoute(
    route,
    layout({
      title: crawl.page.title,
      description: crawl.page.meta_description,
      route,
      pageClass: "blog-page",
      body
    })
  );
}

function buildPostPage(post) {
  const route = routeFromLink(post.link);
  const body = `
    ${pageHero(post.title.rendered, "", formatDate(post.date))}
    <section class="post-shell">
      <div class="container">
        <article class="post-content">${cleanHtml(post.content.rendered)}</article>
      </div>
    </section>`;
  writeRoute(
    route,
    layout({
      title: post.title.rendered,
      description: excerpt(post.content.rendered),
      route,
      pageClass: "post-page",
      body
    })
  );
}

function buildLocationPage(location) {
  const route = routeFromLink(location.link);
  const text = stripTags(location.content.rendered);
  const address = location.acf?.map?.address || text.match(/Address (.*?) Phone Number/)?.[1] || "";
  const locationContent = cleanHtml(location.content.rendered).replace(
    /<div id="[^"]+" class="module[^"]*full-width-map[\s\S]*$/i,
    ""
  );
  const body = `
    ${pageHero(location.title.rendered, address, "Evolution Martial Arts Location")}
    ${locationContent}
    <section class="module full-width-map">
      <div class="map-placeholder">
        <div>
          <span class="content-sub-header">Visit ${location.title.rendered}</span>
          <h2>${location.title.rendered}</h2>
          <p>${address}</p>
          <a class="btn btn-outline" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}" target="_blank" rel="noopener">Open in Maps</a>
        </div>
      </div>
    </section>`;
  writeRoute(
    route,
    layout({
      title: location.title.rendered,
      description: `${location.title.rendered} Evolution Martial Arts location, class hours, address, phone number, and map.`,
      route,
      pageClass: "location-page",
      body
    })
  );
}

function mainTextFromCrawl(file, title) {
  const crawl = readJson(file);
  const raw = (crawl.content.visible_text || "").replace(/\s+/g, " ").trim();
  const h1 = crawl.content.headings?.find((heading) => heading.level === "h1")?.text || title;
  const start = raw.indexOf(h1);
  const footerStart = raw.indexOf("Family owned and operated since 1989.");
  return {
    crawl,
    h1,
    text: raw.slice(start >= 0 ? start : 0, footerStart >= 0 ? footerStart : undefined).trim()
  };
}

function sectionsFromText(text, h1, headings) {
  let body = text.replace(h1, "").trim();
  const sectionHeadings = headings.filter((heading) => heading.level !== "h1").map((heading) => heading.text);
  if (!sectionHeadings.length) return `<p>${escapeHtml(body)}</p>`;

  const chunks = [];
  let introEnd = body.length;
  for (const heading of sectionHeadings) {
    const idx = body.indexOf(heading);
    if (idx >= 0) introEnd = Math.min(introEnd, idx);
  }
  const intro = body.slice(0, introEnd).trim();
  if (intro) chunks.push(`<p>${escapeHtml(intro)}</p>`);

  for (let i = 0; i < sectionHeadings.length; i += 1) {
    const heading = sectionHeadings[i];
    const start = body.indexOf(heading);
    if (start < 0) continue;
    const nextStarts = sectionHeadings
      .slice(i + 1)
      .map((next) => body.indexOf(next, start + heading.length))
      .filter((idx) => idx >= 0);
    const end = nextStarts.length ? Math.min(...nextStarts) : body.length;
    const content = body.slice(start + heading.length, end).trim();
    chunks.push(`<h4>${escapeHtml(heading)}</h4><p>${escapeHtml(content)}</p>`);
  }
  return chunks.join("\n");
}

function buildTextPage(file, route, fallbackTitle, notFound = false) {
  const { crawl, h1, text } = mainTextFromCrawl(file, fallbackTitle);
  const bodyContent = sectionsFromText(text, h1, crawl.content.headings || []);
  const body = `
    ${pageHero(escapeHtml(h1), notFound ? "Sorry, the page you're looking for can not be found. Please return to our home page." : "")}
    <section class="${notFound ? "not-found-shell" : "legal-shell"}">
      <div class="container ${notFound ? "not-found-content" : "legal-content"}">
        ${bodyContent}
        ${notFound ? '<div class="quick-actions"><a class="btn" href="/">Home</a></div>' : ""}
      </div>
    </section>`;
  writeRoute(
    route,
    layout({
      title: crawl.page.title || fallbackTitle,
      description: crawl.page.meta_description || excerpt(text),
      route,
      pageClass: notFound ? "not-found-page" : "legal-page",
      body
    })
  );
}

function build404() {
  const body = `
    ${pageHero("Page not found", "Sorry, the page you're looking for can not be found. Please return to our home page.")}
    <section class="not-found-shell">
      <div class="container not-found-content">
        <p>Sorry, the page you're looking for can not be found. Please return to our home page.</p>
        <div class="quick-actions"><a class="btn" href="/">Home</a></div>
      </div>
    </section>`;
  fs.writeFileSync(
    path.join(outDir, "404.html"),
    layout({
      title: "Page not found",
      description: "Page not found.",
      route: "/404.html",
      pageClass: "not-found-page",
      body
    })
  );
}

function writeManifest() {
  fs.writeFileSync(
    path.join(outDir, "asset-manifest.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        source: "evolution_ma_com JSON crawl documents",
        assets: [...assets].sort()
      },
      null,
      2
    )
  );
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const programs = programFiles.map(readWp);
const locations = locationFiles.map(readWp);
const posts = postFiles.map(readWp);

copyStatic();

buildWpModulePage(readWp("evolution_ma_com_wp_json_wp_v2_pages_5.json"), readJson(crawlPages.home), "/", "home");

for (const file of programFiles) {
  const crawlName = `evolution_ma_com_program_${readWp(file).slug.replace(/-/g, "_")}.json`;
  buildWpModulePage(readWp(file), fs.existsSync(path.join(root, crawlName)) ? readJson(crawlName) : {}, routeFromLink(readWp(file).link), "program");
}

for (const location of locations) buildLocationPage(location);
buildBlogPage("/blog/");
buildBlogPage("/category/uncategorized/");
for (const post of posts) buildPostPage(post);
buildTextPage(crawlPages.privacy, "/privacy-policy/", "Privacy Policy");
buildTextPage(crawlPages.terms, "/terms-and-conditions/", "Terms and Conditions");
buildTextPage(crawlPages.about, "/about-us/", "Page not found", true);
build404();
writeManifest();

fs.writeFileSync(
  path.join(outDir, "routes.json"),
  JSON.stringify({ routes: [...requiredRoutes].sort() }, null, 2)
);

console.log(`Generated ${requiredRoutes.size} routes in ${path.relative(root, outDir)}`);
