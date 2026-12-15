export const storage='polis.cities.1'
export const backupKey=storage+'.backup'

const playable=city=>city?.buildings?.length>0

// Read the stored worlds without discarding anything that can still be played.
// problem is 'recovered' when another city had to be opened, and 'broken' when
// nothing could be used. Either way the caller keeps a copy of the raw text
// before the next autosave replaces it.
export function readSaves(raw){
  if(raw==null)return {data:null}
  let data
  try{data=JSON.parse(raw)}catch{return {data:null,problem:'broken'}}
  if(!Array.isArray(data?.games))return {data:null,problem:'broken'}
  if(playable(data.games[data.current]))return {data}
  const current=data.games.findIndex(playable)
  if(current<0)return {data:null,problem:'broken'}
  data.current=current
  return {data,problem:'recovered'}
}
