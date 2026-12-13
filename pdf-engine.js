/* DREAM HOUSE — clear corporate PDF renderer */
(function(){
  'use strict';
  const A4W=1200,A4H=1697,M=56;
  const C={primary:'#102B28',secondary:'#174B43',accent:'#174B43',navy:'#102B28',slate:'#F3F1E9',plum:'#E8EEE7',border:'#E8EEE7',graphite:'#102B28',muted:'#174B43',blue:'#174B43',violet:'#174B43',coral:'#174B43',amber:'#E8EEE7',soft:'#E8EEE7',softV:'#E8EEE7',softB:'#F3F1E9',softN:'#F3F1E9',white:'#FFFFFF',ink:'#102B28'};
  const money=n=>new Intl.NumberFormat('ar-EG').format(Number(n||0))+' ج.م';
  const clean=v=>String(v??'').replace(/\s+/g,' ').trim();
  const has=v=>{const s=clean(v);return s!==''&&s!=='—'&&s!=='undefined'&&s!=='null'};
  const hasNonZero=v=>has(v)&&!/^0(?:\.0+)?$/.test(clean(v));
  function roundRect(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
  function wrap(ctx,text,maxWidth,font){text=clean(text);if(!text)return [''];ctx.font=font;const words=text.split(' '),lines=[];let line='';for(const word of words){const t=line?line+' '+word:word;if(ctx.measureText(t).width<=maxWidth)line=t;else{if(line)lines.push(line);line=word}}if(line)lines.push(line);return lines.length?lines:[''];}
  function rtl(ctx,text,x,y,w,size,color,weight='500',maxLines=2){ctx.font=`${weight} ${size}px Cairo, Arial, sans-serif`;ctx.fillStyle=color;ctx.direction='rtl';ctx.textAlign='right';ctx.textBaseline='top';const lines=wrap(ctx,text,w,ctx.font).slice(0,maxLines);const lh=Math.round(size*1.45);lines.forEach((l,i)=>ctx.fillText(l,x,y+i*lh));return lines.length*lh;}
  function ltr(ctx,text,x,y,size,color,weight='500'){ctx.font=`${weight} ${size}px Inter, Arial, sans-serif`;ctx.fillStyle=color;ctx.direction='ltr';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(clean(text),x,y);}
  function drawBrandMark(ctx,cx,cy,r){
    // DREAM HOUSE architectural skyline: a precise three-volume monogram, not a house pictogram.
    ctx.save();
    const s=r/50;
    const X=v=>cx+v*s, Y=v=>cy+v*s;
    const stroke=ctx.createLinearGradient(X(-42),Y(-42),X(42),Y(42));
    stroke.addColorStop(0,'#F4FBF8');stroke.addColorStop(.55,'#D9C7A2');stroke.addColorStop(1,'#35BDAA');
    ctx.lineCap='round';ctx.lineJoin='round';
    // Open architectural frame with measured corner cuts.
    ctx.strokeStyle='rgba(156,235,221,.48)';ctx.lineWidth=1.15*s;
    ctx.beginPath();ctx.moveTo(X(-39),Y(-22));ctx.lineTo(X(-39),Y(34));ctx.lineTo(X(39),Y(34));ctx.lineTo(X(39),Y(-22));ctx.stroke();
    // Three interlocking building volumes, with a taller central tower.
    ctx.strokeStyle=stroke;ctx.lineWidth=3.1*s;
    ctx.beginPath();
    ctx.moveTo(X(-31),Y(30));ctx.lineTo(X(-31),Y(-2));ctx.lineTo(X(-12),Y(-2));ctx.lineTo(X(-12),Y(30));
    ctx.moveTo(X(-9),Y(30));ctx.lineTo(X(-9),Y(-34));ctx.lineTo(X(12),Y(-34));ctx.lineTo(X(12),Y(30));
    ctx.moveTo(X(15),Y(30));ctx.lineTo(X(15),Y(-13));ctx.lineTo(X(32),Y(-13));ctx.lineTo(X(32),Y(30));
    ctx.stroke();
    // Architectural floor bands and window divisions.
    ctx.lineWidth=1.65*s;ctx.strokeStyle='rgba(183,240,228,.92)';
    [-19,-7,5,17].forEach(y=>{ctx.beginPath();ctx.moveTo(X(-29),Y(y));ctx.lineTo(X(-14),Y(y));ctx.stroke()});
    [-23,-10,3,16].forEach(y=>{ctx.beginPath();ctx.moveTo(X(17),Y(y));ctx.lineTo(X(30),Y(y));ctx.stroke()});
    [-21,-7,7,21].forEach(y=>{ctx.beginPath();ctx.moveTo(X(-6),Y(y));ctx.lineTo(X(9),Y(y));ctx.stroke()});
    // Fine foundation line and a restrained mint datum point.
    ctx.strokeStyle='rgba(183,240,228,.72)';ctx.lineWidth=1.4*s;ctx.beginPath();ctx.moveTo(X(-43),Y(38));ctx.lineTo(X(43),Y(38));ctx.stroke();
    ctx.fillStyle='#B99A63';ctx.beginPath();ctx.arc(X(12),Y(-34),2.8*s,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  function groupOf(x){if(x?.category==='أراضي'||String(x?.type||'').includes('أرض')||x?.type==='أسهم')return 'أراضي';if(['شقة','فيلا'].includes(x?.type))return 'شقق';if(['عمارة','برج','بيت','بيت مشاركة'].includes(x?.type))return 'عمارات';return 'أخرى';}
  function derived(x){
    const d=clean(x?.desc),o={...x};
    const first=re=>{const m=d.match(re);return m?clean(m[1]):''};
    if(!has(o.elevator))o.elevator=/أسانسير\s*(?:شغال|موجود|يوجد)/i.test(d)?'يوجد':/بدون أسانسير|لا يوجد أسانسير/i.test(d)?'لا يوجد':'';
    if(!has(o.buildingElevator))o.buildingElevator=/أسانسير\s*(?:شغال|موجود|يوجد)/i.test(d)?'يوجد':'';
    if(!hasNonZero(o.rooms)){const m=d.match(/(\d+)\s*(?:غرف|غرفة|غرف نوم)/);if(m)o.rooms=m[1]}
    if(!hasNonZero(o.baths)){const m=d.match(/(\d+)\s*(?:حمام|حمامات)/);if(m)o.baths=m[1]}
    if(!has(o.reception)){const m=d.match(/ريسبشن\s*([^،|.]+)/);if(m)o.reception=clean(m[1])}
    if(!has(o.kitchen)&&/مطبخ/i.test(d))o.kitchen=first(/(مطبخ[^،|.]*)/i)||'مذكور في التفاصيل';
    if(!has(o.floor)&&/الدور/i.test(d))o.floor=first(/الدور\s*([^،|.]+)/i);
    if(!has(o.building)&&/برج|عمارة/i.test(d))o.building=first(/((?:برج|عمارة)\s*[^،|.]*)/i);
    if(!has(o.floors)){const m=d.match(/(\d+(?:\s*\+\s*\d+)?\s*(?:أدوار|ادوار|دور))/i);if(m)o.floors=clean(m[1])}
    if(!has(o.shops)){const m=d.match(/(\d+)\s*محلات?/i);if(m)o.shops=m[1]}
    if(!has(o.meters)&&/عدادات?/i.test(d))o.meters=first(/(كامل\s+العدادات|بكامل\s+العدادات|عدادات?[^،|.]*)/i)||'مذكورة في التفاصيل';
    if(!has(o.buildingLicense))o.buildingLicense=first(/(مرخص(?:ة|ه)?[^|]*)/i);
    if(!has(o.license))o.license=first(/(مرخص(?:ة|ه)?[^|]*)/i);
    if(!has(o.buildingFacade))o.buildingFacade=first(/(واجه[هة][^|]*)/i);
    if(!has(o.facade))o.facade=first(/(واجه[هة][^|]*)/i);
    if(!has(o.buildingCorner)&&/ناصي[هة]/i.test(d))o.buildingCorner='نعم';
    if(!has(o.corner)&&/ناصي[هة]/i.test(d))o.corner='نعم';
    if(!has(o.roof)&&/روف/i.test(d))o.roof='يوجد روف / ملحق';
    if(!has(o.finish)&&/سوبر لوكس|ألترا|تشطيب/i.test(d))o.finish=first(/((?:ألترا\s+)?(?:سوبر لوكس|تشطيب)[^،|.]*)/i)||'مذكور في التفاصيل';
    return o;
  }
  const labelMap={area:'المنطقة',address:'العنوان',location:'الموقع',purpose:'الغرض',status:'الحالة',floor:'الدور',building:'البرج / العمارة',elevator:'الأسانسير',rooms:'الغرف',baths:'الحمامات',kitchen:'المطبخ',reception:'تقسيمة الريسبشن',finish:'التشطيب',apartmentLegal:'الرخصة / القانونية',floors:'عدد الأدوار',buildingElevator:'الأسانسير',shops:'عدد المحلات',meters:'العدادات',buildingLicense:'الرخصة / الترخيص',buildingLegal:'الصلاحية / القانونية',buildingFacade:'الواجهة',buildingCorner:'ناصية',roof:'الروف / الملحق',license:'الرخصة / الترخيص',legal:'الصلاحية / القانونية',facade:'الواجهة',corner:'ناصية',landUse:'نوع الأرض',landLocation:'موقع الأرض',streetWidth:'عرض الشارع',unitsPerFloor:'الوحدات في الدور',totalUnits:'إجمالي الوحدات',soldUnits:'الوحدات المباعة',availableUnits:'الوحدات المتاحة',shopIncome:'دخل المحلات الشهري',shopsArea:'مساحة المحلات',adminArea:'المساحة الإدارية',basementArea:'مساحة البدروم',constructionStatus:'حالة الإنشاء',saleShare:'حصة البيع / الملكية'};
  const ignored=new Set(['id','category','source','created_at','updated_at','createdBy','price','size','priceText','sizeText','title','type','desc','image_url','images','imageData','sketchData']);
  function fields(x){
    x=derived(x);const g=groupOf(x),out=[];
    const push=(k,v,label=labelMap[k])=>{if(has(v))out.push([label||k,String(v)]);};
    push('area',x.area);push('address',x.address);push('location',x.location);push('purpose',x.purpose);push('status',x.status);push('streetWidth',x.streetWidth);push('unitsPerFloor',x.unitsPerFloor);push('totalUnits',x.totalUnits);push('soldUnits',x.soldUnits);push('availableUnits',x.availableUnits);push('shopIncome',x.shopIncome);push('shopsArea',x.shopsArea);push('adminArea',x.adminArea);push('basementArea',x.basementArea);push('constructionStatus',x.constructionStatus);push('saleShare',x.saleShare);
    if(g==='أراضي'){push('license',x.license);push('legal',x.legal);push('facade',x.facade);push('corner',x.corner);push('landUse',x.landUse);push('landLocation',x.landLocation);}
    else if(g==='شقق'){push('floor',x.floor);push('building',x.building);push('elevator',x.elevator);if(hasNonZero(x.rooms))push('rooms',`${x.rooms} غرف`);if(hasNonZero(x.baths))push('baths',`${x.baths} حمام`);push('kitchen',x.kitchen);push('reception',x.reception);push('finish',x.finish);push('apartmentLegal',x.apartmentLegal);}
    else if(g==='عمارات'){push('floors',x.floors||x.floor);push('buildingElevator',x.buildingElevator);push('shops',x.shops);push('meters',x.meters);push('buildingLicense',x.buildingLicense);push('buildingLegal',x.buildingLegal);push('buildingFacade',x.buildingFacade);push('buildingCorner',x.buildingCorner);push('roof',x.roof);}
    for(const [k,v] of Object.entries(x)){const privateKey=/(owner|seller|landlord|sourceperson|sourceowner|ownername|ownerphone|sellerphone|contactperson|broker|agentname)/i.test(k);if(privateKey||['phone','mobile','whatsapp','contact'].includes(k.toLowerCase())||ignored.has(k)||k in labelMap||!has(v)||typeof v==='object')continue;push(k,v,k)}
    return out;
  }
  const palette={أراضي:{accent:'#174B43',soft:'#E8EEE7',badge:'أرض'},شقق:{accent:'#174B43',soft:'#E8EEE7',badge:'شقة'},عمارات:{accent:'#174B43',soft:'#E8EEE7',badge:'عمارة'},أخرى:{accent:'#102B28',soft:'#E8EEE7',badge:'عقار'}};
  function drawField(ctx,f,x,y,w,h,palette={accent:'#174B43',soft:'#E8EEE7',line:'#D6DED3'}){
    ctx.fillStyle=palette.soft||'#E8EEE7';roundRect(ctx,x,y,w,h,12);ctx.fill();
    ctx.strokeStyle=palette.line||'#D6DED3';ctx.lineWidth=1.2;roundRect(ctx,x,y,w,h,12);ctx.stroke();
    ctx.fillStyle=palette.accent||'#174B43';roundRect(ctx,x+w-7,y+10,3,h-20,2);ctx.fill();
    rtl(ctx,f[0],x+w-18,y+8,w-36,10,'#61776C','600',1);
    rtl(ctx,f[1],x+w-18,y+26,w-36,14,'#102B28','600',2);
  }


  const mediaCache=new Map();
  function cropImage(ctx,img,x,y,w,h){
    if(!img)return;const scale=Math.max(w/img.width,h/img.height),sw=w/scale,sh=h/scale,sx=(img.width-sw)/2,sy=(img.height-sh)/2;
    ctx.save();roundRect(ctx,x,y,w,h,12);ctx.clip();ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);ctx.restore();
  }
  async function prepareMedia(items){
    if(document.fonts?.ready){try{await document.fonts.ready}catch(_){}}
    const urls=[...new Set(items.flatMap(x=>[x.imageData,x.sketchData]).filter(Boolean))];
    await Promise.all(urls.map(url=>new Promise(resolve=>{if(mediaCache.has(url))return resolve();const im=new Image();if(/^https?:/i.test(url))im.crossOrigin='anonymous';im.onload=()=>{mediaCache.set(url,im);resolve()};im.onerror=()=>resolve();im.src=url})));
  }
  function drawCard(ctx,raw,x,y,w,h,idx){
    const v=derived(raw),g=groupOf(v),ink='#102B28',muted='#61776C',gold='#B99A63',paper='#E2E9D9',line='#D6DED3';
    ctx.save();
    ctx.shadowColor='rgba(47,65,43,.08)';ctx.shadowBlur=13;ctx.shadowOffsetY=4;
    ctx.fillStyle=paper;roundRect(ctx,x,y,w,h,20);ctx.fill();ctx.shadowColor='transparent';
    ctx.strokeStyle=line;ctx.lineWidth=1.5;roundRect(ctx,x,y,w,h,20);ctx.stroke();
    // Soft sage title band, integrated with the page rather than a dark slab.
    ctx.save();roundRect(ctx,x+2,y+2,w-4,72,18);ctx.clip();
    const hg=ctx.createLinearGradient(x,y,x+w,y+72);hg.addColorStop(0,'#E2E9DF');hg.addColorStop(.6,'#F3F1E9');hg.addColorStop(1,'#E8EEE7');
    ctx.fillStyle=hg;ctx.fillRect(x,y,w,74);ctx.restore();
    rtl(ctx,v.title||v.type||'عقار',x+w-24,y+15,w*.68,22,ink,'700',1);
    rtl(ctx,`DH / ${v.id||idx+1}`,x+w-24,y+45,170,10,muted,'600',1);
    ctx.fillStyle='rgba(255,255,255,.48)';roundRect(ctx,x+16,y+19,Math.min(w*.28,175),32,16);ctx.fill();
    ctx.font='600 12px Cairo,Arial';ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.direction='rtl';ctx.fillText(clean(v.area||v.location||'الفيوم'),x+16+Math.min(w*.28,175)/2,y+35,Math.min(w*.28,175)-12);
    const py=y+88;
    ctx.save();ctx.translate(x+18,py+40);ctx.rotate(-.018);ctx.fillStyle='#174B43';roundRect(ctx,0,0,w-42,55,13);ctx.fill();ctx.restore();
    rtl(ctx,v.priceText||money(v.price),x+w-25,py+8,w-52,25,'#FFFFFF','700',1);
    const unit=has(v.size)&&Number(v.size)>0?`${new Intl.NumberFormat('ar-EG').format(Number(v.price||0)/Number(v.size))} جنيه/م²`:'';
    if(unit)rtl(ctx,unit,x+w-26,py+39,w-54,10,'#F3F1E9','500',1);
    let yy=y+165;const address=has(v.address)?v.address:(has(v.location)?v.location:'');
    if(has(address)){rtl(ctx,`العنوان  /  ${address}`,x+w-22,yy,w-44,12,ink,'600',2);ctx.strokeStyle=line;ctx.beginPath();ctx.moveTo(x+18,yy+32);ctx.lineTo(x+w-18,yy+32);ctx.stroke();yy+=42;}
    const facts=fields(v).slice(0,6),rowH=38,colGap=10,colW=(w-42)/2;
    facts.forEach((f,j)=>{const row=Math.floor(j/2),col=j%2,fx=x+14+col*(colW+colGap),fy=yy+row*rowH;drawField(ctx,f,fx,fy,colW,rowH-4)});
    const photo=mediaCache.get(v.imageData),sketch=mediaCache.get(v.sketchData);
    if(photo||sketch){const mediaY=y+h-290,mediaH=180,mediaW=(w-58)/2;
      if(photo&&sketch){cropImage(ctx,photo,x+20,mediaY,mediaW,mediaH);cropImage(ctx,sketch,x+38+mediaW,mediaY,mediaW,mediaH);}
      else cropImage(ctx,photo||sketch,x+20,mediaY,w-40,mediaH);
      rtl(ctx,photo?'صورة العقار':'الكروكي / المخطط',x+w-28,mediaY+mediaH+7,w-56,10,muted,'600',1);
    }
    if(has(v.desc)){const dy=y+h-(photo||sketch?42:58);ctx.strokeStyle=line;ctx.beginPath();ctx.moveTo(x+18,dy-8);ctx.lineTo(x+w-18,dy-8);ctx.stroke();rtl(ctx,v.desc,x+w-20,dy,w-40,10,muted,'500',2);}
    ctx.restore();
  }

  let villaImage=null;
  if(typeof Image!=='undefined'){villaImage=new Image();villaImage.src='dream-house-villa-banner.jpg';}

  function drawPage(kind,items,pageNo,totalPages){
    const c=document.createElement('canvas');c.width=A4W;c.height=A4H;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;
    const ink='#102B28',muted='#61776C',accent='#174B43',paper='#F3F1E9',soft='#E8EEE7',line='#D6DED3';
    ctx.fillStyle=paper;ctx.fillRect(0,0,A4W,A4H);
    // Soft olive page frame and a calm, integrated company masthead.
    ctx.strokeStyle='#A8CEC5';ctx.lineWidth=2;roundRect(ctx,28,28,A4W-56,A4H-56,26);ctx.stroke();
    ctx.fillStyle='#0B514B';roundRect(ctx,76,54,A4W-152,252,28);ctx.fill();
    ctx.strokeStyle='#D6DED3';ctx.lineWidth=1.2;roundRect(ctx,76,54,A4W-152,252,28);ctx.stroke();
    drawBrandMark(ctx,A4W/2,112,39);
    ctx.font='700 42px Inter,Arial,sans-serif';ctx.fillStyle='#F3F1E9';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText('DREAM HOUSE',A4W/2,166);
    ctx.font='600 14px Inter,Arial,sans-serif';ctx.fillStyle='#D9C7A2';ctx.fillText('REAL ESTATE GROUP',A4W/2,215);
    ctx.strokeStyle='#B99A63';ctx.beginPath();ctx.moveTo(360,244);ctx.lineTo(840,244);ctx.stroke();
    ctx.font='600 16px Inter,Arial,sans-serif';ctx.fillStyle='#F3F1E9';ctx.fillText('Engineer Ahmed Galal',A4W/2,254);
    ctx.font='500 13px Inter,Arial,sans-serif';ctx.fillStyle='#BCE6DC';ctx.fillText('01035032020   ·   01005222621',A4W/2,278);
    ctx.font='700 32px Inter,Arial,sans-serif';ctx.fillStyle=ink;ctx.textAlign='right';ctx.fillText(kind==='clients'?'CLIENT PORTFOLIO':'PROPERTY COLLECTION',A4W-112,342);
    ctx.font='600 19px Cairo,Arial,sans-serif';ctx.fillStyle=muted;ctx.fillText(kind==='clients'?'ملف العملاء والطلبات':'مجموعة مختارة من العروض العقارية',A4W-112,390);
    ctx.font='500 13px Cairo,Arial,sans-serif';ctx.fillStyle=muted;ctx.textAlign='left';ctx.fillText(`${new Date().toLocaleDateString('ar-EG')}   /   ${pageNo} — ${totalPages}`,100,399);
    const top=445;
    if(kind==='clients'){
      const y=top,w=A4W-2*M-56,h=A4H-605;ctx.fillStyle=soft;roundRect(ctx,M+28,y,w,h,22);ctx.fill();ctx.strokeStyle=line;ctx.lineWidth=1.5;ctx.stroke();
      items.forEach((x,i)=>{const yy=y+25+i*300;if(yy+270>y+h)return;rtl(ctx,x.name||'عميل',A4W-M-60,yy,600,22,ink,'700',1);const fs=[['الهاتف',x.phone],['الطلب',x.type],['الميزانية',money(x.budget)],['المنطقة',x.area||'كل الفيوم'],['الحالة',x.status],['ملاحظات',x.notes||'لا توجد ملاحظات']].filter(f=>has(f[1]));fs.forEach((f,j)=>drawField(ctx,f,M+58+(j%3)*((w-78)/3+9),yy+48+Math.floor(j/3)*82,(w-78)/3,68));});
    }else{
      const marginX=82,cardW=A4W-2*marginX,cardH=A4H-top-190;drawCard(ctx,items[0],marginX,top+2,cardW,cardH,pageNo-1);
    }
    const fy=A4H-92;ctx.fillStyle='#E8EEE7';roundRect(ctx,82,fy-10,A4W-164,54,16);ctx.fill();ctx.strokeStyle=line;ctx.lineWidth=1;roundRect(ctx,82,fy-10,A4W-164,54,16);ctx.stroke();
    ctx.font='700 13px Inter,Arial,sans-serif';ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText('DREAM HOUSE  /  REAL ESTATE GROUP  /  FAYOUM',A4W/2,fy+1);
    ctx.font='500 11px Inter,Arial,sans-serif';ctx.fillStyle=muted;ctx.fillText(`Engineer Ahmed Galal   ·   01035032020   ·   01005222621   ·   ${pageNo} / ${totalPages}`,A4W/2,fy+23);
    return c;
  }

  function ascii(s){return new TextEncoder().encode(s)}
  function addPdf(jpegs){
    const objects=[],add=p=>{objects.push(p);return objects.length},catalog=add([]),pages=add([]),pageRefs=[];
    jpegs.forEach((data,i)=>{const b64=data.split(',')[1],bin=atob(b64),bytes=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)bytes[j]=bin.charCodeAt(j);const img=add([ascii(`<< /Type /XObject /Subtype /Image /Width ${A4W} /Height ${A4H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`),bytes,ascii('\nendstream')]);const content=`q\n595.28 0 0 841.89 0 0 cm\n/Im${i+1} Do\nQ`;const cr=add([ascii(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)]);const pr=add([ascii(`<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im${i+1} ${img} 0 R >> >> /Contents ${cr} 0 R >>`)]);pageRefs.push(pr)});
    objects[catalog-1]=[ascii(`<< /Type /Catalog /Pages ${pages} 0 R >>`)];objects[pages-1]=[ascii(`<< /Type /Pages /Kids [${pageRefs.map(r=>r+' 0 R').join(' ')}] /Count ${pageRefs.length} >>`)];
    const header=ascii('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');let chunks=[header],offsets=[0],pos=header.length;objects.forEach((parts,i)=>{const h=ascii(`${i+1} 0 obj\n`),t=ascii('\nendobj\n');offsets.push(pos);chunks.push(h);pos+=h.length;for(const part of parts){chunks.push(part);pos+=part.length}chunks.push(t);pos+=t.length});const xrefPos=pos;let xref=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;for(let i=1;i<offsets.length;i++)xref+=String(offsets[i]).padStart(10,'0')+' 00000 n \n';xref+=`trailer\n<< /Size ${objects.length+1} /Root ${catalog} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;chunks.push(ascii(xref));return new Blob(chunks,{type:'application/pdf'});
  }
  // One consistent brand palette across every property brochure.
  const pdfPalettes=[{a:'#E9F0EA',b:'#F7F5EF',accent:'#17665D',deep:'#123F3A',soft:'#E4EEE8',line:'#C9D8D0',ink:'#18332F'}];
  function paletteForProperty(v){
    const key=String(v.id||v.title||v.type||'property');
    let hash=0;for(let i=0;i<key.length;i++)hash=(hash*31+key.charCodeAt(i))>>>0;
    return pdfPalettes[hash%pdfPalettes.length];
  }
  function premiumPropertyPage(raw,pageNo,totalPages,continued=false,offset=0){
    const v=derived(raw),g=groupOf(v),c=document.createElement('canvas');c.width=A4W;c.height=A4H;const ctx=c.getContext('2d');
    const pal=paletteForProperty(v),ink='#102B28',muted='#61776C',accent='#174B43',paper='#F3F1E9',line='#D6DED3',soft='#E8EEE7';
    ctx.fillStyle=paper;ctx.fillRect(0,0,A4W,A4H);
    ctx.strokeStyle='#A8CEC5';ctx.lineWidth=2;roundRect(ctx,28,28,A4W-56,A4H-56,26);ctx.stroke();
    // Light sage brand panel: the mark, company name and owner details read as one signature.
    ctx.fillStyle='#0B514B';roundRect(ctx,76,48,A4W-152,250,28);ctx.fill();ctx.strokeStyle=line;ctx.lineWidth=1.2;roundRect(ctx,76,48,A4W-152,250,28);ctx.stroke();
    drawBrandMark(ctx,A4W/2,103,37);
    ctx.font='700 43px Inter,Arial,sans-serif';ctx.fillStyle='#F3F1E9';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText('DREAM HOUSE',A4W/2,153);
    ctx.font='600 14px Inter,Arial,sans-serif';ctx.fillStyle='#D9C7A2';ctx.fillText('REAL ESTATE GROUP',A4W/2,204);
    ctx.strokeStyle='#B99A63';ctx.beginPath();ctx.moveTo(360,231);ctx.lineTo(840,231);ctx.stroke();
    ctx.font='600 16px Inter,Arial,sans-serif';ctx.fillStyle='#F3F1E9';ctx.fillText('Engineer Ahmed Galal',A4W/2,240);
    ctx.font='500 13px Inter,Arial,sans-serif';ctx.fillStyle='#BCE6DC';ctx.fillText('01035032020   ·   01005222621',A4W/2,266);
    // Property title and concise metadata.
    const title=clean(v.title||v.type||'عقار');rtl(ctx,title,A4W-86,328,A4W-172,34,ink,'700',2);
    rtl(ctx,`${v.type||'عقار'}  ·  ${g}  ·  ${v.purpose||'—'}  ·  ${v.area||v.location||'الفيوم'}`,A4W-86,414,A4W-172,16,muted,'500',2);
    ctx.fillStyle='#174B43';roundRect(ctx,82,468,A4W-164,108,18);ctx.fill();
    rtl(ctx,'السعر المطلوب',A4W-112,486,400,14,'#D9C7A2','600',1);
    rtl(ctx,v.priceText||money(v.price),A4W-112,516,A4W-240,29,'#FFFFFF','700',1);
    rtl(ctx,`المساحة: ${has(v.sizeText)?v.sizeText:(has(v.size)?v.size+' م²':'غير محددة')}`,250,520,250,17,'#FFFFFF','600',1);
    let y=610;
    if(!continued){
      const photo=mediaCache.get(v.imageData),sketch=mediaCache.get(v.sketchData),gap=22,boxW=(A4W-164-gap)/2,mediaH=245;
      if(photo&&sketch){const left=82,right=82+boxW+gap;ctx.fillStyle=soft;roundRect(ctx,left,y,boxW,mediaH,18);ctx.fill();cropImage(ctx,photo,left+8,y+8,boxW-16,mediaH-16);rtl(ctx,'صورة العقار',left+boxW-12,y+mediaH+9,boxW-24,13,muted,'600',1);ctx.fillStyle=soft;roundRect(ctx,right,y,boxW,mediaH,18);ctx.fill();cropImage(ctx,sketch,right+8,y+8,boxW-16,mediaH-16);rtl(ctx,'الكروكي / المخطط',right+boxW-12,y+mediaH+9,boxW-24,13,muted,'600',1);y+=mediaH+48;
      }else if(photo||sketch){const asset=photo||sketch,label=photo?'صورة العقار':'الكروكي / المخطط';ctx.fillStyle=soft;roundRect(ctx,82,y,A4W-164,mediaH,18);ctx.fill();cropImage(ctx,asset,90,y+8,A4W-180,mediaH-16);rtl(ctx,label,A4W-94,y+mediaH+9,A4W-188,13,muted,'600',1);y+=mediaH+48;}
    }
    const all=fields(v),chunkSize=12,start=offset,subset=all.slice(start,start+chunkSize),cols=2,gap=14,fw=(A4W-164-gap)/2,fh=66;
    rtl(ctx,continued?'استكمال بيانات العقار':'تفاصيل ومواصفات العقار',A4W-84,y,A4W-168,21,ink,'700',1);y+=40;
    subset.forEach((f,i)=>{const row=Math.floor(i/cols),col=i%cols,x=82+col*(fw+gap),fy=y+row*(fh+9);drawField(ctx,f,x,fy,fw,fh,{accent:'#174B43',soft:'#E8EEE7',line:'#D6DED3'});});
    y+=Math.ceil(subset.length/cols)*(fh+9)+20;
    const isLast=start+chunkSize>=all.length;
    if(isLast&&has(v.desc)){const desc=clean(v.desc),maxW=A4W-220,font='500 16px Cairo,Arial,sans-serif';ctx.font=font;const lines=wrap(ctx,desc,maxW,font),maxLines=Math.max(2,Math.floor((A4H-190-y)/25));if(y+60<A4H-145){ctx.strokeStyle=line;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(82,y);ctx.lineTo(A4W-82,y);ctx.stroke();rtl(ctx,'الوصف الكامل والملاحظات',A4W-90,y+16,maxW,17,accent,'700',1);lines.slice(0,maxLines).forEach((lineText,i)=>rtl(ctx,lineText,A4W-90,y+48+i*23,maxW,15,ink,'500',1));}}
    // Restrained footer ribbon; no dark slab and no paper-white blocks.
    ctx.fillStyle='#E8EEE7';roundRect(ctx,82,A4H-100,A4W-164,54,15);ctx.fill();ctx.strokeStyle=line;ctx.lineWidth=1;roundRect(ctx,82,A4H-100,A4W-164,54,15);ctx.stroke();
    ctx.font='600 12px Inter,Arial,sans-serif';ctx.fillStyle=ink;ctx.textAlign='center';ctx.direction='ltr';ctx.textBaseline='middle';ctx.fillText(`DREAM HOUSE  ·  ${v.id||''}  ·  ${pageNo} / ${totalPages}`,A4W/2,A4H-81);
    ctx.font='500 10px Inter,Arial,sans-serif';ctx.fillStyle=muted;ctx.fillText('Engineer Ahmed Galal  ·  01035032020  ·  01005222621',A4W/2,A4H-61);
    return c;
  }

  let activePdfUrl='';
  async function deliverPdf(blob,filename){
    let file=null;
    try{file=new File([blob],filename,{type:'application/pdf'})}catch(_){ }
    if(file&&navigator.share&&navigator.canShare){
      try{if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:filename});return 'shared'}}
      catch(e){if(e?.name==='AbortError')return 'cancelled';console.warn('Native PDF share unavailable; using browser fallback',e)}
    }
    if(activePdfUrl){try{URL.revokeObjectURL(activePdfUrl)}catch(_){}}
    activePdfUrl=URL.createObjectURL(blob);
    const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
    if(isIOS){
      // iOS Safari handles a PDF blob as a native document; users can then Save to Files or Share.
      window.location.href=activePdfUrl;
      return 'opened';
    }
    const a=document.createElement('a');a.href=activePdfUrl;a.download=filename;a.rel='noopener';a.style.display='none';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),1200);
    return 'downloaded';
  }
  async function exportPremiumProperties(items,filename){
    await prepareMedia(items);const pages=[];
    items.forEach(item=>{const n=fields(derived(item)).length;const count=Math.max(1,Math.ceil(n/12));for(let i=0;i<count;i++)pages.push({item,continued:i>0,offset:i*12})});
    const jpegs=[];for(let i=0;i<pages.length;i++){const c=premiumPropertyPage(pages[i].item,i+1,pages.length,pages[i].continued,pages[i].offset);jpegs.push(c.toDataURL('image/jpeg',.88));await new Promise(r=>setTimeout(r,0))}
    const blob=addPdf(jpegs);return deliverPdf(blob,filename);
  }

  // DREAM HOUSE social flyer — reference-inspired forest green, champagne gold and ivory.
  function socialFlyerPage(raw,pageNo,totalPages){
    const v=derived(raw),c=document.createElement('canvas');c.width=A4W;c.height=A4H;
    const ctx=c.getContext('2d');
    const P={forest:'#0B3026',forest2:'#103D31',gold:'#C5A66A',gold2:'#D9C18A',ivory:'#F5F0DF',ink:'#17372D',muted:'#6E7568',line:'#C7AD78',white:'#FFFDF5',soft:'#EEE8D5'};
    // Full-bleed dark green canvas and restrained double gold frame.
    ctx.fillStyle=P.forest;ctx.fillRect(0,0,A4W,A4H);
    ctx.strokeStyle=P.gold;ctx.lineWidth=2.2;ctx.strokeRect(48,48,A4W-96,A4H-96);
    ctx.strokeStyle='rgba(197,166,106,.42)';ctx.lineWidth=1;ctx.strokeRect(60,60,A4W-120,A4H-120);

    // Centered company identity, matching the reference hierarchy.
    const centerText=(text,y,size,color,weight='500',direction='rtl')=>{
      ctx.font=`${weight} ${size}px Cairo,Arial,sans-serif`;
      ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='top';ctx.direction=direction;
      ctx.fillText(clean(text),A4W/2,y,A4W-180);
    };
    drawBrandMark(ctx,A4W/2,125,47);
    centerText('DREAM HOUSE',190,34,P.gold2,'700','ltr');
    centerText('للعقارات والاستثمار',238,23,P.ivory,'500');
    centerText('عرض عقاري حصري | بطاقة عقارية تفصيلية',294,22,P.gold2,'500');

    const title=clean(v.title||v.type||'عقار مميز');
    const location=clean(v.area||v.location||v.address||'الفيوم');
    const photo=mediaCache.get(v.imageData)||mediaCache.get(v.sketchData);
    // Large framed property photograph with layered gold corner strokes.
    const px=126,py=365,pw=A4W-252,ph=455;
    ctx.strokeStyle=P.gold;ctx.lineWidth=3;ctx.strokeRect(px-9,py-9,pw+18,ph+18);
    ctx.strokeStyle='rgba(217,193,138,.72)';ctx.lineWidth=1.5;
    ctx.strokeRect(px-22,py-22,pw+44,ph+44);
    ctx.save();ctx.beginPath();ctx.rect(px,py,pw,ph);ctx.clip();
    if(photo){cropImage(ctx,photo,px,py,pw,ph)}
    else{
      const pg=ctx.createLinearGradient(px,py,px+pw,py+ph);
      pg.addColorStop(0,'#D9D5C7');pg.addColorStop(.55,'#A8B2A1');pg.addColorStop(1,'#526C5C');
      ctx.fillStyle=pg;ctx.fillRect(px,py,pw,ph);
      ctx.save();ctx.globalAlpha=.68;drawBrandMark(ctx,A4W/2,py+ph*.43,95);ctx.restore();
      rtl(ctx,'أضف صورة العقار لعرضها هنا',A4W/2+150,py+ph*.76,pw-300,21,P.white,'600',1);
    }
    ctx.restore();

    // Main title and location line.
    rtl(ctx,title,A4W-128,850,A4W-256,43,P.white,'700',2);
    ctx.strokeStyle=P.gold;ctx.lineWidth=1.8;roundRect(ctx,180,930,A4W-360,58,18);ctx.stroke();
    rtl(ctx,'الموقع: '+location,A4W-205,946,A4W-410,22,P.ivory,'600',1);

    // Gold price plaque, then an ivory information panel.
    const price=clean(v.priceText||(has(v.price)?money(v.price):'السعر عند التواصل'));
    ctx.fillStyle=P.gold;roundRect(ctx,350,1010,500,72,18);ctx.fill();
    rtl(ctx,'السعر: '+price,A4W/2+205,1027,410,27,P.forest,'700',1);

    const panelX=112,panelY=1098,panelW=A4W-224,panelH=192;
    ctx.fillStyle=P.ivory;roundRect(ctx,panelX,panelY,panelW,panelH,20);ctx.fill();
    ctx.strokeStyle=P.gold;ctx.lineWidth=2;roundRect(ctx,panelX,panelY,panelW,panelH,20);ctx.stroke();
    const g=groupOf(v);
    const facts=g==='أراضي'?
      [['المساحة',has(v.sizeText)?v.sizeText:(has(v.size)?`${v.size} م²`:'غير محددة')],['الواجهة',v.facade||v.buildingFacade||'غير محددة'],['عرض الشارع',has(v.streetWidth)?`${v.streetWidth} م`:'غير محدد']]:
      g==='شقق'?
      [['المساحة',has(v.sizeText)?v.sizeText:(has(v.size)?`${v.size} م²`:'غير محددة')],['الغرف',hasNonZero(v.rooms)?`${v.rooms} غرف`:'غير محدد'],['الحمامات',hasNonZero(v.baths)?`${v.baths} حمام`:'غير محدد']]:
      g==='عمارات'?
      [['المساحة',has(v.sizeText)?v.sizeText:(has(v.size)?`${v.size} م²`:'غير محددة')],['عدد الأدوار',v.floors||v.floor||'غير محدد'],['المحلات',v.shops||'غير محدد']]:
      [['المساحة',has(v.sizeText)?v.sizeText:(has(v.size)?`${v.size} م²`:'غير محددة')],['النوع',v.type||'عقار'],['الحالة',v.status||'متاح']];
    const colW=panelW/3;
    facts.forEach((f,i)=>{
      const x=panelX+i*colW;
      if(i>0){ctx.strokeStyle=P.gold;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,panelY+28);ctx.lineTo(x,panelY+122);ctx.stroke()}
      rtl(ctx,f[0],x+colW-24,panelY+27,colW-48,21,P.ink,'700',1);
      rtl(ctx,clean(f[1]),x+colW-24,panelY+68,colW-48,23,P.ink,'500',2);
    });
    const featureParts=[v.finish,v.elevator?`أسانسير ${v.elevator}`:'',v.reception,v.kitchen].filter(has);
    const features=featureParts.length?featureParts.join('  •  '):[v.purpose,v.status].filter(has).join('  •  ');
    if(features)rtl(ctx,'المميزات: '+features,A4W-145,panelY+145,panelW-66,20,P.ink,'600',1);

    // Description block, keeping the same right-aligned Arabic editorial rhythm.
    const desc=clean(v.desc||'');
    rtl(ctx,'تفاصيل العقار والمميزات الإضافية',A4W-130,1320,A4W-260,23,P.gold2,'700',1);
    rtl(ctx,desc||'للمزيد من التفاصيل والاستفسار، تواصل مع DREAM HOUSE.',A4W-130,1360,A4W-260,19,P.ivory,'500',3);

    // Contact footer and exact website text requested by the owner.
    ctx.strokeStyle='rgba(197,166,106,.65)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(126,1515);ctx.lineTo(A4W-126,1515);ctx.stroke();
    rtl(ctx,'للتواصل والاستفسار',A4W-130,1540,A4W-260,20,P.gold2,'700',1);
    rtl(ctx,'01035032020  ·  01005222621',A4W-130,1575,A4W-260,22,P.ivory,'600',1);
    ctx.textAlign='center';ctx.textBaseline='top';ctx.direction='ltr';
    ctx.font='600 20px Inter,Arial,sans-serif';ctx.fillStyle=P.gold2;
    ctx.fillText('www.DreamHous.se',A4W/2,1622);
    ctx.font='500 12px Inter,Arial,sans-serif';ctx.fillStyle='rgba(245,240,223,.62)';
    ctx.fillText(`DREAM HOUSE  ·  ${pageNo} / ${totalPages}`,A4W/2,1655);
    return c;
  }

  async function exportSocialFlyers(items,filename){
    await prepareMedia(items);const jpegs=[];for(let i=0;i<items.length;i++){jpegs.push(socialFlyerPage(items[i],i+1,items.length).toDataURL('image/jpeg',.96));await new Promise(r=>setTimeout(r,0))}
    const blob=addPdf(jpegs);return deliverPdf(blob,filename);
  }
  window.DreamHousePDF={preview(kind,items,pageNo=1,totalPages=1){return drawPage(kind,items,pageNo,totalPages)},async export(kind,items,filename,style='details'){if(!Array.isArray(items)||!items.length)throw new Error('لا توجد بيانات للتصدير');if(kind==='clients'){await prepareMedia([]);const groups=[];for(let i=0;i<items.length;i+=3)groups.push(items.slice(i,i+3));const jpegs=groups.map((g,i)=>drawPage('clients',g,i+1,groups.length).toDataURL('image/jpeg',.88));const blob=addPdf(jpegs);return deliverPdf(blob,filename)}return style==='social'?exportSocialFlyers(items,filename):exportPremiumProperties(items,filename)}};
})();
