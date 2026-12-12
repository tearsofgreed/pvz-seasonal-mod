using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Windows.Forms;

[assembly: AssemblyTitle("PvZ 节日 Mod · 从 8-3 开始")]
[assembly: AssemblyProduct("PvZ Seasonal Mod 9C174CF0A4EE")]
[assembly: AssemblyFileVersion("1.0.0.0")]

internal static class Launcher
{
    private const string Title = "PvZ 节日 Mod · 从 8-3 开始";
    private const string Release = "9C174CF0A4EE";
    private const string OriginalHash = "7BEAFF534B295ABE0E8D30FA276C693B96A566C9C14CB1445B7D54C422772E19";
    private const string CampaignHash = "CA0A6CEDE35AF66516525FC6A17D459B2129AC936D874B76B6E229395B157DAD";

    [STAThread]
    private static int Main()
    {
        try
        {
            string localData = Environment.GetEnvironmentVariable("LOCALAPPDATA");
            if (String.IsNullOrWhiteSpace(localData))
                localData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string builds = Path.Combine(localData, "PvZ-Seasonal-Mod-Test", Release, ".pvz-build");
            string game = Path.Combine(builds, "game");
            string original = Path.Combine(game, "EasterEggPult.exe");
            string campaign = Path.Combine(game, "adventure-levels.tsv");
            if (!File.Exists(original) || !File.Exists(campaign) ||
                !File.Exists(Path.Combine(game, "main.pak")) ||
                !File.Exists(Path.Combine(game, "properties", "default.xml")))
                throw new InvalidOperationException("请先打开 PvZ-Seasonal-Mod-Test-" + Release +
                    ".exe，完成安装并确认游戏可以正常启动。");
            if (!MatchesHash(original, OriginalHash) || !MatchesHash(campaign, CampaignHash))
                throw new InvalidOperationException("该入口适用于发布版 " + Release +
                    " 的游戏和关卡文件。请先用原发布包恢复该版本。");

            using (FileStream session = OpenSessionLock(Path.Combine(builds, "chapter-8-3.lock")))
            {
                string executable = Path.Combine(game, "EasterEggPult-8-3.exe");
                EnsureGame(executable);
                var launch = new ProcessStartInfo(executable);
                launch.WorkingDirectory = game;
                launch.UseShellExecute = false;
                launch.EnvironmentVariables.Remove("PVZ_EASTER_EGG_TEST");
                launch.EnvironmentVariables.Remove("PVZ_EASTER_EGG_ENDLESS");
                launch.EnvironmentVariables.Remove("PVZ_ADVENTURE_PREVIEW");
                launch.EnvironmentVariables["PVZ_ADVENTURE_FILE"] = campaign;
                using (Process process = Process.Start(launch))
                {
                    process.WaitForExit();
                    if (process.ExitCode != 0)
                        throw new InvalidOperationException("游戏异常退出（0x" + process.ExitCode.ToString("X8") + "）。");
                }
            }
            return 0;
        }
        catch (Exception error)
        {
            MessageBox.Show(error.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static FileStream OpenSessionLock(string path)
    {
        try
        {
            return File.Open(path, FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
        }
        catch (IOException error)
        {
            const int SharingViolation = unchecked((int)0x80070020);
            if (error.HResult != SharingViolation) throw;
            throw new InvalidOperationException("8-3 冒险已经在运行。请返回游戏窗口。", error);
        }
    }

    private static bool MatchesHash(string path, string expected)
    {
        if (!File.Exists(path)) return false;
        using (var file = File.OpenRead(path))
        using (var sha = SHA256.Create())
            return BitConverter.ToString(sha.ComputeHash(file)).Replace("-", "") == expected;
    }

    private static void EnsureGame(string executable)
    {
        if (MatchesHash(executable, EmbeddedGame.Hash)) return;

        string pending = executable + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            using (Stream source = Assembly.GetExecutingAssembly().GetManifestResourceStream("SeasonalMod.Chapter83.exe"))
            using (var destination = File.Open(pending, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                source.CopyTo(destination);
            if (!MatchesHash(pending, EmbeddedGame.Hash))
                throw new InvalidDataException("启动器内的游戏文件校验失败。");
            if (File.Exists(executable))
                File.Replace(pending, executable, null);
            else
                File.Move(pending, executable);
        }
        finally
        {
            if (File.Exists(pending)) File.Delete(pending);
        }
    }
}
