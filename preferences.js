const verseFiles={
  112:dirs[0],118:dirs[1],123:dirs[2],53:dirs[3],
  102:'MaherAlMuaiqly128kbps',113:'Minshawy_Mujawwad_192kbps',
  31:'Saood_ash-Shuraym_128kbps',54:'Abdurrahmaan_As-Sudais_192kbps',
  92:'Yasser_Ad-Dussary_128kbps',62:'Abdullaah_3awwaad_Al-Juhaynee_128kbps',
  76:'Ali_Jaber_64kbps',5:'ahmed_ibn_ali_al_ajamy_128kbps',81:'Fares_Abbad_64kbps',
  30:'Ghamadi_40kbps',4:'Abu_Bakr_Ash-Shaatree_128kbps',86:'Nasser_Alqatami_128kbps',
  109:'Muhammad_Ayyoub_128kbps',51:'Abdul_Basit_Mujawwad_128kbps',
  119:'Husary_128kbps_Mujawwad',67:'Muhsin_Al_Qasim_192kbps',59:'Abdullah_Matroud_128kbps'
}
const readerSections={learn:'الحفظ',book:'المصحف',library:'الاستماع'}
const previousVoice=[112,118,123,53][S.reader]||112
const savedVoice=recBy(lookup('wirdiAudioV1',{})?.id)?.id
const prefs=S.readerPrefs??={all:previousVoice,book:savedVoice||0,library:savedVoice||0}
prefs.all=recBy(prefs.all)?.id||112
for(const k in readerSections)prefs[k]=recBy(prefs[k])?.id===prefs.all?0:recBy(prefs[k])?.id||0
const voiceFor=k=>recBy(prefs[k]||prefs.all)
const voiceLabel=c=>c.name+' · '+c.type
function storeVoices(){
  LF.id=voiceFor('library').id
  persist()
  save()
}
storeVoices()
function voiceSelect(k){
  let items=k==='all'?'':'<option value="0">الموحّد · '+voiceLabel(voiceFor('all'))+'</option>'
  for(const c of CATALOG)items+='<option value="'+c.id+'" '+(prefs[k]===c.id?'selected':'')+'>'+voiceLabel(c)+(!c.time&&!verseFiles[c.id]?' · سور فقط':'')+'</option>'
  let label=k==='all'?'القارئ الموحّد':'قارئ '+readerSections[k]
  return '<label>'+label+'<select aria-label="'+label+'" onchange="setVoice(\''+k+'\',+this.value)">'+items+'</select></label>'
}
function voicePanel(mode,expanded=false){
  let custom=Object.keys(readerSections).filter(k=>prefs[k])
  let html=mode==='all'?voiceSelect('all')+'<small>اختيار قارئ موحّد يطبّقه على الأقسام الثلاثة ويلغي التخصيص.</small>'+
    '<details '+(expanded?'open':'')+'><summary>تخصيص كل قسم · '+(custom.length?custom.map(k=>readerSections[k]).join('، '):'الكل موحّد')+'</summary>'+
    Object.keys(readerSections).map(voiceSelect).join('')+(custom.length?B('توحيد جميع الأقسام',"setVoice('all',prefs.all)",'check','box wide'):'')+'</details>':voiceSelect(mode)
  let c=voiceFor('learn'),b=voiceFor('book')
  if(mode!=='book'&&!c.time&&!verseFiles[c.id])html+='<small>تسجيل الحفظ متاح بسور كاملة فقط. اختر تسجيلًا آخر لتكرار الآيات.</small>'
  if(mode!=='learn'&&!b.time)html+='<small>قارئ المصحف متاح من بداية السورة دون متابعة متزامنة.</small>'
  return '<section class="voicePanel" data-mode="'+mode+'">'+html+'<small role="status" id="voiceStatus"></small></section>'
}
function setVoice(k,id){
  stopPlay()
  if(k==='all'){
    prefs.all=id
    for(let key in readerSections)prefs[key]=0
  }else if(k==='default')prefs.all=id
  else prefs[k]=id===prefs.all?0:id
  if(k==='library'||k==='all'||k==='default'){
    music.pause()
    if(!loaded)serial++
    songSearch=''
    album=0
  }
  storeVoices()
  let panel=dlg.open&&dlg.querySelector('.voicePanel')
  if(panel){
    let mode=panel.dataset.mode,open=panel.querySelector('details')?.open
    panel.outerHTML=voicePanel(mode,open)
    $('#voiceStatus').textContent='تم حفظ الاختيار'
  }
  render()
}
function bookVoice(){
  modal('قارئ المصحف',voicePanel('book')+B('تم','dlg.close()','check','main wide'))
}
function voiceMessage(t){
  if(!dlg.open)return notify(t)
  let msg=dlg.querySelector('#voiceStatus')
  if(!msg){msg=document.createElement('p');msg.setAttribute('role','status');msg.id='voiceStatus';dlg.append(msg)}
  msg.textContent=t
}
playBook=(s,a)=>{
  let c=voiceFor('book')
  if(!available(c,s))return notify('هذه السورة غير متاحة بصوت '+c.name+'، اختر قارئًا آخر')
  if(!c.time){
    if(!confirm('هل تريد الاستماع إلى سورة '+chapterName(s)+' من البداية بصوت '+c.name+' دون متابعة الآيات؟'))return
    follow=false
    return runQueue([[c.id,s]])
  }
  follow=true
  runQueue([[c.id,s,a,rows(s).length-1]])
}

async function verseTimings(c,s){
  let url='https://www.mp3quran.net/api/v3/ayat_timing?surah='+s+'&read='+c.time
  let cache=await window.caches?.open(downloadCache).catch(()=>null)
  let hit=await cache?.match(url)
  let r=hit||await fetch(url,{signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error()
  let a=await r.clone().json()
  if(!Array.isArray(a))throw Error()
  if(!hit)cache?.put(url,r).catch(()=>{})
  return a
}
playRange=async(from,to,s=S.s)=>{
  music.pause()
  if(!loaded)serial++
  stopPlay()
  const token=playToken,c=voiceFor('learn'),folder=verseFiles[c.id]
  if(!available(c,s))return voiceMessage('هذه السورة غير متاحة بهذا الصوت.')
  if(!folder&&!c.time)return voiceMessage('اختر قارئًا يدعم تكرار الآيات أو استمع إلى السورة كاملة في قسم الاستماع.')
  let idx=from,reps=0,times,timer
  const valid=()=>token===playToken
  function fail(){
    if(!valid())return
    stopPlay()
    voiceMessage('تعذّر تحميل الآية. تحقّق من الاتصال أو اختر تسجيلًا آخر.')
  }
  function next(){
    if(!valid())return
    clearTimeout(timer)
    audio.onended=audio.ontimeupdate=audio.onplaying=null
    audio.pause()
    if(++idx>to){idx=from;if(++reps>=S.repeat)return}
    setTimeout(play,S.delay*1000)
  }
  function play(){
    if(!valid())return
    audio.onerror=fail
    if(folder)audio.src='https://everyayah.com/data/'+folder+'/'+pad(s)+pad(idx+1)+'.mp3'
    else{
      let t=times.find(x=>x.ayah==idx+1)
      if(!t||!(t.end_time>t.start_time))return fail()
      audio.currentTime=t.start_time/1000
      function check(){
        if(!valid()||audio.ontimeupdate!==check)return
        clearTimeout(timer)
        let left=t.end_time-audio.currentTime*1000
        if(left<=10)return next()
        if(!audio.paused)timer=setTimeout(check,Math.max(20,left/audio.playbackRate))
      }
      audio.onplaying=audio.ontimeupdate=check
    }
    audio.playbackRate=S.speed
    audio.onended=next
    audio.play().catch(fail)
  }
  if(folder)return play()
  try{
    times=await verseTimings(c,s)
    if(!valid())return
    audio.onerror=fail
    audio.onloadedmetadata=()=>{audio.onloadedmetadata=null;play()}
    audio.preload='auto'
    audio.src=srcFor(c,s)
  }catch{fail()}
}
render()
