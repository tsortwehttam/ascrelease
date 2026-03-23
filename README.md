# ascrelease

CLI release script for iOS apps. Bumps version/build numbers, archives, and uploads to App Store Connect -- no Xcode GUI needed.

Zero dependencies. Just Node.js and Xcode command line tools.

## Setup

Copy `release.mjs` into your iOS project's `scripts/` directory:

```
cp release.mjs /path/to/your/ios/project/scripts/release.mjs
```

For uploads, create an [App Store Connect API key](https://developer.apple.com/documentation/appstoreconnectapi/creating-api-keys-for-app-store-connect-api) and place the `.p8` file at:

```
~/.appstoreconnect/private_keys/AuthKey_<YourKeyID>.p8
```

## Usage

```
node scripts/release.mjs version                  # print current version
node scripts/release.mjs bump <major|minor|patch>  # bump version + build number
node scripts/release.mjs archive                   # build .xcarchive
node scripts/release.mjs upload                    # export IPA + upload to App Store Connect
node scripts/release.mjs release <major|minor|patch> # bump, archive, and upload in one step
```

## Environment variables

If your repo has multiple `.xcodeproj` files, or the scheme name differs from the project name:

```
XCODE_PROJECT=MyApp.xcodeproj node scripts/release.mjs release patch
XCODE_SCHEME=MyCustomScheme node scripts/release.mjs archive
```

## License

MIT
