using System;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;

internal static class PlayRecordDialogs
{
    private static string L(string en, string zh) { return CompleteGameLauncher.TextFor(en, zh); }

    private sealed class RecordWindow : Form
    {
        private readonly TableLayoutPanel rows = new TableLayoutPanel();
        private readonly Font heading;

        internal RecordWindow(string title, int width, int height)
        {
            SuspendLayout();
            Text = title;
            StartPosition = FormStartPosition.CenterParent;
            ShowInTaskbar = MaximizeBox = MinimizeBox = false;
            Font = SystemFonts.MessageBoxFont;
            heading = new Font(Font.FontFamily, Font.SizeInPoints * 1.35f, FontStyle.Bold);
            AutoScaleDimensions = new SizeF(96, 96);
            AutoScaleMode = AutoScaleMode.Dpi;
            ClientSize = new Size(width, height);
            MinimumSize = new Size(380, 250);
            BackColor = SystemColors.Window;
            ForeColor = SystemColors.WindowText;
            AutoScroll = true;
            rows.ColumnCount = 1;
            rows.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            rows.AutoSize = true;
            rows.AutoSizeMode = AutoSizeMode.GrowAndShrink;
            rows.Dock = DockStyle.Top;
            rows.Padding = new Padding(20, 16, 20, 8);
            Controls.Add(rows);
        }

        internal T AddRow<T>(T control) where T : Control
        {
            control.Dock = DockStyle.Fill;
            control.Margin = new Padding(0, 0, 0, 10);
            rows.RowStyles.Add(new RowStyle(SizeType.AutoSize));
            rows.Controls.Add(control, 0, rows.RowCount++);
            return control;
        }

        internal Label Line(string text, bool title = false)
        {
            return AddRow(new Label { Text = text, Font = title ? heading : Font,
                AutoSize = true, UseMnemonic = false, TextAlign = ContentAlignment.MiddleLeft });
        }

        internal FlowLayoutPanel Actions(params Button[] buttons)
        {
            var panel = new FlowLayoutPanel {
                FlowDirection = FlowDirection.RightToLeft, AutoSize = true, WrapContents = true
            };
            foreach (Button b in buttons) panel.Controls.Add(b);
            return AddRow(panel);
        }

        protected override void OnLoad(EventArgs e)
        {
            base.OnLoad(e);
            ResumeLayout(true);
            // Wrap the copy before choosing the final height. Small screens can scroll.
            var area = Screen.FromControl(this).WorkingArea;
            Width = Math.Min(Width, area.Width);
            rows.PerformLayout();
            Height = Math.Min(area.Height, rows.Height + Height - ClientSize.Height);
            CenterToParent();
            Left = Math.Max(area.Left, Math.Min(Left, area.Right - Width));
            Top = Math.Max(area.Top, Math.Min(Top, area.Bottom - Height));
        }

        protected override void Dispose(bool disposing)
        {
            base.Dispose(disposing);
            if (disposing) heading.Dispose();
        }
    }

    private static Button ActionButton(string text)
    {
        return new Button { Text = text, AutoSize = true, MinimumSize = new Size(90, 34),
            Padding = new Padding(8, 2, 8, 2), Margin = new Padding(8, 3, 0, 3),
            UseVisualStyleBackColor = true };
    }

    internal static bool? Ask(IWin32Window owner)
    {
        using (var window = new RecordWindow(L("Playtesting", "关卡测试"), 545, 330))
        {
            window.Line(L("Help test level balance?", "愿意参与关卡平衡测试吗？"), true);
            window.Line(L("If you join, the game will save your card choices, clicks, gameplay controls, board states, timing, results and game version on this PC. A random ID links your sessions.",
                "如果参加，游戏会在本机保存选卡、点击、游戏控制键、局面、时间、胜负及游戏版本，并用随机编号关联各局记录。"));
            window.Line(L("Nothing is uploaded. You decide whether to export a ZIP and share it with the team to study difficulty and train a playtesting model.",
                "游戏不会上传记录。你可以自行决定是否导出 ZIP 并分享给开发团队，用于分析难度和训练关卡测试模型。"));
            window.Line(L("You can play either way. Change your choice anytime under Play records. Turning recording off keeps your existing files.",
                "参加与否都能正常游玩。你可以随时在“游玩记录”里更改选择，关闭记录会保留已有文件。"));
            var decline = ActionButton(L("Play without recording", "不参加"));
            var join = ActionButton(L("Join and record", "参加并开启记录"));
            decline.DialogResult = DialogResult.No;
            join.DialogResult = DialogResult.Yes;
            window.Actions(decline, join);
            window.AcceptButton = decline;
            window.Shown += delegate { decline.Focus(); };
            DialogResult result = window.ShowDialog(owner);
            if (result == DialogResult.Yes) return true;
            if (result == DialogResult.No) return false;
            return null;
        }
    }

    private static string Duration(long ms)
    {
        long s = Math.Max(0L, ms) / 1000;
        return string.Format(CultureInfo.InvariantCulture, "{0}:{1:00}:{2:00}", s / 3600, s / 60 % 60, s % 60);
    }

    private static string Destination(IWin32Window owner, string id)
    {
        using (var save = new SaveFileDialog())
        {
            save.Title = L("Export play records", "导出游玩记录");
            save.Filter = L("ZIP archive (*.zip)|*.zip", "ZIP 压缩包 (*.zip)|*.zip");
            save.DefaultExt = "zip";
            save.RestoreDirectory = true;
            save.OverwritePrompt = false;
            save.FileName = "Seasonal-PlayData-" + id.Substring(0, 8) + "-" +
                DateTime.Now.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture) + ".zip";
            while (save.ShowDialog(owner) == DialogResult.OK)
            {
                if (!File.Exists(save.FileName) && string.Equals(Path.GetExtension(save.FileName), ".zip",
                    StringComparison.OrdinalIgnoreCase)) return save.FileName;
                MessageBox.Show(owner, L("Choose a new filename ending in .zip.", "请选择尚未使用的文件名，并以 .zip 结尾。"),
                    save.Title, MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
        }
        return null;
    }

    internal static void Show(IWin32Window owner, PlayRecordSettings settings)
    {
        using (var window = new RecordWindow(L("Play records", "游玩记录"), 650, 550))
        {
            var title = window.Line("", true);
            var toggle = ActionButton("");
            var identity = new Label { AutoSize = true, TextAlign = ContentAlignment.MiddleLeft,
                Anchor = AnchorStyles.Left, Margin = new Padding(0, 8, 0, 3) };
            var options = new FlowLayoutPanel { AutoSize = true, WrapContents = true };
            options.Controls.Add(identity);
            options.Controls.Add(toggle);
            window.AddRow(options);
            window.Line(L("Turning recording off stops new logs and keeps your saved sessions.",
                "关闭后不再记录新对局，已保存的记录仍会保留。"));
            var summary = window.Line(L("Reading local sessions…", "正在读取本机记录……"));
            var grid = window.AddRow(new DataGridView {
                Height = 191, BackgroundColor = SystemColors.Window, BorderStyle = BorderStyle.FixedSingle,
                ReadOnly = true, AllowUserToAddRows = false, AllowUserToDeleteRows = false,
                AllowUserToResizeRows = false, RowHeadersVisible = false,
                ColumnHeadersHeightSizeMode = DataGridViewColumnHeadersHeightSizeMode.AutoSize,
                AutoSizeRowsMode = DataGridViewAutoSizeRowsMode.AllCells,
                AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill,
                SelectionMode = DataGridViewSelectionMode.FullRowSelect, MultiSelect = false,
                AccessibleName = L("Sessions by level", "各关游玩统计")
            });
            foreach (string name in new[] { L("Level", "关卡"), L("Sessions", "局数"), L("Wins", "胜"),
                L("Losses", "负"), L("Elapsed", "总时长") })
            {
                grid.Columns.Add(new DataGridViewTextBoxColumn { HeaderText = name, MinimumWidth = 72,
                    SortMode = DataGridViewColumnSortMode.NotSortable });
            }
            grid.Columns[0].FillWeight = 150;
            grid.Columns[4].FillWeight = 135;
            window.Line(L("The ZIP includes all readable sessions and your random ID. Only share it if you want to contribute playtest data. Nothing is uploaded.",
                "ZIP 包含全部可读取的对局和随机编号。游戏不会上传任何记录，是否将文件分享给开发团队由你决定。"));
            var export = ActionButton(L("Export ZIP…", "导出 ZIP…"));
            var close = ActionButton(L("Close", "关闭"));
            close.DialogResult = DialogResult.Cancel;
            window.CancelButton = close;
            window.Actions(close, export);
            PlayRecordArchive archive = null;
            bool exporting = false;
            Action refresh = delegate {
                title.Text = settings.Enabled ? L("Recording is on", "已开启游玩记录") : L("Recording is off", "游玩记录已关闭");
                toggle.Text = settings.Enabled ? L("Turn off", "关闭记录") : L("Turn on…", "开启记录…");
                string id = settings.PlayerId;
                identity.Text = string.IsNullOrEmpty(id) ? L("No player ID yet", "尚未生成玩家编号") :
                    L("Random ID  ", "随机编号  ") + id;
                export.Enabled = !exporting && archive != null && archive.Count > 0 && !string.IsNullOrEmpty(id);
            };
            refresh();
            toggle.Click += delegate {
                bool enable = !settings.Enabled;
                if (enable && Ask(window) != true) return;
                try { settings.SetEnabled(enable); }
                catch (Exception)
                {
                    MessageBox.Show(window, L("Could not save the change. Check your local folder permissions and free space.",
                        "设置保存失败，请检查本机目录的写入权限和剩余空间。"), window.Text, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                }
                refresh();
            };
            window.Shown += async (sender, e) => {
                try
                {
                    var data = await Task.Run(() => PlayRecordArchive.Scan(settings.Root));
                    if (window.IsDisposed || !window.Visible) return;
                    archive = data;
                    foreach (var group in data.Groups)
                        grid.Rows.Add(group.Level, group.Count, group.Wins, group.Losses, Duration(group.DurationMs));
                    grid.ClearSelection();
                    summary.Text = string.Format(L("{0} sessions   ·   {1} elapsed   ·   {2} incomplete   ·   {3} skipped",
                        "共 {0} 局   ·   累计 {1}   ·   {2} 局未结束   ·   跳过 {3} 个文件"),
                        data.Count, Duration(data.DurationMs), data.PartialCount, data.SkippedCount);
                    refresh();
                }
                catch (Exception)
                {
                    if (!window.IsDisposed) summary.Text = L("Could not read local records. Check your folder permissions.",
                        "无法读取本机记录，请检查目录权限。");
                }
            };
            window.FormClosing += (sender, e) => {
                if (exporting && e.CloseReason == CloseReason.UserClosing) e.Cancel = true;
            };
            export.Click += async (sender, e) => {
                string id = settings.PlayerId;
                try
                {
                    string destination = Destination(window, id);
                    if (destination == null) return;
                    exporting = true;
                    export.Enabled = close.Enabled = toggle.Enabled = false;
                    export.Text = L("Exporting…", "正在导出……");
                    await Task.Run(() => archive.Export(destination, id));
                    MessageBox.Show(window, L("ZIP saved on this PC. Nothing was uploaded.", "ZIP 已保存到本机，未上传任何数据。"),
                        window.Text, MessageBoxButtons.OK, MessageBoxIcon.Information);
                }
                catch (Exception)
                {
                    MessageBox.Show(window, L("Could not save the ZIP. Reopen Play records and choose a new writable destination.",
                        "无法保存 ZIP。请重新打开游玩记录，选择可写入的新文件位置。"),
                        window.Text, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                }
                finally
                {
                    exporting = false;
                    close.Enabled = toggle.Enabled = true;
                    export.Text = L("Export ZIP…", "导出 ZIP…");
                    refresh();
                }
            };
            window.ShowDialog(owner);
        }
    }
}
