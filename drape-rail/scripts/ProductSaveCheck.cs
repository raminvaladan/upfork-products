using System.Text.Json;
using Upfork.Domain.Delivery;
using Xunit;

namespace Upfork.Domain.Tests;

/// <summary>
/// The site's save check for a shadcn product (SourceCodeService.SaveAsync: RegistryCode.Analyze), run on a planned
/// import written by a product's import-check (--save-json). A no-op without SAVE_CHECK_JSON. Writes every problem to
/// SAVE_CHECK_OUT (or the input path + ".problems.json").
/// </summary>
public class ProductSaveCheck
{
    [Fact]
    public void Planned_import_passes_the_save_check()
    {
        var input = Environment.GetEnvironmentVariable("SAVE_CHECK_JSON");
        if (string.IsNullOrEmpty(input))
            return;
        using var doc = JsonDocument.Parse(File.ReadAllText(input));
        var root = doc.RootElement;
        static string? Str(JsonElement e, string name) => e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;
        var files = root.GetProperty("files").EnumerateArray()
            .Select(f => new SourceFile(Str(f, "path")!.Trim(), Str(f, "content") ?? string.Empty, f.GetProperty("demoOnly").GetBoolean())).ToList();
        var demos = root.GetProperty("demos").EnumerateArray()
            .Select(d => new SourceDemo(Str(d, "name")!.Trim(), Str(d, "code") ?? string.Empty, Str(d, "layout"), Str(d, "background"), Str(d, "padding"))).ToList();
        var styles = Str(root, "styles");
        styles = string.IsNullOrWhiteSpace(styles) ? string.Empty : styles;
        var assets = root.GetProperty("assets").EnumerateArray()
            .Select(a => new SourceAsset(Str(a, "path")!.Trim(), Str(a, "sha256")!, Str(a, "kind")!, Str(a, "contentType")!, a.GetProperty("size").GetInt64())).ToList();
        var analysis = RegistryCode.Analyze(files, demos, styles, assets);
        var output = Environment.GetEnvironmentVariable("SAVE_CHECK_OUT") ?? input + ".problems.json";
        File.WriteAllText(output, JsonSerializer.Serialize(new
        {
            files = files.Count,
            demoOnly = files.Count(f => f.DemoOnly),
            demos = demos.Count,
            assets = assets.Count,
            problems = analysis.Problems,
            analysis.Dependencies,
            analysis.RegistryDependencies,
        }, new JsonSerializerOptions { WriteIndented = true }));
    }
}
