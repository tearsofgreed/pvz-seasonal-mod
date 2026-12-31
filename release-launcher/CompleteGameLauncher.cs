using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using AdventureEditor;

[assembly: AssemblyTitle("PvZ Seasonal Mod")]
[assembly: AssemblyProduct("PvZ Seasonal Mod")]
[assembly: AssemblyFileVersion("1.0.0.0")]

internal static class CompleteGameLauncher
{
#if CHINESE_CAMPAIGN
    internal const bool Chinese = true;
    internal const string Title = "植物大战僵尸 · 节日扩展";
#else
    internal const bool Chinese = false;
    internal const string Title = "PvZ Seasonal Mod";
#endif

    internal static string TextFor(string english, string chinese) { return Chinese ? chinese : english; }

    [STAThread]
    private static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        using (var session = new Mutex(false, @"Local\PvZ-Seasonal-Mod-Complete-Game" + (Chinese ? "-zh-CN" : "")))
        {
            bool acquired;
            try { acquired = session.WaitOne(0); }
            catch (AbandonedMutexException) { acquired = true; }
            if (!acquired)
            {
                MessageBox.Show(TextFor("The game or level menu is already open.", "游戏或选关菜单已经打开。"), Title, MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            try { Application.Run(new CampaignMenu()); }
            finally { session.ReleaseMutex(); }
        }
    }
}

internal sealed class CampaignMenu : Form
{
    private readonly TableLayoutPanel menu = new TableLayoutPanel();
    private readonly Label status = new Label();
    private readonly PlayRecordSettings records = new PlayRecordSettings(GamePackage.LocalData);
    private Button recordsButton;
    private string game;
    private bool busy;
    private static string L(string english, string chinese) { return CompleteGameLauncher.TextFor(english, chinese); }
    private static string PracticeStatus { get { return L("Level Select uses a separate practice save.", "新档从 1-4 开始。自由选关使用独立的试玩存档。"); } }

    internal CampaignMenu()
    {
        Text = CompleteGameLauncher.Title;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Font = SystemFonts.MessageBoxFont;
        AutoScaleMode = AutoScaleMode.Dpi;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(760, 490);
        MinimumSize = Size;

        menu.Dock = DockStyle.Fill;
        menu.Padding = new Padding(16, 10, 16, 10);
        menu.ColumnCount = 1;
        menu.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        Controls.Add(menu);

        status.Dock = DockStyle.Bottom;
        status.Height = 28;
        status.Padding = new Padding(16, 0, 16, 6);
        status.TextAlign = ContentAlignment.MiddleLeft;
        Controls.Add(status);
    }

    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        busy = true;
        status.Text = L("Preparing the game. The first launch may take a moment...", "正在准备游戏，首次打开需要解包，请稍候……");
        try
        {
            game = await Task.Run(() => GamePackage.Prepare());
            var project = AdventureProject.Load(Path.Combine(game, GamePackage.Campaign));
            project.ValidateRewardOrder();
            BuildMenu(project);
            if (!records.HasChoice)
            {
                bool? answer = PlayRecordDialogs.Ask(this);
                if (answer.HasValue)
                {
                    try { records.SetEnabled(answer.Value); }
                    catch (Exception)
                    {
                        MessageBox.Show(this, L("Your choice could not be saved. Recording is off for this launch.",
                            "无法保存你的选择，本次启动已关闭记录。"), Text, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    }
                }
            }
            UpdateRecordsButton();
            status.Text = PracticeStatus;
        }
        catch (Exception error)
        {
            Trace.WriteLine(error.ToString());
            MessageBox.Show(this, L("The game files or level list could not be prepared.", "无法准备游戏文件或读取关卡表。"),
                L("Could Not Prepare Game", "准备游戏失败"), MessageBoxButtons.OK, MessageBoxIcon.Error);
            busy = false;
            Close();
        }
        finally { busy = false; }
    }

    private void BuildMenu(AdventureProject project)
    {
        var route = project.GetRoute().Where(row => row.Custom != null && !row.Code.Contains("+"));
        var actions = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 2, RowCount = 1, Margin = Padding.Empty };
        actions.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 67));
        actions.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 33));
        menu.RowStyles.Add(new RowStyle(SizeType.Absolute, 42));
        menu.Controls.Add(actions);
        var adventure = AddButton(actions, L("Start / Continue Adventure", "开始／继续冒险（1-4 至 10-5）"), 0);
        recordsButton = AddButton(actions, L("Play records", "游玩记录"), 0);
        recordsButton.Click += delegate {
            if (busy) return;
            records.Reload();
            PlayRecordDialogs.Show(this, records);
            UpdateRecordsButton();
        };
        adventure.Click += async (sender, e) => await Launch(null);
        AcceptButton = adventure;

        var heading = new Label { Text = L("Level Select", "节日关卡试玩"), Dock = DockStyle.Fill, TextAlign = ContentAlignment.BottomLeft };
        menu.RowStyles.Add(new RowStyle(SizeType.Absolute, 28));
        menu.Controls.Add(heading);

        foreach (var chapter in route.GroupBy(row => row.Code.Split('-')[0]))
        {
            var rows = chapter.ToArray();
            var levels = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = rows.Length, RowCount = 1, Margin = Padding.Empty };
            foreach (var row in rows)
                levels.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100f / rows.Length));
            menu.RowStyles.Add(new RowStyle(SizeType.Percent, 1));
            menu.Controls.Add(levels);

            foreach (var row in rows)
            {
                var button = AddButton(levels, row.Code + "\r\n" + row.Custom.Title, 0);
                button.AccessibleName = row.Code + " " + row.Custom.Title;
                button.Click += async (sender, e) => await Launch(row);
            }
        }
    }

    private void UpdateRecordsButton()
    {
        recordsButton.Text = records.Enabled ? L("Play records · On", "游玩记录 · 已开启") :
            L("Play records · Off", "游玩记录 · 已关闭");
    }

    private static Button AddButton(TableLayoutPanel parent, string text, int height)
    {
        var button = new Button { Text = text, Dock = DockStyle.Fill, Margin = new Padding(3), UseVisualStyleBackColor = true };
        if (height > 0) parent.RowStyles.Add(new RowStyle(SizeType.Absolute, height));
        parent.Controls.Add(button);
        return button;
    }

    private async Task Launch(RouteRow level)
    {
        if (busy) return;
        menu.Enabled = false;
        busy = true;
        try
        {
            status.Text = level == null ? L("Adventure is running...", "正在运行冒险模式……") :
                L("Level " + level.Code + " is running...", "正在试玩 " + level.Code + "……");
            var launch = new ProcessStartInfo(Path.Combine(game, GamePackage.Executable))
            {
                WorkingDirectory = game,
                UseShellExecute = false
            };
            foreach (string key in new[] { "PVZ_EASTER_EGG_TEST", "PVZ_EASTER_EGG_ENDLESS", "PVZ_ADVENTURE_PREVIEW", "PVZ_ZH_CAMPAIGN" })
                launch.EnvironmentVariables.Remove(key);
            if (CompleteGameLauncher.Chinese)
                launch.EnvironmentVariables["PVZ_ZH_CAMPAIGN"] = "1";
            launch.EnvironmentVariables["PVZ_ADVENTURE_FILE"] = Path.Combine(game, GamePackage.Campaign);
            if (level != null)
                launch.EnvironmentVariables["PVZ_ADVENTURE_PREVIEW"] = level.Custom.Id.ToString(CultureInfo.InvariantCulture);

            records.Configure(launch);
            UpdateRecordsButton();
            using (var process = Process.Start(launch))
            {
                if (process == null) throw new InvalidOperationException("The game process could not be started.");
                WindowState = FormWindowState.Minimized;
                await Task.Run(() => process.WaitForExit());
                if (process.ExitCode != 0)
                {
                    WindowState = FormWindowState.Normal;
                    string code = process.ExitCode.ToString("X8");
                    MessageBox.Show(this, L("The game closed unexpectedly (0x" + code + ").", "游戏异常退出（0x" + code + "）。"),
                        L("Game Closed Unexpectedly", "游戏异常退出"), MessageBoxButtons.OK, MessageBoxIcon.Error);
                }
            }
        }
        catch (Exception error)
        {
            WindowState = FormWindowState.Normal;
            Trace.WriteLine(error.ToString());
            MessageBox.Show(this, L("The game could not be started.", "无法启动游戏。"),
                L("Could Not Start Game", "启动游戏失败"), MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
        finally
        {
            WindowState = FormWindowState.Normal;
            if (Form.ActiveForm == null) Activate();
            status.Text = PracticeStatus;
            menu.Enabled = true;
            busy = false;
        }
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        if (busy && e.CloseReason == CloseReason.UserClosing)
            e.Cancel = true;
        base.OnFormClosing(e);
    }
}

internal static class GamePackage
{
    internal const string Executable = "EasterEggPult.exe";
    internal const string Campaign = "adventure-levels.tsv";
    private const string PayloadResource = "SeasonalMod.payload.zip";
    private const string ManifestResource = "SeasonalMod.manifest.tsv";

    internal static string LocalData
    {
        get
        {
            string path = Environment.GetEnvironmentVariable("LOCALAPPDATA");
            return String.IsNullOrWhiteSpace(path) ? Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) : path;
        }
    }

    internal static string Prepare()
    {
        string builds = Path.Combine(LocalData, CompleteGameLauncher.Chinese ? "PvZ-Seasonal-Mod-zh-CN" : "PvZ-Seasonal-Mod", ".pvz-build");
        string game = Path.Combine(builds, BuildVersion.Id);
        var files = ReadManifest();
        if (IsInstalled(game, files)) return game;

        string pending = Path.Combine(builds, "pending-" + Guid.NewGuid().ToString("N"));
        string previous = Path.Combine(builds, "previous-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(pending);
        try
        {
            using (Stream payload = Assembly.GetExecutingAssembly().GetManifestResourceStream(PayloadResource))
            using (var archive = new ZipArchive(payload, ZipArchiveMode.Read))
            {
                foreach (var entry in archive.Entries)
                {
                    if (!files.ContainsKey(entry.FullName))
                        throw new InvalidDataException("The package does not match its file manifest.");
                    string target = SafePath(pending, entry.FullName);
                    Directory.CreateDirectory(Path.GetDirectoryName(target));
                    entry.ExtractToFile(target);
                }
            }
            if (!IsInstalled(pending, files)) throw new InvalidDataException("Game file verification failed.");

            if (Directory.Exists(game)) Directory.Move(game, previous);
            try { Directory.Move(pending, game); }
            catch
            {
                if (Directory.Exists(previous)) Directory.Move(previous, game);
                throw;
            }
            RemoveTemporaryDirectory(previous);
            return game;
        }
        finally { RemoveTemporaryDirectory(pending); }
    }

    private static Dictionary<string, string> ReadManifest()
    {
        var files = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        using (var reader = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream(ManifestResource)))
        {
            string line;
            while ((line = reader.ReadLine()) != null)
            {
                string[] fields = line.Split('\t');
                if (fields.Length != 2 || fields[0].Length != 64)
                    throw new InvalidDataException("The game file manifest is invalid.");
                files.Add(fields[1], fields[0]);
            }
        }
        return files;
    }

    private static bool IsInstalled(string root, Dictionary<string, string> files)
    {
        if (!Directory.Exists(root)) return false;
        using (var sha = SHA256.Create())
        {
            foreach (var entry in files)
            {
                string path = SafePath(root, entry.Key);
                if (!File.Exists(path)) return false;
                using (var file = File.OpenRead(path))
                {
                    string hash = BitConverter.ToString(sha.ComputeHash(file)).Replace("-", "");
                    if (hash != entry.Value) return false;
                }
            }
        }
        return true;
    }

    private static string SafePath(string root, string name)
    {
        string prefix = Path.GetFullPath(root) + Path.DirectorySeparatorChar;
        string path = Path.GetFullPath(Path.Combine(prefix, name));
        if (!path.StartsWith(prefix, StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("The package contains an invalid file path.");
        return path;
    }

    private static void RemoveTemporaryDirectory(string path)
    {
        try { if (Directory.Exists(path)) Directory.Delete(path, true); }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }
}
