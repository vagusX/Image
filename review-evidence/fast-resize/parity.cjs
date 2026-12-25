const assert = require('node:assert/strict')
const path = require('node:path')
const a = require(path.resolve(process.argv[2]))
const b = require(path.resolve(process.argv[3]))
const c = require(path.resolve(process.argv[4]))
const w=31,h=19
const opaque=Buffer.from(Array.from({length:w*h*4},(_,i)=>i%4===3?255:(i*71)^(i>>5)))
const rgba=Buffer.from(Array.from({length:w*h*4},(_,i)=>(i*71)^(i>>5)))
async function run(){
 let alphaCases=0,coverCases=0
 for (const fit of Object.values(a.ResizeFit)) for (const filter of Object.values(a.FastResizeFilter)) for(const [width,height] of [[7,5],[31,19],[13,19],[31,7],[55,47],[1,1],[1,20],[29,1],[11,undefined]]){
   const options = {width,height,fit,filter}
   const output=(binding,bytes)=>binding.Transformer.fromRgbaPixels(bytes,w,h).fastResize(options).rawPixels()
   assert.deepEqual(await output(a,opaque),await output(b,opaque))
   alphaCases++
   if (fit!==a.ResizeFit.Cover) {
     for (const bytes of [opaque,rgba]){
       assert.deepEqual(await output(a,bytes),await output(c,bytes))
       coverCases++
     }
   }
 }
 console.log({opaqueAlphaParity:alphaCases,nonCoverParity:coverCases})
}
run()
