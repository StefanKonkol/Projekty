/* Minimal OOXML reader/writer. Formulas from uploads are never run. */
const encoder=new TextEncoder(), decoder=new TextDecoder();
const bytes=text=>encoder.encode(text);
const xml=value=>String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
const crcTable=Array.from({length:256},(_,i)=>{
  for(let bit=0;bit<8;bit++) i=(i>>>1)^((i&1)?0xedb88320:0);
  return i>>>0;
});
function crc32(data) {
  let n=0xffffffff;
  for(const byte of data) n=(n>>>8)^crcTable[(n^byte)&255];
  return (n^0xffffffff)>>>0;
}
function zipFiles(files) {
  let offset=0, size=0;
  const local=[], central=[];
  for(const [name,text] of Object.entries(files)) {
    const n=bytes(name), b=bytes(text), l=new Uint8Array(30), c=new Uint8Array(46);
    const lv=new DataView(l.buffer), cv=new DataView(c.buffer);
    lv.setUint32(0,0x04034b50,true); lv.setUint16(4,20,true);
    cv.setUint32(0,0x02014b50,true); cv.setUint16(4,20,true); cv.setUint16(6,20,true);
    const crc=crc32(b);
    lv.setUint32(14,crc,true); cv.setUint32(16,crc,true);
    for(const p of [18,22]) lv.setUint32(p,b.length,true);
    for(const p of [20,24]) cv.setUint32(p,b.length,true);
    lv.setUint16(26,n.length,true); cv.setUint16(28,n.length,true); cv.setUint32(42,offset,true);
    local.push(l,n,b); central.push(c,n);
    offset+=l.length+n.length+b.length; size+=c.length+n.length;
  }
  const end=new Uint8Array(22), view=new DataView(end.buffer);
  view.setUint32(0,0x06054b50,true); view.setUint16(8,central.length/2,true); view.setUint16(10,central.length/2,true);
  view.setUint32(12,size,true); view.setUint32(16,offset,true);
  return new Blob([...local,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const sheetNS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const relNS='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkgNS='http://schemas.openxmlformats.org/package/2006/relationships';
const ctNS='http://schemas.openxmlformats.org/package/2006/content-types';
const sheetTitles={expenses:'Výdavky',savings:'Sporenie aplikácie',finance:'Financovanie',suppliers:'Dodávatelia',invoices:'Faktúry',categories:'Kategórie aplikácie',profiles:'Profily'};
function column(n) {
  let out='';
  for(n++;n>0;n=Math.floor((n-1)/26)) out=String.fromCharCode(65+(n-1)%26)+out;
  return out;
}
function writeExcel(state) {
  const sheets=collections.map(key=>{
    const header=['id',...Object.keys(schemas[key])];
    return {name:sheetTitles[key],rows:[header,...live(state,key).map(row=>header.map(k=>row[k]??''))]};
  });
  const flows=financePlan(state,monthNow()).rows;
  sheets.push({name:'Cash flow 36 mesiacov',rows:[['Mesiac','Počiatočný zostatok','Príjmy a sporenie','Výdavky na stavbu','Čerpanie úverov','Splátky úverov','Konečný zostatok'],...flows.map(r=>[r.month,r.opening,r.contribution,r.planned+r.paidInMonth,r.inflow,r.repayments,r.plannedBalance])]});
  const files={
    '[Content_Types].xml':`<Types xmlns="${ctNS}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
    '_rels/.rels':`<Relationships xmlns="${pkgNS}"><Relationship Id="rId1" Type="${relNS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml':`<workbook xmlns="${sheetNS}" xmlns:r="${relNS}"><sheets>${sheets.map((s,i)=>`<sheet name="${xml(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${pkgNS}">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${relNS}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`
  };
  sheets.forEach(({rows},i)=>{
    files[`xl/worksheets/sheet${i+1}.xml`]=`<worksheet xmlns="${sheetNS}"><sheetData>${rows.map((row,j)=>`<row r="${j+1}">${row.map((v,k)=>{
      const ref=column(k)+(j+1);
      if (typeof v==='number') return `<c r="${ref}"><v>${v}</v></c>`;
      if (typeof v==='boolean') return `<c r="${ref}" t="b"><v>${v?1:0}</v></c>`;
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    }).join('')}</row>`).join('')}</sheetData></worksheet>`;
  });
  return zipFiles(files);
}
async function unzipExcel(file) {
  if(file.size>8e6 || file.size<22) throw Error('Vyberte súbor XLSX veľký najviac 8 MB.');
  const buf=await file.arrayBuffer(), view=new DataView(buf);
  let e=buf.byteLength-22;
  while(e>=Math.max(0,buf.byteLength-65557) && view.getUint32(e,true)!==0x06054b50) e--;
  if(e<Math.max(0,buf.byteLength-65557)) throw Error('Súbor nie je platný XLSX.');
  let at=view.getUint32(e+16,true);
  const count=view.getUint16(e+10,true), entries=new Map();
  if(count>1500) throw Error('Zošit obsahuje príliš veľa súborov.');
  for(let i=0;i<count;i++) {
    if(view.getUint32(at,true)!==0x02014b50) throw Error('Poškodená štruktúra XLSX.');
    const length=view.getUint16(at+28,true);
    const name=decoder.decode(new Uint8Array(buf,at+46,length));
    entries.set(name,{method:view.getUint16(at+10,true),packed:view.getUint32(at+20,true),size:view.getUint32(at+24,true),offset:view.getUint32(at+42,true),crc:view.getUint32(at+16,true)});
    at+=46+length+view.getUint16(at+30,true)+view.getUint16(at+32,true);
  }
  let budget=24e6;
  return async name=>{
    const entry=entries.get(name);
    if(!entry) return null;
    const {size,packed,offset,method,crc}=entry;
    if(size>budget || size>8e6) throw Error('Rozbalený zošit je príliš veľký.');
    budget-=size;
    const start=offset+30+view.getUint16(offset+26,true)+view.getUint16(offset+28,true);
    const chunk=new Uint8Array(buf,start,packed);
    let output=chunk;
    if(method===8) {
      const reader=new Blob([chunk]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      output=new Uint8Array(size);
      let written=0;
      for(let part=await reader.read();!part.done;part=await reader.read()) {
        if(written+part.value.length>size) {await reader.cancel(); throw Error('Neplatná veľkosť XLSX.');}
        output.set(part.value,written); written+=part.value.length;
      }
      if(written!==size) throw Error('Poškodený obsah XLSX.');
    } else if(method!==0) throw Error('Nepodporovaná kompresia XLSX.');
    if(output.length!==size || crc32(output)!==crc) throw Error('Neplatný kontrolný súčet XLSX.');
    const doc=new DOMParser().parseFromString(decoder.decode(output),'application/xml');
    if(doc.querySelector('parsererror') || doc.doctype) throw Error('Neplatné XML v zošite.');
    return doc;
  };
}
async function parseExcel(file) {
  const read=await unzipExcel(file);
  const book=await read('xl/workbook.xml');
  const rel=await read('xl/_rels/workbook.xml.rels');
  if(!book || !rel) throw Error('Chýba štruktúra Excelu.');
  const local=(node,name)=>[...(node?.getElementsByTagNameNS('*',name)||[])];
  const strings=local(await read('xl/sharedStrings.xml'),'si').map(node=>local(node,'t').map(t=>t.textContent).join(''));
  const byId=new Map(local(rel,'Relationship').map(node=>[node.getAttribute('Id'),node.getAttribute('Target')]));
  const date1904=local(book,'workbookPr')[0]?.getAttribute('date1904');
  const day=value=>typeof value==='number' ? new Date(Date.UTC(date1904==='1' || date1904==='true'?1904:1899,date1904==='1' || date1904==='true'?0:11,date1904==='1' || date1904==='true'?1:30)+value*86400000).toISOString().slice(0,10) : value;
  const actions=[];
  const id=()=>crypto.randomUUID();
  let original=false;
  for(const sh of local(book,'sheet')) {
    const title=sh.getAttribute('name');
    const key=collections.find(k=>sheetTitles[k]===title);
    if(key==='profiles' || (!key && !['Zoznam','Sporenie','Kategorie'].includes(title))) continue;
    const target=byId.get(sh.getAttributeNS(relNS,'id'));
    if(!target) continue;
    const path=new URL(target,'https://xlsx.local/xl/').pathname.slice(1);
    const data=await read(path);
    for(const r of local(data,'row')) {
      const number=Number(r.getAttribute('r'));
      if (number<(key || title==='Kategorie'?2:3)) continue;
      const values=[];
      for(const c of local(r,'c')) {
        const letter=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0] || '';
        const index=[...letter].reduce((x,char)=>x*26+char.charCodeAt(0)-64,0)-1;
        if(index<0 || index>100) continue;
        const t=c.getAttribute('t'), v=local(c,'v')[0]?.textContent;
        values[index]=t==='inlineStr' ? local(c,'t').map(t=>t.textContent).join('') : t==='s' ? strings[Number(v)] : t==='b' ? v==='1' : v===undefined ? '' : (!t || t==='n') && v!=='' ? Number(v) : v;
      }
      if(key) {
        if(!values[0]) continue;
        const row=Object.fromEntries(['id',...Object.keys(schemas[key])].map((k,i)=>[k,values[i]]));
        actions.push({key,row});
      } else if(title==='Zoznam' && values[2]) {
        original=true;
        const fields='category name stage room amount status month date payer supplier warranty note link'.split(' ');
        const row=Object.fromEntries(fields.map((f,i)=>[f,values[i+1]]));
        row.date=day(row.date); row.warranty=day(row.warranty);
        actions.push({key:'expenses',row:{id:'Z'+number,...row}});
      } else if(title==='Sporenie' && values[1]) {
        original=true;
        actions.push({key:'savings',row:{id:'S'+number,month:values[1],stevo:values[2],betka:values[3],note:values[12]}});
      } else if(title==='Kategorie') {
        ['room','status','priority','stage'].forEach((group,i)=>{
          if(values[i]) actions.push({key:'categories',row:{id:id(),group,name:values[i]}});
        });
      }
    }
  }
  if(!actions.length) throw Error('Zošit nemá rozpoznateľné údaje aplikácie.');
  return {actions,original};
}
