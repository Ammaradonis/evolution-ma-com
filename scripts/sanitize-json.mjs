import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const jsonFiles = fs.readdirSync(root).filter((file) => file.endsWith(".json"));

for (const file of jsonFiles) {
  const fullPath = path.join(root, file);
  let text = fs.readFileSync(fullPath, "utf8");

  text = text
    .replace(/access_token=pk\.[A-Za-z0-9._-]+/g, "access_token=REDACTED_MAPBOX_TOKEN")
    .replace(/\\"access_token=pk\.[A-Za-z0-9._-]+/g, '\\"access_token=REDACTED_MAPBOX_TOKEN')
    .replace(/("integration_api_key"\s*:\s*")[^"]+(")/g, '$1REDACTED$2')
    .replace(/(\\"integration_api_key\\"\s*:\s*\\")[^"]+(\\"?)/g, '$1REDACTED$2');

  fs.writeFileSync(fullPath, text);
}

console.log(`Sanitized ${jsonFiles.length} JSON files`);
