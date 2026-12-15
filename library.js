// One slot per physical box, in shelf order. No network requests for study tapes.
// To replace one: set kind to 'audience', supply a same-origin audio file,
// date (YYYY-MM-DD), band, venue, taper, sourceURL, and permission evidence.
// Example permission shape: { approved: true, terms: '...', evidenceURL: '...' }.
// Use a short, cleared selection for the in-memory player, not an entire show.
const boxes = ['I','II','III'].map((number,i)=>({
  kind:'study', band:'Furthur', venue:'String study', label:'No. '+number,
  date:null, taper:null, sourceURL:null, file:null,
  permission:{approved:false,terms:'Original synthesized test audio only',evidenceURL:null},
  ink:['#233142','#382719','#1d3044'][i]
}));
function tapeLabel(b){
  return b.date?b.date.split('-').slice(1).concat(b.date.slice(2,4)).join('.'):b.label;
}
function clearedFile(b){
  if(b.kind!=='audience'||b.permission?.approved!==true||!b.permission.terms||
     !b.permission.evidenceURL||!b.sourceURL||!b.taper||!b.date||!b.venue||!b.file)
    throw Error('This tape is not cleared for playback.');
  const file=new URL(b.file,location.href);
  if(file.origin!==location.origin)throw Error('Use a local audio file.');
  return file;
}
