const fs = require('node:fs')
const path = require('node:path')
const output = process.argv[5] || '.'
const before = require(path.resolve(process.argv[2]))
const alphaFixed = require(path.resolve(process.argv[3]))
const coverFixed = require(path.resolve(process.argv[4]))

const width = 512
const height = 256
const scale = 4
const pixels = Buffer.alloc(width * height * 4)
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const first = x < width / 2
    const radius = Math.hypot(x - (first ? 128 : 384), y - 128)
    const opacity = Math.max(0, Math.min(1, (115 - radius) / 80))
    const stripe = Math.floor(x / 2) % 2 === 0
    const [r, g, b, a] = first ? [255, 92, 24, 255] : stripe ? [255, 30, 20, 64] : [20, 60, 255, 192]
    const i = (y * width + x) * 4
    pixels.set([r, g, b, Math.round(a * opacity)], i)
  }
}
const options = {width: width / scale, height: height / scale, fit: before.ResizeFit.Fill, filter: before.FastResizeFilter.Box}
function error(actual, reference) {
  let sum = 0, max = 0, alpha = 0, count = 0
  for (let i = 0; i < reference.length; i += 4) {
    if (reference[i+3] === 0) continue
    for (let c = 0; c < 3; c++) {
      const delta = Math.abs(actual[i+c] - reference[i+c])
      sum += delta
      max = Math.max(max, delta)
      count++
    }
    alpha = Math.max(alpha, Math.abs(actual[i+3] - reference[i+3]))
  }
  return { meanStraightRgbError: sum / count, maxStraightRgbError: max, maxAlphaError: alpha }
}
function referenceBox() {
  const result = Buffer.alloc((width/scale)*(height/scale)*4)
  for (let y = 0; y < height/scale; y++) {
    for (let x = 0; x < width/scale; x++) {
      const sum = [0, 0, 0]
      let alpha = 0
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const i = ((y*scale+dy)*width+x*scale+dx)*4
          alpha += pixels[i+3]
          for (let c = 0; c < 3; c++) sum[c] += pixels[i+c]*pixels[i+3]
        }
      }
      const i = (y*width/scale+x)*4
      result[i+3] = Math.round(alpha / (scale*scale))
      for (let c = 0; c < 3; c++) result[i+c] = alpha ? Math.round(sum[c] / alpha) : 0
    }
  }
  return result
}
async function run() {
  const ref = referenceBox()
  fs.writeFileSync(path.join(output, 'alpha-input.rgba'), pixels)
  fs.writeFileSync(path.join(output, 'alpha-reference.rgba'), ref)
  const metrics = {}
  for (const [label, binding] of Object.entries({before, after:alphaFixed})) {
    const out = await binding.Transformer.fromRgbaPixels(pixels, width, height).fastResize(options).rawPixels()
    fs.writeFileSync(path.join(output, 'alpha-'+label+'.rgba'),out)
    metrics[label] = error(out, ref)
    const sample = await binding.Transformer.fromRgbaPixels(Buffer.from([255,0,0,64,0,0,255,192]),2,1)
      .fastResize({width:1,height:1,fit:binding.ResizeFit.Fill,filter:binding.FastResizeFilter.Box}).rawPixels()
    metrics[label].twoPixelSample = [...sample]
  }
  for (const orientation of ['wide','tall']) {
    const input=fs.readFileSync(path.join(output,'cover-'+orientation+'-input.png'))
    for (const [label, binding] of Object.entries({before, after:coverFixed})) {
      const opts={width:300,height:300,fit:binding.ResizeFit.Cover}
      const out=await new binding.Transformer(input).fastResize(opts).png()
      fs.writeFileSync(path.join(output,'cover-'+orientation+'-'+label+'.png'),out)
    }
  }
  fs.writeFileSync(path.join(output,'alpha-metrics.json'),JSON.stringify(metrics,null,2))
  console.log(JSON.stringify(metrics))
}
run()
