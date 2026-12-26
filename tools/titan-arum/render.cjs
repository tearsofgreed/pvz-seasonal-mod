// Split the V1 artwork in its original 1254 x 1254 coordinates.
// All piece boundaries include the buried part of the adjoining joint.
const fs = require('node:fs')
const path = require('node:path')
const {createCanvas, loadImage, Path2D} = require('@napi-rs/canvas')
const sharp = require('sharp')
const {writeAtlas} = require('../trap-atlas.cjs')
const input = path.resolve(__dirname, '../../art/titan-arum-concept-v1.png')
const output = path.resolve(process.argv[2] || path.join(__dirname, '../../current/art/titan-arum'))
const layout = {
  back: [2,2,214,92], front: [2,98,210,80], spike: [220,2,70,150],
  stem: [2,182,64,62], left: [70,182,65,48], right: [139,182,90,54],
  light: [233,156,58,88], scent: [2,248,72,30],
  blink1: [78,248,40,24], blink2: [122,248,40,24], blink3: [166,248,40,24],
  glint: [210,248,20,24]
}

async function render() {
  const plate = await loadImage(input)
  if (plate.width !== 1254 || plate.height !== 1254) throw Error('Expected Titan Arum V1')
  const parts = {}
  function piece(name,x,y,w,h,paint) {
    const canvas = createCanvas(w,h), g = canvas.getContext('2d')
    g.translate(-x,-y)
    paint(g)
    parts[name] = canvas
  }
  function cut(g, curve) {
    g.save()
    g.clip(new Path2D(curve))
    g.drawImage(plate,0,0)
    g.restore()
  }
  // Back and front of the spathe meet at this scalloped lip. The hidden
  // central fold and spadix root continue under it when the flower opens.
  const lip = 'M88 703 C88 651 109 601 183 602 C261 605 294 650 340 687 C397 706 408 695 443 724 C479 755 516 707 544 692 Q596 657 645 677 Q682 691 718 673 C793 633 834 681 886 643 C956 598 1002 596 1053 626 Q1100 654 1112 615 C1121 579 1161 594 1184 629'
  const rim = 'C498 362 503 397 492 451 C471 558 448 660 426 739 L783 738 C774 623 739 554 735 500 Q730 433 721 381'
  piece('back',54,274,1146,488,g=>{
    cut(g, 'M30 260 L514 260 '+rim+' L721 260 H1220 V780 H30 Z')
    // Clip away the original lower face so it cannot peek past the moving lip.
    g.globalCompositeOperation = 'destination-out'
    g.fill(new Path2D('M20 725 L88 709 C110 634 132 620 180 614 Q245 615 331 698 L445 772 L826 690 L940 652 L1116 649 L1200 638 V810 H20 Z'))
    g.globalCompositeOperation = 'source-over'
    const interior = g.createLinearGradient(510,295,590,700)
    interior.addColorStop(0,'#9d2338')
    interior.addColorStop(.28,'#77162d')
    interior.addColorStop(1,'#380718')
    g.fillStyle = interior
    const fill = new Path2D('M508 298 Q610 301 730 391 C742 484 759 581 792 673 Q614 756 417 753 Q487 485 508 298 Z')
    g.fill(fill)
    g.strokeStyle = '#381417'
    g.lineWidth = 8
    g.stroke(new Path2D('M508 298 Q610 301 730 391'))
  })
  piece('spike',417,16,366,795,g=>{
    // Continue the gold stalk below the front rim. Its highlight stays
    // attached to the same stalk throughout the nod.
    const base = new Path2D('M456 675 Q438 721 439 792 H769 L758 641 L667 610 L528 613Z')
    g.save()
    g.clip(base)
    const buried = g.createLinearGradient(435,0,769,0)
    buried.addColorStop(0,'#311509')
    buried.addColorStop(.036,'#91501e')
    buried.addColorStop(.21,'#d69643')
    buried.addColorStop(.46,'#e8b553')
    buried.addColorStop(.80,'#bc854c')
    buried.addColorStop(1,'#793e25')
    g.fillStyle = buried
    g.fillRect(435,611,339,193)
    g.restore()
    cut(g, 'M485 5 H749 L711 383 L719 390 C731 453 727 488 735 526 C750 577 762 625 763 656 Q728 665 700 678 Q669 686 636 673 Q591 658 544 688 C516 710 476 744 443 726 C450 673 474 606 483 546 C490 481 504 444 506 388 Q511 318 516 300 L520 263 L485 247 Z')
  })
  piece('front',72,575,1128,418,g=>{
    cut(g,lip+' L1196 682 L1150 750 L1010 850 L964 906 L743 943 Q621 1016 439 954 L220 910 L80 826 Z')
  })

  // The speckled stalk slides behind the bowl and stays buried in the rosette.
  piece('stem',414,885,333,330,g=>{
    const outline = new Path2D('M454 894 Q486 989 476 1049 L442 1152 L519 1195 L696 1100 Q652 1022 714 898 Z')
    g.save()
    g.clip(outline)
    g.drawImage(plate,481,1006,189,96,446,890,274,142)
    g.drawImage(plate,425,982,315,222,425,982,315,222)
    g.restore()
  })
  piece('left',190,969,345,250,g=>{
    cut(g,'M181 974 H422 Q459 993 477 1057 L466 1090 Q510 1129 517 1208 L436 1234 H181 Z')
  })
  piece('right',500,966,475,280,g=>{
    cut(g,'M509 1209 Q533 1116 669 1090 Q719 977 869 971 L982 1008 V1260 H499 Z')
  })

  // Local eyelids preserve the painted brow and frown. The eyes close
  // upwards into the lower edge of the brow.
  for (let level=1; level<=3; ++level) {
    piece('blink'+level,710,746,196,122,g=>{
      const eyes = [
        ['M747 812 Q778 813 810 795 C814 833 791 860 768 857 Q744 852 747 812 Z',747,814,811,797,49,'#d7d26c','#d1ca60'],
        ['M850 781 Q876 777 896 761 C900 791 884 819 869 820 Q849 820 850 781 Z',850,782,896,763,44,'#b9b44e','#aba33f']
      ]
      for (const [outline,x,y,x2,y2,height,c1,c2] of eyes) {
        g.save()
        g.clip(new Path2D(outline))
        const d = (1-level/3)*height
        const skin = g.createLinearGradient(x,y,x2,y+height)
        skin.addColorStop(0,c1)
        skin.addColorStop(1,c2)
        const curve = new Path2D('M'+(x-4)+' '+(y+d)+' Q'+((x+x2)/2)+' '+(y+d+6)+' '+(x2+4)+' '+(y2+d))
        g.strokeStyle = '#301c0a'
        g.lineWidth = 8
        g.stroke(curve)
        curve.lineTo(x2+4,y+height)
        curve.lineTo(x-4,y+height)
        curve.closePath()
        g.fillStyle = skin
        g.fill(curve)
        g.restore()
      }
    })
  }
  piece('light',0,0,174,264,g=>{
    g.scale(87,132)
    const v = g.createRadialGradient(1,1,0,1,1,1)
    v.addColorStop(0,'rgba(255,249,183,1)')
    v.addColorStop(.38,'rgba(255,209,83,.68)')
    v.addColorStop(1,'rgba(255,162,39,0)')
    g.fillStyle = v
    g.fillRect(0,0,2,2)
  })
  piece('scent',0,0,288,120,g=>{
    const curl = new Path2D('M12 93 C48 92 70 34 130 56 C169 70 196 89 226 63 C258 34 211 7 200 34 C194 48 212 54 219 46')
    g.lineCap = 'round'
    for (const [color,w] of [['#62421e99',20],['#eff59ffd',13],['#fff6cc',6]]) {
      g.strokeStyle = color
      g.lineWidth = w
      g.stroke(curl)
    }
  })
  piece('glint',0,0,80,96,g=>{
    g.fillStyle = '#fff8bc'
    g.fill(new Path2D('M40 2 Q43 43 78 48 Q43 53 40 94 Q37 53 2 48 Q37 43 40 2 Z'))
  })
  await writeAtlas(output,296,280,layout,parts)
  // The card is an independent full-resolution pose, also used if an atlas is missing.
  const card = createCanvas(1760,1920)
  const g = card.getContext('2d')
  g.translate(880,1840)
  g.scale(1.44,1.44)
  g.drawImage(plate,-627,-1230)
  fs.mkdirSync(output,{recursive:true})
  await sharp(card.toBuffer('image/png')).resize(176,192).png().toFile(path.join(output,'card.png'))
}
render().catch(e=>{console.error(e);process.exitCode=1})
