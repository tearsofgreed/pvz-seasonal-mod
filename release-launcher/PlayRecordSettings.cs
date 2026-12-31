using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Threading;

// This preference belongs to the Windows account, not to a particular build,
// language, game profile or developer log directory. No ID before opt-in.
internal sealed class PlayRecordSettings
{
    private readonly string home;
    private readonly string preference;
    private bool blocked;
    internal bool HasChoice { get; private set; }
    internal bool Enabled { get; private set; }
    internal string PlayerId { get; private set; }
    internal string Root { get { return Path.Combine(home, PlayerId ?? "unassigned"); } }

    internal PlayRecordSettings(string localData)
    {
        home = Path.Combine(localData, "PvZ-Seasonal-Mod", "Playtests");
        preference = Path.Combine(home, "participation-v1.txt");
        Reload();
    }

    internal void Reload()
    {
        if (blocked) return;
        HasChoice = Enabled = false;
        PlayerId = null;
        try
        {
            if (!File.Exists(preference)) return;
            var lines = File.ReadAllLines(preference, Encoding.UTF8);
            if (lines.Length == 1 && lines[0] == "off") { HasChoice = true; return; }
            Guid id;
            if (lines.Length != 2 || (lines[0] != "on" && lines[0] != "off") ||
                !Guid.TryParseExact(lines[1], "N", out id) || id == Guid.Empty) return;
            PlayerId = id.ToString("N");
            Enabled = lines[0] == "on";
            HasChoice = true;
        }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }

    internal void SetEnabled(bool value)
    {
        // A failed consent write must never turn on logging. If opting out
        // fails, keep the current launcher off until the player tries again.
        using (var gate = new Mutex(false, @"Local\PvZ-Seasonal-Mod-Playtest-Settings"))
        {
            try { gate.WaitOne(); }
            catch (AbandonedMutexException) { }
            try
            {
                blocked = false;
                Reload();
                string id = PlayerId;
                if (value && id == null) id = Guid.NewGuid().ToString("N");
                Directory.CreateDirectory(home);
                string pending = preference + "." + Guid.NewGuid().ToString("N") + ".tmp";
                string text = (value ? "on" : "off") + (id == null ? "" : "\n" + id);
                try
                {
                    File.WriteAllText(pending, text, new UTF8Encoding(false));
                    if (File.Exists(preference)) File.Replace(pending, preference, null);
                    else File.Move(pending, preference);
                }
                finally { if (File.Exists(pending)) File.Delete(pending); }
                PlayerId = id;
                HasChoice = true;
                Enabled = value;
            }
            catch
            {
                blocked = true;
                Enabled = false;
                throw;
            }
            finally { gate.ReleaseMutex(); }
        }
    }

    internal void Configure(ProcessStartInfo launch)
    {
        // English and Chinese launchers can be open concurrently. Honor the
        // last saved choice and never inherit a developer's output folder.
        Reload();
        var env = launch.EnvironmentVariables;
        env.Remove("PVZ_PLAYTEST_CONSENT");
        env.Remove("PVZ_PLAY_RECORD_DIR");
        env["PVZ_PLAY_RECORD"] = Enabled ? "1" : "0";
        if (!Enabled) return;
        env["PVZ_PLAYTEST_CONSENT"] = "v1";
        env["PVZ_PLAY_RECORD_DIR"] = Root;
    }
}
