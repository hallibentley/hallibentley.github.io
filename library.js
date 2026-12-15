// Shelf order. Each recording pairs its exact local filename with the
// matching strip in concert-boxes.png (top, bottom, inclination).
const boxes = [
  ["beat it on down the line, boston music hall 1973-12-02.mp3", "gd73-12-02.aud.vernon.17278.sbeok.shnf", "Unknown", 0, 284, -.009],
  ["casey jones, capitol theater 1970-11-08.mp3", "gd1970-11-08.aud.weiner.28609.sbeok.shnf", "Ken & Judy Lee", 284, 531, .004],
  ["cumberland blues, hollywood palladium 1971-08-06.mp3", "gd71-08-06.aud.bertrando.yerys.129.sbeok.shnf", "Rob Bertrando", 531, 789, -.006],
  ["i know you rider, providence civic center 1974-06-26.mp3", "gd74-06-26.moore.weiner.gdADT17.16037.sbeok.shnf", "Jerry Moore", 789, 1024, .005],
].map(([name,id,taper,top,bottom,angle])=>{
  const [,song,venue,date]=name.match(/^(.+), (.+) (\d{4}-\d{2}-\d{2})\.mp3$/);
  const title=text=>text.replace(/\b\w/g,c=>c.toUpperCase()).replace(' On Down The ',' on Down the ');
  return {song:title(song),venue:title(venue),date,file:'audio/'+encodeURIComponent(name),top,bottom,angle,kind:'audience',
    sourceURL:'https://archive.org/details/'+id,taper,
    permission:{approved:true,terms:'Noncommercial audience tape exchange',evidenceURL:'https://archive.org/details/GratefulDead'}};
});
const tapeHeight=24;
const tapeY=i=>490-(boxes.length-i)*tapeHeight;
function tapeLabel(b){return [b.song,b.venue,b.date].join(' · ')}
function clearedFile(b){
  if(b.kind!=='audience'||b.permission?.approved!==true||!b.permission.terms||
     !b.permission.evidenceURL||!b.sourceURL||!b.taper||!b.date||!b.venue||!b.file)
    throw Error('This tape is not cleared for playback.');
  const file=new URL(b.file,location.href);
  if(file.origin!==location.origin)throw Error('Use a local audio file.');
  return file;
}
