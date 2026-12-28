const assert = require("node:assert/strict")
global.window = {}
global.HTMLElement = class {}
let Card
global.customElements = { get: () => Card, define: (id, C) => { Card = C } }
require("../dist/hsem-energy-clock-card.js")
const card = new Card()
const elements = {}
card.shadowRoot = {querySelector(q) {
  return elements[q] ??= {getBoundingClientRect: () => ({width:360,height:360,left:0,top:0})}
}}
const render = () => card.shadowRoot.innerHTML
const start = Date.UTC(2026,0,1)
Date.now = () => start + 3600000
const iso = i => new Date(start + i*900000).toISOString()
const plan = Array.from({length:192}, (_,i) => ({
  start:iso(i), end:iso(i+1), recommendation:i<4?"time_passed":"batteries_wait_mode",
  estimated_battery_soc_pct:72, import_price:0.21
}))
card.setConfig({entity:"sensor.plan",grid_entity:"sensor.net",invert_grid:true})
assert.match(render(),/No HSEM/)
card.hass={config:{time_zone:"UTC"},states:{
  "sensor.plan":{attributes:{hourly_recommendations:plan}},
  "sensor.net":{state:"0.5",attributes:{unit_of_measurement:"kW"}}
}}
assert.match(render(),/Export · 500 W/)
assert.match(render(),/21.00 c€/)
assert.doesNotMatch(render(),/NaN|undefined/)
elements.svg.onclick({clientX:44,clientY:180})
assert.equal(card.pick,144)
assert.match(render(),/72%/)
elements["#plus"].onclick()
assert.equal(card.pick,145)
elements["#prev"].onclick()
assert.equal(card.pick,144)
elements["#now"].onclick()
assert.equal(card.pick,null)
console.log("OK")
