import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "public");

const requiredRoutes = [
  "/",
  "/program/ata-tigers/",
  "/program/kids-martial-arts/",
  "/program/teens-martial-arts/",
  "/program/adult-martial-arts/",
  "/location/lincoln-ca/",
  "/location/san-francisco-ca/",
  "/location/rocklin-ca/",
  "/blog/",
  "/category/uncategorized/",
  "/2020/09/19/why-senior-citizens-can-benefit-from-martial-arts/",
  "/2020/09/19/protect-your-heart-with-martial-arts/",
  "/2020/09/19/the-positive-effects-of-martial-arts-for-a-child-in-school/",
  "/privacy-policy/",
  "/terms-and-conditions/",
  "/about-us/"
];

function fileForRoute(route) {
  if (route === "/") return path.join(outDir, "index.html");
  return path.join(outDir, route.replace(/^\/|\/$/g, ""), "index.html");
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

assert(fs.existsSync(outDir), "public output directory is missing. Run npm run build first.");

for (const route of requiredRoutes) {
  const file = fileForRoute(route);
  assert(fs.existsSync(file), `Missing route ${route}`);
  const html = fs.readFileSync(file, "utf8");
  assert(html.includes("<main id=\"main\">"), `${route} is missing main content`);
  assert(html.includes("Evolution Martial Arts"), `${route} is missing brand text`);
}

const home = fs.readFileSync(fileForRoute("/"), "utf8");
assert(home.includes("WELCOME TO Evolution Martial Arts"), "Homepage content was not generated from the JSON docs");
assert(home.includes("OUR PROGRAMS"), "Homepage programs section is missing");

const adult = fs.readFileSync(fileForRoute("/program/adult-martial-arts/"), "utf8");
assert(adult.includes("Adults Who Study Martial Arts"), "Adult program page content is missing");

const blog = fs.readFileSync(fileForRoute("/blog/"), "utf8");
assert(blog.includes("Why Senior Citizens Can Benefit From Martial Arts"), "Blog page missing expected post");

const manifestPath = path.join(outDir, "asset-manifest.json");
assert(fs.existsSync(manifestPath), "Asset manifest is missing");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
assert(Array.isArray(manifest.assets) && manifest.assets.length >= 12, "Asset manifest did not capture expected image assets");

assert(!fs.existsSync(path.join(outDir, "env.txt")), "Credentials file was copied into public output");

const allHtmlFiles = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const next = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(next);
    if (entry.isFile() && entry.name.endsWith(".html")) allHtmlFiles.push(next);
  }
}
walk(outDir);

const availableRoutes = new Set(requiredRoutes);
for (const file of allHtmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  for (const match of html.matchAll(/href="(\/[^"#?]+\/?)"/g)) {
    const href = match[1].endsWith("/") || path.extname(match[1]) ? match[1] : `${match[1]}/`;
    if (href.endsWith(".css") || href.endsWith(".js") || href.endsWith(".html")) continue;
    assert(availableRoutes.has(href), `Internal link ${href} in ${path.relative(outDir, file)} has no generated route`);
  }
}

console.log(`Verified ${requiredRoutes.length} routes, ${allHtmlFiles.length} HTML files, and ${manifest.assets.length} captured assets.`);
