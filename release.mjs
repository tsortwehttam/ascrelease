#!/usr/bin/env node

// Release script for iOS apps. Bumps version/build numbers in the Xcode
// project, archives, and uploads to App Store Connect — no Xcode GUI needed.
//
// Auto-detects the .xcodeproj and scheme. If the repo has multiple projects,
// set XCODE_PROJECT and optionally XCODE_SCHEME as env vars.
//
// Usage:
//   node scripts/release.mjs version                 # print current version
//   node scripts/release.mjs bump <major|minor|patch> # bump version + build
//   node scripts/release.mjs archive                  # build .xcarchive
//   node scripts/release.mjs upload                   # export IPA + upload
//   node scripts/release.mjs release <major|minor|patch> # all of the above
//
// Requires an App Store Connect API key (.p8) in ~/.appstoreconnect/private_keys/

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "fs";
import { execSync } from "child_process";
import { resolve, dirname, basename } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");

function findXcodeproj() {
  const entries = readdirSync(ROOT);
  const xcodeprojs = entries.filter((e) => e.endsWith(".xcodeproj"));
  if (xcodeprojs.length === 0) {
    console.error("No .xcodeproj found in project root.");
    process.exit(1);
  }
  if (xcodeprojs.length > 1) {
    console.error(
      `Multiple .xcodeproj found: ${xcodeprojs.join(", ")}. ` +
        `Set XCODE_PROJECT env var to pick one.`
    );
    process.exit(1);
  }
  return xcodeprojs[0];
}

const XCODEPROJ = process.env.XCODE_PROJECT || findXcodeproj();
const PROJECT = resolve(ROOT, XCODEPROJ);
const SCHEME = process.env.XCODE_SCHEME || basename(XCODEPROJ, ".xcodeproj");
const PBXPROJ = resolve(PROJECT, "project.pbxproj");
const EXPORT_PATH = resolve(ROOT, "build");
const ARCHIVE_PATH = resolve(EXPORT_PATH, `${SCHEME}.xcarchive`);
const EXPORT_OPTIONS = resolve(EXPORT_PATH, "ExportOptions.plist");
const VALIDATION_PATH = resolve(EXPORT_PATH, "validation");

// --- Helpers ---

function run(cmd, opts = {}) {
  console.log(`\n> ${cmd}\n`);
  return execSync(cmd, { stdio: "inherit", cwd: ROOT, ...opts });
}

function readPbxproj() {
  return readFileSync(PBXPROJ, "utf-8");
}

function writePbxproj(content) {
  writeFileSync(PBXPROJ, content, "utf-8");
}

function getCurrentVersions() {
  const content = readPbxproj();
  const marketingMatch = content.match(/MARKETING_VERSION = (.+?);/);
  const buildMatch = content.match(/CURRENT_PROJECT_VERSION = (\d+);/);
  return {
    version: marketingMatch?.[1],
    build: parseInt(buildMatch?.[1], 10),
  };
}

function bumpVersion(part) {
  const { version, build } = getCurrentVersions();
  const [major, minor, patch] = version.split(".").map(Number);

  let newVersion;
  switch (part) {
    case "major":
      newVersion = `${major + 1}.0.0`;
      break;
    case "minor":
      newVersion = `${major}.${minor + 1}.0`;
      break;
    case "patch":
      newVersion = `${major}.${minor}.${patch + 1}`;
      break;
    default:
      throw new Error(`Unknown version part: ${part}. Use major, minor, or patch.`);
  }

  const newBuild = build + 1;

  let content = readPbxproj();
  content = content.replaceAll(
    `MARKETING_VERSION = ${version};`,
    `MARKETING_VERSION = ${newVersion};`
  );
  content = content.replaceAll(
    `CURRENT_PROJECT_VERSION = ${build};`,
    `CURRENT_PROJECT_VERSION = ${newBuild};`
  );
  writePbxproj(content);

  console.log(`Version: ${version} -> ${newVersion}`);
  console.log(`Build:   ${build} -> ${newBuild}`);

  return { version: newVersion, build: newBuild };
}

function writeExportOptions({ method, destination }) {
  mkdirSync(EXPORT_PATH, { recursive: true });
  writeFileSync(
    EXPORT_OPTIONS,
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>method</key>
    <string>${method}</string>
    <key>destination</key>
    <string>${destination}</string>
</dict>
</plist>
`,
    "utf-8"
  );
}

function archive() {
  run(
    `xcodebuild archive` +
      ` -project ${PROJECT}` +
      ` -scheme ${SCHEME}` +
      ` -archivePath ${ARCHIVE_PATH}` +
      ` -destination 'generic/platform=iOS'`
  );
}

function exportArchive() {
  writeExportOptions({ method: "app-store-connect", destination: "export" });
  run(
    `xcodebuild -exportArchive` +
      ` -archivePath ${ARCHIVE_PATH}` +
      ` -exportPath ${EXPORT_PATH}` +
      ` -exportOptionsPlist ${EXPORT_OPTIONS}` +
      ` -allowProvisioningUpdates`
  );
}

function validate() {
  writeExportOptions({ method: "validation", destination: "upload" });
  run(
    `xcodebuild -exportArchive` +
      ` -archivePath ${ARCHIVE_PATH}` +
      ` -exportPath ${VALIDATION_PATH}` +
      ` -exportOptionsPlist ${EXPORT_OPTIONS}` +
      ` -allowProvisioningUpdates`
  );
}

function upload() {
  writeExportOptions({ method: "app-store-connect", destination: "upload" });
  run(
    `xcodebuild -exportArchive` +
      ` -archivePath ${ARCHIVE_PATH}` +
      ` -exportPath ${EXPORT_PATH}` +
      ` -exportOptionsPlist ${EXPORT_OPTIONS}` +
      ` -allowProvisioningUpdates`
  );
}

// --- CLI ---

const USAGE = `
Usage: node scripts/release.mjs <command>

Commands:
  bump <major|minor|patch>   Bump version and build number
  archive                    Build an Xcode archive
  export                     Export an IPA from the archive
  validate                   Validate the archive with App Store Connect
  upload                     Validate and upload to App Store Connect
  release <major|minor|patch> Bump, archive, validate, and upload
  version                    Print current version and build number
`.trim();

const [command, arg] = process.argv.slice(2);

switch (command) {
  case "bump": {
    if (!arg) {
      console.error("Specify major, minor, or patch.");
      process.exit(1);
    }
    bumpVersion(arg);
    break;
  }

  case "archive": {
    archive();
    break;
  }

  case "export": {
    exportArchive();
    break;
  }

  case "validate": {
    validate();
    break;
  }

  case "upload": {
    validate();
    upload();
    break;
  }

  case "release": {
    if (!arg) {
      console.error("Specify major, minor, or patch.");
      process.exit(1);
    }
    const { version, build } = bumpVersion(arg);
    archive();
    validate();
    upload();
    console.log(`\nReleased ${version} (build ${build})`);
    break;
  }

  case "version": {
    const { version, build } = getCurrentVersions();
    console.log(`Version: ${version}`);
    console.log(`Build:   ${build}`);
    break;
  }

  default:
    console.log(USAGE);
    process.exit(command ? 1 : 0);
}
