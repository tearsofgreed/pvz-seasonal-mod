using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace AdventureEditor
{
    internal sealed class NativeAdventureReference
    {
        private static readonly string[] ZombieKeys = (
            "NORMAL FLAG TRAFFIC_CONE POLEVAULTER PAIL NEWSPAPER DOOR FOOTBALL DANCER BACKUP_DANCER " +
            "DUCKY_TUBE SNORKEL ZAMBONI BOBSLED DOLPHIN_RIDER JACK_IN_THE_BOX BALLOON DIGGER POGO YETI " +
            "BUNGEE LADDER CATAPULT GARGANTUAR IMP BOSS").Split(' ');

        private readonly int[] waveCounts = new int[0];
        private readonly Dictionary<string, int[]> allowed = new Dictionary<string, int[]>();
        private readonly Dictionary<string, int> startingLevel = new Dictionary<string, int>();

        public NativeAdventureReference(string workspace)
        {
            try
            {
                var directory = new FileInfo(AdventureProject.GetGameExecutable(workspace)).Directory;
                for (int depth = 0; depth < 3 && directory != null; depth++) directory = directory.Parent;
                if (directory == null) return;
                string source = directory.FullName;
                string challenge = File.ReadAllText(Path.Combine(source, "Lawn", "Challenge.cpp"));
                string zombies = File.ReadAllText(Path.Combine(source, "Lawn", "Zombie.cpp"));
                var waveTable = Regex.Match(challenge, @"gZombieWaves\[NUM_LEVELS\]\s*=\s*\{[^\r\n]*\r?\n([^}]+)\}");
                waveCounts = Numbers(waveTable.Groups[1].Value);

                int tableStart = challenge.IndexOf("gZombieAllowedLevels[NUM_ZOMBIE_TYPES]", StringComparison.Ordinal);
                if (tableStart < 0) return;
                int tableEnd = challenge.IndexOf("};", tableStart, StringComparison.Ordinal);
                if (tableEnd < tableStart) return;
                string table = challenge.Substring(tableStart, tableEnd - tableStart);
                foreach (Match row in Regex.Matches(table, @"\{\s*ZOMBIE_(\w+)\s*,\s*\{([\s,01]+)\}"))
                    allowed[row.Groups[1].Value] = Numbers(row.Groups[2].Value);

                foreach (Match def in Regex.Matches(zombies, @"\{\s*ZOMBIE_(\w+)\s*,\s*REANIM_\w+\s*,\s*\d+\s*,\s*(\d+)\s*,\s*\d+\s*,\s*(\d+)\s*,\s*_S\("))
                    if (def.Groups[3].Value != "0") startingLevel[def.Groups[1].Value] = Int32.Parse(def.Groups[2].Value, CultureInfo.InvariantCulture);
            }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            catch (ArgumentException) { }
        }

        private static int[] Numbers(string text)
        {
            return Regex.Matches(text, @"\d+").Cast<Match>().Select(match => Int32.Parse(match.Value, CultureInfo.InvariantCulture)).ToArray();
        }

        public string Describe(int level)
        {
            int slot = (level - 1) % 10 + 1;
            int area = (level - 1) / 10;
            var text = new StringBuilder();
            string scene = level == 50 ? "屋顶 · 黑夜" : level == 40 ? "泳池 · 雷雨夜" : level == 35 ? "草坪 · 黑夜" : Catalog.Scenes[area];
            Field(text, "场景", scene + (level >= 11 && level <= 20 && level != 15 ? "，带墓碑" : ""));
            Field(text, "开局阳光", level == 1 ? "首轮 150，后续周目通常为 50" : level == 15 || level == 35 ? "0" : "50");
            Field(text, "玩法", Rule(level));
            Field(text, "通关掉落与解锁", FirstReward(level));
            if (slot != 9 && level != 50 && level != 35)
                Field(text, "后续周目掉落", "金币袋");
            Field(text, "常规战利品", level <= 10 ? "首轮关闭，后续周目开放" : "开放，由游戏按规则掉落");
            if (level == 22 || level == 36)
                Field(text, "局内解锁", level == 22 ? "首次流程中可拾取迷你游戏礼包" : "首次流程中可拾取解谜模式礼包");

            if (level == 50)
            {
                Field(text, "出怪规则", "首领按战斗阶段投放僵尸，胜利条件为击败首领。");
            }
            else if (level == 35)
            {
                Field(text, "出怪规则", "打破罐子时出现僵尸，按砸罐玩法结算。");
            }
            else
            {
                int count = level == 15 ? 8 : waveCounts.Length == AdventureProject.LockedCount ? waveCounts[level - 1] : 0;
                if (count > 0)
                {
                    int repeated = level == 15 || slot == 10 ? count : count < 10 ? 20 : count + 10;
                    Field(text, "波数", String.Format("首轮 {0} 波，后续周目 {1} 波", count, repeated));
                    Field(text, "旗帜", level == 1 ? "首轮无旗帜" : count < 10 ? "首轮最后一波为旗帜波" : "每 10 波一面旗");
                }
                Field(text, "候选僵尸", CandidateList(level));
                Field(text, "每波数量", "游戏按当前波次、周目和僵尸权重生成数量。旗帜波提高出怪预算，特殊玩法另有规则。");
            }
            return text.ToString();
        }

        private string CandidateList(int level)
        {
            if (allowed.Count == 0 || startingLevel.Count == 0) return "游戏源码尚未生成，完成构建后可查看候选种类。";
            var names = new List<string>();
            for (int id = 0; id < ZombieKeys.Length; id++)
            {
                string key = ZombieKeys[id];
                int[] entries;
                int start;
                if (key == "YETI" || !allowed.TryGetValue(key, out entries) || entries.Length < level || entries[level - 1] == 0 ||
                    !startingLevel.TryGetValue(key, out start) || level < start) continue;
                var zombie = Catalog.Zombies.FirstOrDefault(item => item.Id == id);
                if (zombie != null) names.Add(zombie.Label);
                else if (key == "BOBSLED") names.Add("雪橇小队");
            }
            if (level != 1 && level != 15) names.Add("旗帜僵尸（旗帜波）");
            if (level >= 21 && level <= 40) names.Add("鸭子救生圈僵尸（水路）");
            if (level == 40) names.Add("雪人僵尸（满足出现条件时）");
            return names.Count == 0 ? "由关卡玩法决定" : String.Join("、", names) + "。实际组合以游戏生成结果为准。";
        }

        private static string Rule(int level)
        {
            switch (level)
            {
                case 1: return "首轮单行教学";
                case 2:
                case 3: return "首轮三行草坪";
                case 5: return "坚果保龄球";
                case 15: return "锤僵尸";
                case 25: return "小僵尸 · 传送带";
                case 35: return "砸罐子";
                case 40: return "雷雨夜 · 传送带";
                case 45: return "蹦极突袭 · 传送带";
                case 50: return "首领战 · 传送带";
                default: return level % 10 == 0 ? "章节末关 · 传送带" : "常规冒险";
            }
        }

        private static string FirstReward(int level)
        {
            switch (level)
            {
                case 4: return "铲子";
                case 14: return "图鉴";
                case 24: return "车钥匙 · 开放商店";
                case 34: return "玉米卷 · 触发商店事件";
                case 44: return "浇水壶 · 开放禅境花园";
                case 50: return "银向日葵奖杯 · 完成冒险，后续周目掉落金币袋";
            }
            int seed = Catalog.NativePlantReward(level);
            return seed < 0 ? "僵尸纸条" : "植物卡 · " + Catalog.Seeds.First(choice => choice.Id == seed).Label;
        }

        private static void Field(StringBuilder result, string name, string value)
        {
            result.AppendLine(name).AppendLine(value).AppendLine();
        }
    }
}
