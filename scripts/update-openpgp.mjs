// Copies OpenPGP.js into assets/js/vendor/ for the contact form's encryption.
// The version is pinned in vendor/openpgp/package.json (Dependabot watches it).
// To update: change the version there (or merge Dependabot's pull request), then run
//   npm run vendor:openpgp
// and commit the changed assets/js/vendor/openpgp.min.js.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dir = path.join(root, "vendor/openpgp");
execFileSync("npm", ["ci", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: dir, stdio: "inherit" });
fs.copyFileSync(path.join(dir, "node_modules/openpgp/dist/openpgp.min.js"), path.join(root, "assets/js/vendor/openpgp.min.js"));
console.log("Copied openpgp.min.js. Run npm test, then commit it.");
