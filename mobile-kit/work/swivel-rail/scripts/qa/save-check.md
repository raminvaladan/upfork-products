# The site's save checks, run locally on a ZIP

"The importer: 0 problems" (`import-plan.mts`) is the browser's plan. The site's save runs its own checks on the server, and they are not the same:

- `SourceCodeService.SaveAsync` (backend, `Upfork.Application/Delivery`): each asset must be uploaded and match its kind;
- `MobileCode.Analyze` (`Upfork.Domain/Delivery`): paths, counts and lengths, demos' default exports, imports, the kit's code rules;
- and, before that, every asset's upload: `RegistryAssets.Inspect` (format by its bytes, size per format, picture size). The upload's malware scan runs only on the server.

To run them on a ZIP:

1. Unpack the ZIP, then write what the site's form would send:
   `node --experimental-strip-types --no-warnings save-plan.mts <unpacked>/swivel-rail <dir>/save-plan.json`
2. Copy `save-check-harness.cs.txt` to `irinlayer/backend/tests/Upfork.Domain.Tests/TempMobileSaveHarness.cs` (a temporary file: never commit it to the site's repo).
3. From `irinlayer/backend`:
   `UPFORK_SAVE_PLAN=<dir>/save-plan.json UPFORK_SAVE_OUT=<dir>/save-result.txt dotnet test tests/Upfork.Domain.Tests --filter FullyQualifiedName~TempMobileSaveHarness`
4. Read `save-result.txt`. Its first line is what was checked; every other line is a problem the save would refuse. Then delete the temporary test file.

Run on the listing ZIP (sha256 `563218a1…`, from `5c06d51`) on 2026-11-14: 21 files, 3 demos, 295 of 295 assets inspected, **no problems**.
