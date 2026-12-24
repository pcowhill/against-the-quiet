import {Game,dist} from '../src/game/simulation'
import {fresh} from '../src/game/save'
import {defaults,type Band} from '../src/game/content'
export function run(m:number,band:Band,move:boolean,solo:'guitar'|'drums'='guitar',calls=false,route=[3,0,5,1,7,2]){
 const g=new Game(m,{...fresh(),band},{...defaults,solo})
 let target=0
 for(let i=0;i<3200&&!g.done;i++){
 if(move){
 const s=m===2?g.sites[route[target]]:{x:5*Math.cos(i*.045),z:4*Math.sin(i*.045),charge:0}
 if(!s)break
 if(s.charge===1)target++
 g.input.move={x:s.x-g.lead.x,z:s.z-g.lead.z}
 }
 if(calls&&g.enemies.some(e=>dist(e,g.lead)<4)&&g.beat%8<2)g.call()
 g.advance(g.time+.1)
 }
 return g
}
const crew:Band[]=[{guitar:'wire'},{guitar:'acoustic'},{guitar:'tele'},{guitar:'acoustic',drums:'bongo'},{guitar:'tele',drums:'bongo'},{guitar:'acoustic',drums:'bongo',bass:'bass'},{guitar:'electric',drums:'kit',bass:'slap',keys:'piano'}]
for(const [j,b] of crew.entries())for(const m of [0,1,2]){
 if(m===2&&!b.bass||m===1&&!b.drums)continue
 console.log(j,m,...[false,true,true].flatMap((move,index)=>(m===1?['guitar','drums'] as const:[undefined]).map(solo=>{
 const g=run(m,b,index===2,solo,move)
 return [g.time.toFixed(),g.stats.hp.toFixed(),g.stats.kills,g.stats.amps||0].join('/')
 })))
}
