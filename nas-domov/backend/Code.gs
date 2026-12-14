const ledgerName_ = 'Náš domov – verzie';
const folderPrefix_ = 'nas-domov-';
const maxBody_ = 3500000;
const configuredEmail_ = value => String(value || '').trim().toLowerCase();

function setup() {
  const props=PropertiesService.getScriptProperties();
  for (const key of ['SHEET_ID','OWNER_EMAIL','PARTNER_EMAIL','GOOGLE_CLIENT_ID']) {
    if (!props.getProperty(key)) throw Error('Chýba vlastnosť '+key);
  }
  if (configuredEmail_(props.getProperty('OWNER_EMAIL'))===configuredEmail_(props.getProperty('PARTNER_EMAIL'))) throw Error('Zadajte dve rôzne adresy.');
  return locked_(()=>{
    const book=SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
    let sheet=book.getSheetByName(ledgerName_);
    if (!sheet) {
      sheet=book.insertSheet(ledgerName_);
      sheet.appendRow(['Verzia','Dátum UTC','Používateľ','Operácia','ID požiadavky','Časti JSON →']);
      sheet.setFrozenRows(1);
    }
    if (sheet.getLastRow()===1) {
      const initial=initialState_();
      append_(sheet,0,initial,'systém','Import pôvodného Excelu','seed');
    }
    if (!props.getProperty('BACKUP_FOLDER_ID')) {
      const folder=DriveApp.createFolder('Náš domov – súkromné zálohy');
      props.setProperty('BACKUP_FOLDER_ID',folder.getId());
    }
    if (!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='scheduledBackup')) {
      ScriptApp.newTrigger('scheduledBackup').timeBased().everyDays(1).atHour(3).inTimezone('Europe/Bratislava').create();
    }
  });
}

function doGet() { return output_({ok:true,service:'Náš domov'}); }

function doPost(event) {
  try {
    if (!event?.postData || event.postData.contents.length>maxBody_) throw Error('Požiadavka je príliš veľká.');
    const envelope=JSON.parse(event.postData.contents);
    const email=envelope.signature?sitesEmail_(envelope):googleEmail_(envelope.token);
    const data=envelope.signature?JSON.parse(envelope.payload):envelope;
    return output_({ok:true,...locked_(()=>operate_(data,email))});
  } catch(error) {
    return output_({ok:false,error:String(error.message || 'Požiadavka zlyhala.')});
  }
}

function output_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

function sitesEmail_(envelope) {
  const key=PropertiesService.getScriptProperties().getProperty('SITES_BRIDGE_KEY');
  const {ts,email,payload,signature}=envelope;
  if (!key || typeof ts!=='string' || !/^\d{10}$/.test(ts) || Math.abs(Date.now()/1000-Number(ts))>60 ||
      typeof email!=='string' || typeof payload!=='string' || typeof signature!=='string' ||
      !/^[a-f0-9]{64}$/.test(signature)) throw Error('Neplatné prepojenie Sites.');
  const digest=Utilities.computeHmacSha256Signature(ts+'.'+email+'.'+payload,key,Utilities.Charset.UTF_8);
  const expected=digest.map(byte=>(byte&255).toString(16).padStart(2,'0')).join('');
  let difference=0;
  for(let i=0;i<64;i++) difference|=expected.charCodeAt(i)^signature.charCodeAt(i);
  if(difference) throw Error('Neplatné prepojenie Sites.');
  return configuredEmail_(email);
}

function googleEmail_(token) {
  if (typeof token!=='string' || token.length>6000 || !/^[\w.-]+$/.test(token)) throw Error('Prihláste sa cez Google.');
  const digest=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,token));
  const cache=CacheService.getScriptCache();
  const cached=cache.get(digest);
  if (cached) return cached;
  const response=UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token='+encodeURIComponent(token),{muteHttpExceptions:true});
  if (response.getResponseCode()!==200) throw Error('Prihlásenie vypršalo alebo je neplatné.');
  const claims=JSON.parse(response.getContentText());
  const client=PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID');
  const remaining=Number(claims.exp)-Math.floor(Date.now()/1000);
  if (!client || claims.aud!==client || !['accounts.google.com','https://accounts.google.com'].includes(claims.iss) || String(claims.email_verified)!=='true' || !(remaining>0) || !claims.sub || !claims.email) throw Error('Neplatný účet Google.');
  const email=configuredEmail_(claims.email);
  if (!email.endsWith('@gmail.com') && !claims.hd) throw Error('Použite adresu Gmail alebo spravovaný účet Google Workspace.');
  cache.put(digest,email,Math.min(remaining,300));
  return email;
}

function locked_(callback) {
  const lock=LockService.getScriptLock();
  if (!lock.tryLock(15000)) throw Error('Úložisko sa používa. Skúste znova.');
  try {return callback();}
  finally {lock.releaseLock();}
}

function sheet_() {
  const id=PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  const sheet=SpreadsheetApp.openById(id).getSheetByName(ledgerName_);
  if (!sheet) throw Error('Najprv spustite setup v editore Apps Script.');
  return sheet;
}
function read_(sheet) {
  const row=sheet.getRange(sheet.getLastRow(),1,1,sheet.getLastColumn()).getValues()[0];
  return {version:Number(row[0]), state:JSON.parse(row.slice(5).map(part=>String(part).slice(1)).join(''))};
}
function append_(sheet,version,state,actor,operation,request) {
  const content=JSON.stringify(state);
  if (content.length>2600000) throw Error('Databáza dosiahla limit veľkosti.');
  const chunks=[];
  for (let i=0;i<content.length;) {
    let end=Math.min(content.length,i+24000);
    if (/[\uD800-\uDBFF]/.test(content.charAt(end-1))) end--;
    // Prefix each cell so Sheets always stores plain text.
    chunks.push('~'+content.slice(i,end));
    i=end;
  }
  const values=[version,new Date().toISOString(),actor,operation,request,...chunks];
  const row=sheet.getLastRow()+1;
  if (sheet.getMaxRows()<row) sheet.insertRowsAfter(sheet.getMaxRows(),100);
  if (sheet.getMaxColumns()<values.length) sheet.insertColumnsAfter(sheet.getMaxColumns(),values.length-sheet.getMaxColumns());
  sheet.getRange(row,1,1,values.length).setValues([values]);
  SpreadsheetApp.flush();
}

function operate_(data,email) {
  const props=PropertiesService.getScriptProperties();
  const owner=configuredEmail_(props.getProperty('OWNER_EMAIL'));
  const defaultPartner=configuredEmail_(props.getProperty('PARTNER_EMAIL'));
  const sheet=sheet_();
  const current=read_(sheet);
  const partner=configuredEmail_(current.state.partnerEmail || defaultPartner);
  if (email!==owner && email!==partner) throw Error('Prístup má iba dvojica schválených účtov.');
  const admin=email===owner;
  if (data.op==='get') {
    const profileId=admin?'P1':'P2';
    if (Number(data.version)===current.version) return {version:current.version,admin,profileId};
    return {...current,admin,profileId};
  }
  if (data.op==='history') {
    const last=sheet.getLastRow();
    const length=Math.min(last-1,200);
    const rows=sheet.getRange(last-length+1,1,length,4).getValues();
    return {history:rows.reverse().map(([version,time,actor,operation])=>({version,time,actor,operation}))};
  }
  if (data.op==='backups') return {backups:listBackups_()};
  if (data.op==='backup') return {backup:makeBackup_(current,'ručná-'+Date.now()).getName()};
  if (!/^[\w-]{10,90}$/.test(data.request || '')) throw Error('Chýba ID zmeny.');
  const repeated=sheet.getRange(2,5,sheet.getLastRow()-1,1).createTextFinder(data.request).matchEntireCell(true).findNext();
  if (repeated) return current;
  if (Number(data.version)!==current.version) throw Error('Dáta medzitým aktualizoval druhý používateľ. Obnovte údaje a skúste znova.');
  let operation;
  if (data.op==='change') {
    mutate(current.state,data.action);
    operation=({save:'Uloženie',delete:'Presun do koša',undelete:'Obnova z koša'})[data.action.type]+' · '+data.action.key+' · '+data.action.id;
  } else if (data.op==='import') {
    operation='Hromadný import Excelu ('+mergeImport(current.state,data.actions)+')';
  } else if (data.op==='restore' && admin && data.confirm==='OBNOVIŤ') {
    const old=current.state;
    const file=backupFile_(data.file);
    const restored=JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    for (const key of collections) if (!Array.isArray(restored.state?.[key])) throw Error('Neplatná záloha.');
    makeBackup_(current,'pred-obnovou-'+Date.now());
    current.state=restored.state;
    current.state.partnerEmail=old.partnerEmail;
    operation='Obnova zálohy '+file.getName();
  } else if (data.op==='partner' && admin) {
    const value=configuredEmail_(data.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value===owner) throw Error('Zadajte odlišnú platnú adresu Google.');
    current.state.partnerEmail=value;
    operation='Zmena prístupu druhého používateľa';
  } else {
    throw Error('Operácia nie je povolená.');
  }
  current.version++;
  append_(sheet,current.version,current.state,email,operation,data.request);
  return current;
}

function folder_() {
  return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('BACKUP_FOLDER_ID'));
}
function makeBackup_(current,suffix) {
  const folder=folder_();
  const name=folderPrefix_+suffix+'.json';
  const matches=folder.getFilesByName(name);
  if (matches.hasNext()) return matches.next();
  return folder.createFile(Utilities.newBlob(JSON.stringify({...current,time:new Date().toISOString()}),'application/json',name));
}
function listBackups_() {
  const files=folder_().getFiles();
  const backups=[];
  while(files.hasNext()) {
    const file=files.next();
    if (file.getName().startsWith(folderPrefix_)) backups.push({id:file.getId(),name:file.getName(),time:file.getDateCreated().toISOString()});
  }
  return backups.sort((a,b)=>b.time.localeCompare(a.time));
}
function backupFile_(id) {
  if (!listBackups_().some(file=>file.id===id)) throw Error('Záloha sa v tomto priečinku nenašla.');
  return DriveApp.getFileById(id);
}
function scheduledBackup() {
  locked_(()=>{
    const current=read_(sheet_());
    const date=Utilities.formatDate(new Date(),'Europe/Bratislava','yyyy-MM-dd');
    makeBackup_(current,'denná-'+date);
    makeBackup_(current,'mesačná-'+date.slice(0,7));
    const cutoff=new Date(date+'T00:00:00Z');
    cutoff.setUTCDate(cutoff.getUTCDate()-29);
    for(const file of listBackups_()) {
      const match=file.name.match(/^nas-domov-denná-(\d{4}-\d{2}-\d{2})\.json$/);
      if (match && match[1]<cutoff.toISOString().slice(0,10)) DriveApp.getFileById(file.id).setTrashed(true);
    }
  });
}
