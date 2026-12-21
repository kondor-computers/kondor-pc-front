// Run from the storefront root. Keep the same WebP colour stream as Next 15.
// Only remove alpha detail outside overflow-hidden sections, with a safety margin.
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

// source, css width, next width, first visible x/y and last visible x/y (CSS px)
const specs = [
  ["pidbir/decor-mob",873,1920,360,0,873,755],
  ["home/how-it-works/bottom-shadow",633,640,0,0,633,424],
  ["home/use-cases/bottom-right-shadows-desk",1607,1920,0,0,1607,876],
  ["home/use-cases/bottom-shadows-desk",1631,1920,0,0,1631,653],
  ["home/use-cases/bottom-shadows-mob",618,1920,200,0,618,327],
  ["home/faq/bottom-decor-mob",748,1920,0,0,748,204],
  // Only for viewports <= 1920px: left = 50% - 1440px.
  ["home/faq/left-decor-desk",1231,1920,480,0,1231,767],
];

function chunk(data, type) {
  assert.equal(data.toString("ascii",8,12), "WEBP");
  for (let i=12; i+8<=data.length;) {
    const size = data.readUInt32LE(i+4);
    const end = i+8+size+(size%2);
    assert(end<=data.length);
    if(data.toString("ascii",i,i+4)===type) return data.subarray(i,end);
    i=end;
  }
  throw Error("Missing WebP chunk: "+type);
}

async function generate([src,cssWidth,target,left,top,right,bottom]) {
  const input = fs.readFileSync("public/images/"+src+".webp");
  const encoded = await sharp(input).rotate().resize(target,undefined,{withoutEnlargement:true})
    .webp({quality:75}).toBuffer();
  const base = input.length<encoded.length ? input : encoded;
  const {data,info} = await sharp(base).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const {width,height} = info;
  const mask = Buffer.alloc(data.length);
  const scale = width/cssWidth;
  const x0=Math.max(0, Math.floor((left-12)*scale));
  const y0=Math.max(0, Math.floor((top-12)*scale));
  const x1=Math.min(width, Math.ceil((right+12)*scale));
  const y1=Math.min(height, Math.ceil((bottom+12)*scale));
  for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
    const i=4*(y*width+x)+3;
    mask[i]=data[i];
  }
  const alpha = await sharp(mask,{raw:{width,height,channels:4}})
    .webp({effort:6,alphaQuality:100}).toBuffer();
  const output = Buffer.concat([base.subarray(0,12),chunk(base,"VP8X"),chunk(alpha,"ALPH"),chunk(base,"VP8 ")]);
  output.writeUInt32LE(output.length-8,4);
  const result = await sharp(output).ensureAlpha().raw().toBuffer();
  for(let y=y0;y<y1;y++) {
    const start=4*(y*width+x0), end=4*(y*width+x1);
    assert(data.subarray(start,end).equals(result.subarray(start,end)),src);
  }
  assert(output.length < base.length, "No saving: " + src);
  const filename = path.join("assets/decor",src+".webp");
  console.log(src,base.length,output.length,Math.round(100*(1-output.length/base.length))+"%");
  if(process.argv.includes("--write")){
    fs.mkdirSync(path.dirname(filename),{recursive:true});
    fs.writeFileSync(filename,output);
  } else if (process.argv.includes("--check")) {
    assert(fs.readFileSync(filename).equals(output), "Outdated background: " + src);
  }
}
for (const spec of specs) await generate(spec);

