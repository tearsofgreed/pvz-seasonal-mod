using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class DreamsongMoongrains
{
    const int Rate = 44100;
    const uint FloatSamples = 0x100;
    const uint DecodeMusic = 0x200000;
    const uint MusicRamp = 0x200;
    const uint MusicPositionReset = 0x400000;
    const uint MusicOrder = 1;
    const uint StreamEnd = 0x80000000;
    const string NightMusic = "sounds/mainmusic.mo3";
    static readonly int[] SamplePitches = { 72, 74, 76, 77, 79, 81, 83 };
    static readonly string[] SampleNames = { "do", "re", "mi", "fa", "sol", "la", "si" };
    static readonly Chime[] Score = {
        new Chime(48, 32, 81, .69), new Chime(48, 40, 76, .47),
        new Chime(48, 48, 77, .58), new Chime(48, 56, 72, .53),
        new Chime(49, 0, 76, .57), new Chime(49, 8, 81, .66),
        new Chime(49, 24, 80, .55), new Chime(49, 32, 81, .69),
        new Chime(49, 40, 76, .46), new Chime(49, 56, 76, .49),
        new Chime(50, 0, 84, .62), new Chime(50, 16, 83, .61),
        new Chime(50, 24, 76, .49), new Chime(50, 32, 81, .66),
        new Chime(50, 40, 76, .49), new Chime(50, 48, 77, .60),
        new Chime(50, 56, 72, .55),
        new Chime(51, 0, 76, .58), new Chime(51, 16, 80, .52),
        new Chime(51, 32, 81, .68), new Chime(51, 48, 81, .45, .70)
    };

    struct Chime
    {
        public readonly int Position;
        public readonly int Pitch;
        public readonly double Volume;
        public readonly double Hold;

        public Chime(int order, int row, int pitch, double volume, double hold = .24)
        {
            Position = order * 64 + row;
            Pitch = pitch;
            Volume = volume;
            Hold = hold;
        }
    }

    [DllImport("kernel32.dll", EntryPoint = "LoadLibraryW", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern IntPtr LoadLibrary(string path);
    [DllImport("bass.dll")] static extern bool BASS_Init(int device, uint frequency, uint flags, IntPtr window, IntPtr clsid);
    [DllImport("bass.dll")] static extern bool BASS_Free();
    [DllImport("bass.dll")] static extern int BASS_ErrorGetCode();
    [DllImport("bass.dll")] static extern uint BASS_MusicLoad(uint fileType, IntPtr file, ulong offset, uint length, uint flags, uint rate);
    [DllImport("bass.dll")] static extern bool BASS_ChannelSetPosition(uint handle, ulong position, uint mode);
    [DllImport("bass.dll")] static extern ulong BASS_ChannelGetPosition(uint handle, uint mode);
    [DllImport("bass.dll")] static extern uint BASS_ChannelGetData(uint handle, [Out] float[] data, uint length);
    [DllImport("bass.dll")] static extern uint BASS_StreamCreate(uint rate, uint channels, uint flags, IntPtr procedure, IntPtr user);
    [DllImport("bass.dll")] static extern uint BASS_StreamPutData(uint handle, float[] data, uint length);
    [DllImport("bass.dll")] static extern bool BASS_ChannelPlay(uint handle, bool restart);
    [DllImport("bass.dll")] static extern uint BASS_ChannelIsActive(uint handle);

    static InvalidOperationException BassError(string step)
    {
        return new InvalidOperationException(step + " (BASS error " + BASS_ErrorGetCode() + ").");
    }

    static byte[] ReadArchiveBytes(BinaryReader archive, int size)
    {
        byte[] bytes = archive.ReadBytes(size);
        if (bytes.Length != size)
            throw new EndOfStreamException("The installed PVZ archive ended early.");
        for (int i = 0; i < bytes.Length; ++i)
            bytes[i] ^= 0xf7;
        return bytes;
    }

    static byte[] ReadNightMusic(string gameFolder)
    {
        using (var archive = new BinaryReader(File.OpenRead(Path.Combine(gameFolder, "main.pak"))))
        {
            byte[] header = ReadArchiveBytes(archive, 8);
            if (BitConverter.ToUInt32(header, 0) != 0xbac04ac0 || BitConverter.ToInt32(header, 4) != 0)
                throw new InvalidDataException("The installed game does not have a supported main.pak.");
            long offset = 0, musicOffset = -1;
            int size = 0;
            while ((ReadArchiveBytes(archive, 1)[0] & 0x80) == 0)
            {
                int nameSize = ReadArchiveBytes(archive, 1)[0];
                string name = Encoding.ASCII.GetString(ReadArchiveBytes(archive, nameSize)).Replace(Path.DirectorySeparatorChar, '/');
                int entrySize = BitConverter.ToInt32(ReadArchiveBytes(archive, 4), 0);
                if (entrySize < 0 || entrySize > archive.BaseStream.Length)
                    throw new InvalidDataException("The game archive contains an invalid entry size.");
                ReadArchiveBytes(archive, 8);
                if (string.Equals(name, NightMusic, StringComparison.OrdinalIgnoreCase))
                {
                    musicOffset = offset;
                    size = entrySize;
                }
                offset += entrySize;
            }
            if (musicOffset < 0 || size == 0 || archive.BaseStream.Position + musicOffset + size > archive.BaseStream.Length)
                throw new InvalidDataException("The game's original music module could not be read.");
            archive.BaseStream.Position += musicOffset;
            return ReadArchiveBytes(archive, size);
        }
    }

    static double Frequency(int midi)
    {
        return 440 * Math.Pow(2.0, (midi - 69.0) / 12);
    }

    static int TrackerPosition(uint music)
    {
        ulong position = BASS_ChannelGetPosition(music, MusicOrder);
        if (position == ulong.MaxValue)
            throw BassError("Could not read the game's music position");
        return (int)(position & 0xFFFF) * 64 + (int)((position >> 16) & 0xFFFF);
    }

    static double Ramp(double value)
    {
        double x = Math.Max(0, Math.Min(1, value));
        return x * x * (3 - 2 * x);
    }

    static short[][] ReadChimes(string folder)
    {
        var result = new short[SampleNames.Length][];
        for (int i = 0; i < SampleNames.Length; ++i)
        {
            string path = Path.Combine(folder, SampleNames[i] + ".wav");
            byte[] wave = File.ReadAllBytes(path);
            if (wave.Length < 44 || Encoding.ASCII.GetString(wave, 0, 4) != "RIFF" ||
                Encoding.ASCII.GetString(wave, 36, 4) != "data" || BitConverter.ToInt16(wave, 20) != 1 ||
                BitConverter.ToInt16(wave, 22) != 2 || BitConverter.ToInt16(wave, 34) != 16 ||
                BitConverter.ToInt32(wave, 24) != Rate || BitConverter.ToInt32(wave, 40) != wave.Length - 44)
                throw new InvalidDataException("Expected a 44.1 kHz stereo chime: " + path);
            result[i] = new short[(wave.Length - 44) / 2];
            Buffer.BlockCopy(wave, 44, result[i], 0, wave.Length - 44);
        }
        return result;
    }

    static void MixChime(float[] layer, short[][] samples, Chime chime, int firstFrame)
    {
        int choice = 0;
        for (int i = 1; i < SamplePitches.Length; ++i)
            if (Math.Abs(SamplePitches[i] - chime.Pitch) <= Math.Abs(SamplePitches[choice] - chime.Pitch))
                choice = i;
        short[] pcm = samples[choice];
        double rate = Frequency(chime.Pitch) / Frequency(SamplePitches[choice]);
        for (int i = 0; i + firstFrame < layer.Length / 2; ++i)
        {
            double position = i * rate;
            int frame = (int)position;
            if (frame + 1 >= pcm.Length / 2)
                break;
            double fraction = position - frame;
            double level = chime.Volume * Math.Exp(-Math.Max(0, i / (double)Rate - chime.Hold) / .31) / 32768.0;
            for (int side = 0; side < 2; ++side)
            {
                int src = frame * 2 + side;
                layer[(firstFrame + i) * 2 + side] += (float)((pcm[src] + (pcm[src + 2] - pcm[src]) * fraction) * level);
            }
        }
    }

    static void MixAndCheck(float[] backing, float[] layer)
    {
        double bedSquares = 0, chimeSquares = 0, peak = 0;
        int mixedSamples = 0;
        for (int i = 0; i < backing.Length; ++i)
        {
            double time = (i / 2) / (double)Rate;
            double end = ((backing.Length - i) / 2) / (double)Rate;
            double fade = Ramp(time / .025) * Ramp(end / .92);
            double bed = backing[i] * 1.05;
            double chime = layer[i] * .44;
            if (time >= 2.0 && time < 15.5)
            {
                bedSquares += bed * bed;
                chimeSquares += chime * chime;
                ++mixedSamples;
            }
            backing[i] = (float)((bed + chime) * fade);
            peak = Math.Max(peak, Math.Abs(backing[i]));
        }
        if (peak > .96 || bedSquares / mixedSamples < .00001 || chimeSquares / mixedSamples < .00001)
            throw new InvalidOperationException("The music audition did not have two usable layers at a safe level.");
        double master = Math.Min(2.85, .76 / peak);
        for (int i = 0; i < backing.Length; ++i)
            backing[i] *= (float)master;
        Console.WriteLine("{0:F1}s | {1} synced chimes | source RMS {2:F3} | chime RMS {3:F3} | peak {4:F3}",
            backing.Length / (2.0 * Rate), Score.Length, master * Math.Sqrt(bedSquares / mixedSamples),
            master * Math.Sqrt(chimeSquares / mixedSamples), master * peak);
    }

    static void Play(float[] preview)
    {
        uint stream = BASS_StreamCreate(Rate, 2, FloatSamples, new IntPtr(-1), IntPtr.Zero);
        if (stream == 0)
            throw BassError("Could not create the local music preview");
        uint bytes = (uint)(preview.Length * sizeof(float));
        if (BASS_StreamPutData(stream, preview, bytes | StreamEnd) == uint.MaxValue)
            throw BassError("Could not queue the local music preview");
        if (!BASS_ChannelPlay(stream, false))
            throw BassError("Could not start audio playback");
        var clock = Stopwatch.StartNew();
        while (BASS_ChannelIsActive(stream) != 0 && clock.Elapsed.TotalSeconds < preview.Length / (2.0 * Rate) + 3)
            Thread.Sleep(25);
        if (clock.Elapsed.TotalSeconds < preview.Length / (2.0 * Rate) - .3 || BASS_ChannelIsActive(stream) != 0)
            throw new InvalidOperationException("The audio device did not play the complete preview.");
        Console.WriteLine("Playback finished in {0:F1}s.", clock.Elapsed.TotalSeconds);
    }

    public static void Run(string gameFolder, string sampleFolder, string mode)
    {
        if (IntPtr.Size != 4)
            throw new InvalidOperationException("Use the 32-bit Windows PowerShell launcher for this build of PVZ.");
        if (LoadLibrary(Path.Combine(gameFolder, "bass.dll")) == IntPtr.Zero)
            throw new InvalidOperationException("Could not load the audio engine from the installed game.");
        bool play = mode == "Play";
        if (!BASS_Init(play ? -1 : 0, Rate, 0, IntPtr.Zero, IntPtr.Zero))
            throw BassError("Could not open audio");
        try
        {
            byte[] module = ReadNightMusic(gameFolder);
            var memory = GCHandle.Alloc(module, GCHandleType.Pinned);
            try
            {
                uint music = BASS_MusicLoad(1, memory.AddrOfPinnedObject(), 0, (uint)module.Length,
                    FloatSamples | DecodeMusic | MusicRamp | MusicPositionReset, Rate);
                if (music == 0)
                    throw BassError("Could not load Moongrains");
                if (!BASS_ChannelSetPosition(music, 0x30, MusicOrder))
                    throw BassError("Could not cue the night level's theme");

                const int blockFrames = 128;
                const int numberOfBlocks = 5513;
                var block = new float[blockFrames * 2];
                var backing = new float[numberOfBlocks * block.Length];
                var layer = new float[backing.Length];
                short[][] samples = ReadChimes(sampleFolder);
                int scheduled = 0;
                for (int b = 0; b < numberOfBlocks; ++b)
                {
                    int position = TrackerPosition(music);
                    while (scheduled < Score.Length && position >= Score[scheduled].Position)
                    {
                        if (position != Score[scheduled].Position)
                            throw new InvalidOperationException("A score cue fell outside the active Moongrains section.");
                        MixChime(layer, samples, Score[scheduled++], b * blockFrames);
                    }
                    uint read = BASS_ChannelGetData(music, block, (uint)(block.Length * sizeof(float)));
                    if (read != block.Length * sizeof(float))
                        throw BassError("Could not decode the audition section");
                    Array.Copy(block, 0, backing, b * block.Length, block.Length);
                }
                if (scheduled != Score.Length)
                    throw new InvalidOperationException("The BGM ended before all chime cues were played.");
                MixAndCheck(backing, layer);
                if (play)
                    Play(backing);
            }
            finally { memory.Free(); }
        }
        finally { BASS_Free(); }
    }
}
