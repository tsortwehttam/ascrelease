# ascrelease

CLI release script for iOS apps. Bumps version/build numbers, archives, validates, and uploads to App Store Connect -- no Xcode GUI needed.

Zero dependencies. Just Node.js and Xcode command line tools.

## Setup

Copy `release.mjs` into your iOS project's `scripts/` directory:

```
cp release.mjs /path/to/your/ios/project/scripts/release.mjs
```

For uploads, make sure Xcode is already configured with the Apple account you use for App Store Connect.

## Usage

```
node scripts/release.mjs version                  # print current version
node scripts/release.mjs bump <major|minor|patch>  # bump version + build number
node scripts/release.mjs archive                   # build .xcarchive
node scripts/release.mjs export                    # export IPA from the archive
node scripts/release.mjs validate                  # validate the archive with App Store Connect
node scripts/release.mjs upload                    # validate and upload to App Store Connect
node scripts/release.mjs release <major|minor|patch> # bump, archive, validate, and upload
```

## Environment variables

If your repo has multiple `.xcodeproj` files, or the scheme name differs from the project name:

```
XCODE_PROJECT=MyApp.xcodeproj node scripts/release.mjs release patch
XCODE_SCHEME=MyCustomScheme node scripts/release.mjs archive
```

## License

MIT
