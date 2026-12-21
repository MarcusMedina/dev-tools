# dev-tools

Everyday developer tools that keep your data in the browser.

- [JWT decoder](https://marcusmedina.github.io/dev-tools/jwt/): Read token headers and claims locally.
- [JSON formatter](https://marcusmedina.github.io/dev-tools/json/): Validate, format and minify JSON.
- [Encode and hash](https://marcusmedina.github.io/dev-tools/encode/): Base64, URL encoding and SHA hashes.
- [GUID generator](https://marcusmedina.github.io/dev-tools/guid/): UUID version 4 and 7.
- [Regex tester](https://marcusmedina.github.io/dev-tools/regex/): Live JavaScript regex matches.
- [Cron explainer](https://marcusmedina.github.io/dev-tools/cron/): Fields and next run times.
- [Timestamp converter](https://marcusmedina.github.io/dev-tools/timestamp/): Unix time, ISO 8601 and .NET ticks.
- [C# / Java class generator](https://marcusmedina.github.io/dev-tools/classgen/): Classes with constructor, compare and builder.

## Development

No build step. Serve the folder (`python3 -m http.server`) and run `npm test`.
Each tool keeps pure logic in `logic.js` and DOM code in `ui.js`.

MIT License.
