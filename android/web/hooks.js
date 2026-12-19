// Loaded in the same module as the popup, after its initial state is ready.
globalThis.openFixture=id=>{
 if(/^\d{1,20}$/.test(id)){if($('#editor').open)$('#editor').close();startDetail(id)}
};
globalThis.importBackup=async()=>{
 try{
  const q=preferences(JSON.parse(PulseDevice.takeImport()),{expand:true,backup:true});
  await db.set({prefs:q});p=q;render();tip('Settings imported');
 }catch{tip('Select a valid CricPulse settings file.')}
};
globalThis.phoneBack=()=>{
 if($('#editor').open){$('#editor').close();return}
 if(expanding){finishVolume();return}
 if(detailId){detailId='';page=fromPage;render();jump();return}
 if(page!=='Matches'){page='Matches';render();jump();return}
 PulseDevice.minimize();
};
globalThis.deviceStatus=()=>{if(!PulseDevice.allowed())tip('Enable notifications in Android settings to receive alerts.')};
PulseDevice.ready();
