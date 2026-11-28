import {
  copyFileSync, lstatSync, mkdirSync, readFileSync, readdirSync,
  realpathSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import {
  buildDossier, firstLoadOf, htmlFacts, INDEX_HTML, INDEX_HTML_MAX_BYTES, readAppTree,
  type AppTree,
} from "./vendor/makefun-frontend.ts";

const project = import.meta.dirname;
const app = join(project, "app");
const screenshots = join(project, "screenshots");
const limits = {
  app_max_files: 993,
  app_max_bytes: 16 * 1024 * 1024,
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
};

function checkEntry(tree: AppTree) {
  const entry = tree.files.find(file => file.path === INDEX_HTML);
  if (!entry || entry.bytes === 0 || entry.bytes > INDEX_HTML_MAX_BYTES) {
    throw new Error("app/index.html must be a nonempty regular file of at most 1 MiB");
  }
  const readText = (path: string) => readFileSync(join(app, path), "utf8");
  const page = htmlFacts(readText(INDEX_HTML));
  const load = firstLoadOf(tree, page, readText);
  for (const miss of [...load.missing, ...load.laterMissing]) {
    throw new Error(`${miss.where} needs a local file for ${miss.ref}`);
  }
}

function screenshotNames() {
  if (!lstatSync(screenshots).isDirectory()) {
    throw new Error("screenshots/ must be a directory");
  }
  const names = readdirSync(screenshots).filter(name => !name.startsWith(".")).sort();
  if (names.length < 3 || names.length > limits.screenshots.max) {
    throw new Error("screenshots/ must contain three or four browser captures");
  }
  for (const name of names) {
    const file = lstatSync(join(screenshots, name));
    if (!file.isFile() || !/\.(png|jpe?g)$/i.test(name) || file.size > limits.screenshots.max_bytes) {
      throw new Error(`screenshots/${name} must be a regular PNG or JPEG under the 256 KiB cap`);
    }
  }
  return names;
}

function contains(parent: string, child: string) {
  const path = relative(parent, child);
  return path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

function outputPath() {
  const requested = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");
  let ancestor = requested;
  while (!lstatSync(ancestor, { throwIfNoEntry: false })) {
    const parent = dirname(ancestor);
    if (parent === ancestor) throw new Error(`No existing parent for ${requested}`);
    ancestor = parent;
  }
  // Resolve links in the existing prefix before creating even one directory.
  const output = resolve(realpathSync(ancestor), relative(ancestor, requested));
  for (const input of [app, screenshots]) {
    if (contains(output, input) || contains(input, output)) {
      throw new Error("Choose an output directory separate from the input files");
    }
  }
  return output;
}

function stagePackage(stage: string, tree: AppTree, captures: string[]) {
  const appCopy = join(stage, "app");
  mkdirSync(appCopy);
  for (const directory of tree.directories) {
    mkdirSync(join(appCopy, directory));
  }
  for (const file of tree.files) {
    copyFileSync(join(app, file.path), join(appCopy, file.path));
  }
  const images = join(stage, "screenshots");
  mkdirSync(images);
  for (const name of captures) {
    copyFileSync(join(screenshots, name), join(images, name));
  }
  const dossier = buildDossier(stage, limits);
  if (dossier.byteLength > 1536 * 1024) throw new Error("dossier.json exceeds 1.5 MiB");
  writeFileSync(join(stage, "dossier.json"), dossier);
}

function publish(stage: string, output: string) {
  const previous = join(stage, "previous");
  mkdirSync(previous);
  const saved: string[] = [];
  const installed: string[] = [];
  try {
    for (const name of ["app", "screenshots", "dossier.json"]) {
      const target = join(output, name);
      if (lstatSync(target, { throwIfNoEntry: false })) {
        renameSync(target, join(previous, name));
        saved.push(name);
      }
      renameSync(join(stage, name), target);
      installed.push(name);
    }
  } catch (error) {
    for (const name of installed.reverse()) renameSync(join(output, name), join(stage, name));
    for (const name of saved) renameSync(join(previous, name), join(output, name));
    throw error;
  }
}

function packageSite() {
  const tree = readAppTree(app, limits);
  checkEntry(tree);
  const captures = screenshotNames();
  const output = outputPath();
  mkdirSync(output, { recursive: true });

  // The grader mounts /output itself. Replace only the three package entries inside it.
  const stage = join(output, ".makefun-packaging");
  mkdirSync(stage);
  try {
    stagePackage(stage, tree, captures);
    publish(stage, output);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
  console.log(`Packaged ${tree.files.length} app files and ${captures.length} screenshots in ${output}`);
}

try {
  packageSite();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
