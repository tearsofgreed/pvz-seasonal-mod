using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;

namespace AdventureEditor
{
    internal enum AdventureTileState { Default, Clear, Frozen, Grave, Crater }
    internal enum AdventureWeather { None, Snow, SunRain, Haze, Undead, Wind, Fireworks }

    internal sealed class Choice
    {
        public int Id { get; private set; }
        public string Label { get; private set; }

        public Choice(int id, string label)
        {
            Id = id;
            Label = label;
        }

        public override string ToString() { return Label; }
    }

    internal static class Catalog
    {
        public static readonly string[] Scenes = {
            "草坪 · 白天", "草坪 · 黑夜", "泳池 · 白天", "泳池 · 夜雾", "屋顶 · 白天", "屋顶 · 黑夜"
        };

        public static readonly string[] Drops = {
            "无掉落 · 自动继续", "奖杯 · 含一颗钻石", "金币袋", "钻石袋", "解锁的植物卡"
        };

        public static readonly Choice[] Weather = Choices(0, "无特殊天气|雪天|太阳雨|雾霭|亡灵|大风|烟花").ToArray();

        public static bool IsDayScene(int scene) { return scene == 0 || scene == 2 || scene == 4; }

        public static readonly Choice[] Zombies = Choices(0,
            "普通僵尸|旗帜僵尸|路障僵尸|撑杆僵尸|铁桶僵尸|读报僵尸|铁栅门僵尸|橄榄球僵尸|舞王僵尸||" +
            "|潜水僵尸|造冰车|雪橇僵尸小队|海豚骑士僵尸|玩偶匣僵尸|气球僵尸|矿工僵尸|跳跳僵尸|雪人僵尸|" +
            "蹦极僵尸|扶梯僵尸|投石车僵尸|伽刚特尔|小鬼僵尸")
            .Concat(new[] { new Choice(32, "红眼伽刚特尔"), new Choice(100, "驯鹿僵尸"), new Choice(101, "抬花篷僵尸"), new Choice(102, "兔子僵尸"), new Choice(103, "小鸡僵尸"), new Choice(104, "卡特里娜夫人"), new Choice(105, "圣诞老人僵尸（雪橇）"), new Choice(106, "圣诞地精僵尸"), new Choice(107, "舞狮僵尸（三人）"), new Choice(108, "炮仗车僵尸"), new Choice(109, "舞龙僵尸（含龙珠旗手）"), new Choice(110, "龙珠旗手"), new Choice(111, "雪地摩托僵尸"), new Choice(112, "兔子洞穴领主"), new Choice(113, "亡灵乐手僵尸"), new Choice(114, "彩蛋划艇僵尸"), new Choice(115, "撑伞僵尸"), new Choice(116, "吸血鬼伯爵"), new Choice(117, "食尸鬼僵尸"), new Choice(118, "蝙蝠僵尸"), new Choice(119, "卷帘攻城机（五行）"), new Choice(120, "拉帆僵尸（一对）") }).ToArray();

        public static readonly Choice[] Seeds = new[] { new Choice(-1, "无植物解锁") }.Concat(Choices(0,
            "豌豆射手|向日葵|樱桃炸弹|坚果|土豆雷|寒冰射手|大嘴花|双发射手|小喷菇|阳光菇|大喷菇|墓碑吞噬者|" +
            "魅惑菇|胆小菇|寒冰菇|毁灭菇|睡莲|窝瓜|三线射手|缠绕海草|火爆辣椒|地刺|火炬树桩|高坚果|" +
            "海蘑菇|灯笼草|仙人掌|三叶草|裂荚射手|杨桃|南瓜头|磁力菇|卷心菜投手|花盆|玉米投手|咖啡豆|" +
            "大蒜|叶子保护伞|金盏花|西瓜投手|机枪射手|双子向日葵|忧郁菇|香蒲|冰西瓜|吸金磁|地刺王|玉米加农炮|模仿者"))
            .Concat(Choices(100, "彩蛋投手|万圣节南瓜灯|支架|苔藓|雪杉|圣诞树|槲寄生支架|阳光猪笼草|祈阳百合|日冕猪笼草|荆棘|丰阳百合|瞌睡豆|梦谣菇|绯红湿伞|梦灯芽|万寿菊|鬼火花|幽魂藻|爆竹|蜡烛魔芋|王莲|鬼火树|蒲公英|旋翼莴苣|棉花|黄金间碧竹|红掌|蜂兰|捕蝇草|捕兽草|巨魔芋|风车棕|菱角|蓼树|苍耳草")).ToArray();

        private static IEnumerable<Choice> Choices(int firstId, string names)
        {
            return names.Split('|').Select((name, index) => new Choice(firstId + index, name))
                .Where(choice => choice.Label.Length > 0);
        }

        public static string NativeCode(int level)
        {
            if (AdventureProject.IsModSlot(level)) return "7-" + (level - 50);
            return level == 0 ? "冒险开头" : String.Format("{0}-{1}", (level - 1) / 10 + 1, (level - 1) % 10 + 1);
        }

        public static string NativeDescription(int level)
        {
            if (level == 50) return "屋顶 · 首领战";
            if (AdventureProject.IsModSlot(level)) return "Mod 关卡 · 第七章";
            return Scenes[(level - 1) / 10];
        }

        public static int NativePlantReward(int level)
        {
            int slot = (level - 1) % 10 + 1;
            if (slot == 4 || slot == 9 || level == 50) return -1;
            int area = (level - 1) / 10;
            return area * 8 + slot - (slot == 10 ? 2 : slot >= 5 ? 1 : 0);
        }
    }

    internal sealed class Spawn
    {
        public int Zombie { get; set; }
        public int Count { get; set; }

        public Spawn() { Count = 1; }
    }

    internal sealed class Level
    {
        public const int GridColumns = 9;
        public const int GridRows = 6;
        public int Id, After, Scene, Sun = 50, Drop = 1, Seed = -1, ModeUnlocks, FlagInterval;
        public bool Graves, Loot, Locked;
        public bool UseOriginalWaves, Frozen;
        public AdventureWeather Weather;
        public string Title = "新关卡";
        public List<BindingList<Spawn>> Waves = new List<BindingList<Spawn>>();
        public AdventureTileState[,] Tiles = new AdventureTileState[GridRows, GridColumns];
        public bool IsModSlot { get { return AdventureProject.IsModSlot(Id); } }
        public int TileOverrideCount { get { return Tiles.Cast<AdventureTileState>().Count(tile => tile != AdventureTileState.Default); } }
        public bool HasDragonFinale
        {
            get
            {
                return Id == 6006 && Waves.Count >= 3 && Waves.Skip(Waves.Count - 3)
                    .All(w => w.Count == 1 && w[0].Zombie == 109 && w[0].Count == 1);
            }
        }

        public static int RowsForScene(int scene) { return scene == 2 || scene == 3 ? GridRows : GridRows - 1; }

        public static bool IsWater(int scene, int row) { return RowsForScene(scene) == GridRows && (row == 2 || row == 3); }

        public static bool CanSetTile(int scene, int row, int column, AdventureTileState state)
        {
            if (row < 0 || row >= GridRows || column < 0 || column >= GridColumns ||
                (int)state < (int)AdventureTileState.Default || (int)state > (int)AdventureTileState.Crater) return false;
            if (state == AdventureTileState.Default) return true;
            return row < RowsForScene(scene) && (!IsWater(scene, row) || state == AdventureTileState.Clear || state == AdventureTileState.Crater);
        }

        public static BindingList<Spawn> NewWave()
        {
            return new BindingList<Spawn> { new Spawn() };
        }
    }

    internal sealed class RouteRow
    {
        public int Native;
        public Level Custom;
        public string Code;
        public int PlantReward { get { return Custom == null ? Catalog.NativePlantReward(Native) : Custom.Seed; } }
    }

    internal sealed class AdventureProject
    {
        public const int NativeCount = 55;
        public const int LockedCount = 50;
        public const int LevelLimit = 256;
        public const int WaveLimit = 100;
        private const int FirstUndeadSlot = 7001;
        private const int LastUndeadSlot = 7005;
        private const int FirstEasterSlot = 8001;
        private const int LastEasterSlot = 8005;
        private const int FirstHalloweenSlot = 9001;
        private const int LastHalloweenSlot = 9005;
        private const int FirstRoofWindSlot = 10001;
        private const int LastRoofWindSlot = 10005;
        public readonly List<Level> Levels = new List<Level>();
        public readonly Dictionary<int, Level> ModLevels = new Dictionary<int, Level>();
        public readonly string FilePath;
        public bool HasStoredModLevels { get; private set; }
        private const string LegacyHeader = "PVZ-ADVENTURE 1";
        private const string BoardHeader = "PVZ-ADVENTURE 2";
        private static readonly Encoding Utf8 = new UTF8Encoding(false, true);
        private byte[] loadedBytes;

        private AdventureProject(string path) { FilePath = path; }

        public static bool IsModSlot(int id) { return id > LockedCount && id <= NativeCount; }
        public static bool HasOriginalWaves(int id) { return id == 51 || id == 52; }

        public static string GetGameExecutable(string workspace)
        {
            string patch = Path.Combine(workspace, "easter-egg-pult.patch");
            string hash;
            using (var algorithm = SHA256.Create())
            using (var stream = File.OpenRead(patch))
                hash = BitConverter.ToString(algorithm.ComputeHash(stream)).Replace("-", "").Substring(0, 12);
            string folder = Path.Combine(workspace, ".pvz-build", "mod-" + hash);
            var sources = Directory.Exists(folder) ? Directory.GetDirectories(folder, "Stable-Decompile-*") : new string[0];
            foreach (string source in sources)
            {
                string executable = Path.Combine(source, "build", "ReleaseGOTY_Win32", "bin", "EasterEggPult.exe");
                if (File.Exists(executable)) return executable;
            }
            throw new FileNotFoundException("当前补丁 " + hash + " 尚未构建，请先运行 Build-EasterEggPult.ps1 -Action Build。");
        }

        public IEnumerable<RouteRow> GetRoute()
        {
            var insertions = Levels.ToLookup(level => level.After);
            for (int anchor = 0; anchor <= NativeCount; anchor++)
            {
                if (anchor > 0)
                {
                    Level mod;
                    ModLevels.TryGetValue(anchor, out mod);
                    yield return new RouteRow { Native = anchor, Custom = mod, Code = Catalog.NativeCode(anchor) };
                }
                int order = 0;
                foreach (var level in insertions[anchor])
                {
                    string prefix = anchor == 0 ? "0" : Catalog.NativeCode(anchor);
                    order++;
                    string code = prefix + "+" + order;
                    if (level.Id >= 6002 && level.Id <= 6006)
                        code = "6-" + (level.Id - 6001);
                    else if (level.Id >= FirstUndeadSlot && level.Id <= LastUndeadSlot)
                        code = "8-" + (level.Id - FirstUndeadSlot + 1);
                    else if (level.Id >= FirstEasterSlot && level.Id <= LastEasterSlot)
                        code = "9-" + (level.Id - FirstEasterSlot + 1);
                    else if (level.Id >= FirstHalloweenSlot && level.Id <= LastHalloweenSlot)
                        code = "10-" + (level.Id - FirstHalloweenSlot + 1);
                    else if (level.Id >= FirstRoofWindSlot && level.Id <= LastRoofWindSlot)
                        code = "11-" + (level.Id - FirstRoofWindSlot + 1);
                    yield return new RouteRow { Custom = level, Code = code };
                }
            }
        }

        private static void RecordPlantUnlocks(RouteRow row, Dictionary<int, string> sources)
        {
            int reward = row.PlantReward;
            if (reward >= 0 && !sources.ContainsKey(reward)) sources.Add(reward, row.Code);

        }

        public Dictionary<int, string> GetEarlierPlantUnlocks(Level target)
        {
            var sources = new Dictionary<int, string> { { 0, "开局" }, { 128, "6-1 戴夫赠送" }, { 129, "随地刺开放" }, { 130, "随地刺开放" } };
            foreach (var row in GetRoute())
            {
                if (row.Custom == target) break;
                RecordPlantUnlocks(row, sources);
            }
            return sources;
        }

        public Dictionary<Level, string> GetRewardConflicts()
        {
            var conflicts = new Dictionary<Level, string>();
            var sources = new Dictionary<int, string> { { 0, "开局" }, { 128, "6-1 戴夫赠送" }, { 129, "随地刺开放" }, { 130, "随地刺开放" } };
            foreach (var row in GetRoute())
            {
                string source;
                if (row.Custom != null && sources.TryGetValue(row.PlantReward, out source))
                {
                    string plant = Catalog.Seeds.First(choice => choice.Id == row.PlantReward).Label;
                    conflicts.Add(row.Custom, String.Format("关卡 {0} 的奖励「{1}」已在 {2} 解锁，请更换这关的植物奖励。", row.Code, plant, source));
                }
                RecordPlantUnlocks(row, sources);
            }
            return conflicts;
        }

        public void ValidateRewardOrder()
        {
            var conflicts = GetRewardConflicts();
            if (conflicts.Count > 0) throw new InvalidDataException(conflicts.Values.First());
        }

        private static Level DefaultModLevel(int id)
        {
            int[] rewards = { 102, 103, 104, 106, 105 };
            int reward = rewards[id - LockedCount - 1];
            var level = new Level {
                Id = id, After = id, Title = Catalog.Seeds.First(seed => seed.Id == reward).Label, Sun = 50,
                Drop = 4, Seed = reward, Loot = true, Weather = AdventureWeather.Snow
            };
            for (int i = 0; i < 3; i++) level.Waves.Add(Level.NewWave());
            return level;
        }

        private void FillMissingModLevels()
        {
            for (int id = LockedCount + 1; id <= NativeCount; id++)
                if (!ModLevels.ContainsKey(id)) ModLevels.Add(id, DefaultModLevel(id));
        }

        public Level Create(int after)
        {
            var random = new Random(Guid.NewGuid().GetHashCode());
            var level = new Level { After = after };
            do { level.Id = random.Next(1000, 1000000000); } while (Levels.Any(other => other.Id == level.Id));
            for (int i = 0; i < 3; i++) level.Waves.Add(Level.NewWave());
            return level;
        }

        public static AdventureProject Load(string path)
        {
            var project = new AdventureProject(path);
            if (!File.Exists(path))
            {
                project.FillMissingModLevels();
                return project;
            }
            project.loadedBytes = File.ReadAllBytes(path);
            using (var reader = new StringReader(Utf8.GetString(project.loadedBytes)))
            {
                string header = reader.ReadLine();
                bool hasBoardSettings = header == BoardHeader;
                if (!hasBoardSettings && header != LegacyHeader) throw new InvalidDataException("关卡文件的版本或编码无法读取。");
                string line;
                while ((line = reader.ReadLine()) != null)
                {
                    bool mod = line.StartsWith("mod\t", StringComparison.Ordinal);
                    int fieldCount = mod ? 16 : 14;
                    string[] fields = line.Split(new[] { '\t' }, fieldCount);
                    if (fields.Length != fieldCount || (!mod && (fields[0] != "level" || project.Levels.Count == LevelLimit)))
                        throw new InvalidDataException("关卡记录格式错误。");
                    var level = new Level {
                        Id = Number(fields[1]), After = Number(fields[2]), Scene = Number(fields[3]), Sun = Number(fields[4]),
                        Drop = Number(fields[5]), Seed = Number(fields[6]), ModeUnlocks = Number(fields[7]), FlagInterval = Number(fields[9]),
                        Graves = Toggle(fields[10]), Loot = Toggle(fields[11]), Locked = Toggle(fields[12]), Title = fields[fieldCount - 1],
                        UseOriginalWaves = mod && Toggle(fields[13]), Frozen = mod && Toggle(fields[14])
                    };
                    if (mod != level.IsModSlot || (mod && project.ModLevels.ContainsKey(level.Id)))
                        throw new InvalidDataException("关卡编号无效或重复。");
                    int waveCount = Number(fields[8]);
                    if (waveCount < 1 || waveCount > WaveLimit) throw new InvalidDataException("波数超出可用范围。");
                    for (int wave = 0; wave < waveCount; wave++)
                    {
                        line = reader.ReadLine();
                        string[] parts = line == null ? new string[0] : line.Split('\t');
                        if (parts.Length < 3 || parts[0] != "wave" || Number(parts[1]) != parts.Length - 2 || parts.Length > 52)
                            throw new InvalidDataException("出怪记录不完整。");
                        var spawns = new BindingList<Spawn>();
                        foreach (string part in parts.Skip(2))
                        {
                            int zombie = Number(part);
                            Spawn last = spawns.LastOrDefault();
                            if (last != null && last.Zombie == zombie) last.Count++;
                            else spawns.Add(new Spawn { Zombie = zombie });
                        }
                        level.Waves.Add(spawns);
                    }
                    if (hasBoardSettings) ReadBoardSettings(reader, level);
                    if (mod) project.ModLevels.Add(level.Id, level);
                    else project.Levels.Add(level);
                }
            }
            project.HasStoredModLevels = project.ModLevels.Count == NativeCount - LockedCount;
            project.FillMissingModLevels();
            project.Validate();
            return project;
        }

        private static void ReadBoardSettings(StringReader reader, Level level)
        {
            string[] board = (reader.ReadLine() ?? String.Empty).Split('\t');
            if (board.Length != 3 || board[0] != "board") throw new InvalidDataException("天气与开局格子记录格式错误。");
            int weather = Number(board[1]);
            if (weather < (int)AdventureWeather.None || weather > (int)AdventureWeather.Fireworks)
                throw new InvalidDataException("未知的天气设置。");
            level.Weather = (AdventureWeather)weather;
            int count = Number(board[2]);
            if (count < 0 || count > Level.GridColumns * Level.RowsForScene(level.Scene))
                throw new InvalidDataException("开局格子数量超出场地范围。");
            for (int i = 0; i < count; i++)
            {
                string[] tile = (reader.ReadLine() ?? String.Empty).Split('\t');
                if (tile.Length != 4 || tile[0] != "tile") throw new InvalidDataException("开局格子坐标格式错误。");
                int x = Number(tile[1]);
                int y = Number(tile[2]);
                int code = Number(tile[3]);
                var state = (AdventureTileState)code;
                if (code < (int)AdventureTileState.Clear || code > (int)AdventureTileState.Crater ||
                    !Level.CanSetTile(level.Scene, y, x, state) || level.Tiles[y, x] != AdventureTileState.Default)
                    throw new InvalidDataException("开局格子坐标无效、地形不匹配或有重复记录。");
                level.Tiles[y, x] = state;
            }
        }

        private static int Number(string value)
        {
            int number;
            if (!Int32.TryParse(value, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out number))
                throw new InvalidDataException("关卡文件中的数字格式错误。");
            return number;
        }

        private static bool Toggle(string value)
        {
            if (value != "0" && value != "1") throw new InvalidDataException("关卡文件中的开关格式错误。");
            return value == "1";
        }

        private void Validate()
        {
            if (Levels.Count > LevelLimit || Levels.Select(level => level.Id).Distinct().Count() != Levels.Count)
                throw new InvalidDataException("自定义关卡过多或内部编号重复。");

            foreach (var level in ModLevels.Values.Concat(Levels))
            {
                string title = level.Title.Trim();
                if (title.Length == 0 || title.Length > 60 || title.Any(Char.IsControl))
                    throw new InvalidDataException("关卡名称需要 1 至 60 个字符，且不能包含制表符或换行。");
                if ((level.IsModSlot ? level.After != level.Id : level.Id < 1000 || level.Id > 999999999) ||
                    (level.Frozen && level.Id != 52) || (level.UseOriginalWaves && !HasOriginalWaves(level.Id)) ||
                    level.After < 0 || level.After > NativeCount ||
                    level.Scene < 0 || level.Scene >= Catalog.Scenes.Length || level.Sun < 0 || level.Sun > 9990 ||
                    level.Drop < 0 || level.Drop >= Catalog.Drops.Length || !Catalog.Seeds.Any(seed => seed.Id == level.Seed) ||
                    level.ModeUnlocks < 0 || level.ModeUnlocks > 7 || (level.Graves && level.Scene != 1))
                    throw new InvalidDataException(title + " 的关卡选项无效。");
                if (level.Weather == AdventureWeather.Fireworks && level.Scene != 5)
                    throw new InvalidDataException(title + " 的烟花天气需要夜晚屋顶。");
                if (level.Weather == AdventureWeather.SunRain && !Catalog.IsDayScene(level.Scene))
                    throw new InvalidDataException(title + " 的太阳雨需要白天场景。");
                if (level.Weather == AdventureWeather.Undead)
                {
                    if (level.Scene != 1)
                        throw new InvalidDataException(title + " 的亡灵天气需要夜晚草坪。");
                    const int graveCount = 5;
                    int placed = 0, slots = 0;
                    for (int row = 0; row < Level.GridRows - 1; row++)
                        for (int col = 0; col < Level.GridColumns; col++)
                        {
                            var tile = level.Tiles[row, col];
                            if (tile == AdventureTileState.Grave) placed++;
                            if (tile == AdventureTileState.Default || tile == AdventureTileState.Grave) slots++;
                        }
                    if (placed > graveCount || slots < graveCount)
                        throw new InvalidDataException(title + " 的亡灵天气开局有 5 座墓碑。手动墓碑不可超过 5 座，且需有足够的默认草坪补到 5 座。");
                }
                if (level.Drop == 4 && level.Seed == -1)
                    throw new InvalidDataException(title + " 选择了掉落植物卡，请指定要解锁的植物。");
                for (int row = 0; row < Level.GridRows; row++)
                    for (int col = 0; col < Level.GridColumns; col++)
                        if (!Level.CanSetTile(level.Scene, row, col, level.Tiles[row, col]))
                            throw new InvalidDataException(title + " 有开局格子与当前场景不匹配。");
                if (level.Waves.Count < 1 || level.Waves.Count > WaveLimit ||
                    (level.FlagInterval != 0 && (level.FlagInterval < Math.Min(10, level.Waves.Count) || level.FlagInterval > level.Waves.Count)))
                    throw new InvalidDataException(title + " 的旗帜间隔须为 0，或介于 10 与总波数之间。少于 10 波的关卡可在末波设旗。");

                int machines = level.Waves.SelectMany(w => w).Where(s => s.Zombie == 119).Sum(s => s.Count);
                if (machines > 0 && (machines > 1 || level.Scene != 4 || level.Weather != AdventureWeather.Wind || level.UseOriginalWaves))
                    throw new InvalidDataException(title + " 的卷帘攻城机只适用于白天大风屋顶的自定义波次，每关最多 1 台。");
                if (level.Id == 6006 && level.Waves.Any(w => w.Any(s => s.Zombie == 109)) &&
                    (!level.HasDragonFinale || level.Waves.Take(level.Waves.Count - 3).Any(w => w.Any(s => s.Zombie == 109))))
                    throw new InvalidDataException("6-5 的舞龙首领需要在末三波各单独放 1 队舞龙。前面的普通波次请勿放入舞龙。");
                for (int index = 0; index < level.Waves.Count; index++)
                {
                    var wave = level.Waves[index];
                    string where = String.Format("{0} · 第 {1} 波", title, index + 1);
                    if (wave.Count == 0 || wave.Any(spawn => spawn.Count < 1 || spawn.Count > 50) || wave.Sum(spawn => spawn.Count) > 50)
                        throw new InvalidDataException(where + " 需要安排 1 至 50 只僵尸。");
                    if (wave.Any(spawn => !Catalog.Zombies.Any(zombie => zombie.Id == spawn.Zombie)))
                        throw new InvalidDataException(where + " 包含不可直接投放的僵尸。");
                    if ((level.Scene == 2 || level.Scene == 3) && wave.Any(spawn => spawn.Zombie == 120))
                        throw new InvalidDataException(where + " 的拉帆僵尸需要在五行陆地上隔一行成对出场，请选择草坪或屋顶。");
                    if (level.Scene != 2 && level.Scene != 3 && wave.Any(spawn => spawn.Zombie == 11 || spawn.Zombie == 14 || spawn.Zombie == 114))
                        throw new InvalidDataException(where + " 的潜水僵尸与海豚骑士需要泳池或夜雾场地。");
                }
            }
        }

        public void Save(bool includeModLevels = true)
        {
            Validate();
            ValidateRewardOrder();
            var levels = new List<Level>();
            if (includeModLevels) levels.AddRange(ModLevels.Values.OrderBy(item => item.Id));
            levels.AddRange(Levels.OrderBy(item => item.After));
            bool hasBoardSettings = levels.Any(level => level.Weather != AdventureWeather.None || level.TileOverrideCount > 0);
            var text = new StringBuilder((hasBoardSettings ? BoardHeader : LegacyHeader) + "\n");
            foreach (var level in levels)
            {
                int[] fields = { level.Id, level.After, level.Scene, level.Sun, level.Drop, level.Seed, level.ModeUnlocks,
                    level.Waves.Count, level.FlagInterval, level.Graves ? 1 : 0, level.Loot ? 1 : 0, level.Locked ? 1 : 0 };
                text.Append(level.IsModSlot ? "mod\t" : "level\t")
                    .Append(String.Join("\t", fields.Select(value => value.ToString(CultureInfo.InvariantCulture))));
                if (level.IsModSlot) text.Append('\t').Append(level.UseOriginalWaves ? '1' : '0').Append('\t').Append(level.Frozen ? '1' : '0');
                text.Append('\t').Append(level.Title.Trim()).Append('\n');
                foreach (var wave in level.Waves)
                {
                    text.Append("wave\t").Append(wave.Sum(spawn => spawn.Count));
                    foreach (var spawn in wave)
                        for (int index = 0; index < spawn.Count; index++) text.Append('\t').Append(spawn.Zombie);
                    text.Append('\n');
                }
                if (hasBoardSettings)
                {
                    text.Append("board\t").Append((int)level.Weather).Append('\t').Append(level.TileOverrideCount).Append('\n');
                    for (int row = 0; row < Level.GridRows; row++)
                        for (int col = 0; col < Level.GridColumns; col++)
                            if (level.Tiles[row, col] != AdventureTileState.Default)
                                text.Append("tile\t").Append(col).Append('\t').Append(row).Append('\t').Append((int)level.Tiles[row, col]).Append('\n');
                }
            }

            if (File.Exists(FilePath) ? loadedBytes == null || !File.ReadAllBytes(FilePath).SequenceEqual(loadedBytes) : loadedBytes != null)
                throw new IOException("关卡文件已被其他窗口改动。请重新打开编辑器后再编辑。");

            byte[] bytes = Utf8.GetBytes(text.ToString());
            string temp = FilePath + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllBytes(temp, bytes);
                if (loadedBytes != null) File.Replace(temp, FilePath, FilePath + ".bak");
                else File.Move(temp, FilePath);
                loadedBytes = bytes;
                HasStoredModLevels = includeModLevels;
            }
            finally
            {
                if (File.Exists(temp)) File.Delete(temp);
            }
        }
    }
}
