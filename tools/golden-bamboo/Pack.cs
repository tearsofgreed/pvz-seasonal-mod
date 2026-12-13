// Build from repository root with Build.ps1. Coordinates below use the 1254px source.
using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Web.Script.Serialization;

static class Pack {
    const string Root = "design/golden-bamboo/";
    const string Out = Root+"sprites/";
    const float K=.28f, X=18.4f, Y=46f;
    static readonly int[] cx={618,385,852}, cy={162,414,415}, rx={109,83,85}, ry={29,24,25};
    static readonly string[] name={"center","left","right"};
    static Bitmap[] stalk=new Bitmap[3], rim=new Bitmap[3];
    static Bitmap foot, ammo, pop, hit, leaf, target;
    static Dictionary<string,object> tracks = new Dictionary<string,object>();
    static double Clamp(double v) {return Math.Max(0,Math.Min(1,v));}
    static double Ease(double v) { v=Clamp(v); return v*v*(3-2*v); }
    static Graphics G(Bitmap b) {
        Graphics g=Graphics.FromImage(b);
        g.InterpolationMode=InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode=PixelOffsetMode.HighQuality;
        g.SmoothingMode=SmoothingMode.AntiAlias;
        return g;
    }
    static void Save(Bitmap b,string p) { b.Save(Out+p+".png",ImageFormat.Png); }
    static Bitmap Read(string file) {
        using(Bitmap s=new Bitmap(Root+file+".png")) {
            Bitmap b=new Bitmap(s.Width,s.Height);
            using(Graphics g=G(b)) g.DrawImageUnscaled(s,0,0);
            return b;
        }
    }
    static byte[] Pixels(Bitmap b,byte[] write=null) {
        BitmapData d=b.LockBits(new Rectangle(0,0,b.Width,b.Height),ImageLockMode.ReadWrite,PixelFormat.Format32bppArgb);
        if (write==null) {
            write=new byte[d.Stride*b.Height]; Marshal.Copy(d.Scan0,write,0,write.Length);
        } else Marshal.Copy(write,0,d.Scan0,write.Length);
        b.UnlockBits(d);return write;
    }
    static Bitmap Crop(Bitmap s,int x,int y,int w,int h) {
        using(Bitmap b=s.Clone(new Rectangle(x,y,w,h),PixelFormat.Format32bppArgb)) {
            byte[] a=Pixels(b);int x0=w,y0=h,x1=0,y1=0;
            for(int i=0;i<a.Length;i+=4) {
                if(a[i+3]<38) {Array.Clear(a,i,4);continue;}
                if(a[i+3]>212) a[i+3]=255;
                if(a[i+3]<128) continue;
                int u=i/4%w,v=i/4/w;
                x0=Math.Min(x0,u);x1=Math.Max(x1,u);y0=Math.Min(y0,v);y1=Math.Max(y1,v);
            }
            Pixels(b,a);
            return b.Clone(Rectangle.Intersect(new Rectangle(0,0,w,h),new Rectangle(x0-2,y0-2,x1-x0+5,y1-y0+5)),PixelFormat.Format32bppArgb);
        }
    }
    static int Line(int x,params int[] p) {
        for(int i=2;i<p.Length;i+=2) if(x<=p[i]) return p[i-1]+(p[i+1]-p[i-1])*(x-p[i-2])/(p[i]-p[i-2]);
        return p[p.Length-1];
    }
    static void Parts() {
        using(Bitmap original=Read("clump")) {
            int w=original.Width,h=original.Height;
            byte[] a=Pixels(original);
            byte[][] piece=new byte[7][];
            for(int i=0;i<7;i++) piece[i]=new byte[a.Length];
            // Move rigid stems behind a fixed foreground of sheaths and leaves.
            for(int x=0;x<w;x++) {
                int seam=Line(x,0,947,271,947,310,931,356,924,410,947,458,945,496,961,525,986,535,933,565,951,607,991,650,1011,678,998,709,964,753,944,788,939,817,945,875,930,934,934,965,950,1254,950);
                for(int y=0;y<h;y++) {
                    int t=4*(y*w+x);
                    if(a[t+3]<36) Array.Clear(a,t,4);
                    else if(a[t+3]>206) a[t+3]=255;
                    if(y>=seam) Buffer.BlockCopy(a,t,piece[6],t,4);
                    if(y>=seam+68)continue;
                    int l=Line(y,0,460,181,460,209,475,530,475,553,465,575,465,591,475,790,475,818,465,832,472,848,476);
                    int r=1230-l;
                    int id=x<l?1:(x>r?2:0);
                    int src=y>=seam?4*((seam-6)*w+x):t;
                    if(y>=seam && (x<275 || x>962)) continue;
                    if(id!=0 && y<350)continue;
                    Buffer.BlockCopy(a,src,piece[id],t,4);
                    if(id==0 && y>=385 && (x<510||x>730)) {
                        int side=x<620?1:2;
                        int sample=side==1?l-5:r+5;
                        Buffer.BlockCopy(a,4*(Math.Min(y,905)*w+sample),piece[side],t,4);
                    }
                    // The forward half of each lip occludes the loaded shoot.
                    double dx=(x-cx[id])/(double)rx[id];
                    if(Math.Abs(dx)<1 && y>=cy[id]+ry[id]*Math.Sqrt(1-dx*dx)-1 && y<cy[id]+80)
                        Buffer.BlockCopy(piece[id],t,piece[id+3],t,4);
                }
            }
            for(int j=0;j<7;j++) {
                using(Bitmap full=new Bitmap(w,h)) {
                    Pixels(full,piece[j]);
                    Bitmap b=new Bitmap(384,384);
                    using(Graphics g=G(b))g.DrawImage(full,X,Y,K*w,K*h);
                    if(j<3) stalk[j]=b;else if(j<6) rim[j-3]=b;else foot=b;
                    Save(b,"parts/"+(j==6?"base":name[j%3]+(j<3?"-stem":"-lip")));
                }
            }
        }
        using(Bitmap src=Read("shoot-source"))ammo=Crop(src,0,0,src.Width,src.Height);
        using(Bitmap fx=Read("effects-source")){
            target=Crop(fx,0,0,627,627);pop=Crop(fx,627,0,627,627);
            hit=Crop(fx,0,627,627,627);leaf=Crop(fx,627,627,627,627);
        }
        Save(leaf,"leaf");Save(target,"target");Save(pop,"puff");Save(hit,"splat");
        using(Bitmap b=new Bitmap(56,96)){
            using(Graphics g=G(b))g.DrawImage(ammo,6,7,44,82);
            Save(b,"up"); b.RotateFlip(RotateFlipType.Rotate180FlipNone); Save(b,"down");
        }
    }
    static void Draw(Graphics g,Bitmap b,float x,float y,float w,float h,double opacity) {
        if(opacity<=0)return;
        using(ImageAttributes attr=new ImageAttributes()) {
            ColorMatrix cm=new ColorMatrix(); cm.Matrix33=(float)Clamp(opacity);attr.SetColorMatrix(cm);
            g.DrawImage(b,new Rectangle((int)Math.Round(x),(int)Math.Round(y),(int)Math.Round(w),(int)Math.Round(h)),0,0,b.Width,b.Height,GraphicsUnit.Pixel,attr);
        }
    }
    static int[] turn={1,0,2};
    static int Fire(int j) {return Array.IndexOf(turn,j)*6;}
    static Bitmap Plant(string state,int f,int mask) {
        Bitmap b=new Bitmap(384,384);
        using(Graphics g=G(b)) {
            foreach(int j in new int[]{1,2,0}){
                int offset=0;
                double loaded=(mask>>j)&1;
                int t=f-Fire(j);
                double phase=2*Math.PI*f/20;
                if(state=="idle")offset=(int)Math.Round((Math.Cos(phase)-1)*(j==0?3:2)+Math.Sin(phase)*(j-1)*2);
                if(state=="aim")offset=(int)Math.Round(9*Ease(f/7.0));
                if(state=="volley"){
                    loaded=t>=0?0:1;
                    int[] recoil={16,11,4,-5,-3,-1,0};
                    offset=t<0?9:recoil[Math.Min(t,6)];
                }
                if(state=="reload"){
                    loaded=Ease((f-2*Array.IndexOf(turn,j))/9.0);
                    offset=(int)Math.Round(-4*Math.Sin(loaded*Math.PI));
                }
                g.DrawImageUnscaled(stalk[j],0,offset);
                if(loaded>0){
                    float x=X+K*cx[j],y=Y+K*cy[j]+offset;
                    float v=(float)(8-59*loaded);
                    GraphicsState clip=g.Save();
                    g.SetClip(new RectangleF(x-24,y-54,48,68));
                    g.DrawImage(ammo,x-22,y+v,44,82);
                    g.Restore(clip);
                    g.DrawImageUnscaled(rim[j],0,offset);
                }
            }
            g.DrawImageUnscaled(foot,0,0);
        }
        return b;
    }
    static Bitmap Effect(string id,int f) {
        bool impact=id=="impact";
        Bitmap b=new Bitmap(384,384);
        double u=f/(impact?11.0:7.0),a=1-Ease((u-.42)/.58);
        double burst=1-Math.Pow(1-Math.Min(1,u*2.2),3);
        using(Graphics g=G(b)){
            float w=(float)((impact?315:260)*(.38+.52*burst+.10*u));
            float h=(float)(w*(impact?.67:.73));
            Draw(g,impact?hit:pop,192-w/2,(impact?295:286)-h-(float)(28*u),w,h,a);
            for(int i=0;i<(impact?4:2);i++){
                double angle=(i%2==0?1:-1);
                float x=(float)(192+angle*(i<2?158:95)*u),y=(float)(251-(i<2?395:645)*u+412*u*u);
                GraphicsState s=g.Save();g.TranslateTransform(x,y);g.RotateTransform((float)(angle*(i*55+u*365)));
                Draw(g,leaf,-14,-14,28,28,1-Ease((u-.58)/.42));g.Restore(s);
            }
        }
        return b;
    }
    static void Sheet(string id,int n,int cols,int fps,bool effect) {
        int rows=(n+cols-1)/cols;
        using(Bitmap sheet=new Bitmap(cols*384,rows*384)){
            using(Graphics g=G(sheet)) for(int i=0;i<n;i++)
            using(Bitmap b=effect?Effect(id,i):Plant(id,i,id=="loads"?i:7)) {
                g.DrawImageUnscaled(b,i%cols*384,i/cols*384);
                if(id=="loads" && (i==0||i==7))Save(b,i==7?"ready":"empty");
            }
            Save(sheet,id);
        }
        tracks[id]=new {file=id+".png",count=n,columns=cols,rows=rows,cell=new[]{384,384},fps=fps,anchor=new[]{192,effect?(id=="impact"?292:280):360}};
    }
    static void Icons() {
        using(Bitmap b=Plant("loads",0,7)){
            using(Bitmap portrait=new Bitmap(128,128)){
                using(Graphics g=G(portrait))g.DrawImage(b,0,-3,128,128);
                Save(portrait,"portrait");
            }
            using(Bitmap card=new Bitmap(104,144)){
                using(Graphics g=G(card))g.DrawImage(b,14,29,76,76);
                Save(card,"card");
                byte[] a=Pixels(card);
                for(int i=0;i<a.Length;i+=4){
                    if(a[i+3]==0)continue;
                    int v=(a[i]+5*a[i+1]+2*a[i+2])/8;
                    a[i]=a[i+1]=a[i+2]=(byte)Math.Min(255,v*11/10);
                }
                Pixels(card,a);Save(card,"card-imitater");
            }
        }
    }
    static void Main() {
        Directory.CreateDirectory(Out+"parts");
        Parts();
        Sheet("loads",8,4,0,false); Sheet("idle",20,5,10,false);
        Sheet("aim",8,4,24,false); Sheet("volley",20,5,24,false); Sheet("reload",16,4,24,false);
        Sheet("launch",8,4,24,true); Sheet("impact",12,4,24,true);
        Icons();
        var meta=new {
            scale=4, animations=tracks, bits=new {center=1,left=2,right=4},
            openings=new[]{new[]{191,91},new[]{126,162},new[]{257,162}},
            shots=new[]{new {frame=0,tube=1},new {frame=6,tube=0},new {frame=12,tube=2}},
            ammo=new {size=new[]{56,96},center=new[]{28,48},topWhenReady=-51,launchOffset=9},
            flightMs=new {rise=440,hidden=190,fall=400}
        };
        File.WriteAllText(Out+"atlas.json",new JavaScriptSerializer().Serialize(meta)+"\n");
    }
}
