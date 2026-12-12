using System;
using System.Drawing;
using System.Windows.Forms;

namespace AdventureEditor
{
    internal sealed class AdventureGridDialog : Form
    {
        private static readonly Color Ink = Color.FromArgb(25, 48, 40);
        private static readonly Color Green = Color.FromArgb(31, 99, 72);
        private readonly int scene;
        private readonly bool readOnly;
        private readonly Button[,] cells = new Button[Level.GridRows, Level.GridColumns];
        private readonly Label status = new Label { AutoSize = true, Margin = new Padding(0, 8, 0, 0) };
        private AdventureTileState brush = AdventureTileState.Frozen;

        public AdventureTileState[,] Tiles { get; private set; }

        public AdventureGridDialog(Level level)
        {
            scene = level.Scene;
            readOnly = level.Locked;
            Tiles = (AdventureTileState[,])level.Tiles.Clone();
            Text = (readOnly ? "查看开局格子 · " : "编辑开局格子 · ") + level.Title;
            Font = new Font("Microsoft YaHei UI", 10F);
            ForeColor = Ink;
            BackColor = Color.FromArgb(239, 245, 239);
            AutoScaleMode = AutoScaleMode.Dpi;
            StartPosition = FormStartPosition.CenterParent;
            Size = new Size(840, 550);
            MinimumSize = new Size(730, 490);
            ShowInTaskbar = false;
            MinimizeBox = false;

            var root = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 1, RowCount = 3, Padding = new Padding(16) };
            root.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            root.RowStyles.Add(new RowStyle(SizeType.Absolute, 45));
            root.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            root.RowStyles.Add(new RowStyle(SizeType.Absolute, 49));
            Controls.Add(root);
            root.Controls.Add(new Label {
                Text = Catalog.Scenes[scene] + "  ·  " + Level.RowsForScene(scene) + " 行 × " + Level.GridColumns + " 列",
                AutoSize = true, Font = new Font(Font.FontFamily, 15F)
            }, 0, 0);

            var content = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 2, RowCount = 1, Margin = Padding.Empty };
            content.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            content.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 180));
            root.Controls.Add(content, 0, 1);
            var grid = CreateGrid();
            content.Controls.Add(grid, 0, 0);

            var palette = new FlowLayoutPanel {
                Dock = DockStyle.Fill, FlowDirection = FlowDirection.TopDown, WrapContents = false, Padding = new Padding(11, 9, 0, 0)
            };
            content.Controls.Add(palette, 1, 0);
            palette.Controls.Add(new Label { Text = readOnly ? "格子图例" : "选择要放置的状态", AutoSize = true, Margin = new Padding(0, 0, 0, 8) });
            foreach (AdventureTileState state in Enum.GetValues(typeof(AdventureTileState)))
            {
                var option = new RadioButton {
                    Text = TileName(state), AutoSize = false, Size = new Size(153, 31),
                    BackColor = TileColor(state, false), Checked = !readOnly && state == brush,
                    Enabled = !readOnly, Margin = new Padding(0, 0, 0, 5)
                };
                option.CheckedChanged += delegate { if (option.Checked) brush = state; };
                palette.Controls.Add(option);
            }
            if (!readOnly)
            {
                var allClear = Command("全部设为空地", DialogResult.None);
                allClear.Click += delegate { Fill(AdventureTileState.Clear); };
                var reset = Command("全部恢复默认", DialogResult.None);
                reset.Click += delegate { Fill(AdventureTileState.Default); };
                palette.Controls.AddRange(new Control[] { allClear, reset });
            }

            var footer = new TableLayoutPanel { Dock = DockStyle.Fill, ColumnCount = 2, RowCount = 1 };
            footer.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            footer.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
            var actions = new FlowLayoutPanel {
                Dock = DockStyle.Fill, AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink,
                WrapContents = false, FlowDirection = FlowDirection.RightToLeft, Margin = Padding.Empty
            };
            var cancel = Command(readOnly ? "关闭" : "取消", DialogResult.Cancel);
            actions.Controls.Add(cancel);
            CancelButton = cancel;
            if (!readOnly)
            {
                var apply = Command("应用格子设置", DialogResult.OK);
                apply.BackColor = Green;
                apply.ForeColor = Color.White;
                actions.Controls.Add(apply);
                AcceptButton = apply;
            }
            footer.Controls.Add(status, 0, 0);
            footer.Controls.Add(actions, 1, 0);
            root.Controls.Add(footer, 0, 2);
            status.Text = readOnly ? "此关卡已锁定，可查看开局布局。" : "点击格子设置状态，右键恢复默认。";
        }

        private TableLayoutPanel CreateGrid()
        {
            int rows = Level.RowsForScene(scene);
            var grid = new TableLayoutPanel {
                Dock = DockStyle.Fill, ColumnCount = Level.GridColumns + 1, RowCount = rows + 1, Margin = Padding.Empty
            };
            grid.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 30));
            grid.RowStyles.Add(new RowStyle(SizeType.Absolute, 30));
            for (int x = 0; x < Level.GridColumns; x++)
            {
                grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 1));
                grid.Controls.Add(Coordinate(x + 1), x + 1, 0);
            }
            for (int y = 0; y < rows; y++)
            {
                grid.RowStyles.Add(new RowStyle(SizeType.Percent, 1));
                grid.Controls.Add(Coordinate(y + 1), 0, y + 1);
                for (int x = 0; x < Level.GridColumns; x++)
                {
                    int column = x;
                    int row = y;
                    var cell = new Button {
                        Dock = DockStyle.Fill, FlatStyle = FlatStyle.Flat, Margin = new Padding(2),
                        TabStop = !readOnly, AccessibleName = String.Format("第 {0} 行第 {1} 列", y + 1, x + 1)
                    };
                    cell.FlatAppearance.BorderColor = Color.FromArgb(174, 200, 181);
                    cell.UseVisualStyleBackColor = false;
                    if (!readOnly)
                    {
                        cell.Click += delegate { PaintTile(row, column, brush); };
                        cell.MouseUp += delegate(object sender, MouseEventArgs e) {
                            if (e.Button == MouseButtons.Right) PaintTile(row, column, AdventureTileState.Default);
                        };
                    }
                    cells[y, x] = cell;
                    RefreshTile(y, x);
                    grid.Controls.Add(cell, x + 1, y + 1);
                }
            }
            return grid;
        }

        private static Label Coordinate(int number)
        {
            return new Label { Text = number.ToString(), Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleCenter };
        }

        private static Button Command(string caption, DialogResult result)
        {
            return new Button { Text = caption, AutoSize = true, Height = 32, DialogResult = result };
        }

        private void PaintTile(int row, int column, AdventureTileState state)
        {
            if (!Level.CanSetTile(scene, row, column, state))
            {
                status.ForeColor = Color.Firebrick;
                status.Text = "水格可以使用空地或弹坑。";
                return;
            }
            Tiles[row, column] = state;
            RefreshTile(row, column);
            status.ForeColor = Ink;
            status.Text = String.Format("第 {0} 行第 {1} 列 · {2}", row + 1, column + 1, TileName(state));
        }

        private void Fill(AdventureTileState state)
        {
            for (int y = 0; y < Level.RowsForScene(scene); y++)
                for (int x = 0; x < Level.GridColumns; x++)
                {
                    Tiles[y, x] = state;
                    RefreshTile(y, x);
                }
            status.ForeColor = Ink;
            status.Text = "全场 · " + TileName(state);
        }

        private void RefreshTile(int row, int column)
        {
            var cell = cells[row, column];
            var state = Tiles[row, column];
            bool water = Level.IsWater(scene, row);
            cell.Text = state == AdventureTileState.Default && water ? "水域" : TileName(state);
            cell.BackColor = TileColor(state, water);
            cell.AccessibleDescription = cell.Text;
        }

        private static string TileName(AdventureTileState state)
        {
            switch (state)
            {
                case AdventureTileState.Clear: return "空地";
                case AdventureTileState.Frozen: return "冻结";
                case AdventureTileState.Grave: return "墓碑";
                case AdventureTileState.Crater: return "弹坑";
                default: return "默认";
            }
        }

        private static Color TileColor(AdventureTileState state, bool water)
        {
            switch (state)
            {
                case AdventureTileState.Frozen: return Color.FromArgb(192, 230, 248);
                case AdventureTileState.Grave: return Color.FromArgb(220, 216, 230);
                case AdventureTileState.Crater: return Color.FromArgb(233, 204, 177);
                case AdventureTileState.Clear: return water ? Color.FromArgb(193, 226, 227) : Color.FromArgb(183, 213, 152);
                default: return water ? Color.FromArgb(219, 240, 241) : Color.FromArgb(223, 236, 212);
            }
        }
    }
}
