using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Text;

static partial class Pack {
    // All three columns use the same zoom for a given row.
    static void Detail(Graphics g, Bitmap part, int x, int y, float zoom) {
        byte[] data=Pixels(part);
        int l=part.Width,t=part.Height,r=-1,b=-1;
        for(int i=0;i<data.Length;i+=4){
            if(data[i+3]<32)continue;
            int px=i/4%part.Width,py=i/4/part.Width;
            l=Math.Min(l,px);r=Math.Max(r,px);t=Math.Min(t,py);b=Math.Max(b,py);
        }
        if(r<l)throw new InvalidOperationException("Empty assembly layer");
        Rectangle src=Rectangle.Intersect(new Rectangle(0,0,part.Width,part.Height),
            Rectangle.FromLTRB(l-1,t-1,r+2,b+2));
        float w=src.Width*zoom,h=src.Height*zoom;
        g.DrawImage(part,new RectangleF(x-w/2,y-h/2,w,h),src,GraphicsUnit.Pixel);
    }

    static void AssemblySheet() {
        using(var sheet=new Bitmap(1340,800))
        using(Graphics g=G(sheet))
        using(var ink=new SolidBrush(Color.FromArgb(38,59,43)))
        using(var muted=new SolidBrush(Color.FromArgb(81,101,79)))
        using(var panel=new SolidBrush(Color.FromArgb(226,234,209)))
        using(var rule=new Pen(Color.FromArgb(201,210,187)))
        using(var title=new Font("Microsoft YaHei",36,FontStyle.Bold,GraphicsUnit.Pixel))
        using(var heading=new Font("Microsoft YaHei",23,FontStyle.Bold,GraphicsUnit.Pixel))
        using(var body=new Font("Microsoft YaHei",18,FontStyle.Regular,GraphicsUnit.Pixel))
        using(var centered=new StringFormat{Alignment=StringAlignment.Center,LineAlignment=StringAlignment.Center})
        using(var ready=Plant("loads",0,7)){
            g.Clear(Color.FromArgb(248,248,238));
            g.TextRenderingHint=TextRenderingHint.AntiAliasGridFit;
            g.DrawString("黄金间碧竹",title,ink,38,22);
            g.DrawString("三联装竹子迫击炮",body,muted,262,39);
            g.DrawLine(rule,40,90,1300,90);
            g.FillRectangle(panel,40,114,450,644);
            g.DrawString("满装合成",heading,ink,64,135);
            g.DrawImage(ready,new Rectangle(45,163,438,438));
            g.DrawLine(rule,67,617,463,617);
            g.DrawImage(ready,new Rectangle(82,632,96,96));
            g.DrawString("草坪尺寸",heading,ink,202,647);
            g.DrawString("96 × 96 px",body,muted,204,686);
            g.DrawString("装配分件",heading,ink,525,135);
            int[] col={776,995,1214};
            string[] tubes={"left","center","right"};
            string[] captions={"左筒","中筒","右筒"};
            for(int i=0;i<3;i++){
                g.DrawString(captions[i],body,muted,new PointF(col[i],206),centered);
                Detail(g,layers[tubes[i]+"-stem"],col[i],322,.77f);
                Detail(g,layers[tubes[i]+"-shoot"],col[i],461,1);
                Detail(g,layers[tubes[i]+"-lip"],col[i],545,1);
            }
            g.DrawLine(rule,531,226,1300,226);
            g.DrawLine(rule,531,419,1300,419);
            g.DrawLine(rule,531,507,1300,507);
            g.DrawLine(rule,531,582,1300,582);
            g.DrawString("竹身",body,ink,533,307);
            g.DrawString("装填笋",body,ink,533,448);
            g.DrawString("筒口前缘",body,ink,533,531);
            g.DrawString("附属件",body,ink,533,648);
            Detail(g,layers["sprig"],col[0],656,.95f);
            using(var face=new Bitmap(384,384)){
                using(Graphics fg=G(face))foreach(string key in new[]{"brow","eye-left","eye-right"})
                    fg.DrawImageUnscaled(layers[key],0,0);
                Detail(g,face,col[1],656,1.5f);
            }
            Detail(g,layers["base"],col[2],656,.60f);
            string[] details={"左侧叶枝","眉、左眼、右眼","底叶"};
            for(int i=0;i<3;i++)g.DrawString(details[i],body,muted,new PointF(col[i],728),centered);
            sheet.Save(Root+"assembly.png",ImageFormat.Png);
        }
    }
}
