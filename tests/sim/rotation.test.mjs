import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {projection,facing} from '../../src/view.js'
import {point,tile,DX,DY,W,H} from '../../src/world.js'
import {buildings,createGame,analyse,levels} from '../../src/game.js'
import {wonders} from '../../src/wonders.js'
import {Scene,spriteList,homeSprite} from '../../src/render.js'

const views=[0,1,2,3].map(projection)
function near(actual,expected){
  assert.ok(Math.abs(actual-expected)<1e-8,actual+' ≠ '+expected)
}
test('quarter turns keep tile dimensions, handedness and inverse picking',()=>{
  for(const v of views){
    for(const [x,y] of [[0,0],[0,H],[W,0],[W,H],[128.6,631.2]]){
      const p=v.project({x,y}),z=v.unproject(p.x,p.y)
      assert.ok(p.x>=0&&p.x<=v.width&&p.y>=0&&p.y<=v.height)
      near(z.x,x);near(z.y,y)
    }
    for(let i=-35;i<=49;i+=4)for(let j=-40;j<=32;j+=3){
      const here=v.point(i,j),next=v.point(i+1,j)
      near(next.x-here.x,[DX,-DX,-DX,DX][v.turn])
      near(next.y-here.y,[DY,DY,-DY,-DY][v.turn])
      const p=v.unproject(here.x,here.y)
      assert.deepEqual(tile(p.x,p.y),{i,j})
    }
  }
})

test('camera turns preserve a zoomed centre and return from constrained edges without drift',()=>{
  const g=createGame('ionia','Test',true)
  const scene=Object.create(Scene.prototype)
  scene.paintGround=()=>{}
  Object.assign(scene,{g,s:analyse(g),w:1440,h:900,base:900/602,view:views[0],scale:1,anim:0})
  const before=JSON.stringify(g)
  for(const [zoom,x,y] of [[2,703,455],[1,514,483],[.75,0,H]]){
    scene.zoomTo(zoom)
    scene.pan(x,y)
    const initial=scene.world(720,450)
    for(let i=0;i<4;i++){
      scene.rotate(1)
      if(zoom===2||i===3){
        const target=scene.world(720,450)
        near(target.x,initial.x);near(target.y,initial.y)
        near(scene.zoom,zoom)
      }
      scene.plan=true
      for(const b of g.buildings){
        const pos=scene.view.point(b.i,b.j),cursor=scene.screen(pos.x,pos.y)
        assert.equal(scene.hit(cursor.x,cursor.y),b)
      }
    }
  }
  assert.equal(JSON.stringify(g),before)
})

test('each building, home design, ruin and wonder stage has four renderings with bundled art',()=>{
  const s=analyse(createGame())
  const exists=name=>existsSync(new URL('../../assets/'+name+'.webp',import.meta.url))
  const available=name=>assert.ok(exists(name),name)
  function check(b){
    const results=views.map(view=>{
      const sprites=spriteList(b,s,view)
      for(const o of sprites)available(o.image)
      return JSON.stringify(sprites.map(o=>[o.image,o.flip,Math.round(o.x-sprites[0].x),Math.round(o.y-sprites[0].y)]))
    })
    assert.equal(new Set(results).size,4,JSON.stringify(b))
  }
  for(const type of Object.keys(buildings)){
    if(['road','remove','house','wall'].includes(type)||type.startsWith('decor'))continue
    const b={type,i:4,j:4}
    check(b)
    if(wonders[type]){
      for(let phase=0;phase<=wonders[type].phases.length;phase++)check({...b,phase})
      check({...b,tiles:[]})
    }
  }
  for(const level of levels.keys()){
    const seen=new Set()
    for(let i=-12;i<12;i++)for(let j=-12;j<12;j++){
      const b={type:'house',level,i,j},key=JSON.stringify(homeSprite(b,level))
      if(!seen.has(key))check(b)
      seen.add(key)
    }
  }
  check({type:'house',i:0,j:0,burned:1})
  for(const name of ['footings','hoist','fair'])for(const v of views)available(facing(name,v.turn).name)
})

test('harbour and wharf always extend toward the water, and farm plots rotate together',()=>{
  const s=analyse(createGame())
  for(const type of ['harbour','fishery','farm','garden']){
    const b={type,i:4,j:1},initial=spriteList(b,s,views[0])
    for(const view of views){
      for(const [k,o] of spriteList(b,s,view).entries()){
        const p=view.unproject(o.x,o.y)
        near(p.x,initial[k].x);near(p.y,initial[k].y)
        if(type==='harbour'||type==='fishery'){
          const centre=point(4.5,1.5)
          assert.ok(p.x<centre.x&&p.y>centre.y)
          assert.equal(o.flip,view.turn%2===1)
          assert.equal(o.image.startsWith('back-'),view.turn===1||view.turn===2)
        }
      }
    }
  }
})

test('storage courtyards follow city stock between rotations and clear when disconnected',()=>{
  const g=createGame('ionia','Test',true)
  const yard={type:'yard',i:10,j:4}
  g.buildings.push(yard)
  const warehouse=g.buildings.find(b=>b.type==='warehouse')
  const scene=Object.create(Scene.prototype)
  Object.assign(scene,{g,s:analyse(g),paintGround(){},updatePeople(){}})
  const loads=b=>scene.shapes.find(o=>o.b===b).loads?.map(p=>p.key)
  for(const view of views){
    scene.view=view
    scene.layout()
    assert.ok(loads(yard).includes('wood'))
    assert.deepEqual(loads(warehouse),[])
    g.stock.wood=0
    g.stock.tin=10
    g.luxuries={linen:4}
    scene.s=analyse(g)
    scene.updateStorage()
    assert.ok(!loads(yard).includes('wood'))
    assert.deepEqual(loads(warehouse),['linen','tin'])
    scene.s.live.delete(warehouse)
    scene.updateStorage()
    assert.equal(loads(warehouse),undefined)
    g.stock.wood=180
    g.stock.tin=0
    g.luxuries={}
    scene.s=analyse(g)
  }
})

test('pile counts follow each resource’s own capacity, including luxury and craft shares',()=>{
  const g=createGame('ionia','Test',true)
  g.buildings.push({type:'yard',i:10,j:4})
  const scene=Object.create(Scene.prototype)
  Object.assign(scene,{g,s:analyse(g),view:views[0],paintGround(){},updatePeople(){}})
  scene.layout()
  function piles(fraction){
    Object.assign(g.stock,{wood:400*fraction,iron:200*fraction,tin:100*fraction})
    g.luxuries={linen:4*fraction,cups:8*fraction}
    scene.s=analyse(g)
    scene.updateStorage()
    return Object.fromEntries(scene.shapes.flatMap(o=>(o.loads||[]).map(p=>[p.key,p.count])))
  }
  const empty=piles(0),low=piles(.25),half=piles(.5),full=piles(1),excess=piles(2)
  for(const k of ['wood','iron','tin','linen','cups']){
    assert.equal(empty[k],undefined)
    assert.deepEqual([low[k],half[k],full[k]],[1,2,3],k)
    assert.equal(excess[k],full[k])
  }
})
