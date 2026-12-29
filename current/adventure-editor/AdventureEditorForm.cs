using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Threading;
using System.Windows.Forms;

namespace AdventureEditor
{
    internal sealed class AdventureEditorForm : Form
    {
        private static readonly Color Ink = Color.FromArgb(25, 48, 40);
        private static readonly Color Green = Color.FromArgb(31, 99, 72);
        private static readonly Color Pale = Color.FromArgb(239, 245, 239);
        private static readonly Color Line = Color.FromArgb(215, 227, 217);

        private readonly AdventureProject project;
        private readonly NativeAdventureReference nativeReference;
        private readonly string root;
        private readonly Level testLevel;
        private readonly DataGridView route = Grid();
        private readonly Label heading = TextLabel("", 21);
        private readonly Label subtitle = TextLabel("", 10);
        private readonly Label status = TextLabel("", 9);
        private readonly TextBox title = new TextBox { MaxLength = 60 };
        private readonly ComboBox scene = ChoiceMenu(Catalog.Scenes);
        private readonly ComboBox weather = ChoiceMenu(Catalog.Weather);
        private readonly ComboBox drop = ChoiceMenu(Catalog.Drops);
        private readonly ComboBox seed = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList };
        private readonly Label seedHint = TextLabel("", 9);
        private readonly Label tileSummary = TextLabel("", 10);
        private readonly NumericUpDown sun = Number(0, 9990);
        private readonly NumericUpDown flags = Number(0, AdventureProject.WaveLimit);
        private readonly NumericUpDown waveCount = Number(1, AdventureProject.WaveLimit);
        private readonly CheckBox graves = Check("墓碑障碍");
        private readonly CheckBox loot = Check("常规战利品");
        private readonly CheckBox minigames = Check("迷你游戏");
        private readonly CheckBox puzzle = Check("解谜模式");
        private readonly CheckBox survival = Check("生存模式");
        private readonly CheckBox originalWaves = Check("沿用原关随机出怪");
        private readonly CheckBox frozen = Check("冻结地块");
        private readonly ListBox waves = new ListBox { Dock = DockStyle.Fill, IntegralHeight = false, BorderStyle = BorderStyle.FixedSingle };
        private readonly DataGridView spawns = Grid();
        private readonly Label waveInfo = TextLabel("", 10);
        private readonly Button insertBefore, insertAfter, remove, up, down, toggleLock, preview, duplicateWave, addSpawn, removeSpawn;
        private readonly Button editTiles;
        private readonly TableLayoutPanel detail = CreateLayout(1);
        private readonly TableLayoutPanel lockedDetails = CreateLayout(1);
        private readonly TextBox referenceText = new TextBox {
            Dock = DockStyle.Fill, Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Vertical,
            BorderStyle = BorderStyle.None, BackColor = Color.White
        };
        private readonly List<RouteRow> display = new List<RouteRow>();
        private Level selected;
        private bool filling, dirty;
        private BindingList<Spawn> boundWave;
        private readonly Label runLabel = TextLabel("", 11);
        private readonly List<RouteRow> run = new List<RouteRow>();
        private Button retry, advance, previous;
        private int position;
        private string Bookmark { get { return Path.Combine(root, ".pvz-build", "preview-before-halloween.txt"); } }

        public AdventureEditorForm(string workspace, AdventureProject data, Level previewLevel = null)
        {
            project = data;
            nativeReference = new NativeAdventureReference(workspace);
            root = workspace;
            testLevel = previewLevel;
            Text = (testLevel == null ? "冒险关卡编辑器" : testLevel.Title) + " · " + new DirectoryInfo(root).Name;
            StartPosition = FormStartPosition.CenterScreen;
            Size = new Size(1230, 830);
            MinimumSize = new Size(1040, 700);
            AutoScaleMode = AutoScaleMode.Dpi;
            Font = new Font("Microsoft YaHei UI", 10F);
            BackColor = Pale;
            ForeColor = Ink;

            var shell = CreateLayout(1);
            shell.RowStyles.Add(new RowStyle(SizeType.Absolute, 84));
            shell.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            shell.RowStyles.Add(new RowStyle(SizeType.Absolute, 35));
            Controls.Add(shell);

            var header = CreateLayout(2);
            header.BackColor = Ink;
            header.Padding = new Padding(20, 8, 16, 8);
            header.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            header.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
            var brand = TextLabel(Text, 23);
            brand.ForeColor = Color.White;
            brand.Anchor = AnchorStyles.Left;
            header.Controls.Add(brand);
            var launch = Flow();
            launch.Anchor = AnchorStyles.Right;
            launch.Controls.Add(ActionButton("保存配置", delegate { Save(); }, true));
            if (testLevel == null)
            {
                launch.Controls.Add(ActionButton("保存并启动游戏", delegate { Launch(false); }));
                var tests = new ContextMenuStrip();
                tests.Items.Add("驯鹿僵尸测试关", null, delegate { OpenDedicatedTest("reindeer-test-level.tsv", "驯鹿僵尸测试关"); });
                tests.Items.Add("复活节泳池试玩", null, delegate { OpenDedicatedTest("easter-pool-test-level.tsv", "复活节泳池试玩"); });
                tests.Items.Add("祈阳百合试玩", null, delegate { OpenDedicatedTest("sun-lily-test-level.tsv", "祈阳百合试玩"); });
                tests.Items.Add("鬼火与蜡烛魔芋试玩", null, delegate { OpenDedicatedTest("ghostfire-test-level.tsv", "鬼火与蜡烛魔芋试玩"); });
                tests.Items.Add("吸血鬼伯爵雾霭泳池试玩", null, delegate { OpenDedicatedTest("count-test-level.tsv", "吸血鬼伯爵雾霭泳池试玩"); });
                tests.Items.Add("幽魂藻夜间试玩", null, delegate { OpenDedicatedTest("water-ghost-night-test-level.tsv", "幽魂藻夜间试玩"); });
                tests.Items.Add("苍耳草与滚果试玩", null, delegate { OpenDedicatedTest("cocklebur-test-level.tsv", "苍耳草与滚果试玩"); });
                tests.Items.Add("菱角普通泳池试玩", null, delegate { OpenDedicatedTest("caltrop-test-level.tsv", "菱角普通泳池试玩"); });
                tests.Items.Add("王莲试玩", null, delegate { OpenDedicatedTest("royal-water-lily-test-level.tsv", "王莲试玩"); });
                tests.Items.Add("屋顶大风试玩", null, delegate { OpenDedicatedTest("wind-test-level.tsv", "屋顶大风试玩"); });
                tests.Items.Add("红掌自动操控试玩", null, delegate { OpenDedicatedTest("anthurium-radar-test-level.tsv", "红掌自动操控试玩"); });
                tests.Items.Add("撑伞僵尸大风屋顶试玩", null, delegate { OpenDedicatedTest("umbrella-test-level.tsv", "撑伞僵尸大风屋顶试玩"); });
                tests.Items.Add("风车棕与三叶草试玩", null, delegate { OpenDedicatedTest("windmill-palm-test-level.tsv", "风车棕与三叶草试玩"); });
                tests.Items.Add("蓼树逆风试玩", null, delegate { OpenDedicatedTest("triplaris-wind-test-level.tsv", "蓼树逆风试玩"); });
                tests.Items.Add("蓼树无风试玩", null, delegate { OpenDedicatedTest("triplaris-calm-test-level.tsv", "蓼树无风试玩"); });
                tests.Items.Add("巨魔芋与大蒜遇风试玩", null, delegate { OpenDedicatedTest("scent-wind-test-level.tsv", "巨魔芋与大蒜遇风试玩"); });
                tests.Items.Add("巨魔芋诱敌试玩", null, delegate { OpenDedicatedTest("titan-arum-test-level.tsv", "巨魔芋诱敌试玩"); });
                tests.Items.Add("捕兽草连续夹咬试玩", null, delegate { OpenDedicatedTest("snap-trap-test-level.tsv", "捕兽草连续夹咬试玩"); });
                tests.Items.Add("捕蝇草群咬与碾压试玩", null, delegate { OpenDedicatedTest("venus-flytrap-test-level.tsv", "捕蝇草群咬与碾压试玩"); });
                tests.Items.Add("蜂兰锁定追击试玩", null, delegate { OpenDedicatedTest("bee-orchid-test-level.tsv", "蜂兰锁定追击试玩"); });
                Button testButton = null;
                testButton = ActionButton("独立试玩关", delegate { tests.Show(testButton, new Point(0, testButton.Height)); });
                testButton.ContextMenuStrip = tests;
                testButton.Disposed += delegate { tests.Dispose(); };
                launch.Controls.Add(testButton);
            }
            header.Controls.Add(launch);
            shell.Controls.Add(header);

            var body = CreateLayout(2);
            body.Padding = new Padding(14, 14, 14, 2);
            body.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 351));
            body.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            shell.Controls.Add(body);

            var library = CreateLayout(1);
            library.Padding = new Padding(10);
            library.Margin = new Padding(0, 0, 10, 0);
            library.BackColor = Color.White;
            library.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            library.RowStyles.Add(new RowStyle(SizeType.Absolute, 39));
            library.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            library.RowStyles.Add(new RowStyle(SizeType.Absolute, testLevel == null ? 81 : 0));
            if (testLevel == null)
            {
                library.RowStyles[0].Height = 71;
                var panel = Flow(FlowDirection.TopDown);
                panel.Controls.Add(runLabel);
                var actions = Flow();
                previous = ActionButton("上一关", delegate { RunAt(position - 1); });
                retry = ActionButton("开始 / 重测", delegate { RunAt(position); }, true);
                advance = ActionButton("通过并下一关", delegate { RunAt(position + 1); });
                actions.Controls.AddRange(new Control[] { previous, retry, advance });
                panel.Controls.Add(actions);
                library.Controls.Add(panel);
            }
            else library.Controls.Add(TextLabel("独立测试关", 15));
            route.Columns.Add("code", "关卡");
            route.Columns.Add("name", "名称 / 场景");
            route.Columns.Add("state", "状态");
            route.Columns[0].Width = 66;
            route.Columns[1].AutoSizeMode = DataGridViewAutoSizeColumnMode.Fill;
            route.Columns[2].Width = 58;
            foreach (DataGridViewColumn column in route.Columns) column.SortMode = DataGridViewColumnSortMode.NotSortable;
            route.ReadOnly = true;
            route.SelectionMode = DataGridViewSelectionMode.FullRowSelect;
            library.Controls.Add(route);
            var tools = CreateLayout(1);
            tools.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            tools.RowStyles.Add(new RowStyle(SizeType.Absolute, 39));
            tools.RowStyles.Add(new RowStyle(SizeType.Absolute, 39));
            var insertion = Flow();
            insertBefore = ActionButton("前面插入", delegate { Insert(-1); });
            insertAfter = ActionButton("后面插入", delegate { Insert(1); });
            insertion.Controls.AddRange(new Control[] { insertBefore, insertAfter, ActionButton("追加到末尾", delegate { Insert(0); }, true) });
            tools.Controls.Add(insertion);
            var ordering = Flow();
            up = ActionButton("前移", delegate { MoveLevel(-1); });
            down = ActionButton("后移", delegate { MoveLevel(1); });
            remove = ActionButton("删除", delegate { DeleteLevel(); });
            ordering.Controls.AddRange(new Control[] { up, down, remove });
            tools.Controls.Add(ordering);
            library.Controls.Add(tools);
            tools.Visible = testLevel == null;
            body.Controls.Add(library);

            var inspector = CreateLayout(1);
            inspector.BackColor = Color.White;
            inspector.Padding = new Padding(16, 12, 16, 10);
            inspector.Margin = Padding.Empty;
            inspector.RowStyles.Add(new RowStyle(SizeType.Absolute, 68));
            inspector.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            body.Controls.Add(inspector);

            var selectionHeader = CreateLayout(2);
            selectionHeader.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            selectionHeader.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
            var selectionTitle = Flow(FlowDirection.TopDown);
            selectionTitle.Controls.Add(heading);
            selectionTitle.Controls.Add(subtitle);
            selectionHeader.Controls.Add(selectionTitle);
            var selectionActions = Flow();
            toggleLock = ActionButton("锁定配置", delegate { ToggleLock(); });
            preview = ActionButton("保存并试玩", delegate { Launch(true); }, true);
            selectionActions.Controls.AddRange(new Control[] { toggleLock, preview });
            selectionHeader.Controls.Add(selectionActions);
            inspector.Controls.Add(selectionHeader);

            var content = new Panel { Dock = DockStyle.Fill };
            inspector.Controls.Add(content);
            lockedDetails.Padding = new Padding(2, 12, 16, 2);
            lockedDetails.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            lockedDetails.RowStyles.Add(new RowStyle(SizeType.Absolute, 44));
            lockedDetails.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            lockedDetails.Controls.Add(TextLabel("原生配置 · 只读", 15));
            lockedDetails.Controls.Add(referenceText);
            content.Controls.Add(lockedDetails);
            content.Controls.Add(detail);

            detail.RowStyles.Add(new RowStyle(SizeType.Absolute, 171));
            detail.RowStyles.Add(new RowStyle(SizeType.Absolute, 73));
            detail.RowStyles.Add(new RowStyle(SizeType.Absolute, 46));
            detail.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            var settings = Fields(3);
            AddField(settings, 0, 0, "关卡名称", title);
            AddField(settings, 1, 0, "场景与昼夜", scene);
            AddField(settings, 2, 0, "固定初始阳光", sun);
            AddField(settings, 0, 1, "关卡掉落", drop);
            AddField(settings, 1, 1, "通关解锁植物", seed, seedHint);
            var extras = Flow();
            extras.Controls.AddRange(new Control[] { graves, loot });
            AddField(settings, 2, 1, "场地选项", extras);
            detail.Controls.Add(settings);

            var modeBox = Flow();
            modeBox.Controls.AddRange(new Control[] { minigames, puzzle, survival });
            var controls = Fields(3);
            controls.ColumnStyles[0].Width = 42;
            controls.ColumnStyles[1].Width = 27;
            controls.ColumnStyles[2].Width = 31;
            AddField(controls, 0, 0, "通关解锁模式", modeBox);
            AddField(controls, 1, 0, "总波数（1–100）", waveCount);
            AddField(controls, 2, 0, "每几波一面旗（0 为无）", flags);
            detail.Controls.Add(controls);

            var terrain = Flow();
            terrain.Dock = DockStyle.Fill;
            var weatherLabel = TextLabel("特殊天气", 10);
            weatherLabel.Margin = new Padding(1, 7, 9, 0);
            weather.Width = 120;
            weather.Margin = new Padding(0, 5, 16, 0);
            editTiles = ActionButton("编辑开局格子", EditStartingTiles);
            tileSummary.Margin = new Padding(6, 8, 0, 0);
            terrain.Controls.AddRange(new Control[] { weatherLabel, weather, editTiles, tileSummary });
            detail.Controls.Add(terrain);

            var waveArea = CreateLayout(2);
            waveArea.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 167));
            waveArea.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            waveArea.RowStyles.Add(new RowStyle(SizeType.Absolute, 33));
            waveArea.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            waveArea.RowStyles.Add(new RowStyle(SizeType.Absolute, 44));
            waveArea.Controls.Add(TextLabel("出怪波次", 13), 0, 0);
            var waveOptions = Flow();
            waveInfo.Margin = new Padding(3, 3, 13, 0);
            waveOptions.Controls.AddRange(new Control[] { waveInfo, originalWaves, frozen });
            waveArea.Controls.Add(waveOptions, 1, 0);
            waveArea.Controls.Add(waves, 0, 1);
            var typeColumn = new DataGridViewComboBoxColumn {
                HeaderText = "僵尸种类", DataPropertyName = "Zombie", DataSource = Catalog.Zombies,
                DisplayMember = "Label", ValueMember = "Id", AutoSizeMode = DataGridViewAutoSizeColumnMode.Fill,
                FlatStyle = FlatStyle.Flat
            };
            spawns.SelectionMode = DataGridViewSelectionMode.FullRowSelect;
            spawns.Columns.Add(typeColumn);
            spawns.Columns.Add(new DataGridViewTextBoxColumn { HeaderText = "数量", DataPropertyName = "Count", Width = 77, ValueType = typeof(int) });
            waveArea.Controls.Add(spawns, 1, 1);
            duplicateWave = ActionButton("复制本波", delegate { DuplicateWave(); });
            waveArea.Controls.Add(duplicateWave, 0, 2);
            var waveTools = Flow();
            addSpawn = ActionButton("添加僵尸", delegate { if (boundWave != null) boundWave.Add(new Spawn()); });
            removeSpawn = ActionButton("删除所选", delegate {
                if (boundWave != null && spawns.CurrentRow != null) boundWave.RemoveAt(spawns.CurrentRow.Index);
            });
            waveTools.Controls.AddRange(new Control[] { addSpawn, removeSpawn });
            waveArea.Controls.Add(waveTools, 1, 2);
            detail.Controls.Add(waveArea);

            status.Margin = new Padding(17, 8, 4, 0);
            shell.Controls.Add(status);

            route.CurrentCellChanged += delegate { if (!filling) ShowSelection(); };
            title.TextChanged += delegate { Edit(level => level.Title = title.Text, true); };
            scene.SelectedIndexChanged += delegate { ChangeScene(); };
            weather.SelectedIndexChanged += delegate {
                var choice = weather.SelectedItem as Choice;
                if (filling || selected == null || selected.Locked || choice == null) return;
                Edit(level => level.Weather = (AdventureWeather)choice.Id);
                graves.Enabled = selected.Scene == 1 && selected.Weather != AdventureWeather.Undead;
            };
            sun.ValueChanged += delegate { Edit(level => level.Sun = (int)sun.Value); };
            drop.SelectedIndexChanged += delegate { Edit(level => level.Drop = drop.SelectedIndex); };
            seed.SelectedIndexChanged += delegate {
                if (filling || selected == null || selected.Locked || seed.SelectedItem == null) return;
                Edit(level => level.Seed = ((Choice)seed.SelectedItem).Id);
                UpdateSeedHint(project.GetEarlierPlantUnlocks(selected));
                RefreshRewardStatuses();
            };
            flags.ValueChanged += delegate { Edit(level => level.FlagInterval = (int)flags.Value); if (!filling) UpdateWaveLabels(); };
            graves.CheckedChanged += delegate { Edit(level => level.Graves = graves.Checked); };
            loot.CheckedChanged += delegate { Edit(level => level.Loot = loot.Checked); };
            frozen.CheckedChanged += delegate { Edit(level => level.Frozen = frozen.Checked); };
            originalWaves.CheckedChanged += delegate {
                if (filling || selected == null || selected.Locked) return;
                Edit(level => level.UseOriginalWaves = originalWaves.Checked);
                ShowSelection();
            };
            foreach (var option in new[] { minigames, puzzle, survival })
                option.CheckedChanged += delegate { Edit(level => level.ModeUnlocks = (minigames.Checked ? 1 : 0) | (puzzle.Checked ? 2 : 0) | (survival.Checked ? 4 : 0)); };
            waveCount.ValueChanged += delegate { if (!filling && selected != null) ChangeWaveCount((int)waveCount.Value); };
            waves.SelectedIndexChanged += delegate { if (!filling) BindWave(); };
            spawns.CurrentCellDirtyStateChanged += delegate {
                if (spawns.IsCurrentCellDirty && spawns.CurrentCell is DataGridViewComboBoxCell)
                    spawns.CommitEdit(DataGridViewDataErrorContexts.Commit);
            };
            spawns.CellValueChanged += delegate { if (!filling) { MarkDirty(); UpdateWaveLabels(); } };
            spawns.DataError += delegate(object sender, DataGridViewDataErrorEventArgs e) { e.ThrowException = false; };
            spawns.CellValidating += delegate(object sender, DataGridViewCellValidatingEventArgs e) {
                int count;
                if (e.ColumnIndex == 1 && (!Int32.TryParse(Convert.ToString(e.FormattedValue), out count) || count < 1 || count > 50))
                {
                    e.Cancel = true;
                    status.Text = "单行数量须为 1 至 50。";
                }
            };
            FormClosing += ConfirmClose;
            KeyPreview = true;
            KeyDown += delegate(object sender, KeyEventArgs e) {
                if (e.Control && e.KeyCode == Keys.S) { e.SuppressKeyPress = true; Save(); }
            };
            RebuildRoute(testLevel ?? project.ModLevels[AdventureProject.LockedCount + 1]);
            status.Text = "点击「保存并试玩」进入独立测试档";
            if (testLevel == null && run.Count == 20)
            {
                try
                {
                    string code = File.Exists(Bookmark) ? File.ReadAllText(Bookmark).Trim() : "";
                    // Earlier bookmarks used the six-level chapter's display number.
                    if (code.StartsWith("6-") && code.Length == 3 && code[2] >= '2' && code[2] <= '6')
                        code = "6-" + (code[2] - '1');
                    position = code == "done" ? run.Count : Math.Max(0, run.FindIndex(r => r.Code == code || r.Custom.Id.ToString(CultureInfo.InvariantCulture) == code));
                    UpdateRun();
                    SelectRunLevel();
                    Shown += delegate { SelectRunLevel(); };
                    status.Text = "前四章逐关试玩 · 自动保存编辑 · 退出游戏后手动确认通过 · 右侧可单独试玩其他关卡";
                }
                catch (Exception error) { status.Text = "无法恢复试关位置：" + error.Message; }
            }
        }

        private void UpdateRun()
        {
            bool complete = position == run.Count;
            runLabel.Text = complete ? "前四章 · 全部完成" :
                String.Format("前四章 · {0}　({1}/{2})", run[position].Code, position + 1, run.Count);
            previous.Enabled = position > 0;
            retry.Enabled = run.Count > 0;
            retry.Text = complete ? "重新开始" : "开始 / 重测";
            advance.Enabled = !complete;
            advance.Text = position == run.Count - 1 ? "通过并结束" : "通过并下一关";
        }

        private void SelectRunLevel()
        {
            if (run.Count == 0) return;
            int index = display.IndexOf(run[Math.Min(position, run.Count - 1)]);
            route.CurrentCell = route.Rows[index].Cells[0];
            route.FirstDisplayedScrollingRowIndex = index;
        }

        private void RunAt(int target)
        {
            if (position == run.Count && target == position) target = 0;
            if (target < 0 || target > run.Count || !spawns.EndEdit()) return;
            var games = Process.GetProcessesByName("EasterEggPult");
            foreach (var game in games) game.Dispose();
            if (games.Length > 0) { status.Text = "请先退出正在运行的游戏，再继续测试。"; return; }
            if (target < run.Count && !Save(true)) return;
            try
            {
                File.WriteAllText(Bookmark, target == run.Count ? "done" : run[target].Custom.Id.ToString(CultureInfo.InvariantCulture));
                position = target;
                UpdateRun();
                SelectRunLevel();
                if (position < run.Count) StartGame(run[position].Custom);
                else status.Text = "已完成前四章测试 · 已停在 9-5";
            }
            catch (Exception error) { MessageBox.Show(this, error.Message, "无法继续测试"); }
        }

        private static TableLayoutPanel CreateLayout(int columns)
        {
            return new TableLayoutPanel { AutoSize = false, Dock = DockStyle.Fill, ColumnCount = columns, Margin = Padding.Empty };
        }

        private static TableLayoutPanel Fields(int columns)
        {
            var layout = CreateLayout(columns);
            for (int i = 0; i < columns; i++) layout.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100F / columns));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 78));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 78));
            return layout;
        }

        private static void AddField(TableLayoutPanel layout, int col, int row, string caption, Control input, Label hint = null)
        {
            var field = CreateLayout(1);
            field.Margin = new Padding(2, 1, 13, 1);
            field.RowStyles.Add(new RowStyle(SizeType.Absolute, 25));
            field.Controls.Add(TextLabel(caption, 10));
            input.Dock = DockStyle.Top;
            input.Margin = Padding.Empty;
            if (hint != null) field.RowStyles.Add(new RowStyle(SizeType.Absolute, 30));
            field.Controls.Add(input);
            if (hint != null) field.Controls.Add(hint);
            layout.Controls.Add(field, col, row);
        }

        private static Label TextLabel(string text, float size)
        {
            return new Label { Text = text, AutoSize = true, Font = new Font("Microsoft YaHei UI", size), ForeColor = Ink, Margin = new Padding(0, 1, 0, 3) };
        }

        private static FlowLayoutPanel Flow(FlowDirection direction = FlowDirection.LeftToRight)
        {
            return new FlowLayoutPanel { AutoSize = true, FlowDirection = direction, WrapContents = false, Margin = Padding.Empty, Padding = Padding.Empty };
        }

        private static CheckBox Check(string caption)
        {
            return new CheckBox { Text = caption, AutoSize = true, Margin = new Padding(0, 2, 6, 0) };
        }

        private static NumericUpDown Number(int minimum, int maximum)
        {
            return new NumericUpDown { Minimum = minimum, Maximum = maximum, TextAlign = HorizontalAlignment.Left };
        }

        private static ComboBox ChoiceMenu(object[] choices)
        {
            var combo = new ComboBox { DropDownStyle = ComboBoxStyle.DropDownList, IntegralHeight = true };
            combo.Items.AddRange(choices);
            return combo;
        }

        private static DataGridView Grid()
        {
            var grid = new DataGridView {
                Dock = DockStyle.Fill, AutoGenerateColumns = false, BackgroundColor = Color.White, BorderStyle = BorderStyle.None,
                RowHeadersVisible = false, AllowUserToAddRows = false, AllowUserToDeleteRows = false, AllowUserToResizeRows = false,
                AllowUserToOrderColumns = false, MultiSelect = false, GridColor = Line, ColumnHeadersHeight = 30,
                EnableHeadersVisualStyles = false, Margin = Padding.Empty
            };
            grid.RowTemplate.Height = 30;
            grid.ColumnHeadersDefaultCellStyle.BackColor = Pale;
            grid.ColumnHeadersDefaultCellStyle.ForeColor = Ink;
            grid.DefaultCellStyle.ForeColor = Ink;
            grid.DefaultCellStyle.SelectionBackColor = Green;
            grid.DefaultCellStyle.SelectionForeColor = Color.White;
            grid.AlternatingRowsDefaultCellStyle.BackColor = Color.FromArgb(248, 250, 247);
            return grid;
        }

        private static Button ActionButton(string text, Action action, bool primary = false)
        {
            var button = new Button {
                Text = text, AutoSize = true, Height = 32, MinimumSize = new Size(53, 32), FlatStyle = FlatStyle.Flat,
                BackColor = primary ? Green : Pale, ForeColor = primary ? Color.White : Ink,
                Padding = new Padding(6, 0, 6, 0), Margin = new Padding(0, 3, 5, 3)
            };
            button.FlatAppearance.BorderColor = Line;
            button.Click += delegate { action(); };
            return button;
        }

        private RouteRow CurrentRow { get { return route.CurrentRow == null ? null : route.CurrentRow.Tag as RouteRow; } }

        private void RebuildRoute(Level highlight, int native = 0)
        {
            filling = true;
            display.Clear();
            route.Rows.Clear();
            if (testLevel == null)
                foreach (var row in project.GetRoute()) AddRouteRow(row);
            else
                AddRouteRow(new RouteRow { Custom = testLevel, Code = "测试" });
            if (testLevel == null)
            {
                run.Clear();
                foreach (int chapter in new[] { 6, 7, 8, 9 })
                    for (int number = 1; number <= 5; number++)
                    {
                        string code = chapter + "-" + number;
                        var row = display.FirstOrDefault(r => r.Code == code && r.Custom != null);
                        if (row != null) run.Add(row);
                    }
                if (run.Count == 20) UpdateRun();
                else
                {
                    runLabel.Text = "前四章关卡不完整 · 暂停续测";
                    previous.Enabled = retry.Enabled = advance.Enabled = false;
                }
            }
            RefreshRewardStatuses();
            var index = display.FindIndex(row => highlight != null ? row.Custom == highlight : row.Native == native);
            route.CurrentCell = route.Rows[Math.Max(0, index)].Cells[0];
            filling = false;
            ShowSelection();
        }

        private void AddRouteRow(RouteRow item)
        {
            display.Add(item);
            string name = item.Custom == null ? Catalog.NativeDescription(item.Native) : item.Custom.Title;
            int row = route.Rows.Add(item.Code, name);
            route.Rows[row].Tag = item;
        }

        private void RefreshRewardStatuses()
        {
            var conflicts = project.GetRewardConflicts();
            foreach (DataGridViewRow row in route.Rows)
            {
                var level = ((RouteRow)row.Tag).Custom;
                string conflict;
                var cell = row.Cells[2];
                if (level != null && conflicts.TryGetValue(level, out conflict))
                {
                    cell.Value = "奖励冲突";
                    cell.ToolTipText = conflict;
                }
                else
                {
                    cell.Value = level == null ? "只读" : level.Locked ? "已锁定" : level == testLevel ? "测试" : level.IsModSlot ? "可编辑" : "自定义";
                    cell.ToolTipText = String.Empty;
                }
            }
        }

        private void LoadSeedChoices()
        {
            var earlier = project.GetEarlierPlantUnlocks(selected);
            seed.BeginUpdate();
            seed.Items.Clear();
            foreach (var choice in Catalog.Seeds)
                if (!earlier.ContainsKey(choice.Id)) seed.Items.Add(choice);
            seed.SelectedItem = Catalog.Seeds.First(choice => choice.Id == selected.Seed);
            seed.EndUpdate();
            UpdateSeedHint(earlier);
        }

        private void UpdateSeedHint(Dictionary<int, string> earlier)
        {
            string source;
            if (earlier.TryGetValue(selected.Seed, out source))
            {
                string plant = Catalog.Seeds.First(choice => choice.Id == selected.Seed).Label;
                seedHint.Text = plant + "已在 " + source + " 解锁";
                seedHint.ForeColor = Color.Firebrick;
            }
            else
            {
                seedHint.Text = "已排除 " + earlier.Count + " 张已解锁植物卡";
                seedHint.ForeColor = Green;
            }
        }

        private void ShowSelection(int wave = 0)
        {
            var row = CurrentRow;
            if (row == null) return;
            filling = true;
            selected = row.Custom;
            heading.Text = testLevel == null ? "关卡 " + row.Code : selected.Title;
            subtitle.Text = testLevel != null ? "独立测试关 / 使用试玩存档" : selected == null ? Catalog.NativeDescription(row.Native) + " / 内置关卡" : selected.IsModSlot ?
                "第七章 / 可修改配置" : selected.After == 0 ? "自定义关卡 / 冒险开头" : "自定义关卡 / 接在 " + Catalog.NativeCode(selected.After) + " 之后";
            detail.Visible = selected != null;
            lockedDetails.Visible = selected == null;
            if (selected == null)
            {
                referenceText.Text = nativeReference.Describe(row.Native);
                referenceText.SelectionStart = 0;
            }
            preview.Enabled = toggleLock.Enabled = selected != null;
            insertBefore.Enabled = insertAfter.Enabled = testLevel == null && project.Levels.Count < AdventureProject.LevelLimit;
            if (selected != null)
            {
                title.Text = selected.Title;
                scene.SelectedIndex = selected.Scene;
                LoadWeatherChoices();
                editTiles.Text = selected.Locked ? "查看开局格子" : "编辑开局格子";
                UpdateTileSummary();
                sun.Value = selected.Sun;
                drop.SelectedIndex = selected.Drop;
                LoadSeedChoices();
                flags.Value = selected.UseOriginalWaves ? 10 : selected.FlagInterval;
                graves.Checked = selected.Graves;
                loot.Checked = selected.Loot;
                minigames.Checked = (selected.ModeUnlocks & 1) != 0;
                puzzle.Checked = (selected.ModeUnlocks & 2) != 0;
                survival.Checked = (selected.ModeUnlocks & 4) != 0;
                originalWaves.Checked = selected.UseOriginalWaves;
                frozen.Checked = selected.Frozen;
                waveCount.Value = selected.UseOriginalWaves ? 20 : selected.Waves.Count;
                toggleLock.Text = selected.Locked ? "解除锁定" : "锁定配置";
                UpdateWaveLabels();
                if (!selected.UseOriginalWaves) waves.SelectedIndex = Math.Min(wave, selected.Waves.Count - 1);
            }
            var writable = selected != null && !selected.Locked;
            foreach (var field in new Control[] { title, scene, weather, sun, drop, seed, loot, minigames, puzzle, survival, originalWaves, frozen })
                field.Enabled = writable;
            originalWaves.Visible = selected != null && AdventureProject.HasOriginalWaves(selected.Id);
            frozen.Visible = selected != null && selected.Id == 52;
            var editableWaves = writable && !selected.UseOriginalWaves;
            foreach (var field in new Control[] { flags, waveCount, addSpawn, removeSpawn, duplicateWave })
                field.Enabled = editableWaves;
            graves.Enabled = writable && selected.Scene == 1 && selected.Weather != AdventureWeather.Undead;
            spawns.ReadOnly = !editableWaves;
            var canMove = testLevel == null && writable && !selected.IsModSlot;
            remove.Enabled = canMove;
            up.Enabled = canMove && route.CurrentRow.Index > 0;
            down.Enabled = canMove && route.CurrentRow.Index < display.Count - 1;
            BindWave();
            filling = false;
        }

        private void Edit(Action<Level> change, bool updateName = false)
        {
            if (filling || selected == null || selected.Locked) return;
            change(selected);
            if (updateName)
            {
                route.CurrentRow.Cells[1].Value = selected.Title;
                if (testLevel != null) heading.Text = selected.Title;
            }
            MarkDirty();
        }

        private void MarkDirty()
        {
            dirty = true;
            status.Text = "有未保存的更改";
        }

        private void UpdateTileSummary()
        {
            int count = selected.TileOverrideCount;
            tileSummary.Text = count == 0 ? "沿用场地默认" : count + " 格已设置";
        }

        private void LoadWeatherChoices()
        {
            bool wasFilling = filling;
            filling = true;
            var choices = Catalog.Weather.Where(choice =>
                (choice.Id != (int)AdventureWeather.SunRain || Catalog.IsDayScene(selected.Scene)) &&
                (choice.Id != (int)AdventureWeather.Undead || selected.Scene == 1) &&
                (choice.Id != (int)AdventureWeather.Fireworks || selected.Scene == 5)).ToArray();
            weather.Items.Clear();
            weather.Items.AddRange(choices);
            weather.SelectedItem = choices.FirstOrDefault(choice => choice.Id == (int)selected.Weather);
            filling = wasFilling;
        }

        private void EditStartingTiles()
        {
            if (selected == null) return;
            using (var dialog = new AdventureGridDialog(selected))
            {
                if (dialog.ShowDialog(this) != DialogResult.OK || selected.Locked ||
                    selected.Tiles.Cast<AdventureTileState>().SequenceEqual(dialog.Tiles.Cast<AdventureTileState>())) return;
                selected.Tiles = dialog.Tiles;
                UpdateTileSummary();
                MarkDirty();
                status.Text = "格子设置已应用，点击「保存配置」写入关卡文件。";
            }
        }

        private void ChangeScene()
        {
            if (filling || selected == null || selected.Locked) return;
            int newScene = scene.SelectedIndex;
            var incompatible = new List<Point>();
            for (int y = 0; y < Level.GridRows; y++)
                for (int x = 0; x < Level.GridColumns; x++)
                    if (!Level.CanSetTile(newScene, y, x, selected.Tiles[y, x])) incompatible.Add(new Point(x, y));
            if (incompatible.Count > 0 && MessageBox.Show(this, "切换场景会清除 " + incompatible.Count + " 个与新地形不兼容的格子设置。",
                "切换场景", MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK)
            {
                filling = true;
                scene.SelectedIndex = selected.Scene;
                filling = false;
                return;
            }

            bool clearSunRain = selected.Weather == AdventureWeather.SunRain && !Catalog.IsDayScene(newScene);
            bool clearFireworks = selected.Weather == AdventureWeather.Fireworks && newScene != 5;
            bool clearUndead = selected.Weather == AdventureWeather.Undead && newScene != 1;
            Edit(level => {
                level.Scene = newScene;
                if (newScene != 1) level.Graves = false;
                if (clearSunRain || clearUndead || clearFireworks) level.Weather = AdventureWeather.None;
                foreach (var position in incompatible) level.Tiles[position.Y, position.X] = AdventureTileState.Default;
            });
            graves.Enabled = newScene == 1 && selected.Weather != AdventureWeather.Undead;
            graves.Checked = selected.Graves;
            LoadWeatherChoices();
            UpdateTileSummary();
            if (clearSunRain || clearUndead || clearFireworks) status.Text = "新场景不支持原来的天气，已改为「无特殊天气」。";
        }

        private void UpdateWaveLabels()
        {
            if (selected == null) return;
            int position = waves.SelectedIndex;
            bool wasFilling = filling;
            filling = true;
            waves.BeginUpdate();
            waves.Items.Clear();
            for (int i = 0; !selected.UseOriginalWaves && i < selected.Waves.Count; i++)
            {
                bool flag = selected.FlagInterval > 0 && (i + 1) % selected.FlagInterval == 0;
                int stage = i - (selected.Waves.Count - 3);
                if (stage >= 0 && selected.HasDragonFinale)
                    waves.Items.Add(String.Format("{0:00}   {1}", i + 1, new[] { "逐色单龙", "随机双龙", "余龙合攻" }[stage]));
                else
                    waves.Items.Add(String.Format("{0:00}   {1} 只{2}", i + 1, selected.Waves[i].Sum(spawn => spawn.Count), flag ? "  ⚑" : ""));
            }
            if (position >= 0 && position < waves.Items.Count) waves.SelectedIndex = position;
            waves.EndUpdate();
            filling = wasFilling;
            UpdateWaveInfo();
        }

        private void UpdateWaveInfo()
        {
            if (selected != null && selected.UseOriginalWaves)
            {
                waveInfo.Text = "原关随机生成 · 20 波";
                waveInfo.ForeColor = Ink;
                return;
            }
            int index = waves.SelectedIndex;
            if (selected == null || index < 0 || index >= selected.Waves.Count) return;
            if (selected.HasDragonFinale && index >= selected.Waves.Count - 3)
            {
                waveInfo.Text = "首领阶段 · 按剩余耐久反复进攻";
                waveInfo.ForeColor = Ink;
                return;
            }
            int count = selected.Waves[index].Sum(spawn => spawn.Count);
            waveInfo.Text = String.Format("第 {0} 波    ·    {1} / 50 只", index + 1, count);
            waveInfo.ForeColor = count < 1 || count > 50 ? Color.Firebrick : Ink;
        }

        private void BindWave()
        {
            bool wasFilling = filling;
            filling = true;
            if (boundWave != null) boundWave.ListChanged -= WaveChanged;
            int index = waves.SelectedIndex;
            boundWave = selected == null || index < 0 || index >= selected.Waves.Count ? null : selected.Waves[index];
            spawns.DataSource = boundWave;
            if (boundWave != null) boundWave.ListChanged += WaveChanged;
            UpdateWaveInfo();
            filling = wasFilling;
        }

        private void WaveChanged(object sender, ListChangedEventArgs e)
        {
            if (filling) return;
            MarkDirty();
            UpdateWaveLabels();
        }

        private void ChangeWaveCount(int count)
        {
            if (selected.Locked || count == selected.Waves.Count || !spawns.EndEdit()) return;
            if (count < selected.Waves.Count && MessageBox.Show(this, "减少波数会清除末尾多出的波次。", "调整波数",
                MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK)
            {
                filling = true;
                waveCount.Value = selected.Waves.Count;
                filling = false;
                return;
            }
            int wave = Math.Max(0, waves.SelectedIndex);
            while (selected.Waves.Count < count) selected.Waves.Add(Level.NewWave());
            if (selected.Waves.Count > count) selected.Waves.RemoveRange(count, selected.Waves.Count - count);
            if (selected.FlagInterval > count) selected.FlagInterval = 0;
            MarkDirty();
            ShowSelection(wave);
        }

        private void DuplicateWave()
        {
            if (selected == null || selected.Locked || boundWave == null || !spawns.EndEdit()) return;
            if (selected.Waves.Count == AdventureProject.WaveLimit) { status.Text = "每关最多 100 波。"; return; }
            int index = waves.SelectedIndex + 1;
            var copy = new BindingList<Spawn>(boundWave.Select(spawn => new Spawn { Zombie = spawn.Zombie, Count = spawn.Count }).ToList());
            selected.Waves.Insert(index, copy);
            MarkDirty();
            ShowSelection(index);
        }

        private void Insert(int direction)
        {
            if (project.Levels.Count >= AdventureProject.LevelLimit || !spawns.EndEdit()) return;
            var row = CurrentRow;
            int anchor = direction == 0 ? AdventureProject.NativeCount : row.Native == 0 ? row.Custom.After : row.Native + (direction < 0 ? -1 : 0);
            var level = project.Create(anchor);
            int index = project.Levels.Count;
            if (direction != 0 && row.Native == 0)
                index = project.Levels.IndexOf(row.Custom) + (direction > 0 ? 1 : 0);
            else if (direction > 0)
            {
                int first = project.Levels.FindIndex(item => item.After == anchor);
                if (first >= 0) index = first;
            }
            project.Levels.Insert(index, level);
            MarkDirty();
            RebuildRoute(level);
            title.Focus();
            title.SelectAll();
        }

        private void MoveLevel(int direction)
        {
            if (selected == null || selected.IsModSlot || selected.Locked || !spawns.EndEdit()) return;
            int index = route.CurrentRow.Index + direction;
            if (index < 0 || index >= display.Count) return;
            var target = display[index];
            var level = selected;
            project.Levels.Remove(level);
            if (target.Native == 0)
            {
                level.After = target.Custom.After;
                project.Levels.Insert(project.Levels.IndexOf(target.Custom) + (direction > 0 ? 1 : 0), level);
            }
            else
            {
                level.After = target.Native + (direction < 0 ? -1 : 0);
                int first = project.Levels.FindIndex(item => item.After == level.After);
                project.Levels.Insert(direction > 0 && first >= 0 ? first : project.Levels.Count, level);
            }
            MarkDirty();
            RebuildRoute(level);
        }

        private void DeleteLevel()
        {
            if (selected == null || selected.IsModSlot || selected.Locked) return;
            if (MessageBox.Show(this, "删除「" + selected.Title + "」？", "删除关卡", MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return;
            int position = Math.Max(1, selected.After);
            project.Levels.Remove(selected);
            MarkDirty();
            RebuildRoute(null, position);
        }

        private void ToggleLock()
        {
            if (selected == null || !spawns.EndEdit()) return;
            var level = selected;
            level.Locked = !level.Locked;
            RefreshRewardStatuses();
            MarkDirty();
            ShowSelection(Math.Max(0, waves.SelectedIndex));
        }

        private bool Save(bool includeModDefaults = false)
        {
            if (!spawns.EndEdit()) return false;
            try
            {
                if (dirty || (includeModDefaults && !project.HasStoredModLevels) || !File.Exists(project.FilePath)) project.Save(testLevel == null);
                else project.ValidateRewardOrder();
                dirty = false;
                status.Text = testLevel == null ? String.Format("已保存 · {0} 个自定义关卡 · 游戏启动时读取", project.Levels.Count) : "测试关已保存";
                return true;
            }
            catch (Exception error)
            {
                MessageBox.Show(this, error.Message, "无法保存关卡", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return false;
            }
        }

        private void OpenDedicatedTest(string fileName, string title)
        {
            try
            {
                var previewProject = AdventureProject.Load(Path.Combine(root, "adventure-editor", fileName));
                using (var form = new AdventureEditorForm(root, previewProject, previewProject.Levels.Single()))
                    form.ShowDialog(this);
            }
            catch (Exception error)
            {
                MessageBox.Show(this, error.Message, "无法打开" + title, MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        private void Launch(bool test)
        {
            if ((test && selected == null) || !Save(test && selected.IsModSlot)) return;
            StartGame(test ? selected : null);
        }

        private void StartGame(Level level)
        {
            try
            {
                string executable = AdventureProject.GetGameExecutable(root);
                string gameFolder = Path.GetDirectoryName(executable);
                var info = new ProcessStartInfo { FileName = executable, WorkingDirectory = gameFolder, UseShellExecute = false };
                foreach (string key in new[] { "PVZ_EASTER_EGG_TEST", "PVZ_EASTER_EGG_ENDLESS", "PVZ_ADVENTURE_PREVIEW" })
                    info.EnvironmentVariables.Remove(key);
                info.EnvironmentVariables["PVZ_ADVENTURE_FILE"] = project.FilePath;
                if (level != null)
                {
                    info.EnvironmentVariables.Remove("PVZ_ZH_CAMPAIGN");
                    info.EnvironmentVariables["PVZ_ADVENTURE_PREVIEW"] = level.Id.ToString(CultureInfo.InvariantCulture);
                }
                using (Process process = Process.Start(info)) { }
                status.Text = level != null ? "已启动试玩 · 使用独立测试档 · 退出游戏后可重测或确认通过" : "已启动游戏 · 从主菜单进入冒险";
            }
            catch (Exception error)
            {
                MessageBox.Show(this, error.Message, "无法启动游戏", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            }
        }

        private void ConfirmClose(object sender, FormClosingEventArgs e)
        {
            if (!dirty) return;
            DialogResult answer = MessageBox.Show(this, testLevel == null ? "保存这次对冒险路线的更改？" : "保存这次对测试关的更改？",
                "未保存的更改", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
            e.Cancel = answer == DialogResult.Cancel || (answer == DialogResult.Yes && !Save());
        }

        [STAThread]
        public static int Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            string root = Path.GetFullPath(args.Length == 0 ? Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..") : args[0]);
            using (var singleton = new Mutex(false, "Local\\PVZAdventureEditor-" + root.ToUpperInvariant().GetHashCode()))
            {
                bool acquired;
                try { acquired = singleton.WaitOne(0); }
                catch (AbandonedMutexException) { acquired = true; }
                if (!acquired)
                {
                    MessageBox.Show("此项目的编辑器已经打开。", "冒险关卡编辑器");
                    return 1;
                }
                try
                {
                    var data = AdventureProject.Load(Path.Combine(root, "adventure-editor", "adventure-levels.tsv"));
                    Application.Run(new AdventureEditorForm(root, data));
                    return 0;
                }
                catch (Exception error)
                {
                    MessageBox.Show(error.Message, "无法打开关卡编辑器", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return 1;
                }
                finally { singleton.ReleaseMutex(); }
            }
        }
    }
}
