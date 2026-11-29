"""Evidence-based illustrated Vietnamese project report, generated from repository artifacts."""
from pathlib import Path
from collections import defaultdict
import csv, json, math, re, hashlib, io
from xml.sax.saxutils import escape
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.platypus import (BaseDocTemplate, PageTemplate, Frame, Paragraph, Table,
    TableStyle, Image, Spacer, PageBreak, KeepTogether)
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.graphics.shapes import Drawing, Rect, Line, String, Polygon, Circle, PolyLine
from reportlab.graphics import renderPDF
from PIL import Image as PILImage, ImageOps, ImageDraw
import pymupdf as fitz

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
OUT=HERE/'BAO_CAO_DO_AN_AGENT_BAO_CAO.pdf'
SOURCE_PDF=HERE/'BAO_CAO_DO_AN_CO_HINH_ANH_DA_CHINH_SUA.pdf'
QA=HERE/'qa'; QA.mkdir(parents=True,exist_ok=True)
for name,file in [('TNR','times.ttf'),('TNR-Bold','timesbd.ttf'),('TNR-Italic','timesi.ttf')]:
    pdfmetrics.registerFont(TTFont(name,str(Path('C:/Windows/Fonts')/file)))
pdfmetrics.registerFontFamily('TNR',normal='TNR',bold='TNR-Bold',italic='TNR-Italic',boldItalic='TNR-Bold')
BLUE=colors.HexColor('#285e7c'); GREEN=colors.HexColor('#438570')
ORANGE=colors.HexColor('#bb7738'); RED=colors.HexColor('#a64b43')
GREY=colors.HexColor('#dce2e5'); LIGHT=colors.HexColor('#f2f5f6'); BLACK=colors.HexColor('#171b1e')
W=A4[0]-128
S={}
S['body']=ParagraphStyle('body',fontName='TNR',fontSize=14,leading=18.5,
    alignment=TA_JUSTIFY,firstLineIndent=17,spaceAfter=6,allowOrphans=0,allowWidows=0)
for n in ['h1','h2','caption','source','cell','code','cover','note']:
    S[n]=ParagraphStyle(n,parent=S['body'],firstLineIndent=0)
S['h1'].fontName='TNR-Bold';S['h1'].alignment=TA_CENTER;S['h1'].spaceAfter=12;S['h1'].keepWithNext=True
S['h2'].fontName='TNR-Bold';S['h2'].spaceBefore=4;S['h2'].spaceAfter=6;S['h2'].alignment=TA_LEFT;S['h2'].keepWithNext=True
S['caption'].alignment=TA_CENTER;S['caption'].fontName='TNR-Italic';S['caption'].leading=17;S['caption'].spaceAfter=5
S['source'].fontSize=12;S['source'].leading=15;S['source'].spaceAfter=7;S['source'].alignment=TA_LEFT
S['cell'].alignment=TA_LEFT;S['cell'].leading=16.5;S['cell'].spaceAfter=0
S['code'].alignment=TA_LEFT;S['code'].leading=17;S['code'].spaceAfter=0;S['code'].backColor=LIGHT
S['cover'].alignment=TA_CENTER;S['cover'].spaceAfter=12
S['note'].backColor=LIGHT;S['note'].borderPadding=7;S['note'].spaceBefore=5;S['note'].spaceAfter=8
S['toc']=ParagraphStyle('toc',fontName='TNR',fontSize=12,leading=15,spaceBefore=2)
S['catalog']=ParagraphStyle('catalog',fontName='TNR',fontSize=11.5,leading=14,spaceAfter=0)
S['catalogPage']=ParagraphStyle('catalogPage',fontName='TNR-Bold',fontSize=11.5,leading=14,alignment=TA_RIGHT)

def load(p):return json.loads((ROOT/p).read_text(encoding='utf8'))
ML=load('assets/ml/report.json'); SC=load('docs/reports/dataset-scale.json')
QUAL=load('docs/reports/dataset-quality.json'); TR=load('docs/reports/trajectory-benchmark.json')
AB=load('docs/reports/ablation-results.json'); METHODS=load('docs/reports/method-comparison.json')
HOLD=load('docs/reports/holdout-results.json')
with (ROOT/'datasets/v1/episodes.csv').open(encoding='utf8',newline='') as f: EP=list(csv.DictReader(f))
SCEN=['lead_brake','cutin','weave','passby','blind','squeeze','oncoming_edge']
VN=['Phanh gấp','Cắt ngang','Luồn lách','Đi ngang','Điểm mù','Chui khe','Ngược chiều']
source_text=[];figs=[];tabs=[];story=[]

def P(s,style='body'):
    source_text.append(str(s))
    return Paragraph(escape(str(s)).replace('\n','<br/>'),S[style])
def add(s,style='body'):story.append(P(s,style))
def head(s):add(s,'h2')
def page(s):
    if story:story.append(PageBreak())
    add(s,'h1')
def cap(n,s,src=None):
    figs.append((n,s));add(f'Hình {n}. {s}','caption')
    if src:add('Nguồn: '+src,'source')
def table(n,title,headers,rows,widths=None):
    tabs.append((n,title))
    data=[[Paragraph('<b>'+escape(str(h))+'</b>',S['cell']) for h in headers]]+[[P(v,'cell') for v in row] for row in rows]
    t=Table(data,colWidths=[W*x for x in widths] if widths else [W/len(headers)]*len(headers),repeatRows=1)
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),LIGHT),('GRID',(0,0),(-1,-1),.35,GREY),
        ('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),5),
        ('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),3),('BOTTOMPADDING',(0,0),(-1,-1),3)]))
    story.append(t)
    if n!='Bìa':
        add(f'Bảng {n}. {title}','caption')
    story.append(Spacer(1,7))
def photo(path,height=190):
    path=ROOT/path
    im=PILImage.open(path);w,h=im.size;im.close()
    scale=min(W/w,height/h)
    story.append(Image(str(path),width=w*scale,height=h*scale,hAlign='CENTER'))

def catalog_table(entries):
    data=[]
    for label,title,pageno in entries:
        data.append([Paragraph(escape(f'{label}. {title}'),S['catalog']), Paragraph(str(pageno),S['catalogPage'])])
    t=Table(data,colWidths=[W-34,34],repeatRows=0)
    t.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LINEBELOW',(0,0),(-1,-1),.25,GREY),
        ('LEFTPADDING',(0,0),(-1,-1),0),('RIGHTPADDING',(0,0),(-1,-1),0),
        ('TOPPADDING',(0,0),(-1,-1),3),('BOTTOMPADDING',(0,0),(-1,-1),3)]))
    return t

def pages_from_source(labels, shift=1):
    """Read caption locations from the unmodified PDF so catalogue pages match the final render."""
    source=fitz.open(SOURCE_PDF)
    pages={}
    for label,title in labels:
        needle=f'{label}. {title}'
        for number,p in enumerate(source,1):
            # The catalogue repeats every caption near the front; use the first
            # occurrence in the body instead of the catalogue entry.
            if number > 5 and needle in p.get_text():
                pages[(label,title)]=number+shift
                break
        else:
            raise ValueError(f'Không xác định được số trang cho: {needle}')
    return pages

def wrapped(s,maxwidth,size=12):
    lines=[]
    for para in str(s).split('\n'):
        line=''
        for word in para.split():
            if line and pdfmetrics.stringWidth(line+' '+word,'TNR',size)>maxwidth:
                lines.append(line);line=word
            else:line=(line+' '+word).strip()
        lines.append(line)
    return lines
def label(d,x,y,s,width=120,size=12,color=BLACK,center=True):
    ls=wrapped(s,width,size)
    for i,t in enumerate(ls):d.add(String(x,y+(len(ls)-1)*size*.56-i*size*1.12,t,fontName='TNR',fontSize=size,
        textAnchor='middle' if center else 'start',fillColor=color))
def box(d,x,y,w,h,s,fill=LIGHT,size=12):
    d.add(Rect(x,y,w,h,rx=4,ry=4,fillColor=fill,strokeColor=GREY,strokeWidth=.8))
    label(d,x+w/2,y+h/2-4,s,w-14,size)
def arrow(d,x1,y1,x2,y2,color=BLUE):
    d.add(Line(x1,y1,x2,y2,strokeColor=color,strokeWidth=1.3))
    a=math.atan2(y2-y1,x2-x1);l=6
    d.add(Polygon([x2,y2,x2-l*math.cos(a-.45),y2-l*math.sin(a-.45),
                   x2-l*math.cos(a+.45),y2-l*math.sin(a+.45)],fillColor=color,strokeColor=color))
def flow(labels,columns=2,height=215):
    d=Drawing(W,height);rows=math.ceil(len(labels)/columns);bw=(W-(columns-1)*30)/columns
    bh=min(58,(height-(rows-1)*24)/rows)
    coords=[]
    for i,s in enumerate(labels):
        r=i//columns;c=i%columns if r%2==0 else columns-1-i%columns
        x=c*(bw+30);y=height-(r+1)*bh-r*24
        box(d,x,y,bw,bh,s);coords.append((x,y,bw,bh))
    for (x,y,w,h),(x2,y2,w2,h2) in zip(coords,coords[1:]):
        if y==y2:arrow(d,x+w if x2>x else x,y+h/2,x2 if x2>x else x2+w2,y2+h2/2)
        else:arrow(d,x+w/2,y,x2+w2/2,y2+h2)
    return d

def architecture():
    d=Drawing(W,300);bw=(W-26)/2
    box(d,W/2-90,251,180,42,'Người dùng và cấu hình',size=13)
    box(d,0,174,bw,49,'Nhánh thành phố 3D\ncity-core / city-adas')
    box(d,bw+26,174,bw,49,'Nhánh kịch bản ADAS\nsim.js / runHeadless')
    arrow(d,W/2,251,bw/2,223);arrow(d,W/2,251,bw+26+bw/2,223)
    box(d,0,93,bw,50,'Tuyến, giao thông, cảnh 3D\nKhông sinh dataset v1')
    box(d,bw+26,93,bw,50,'CSV + JSONL + manifest\nDataset kịch bản v1')
    arrow(d,bw/2,174,bw/2,143);arrow(d,bw+26+bw/2,174,bw+26+bw/2,143)
    box(d,bw+26,8,bw,55,'Đánh giá ADAS / Quỹ đạo / ML\nJSON báo cáo và giao diện')
    arrow(d,bw+26+bw/2,93,bw+26+bw/2,63)
    return d
def bars(labels,series,maxval=100,height=220,unit='%'):
    d=Drawing(W,height);left=94;bottom=42;top=height-22;pw=W-left-25;ph=top-bottom
    for k in range(6):
        x=left+pw*k/5;d.add(Line(x,bottom,x,top,strokeColor=GREY,strokeWidth=.5))
        d.add(String(x,bottom-15,f'{maxval*k/5:g}',textAnchor='middle',fontName='TNR',fontSize=10))
    band=ph/len(labels);barh=min(11,band/(len(series)+1))
    for i,l in enumerate(labels):
        y=top-(i+.5)*band
        label(d,left-6,y-3,l,85,11,center=False) if False else None
        d.add(String(left-7,y-3,l,textAnchor='end',fontName='TNR',fontSize=11))
        for j,(name,values,col) in enumerate(series):
            yy=y+((len(series)-1)/2-j)*(barh+1)
            d.add(Rect(left,yy-barh/2,max(.6,pw*values[i]/maxval),barh,fillColor=col,strokeColor=None))
    x=left
    for name,_,col in series:
        d.add(Rect(x,6,9,9,fillColor=col,strokeColor=None));d.add(String(x+13,6,name,fontName='TNR',fontSize=11));x+=100
    d.add(String(W-3,bottom-15,unit,textAnchor='end',fontName='TNR',fontSize=10))
    return d
def lineplot(series,xmin,xmax,ymin,ymax,height=220,xlabel='',ylabel=''):
    d=Drawing(W,height);lx=48;by=42;pw=W-lx-16;ph=height-by-27
    for i in range(5):
        y=by+ph*i/4;v=ymin+(ymax-ymin)*i/4
        d.add(Line(lx,y,lx+pw,y,strokeColor=GREY,strokeWidth=.5));d.add(String(lx-6,y-3,f'{v:.2g}',fontName='TNR',fontSize=11,textAnchor='end'))
        x=lx+pw*i/4;v=xmin+(xmax-xmin)*i/4
        d.add(String(x,by-14,f'{v:.2g}',fontName='TNR',fontSize=11,textAnchor='middle'))
    d.add(Line(lx,by,lx,by+ph,strokeColor=BLACK));d.add(Line(lx,by,lx+pw,by,strokeColor=BLACK))
    for name,points,col in series:
        ps=[]
        for x,y in points:ps.extend([lx+(x-xmin)/(xmax-xmin)*pw,by+(y-ymin)/(ymax-ymin)*ph])
        if len(ps)>=4:d.add(PolyLine(ps,strokeColor=col,strokeWidth=1.8))
    xx=lx
    for name,_,col in series:
        d.add(Line(xx,9,xx+12,9,strokeColor=col,strokeWidth=2));d.add(String(xx+17,6,name,fontName='TNR',fontSize=11));xx+=130
    d.add(String(W-10,by-29,xlabel,fontName='TNR',fontSize=11,textAnchor='end'))
    d.add(String(0,height-13,ylabel,fontName='TNR',fontSize=11))
    return d

def scenario_plate():
    d=Drawing(W,250)
    items=[('Phanh gấp','lead_brake'),('Cắt ngang','cutin'),('Luồn lách','weave'),('Đi ngang an toàn','passby'),('Điểm mù','blind'),('Chui khe','squeeze'),('Ngược chiều','oncoming_edge')]
    for i,(name,code) in enumerate(items):
        c=i%4;r=i//4;x=c*(W/4);y=250-(r+1)*122
        d.add(Rect(x+3,y+23,W/4-8,93,fillColor=LIGHT,strokeColor=GREY))
        d.add(Line(x+W/8,y+25,x+W/8,y+114,strokeColor=GREY,strokeDashArray=[4,4]))
        ex=x+W/8+12;ey=y+36
        d.add(Rect(ex,ey,14,26,fillColor=BLUE,strokeColor=None))
        ox=x+W/8-15;oy=y+83
        if code=='blind':oy=y+34
        if code=='squeeze':ox=x+W/8+2;oy=y+50
        if code=='oncoming_edge':ox=x+W/8+30
        d.add(Rect(ox,oy,7,16,fillColor=ORANGE,strokeColor=None))
        if code=='lead_brake':d.add(Line(ox-3,oy+4,ox+10,oy+4,strokeColor=RED,strokeWidth=3))
        if code in ['cutin','squeeze']:arrow(d,ox+4,oy-1,ex+6,oy-18,ORANGE)
        elif code=='oncoming_edge':arrow(d,ox+4,oy-1,ex+7,oy-25,ORANGE)
        elif code=='weave':
            d.add(PolyLine([ox,oy,ox+18,oy-15,ox-5,oy-30,ox+19,oy-45],strokeColor=ORANGE,strokeWidth=1.5))
        elif code=='blind':arrow(d,ex+7,ey+25,ox+3,ey+44,BLUE)
        else:arrow(d,ox+4,oy+16,ox+4,oy+27,ORANGE)
        label(d,x+W/8,y+7,name,W/4-8,11)
    label(d,W*.875,51,'Sơ đồ khái niệm\nKhông theo tỷ lệ\nXanh: ego\nCam: đối tượng',W/4-10,11)
    return d
def geometry():
    d=Drawing(W,222);cx=W/2
    d.add(Rect(cx-72,10,144,204,fillColor=LIGHT,strokeColor=GREY))
    d.add(Line(cx,10,cx,214,strokeColor=GREY,strokeDashArray=[5,4]))
    d.add(Rect(cx-20,62,40,68,fillColor=BLUE,strokeColor=None))
    d.add(Rect(cx-68,36,45,65,fillColor=colors.HexColor('#dcebe6'),strokeColor=GREEN))
    d.add(Rect(cx+23,36,45,65,fillColor=colors.HexColor('#dcebe6'),strokeColor=GREEN))
    d.add(Rect(cx-22,151,44,29,fillColor=ORANGE,strokeColor=None))
    arrow(d,cx+4,131,cx+4,150,RED)
    label(d,58,172,'Phía trước:\nTTC và a_req',110,12)
    arrow(d,109,170,cx-27,165)
    label(d,65,63,'Vùng BSW\ntrái / phải',114,12)
    arrow(d,116,64,cx-70,64)
    label(d,W-69,111,'Xe ego',95,12);arrow(d,W-117,112,cx+24,104)
    label(d,W-70,42,'Hộp song song trục\nChỉ minh họa',130,11)
    return d
def reuse():
    d=Drawing(W,230);box(d,W/2-112,172,224,49,'Một dataset có nguồn gốc\nCSV + JSONL + manifest',size=13)
    for x,t,b in [(0,'Đánh giá ADAS','Ghép seed\nVa chạm / FCW / AEB'),(W/3,'Dự báo quỹ đạo','Vị trí tương lai\nADE / FDE'),(2*W/3,'Dự báo va chạm','Nhãn trong 1 giây\nPrecision / Recall / AP')]:
        bw=W/3-10;box(d,x,91,bw,44,t);box(d,x,8,bw,62,b)
        arrow(d,W/2,172,x+bw/2,135);arrow(d,x+bw/2,91,x+bw/2,70)
    return d
def quality_chart():
    d=Drawing(W,180);n=4200
    for j,(name,vals,cols) in enumerate([
        ('Theo split',[2940,840,420],[BLUE,GREEN,ORANGE]),
        ('Theo nhãn',[1514,2686],[RED,GREEN])]):
        y=125-j*70;d.add(String(0,y+20,name,fontName='TNR-Bold',fontSize=12));x=0
        for v,col in zip(vals,cols):
            w=W*v/n;d.add(Rect(x,y-10,w,24,fillColor=col,strokeColor=None));label(d,x+w/2,y-4,str(v),w-6,12,colors.white);x+=w
    d.add(String(0,22,'Split: train / validation / test. Nhãn: va chạm / không va chạm.',fontName='TNR',fontSize=12))
    return d
def heatmap():
    d=Drawing(W,206);rows=['vn','Bỏ ngang','Bỏ đệm/hệ số','Bỏ xác nhận','Bỏ BSW'];keys=['vn','vn_without_lateral','vn_without_moto_buffer','vn_without_fast_confirmation','vn_without_moto_bsw'];scs=['cutin','weave','blind']
    for j,s in enumerate(['Cắt ngang','Luồn lách','Điểm mù']):label(d,185+j*94,191,s,90,12)
    for i,(r,key) in enumerate(zip(rows,keys)):
        y=151-i*32;label(d,2,y+9,r,135,12,center=False)
        for j,sc in enumerate(scs):
            v=next(x['collision_rate']*100 for x in AB['rows'] if x['scenario']==sc and x['variant']==key)
            fill=colors.Color(.94,.98-.005*v,.98-.006*v)
            d.add(Rect(140+j*94,y,88,27,fillColor=fill,strokeColor=colors.white));label(d,184+j*94,y+10,f'{v:.1f}%',82,12)
    return d

# 01
page('[CẦN BỔ SUNG: TÊN TRƯỜNG VÀ KHOA]')
add('BÁO CÁO ĐỒ ÁN\nĐỒ ÁN THỰC TẾ CÔNG NGHỆ Ô TÔ SỐ','cover')
story.append(Spacer(1,12))
add('MÔ PHỎNG XE AI TỰ ĐỘNG\nKẾT HỢP ADAS TRONG ĐIỀU KIỆN\nGIAO THÔNG VIỆT NAM','h1')
add('Hệ thống mô phỏng • Dataset đa nhiệm • Thực nghiệm tái lập','cover')
story.append(flow(['Mô phỏng thành phố 3D','Kịch bản ADAS','Dataset đa nhiệm'],3,115))
story.append(Spacer(1,10))
add('Giảng viên hướng dẫn: [CẦN BỔ SUNG: họ tên, học vị]','source')
table('Bìa','Thông tin nhóm thực hiện',['Thành viên','Mã sinh viên / lớp'],[
    ['[CẦN BỔ SUNG: sinh viên 1]','[CẦN BỔ SUNG]'],['[CẦN BỔ SUNG: sinh viên 2]','[CẦN BỔ SUNG]'],['[CẦN BỔ SUNG: sinh viên 3]','[CẦN BỔ SUNG]']],[.57,.43])
story.append(Spacer(1,38))
add('[CẦN BỔ SUNG: địa điểm và thời gian nộp]','cover')

# 02
page('LỜI CẢM ƠN VÀ TÓM TẮT')
head('Lời cảm ơn')
add('Nhóm thực hiện xin cảm ơn giảng viên hướng dẫn và các thầy cô thuộc [CẦN BỔ SUNG: khoa, trường] đã cung cấp kiến thức và định hướng cho đề tài. Nhóm mong nhận được góp ý về giả định mô hình, thiết kế kiểm thử và cách diễn giải kết quả. [CẦN BỔ SUNG: tên cá nhân, đơn vị thực sự hỗ trợ và điều chỉnh theo quá trình thực hiện.]')
head('Tóm tắt')
add('Đề tài xây dựng môi trường web để mô phỏng phương tiện và nghiên cứu hệ thống hỗ trợ lái trong các tình huống tương tác ô tô–xe máy. Sản phẩm gồm nhánh thành phố 3D minh họa hành trình và nhánh kịch bản ADAS dùng cho thực nghiệm tái lập. Bộ điều khiển quy tắc triển khai FCW, AEB và BSW, tập trung vào chuyển động ngang, vùng đệm xe máy và xác nhận mục tiêu. Dataset v1 có 4.200 lượt, 383.405 frame và được sử dụng cho đánh giá điều khiển, dự báo quỹ đạo và dự báo va chạm. Phép đo mở rộng đã đạt 21.000 lượt trên một máy. So sánh cấu hình ghi nhận cải thiện ở một số kịch bản nhưng cũng có can thiệp không mong muốn và điều kiện kém baseline tham chiếu. Đóng góp của đề tài nằm ở sản phẩm mô phỏng, tổ chức dữ liệu đa nhiệm và quy trình đánh giá có truy vết. Chưa xác lập thuật toán mới, tính đại diện thống kê cho giao thông Việt Nam hoặc hiệu quả trên xe thật. Ứng dụng trước mắt là giảng dạy, thực hành dữ liệu và kiểm thử thuật toán trong mô phỏng.')
head('Quy ước phạm vi')
add('AI trong tên đề tài chỉ sản phẩm tự quan sát trạng thái và ra quyết định trong mô phỏng. Điều khiển ADAS dùng quy tắc; mô hình học máy chạy ngoại tuyến, chưa phát lệnh phanh. off/base/vn là cấu hình nội bộ; base không đại diện cho ADAS của hãng xe. Các số liệu là kết quả lưu, không phải thực nghiệm mới chạy vào ngày biên soạn.','note')
add('Từ khóa: ADAS; xe máy; TTC; dataset tổng hợp; dự báo quỹ đạo; kiểm thử tái lập.','source')

# 03
page('MỤC LỤC')
toc=TableOfContents();toc.dotsMinLevel=0;toc.levelStyles=[S['toc']]
story.append(toc)

# 04 populated at end
page('DANH MỤC HÌNH')
index_position=len(story)
story.append(Spacer(1,1))

# 05
page('CHƯƠNG 1 BÀI TOÁN VÀ MỤC TIÊU')
add('Chương này chuyển mô tả đề tài thành các vấn đề có thể triển khai và kiểm tra. Mục tiêu là phân tích tương tác ô tô–xe máy bằng bằng chứng mô phỏng, không mặc định mọi cải tiến đều có lợi.')
head('1.1. Bối cảnh và vấn đề đặt ra')
add('Đối tượng nhỏ, dịch chuyển ngang và đi vào điểm mù có thể tạo xung đột mà phép tính tiếp cận dọc đơn giản chưa mô tả đủ. Dự án chọn cắt ngang, luồn lách và chui khe để khảo sát. Đây là lựa chọn kịch bản hướng tới giao thông có xe máy; chưa có khảo sát thực địa để xác nhận phân bố mật độ và hành vi ở Việt Nam.')
table('1.1','Vấn đề, câu hỏi kỹ thuật và đầu ra',['Vấn đề','Câu hỏi cần giải quyết','Đầu ra kiểm tra'],[
 ['Nguy cơ ngang','Chỉ xét chuyển động dọc có bỏ sót?','So sánh TTC, ablation'],
 ['Xe trong điểm mù','Có nhận xe nhỏ và chặn đổi làn?','Cờ BSW, kịch bản blind'],
 ['Can thiệp dư','Giảm va chạm có tăng phanh dư?','FCW/AEB tại passby'],
 ['Dữ liệu sử dụng lại','Một bộ có phục vụ nhiều bài toán?','Ba pipeline, metric riêng'],
 ['Tái lập và scale','Có tạo lại và tăng quy mô được?','Hash, đo thời gian/RSS']],[.25,.42,.33])
head('1.2. Mục tiêu tổng quát')
add('Xây dựng ứng dụng web có xe tự vận hành trong phạm vi mô phỏng, hỗ trợ quan sát và so sánh các quy tắc ADAS; đồng thời tạo dataset tổng hợp có schema, nguồn gốc và benchmark đa nhiệm. Người dùng mục tiêu là sinh viên, giảng viên và người thử nghiệm thuật toán.')
add('Tóm tắt: bài toán gồm sản phẩm, dữ liệu và thực nghiệm. Chất lượng phải đo bằng đầu ra có thể truy vết, không chỉ bằng giao diện trực quan.')

# 06
page('1.3. Kết quả cần đạt và phạm vi nghiệm thu')
table('1.2','Mục tiêu và tiêu chí xác nhận',['Mã','Kết quả cần đạt','Minh chứng hiện có'],[
 ['MT1','Chọn kịch bản/đích, quan sát xe và cảnh báo','index.html, city.html'],
 ['MT2','FCW/AEB/BSW có thể kiểm tra theo trạng thái','sim.js, tests, batch'],
 ['MT3','Dataset có nhãn, đơn vị và chia tập','CSV, JSONL, manifest'],
 ['MT4','Ít nhất hai bài toán tái sử dụng','ADAS, quỹ đạo, ML'],
 ['MT5','Có bằng chứng mở rộng số lượng','200/500/1.000 seed'],
 ['MT6','Có đối chứng, thất bại và giới hạn','Ablation, holdout, TTC/DRAC'],
 ['MT7','Người khác tái lập và sử dụng','Có gói/giao thức; chưa xác nhận ngoài nhóm']],[.12,.46,.42])
head('1.4. Phạm vi và các giả định')
add('Nhánh kịch bản dùng hộp xe và trạng thái mô phỏng; nhánh thành phố có lõi riêng. Dataset v1 chỉ sinh từ kịch bản. Chưa có nhận diện camera thật, mô hình lốp–mặt đường đầy đủ, học sâu điều khiển xe hoặc kiểm chứng trên phương tiện thật. Dữ liệu cùng seed giữa các mode là đối chứng ghép cặp, không phải các đầu vào độc lập.')
head('1.5. Phương pháp và yêu cầu chất lượng')
add('Quy trình gồm phân tích mã, mô hình hóa, chạy có seed, lưu artifact và phân tích đánh đổi. Lõi tách DOM để dùng trên web và Node.js; metadata/hash hỗ trợ truy vết. Hiệu năng phải kèm máy và giao thức đo. Đánh giá người dùng cần tác vụ, thời gian và lỗi thực tế; chưa có số liệu để gọi công cụ đã được nghiệm thu giảng dạy.')
add('Đây là mô phỏng, chưa kiểm chứng trên xe thật. Việc có mã/test không đồng nghĩa toàn bộ chức năng hiện tại đều đạt. [CẦN BỔ SUNG: biên bản nghiệm thu, cấu hình máy và xác nhận giảng viên.]','note')

# 07
page('CHƯƠNG 2 CƠ SỞ LÝ THUYẾT')
add('Chương này xác định thuật ngữ và giả định cần thiết để đọc thuật toán. Các công thức là mô hình tham chiếu, không phải chứng nhận an toàn.')
head('2.1. Các mức SAE và kiến trúc chức năng')
table('2.1','Tóm tắt mức tự động hóa theo SAE [1]',['Mức','Vai trò của hệ thống và người dùng'],[
 ['L0','Người lái thực hiện; có thể có cảnh báo/can thiệp ngắn.'],['L1','Hỗ trợ dọc hoặc ngang; người lái giám sát.'],
 ['L2','Hỗ trợ cả dọc và ngang; người lái tiếp tục giám sát.'],['L3','Lái có điều kiện; người dùng sẵn sàng tiếp quản.'],
 ['L4','Thực hiện cả dự phòng trong miền thiết kế.'],['L5','Tự động hóa đầy đủ, không giới hạn như miền L4.']],[.12,.88])
add('Cảm biến → nhận thức → ra quyết định → điều khiển là cách phân rã chức năng. Dự án thay khâu nhận thức bằng trạng thái mô phỏng. Việc xe tự chạy hoặc có AEB không đủ để gán cấp SAE cho toàn hệ thống.')
head('2.2. TTC, phanh và giới hạn gia tốc')
add('TTC = d / Δv, với Δv = vₑ − vₒ > 0.   (2.1)','caption')
add('d_stop = v₀tᵣ + v₀²/(2b).   (2.2)','caption')
add('a_req = Δv²/[2 max(d, 0,1)];   j = Δa/Δt.   (2.3)','caption')
add('d là khoảng hở thân xe (m); vₑ, vₒ, v₀ là vận tốc (m/s); tᵣ là thời gian phản ứng (s); b là độ lớn giảm tốc (m/s²); TTC tính bằng s, jerk j bằng m/s³. Công thức dừng giả định b không đổi và bỏ qua biến đổi bám. Lõi dùng TTC hình học hai chiều theo bước 0,05 s và giới hạn jerk; không chỉ áp dụng Công thức (2.1).')
add('ADAS: hỗ trợ lái nâng cao; FCW: cảnh báo va chạm phía trước; AEB: phanh khẩn cấp tự động; BSW: cảnh báo điểm mù; ML: học máy; AP: Average Precision; ADE/FDE: sai số quỹ đạo trung bình/cuối.','source')

# 08
page('2.3. Nghiên cứu liên quan và định vị đóng góp')
add('Các thành phần TTC, dự báo quỹ đạo và mô phỏng lái tự động đã có tiền lệ. Bảng 2.2 xác định quan hệ với nguồn gốc để không đồng nhất đóng góp sản phẩm với phát minh thuật toán.')
table('2.2','Nguồn đối chiếu và giới hạn so sánh',['Nguồn','Nội dung liên quan','Định vị dự án'],[
 ['CARLA [3]','Nền tảng mô phỏng với môi trường/cảm biến cấu hình','Dự án web nhỏ hơn; không chạy CARLA'],
 ['SUMO SSM [4]','TTC và DRAC cho đánh giá xung đột','Dùng công thức tham chiếu; không tái lập SUMO'],
 ['nuScenes [5]','Dự báo vị trí tương lai từ dữ liệu agent','Có benchmark quỹ đạo tổng hợp; không nhập dữ liệu nuScenes'],
 ['Waymo WOD [6]','Interaction Prediction, Sim Agents, Scenario Generation','Phù hợp hướng bài toán; chưa đạt mức realism/benchmark tương ứng']],[.22,.39,.39])
head('2.4. Tính mới có thể bảo vệ')
add('Đóng góp hiện tại là gói tình huống ô tô–xe máy có seed, dataset trạng thái có nguồn gốc và chuỗi thực nghiệm ghép cặp để phân tích lợi ích cùng can thiệp dư. TTC hai chiều, vùng đệm và Random Forest không được nhận là thuật toán mới. Đối chiếu đề tài khóa trước cần tài liệu do khoa/giảng viên cung cấp; hiện chưa xác nhận không trùng.')
head('2.5. Phù hợp xu hướng công nghệ')
add('Dự báo tương tác, mô phỏng tác tử và sinh kịch bản là các hướng được thể hiện trong WOD Challenges 2025; trang chính thức năm 2026 vẫn duy trì leaderboard [6]. Đây là căn cứ định vị hướng nghiên cứu, không phải xác nhận đồ án đạt chuẩn công nghiệp. Nâng cấp phù hợp là tăng realism, giữ test ngoài miền và phát triển benchmark tái lập trước khi thêm mô hình phức tạp.')
add('Tóm tắt: giá trị khác biệt cần gắn với phạm vi triển khai và phép đo cụ thể; chưa xác lập tính mới thuật toán hoặc ưu thế so với ADAS thương mại.')

# 09
page('CHƯƠNG 3 KIẾN TRÚC VÀ WORKFLOW')
add('Chương này mô tả các thành phần và chuỗi xử lý để người đọc biết dữ liệu được tạo ở đâu, quyết định điều khiển đến từ đâu và kết quả nào có thể so sánh trực tiếp.')
head('3.1. Hai nhánh mô phỏng')
story.append(architecture());cap('3.1','Kiến trúc hệ thống và ranh giới hai nhánh','README.md; src/adas; src/city; sơ đồ tổng hợp từ mã.')
add('Hình 3.1 phân biệt nhánh thành phố và nhánh kịch bản. Thành phố dùng bản đồ, tuyến và cảnh 3D để minh họa hành trình. Kịch bản dùng sim.js và cùng API headless để thực nghiệm. Chỉ nhánh này sinh dataset v1. Không lấy tỷ lệ va chạm kịch bản để khẳng định xe trong thành phố đạt cùng chất lượng.')
head('3.2. Ranh giới dữ liệu và điều khiển')
add('Điều khiển ADAS đọc trạng thái và tính lệnh theo quy tắc. Python chỉ đọc dữ liệu đã xuất để huấn luyện và tạo báo cáo. report.json được giao diện ML hiển thị; models.pkl chưa nối tới AEB. Nhánh thành phố vẫn kiểm tra khoảng trống hình học khi chọn off, nên off giữa hai nhánh không phải cùng một đối chứng.')

# 10
page('3.3. Workflow vận hành từng nhánh')
add('Hình 3.2 mô tả trình tự nhánh kịch bản. Đầu vào cần ghi đủ scenario, seed, mode và tùy chọn để có thể lặp lại. build() và step() dùng chung cho giao diện và chạy headless.')
story.append(flow(['Kịch bản + seed + mode','build(): khởi tạo trạng thái','step(): quan sát và tính ADAS','Phanh / chuyển động / va chạm','Lặp tới kết thúc lượt','CSV / JSONL / thống kê'],2,205));cap('3.2','Workflow nhánh kịch bản ADAS','src/adas/sim.js; tools/export_dataset.js.')
add('Hình 3.3 mô tả nhánh thành phố. Đổi đích tính lại tuyến từ giao lộ tiếp theo; không dịch xe về điểm đầu. Dữ liệu thành phố không được nhập vào v1.')
story.append(flow(['Chọn đích và chế độ','Tìm tuyến trên đồ thị','Đọc giao thông và ràng buộc','Đánh giá nguy cơ / điều khiển','Cập nhật xe và hiển thị 3D','Đến đích / dừng / đổi đích'],2,205));cap('3.3','Workflow nhánh thành phố 3D','docs/CITY_SIMULATOR.md; src/city/.')
add('Đầu ra vận hành là tuyến, trạng thái và chuyển động. Đầu ra đánh giá là kết quả lượt và báo cáo; hai loại cần được phân biệt khi nghiệm thu.','source')

# 11
page('3.4. Kịch bản và mục đích kiểm tra')
add('Hình 3.4 giúp đọc ý nghĩa bảy họ kịch bản. Các hình là sơ đồ khái niệm, không phải quỹ đạo đo và không theo tỷ lệ. Mã kịch bản tương ứng được liệt kê ở Bảng 3.1.')
story.append(scenario_plate());cap('3.4','Bảy tình huống tương tác ô tô–xe máy','Minh họa từ logic build(); không phải ảnh thực nghiệm.')
table('3.1','Kịch bản và chỉ tiêu trọng tâm',['Mã','Tình huống','Điều cần quan sát'],[
 ['lead_brake','Xe trước phanh','TTC, giảm tốc và va chạm'],['cutin','Xe máy cắt ngang','Lợi ích dự báo ngang'],
 ['weave','Xe máy luồn lách','Nhiều đối tượng, thất bại còn lại'],['passby','Đi ngang an toàn','Cảnh báo/phanh dư'],
 ['blind','Đổi làn có xe phía sau','BSW và chặn đổi làn'],['squeeze','Xe máy chui khe','Vùng đệm xe nhỏ'],
 ['oncoming_edge','Ngược chiều lấn làn','Xung đột hai chiều']],[.28,.32,.40])
add('Seed thay đổi tham số trong miền đã thiết kế; tăng seed không sinh thêm họ tình huống. Giao thông nền demo là tùy chọn, mặc định v1 không bật.','source')

# 12
page('3.5. FCW, AEB và BSW trong mô hình')
story.append(geometry());cap('3.5','Quan hệ hình học giữa vùng phía trước và điểm mù','Minh họa nguyên lý từ adas(); không phải vùng cảm biến thực.')
add('Hình 3.5 tách vùng nguy cơ phía trước và vùng cạnh/sau. FCW phát cảnh báo; AEB tạo lệnh phanh; BSW cung cấp cờ cho tài xế kịch bản blind. TTC dự báo thử chồng lấn hộp xe; a_req bổ sung trường hợp cần giảm tốc lớn. Trạng thái cảm biến có thể thêm nhiễu vị trí và trễ nhưng chưa có nhận diện hoặc che khuất.')
table('3.2','Những tham số khác nhau giữa base và vn',['Thành phần','base','vn'],[
 ['Dự báo ngang đối tượng','Không','Có'],['Đệm xe máy / hệ số TTC','0,1 m / 1,0','0,5 m / 1,3'],
 ['Xác nhận xe máy','0,4 s','0,1 s'],['Bề rộng tối thiểu BSW','1,2 m','0 m'],['Dự báo BSW','0 s','1 s']],[.48,.26,.26])
add('Ngưỡng FCW/AEB1/AEB2 cùng là 2,4/1,5/1,0 s. Lệnh AEB là −4 hoặc −8 m/s², có giới hạn jerk và giữ phanh 1 s. Tăng vùng đệm có thể giảm bỏ sót nhưng tăng can thiệp dư. Tóm tắt chương: kiến trúc và workflow cho phép xác định nơi phát sinh tác động và nơi đo kết quả.')

# 13
page('CHƯƠNG 4 TRIỂN KHAI PHẦN MỀM')
add('Chương này chỉ rõ mã thực hiện các bước đã thiết kế. HTML/CSS/JavaScript phục vụ web; Node.js ≥22 chạy công cụ; Three.js dựng thành phố; Python/scikit-learn phục vụ ML. Không có OpenCV hoặc CARLA trong pipeline triển khai hiện tại.')
table('4.1','Module và sản phẩm đầu ra',['Module','Trách nhiệm'],[
 ['src/adas/sim.js','build, step, adas, predictTTC, va chạm'],['src/city/','Đồ thị, hành trình, điều khiển và hiển thị'],
 ['tools/batch_test.js','Chạy hàng loạt, in thống kê'],['tools/export_dataset.js','CSV, JSONL, manifest; không ghi đè'],
 ['tools/ablation.js','Hoàn nguyên nhóm tham số để so sánh'],['tools/train_collision_ml.py','Đặc trưng, nhãn, train và report'],
 ['src/ml/report.js','Đọc JSON; bộ lọc không train lại']],[.45,.55])
head('4.1. Bước mô phỏng và đoạn mã quyết định')
add('DT = 1/60 s. step() cập nhật tài xế, ADAS, lệnh phanh, vận tốc và vị trí trước khi kiểm tra va chạm. Vận tốc dọc thông thường không âm; đối tượng ngược chiều được đánh dấu riêng. Hộp va chạm không quay theo thân xe.')
for s in ['if (out.ttc < c.fcw || out.areq > 2.5)', '  out.fcw = true;', 'if (out.ttc < c.aeb2 || out.areq > 5.5)', '  out.aeb = 2;', 'else if (out.ttc < c.aeb1 || out.areq > 3.5)', '  out.aeb = 1;']:add(s,'code')
add('Các ngưỡng là lựa chọn của dự án, chưa hiệu chỉnh theo hệ thống phanh thật. Mô phỏng dừng khi va chạm hoặc hết thời gian; việc dừng sớm ảnh hưởng nhãn tương lai và thống kê.','source')
add('Tóm tắt chương: lõi tách giao diện hỗ trợ tái lập; chất lượng vật lý và chức năng phải được kiểm tra ngoài việc có mã nguồn.')

# 14
page('4.2. Giao diện và thao tác sử dụng')
add('Hình 4.1 cho thấy trang kịch bản; Hình 4.2 cho thấy nhánh thành phố. Đây là ảnh giao diện đã lưu trong dự án ngày 06-11-2026; việc trang hiển thị không chứng minh mọi chức năng đều đạt kiểm thử.')
photo('docs/screenshots/adas-hud-1920x1080.png',215);cap('4.1','Giao diện mô phỏng và quan sát ADAS','Ảnh chụp giao diện ADAS được lưu trong docs/screenshots.')
photo('docs/screenshots/city-aligned-running.png',215);cap('4.2','Giao diện minh họa hành trình thành phố 3D','Ảnh chụp giao diện thành phố được lưu trong docs/screenshots.')
add('Chạy npm run dev rồi mở localhost:8765. Chọn kịch bản/seed/mode ở nhánh ADAS; chọn đích và bắt đầu hành trình ở thành phố. Tạm dừng và đổi tốc độ hiển thị phục vụ quan sát. Để đánh giá định lượng, dùng lệnh batch và lưu cấu hình thay vì đếm từ màn hình.','source')

# 15
page('CHƯƠNG 5 DATASET ĐA NHIỆM VÀ SCALE UP')
add('Chương này xem dataset như một sản phẩm kỹ thuật có thể đọc, tạo lại và tái sử dụng. Giá trị lâu dài phụ thuộc schema, nguồn gốc, kiểm tra và khả năng duy trì; không chỉ phụ thuộc số dòng dữ liệu.')
head('5.1. Hồ sơ dataset v1')
table('5.1','Thông tin định danh và phạm vi dữ liệu',['Thuộc tính','Giá trị / ý nghĩa'],[
 ['Tên và phiên bản','vn-adas-synthetic, v1.0.0'],['Quy mô','4.200 lượt; 383.405 frame; 1.296.293 actor-frame'],
 ['Thiết kế','7 kịch bản × 200 seed × 3 mode'],['Thời gian','DT = 1/60 s; lưu mỗi 6 bước (~10 Hz); có đầu/cuối'],
 ['Trạng thái','Ground truth tổng hợp; không phải quan sát camera'],['Định dạng','episodes.csv; trajectories.jsonl; manifest.json'],
 ['Phạm vi','Nhánh kịch bản; không gồm nhánh thành phố'],['Quyền phát hành','Chọn CC BY 4.0 dự kiến; quyền cấp phép chưa xác minh']],[.31,.69])
head('5.2. Schema và đơn vị')
add('CSV lưu episode_id, scenario, mode, seed, split, thời lượng, va chạm và chỉ số can thiệp. JSONL lưu t_s, cờ trạng thái và actors: actor_id, type, x_m, y_m, vx_mps, vy_mps, gia tốc dọc và kích thước. Tọa độ là tâm xe, x ngang và y dọc. ID ổn định trong mỗi lượt; không mặc định là cùng phương tiện giữa các lượt.')
add('TTC null hoặc ô TTC trống biểu diễn vô hạn/không có giá trị, không tự coi là mất dữ liệu. impact_longitudinal_kmh chỉ có ý nghĩa khi va chạm, là đại lượng tương đối dọc, không phải vận tốc va chạm 2D. Nhãn cuối lượt phụ thuộc mode điều khiển.','note')

# 16
page('5.3. Workflow tạo và kiểm tra dataset')
add('Hình 5.1 thể hiện các cổng kiểm tra trước khi dùng dữ liệu. Bộ sinh ghi tuần tự từng frame và từ chối ghi đè thư mục đã tồn tại; bộ dữ liệu dở dang không có manifest hợp lệ không được dùng cho benchmark.')
story.append(flow(['Chốt mã + cấu hình + seed','Chạy scenario × seed × mode','Ghi CSV / JSONL tuần tự','Tạo manifest và SHA-256','Kiểm hash, schema, thời gian','Kiểm nhãn và chia tập','Reader / cửa sổ theo episode','Benchmark + báo cáo phiên bản'],2,282));cap('5.1','Workflow kỹ thuật từ sinh dữ liệu đến benchmark','export_dataset.js; dataset/reader.js; audit_dataset.py.')
head('5.4. Kiểm tra nhiều lớp')
add('Reader kiểm hash, split và thứ tự thời gian. Báo cáo chất lượng kiểm lưới scenario–seed–mode, kích thước dương, actor ID, frame cuối và cờ trạng thái. Auditor Python không import sim.js, tự đối chiếu giao nhau hộp xe ở frame lưu. Đây là triển khai kiểm tra riêng; chưa phải một tổ chức ngoài nhóm xác nhận.')
add('Chia theo seed % 10: 0–6 train, 7–8 validation, 9 test. Mọi scenario/mode cùng seed vào cùng tập. Không cho cửa sổ vượt episode; không dùng kết quả cuối lượt làm đặc trưng đầu vào. Hash kiểm tính toàn vẹn byte, không chứng minh dữ liệu đúng vật lý hoặc đại diện thực tế.')

# 17
page('5.5. Ba bài toán tái sử dụng đã triển khai')
add('Hình 5.2 cho thấy cùng dữ liệu gốc được chuyển thành ba đơn vị phân tích khác nhau. Tái sử dụng không có nghĩa dùng chung nhãn hoặc gộp metric giữa các bài toán.')
story.append(reuse());cap('5.2','Một dataset phục vụ ba pipeline có chỉ tiêu riêng','Dataset v1; benchmark_trajectory.js; train_collision_ml.py.')
table('5.2','Hợp đồng đầu vào, nhãn và đánh giá',['Bài toán','Đầu vào và mục tiêu','Bằng chứng'],[
 ['Đánh giá ADAS','Ghép scenario+seed giữa mode; đo tác động điều khiển','CSV, ablation, holdout'],
 ['Quỹ đạo xe máy','Vị trí/vận tốc tại gốc → vị trí tương lai 0,5/1 s','ADE/FDE, hai baseline'],
 ['Va chạm trong 1 s','29 đặc trưng trạng thái → nhãn nhị phân; chỉ mode off','LR/RF/TTC, F1 và AP']],[.24,.48,.28])
head('5.6. Điều kiện tái sử dụng đúng')
add('Mỗi bài toán phải mô tả policy, chân trời và mẫu thiếu tương lai. Dự báo va chạm dùng mode off để tránh trộn nhãn dưới các chính sách. Dự báo quỹ đạo dùng mọi mode nhưng có phân nhóm. Các cửa sổ chồng lấn tương quan; episode kết thúc khi va chạm có thể làm thiếu tương lai và gây thiên lệch các mẫu còn lại.')
add('Đã có ba pipeline trong dự án, nhưng chưa có hồ sơ người ngoài nhóm dùng dataset cho nghiên cứu khác. Giá trị tái sử dụng kỹ thuật có bằng chứng; mức hữu ích với cộng đồng còn cần kiểm chứng.')

# 18
page('5.7. Chất lượng, đa dạng và nguy cơ rò rỉ')
story.append(quality_chart());cap('5.3','Phân bố số lượt theo split và nhãn toàn dataset','dataset-quality.json; tổng 4.200 lượt, gồm cả ba mode.')
add('Hình 5.3 mô tả bộ dữ liệu, không đo hiệu quả riêng một cấu hình. Có 1.514 lượt va chạm và 2.686 lượt không va chạm. Mỗi kịch bản có 600 lượt; mỗi mode 1.400 lượt. Số mẫu cân bằng theo kịch bản không bảo đảm cân bằng nhãn, actor hay frame.')
table('5.3','Độ đa dạng và giới hạn cần lưu ý',['Bằng chứng','Diễn giải đúng'],[
 ['1.400 chữ ký đầu vào khác nhau','Mỗi đầu vào lặp ba mode; không gọi 4.200 đầu vào độc lập.'],
 ['3.226 quỹ đạo vật lý khác nhau','974 lượt trùng ngoài bản đầu; có mode tạo cùng chuyển động.'],
 ['0 nhóm trùng chính xác xuyên tập','Theo chữ ký đã kiểm; chưa kiểm near-duplicate hoặc mọi rò rỉ.'],
 ['Một tốc độ ego ban đầu','13,9 m/s = 50,04 km/h; v1 chưa đa dạng tốc độ ego.'],
 ['7 họ kịch bản tổng hợp','Chưa có người đi bộ, thời tiết, camera thật hoặc hiệu chỉnh địa lý.']],[.40,.60])
add('Kiểm tra kỹ thuật chưa phát hiện lỗi theo các điều kiện đã cài đặt. Điều đó không xác nhận mọi hành vi đúng thực tế. Muốn tăng giá trị dữ liệu cần mở rộng miền tốc độ/mật độ/cảm biến và giữ riêng họ kịch bản để kiểm tra ngoài phân phối, thay vì chỉ tăng seed.')

# 19
page('5.8. Bằng chứng scale up thực tế')
vals=SC['rows']
story.append(lineplot([('Tạo dữ liệu',[(r['episodes']/1000,r['generation_s']) for r in vals],BLUE)],4,22,0,45,195,'Nghìn lượt','Thời gian tạo (s)'))
cap('5.4','Thời gian tạo theo quy mô đã đo','dataset-scale.json; một lần đo mỗi mức, không phải dự báo tuyến tính.')
table('5.4','Tài nguyên ở ba mức quy mô',['Seed / lượt','MB thập phân','Tạo (s)','RSS (MiB)'],[
 [f"{r['seeds']} / {r['episodes']:,}",f"{r['bytes']/1e6:.1f}",f"{r['generation_s']:.2f}",f"{r['peak_process_rss_mib']:.1f}"] for r in vals],[.31,.25,.20,.24])
add('Môi trường lưu: Windows x64, Node v24.21.0, Intel i5-11320H, 8 CPU logic, RAM 15,74 GiB. Mỗi mức chạy tuần tự trong tiến trình mới. Thời gian gồm mô phỏng, ghi file và băm; RSS đỉnh gồm tạo và xác minh của worker, không gồm tiến trình cha.')
add('Tăng 5 lần seed cho dung lượng khoảng 4,99 lần, thời gian lần đo 4,81 lần và RSS 1,71 lần. Tạo lại 200 seed có hash CSV/JSONL trùng v1. Đã chạy được tới 21.000 lượt trên máy này; chưa chứng minh khả năng phân tán, bộ nhớ hằng số hoặc thông lượng trên máy khác.')
add('Ghi tuần tự và băm từng khối 1 MiB hạn chế buffer lớn. Reader giữ một episode nhưng metadata vẫn tăng theo số lượt. Mỗi mức mới đo một lần; tải nền/cache chưa kiểm soát nên chưa có khoảng tin cậy hiệu năng.','source')

# 20
page('5.9. Giá trị lâu dài và lộ trình mở rộng')
add('Giá trị lâu dài đến từ khả năng hiểu và tái tạo dữ liệu sau khi thuật toán thay đổi. Hình 5.5 phân biệt nền tảng đã có với các cổng phát triển tiếp theo; đây là kế hoạch, không phải chức năng đã triển khai đầy đủ.')
story.append(flow(['Hiện có: schema + hash + reader','Giữ v1 bất biến, lưu báo cáo gốc','Đề xuất: changelog + tương thích','Mở rộng miền tốc độ / mật độ','Giữ test ngoài miền / ngoài họ','Đối chiếu dữ liệu thật có quyền','Xác nhận quyền và cấp phép','Người khác tái lập / ứng dụng'],2,265));cap('5.5','Lộ trình duy trì và mở rộng dataset','Đề xuất từ giới hạn quan sát; không phải roadmap đã nghiệm thu.')
head('5.10. Quản trị phiên bản và quyền sử dụng')
add('Đề xuất giữ bản v1 không sửa, ghi phiên bản schema, đơn vị, điều kiện sinh và quy tắc chuyển đổi khi thay trường. Thay controller phải sinh artifact mới và lưu hash, không gán hash mới cho kết quả lịch sử. Cần reader kiểm tương thích, tập fixture nhỏ và ví dụ cho từng bài toán. Chưa có bằng chứng toàn bộ chính sách này đã được triển khai.')
add('Hồ sơ rights-decision.json ghi đã chọn CC BY 4.0 dự kiến nhưng chủ thể có quyền cấp phép chưa xác minh; public_release_authorized=false. Không gọi dataset là dữ liệu mở đã phát hành. Model/texture 3D có hồ sơ quyền riêng và không thuộc CSV/JSONL. Tóm tắt chương: đã có đa nhiệm và scale số lượng; đa dạng thực chất, quyền và sử dụng độc lập là các phần còn phải hoàn thiện.')

# 21
page('CHƯƠNG 6 ĐÁNH GIÁ VÀ GIÁ TRỊ ỨNG DỤNG')
add('Chương này tập hợp các thực nghiệm, chỉ ra kết quả tốt và thất bại, sau đó đánh giá đóng góp theo từng tiêu chí. Không cộng các chiến dịch khác seed thành một phép kiểm độc lập duy nhất.')
head('6.1. Thiết kế và workflow thực nghiệm')
story.append(flow(['Chốt giả thuyết và tham số','Ghép scenario + seed + điều kiện','Chạy đối chứng và ablation','Thử seed tách biệt / nhiễu / tốc độ','Tính chỉ số và chênh lệch','Phân tích thất bại, lưu nguồn'],2,195));cap('6.1','Workflow đánh giá có đối chứng và truy vết','Các giao thức và JSON thực nghiệm lưu trong docs/reports/.')
table('6.1','Các chiến dịch lưu và vai trò',['Chiến dịch','Quy mô / seed','Vai trò'],[
 ['Dataset cơ bản','4.200 lượt; 1–200','off/base/vn'],['Ablation','9.800 lượt; 1–200','7 biến thể, cùng seed'],
 ['Holdout nội bộ','16.800 lượt; 10001–10200','3 mode × 4 điều kiện'],['Tham chiếu TTC/DRAC','28.000 lượt; 20001–20200','5 phương pháp × 4 điều kiện']],[.30,.37,.33])
add('Tỷ lệ va chạm tính theo lượt. Thời gian FCW/AEB là tổng thời gian bật trung bình tới khi kết thúc. Độ giảm va chạm phải ghi điểm phần trăm nếu lấy hiệu hai tỷ lệ. Cùng seed ghép đầu vào; sau can thiệp, các phương pháp có thể có quỹ đạo khác. Phép bootstrap 2.000 lần trong báo cáo tham chiếu là pointwise, chưa điều chỉnh nhiều so sánh.')

# 22
page('6.2. Kết quả ADAS từ dataset v1')
agg={}
for sc in SCEN:
 for mode in ['off','base','vn']:
    rows=[r for r in EP if r['scenario']==sc and r['mode']==mode]
    agg[sc,mode]={'collision':100*sum(int(r['collision']) for r in rows)/len(rows),
                 'fcw':sum(float(r['fcw_s']) for r in rows)/len(rows),'aeb':sum(float(r['aeb_s']) for r in rows)/len(rows)}
story.append(bars(VN,[(m,[agg[s,m]['collision'] for s in SCEN],c) for m,c in [('off',GREY),('base',ORANGE),('vn',BLUE)]],height=245))
cap('6.2','Tỷ lệ va chạm của ba cấu hình trong v1','Tính từ episodes.csv; mỗi nhóm 200 lượt; mode theo manifest.')
table('6.2','Va chạm và can thiệp ở cấu hình vn',['Kịch bản','base (%)','vn (%)','FCW/AEB vn (s)'],[
 [s,f"{agg[s,'base']['collision']:.1f}",f"{agg[s,'vn']['collision']:.1f}",f"{agg[s,'vn']['fcw']:.3f} / {agg[s,'vn']['aeb']:.3f}"] for s in SCEN],[.30,.18,.18,.34])
add('Hình 6.2 và Bảng 6.2 cho thấy cutin giảm từ 78,5% xuống 0,5%, weave từ 22,5% xuống 7,0%. passby không va chạm ở mọi mode nhưng vn vẫn phanh trung bình khoảng 0,468 s/lượt. Không gọi đó là xác suất báo nhầm theo sự kiện cho mọi kịch bản; đây là chỉ báo can thiệp dư trong passby.')

# 23
page('6.3. Ablation và đánh đổi can thiệp')
story.append(heatmap());cap('6.3','Tỷ lệ va chạm khi hoàn nguyên nhóm cải tiến','ablation-results.json; 200 seed/nhóm; số trong ô là %.')
add('Hình 6.3 chỉ ra tác động phụ thuộc kịch bản. Ở cutin, bỏ dự báo ngang đưa tỷ lệ từ 0,5% lên 63,0%. Hoàn nguyên vùng đệm/hệ số làm weave tăng từ 7,0% lên 15,5%. Hoàn nguyên BSW làm blind tăng từ 0% lên 100%; kết quả bao gồm phản ứng tài xế chặn đổi làn, không phải cảm biến BSW độc lập.')
head('6.3.1. Kết quả không thuận lợi cũng cần giữ')
add('Ở weave, bỏ dự báo ngang có tỷ lệ 6,5%, thấp hơn 7,0% của vn đầy đủ. Chênh lệch mô tả 0,5 điểm phần trăm không chứng minh thành phần luôn có hại hoặc có lợi. Các biến thể có tương tác; ablation không phải bật/tắt độc lập toàn bộ FCW, AEB và BSW.')
story.append(bars(['vn đầy đủ','Bỏ ngang','Bỏ đệm/hệ số'],[('AEB s/lượt',[next(r['aeb_mean_s'] for r in AB['rows'] if r['scenario']=='passby' and r['variant']==v) for v in ['vn','vn_without_lateral','vn_without_moto_buffer']],ORANGE)],maxval=.5,height=145,unit='s'))
cap('6.4','Thời gian AEB trong kịch bản passby','ablation-results.json; không phải false-positive rate theo sự kiện.')
add('Vùng đệm và dự báo ngang tăng bảo thủ có thể giúp phát hiện sớm nhưng cũng gây phanh dư. Kết quả yêu cầu tối ưu nhiều mục tiêu thay vì chỉ giảm số va chạm.')

# 24
page('6.4. Đối chứng mạnh hơn và độ bền vững')
refs=['base','ttc1d_drac','ttc2d_drac','vn'];names=['base','TTC1D','TTC2D','vn']
table('6.3','Va chạm trên 200 lượt ở điều kiện mặc định',['Kịch bản']+names,[[s]+[next(str(r['collisions']) for r in METHODS['rows'] if r['condition']=='nominal' and r['scenario']==s and r['method']==m) for m in refs] for s in SCEN],[.30,.16,.18,.18,.18])
add('Bảng 6.3 dùng seed 20001–20200, khác v1 nên không so từng số đếm trực tiếp với Bảng 6.2. Hai baseline tham chiếu được tự triển khai từ công thức TTC/DRAC, có chung BSW lấy từ vn. Không chạy SUMO, không tái lập đầy đủ hệ thống của bài báo hoặc hãng xe.')
cond=['Mặc định / weave','Trễ-nhiễu / phanh','65 km/h / cutin']
pairs=[('nominal','weave'),('delayed_noisy','lead_brake'),('speed_65','cutin')]
series=[]
for m,c in [('ttc2d_drac',GREEN),('vn',BLUE)]:
 series.append(('TTC2D' if m!='vn' else 'vn',[next(r['collisions']/2 for r in METHODS['rows'] if r['condition']==a and r['scenario']==b and r['method']==m) for a,b in pairs],c))
story.append(bars(cond,series,maxval=50,height=185));cap('6.5','Cải thiện và thất bại khi so với TTC 2D + DRAC','method-comparison.json; tỷ lệ %, 200 lượt/nhóm.')
add('Ở trễ 0,2 s/nhiễu 0,15 m với lead_brake: TTC2D có 5 va chạm, vn 37. Ở 65 km/h/cutin: TTC2D 54, vn 94. Hai phản ví dụ bác bỏ nhận định vn luôn tốt hơn. Holdout 16.800 lượt cũng chỉ là kiểm tra nội bộ cùng bộ sinh, chưa phải kiểm chứng ngoài nhóm.')

# 25
page('6.5. Benchmark dự báo quỹ đạo xe máy')
add('Hình 6.6 minh họa sai số ADE và FDE: ADE trung bình khoảng cách Euclid tại các mốc tương lai; FDE là sai số ở mốc cuối. Cả hai tính bằng mét, không đồng nhất với tỷ lệ va chạm.')
d=Drawing(W,155)
points=[(40,40),(120,65),(200,80),(280,112),(380,128)];pred=[(40,40),(120,58),(200,72),(280,86),(380,103)]
d.add(PolyLine([v for p in points for v in p],strokeColor=BLUE,strokeWidth=2));d.add(PolyLine([v for p in pred for v in p],strokeColor=ORANGE,strokeWidth=2))
for p,q in zip(points[1:],pred[1:]):d.add(Line(*p,*q,strokeColor=GREY,strokeWidth=1.2))
label(d,160,131,'Thực tế mô phỏng',170,12,color=BLUE);label(d,210,29,'Quỹ đạo dự báo',170,12,color=ORANGE);label(d,416,110,'FDE',50,12)
story.append(d);cap('6.6','Cách diễn giải sai số quỹ đạo','Minh họa khái niệm; tọa độ trong hình không phải dữ liệu đo.')
rows=[r for r in TR['summaries'] if r['split']=='test']
table('6.4','Kết quả quỹ đạo trên test, mọi mode',['H (s)','Baseline','Cửa sổ','ADE (m)','FDE (m)'],[
 [r['horizon_s'],'Giữ vị trí' if r['model']=='stationary' else 'Vận tốc đều',f"{r['windows']:,}",f"{r['ade_m']:.4f}",f"{r['fde_m']:.4f}"] for r in rows],[.12,.28,.20,.20,.20])
add('Đầu vào chỉ gồm x, y, vx, vy tại gốc; hai baseline cố định không train. Chỉ xét xe máy, gốc cách 0,5 s và bước nhãn 0,1 s. Loại cửa sổ thiếu tương lai hoặc vượt episode, không ngoại suy để điền nhãn. Bảng 6.4 lấy từ trajectory-benchmark.json.')
add('Vận tốc đều tốt hơn giữ vị trí trong bộ sinh hiện tại. Điều đó chứng minh pipeline tái sử dụng đã chạy, không chứng minh mô hình dự báo tương tác tốt trên giao thông thật. Cửa sổ chồng lấn, lượt dài/nhiều actor được cân trọng số nhiều hơn và kết thúc va chạm gây thiên lệch sống sót.')

# 26
page('6.6. Workflow học máy dự báo va chạm')
story.append(flow(['Kiểm dataset và lọc mode off','Lấy mẫu 0,2 s; chân trời 1 s','29 đặc trưng từ hiện tại/trước','Nhãn tương lai; bỏ thiếu theo dõi','Train: fit scaler và LR/RF','Validation: chọn ngưỡng F1','Test: đánh giá đã chốt','models.pkl + report.json'],2,280));cap('6.7','Workflow ML và ranh giới train–validation–test','train_collision_ml.py; không có nhánh điều khiển phanh từ model.')
add('Mỗi mẫu có hai thành phần vận tốc ego và chín giá trị cho mỗi trong ba đối tượng gần nhất: hiện diện, dx/dy, dvx/dvy, kích thước và gia tốc. Thiếu đối tượng đệm 0. Không đưa scenario, seed, cờ cảnh báo hoặc trạng thái tương lai vào đầu vào. Nhãn dương là va chạm trong 1 s; frame đã va chạm bị bỏ.')
table('6.5','Chia tập ML chỉ trên mode off',['Tập','Lượt','Mẫu','Dương'],[[s,ML['splits'][s]['episodes'],f"{ML['splits'][s]['samples']:,}",ML['splits'][s]['positives']] for s in ['train','validation','test']],[.28,.20,.28,.24])
add('LR dùng StandardScaler và class_weight balanced, max_iter 1500. RF có 160 cây, depth 12, min_samples_leaf 8; random_state 42. Ngưỡng chọn trên validation 0,05–0,95, bước 0,01. Tổng 2.040 mẫu thiếu theo dõi bị loại. Điểm model chưa hiệu chuẩn thành xác suất rủi ro thực.')

# 27
page('6.7. Kết quả ML và giới hạn diễn giải')
rs=[]
for m in ML['models']:
 r=next(r for r in m['rows'] if r['split']=='test' and r['scenario']=='all');rs.append((m,r))
table('6.6','Kết quả toàn bộ test ML',['Phương pháp','P (%)','R (%)','F1 (%)','AP (%)'],[[{'ttc':'TTC 2D','logistic':'Logistic','forest':'Forest'}[m['id']]]+[f"{r[k]*100:.1f}" for k in ['precision','recall','f1','ap']] for m,r in rs],[.32,.17,.17,.17,.17])
series=[]
for (m,r),col in zip(rs,[ORANGE,BLUE,GREEN]):series.append(({'ttc':'TTC 2D','logistic':'Logistic','forest':'Forest'}[m['id']],[(p['recall'],p['precision']) for p in m['pr']],col))
story.append(lineplot(series,0,1,0,1,210,'Recall','Precision'));cap('6.8','Đường Precision–Recall trên test từ báo cáo lưu','assets/ml/report.json; tối đa 150 điểm/model; TTC chỉ có điểm nhị phân.')
table('6.7','Số đếm test và cảnh báo theo lượt',['Chỉ tiêu','TTC 2D','Logistic','Forest'],[
 ['TN']+[str(r['tn']) for _,r in rs],
 ['FP']+[str(r['fp']) for _,r in rs],
 ['FN']+[str(r['fn']) for _,r in rs],
 ['TP']+[str(r['tp']) for _,r in rs],
 ['Lượt phát hiện / va chạm']+[f"{m['events']['detected']}/99" for m,_ in rs],
 ['Báo trước TB (s)']+[f"{m['events']['mean_lead_s']:.3f}" for m,_ in rs]],[.37,.21,.21,.21])
add('P = TP/(TP+FP) là Precision; R = TP/(TP+FN) là Recall; F1 = 2PR/(P+R). Forest có AP 98,5% nhưng F1 93,0%, thấp hơn TTC 94,9% ở ngưỡng chọn. TTC cho điểm nhị phân nên AP có độ phân giải khác. Thời gian báo trước chỉ tính lượt phát hiện trong 1 s. ML chưa điều khiển phanh; chưa có khoảng tin cậy theo seed hoặc test họ kịch bản mới.')

# 28
page('CHƯƠNG 7 KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN')
head('7.1. Kết quả theo tiêu chí và khả năng ứng dụng')
table('7.1','Bằng chứng cho các tiêu chí của đồ án',['Tiêu chí','Đã có','Còn cần chứng minh'],[
 ['Cấu trúc / workflow','Module, sơ đồ, bài toán và kết quả liên kết','Nghiệm thu chức năng và người dùng'],
 ['Dataset đa nhiệm','ADAS, quỹ đạo, dự báo va chạm','Người ngoài nhóm sử dụng'],
 ['Scale / lâu dài','21.000 lượt; schema, hash, reader','Đa dạng mới; versioning đầy đủ; quyền'],
 ['Tính mới','Tích hợp và đánh giá tương tác xe máy','Khoảng trống thuật toán; đối chiếu khóa trước'],
 ['Xu hướng / thực tế','Bài toán mô phỏng, dự báo, benchmark','Dữ liệu thật và kiểm chứng ngoài mô phỏng']],[.26,.38,.36])
head('7.2. Ứng dụng trước mắt và lộ trình kiểm chứng')
add('Ứng dụng phù hợp là bài thực hành so sánh cấu hình, phân tích tác dụng phụ và học quy trình dữ liệu. Đề xuất cho sinh viên tái hiện cùng seed, giải thích vì sao hai mode khác nhau và tự tạo bộ dữ liệu nhỏ. Đánh giá hữu ích cần người dùng thật thực hiện tác vụ, ghi tỷ lệ hoàn thành, thời gian, lỗi và nhận xét; chưa có các số đo này.')
add('Lộ trình tiếp theo: xử lý lỗi chức năng và chốt bản nguồn; mở rộng miền tham số có metadata; giữ test ngoài họ; tái lập baseline công bố; đối chiếu quỹ đạo thật có quyền; sau đó mới nghiên cứu cảm biến và ML vòng kín. Không thay thế kiểm chứng bằng việc thêm mô hình phức tạp hoặc thêm số lượng seed.')
head('7.3. Kết luận chung')
add('Đồ án đã có sản phẩm mô phỏng, dataset tái sinh và thực nghiệm đa nhiệm. Đóng góp có thể bảo vệ là chuỗi công cụ có truy vết và phân tích đánh đổi trong tình huống xe máy. Đây là mô phỏng, chưa kiểm chứng trên xe thật; chưa xác nhận ưu thế ADAS thương mại, tính mới thuật toán hoặc tính đại diện giao thông Việt Nam. Tóm tắt chương: nhiều tiêu chí có bằng chứng triển khai, các phần chưa đạt phải được nêu rõ thay vì tự đánh dấu hoàn thành.')

# 29
page('TÀI LIỆU THAM KHẢO')
references=[
 '[1] SAE International, “Taxonomy and Definitions for Terms Related to Driving Automation Systems for On-Road Motor Vehicles,” SAE J3016_202104, 2021, doi: 10.4271/J3016_202104. https://doi.org/10.4271/J3016_202104.',
 '[2] NHTSA, “Driver Assistance Technologies.” https://www.nhtsa.gov/vehicle-safety/driver-assistance-technologies.',
 '[3] A. Dosovitskiy, G. Ros, F. Codevilla, A. Lopez, và V. Koltun, “CARLA: An Open Urban Driving Simulator,” arXiv:1711.03938, 2017. https://arxiv.org/abs/1711.03938.',
 '[4] Eclipse SUMO, “SSM Device,” tài liệu công thức TTC và DRAC. https://sumo.dlr.de/docs/Simulation/Output/SSM_Device.html.',
 '[5] nuScenes, “Prediction tutorial.” https://www.nuscenes.org/tutorials/prediction_tutorial.html.',
 '[6] Waymo, “Challenges Overview,” Waymo Open Dataset, mục 2025 và thông báo 2026. https://www.waymo.com/open/challenges/.',
 '[7] scikit-learn developers, “LogisticRegression” và “RandomForestClassifier,” tài liệu API. https://scikit-learn.org/stable/modules/classes.html.',
]
for r in references:add(r)
add('Các nguồn trực tuyến được kiểm tra hoặc đối chiếu trong quá trình biên soạn ngày 12-11-2026. Nguồn [2] hỗ trợ phân biệt cảnh báo/can thiệp; [7] giải thích thuật toán và tham số ML, không cung cấp số đo của đồ án.','source')
head('Nguồn nội bộ và truy vết')
add('Dữ liệu: datasets/v1/episodes.csv, trajectories.jsonl, manifest.json. Kết quả: docs/reports/dataset-quality.json, dataset-scale.json, ablation-results.json, holdout-results.json, method-comparison.json, trajectory-benchmark.json; assets/ml/report.json. Giao thức và giới hạn: datasets/README.md; docs/RELATED_WORK.md, DATASET_QUALITY_SCALE.md, METHOD_COMPARISON.md, REPRODUCIBILITY.md. Quyền: docs/release/rights-decision.json. [CẦN BỔ SUNG: tác giả, URL kho mã và commit nộp bài.]')

# 30
page('PHỤ LỤC VẬN HÀNH VÀ BÀN GIAO')
head('A. Hướng dẫn chạy và tái lập')
for s in ['npm run dev','npm run experiment:batch','npm run dataset:quality -- datasets/v1 docs/reports/quality-new.json','node tools/export_dataset.js datasets/new-run 200 6','npm run benchmark:trajectory -- datasets/v1 docs/reports/trajectory-new.json','npm run experiment:methods -- docs/reports/methods-new.json']:
 add(s,'code')
add('Chạy ở thư mục gốc; chọn tên đầu ra mới vì một số công cụ từ chối ghi đè. Web: localhost:8765; thành phố: /city.html; ML: /ml.html. Tái train cần Python và requirements-ml.txt; npm run ml:train ghi đè model và report mặc định. Trước khi chạy lệnh cần kiểm tra cấu hình thực tế và dung lượng đĩa.','source')
head('B. Phân công nhóm và thông tin còn thiếu')
table('P.1','Khung xác nhận đóng góp của ba thành viên',['Thành viên','Nhiệm vụ / sản phẩm thực tế'],[
 ['[CẦN BỔ SUNG: 1]','[CẦN BỔ SUNG: phần lõi, mã và kiểm thử]'],['[CẦN BỔ SUNG: 2]','[CẦN BỔ SUNG: giao diện, thành phố, hình]'],['[CẦN BỔ SUNG: 3]','[CẦN BỔ SUNG: dữ liệu, ML, báo cáo]']],[.38,.62])
add('GitHub / commit: [CẦN BỔ SUNG]. Demo / video: [CẦN BỔ SUNG]. Thời gian thực hiện, giảng viên, lớp và biên bản nghiệm thu: [CẦN BỔ SUNG]. Không tự xác nhận đóng góp hoặc quyền phát hành thay nhóm.')
head('C. Kiểm tra trước khi nộp')
add('README ghi nhận lỗi lịch sử red-light/rail-queue ở kiểm thử thành phố; cần chạy lại và lập biên bản trạng thái hiện tại. Các kết quả kiểm thử lịch sử không thay thế nghiệm thu phiên bản nộp. Giữ nguyên hash của artifact cũ, bổ sung cấu hình máy, log chạy và xác nhận quyền tài nguyên. Sơ đồ Mermaid và nguồn biên soạn được lưu kèm để cập nhật.')

# Fill the front matter after every caption has been registered.  The original PDF
# has one catalogue page; the revised version has two, so all body references move
# forward by one page.  Caption positions are derived from the rendered source PDF.
fig_pages=pages_from_source(figs,shift=0)
tab_items=[(n,title) for n,title in tabs if n!='Bìa']
tab_pages=pages_from_source([(f'Bảng {n}',title) for n,title in tab_items],shift=0)
figure_entries=[(f'Hình {n}',title,fig_pages[(n,title)]) for n,title in figs]
table_entries=[(f'Bảng {n}',title,tab_pages[(f'Bảng {n}',title)]) for n,title in tab_items]
catalogue_flow=[catalog_table(figure_entries), PageBreak(), P('DANH MỤC BẢNG','h1'), catalog_table(table_entries)]
story[index_position:index_position+1]=catalogue_flow

class Report(BaseDocTemplate):
    def afterFlowable(self,f):
        if isinstance(f,Paragraph) and f.style.name=='h1':
            title=f.getPlainText();key='p'+str(self.seq.nextf('bookmark'))
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(title,key,0,False)
            if title.startswith(('CHƯƠNG','TÀI LIỆU','PHỤ LỤC')):
                self.notify('TOCEntry',(0,title,self.page,key))

def footer(c,d):
    if d.page==1:return
    c.setFont('TNR',11);c.setFillColor(colors.HexColor('#555555'))
    c.drawString(d.leftMargin,25,'Đồ án công nghệ ô tô số • Mô phỏng và dữ liệu')
    c.setFont('TNR',14);c.drawRightString(A4[0]-d.rightMargin,25,str(d.page))
doc=Report(str(OUT),pagesize=A4,leftMargin=71,rightMargin=57,topMargin=49,bottomMargin=50,
           title='Mô phỏng xe AI và ADAS — Dataset đa nhiệm và thực nghiệm',author='Nhóm thực hiện đồ án')
doc.addPageTemplates(PageTemplate('report',[Frame(doc.leftMargin,doc.bottomMargin,doc.width,doc.height,
    leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0)],onPage=footer))
doc.multiBuild(story)
(HERE/'NOI_DUNG_BAO_CAO.md').write_text('\n\n'.join(source_text),encoding='utf8')
pdf=fitz.open(OUT);layout=[]
for i,p in enumerate(pdf):
    text=p.get_text();layout.append({'page':i+1,'chars':len(text),'text':text})
    p.get_pixmap(matrix=fitz.Matrix(.9,.9)).save(QA/f'page-{i+1:02d}.png')
(QA/'layout.json').write_text(json.dumps(layout,ensure_ascii=False,indent=2),encoding='utf8')
for k in range(math.ceil(len(pdf)/6)):
    sh=PILImage.new('RGB',(1080,2350),'#b7b7b7');dr=ImageDraw.Draw(sh)
    for j,i in enumerate(range(k*6,min(k*6+6,len(pdf)))):
        im=PILImage.open(QA/f'page-{i+1:02d}.png');im=ImageOps.contain(im,(530,750))
        sh.paste(im,((j%2)*540,(j//2)*780+20));dr.text(((j%2)*540+8,(j//2)*780+3),str(i+1),fill='black')
    sh.save(QA/f'review-{k}.png')
inventory={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in [ROOT/'datasets/v1/episodes.csv',ROOT/'datasets/v1/manifest.json',ROOT/'assets/ml/report.json',ROOT/'docs/reports/dataset-scale.json',ROOT/'docs/reports/method-comparison.json']}
(HERE/'NGUON_SO_LIEU.json').write_text(json.dumps(inventory,indent=2),encoding='utf8')
print(json.dumps({'pdf':str(OUT),'pages':len(pdf),'figures':len(figs),'tables':len(tabs)-1,'bytes':OUT.stat().st_size,'short_pages':[r['page'] for r in layout if r['chars']<150]},ensure_ascii=True))
