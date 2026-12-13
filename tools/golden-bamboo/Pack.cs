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
    const float K=.33f, X=0f, Y=2f;
    static readonly int[] cx={639,410,911}, cy={466,377,634}, rx={157,72,52}, ry={35,19,16};
    static readonly int[] shootWidth={54,40,30}, exposed={60,45,33};
    static readonly string[] name={"center","left","right"};
    static Bitmap[] stalk=new Bitmap[3], rim=new Bitmap[3];
    static GraphicsPath stemClip=new GraphicsPath();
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
            if(w!=1254 || h!=1254) throw new InvalidDataException("Unexpected clump size");
            // The two rear stalks have independent contours behind the foreground stem.
            int[] left=new int[h],right=new int[h];
            for(int y=0;y<h;y++) {
                left[y]=Line(y,0,555,417,535,425,504,435,474,445,455,455,443,465,435,480,429,535,430,570,425,600,416,640,401,690,390,755,392,775,391,795,379,810,375,855,384,900,389,925,399,948,419);
                right[y]=Line(y,0,870,550,855,578,836,610,837,640,840,690,850,755,858,790,856,810,862,825,864,855,854,890,847,920,815,970,749);
            }
            // Clip the moving stems just below the leaf line, even at maximum recoil.
            var clip=new List<PointF>{new PointF(0,0)};
            for(int x=0;x<w;x++) {
                int seam=Line(x,0,853,337,851,362,855,386,870,397,912,419,946,452,928,481,921,506,925,542,945,589,944,610,952,624,973,634,980,681,978,742,969,768,950,803,929,840,893,875,870,920,851,1254,850);
                clip.Add(new PointF(X+x*K,Y+seam*K+4));
                for(int y=0;y<h;y++) {
                    int t=4*(y*w+x);
                    if(a[t+3]<36) Array.Clear(a,t,4);
                    else if(a[t+3]>206) a[t+3]=255;
                    if(y>=seam) Buffer.BlockCopy(a,t,piece[6],t,4);
                    if(y>=seam+40)continue;
                    int l=left[y],r=right[y];
                    int id=x<l?1:(x>r?2:0);
                    int src=y>=seam?4*((seam-6)*w+x):t;
                    if(y>=seam && (x<310 || x>968)) continue;
                    Buffer.BlockCopy(a,src,piece[id],t,4);
                    // Continue the rear color beneath the moving center silhouette.
                    if(id==0 && y>=425 && y<899 && x<502) {
                        int row=Math.Min(y,842);
                        Buffer.BlockCopy(a,4*(row*w+left[row]-5),piece[1],t,4);
                    }
                    if(id==0 && y>=622 && y<893 && x>813) {
                        int row=Math.Min(y,846);
                        Buffer.BlockCopy(a,4*(row*w+right[row]+5),piece[2],t,4);
                    }
                    // The forward half of each lip occludes the loaded shoot.
                    double dx=(x-cx[id])/(double)rx[id];
                    if(Math.Abs(dx)<1 && y>=cy[id]+ry[id]*Math.Sqrt(1-dx*dx)-1 && y<cy[id]+80)
                        Buffer.BlockCopy(piece[id],t,piece[id+3],t,4);
                }
            }
            clip.Add(new PointF(384,0));
            stemClip.AddPolygon(clip.ToArray());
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
            g.SetClip(stemClip);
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
                    float width=shootWidth[j], v=(float)(8-(8+exposed[j])*loaded);
                    GraphicsState clip=g.Save();
                    g.SetClip(new RectangleF(x-width/2-1,y-64,width+2,80),CombineMode.Intersect);
                    g.DrawImage(ammo,x-width/2,y+v,width,width*82/44);
                    g.Restore(clip);
                    g.DrawImageUnscaled(rim[j],0,offset);
                }
            }
            g.ResetClip();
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
        stemClip.Dispose();
        var meta=new {
            scale=4, animations=tracks, bits=new {center=1,left=2,right=4},
            openings=Array.ConvertAll(new[]{0,1,2},j=>new[]{(int)Math.Round(X+K*cx[j]),(int)Math.Round(Y+K*cy[j])}),
            shots=new[]{new {frame=0,tube=1},new {frame=6,tube=0},new {frame=12,tube=2}},
            ammo=new {size=new[]{56,96},center=new[]{28,48},shootWidth,exposed,launchOffset=9},
            flightMs=new {rise=440,hidden=190,fall=400}
        };
        File.WriteAllText(Out+"atlas.json",new JavaScriptSerializer().Serialize(meta)+"\n");
    }
}
