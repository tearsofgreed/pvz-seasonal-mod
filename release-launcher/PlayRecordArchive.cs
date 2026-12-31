using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;
using Microsoft.Win32.SafeHandles;
using Record = System.Collections.Generic.Dictionary<string, object>;

internal sealed class PlayRecordGroup
{
    internal string Level;
    internal int Count, Wins, Losses;
    internal long DurationMs;
}

// Only the release recorder's dedicated directory belongs here. No recursive
// enumeration, profile data, launcher settings or arbitrary user attachments.
internal sealed class PlayRecordArchive
{
    private static readonly Regex Month = new Regex(@"^[0-9]{4}-(0[1-9]|1[0-2])\z");
    private static readonly Regex SessionName = new Regex(
        @"^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}-[0-9]{2}-[0-9]{2}\.[0-9]{3}Z-[0-9]+-[0-9]+-L(-?[0-9]+)\.jsonl\z");
    private static readonly Regex Digest = new Regex(@"^[0-9a-f]{64}\z");
    private static readonly HashSet<string> Events = new HashSet<string>(
        ("begin start load save resume chooser_down chooser_scroll choose unchoose down up move drag key " +
         "pick plant_try plant tool shovel collect aim pause unpause stage_clear sample end").Split(' '));
    private static readonly HashSet<string> Results = new HashSet<string>("win loss restart leave quit cheat".Split(' '));
    private static readonly Encoding Utf8 = new UTF8Encoding(false, true);

    private sealed class Session
    {
        internal string Source, Path, Id, Hash, Exe, Table, Result = "partial";
        internal long Bytes, Length, Duration, Revision;
        internal int Level, Chapter, Stage, Mode, Map, Preview, Loaded, Rows;
    }

    private readonly List<Session> sessions = new List<Session>();
    internal readonly List<PlayRecordGroup> Groups = new List<PlayRecordGroup>();
    internal int Count { get { return sessions.Count; } }
    internal int PartialCount { get; private set; }
    internal int SkippedCount { get; private set; }
    internal long DurationMs { get; private set; }

    private static void Require(bool condition)
    {
        if (!condition) throw new InvalidDataException("Invalid or changed play record.");
    }

    private static void CheckPath(string path)
    {
        Require((File.GetAttributes(path) & FileAttributes.ReparsePoint) == 0);
    }

    // Windows hard links are not marked as reparse points.
    [StructLayout(LayoutKind.Sequential)]
    private struct FileInfoByHandle
    {
        internal uint Attributes, CreatedLow, CreatedHigh, AccessLow, AccessHigh, WrittenLow, WrittenHigh;
        internal uint Volume, SizeHigh, SizeLow, Links, IndexHigh, IndexLow;
    }

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetFileInformationByHandle(SafeFileHandle file, out FileInfoByHandle info);

    private static FileStream OpenSession(string path)
    {
        string folder = Path.GetDirectoryName(path);
        CheckPath(Path.GetDirectoryName(folder));
        CheckPath(folder);
        CheckPath(path);
        // Exclude actively written sessions and prevent changes while reading.
        var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read);
        try
        {
            FileInfoByHandle info;
            Require(GetFileInformationByHandle(stream.SafeFileHandle, out info) && info.Links == 1);
            return stream;
        }
        catch { stream.Dispose(); throw; }
    }

    private static long Number(Record row, string key)
    {
        object value;
        Require(row.TryGetValue(key, out value) && (value is int || value is long));
        return Convert.ToInt64(value, CultureInfo.InvariantCulture);
    }

    private static string Text(Record row, string key)
    {
        object value;
        Require(row.TryGetValue(key, out value) && value is string);
        return (string)value;
    }

    private static void ReadRow(Session session, JavaScriptSerializer json, string line)
    {
        // Schema 1 emits ASCII keys and integer state arrays, never escaped
        // text or type annotations. Do not accept a serializer type hint.
        Require(line.Length > 2 && line[0] == '{' && line[line.Length - 1] == '}' &&
                line.IndexOf('\\') < 0 && !line.Contains("__type"));
        var row = json.DeserializeObject(line) as Record;
        Require(row != null && session.Result == "partial" && Number(row, "seq") == session.Rows + 1);
        long ms = Number(row, "ms");
        Require(ms >= session.Duration && ms <= TimeSpan.MaxValue.TotalMilliseconds);
        string kind = Text(row, "event");
        Require(Events.Contains(kind) && (kind == "begin") == (session.Rows == 0));
        if (kind == "begin")
        {
            Require(Number(row, "schema") == 1 && Text(row, "id") == session.Id);
            session.Exe = Text(row, "exe_sha256");
            session.Table = Text(row, "table_sha256");
            Require(Digest.IsMatch(session.Exe) && (session.Table.Length == 0 || Digest.IsMatch(session.Table)));
            checked
            {
                session.Level = (int)Number(row, "level");
                session.Chapter = (int)Number(row, "chapter");
                session.Stage = (int)Number(row, "stage");
                session.Map = (int)Number(row, "map");
                session.Mode = (int)Number(row, "mode");
                session.Preview = (int)Number(row, "preview");
                session.Loaded = (int)Number(row, "loaded");
                session.Revision = Number(row, "revision");
            }
            Require(session.Id.EndsWith("-L" + session.Level.ToString(CultureInfo.InvariantCulture), StringComparison.Ordinal));
        }
        if (kind == "end")
        {
            session.Result = Text(row, "result");
            Require(Results.Contains(session.Result));
        }
        long tick = Number(row, "tick"), wave = Number(row, "wave");
        object state;
        if (row.TryGetValue("state", out state))
        {
            var board = state as Record;
            Require(board != null && Number(board, "level") == session.Level &&
                    Number(board, "tick") == tick && Number(board, "wave") == wave &&
                    board.ContainsKey("plants") && board.ContainsKey("zombies") && board.ContainsKey("cards"));
        }
        else Require(kind != "begin" && kind != "end");
        session.Rows++;
        session.Duration = ms;
    }

    private static string Hex(byte[] bytes)
    {
        return BitConverter.ToString(bytes).Replace("-", "").ToLowerInvariant();
    }

    private static Session ReadSession(string file, JavaScriptSerializer json)
    {
        string month = Path.GetFileName(Path.GetDirectoryName(file)), name = Path.GetFileName(file);
        Require(SessionName.IsMatch(name) && name.StartsWith(month + "-", StringComparison.Ordinal));
        var session = new Session { Source = file, Path = month + "/" + name, Id = Path.GetFileNameWithoutExtension(name) };
        using (var source = OpenSession(file))
        using (var sha = SHA256.Create())
        using (var line = new MemoryStream())
        {
            session.Length = source.Length;
            var block = new byte[65536];
            int count;
            while ((count = source.Read(block, 0, block.Length)) > 0)
            {
                int start = 0;
                while (start < count)
                {
                    int lf = Array.IndexOf(block, (byte)'\n', start, count - start);
                    int end = lf < 0 ? count : lf + 1;
                    Require(line.Length + end - start <= json.MaxJsonLength);
                    line.Write(block, start, end - start);
                    start = end;
                    if (lf < 0) continue;
                    var data = line.GetBuffer();
                    int size = (int)line.Length;
                    ReadRow(session, json, Utf8.GetString(data, 0, size - 1).TrimEnd('\r'));
                    sha.TransformBlock(data, 0, size, data, 0);
                    session.Bytes += size;
                    line.SetLength(0);
                }
            }
            // WriteFile appends a newline with each event. A torn final write
            // is recoverable only before the session has an end marker.
            Require(session.Rows > 0 && (line.Length == 0 || session.Result == "partial"));
            sha.TransformFinalBlock(new byte[0], 0, 0);
            session.Hash = Hex(sha.Hash);
        }
        return session;
    }

    internal static PlayRecordArchive Scan(string root)
    {
        var archive = new PlayRecordArchive();
        root = Path.GetFullPath(root);
        if (!Directory.Exists(root)) return archive;
        CheckPath(root);
        var json = new JavaScriptSerializer { RecursionLimit = 12, MaxJsonLength = 2 * 1024 * 1024 };
        foreach (string folder in Directory.GetDirectories(root).OrderBy(x => x, StringComparer.Ordinal))
        {
            if (!Month.IsMatch(Path.GetFileName(folder))) continue;
            if ((File.GetAttributes(folder) & FileAttributes.ReparsePoint) != 0) { archive.SkippedCount++; continue; }
            foreach (string file in Directory.GetFiles(folder, "*.jsonl").OrderBy(x => x, StringComparer.Ordinal))
            {
                try { archive.sessions.Add(ReadSession(file, json)); }
                catch (InvalidDataException) { archive.SkippedCount++; }
                catch (IOException) { archive.SkippedCount++; }
                catch (UnauthorizedAccessException) { archive.SkippedCount++; }
                catch (ArgumentException) { archive.SkippedCount++; }
                catch (InvalidOperationException) { archive.SkippedCount++; }
                catch (OverflowException) { archive.SkippedCount++; }
                catch (FormatException) { archive.SkippedCount++; }
            }
        }
        archive.PartialCount = archive.sessions.Count(s => s.Result == "partial");
        archive.DurationMs = archive.sessions.Sum(s => s.Duration);
        var ordered = archive.sessions.OrderBy(s => s.Chapter).ThenBy(s => s.Stage).ThenBy(s => s.Map).ThenBy(s => s.Level);
        foreach (var g in ordered.GroupBy(s => s.Chapter > 0 ? s.Chapter + "-" + s.Stage :
            s.Map > 0 ? "Map " + s.Map : s.Mode == 0 ? "#" + s.Level : "M" + s.Mode + " / #" + s.Level))
            archive.Groups.Add(new PlayRecordGroup {
                Level = g.Key, Count = g.Count(), Wins = g.Count(s => s.Result == "win"),
                Losses = g.Count(s => s.Result == "loss"), DurationMs = g.Sum(s => s.Duration)
            });
        return archive;
    }

    private void WriteZip(Stream target, string playerId)
    {
        using (var zip = new ZipArchive(target, ZipArchiveMode.Create, true))
        {
            var block = new byte[65536];
            foreach (var session in sessions)
            using (var source = OpenSession(session.Source))
            using (var output = zip.CreateEntry(session.Path, CompressionLevel.Optimal).Open())
            using (var sha = SHA256.Create())
            {
                Require(source.Length == session.Length);
                long left = session.Bytes;
                while (left > 0)
                {
                    int size = source.Read(block, 0, (int)Math.Min(left, block.Length));
                    Require(size > 0);
                    sha.TransformBlock(block, 0, size, block, 0);
                    output.Write(block, 0, size);
                    left -= size;
                }
                sha.TransformFinalBlock(new byte[0], 0, 0);
                Require(Hex(sha.Hash) == session.Hash);
            }
            var manifest = new {
                schema = 1, player_id = playerId, session_count = Count, partial_count = PartialCount, duration_ms = DurationMs,
                sessions = sessions.Select(s => new {
                    id = s.Id, path = s.Path, sha256 = s.Hash, schema = 1, events = s.Rows, duration_ms = s.Duration,
                    result = s.Result, level = s.Level, chapter = s.Chapter, stage = s.Stage, mode = s.Mode, map = s.Map,
                    preview = s.Preview, loaded = s.Loaded, revision = s.Revision, exe_sha256 = s.Exe, table_sha256 = s.Table
                }).ToArray()
            };
            using (var writer = new StreamWriter(zip.CreateEntry("manifest.json").Open(), Utf8))
                writer.Write(new JavaScriptSerializer { MaxJsonLength = Int32.MaxValue }.Serialize(manifest));
        }
    }

    internal void Export(string destination, string playerId)
    {
        Require(Count > 0 && playerId != null && Regex.IsMatch(playerId, @"^[0-9a-f]{32}\z"));
        string path = Path.GetFullPath(destination);
        Require(String.Equals(Path.GetExtension(path), ".zip", StringComparison.OrdinalIgnoreCase));
        string temp = Path.Combine(Path.GetDirectoryName(path), Guid.NewGuid().ToString("N") + ".partial");
        bool created = false;
        try
        {
            using (var target = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                created = true;
                WriteZip(target, playerId);
            }
            File.Move(temp, path); // Same directory. Never replace an existing archive.
            created = false;
        }
        finally { if (created) File.Delete(temp); }
    }
}
