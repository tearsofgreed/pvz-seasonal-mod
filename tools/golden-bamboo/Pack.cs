// Build from the repository root with tools/golden-bamboo/Build.ps1.
using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Web.Script.Serialization;

static partial class Pack {
    const string Root = "design/golden-bamboo/";
    const string Out = Root+"sprites/";
    // Plant layers share a 384 px canvas. Openings and sizes are in its pixel space.
    static readonly Point[] openings={new Point(200,137),new Point(128,117),new Point(273,153)};
    static readonly int[] shootWidth={47,42,42}, exposed={51,46,46}, inset={10,8,8};
    static readonly string[] name={"center","left","right"};
    static readonly int[] backToFront={1,2,0};
    static readonly Dictionary<string,Bitmap> layers=new Dictionary<string,Bitmap>();
    static readonly List<string> layerOrder=new List<string>();
    static Bitmap ammo, pop, hit, leaf;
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
    static void AddPart(string id, Bitmap part) {
        // Interior pixels in the source have near-opaque alpha. Make them solid
        // so repeated compositing cannot darken the gold by rounding each pass.
        byte[] pixels=Pixels(part);
        for(int i=0;i<pixels.Length;i+=4){
            if(pixels[i+3]>238)pixels[i+3]=255;
            else if(pixels[i+3]<8)Array.Clear(pixels,i,4);
        }
        Pixels(part,pixels);
        layers.Add(id,part);
        layerOrder.Add(id);
        Save(part,"parts/"+id);
    }

    static Bitmap Place(Bitmap source, Rectangle sourceRect, Rectangle dest) {
        var part=new Bitmap(384,384);
        using(Graphics g=G(part))
            g.DrawImage(source,dest,sourceRect,GraphicsUnit.Pixel);
        return part;
    }

    // Keep each expression on transparent pixels. Extend the neighboring gold
    // across its small painted area on the underlying stem so it can be hidden.
    static Bitmap LiftFeature(Bitmap stem, Rectangle region) {
        var feature=new Bitmap(stem.Width,stem.Height);
        for(int y=region.Top;y<region.Bottom;y++){
            Color left=stem.GetPixel(region.Left,y),right=stem.GetPixel(region.Right,y);
            int first=region.Right,last=region.Left-1;
            for(int x=region.Left+1;x<region.Right;x++){
                if(stem.GetPixel(x,y).R<Math.Min(left.R,right.R)-18){
                    first=Math.Min(first,x);last=x;
                }
            }
            if(first>last)continue;
            for(int x=first-1;x<=last+1;x++){
                float t=(float)(x-region.Left)/region.Width;
                Color old=stem.GetPixel(x,y);
                feature.SetPixel(x,y,old);
                stem.SetPixel(x,y,Color.FromArgb(old.A,
                    (int)(left.R+(right.R-left.R)*t),(int)(left.G+(right.G-left.G)*t),
                    (int)(left.B+(right.B-left.B)*t)));
            }
        }
        return feature;
    }

    // The lower half of the rim sits in front of the ammunition.
    static Bitmap FrontLip(Bitmap stem, Point hole, Size inner, Size outer) {
        var lip=new Bitmap(stem.Width,stem.Height);
        for(int x=hole.X-outer.Width;x<=hole.X+outer.Width;x++){
            double dx=x-hole.X;
            double innerDepth=inner.Height*Math.Sqrt(Math.Max(0,1-dx*dx/(inner.Width*inner.Width)));
            double outerDepth=outer.Height*Math.Sqrt(Math.Max(0,1-dx*dx/(outer.Width*outer.Width)));
            int front=hole.Y+(int)Math.Floor(innerDepth);
            if(Math.Abs(dx)<inner.Width*.94){
                // Follow the painted transition from the dark bore to the golden front rim.
                int guess=front, best=12;
                for(int y=guess-6;y<=guess+6;y++){
                    Color above=stem.GetPixel(x,y-1),below=stem.GetPixel(x,y+1);
                    int edge=below.G-above.G+(below.R-above.R)/2-Math.Abs(y-guess);
                    if(edge>best){front=y;best=edge;}
                }
            }
            for(int y=front;y<=hole.Y+outerDepth;y++)
                lip.SetPixel(x,y,stem.GetPixel(x,y));
        }
        return lip;
    }

    // The front tube flares below the mouth. Taper just that lower body so
    // both its belly and its opening remain close in width to the side tubes.
    static void TaperCenter(Bitmap stem) {
        byte[] source=Pixels(stem),result=(byte[])source.Clone();
        double middle=(stem.Width-1)*.5;
        for(int y=70;y<stem.Height;y++){
            double scale=1-.11*Ease((y-70)/210.0);
            for(int x=0;x<stem.Width;x++){
                int dest=(y*stem.Width+x)*4;
                double u=middle+(x-middle)/scale;
                int left=(int)Math.Floor(u);
                if(left<0 || left+1>=stem.Width){Array.Clear(result,dest,4);continue;}
                int lo=(y*stem.Width+left)*4;
                for(int c=0;c<4;c++)result[dest+c]=(byte)Math.Round(
                    source[lo+c]+(source[lo+4+c]-source[lo+c])*(u-left));
            }
        }
        Pixels(stem,result);
    }

    static void DrawShoot(Graphics g,int j,double loaded,int offset){
        int width=shootWidth[j], x=openings[j].X, y=openings[j].Y+offset;
        float top=y+(float)(inset[j]-(inset[j]+exposed[j])*loaded);
        GraphicsState saved=g.Save();
        g.SetClip(new Rectangle(x-width,y-exposed[j]-1,width*2,exposed[j]+inset[j]+2),CombineMode.Intersect);
        g.DrawImage(ammo,x-width/2f,top,width,width*82f/44f);
        g.Restore(saved);
    }

    static void Parts() {
        using(Bitmap src=Read("shoot-source"))ammo=Crop(src,0,0,src.Width,src.Height);
        using(Bitmap src=Read("components-source")){
            if(src.Width!=1536 || src.Height!=1024)throw new InvalidDataException("Unexpected component sheet size");
            // Each source island has its own complete silhouette, including the hidden foot.
            Rectangle[] bounds={new Rectangle(629,65,277,472),new Rectangle(157,32,167,501),new Rectangle(1204,149,168,388)};
            Point[] mouths={new Point(765,110),new Point(239,72),new Point(1288,187)};
            Size[] inner={new Size(75,18),new Size(49,15),new Size(49,14)};
            Size[] outer={new Size(109,34),new Size(74,31),new Size(77,30)};
            Rectangle[] placed={new Rectangle(146,117,110,212),new Rectangle(84,100,89,216),new Rectangle(228,136,90,179)};
            AddPart("sprig",Place(src,new Rectangle(94,646,279,268),new Rectangle(34,125,80,77)));
            foreach(int j in backToFront){
                Rectangle box=bounds[j];
                using(Bitmap stem=src.Clone(box,PixelFormat.Format32bppArgb)){
                    Rectangle local=new Rectangle(0,0,box.Width,box.Height);
                    Point hole=new Point(mouths[j].X-box.X,mouths[j].Y-box.Y);
                    var features=new List<Bitmap>();
                    if(j==0){
                        foreach(Rectangle area in new[]{new Rectangle(778,164,51,34),new Rectangle(760,208,43,80),new Rectangle(832,221,32,63)}){
                            Rectangle r=area;r.Offset(-box.X,-box.Y);
                            using(Bitmap f=LiftFeature(stem,r)) features.Add(Place(f,local,placed[j]));
                        }
                        TaperCenter(stem);
                    }
                    AddPart(name[j]+"-stem",Place(stem,local,placed[j]));
                    Bitmap shoot=new Bitmap(384,384);
                    using(Graphics g=G(shoot))DrawShoot(g,j,1,0);
                    AddPart(name[j]+"-shoot",shoot);
                    using(Bitmap lip=FrontLip(stem,hole,inner[j],outer[j]))
                        AddPart(name[j]+"-lip",Place(lip,local,placed[j]));
                    string[] labels={"brow","eye-left","eye-right"};
                    for(int i=0;i<features.Count;i++)AddPart(labels[i],features[i]);
                }
            }
            AddPart("base",Place(src,new Rectangle(489,694,550,170),new Rectangle(56,272,282,87)));
        }
        using(Bitmap fx=Read("effects-source")){
            pop=Crop(fx,627,0,627,627);
            hit=Crop(fx,0,627,627,627);leaf=Crop(fx,627,627,627,627);
        }
        Save(leaf,"leaf");Save(pop,"puff");Save(hit,"splat");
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
            foreach(int j in backToFront){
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
                if(j==1)g.DrawImageUnscaled(layers["sprig"],0,offset);
                g.DrawImageUnscaled(layers[name[j]+"-stem"],0,offset);
                if(loaded>0){
                    if(loaded==1)g.DrawImageUnscaled(layers[name[j]+"-shoot"],0,offset);
                    else DrawShoot(g,j,loaded,offset);
                    g.DrawImageUnscaled(layers[name[j]+"-lip"],0,offset);
                }
                if(j==0)foreach(string feature in new[]{"brow","eye-left","eye-right"})
                    g.DrawImageUnscaled(layers[feature],0,offset);
            }
            g.DrawImageUnscaled(layers["base"],0,0);
        }
        return b;
    }
    // Rows use the game's firing order (left, center, right). Each tile includes its own
    // lip, so loaded and growing projectiles sort correctly even when tubes recoil.
    static void FirecrackerParts() {
        const int w=160, h=312, top=32, rocketStage=10;
        int[] left={32,140,220};
        using(Bitmap source=Read("firecracker-source"))
        using(Bitmap rocket=Crop(source,0,0,source.Width,source.Height))
        using(Bitmap capSource=Read("firecracker-cap-source"))
        using(Bitmap cap=Crop(capSource,0,0,capSource.Width,capSource.Height))
        using(Bitmap parts=new Bitmap(11*w,3*h+96))
        using(Bitmap comparison=new Bitmap(4*192,192))
        using(Graphics atlas=G(parts))
        using(Graphics poses=G(comparison)) {
            using(Bitmap flight=new Bitmap(56,96)){
                using(Graphics g=G(flight))g.DrawImage(rocket,6,7,44,68);
                Save(flight,"firecracker-up");
                flight.RotateFlip(RotateFlipType.Rotate180FlipNone);
                Save(flight,"firecracker-down");
            }
            for(int i=0;i<3;i++){
                int j=turn[i];
                for(int stage=0;stage<=rocketStage;stage++){
                    using(Bitmap tile=new Bitmap(384,384))
                    using(Graphics g=G(tile)){
                        if(j==1)g.DrawImageUnscaled(layers["sprig"],0,0);
                        g.DrawImageUnscaled(layers[name[j]+"-stem"],0,0);
                        if(stage==rocketStage){
                            int bore=shootWidth[j], width=(int)Math.Round(bore*1.19);
                            int height=(int)Math.Round(width*.80), y=openings[j].Y;
                            GraphicsState saved=g.Save();
                            g.SetClip(new Rectangle(0,0,384,y+inset[j]+1));
                            g.DrawImage(cap,openings[j].X-width/2f,y-(float)Math.Round(bore*.76),width,height);
                            g.Restore(saved);
                        } else if(stage==9)g.DrawImageUnscaled(layers[name[j]+"-shoot"],0,0);
                        else if(stage>0)DrawShoot(g,j,Ease(stage/9.0),0);
                        if(stage>0)g.DrawImageUnscaled(layers[name[j]+"-lip"],0,0);
                        if(j==0)foreach(string part in new[]{"brow","eye-left","eye-right"})
                            g.DrawImageUnscaled(layers[part],0,0);
                        using(Bitmap trimmed=tile.Clone(new Rectangle(left[i],top,w,h),PixelFormat.Format32bppArgb))
                            atlas.DrawImageUnscaled(trimmed,stage*w,i*h);
                    }
                }
            }
            using(Bitmap foot=layers["base"].Clone(new Rectangle(32,264,320,96),PixelFormat.Format32bppArgb))
                atlas.DrawImageUnscaled(foot,0,3*h);
            Save(parts,"tube-parts");
            for(int count=0;count<=3;count++){
                using(Bitmap pose=new Bitmap(384,384))
                using(Graphics g=G(pose)){
                    foreach(int i in new[]{0,2,1}){
                        int stage=i<count?rocketStage:9;
                        g.DrawImage(parts,new Rectangle(left[i],top,w,h),new Rectangle(stage*w,i*h,w,h),GraphicsUnit.Pixel);
                    }
                    g.DrawImageUnscaled(layers["base"],0,0);
                    poses.DrawImage(pose,count*192,0,192,192);
                }
            }
            Save(comparison,"firecracker-loads");
        }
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
        FirecrackerParts();
        Sheet("loads",8,4,0,false); Sheet("idle",20,5,10,false);
        Sheet("aim",8,4,24,false); Sheet("volley",20,5,24,false); Sheet("reload",16,4,24,false);
        Sheet("launch",8,4,24,true); Sheet("impact",12,4,24,true);
        Icons();
        AssemblySheet();
        var meta=new {
            scale=4, animations=tracks, bits=new {center=1,left=2,right=4},
            openings=Array.ConvertAll(openings,point=>new[]{point.X,point.Y}),
            assembly=new {canvas=new[]{384,384},layers=layerOrder.ConvertAll(id=>"parts/"+id+".png")},
            shots=new[]{new {frame=0,tube=1},new {frame=6,tube=0},new {frame=12,tube=2}},
            ammo=new {size=new[]{56,96},center=new[]{28,48},shootWidth,exposed,launchOffset=9},
            flightMs=new {rise=440,hidden=190,fall=400}
        };
        File.WriteAllText(Out+"atlas.json",new JavaScriptSerializer().Serialize(meta)+"\n");
    }
}
