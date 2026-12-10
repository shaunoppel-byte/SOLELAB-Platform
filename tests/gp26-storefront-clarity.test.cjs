const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
function contrast(a,b){
 const lum=h=>{const p=h.match(/[\da-f]{2}/gi).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return p[0]*.2126+p[1]*.7152+p[2]*.0722};const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
function runCases(s){
 const must=x=>{if(!x)throw Error("GP-26 source regression")};let n=0;const check=x=>{must(x);n++};
 const block=s.slice(s.indexOf("/* GP-26 — stadium identity"),s.indexOf("</style>\n</head><body>"));
 check(block.includes("linear-gradient(90deg,#092c63,#123f75 38%,#145087 68%,#092c63)"));
 check(["#092c63","#123f75","#145087"].every(c=>contrast("#ffe19a",c)>=4.5));
 check(block.includes("z-index:29")&&block.includes("z-index:30")&&block.includes("z-index:31"));
 check(block.includes("bottom:calc(90px + env(safe-area-inset-bottom,0px))"));
 check(block.includes("body:has(.chat.open) .oe-floating-cta")&&block.includes("body:has(.modal.open) .chat-toggle"));
 check(block.includes("100dvh - 102px")&&block.includes("100vh - 102px"));
 check(block.includes("@media(max-width:360px)")&&block.includes("clamp(39px,12.5vw,45px)"));
 check(block.includes("@media(prefers-reduced-motion:reduce)")&&block.includes("transform:none!important"));
 check(block.includes("@media(forced-colors:active)")&&block.includes("CanvasText"));
 check(s.includes("Checkout is disabled until a parent sets up and approves the business."));
 check(s.includes("This demo prepares an enquiry summary; it does not transmit your details."));
 check(s.includes("No payments accepted"));
 return n;
}
test("GP-26 storefront source and palette safeguards (not rendered QA)",()=>assert.equal(runCases(fs.readFileSync("index.html","utf8")),12));
