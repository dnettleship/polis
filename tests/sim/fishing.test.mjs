import {test} from 'node:test'
import assert from 'node:assert/strict'
import {projection} from '../../src/view.js'
import {regions,portSites,shore} from '../../src/world.js'
import {fishingBoats,galleys} from '../../src/render.js'

const views=[0,1,2,3].map(projection)
const trip=60

test('a staffed wharf’s boat leaves its berth, fishes at sea and comes home',()=>{
  for(const region of Object.keys(regions)){
    for(const {i,j} of portSites(region)){
      const b={type:'fishery',i,j},g={region,buildings:[b]}
      const working={live:new Set([b]),catchSize:16}
      for(const view of views){
        const stages=new Set(),places=[]
        for(let t=0;t<trip;t+=.5){
          const [boat]=fishingBoats(g,working,view,t)
          stages.add(boat.stage)
          const p=view.unproject(boat.x,boat.y)
          places.push(p)
          // Off the beach the whole way, and well out to sea while fishing.
          assert.ok(p.y>shore(region,p.x)-6,region+' '+i+','+j+' runs aground')
          if(boat.stage==='Fishing')assert.ok(p.y>shore(region,p.x)+40,region+' '+i+','+j+' fishes inshore')
        }
        assert.deepEqual([...stages].sort(),['Fishing','Moored','Sailing home','Sailing out'])
        assert.ok(Math.max(...places.map(p=>p.y))-Math.min(...places.map(p=>p.y))>80)
      }
    }
  }
})

test('an idle or storm-bound wharf keeps its boat at the berth',()=>{
  const view=views[0],b={type:'fishery',i:-3,j:12},g={region:'ionia',buildings:[b]}
  for(const s of [{live:new Set(),catchSize:16},{live:new Set([b]),catchSize:0}]){
    const at=new Set()
    for(let t=0;t<trip;t+=3){
      const [boat]=fishingBoats(g,s,view,t)
      assert.equal(boat.stage,'Moored')
      at.add(Math.round(boat.x)+','+Math.round(boat.y))
    }
    assert.equal(at.size,1)
  }
  assert.equal(fishingBoats({region:'ionia',buildings:[{...b,burned:1}]},{live:new Set([b]),catchSize:16},view,30).length,0)
})

test('a trading harbour’s galley sails out of sight and comes back to anchor',()=>{
  for(const region of Object.keys(regions)){
    for(const {i,j} of portSites(region)){
      const b={type:'harbour',i,j},g={region,buildings:[b]}
      const trading={live:new Set([b]),portProfit:30}
      for(const view of views){
        const stages=new Set()
        let away=0
        for(let t=0;t<96;t+=.5){
          const [ship]=galleys(g,trading,view,t)
          if(!ship){away++;continue}
          stages.add(ship.stage)
          const p=view.unproject(ship.x,ship.y)
          assert.ok(p.y>shore(region,p.x)+50,region+' '+i+','+j+' galley runs aground')
        }
        assert.ok(away>0,'the galley never leaves')
        assert.deepEqual([...stages].sort(),['Coming home','Moored','Putting to sea'])
      }
    }
  }
})

test('a galley stays at anchor while its harbour is idle or a storm closes the sea',()=>{
  const view=views[0],b={type:'harbour',i:-3,j:12},g={region:'ionia',buildings:[b]}
  for(const s of [{live:new Set(),portProfit:30},{live:new Set([b]),portProfit:0}]){
    for(let t=0;t<96;t+=4)assert.equal(galleys(g,s,view,t)[0].stage,'Moored')
  }
})
