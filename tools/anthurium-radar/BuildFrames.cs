using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

internal static class BuildFrames
{

    const int Cell=160, Columns=8, Canvas=1254;
    const float ArtScale=.90f, ArtLeft=.065f, ArtTop=.048f;
    const float TipX=895, TipY=462;
    static readonly Rectangle Flower=new Rectangle(138,27,980,833);
    static readonly Rectangle FlowerSource=new Rectangle(45,18,1306,1097);
    static readonly Rectangle Spike=new Rectangle(586,420,310,165);
    static readonly Rectangle SpikeSource=new Rectangle(431,198,945,499);

    static double Smooth(double t)
    {
        t=Math.Max(0,Math.Min(1,t)); return t*t*(3-2*t);
    }
    const double Tau=2*Math.PI;
    static void Body(double phase,out double x,out double lift,out double angle)
    {
        double s=Math.Sin(Tau*phase);
        x=-8*Math.Cos(Tau*(phase+.125));
        lift=11*s*s*(.965-.035*s);
        angle=.82*Math.Sin(Tau*(phase+.085));
    }
    static PointF RestPose(double x,double y,double phase)
    {
        double side=x<590 ? -1:1, free=Smooth((Math.Abs(x-590)-44)/425);
        double front=Smooth((y-880)/225);
        double wave=Math.Sin(Tau*(phase-.06-.09*front-(side>0 ? .09:0)));
        double sx,lift,angle;
        Body(phase,out sx,out lift,out angle);
        double neck=(1-Smooth((y-793)/280))*(1-Smooth((Math.Abs(x-517)-71)/168));
        double dx=sx*neck+3.6*free*wave;
        double dy=-lift*neck+side*(15-3*front)*free*wave;
        return new PointF((float)(x-dx),(float)(y-dy));
    }

    sealed class Pixels
    {
        public readonly byte[] Data;
        public readonly int Width,Height;
        public Pixels(Bitmap source)
        {
            Width=source.Width; Height=source.Height; Data=new byte[Width*Height*4];
            var data=source.LockBits(new Rectangle(0,0,Width,Height),ImageLockMode.ReadOnly,PixelFormat.Format32bppPArgb);
            Marshal.Copy(data.Scan0,Data,0,Data.Length); source.UnlockBits(data);
        }
        public void Sample(double x,double y,byte[] dst,int offset)
        {
            int ix=(int)Math.Floor(x), iy=(int)Math.Floor(y);
            if(ix<0 || iy<0 || ix>=Width-1 || iy>=Height-1) return;
            double fx=x-ix, fy=y-iy;
            int a=4*(iy*Width+ix), b=a+Width*4;
            for(int c=0;c<4;c++)
                dst[offset+c]=(byte)(.5+(1-fy)*((1-fx)*Data[a+c]+fx*Data[a+4+c])
                                       +fy*((1-fx)*Data[b+c]+fx*Data[b+4+c]));
        }
    }
    static Bitmap Warp(Pixels input,int size,Func<double,double,PointF> map)
    {
        int step=5, count=size/step+2;
        var grid=new PointF[count,count];
        int firstRow=(int)(size*.52)/step;
        for(int j=firstRow;j<count;j++)
            for(int i=0;i<count;i++) grid[j,i]=map(i*step*1254.0/size,j*step*1254.0/size);
        var buffer=new byte[size*size*4];
        for(int y=firstRow*step;y<size;y++)
        {
            int j=y/step; double fy=(y%step)/(double)step;
            for(int x=0;x<size;x++)
            {
                int i=x/step; double fx=(x%step)/(double)step;
                PointF a=grid[j,i], b=grid[j,i+1], c=grid[j+1,i], d=grid[j+1,i+1];
                double sx=(1-fy)*(a.X+(b.X-a.X)*fx)+fy*(c.X+(d.X-c.X)*fx);
                double sy=(1-fy)*(a.Y+(b.Y-a.Y)*fx)+fy*(c.Y+(d.Y-c.Y)*fx);
                input.Sample(sx,sy,buffer,4*(y*size+x));
            }
        }
        var image=new Bitmap(size,size,PixelFormat.Format32bppPArgb);
        var bits=image.LockBits(new Rectangle(0,0,size,size),ImageLockMode.WriteOnly,PixelFormat.Format32bppPArgb);
        Marshal.Copy(buffer,0,bits.Scan0,buffer.Length); image.UnlockBits(bits);
        return image;
    }

    static void Configure(Graphics g)
    {
        g.InterpolationMode=InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode=PixelOffsetMode.HighQuality;
        g.CompositingQuality=CompositingQuality.HighQuality;
    }

    static void DrawPlant(Graphics g, Bitmap foliage, Bitmap flower, Bitmap spike, double phase)
    {
        g.DrawImage(foliage,new Rectangle(0,0,Canvas,Canvas));
        double dx,lift,angle;
        Body(phase,out dx,out lift,out angle);
        g.TranslateTransform((float)(480+dx),(float)(752-lift));
        g.RotateTransform((float)angle);
        g.TranslateTransform(-480,-752);
        g.DrawImage(flower,Flower,FlowerSource,GraphicsUnit.Pixel);
        g.DrawImage(spike,Spike,SpikeSource,GraphicsUnit.Pixel);
    }

    static double Ramp(double lo,double hi,double t) { return Smooth((t-lo)/(hi-lo)); }
    static float F(double n) { return (float)n; }
    static byte Opacity(double n) { return (byte)Math.Round(Math.Min(255,Math.Max(0,n))); }

    // Timings, spacing and strokes of the original three gold pulses, authored
    // on a 320px supersampled cell. The overlay origin follows the live spadix.
    static void Signal(Graphics g, Bitmap spike, double seconds)
    {
        g.TranslateTransform(Cell,Cell);
        float units=2*Cell*ArtScale/Canvas;
        var state=g.Save();
        g.ScaleTransform(units,units);
        g.TranslateTransform(-TipX,-TipY);
        double time=1.48+seconds;
        float glow=(float)(Ramp(1.46,1.57,time)*(.23+.77*(1-Ramp(1.64,2,time))));
        var tint=new ColorMatrix();
        tint.Matrix00=tint.Matrix11=tint.Matrix22=0;
        tint.Matrix40=1; tint.Matrix41=.98f; tint.Matrix42=.74f;
        tint.Matrix33=.91f*glow;
        using(var settings=new ImageAttributes())
        {
            settings.SetColorMatrix(tint);
            g.DrawImage(spike,Spike,SpikeSource.X,SpikeSource.Y,SpikeSource.Width,SpikeSource.Height,GraphicsUnit.Pixel,settings);
        }
        g.Restore(state);
        g.RotateTransform((float)(Math.Atan2(TipY-548,TipX-599)*180/Math.PI));
        for (int i = 0; i < 3; i++)
        {
            double age = seconds - i * .078;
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
        double glint = Ramp(.012, .076, seconds) * (1 - Ramp(.104, .236, seconds));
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

    }

    static void SaveAtlas(string file,int count,Action<Graphics,int> draw)
    {
        using(var sheet=new Bitmap(Columns*Cell,(count+Columns-1)/Columns*Cell))
        using(var output=Graphics.FromImage(sheet))
        {
            Configure(output);
            for(int i=0;i<count;i++)
            {
                using(var frame=new Bitmap(2*Cell,2*Cell))
                {
                    using(var g=Graphics.FromImage(frame))
                    {
                        Configure(g);
                        g.SmoothingMode=SmoothingMode.AntiAlias;
                        draw(g,i);
                    }
                    output.DrawImage(frame,new Rectangle((i%Columns)*Cell,(i/Columns)*Cell,Cell,Cell));
                }
            }
            sheet.Save(file,ImageFormat.Png);
        }
    }

    public static void Main(string[] args)
    {
        Directory.CreateDirectory(args[1]);
        using(var leaves=new Bitmap(Path.Combine(args[0],"foliage.png")))
        using(var flower=new Bitmap(Path.Combine(args[0],"dish.png")))
        using(var spike=new Bitmap(Path.Combine(args[0],"spadix.png")))
        {
            var rest=new Pixels(leaves);
            SaveAtlas(Path.Combine(args[1],"idle.png"),52,(g,i)=>{
                double phase=i/52.0;
                using(var layer=Warp(rest,720,(x,y)=>RestPose(x,y,phase)))
                {
                    g.TranslateTransform(2*Cell*ArtLeft,2*Cell*ArtTop);
                    g.ScaleTransform(2*Cell*ArtScale/Canvas,2*Cell*ArtScale/Canvas);
                    DrawPlant(g,layer,flower,spike,phase);
                }
            });
            SaveAtlas(Path.Combine(args[1],"signal.png"),16,(g,i)=>Signal(g,spike,i*.04));
        }
    }
}
