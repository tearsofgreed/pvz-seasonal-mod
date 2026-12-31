// Run via Test-PlayRecords.ps1. All profiles and records are synthetic.
using System.Diagnostics;
using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Web.Script.Serialization;
using Record = System.Collections.Generic.Dictionary<string, object>;

internal static class PlayRecordTests
{
    private const string Player = "aabbccddeeff00112233445566778899";
    private static readonly Encoding Utf8 = new UTF8Encoding(false);
    private static string scratch, root;
    private static int checks;
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CreateHardLink(string file, string source, IntPtr attributes);

    private static void Test(bool ok, string why)
    {
        if (!ok) throw new Exception(why);
        Console.WriteLine("PASS " + why);
        checks++;
    }

    private static string Session(int n, string result, bool torn)
    {
        string month = n == 2 ? "2026-11" : "2026-12";
        string id = month + "-03T00-00-00.000Z-200-" + n + "-L7003";
        string path = Path.Combine(root, month, id + ".jsonl");
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        string state = ",\"state\":{\"level\":7003,\"tick\":0,\"wave\":0,\"plants\":[],\"zombies\":[],\"cards\":[]}";
        string data = "{\"seq\":1,\"ms\":0,\"tick\":0,\"wave\":0,\"event\":\"begin\",\"schema\":1," +
            "\"loaded\":0,\"level\":7003,\"chapter\":8,\"stage\":3,\"mode\":0,\"map\":0,\"preview\":7003," +
            "\"revision\":3939393939,\"id\":\"" + id + "\",\"exe_sha256\":\"" + new string('a',64) +
            "\",\"table_sha256\":\"\"" + state + "}\n" +
            "{\"seq\":2,\"ms\":100,\"tick\":0,\"wave\":0,\"event\":\"start\"" + state + "}\n";
        if (result != null) data += "{\"seq\":3,\"ms\":200,\"tick\":0,\"wave\":0,\"event\":\"end\",\"result\":\"" + result + "\"" + state + "}\n";
        if (torn) data += "{\"seq\":3,\"ms\":2";
        File.WriteAllText(path, data, Utf8);
        return path;
    }

    private static void MustFail(Action action, string reason)
    {
        try { action(); }
        catch (IOException) { Test(true, reason); return; }
        catch (InvalidDataException) { Test(true, reason); return; }
        throw new Exception(reason);
    }

    private static void Verify(PlayRecordArchive archive, string name)
    {
        string path = Path.Combine(scratch, name + ".zip");
        archive.Export(path, Player);
        using (var file = File.OpenRead(path))
        using (var zip = new ZipArchive(file, ZipArchiveMode.Read))
        {
            Test(zip.Entries.Count == archive.Count + 1, "only manifest plus recorded sessions");
            string json;
            using (var reader = new StreamReader(zip.GetEntry("manifest.json").Open())) json = reader.ReadToEnd();
            Record meta = (Record)new JavaScriptSerializer().DeserializeObject(json);
            Test((string)meta["player_id"] == Player && (int)meta["session_count"] == archive.Count &&
                (int)meta["partial_count"] == archive.PartialCount && Convert.ToInt64(meta["duration_ms"]) == archive.DurationMs &&
                !json.Contains(scratch), "correct anonymous manifest");
            foreach (Record item in (object[])meta["sessions"])
            {
                var entry = zip.GetEntry((string)item["path"]);
                using (var input = entry.Open())
                using (var copy = new MemoryStream())
                using (var sha = SHA256.Create())
                {
                    input.CopyTo(copy);
                    var data = copy.ToArray();
                    string digest = BitConverter.ToString(sha.ComputeHash(data)).Replace("-", "").ToLowerInvariant();
                    Test(entry.FullName.IndexOf("..",StringComparison.Ordinal) < 0 && entry.FullName.Length > 9 &&
                        entry.FullName[7] == '/' && digest == (string)item["sha256"] && data.Last() == 10,
                        "verified bytes, safe relative path, complete lines");
                }
            }
        }
        var bytes = File.ReadAllBytes(path);
        MustFail(() => archive.Export(path, Player), "existing destination refused");
        Test(bytes.SequenceEqual(File.ReadAllBytes(path)), "previous archive unchanged");
    }

    private static void CheckConsent()
    {
        string local = Path.Combine(scratch, "profile");
        var a = new PlayRecordSettings(local);
        var launch = new ProcessStartInfo { UseShellExecute = false };
        var env = launch.EnvironmentVariables;
        env["PVZ_PLAY_RECORD_DIR"] = "developer";
        env["PVZ_PLAY_RECORD"] = "1";
        env["PVZ_PLAYTEST_CONSENT"] = "v1";
        a.Configure(launch);
        Test(!a.HasChoice && !a.Enabled && a.PlayerId == null && !Directory.Exists(local) &&
            env["PVZ_PLAY_RECORD"] == "0" && env["PVZ_PLAY_RECORD_DIR"] == null &&
            env["PVZ_PLAYTEST_CONSENT"] == null, "no choice, no logging or inherited opt-in");

        a.SetEnabled(false);
        var b = new PlayRecordSettings(local);
        Test(b.HasChoice && !b.Enabled && b.PlayerId == null, "decline persists without a player ID");
        b.SetEnabled(true);
        a.Configure(launch);
        string id = b.PlayerId;
        Test(id.Length == 32 && a.PlayerId == id && a.Enabled && env["PVZ_PLAY_RECORD"] == "1" &&
            env["PVZ_PLAYTEST_CONSENT"] == "v1" && env["PVZ_PLAY_RECORD_DIR"] == b.Root,
            "opt-in persists and uses only the dedicated directory");

        Directory.CreateDirectory(a.Root);
        string past = Path.Combine(a.Root, "past");
        File.WriteAllText(past, "test");
        b.SetEnabled(false);
        a.Configure(launch);
        Test(!a.Enabled && a.PlayerId == id && File.Exists(past) &&
            env["PVZ_PLAY_RECORD"] == "0" && env["PVZ_PLAY_RECORD_DIR"] == null &&
            env["PVZ_PLAYTEST_CONSENT"] == null, "withdrawal keeps history and stops new logs");
        a.SetEnabled(true);
        Test(new PlayRecordSettings(local).PlayerId == id, "stable random ID across opt-in changes");
        File.WriteAllText(Path.Combine(local, "PvZ-Seasonal-Mod", "Playtests", "participation-v1.txt"), "on\nbad-id");
        b.Configure(launch);
        Test(!b.Enabled && !b.HasChoice && env["PVZ_PLAY_RECORD"] == "0", "invalid preference fails closed");
    }

    public static void Main()
    {
        scratch = Path.Combine(Environment.CurrentDirectory, "archive-tests-" + Guid.NewGuid().ToString("N"));
        root = Path.Combine(scratch, "recordings");
        Directory.CreateDirectory(scratch);
        CheckConsent();
        Test(PlayRecordArchive.Scan(root).Count == 0 && !Directory.Exists(root), "scan never creates a directory");
        string win = Session(1, "win", false);
        Session(2, "loss", false);
        string partial = Session(3, null, true);
        Session(4, null, false);
        File.WriteAllText(Path.Combine(root, "private.dat"), "test excluded");
        File.WriteAllText(Path.Combine(Path.GetDirectoryName(win), "bad.jsonl"), "not a record");
        string badSeq = Session(5, "win", false);
        File.WriteAllText(badSeq, File.ReadAllText(badSeq).Replace("\"seq\":2", "\"seq\":5"), Utf8);
        string badJson = Session(6, null, false);
        File.AppendAllText(badJson, "wrong\n", Utf8);
        string badId = Session(7, "win", false);
        File.WriteAllText(badId, File.ReadAllText(badId).Replace("-7-L7003", "-6-L7003"), Utf8);
        string open = Session(8, "win", false);
        string outside = Session(9, "leave", false);
        string link = Path.Combine(scratch, "outside.dat");
        bool linked = CreateHardLink(link, outside, IntPtr.Zero);
        if (!linked)
        {
            Console.WriteLine("Hard-link fixture not supported, win32=" + Marshal.GetLastWin32Error());
            File.Move(outside, link);
        }
        PlayRecordArchive data;
        using (var active = new FileStream(open, FileMode.Open, FileAccess.Write, FileShare.Read))
            data = PlayRecordArchive.Scan(root);
        Console.WriteLine("Mixed counts {0} {1} {2} {3}", data.Count, data.PartialCount, data.DurationMs, data.SkippedCount);
        Test(data.Count == 4 && data.PartialCount == 2 && data.DurationMs == 600 && data.SkippedCount == (linked ? 6 : 5),
            "counts, total elapsed time, malformed, active and linked files");
        Test(data.Groups.Count == 1 && data.Groups[0].Level == "8-3" && data.Groups[0].Count == 4 &&
            data.Groups[0].Wins == 1 && data.Groups[0].Losses == 1 && data.Groups[0].DurationMs == 600, "group statistics");
        Verify(data, "mixed");
        Test(File.ReadAllText(partial).EndsWith("\"ms\":2"), "source with torn tail preserved");
        string rejected = Path.Combine(scratch, "unsafe.zip");
        MustFail(() => data.Export(rejected, "personal-name"), "non-anonymous ID refused");
        File.WriteAllText(win, File.ReadAllText(win).Replace("\"ms\":200", "\"ms\":201"), Utf8);
        MustFail(() => data.Export(rejected, Player), "same-size content change detected");
        Test(!File.Exists(rejected) && !Directory.GetFiles(scratch, "*.partial").Any(), "no partial export on failure");
        Console.WriteLine("{0} checks passed", checks);
    }
}
