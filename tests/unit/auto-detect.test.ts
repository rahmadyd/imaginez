import { describe, expect, it } from "vitest";
import { detectSlotsFromImageData } from "../../src/features/admin/auto-detect";

function makeImage(w: number, h: number, holes: {x:number;y:number;w:number;h:number}[]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w * h * 4);
  // opaque white
  for (let i = 0; i < w*h; i++) { data[i*4]=255; data[i*4+1]=255; data[i*4+2]=255; data[i*4+3]=255; }
  for (const hole of holes) {
    for (let y = hole.y; y < hole.y + hole.h && y < h; y++) {
      for (let x = hole.x; x < hole.x + hole.w && x < w; x++) {
        data[(y*w + x)*4 + 3] = 0; // transparent
      }
    }
  }
  return data;
}

function makeTiltedDiamond(w: number, h: number, cx: number, cy: number, r: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(w*h*4);
  for (let i=0;i<w*h;i++){ data[i*4]=255;data[i*4+1]=255;data[i*4+2]=255;data[i*4+3]=255; }
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    if (Math.abs(x-cx)+Math.abs(y-cy) <= r) data[(y*w+x)*4+3]=0;
  }
  return data;
}

describe("auto-detect slots", () => {
  it("detects 1x6 strip", () => {
    const holes = Array.from({length:6}, (_,i)=>({x:100,y:50+i*500,w:1000,h:450}));
    const data = makeImage(1200, 3050, holes);
    const slots = detectSlotsFromImageData(data, 1200, 3050);
    expect(slots).toHaveLength(6);
    // reading order top->bottom
    for (let i=1;i<slots.length;i++) expect(slots[i].y).toBeGreaterThanOrEqual(slots[i-1].y);
  });

  it("detects 2x3 grid in reading order", () => {
    const holes = [
      {x:50,y:50,w:500,h:500},{x:650,y:50,w:500,h:500},
      {x:50,y:650,w:500,h:500},{x:650,y:650,w:500,h:500},
      {x:50,y:1250,w:500,h:500},{x:650,y:1250,w:500,h:500},
    ];
    const data = makeImage(1200, 1800, holes);
    const slots = detectSlotsFromImageData(data, 1200, 1800);
    expect(slots).toHaveLength(6);
    // rows: first row two left-to-right
    expect(slots[0].x).toBeLessThan(slots[1].x);
    expect(slots[2].x).toBeLessThan(slots[3].x);
  });

  it("handles tilted/diamond hole with warning", () => {
    const data = makeTiltedDiamond(800, 800, 400, 400, 180);
    const slots = detectSlotsFromImageData(data, 800, 800);
    expect(slots.length).toBe(1);
    expect(slots[0].warning).toBeTruthy();
  });

  it("ignores small specks", () => {
    const holes = [{x:200,y:200,w:400,h:400}];
    const data = makeImage(800, 800, holes);
    // add tiny speck
    for (let y=10;y<14;y++) for (let x=10;x<14;x++) data[(y*800+x)*4+3]=0;
    const slots = detectSlotsFromImageData(data, 800, 800);
    expect(slots.length).toBe(1);
  });
});

describe("frame recognition",()=>{
 for(const [w,h,n,cols] of [[100,300,3,1],[100,300,4,1],[300,200,1,1],[300,200,2,2],[300,200,3,3],[300,200,4,2],[200,300,2,1],[200,200,4,2],[240,300,5,2],[180,320,8,2],[360,200,6,3]]){
 it("detects "+w+"x"+h+" with "+n+" holes",()=>{
 const dx=Math.floor(w/cols),dy=Math.floor(h/Math.ceil(n/cols));
 const holes=Array.from({length:n},(_,i)=>({x:i%cols*dx+4,y:Math.floor(i/cols)*dy+4,w:dx-8,h:dy-8}));
 const result=detectSlotsFromImageData(makeImage(w,h,holes),w,h);
 expect(result).toEqual(holes.map((s,i)=>expect.objectContaining({...s,id:"slot-"+(i+1),order:i+1})));
 });
 }
 it("orders staggered rows, keeps rounded corners and flags edges",()=>{
 const holes=[{x:0,y:15,w:65,h:72},{x:90,y:10,w:90,h:50},{x:50,y:110,w:130,h:80}];
 const data=makeImage(200,200,holes);
 for(let y=0;y<12;y++)for(let x=0;x<12;x++)if(Math.hypot(12-x,12-y)>12)data[((110+y)*200+50+x)*4+3]=255;
 const slots=detectSlotsFromImageData(data,200,200);
 expect(slots.map(s=>s.x)).toEqual([0,90,50]);
 expect(slots[0].review).toBe("edge");
 expect(slots[2]).toMatchObject(holes[2]);
 });
 it("filters ornaments and accepts a configurable threshold",()=>{
 const data=makeImage(200,200,[{x:12,y:20,w:8,h:8},{x:4,y:60,w:180,h:4}]);
 expect(detectSlotsFromImageData(data,200,200)).toHaveLength(0);
 expect(detectSlotsFromImageData(data,200,200,{minArea:.001})).toHaveLength(1);
 expect(detectSlotsFromImageData(makeImage(200,200,[]),200,200)).toHaveLength(0);
 expect(detectSlotsFromImageData(new Uint8ClampedArray(40000),100,100)).toHaveLength(0);
 });
});
