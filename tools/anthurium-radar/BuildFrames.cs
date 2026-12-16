using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

internal static class BuildFrames
{

    const int Cell=160, ControlCell=192, Columns=8, Canvas=1254;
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

    static double Frac(double a){return a-Math.Floor(a);}
    static void Glow(Graphics g, float x,float y,float rx,float ry,Color c)
    {
        using(var path=new GraphicsPath()){
            path.AddEllipse(x-rx,y-ry,2*rx,2*ry);
            using(var b=new PathGradientBrush(path)){
                b.CenterPoint=new PointF(x,y);
                b.CenterColor=c;
                b.SurroundColors=new[]{Color.FromArgb(0,c)};
                b.Blend=new Blend{Positions=new[]{0f,.27f,.58f,1f},Factors=new[]{0f,.13f,.55f,1f}};
                g.FillPath(b,path);
            }
        }
    }
    static void Arc(Graphics g, double progress,double amount)
    {
        if(amount<.006)return;
        float d=F(70+540*progress), h=F(69+174*progress);
        using(var line=new GraphicsPath()){
            line.AddBezier(d-.43f*h,-h,d+.14f*h,-.52f*h,d+.14f*h,.52f*h,d-.43f*h,h);
            Action<float,int,int,int,int> stroke=(w,a,r,gr,b)=>{
                using(var p=new Pen(Color.FromArgb(Opacity(a*amount),r,gr,b),w)){
                    p.StartCap=p.EndCap=LineCap.Round;g.DrawPath(p,line);
                }
            };
            stroke(59,34,255,167,23);stroke(44,78,255,150,8);
            stroke(32,236,196,84,12);stroke(24,255,255,184,27);
            stroke(13,255,255,238,119);stroke(6,246,255,255,225);
        }
    }
    static void Broadcast(Graphics g,Bitmap spike,double cycle,double call)
    {
        double lum=.15+.85*call;
        var tint=new ColorMatrix();
        tint.Matrix00=tint.Matrix11=tint.Matrix22=0;
        tint.Matrix40=1;tint.Matrix41=.965f;tint.Matrix42=.59f;tint.Matrix33=F(.53*lum);
        using(var settings=new ImageAttributes()){
            settings.SetColorMatrix(tint);
            g.DrawImage(spike,Spike,SpikeSource.X,SpikeSource.Y,SpikeSource.Width,SpikeSource.Height,GraphicsUnit.Pixel,settings);
        }
        g.TranslateTransform(TipX-12,TipY-2);g.RotateTransform(-16.5f);
        Glow(g,0,0,190,165,Color.FromArgb(Opacity(168*lum),255,180,0));
        Glow(g,0,0,95,78,Color.FromArgb(Opacity(228*lum),255,244,113));
        Glow(g,0,0,54,48,Color.FromArgb(Opacity(245*lum),255,255,241));
        for(int i=0;i<3;i++){
            double t=Frac(cycle-i*.184);
            if(t>.78)continue;
            double a=Ramp(0,.086,t)*(1-Ramp(.43,.78,t));
            Arc(g,t/.78,a);
        }
    }

    // Control uses an independent clock. The 8 silent poses run in reverse on release.
    static void Crown(Graphics g, Bitmap flower, Bitmap spike, int frame)
    {
        bool lifting=frame<8;
        int loop= lifting ? 0 : frame-8;
        double phase=loop/52.0, cycle=Frac(loop/26.0);
        double active=lifting ? Smooth((frame+1)/9.0) : 1;
        double voice=Frac(cycle+.055);
        double call=Ramp(0,.17,voice)*(1-Ramp(.21,.81,voice));
        double dx,lift,angle;
        Body(phase,out dx,out lift,out angle);
        // Pad only the top and right for the expanding arcs. The collar stays
        // registered with the original leaf layer, without scaling the flower.
        g.TranslateTransform(2*Cell*ArtLeft,2*(Cell*ArtTop+ControlCell-Cell));
        g.ScaleTransform(2*Cell*ArtScale/Canvas,2*Cell*ArtScale/Canvas);
        g.TranslateTransform(F(530+dx+active*(38+6*call)),F(799-lift-active*(29+10*call)));
        g.RotateTransform(F(angle-active*(8.6+2.3*call)));
        g.TranslateTransform(-530,-799);
        g.DrawImage(flower,Flower,FlowerSource,GraphicsUnit.Pixel);
        g.TranslateTransform(599,548);
        g.RotateTransform(F(-active*(4.5+2*call)));
        g.TranslateTransform(-599,-548);
        g.DrawImage(spike,Spike,SpikeSource,GraphicsUnit.Pixel);
        if(!lifting) Broadcast(g,spike,cycle,call);
    }

    static void SaveAtlas(string file,int cell,int count,Action<Graphics,int> draw)
    {
        using(var sheet=new Bitmap(Columns*cell,(count+Columns-1)/Columns*cell))
        using(var output=Graphics.FromImage(sheet))
        {
            Configure(output);
            for(int i=0;i<count;i++)
            {
                using(var frame=new Bitmap(2*cell,2*cell))
                {
                    using(var g=Graphics.FromImage(frame))
                    {
                        Configure(g);
                        g.SmoothingMode=SmoothingMode.AntiAlias;
                        draw(g,i);
                    }
                    output.DrawImage(frame,new Rectangle((i%Columns)*cell,(i/Columns)*cell,cell,cell));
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
            SaveAtlas(Path.Combine(args[1],"idle.png"),Cell,52,(g,i)=>{
                double phase=i/52.0;
                using(var layer=Warp(rest,720,(x,y)=>RestPose(x,y,phase)))
                {
                    g.TranslateTransform(2*Cell*ArtLeft,2*Cell*ArtTop);
                    g.ScaleTransform(2*Cell*ArtScale/Canvas,2*Cell*ArtScale/Canvas);
                    DrawPlant(g,layer,flower,spike,phase);
                }
            });
            // Use exactly the idle leaf motion throughout the command. No extra
            // deformation or face movement is applied when the crown lifts.
            SaveAtlas(Path.Combine(args[1],"foliage.png"),Cell,52,(g,i)=>{
                using(var layer=Warp(rest,720,(x,y)=>RestPose(x,y,i/52.0)))
                {
                    g.TranslateTransform(2*Cell*ArtLeft,2*Cell*ArtTop);
                    g.ScaleTransform(2*Cell*ArtScale/Canvas,2*Cell*ArtScale/Canvas);
                    g.DrawImage(layer,new Rectangle(0,0,Canvas,Canvas));
                }
            });
            SaveAtlas(Path.Combine(args[1],"control.png"),ControlCell,60,(g,i)=>Crown(g,flower,spike,i));
        }
    }
}
