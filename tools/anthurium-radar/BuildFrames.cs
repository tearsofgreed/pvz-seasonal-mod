using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

internal static class BuildFrames
{
    // The original 25-frame idle is authored at 12 fps. Use its two head lifts
    // and one left-right sway as timing cues for this separate character.
    private const double CycleSeconds = 2.08;
    private const double LockAt = 1.48;
    // Fit the larger lion silhouette to the existing on-board footprint.
    private const double ArtScale = .90;
    private const double ArtLeft = .065;
    private const double ArtTop = .048;
    private const double SpadixBaseX = .488;
    private const double SpadixBaseY = .427;
    private const double SpadixTipX = .704;
    private const double SpadixTipY = .361;
    private static byte[] sprite;
    private static int sourceWidth, sourceHeight;

    private sealed class Pose
    {
        public double Lift, Splay, Sway, Pitch, Turn, OuterLeaf, InnerLeaf, Lock;
        public double SecondsSinceLock;
    }

    private static double Ramp(double left, double right, double value)
    {
        double t = Math.Max(0.0, Math.Min(1.0, (value - left) / (right - left)));
        return t * t * (3.0 - 2.0 * t);
    }

    private static double Bob(double phase)
    {
        double stroke = Math.Sin(2 * Math.PI * phase);
        return stroke * stroke * (.965 - .035 * stroke);
    }

    private static Pose At(double time, bool controlled)
    {
        double phase = (time % CycleSeconds) / CycleSeconds;
        // Stagger the horizontal reversal and the vertical trough. When
        // the flower finishes turning right, it is already drifting down.
        double swayAngle = (phase + .125) * 2 * Math.PI;
        double lift = Bob(phase);
        double leafFollow = Bob((phase + .945) % 1);
        double stemFollow = Bob((phase + .912) % 1);
        var p = new Pose
        {
            Lift = -.024 * lift,
            Splay = .018 * lift,
            Sway = -.016 * Math.Cos(swayAngle),
            Pitch = .012 * Math.Sin(swayAngle - .25),
            OuterLeaf = .005 * leafFollow,
            InnerLeaf = .004 * stemFollow
        };
        if (!controlled)
            return p;

        double gather = Ramp(.38, .69, time) * (1 - Ramp(2.43, 3.18, time));
        double aim = Ramp(1.36, 1.56, time) * (1 - Ramp(2.37, 3.02, time));
        p.Lift = p.Lift * (1 - .28 * aim) - .005 * gather;
        p.Sway = p.Sway * (1 - .38 * aim) + .011 * aim;
        p.Pitch = p.Pitch * (1 - .38 * aim) + .024 * aim;
        p.Turn = .023 * aim;
        p.Splay += .003 * gather;
        p.SecondsSinceLock = time - LockAt;
        p.Lock = Ramp(1.46, 1.57, time) * (.23 + .77 * (1 - Ramp(1.64, 2.00, time))) * (1 - Ramp(2.22, 2.67, time));
        return p;
    }

    private static void Motion(double u, double v, Pose p, out double dx, out double dy)
    {
        double head = 1 - Ramp(.52, .73, v);
        double stalk = 1 - Ramp(.63, .87, v);
        double lowLeaf = Ramp(.67, .78, v) * (1 - Ramp(.80, .91, v));
        double outer = Ramp(.16, .39, Math.Abs(u - .48));
        double inner = Ramp(.06, .25, Math.Abs(u - .48)) * (1 - outer);
        double anchored = (1 - Ramp(.84, .92, v));
        dx = (u - .50) * head * (p.Splay - p.Turn)
            + stalk * p.Sway + head * (v - .53) * -p.Pitch * .76
            + (u - .48) * lowLeaf * p.OuterLeaf * .45;
        dy = stalk * p.Lift + head * ((u - .50) * p.Pitch + (v - .53) * p.Splay)
            + lowLeaf * (outer * p.OuterLeaf + inner * p.InnerLeaf) * anchored;
    }

    private static byte[] Read(Bitmap image)
    {
        var data = image.LockBits(new Rectangle(0, 0, image.Width, image.Height),
            ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        var bytes = new byte[data.Stride * data.Height];
        Marshal.Copy(data.Scan0, bytes, 0, bytes.Length);
        image.UnlockBits(data);
        return bytes;
    }

    private static void Write(Bitmap image, byte[] bytes)
    {
        var data = image.LockBits(new Rectangle(0, 0, image.Width, image.Height),
            ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        Marshal.Copy(bytes, 0, data.Scan0, bytes.Length);
        image.UnlockBits(data);
    }

    private static void Pixel(byte[] buffer, int offset, double u, double v, Pose pose)
    {
        double sampleX = u, sampleY = v;
        for (int step = 0; step < 3; step++)
        {
            double dx, dy;
            Motion(sampleX, sampleY, pose, out dx, out dy);
            sampleX = u - dx;
            sampleY = v - dy;
        }
        double artX = (sampleX - ArtLeft) / ArtScale;
        double artY = (sampleY - ArtTop) / ArtScale;
        if (artX < 0 || artY < 0 || artX >= .999 || artY >= .999)
            return;
        double fx = artX * (sourceWidth - 1), fy = artY * (sourceHeight - 1);
        int ix = (int)fx, iy = (int)fy;
        double tx = fx - ix, ty = fy - iy;
        int a = (iy * sourceWidth + ix) * 4, b = a + 4;
        int c = a + sourceWidth * 4, d = c + 4;
        double wa = (1 - tx) * (1 - ty) * sprite[a + 3];
        double wb = tx * (1 - ty) * sprite[b + 3];
        double wc = (1 - tx) * ty * sprite[c + 3];
        double wd = tx * ty * sprite[d + 3];
        double sum = wa + wb + wc + wd;
        if (sum < .25)
            return;

        double blue = (wa * sprite[a] + wb * sprite[b] + wc * sprite[c] + wd * sprite[d]) / sum;
        double green = (wa * sprite[a + 1] + wb * sprite[b + 1] + wc * sprite[c + 1] + wd * sprite[d + 1]) / sum;
        double red = (wa * sprite[a + 2] + wb * sprite[b + 2] + wc * sprite[c + 2] + wd * sprite[d + 2]) / sum;
        if (pose.Lock > 0 && red > 120)
        {
            // Light the gold along the spadix, leaving the lion markings readable.
            double along = (artX - SpadixBaseX) / (SpadixTipX - SpadixBaseX);
            double center = SpadixBaseY + along * (SpadixTipY - SpadixBaseY);
            double spadix = Ramp(-.10, .14, along) * (1 - Ramp(.94, 1.09, along))
                * (1 - Ramp(.033, .058, Math.Abs(artY - center)));
            double warmGold = Ramp(.44, .64, green / red) * Ramp(41, 90, green - blue);
            double glow = Math.Min(.94, pose.Lock * warmGold * spadix);
            red += (255 - red) * glow;
            green += (250 - green) * glow;
            blue += (188 - blue) * glow;
        }
        buffer[offset] = (byte)Math.Round(blue);
        buffer[offset + 1] = (byte)Math.Round(green);
        buffer[offset + 2] = (byte)Math.Round(red);
        buffer[offset + 3] = (byte)Math.Round(sum);
    }

    private static float F(double n) { return (float)n; }
    private static byte Opacity(double value) { return (byte)Math.Min(255, Math.Round(Math.Max(0, value))); }

    private static void DrawPulse(Graphics g, Pose p, int x, int y, int span)
    {
        if (p.SecondsSinceLock <= 0 || p.SecondsSinceLock >= .63)
            return;
        double u = ArtLeft + SpadixTipX * ArtScale;
        double v = ArtTop + SpadixTipY * ArtScale;
        double dx, dy;
        Motion(u, v, p, out dx, out dy);
        float tx = x + F((u + dx) * span), ty = y + F((v + dy) * span);
        var state = g.Save();
        g.TranslateTransform(tx, ty);
        g.RotateTransform(F(Math.Atan2(SpadixTipY - SpadixBaseY, SpadixTipX - SpadixBaseX) * 180 / Math.PI));
        for (int i = 0; i < 3; i++)
        {
            double age = p.SecondsSinceLock - i * .078;
            double progress = Math.Max(0, Math.Min(1, age / .47));
            double amount = Ramp(0, .068, age) * (1 - Ramp(.23, .47, age)) * (1 - .12 * i);
            if (amount < .035)
                continue;
            float offset = 9 + F(69 * progress);
            float halfHeight = 11 + F(19 * progress);
            var layout = new RectangleF(offset - 10, -halfHeight, 17, halfHeight * 2);
            using (var warmEdge = new Pen(Color.FromArgb(Opacity(96 * amount), 243, 135, 46), 7.6f))
            using (var edge = new Pen(Color.FromArgb(Opacity(230 * amount), 208, 104, 29), 5.3f))
            using (var light = new Pen(Color.FromArgb(Opacity(255 * amount), 255, 219, 130), 3.8f))
            using (var core = new Pen(Color.FromArgb(Opacity(182 * amount), 255, 247, 206), 1.15f))
            {
                warmEdge.StartCap = warmEdge.EndCap = LineCap.Round;
                edge.StartCap = edge.EndCap = LineCap.Round;
                light.StartCap = light.EndCap = LineCap.Round;
                core.StartCap = core.EndCap = LineCap.Round;
                g.DrawArc(warmEdge, layout, -61, 122);
                g.DrawArc(edge, layout, -59, 118);
                g.DrawArc(light, layout, -57, 114);
                g.DrawArc(core, layout, -51, 102);
            }
        }
        double glint = Ramp(.012, .076, p.SecondsSinceLock) * (1 - Ramp(.104, .236, p.SecondsSinceLock));
        if (glint > .02)
        {
            float extent = F(3 + glint * 6);
            var flare = new[]
            {
                new PointF(-extent, 0), new PointF(-1.7f, -2), new PointF(0, -extent * .71f), new PointF(1.7f, -2),
                new PointF(extent, 0), new PointF(1.7f, 2), new PointF(0, extent * .71f), new PointF(-1.7f, 2)
            };
            using (var star = new SolidBrush(Color.FromArgb(Opacity(243 * glint), 255, 248, 213)))
                g.FillPolygon(star, flare);
        }
        g.Restore(state);
    }


    private static void SaveSheet(string file, int count, bool signaling)
    {
        const int columns = 8, cell = 160, resolution = cell * 2;
        using (var sheet = new Bitmap(cell * columns, cell * ((count + columns - 1) / columns), PixelFormat.Format32bppArgb))
        using (var graphics = Graphics.FromImage(sheet))
        {
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.PixelOffsetMode = PixelOffsetMode.Half;
            for (int index = 0; index < count; index++)
            {
                var pose = At(signaling ? LockAt + index * .04 : index * .08, signaling);
                var pixels = new byte[resolution * resolution * 4];
                for (int y = 0; y < resolution; y++)
                    for (int x = 0; x < resolution; x++)
                        Pixel(pixels, (y * resolution + x) * 4, (x + .5) / resolution, (y + .5) / resolution, pose);

                using (var frame = new Bitmap(resolution, resolution, PixelFormat.Format32bppArgb))
                {
                    Write(frame, pixels);
                    if (signaling)
                    {
                        using (var overlay = Graphics.FromImage(frame))
                        {
                            overlay.SmoothingMode = SmoothingMode.AntiAlias;
                            DrawPulse(overlay, pose, 0, 0, resolution);
                        }
                    }
                    graphics.DrawImage(frame, (index % columns) * cell, (index / columns) * cell, cell, cell);
                }
            }
            sheet.Save(file, ImageFormat.Png);
        }
    }

    public static void Main(string[] args)
    {
        using (var image = (Bitmap)Image.FromFile(args[0]))
        {
            sourceWidth = image.Width;
            sourceHeight = image.Height;
            sprite = Read(image);
        }
        Directory.CreateDirectory(args[1]);
        SaveSheet(Path.Combine(args[1], "idle.png"), 26, false);
        SaveSheet(Path.Combine(args[1], "signal.png"), 16, true);
    }
}
