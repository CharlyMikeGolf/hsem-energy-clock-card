class HsemEnergyClockCard extends HTMLElement {
 static getStubConfig(){return {entity:'sensor.hsem_workingmode_sensor'}}
 setConfig(c){this.cfg=c;this.pick=null;if(this.lastHass)this.hass=this.lastHass;this.draw()}
 set hass(h){
 this.lastHass=h
 this.zone=h.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone
 const cfg=this.cfg||{}
 const s=h.states[this.cfg?.entity||'sensor.hsem_workingmode_sensor']
 const metrics=['batteries_state_of_capacity','batteries_charge_discharge_power','inverter_input_power','p1_meter_power'].map((k,i)=>{
 const key=['soc_entity','battery_entity','solar_entity','grid_entity'][i]
 const sensor=h.states[cfg[key]||'sensor.'+k]
 if(!sensor||sensor.state===''||!Number.isFinite(Number(sensor.state)))return null
 const flip=(i===1&&cfg.invert_battery===true)||(i===3&&cfg.invert_grid===true)
 return Number(sensor.state)*(i&&sensor.attributes?.unit_of_measurement==='kW'?1000:1)*(flip?-1:1)
 })
 if(s!==this.s||!this.metrics||metrics.some((v,i)=>v!==this.metrics[i])){this.s=s;this.metrics=metrics;this.draw()}
 }
 connectedCallback(){this.timer=setInterval(()=>this.draw(),15000);this.draw()}
 disconnectedCallback(){clearInterval(this.timer)}
 getCardSize(){return 11}
 draw(){
 const root=this.shadowRoot||this.attachShadow({mode:'open'}),r=(Array.isArray(this.s?.attributes?.hourly_recommendations)?this.s.attributes.hourly_recommendations:[]).filter(x=>x&&typeof x.start==="string"&&typeof x.end==="string"&&Date.parse(x.start)<Date.parse(x.end)).map(x=>[x.start,x.end,x.recommendation,x.estimated_battery_soc_pct,x.import_price])
 if(!r.length||Date.parse(r.at(-1)[1])<=Date.parse(r[0][0])){root.innerHTML='<ha-card>No HSEM schedule available</ha-card>';return}
 const modes={batteries_charge_grid:['Grid charging','#ef4444'],batteries_charge_solar:['Solar charging','#22c55e'],batteries_discharge_mode:['Discharging','#f97316'],batteries_discharge_window_mode:['Discharge window','#fdba74'],batteries_wait_mode:['Hold','#8b5cf6'],ev_smart_charging:['EV charging','#06b6d4'],time_passed:['Past','#64748b'],force_batteries_discharge:['Forced discharge','#ec4899']}
 const mode=k=>typeof k==='string'&&Object.hasOwn(modes,k)?modes[k]:['Other','#cbd5e1'],t=Date.now(),a=Date.parse(r[0][0]),b=Date.parse(r.at(-1)[1]),f=x=>(x-a)/(b-a),P=(x,l=136)=>[180+l*Math.sin(x*2*Math.PI),180-l*Math.cos(x*2*Math.PI)],pt=(x,l)=>P(x,l).join(' '),txt=(x,y,v,size=12,c='#d9e3ef',weight=500)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" font-weight="'+weight+'">'+v+'</text>'
 if(this.day!==a){this.day=a;this.pick=null}
 const live=r.findIndex(x=>Date.parse(x[0])<=t&&t<Date.parse(x[1]))
 if(this.pick!=null&&(this.pick<live||this.pick>=r.length))this.pick=null
 const selected=this.pick!=null,slot=r[this.pick??live]
 let runs=[]
 for(let [start,end,k] of r){if(k===runs.at(-1)?.[2]&&runs.at(-1)[1]===start)runs.at(-1)[1]=end;else runs.push([start,end,k])}
 const current=runs.findIndex(x=>Date.parse(x[0])<=t&&t<Date.parse(x[1])),idx=current,sel=runs[idx],next=runs[idx+1],clock=new Intl.DateTimeFormat('en-GB',{timeZone:this.zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),hm=x=>clock.format(new Date(x)),now=hm(t)
 let svg='<circle cx="180" cy="180" r="136" fill="none" stroke="#1b2737" stroke-width="31"/>'
 runs.forEach(([s,e,k],i)=>{let u=f(Date.parse(s)),v=f(Date.parse(e)),pad=Math.min(.00065,(v-u)/8)
 svg+='<path data-i="'+i+'" d="M '+pt(u+pad)+' A 136 136 0 '+Number(v-u>.5)+' 1 '+pt(v-pad)+'" fill="none" stroke="'+mode(k)[1]+'" stroke-width="'+(30)+'" style="cursor:pointer"><title>'+hm(s)+' – '+hm(e)+' · '+mode(k)[0]+'</title></path>'})
 for(let i=0;i<48;i++){let x=i/48;svg+='<path d="M '+pt(x,115)+' L '+pt(x,i%3?112:108)+'" stroke="#8193ab"/>';if(i%6===0)svg+=txt(...P(x,168),String(i%24).padStart(2,'0'),13)}
 if(current>=0){let x=f(t);svg+='<path d="M '+pt(x,110)+' L '+pt(x,157)+'" stroke="#07111e" stroke-width="7"/><path d="M '+pt(x,110)+' L '+pt(x,157)+'" stroke="white" stroke-width="3"/><circle cx="'+P(x)[0]+'" cy="'+P(x)[1]+'" r="7" stroke="#07111e" stroke-width="3" fill="white"/>'}

 const [soc,power,pv,grid]=(this.metrics||[]).map(v=>v==null||v===''?NaN:Number(v))
 const watts=v=>Number.isFinite(v)?Math.round(Math.abs(v)).toLocaleString('en-GB')+' W':'—'
 const pct=selected?slot?.[3]:soc, valid=Number.isFinite(pct)&&pct>=0&&pct<=100
 const accent=!valid?'#afc1d9':pct<=5?'#ff6464':pct<=10?'#ffad32':pct<30?'#ffda67':pct<70?'#56e3bb':'#4ade80'
 const price=Number.isFinite(slot?.[4])?(slot[4]*100).toFixed(2)+' c€/kWh':'—'
 if(selected&&slot){
 const u=f(Date.parse(slot[0])),v=f(Date.parse(slot[1]))
 svg+='<path d="M '+pt(u,157)+' A157 157 0 0 1 '+pt(v,157)+'" stroke="#52dcff" stroke-width="6" stroke-linecap="round"/>'
 }
 svg+=txt(180,111,selected?hm(slot[1]):now,32,'white',700)
 svg+='<rect x="128" y="133" width="32" height="16" rx="4" stroke="'+accent+'" fill="none" stroke-width="2"/><rect x="162" y="138" width="3" height="6" rx="1" fill="'+accent+'"/><rect x="131" y="136" height="10" rx="2" width="'+(valid?pct*.26:0)+'" fill="'+accent+'"/>'
 svg+=txt(199,142,valid?Math.round(pct)+'%':'—',24,accent,700)
 if(selected){
 svg+=txt(180,165,'Expected SOC · '+new Date(slot[1]).toLocaleDateString('en-GB',{timeZone:this.zone,day:'2-digit',month:'2-digit'}),14)
 svg+=txt(180,188,hm(slot[0])+' – '+hm(slot[1]),16,'white',600)
 svg+=txt(180,211,'Import · '+price,14)
 svg+=txt(180,236,mode(slot[2])[0],15,mode(slot[2])[1],700)
 }else{
 svg+=txt(180,166,(power>0?'Charging':power<0?'Discharging':'Battery')+' · '+watts(power),14,'#f1f5f9',600)
 svg+=txt(180,185,'Solar · '+watts(pv),14,'#ffce70',600)
 svg+=txt(180,204,(grid>0?'↓ Import':grid<0?'↑ Export':'Grid')+' · '+watts(grid),14,grid>0?'#ff9983':grid<0?'#52e0b0':'#eef4ff',600)
 svg+=txt(180,223,'Import · '+price,13)
 svg+=txt(180,244,sel?mode(sel[2])[0]:'No plan',14,sel?mode(sel[2])[1]:'#afc1d9',700)
 }
 root.innerHTML='<style>ha-card{display:block;background:#0a1220;color:white;border-radius:26px;padding:12px;box-sizing:border-box;width:100%;font:14px system-ui;max-width:480px;margin:8px auto;padding-bottom:max(14px,env(safe-area-inset-bottom))}header{gap:4px;flex-wrap:wrap}header b{font-size:16px}header div{white-space:nowrap}button:active{background:#386185}header,footer{display:flex;align-items:center;justify-content:space-between}button{background:#20324a;color:white;border:0;border-radius:18px;min-width:46px;min-height:44px;font:600 15px system-ui;padding:0 10px;touch-action:manipulation;cursor:pointer}svg{touch-action:manipulation;user-select:none;display:block;width:100%;text-anchor:middle;dominant-baseline:central}footer{color:#cbd5e1;font-size:12px}section{display:flex;flex-wrap:wrap;gap:10px 16px;justify-content:center;margin-top:14px;padding-top:12px;border-top:1px solid #263549;font-size:13px}i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}</style><ha-card><header><b>Energy Clock</b><div><button id="prev" aria-label="Previous slot">−</button> <button id="now">Now</button> <button id="plus" aria-label="Next slot">+</button></div></header><div id="hint" style="color:#b4c6de;text-align:center;padding-top:8px;font-size:13px"></div><svg viewBox="0 0 360 360">'+svg+'</svg><footer><span>← Tomorrow</span><span>Today →</span></footer><section>'+[...new Set(r.map(x=>x[2]))].map(k=>'<span><i style="background:'+mode(k)[1]+'"></i>'+mode(k)[0]+'</span>').join('')+'</section></ha-card>'

 const el=q=>root.querySelector(q)
 el('#hint').textContent=selected?'Forecast at the end of this slot':next?'Next · '+hm(next[0])+' · '+mode(next[2])[0]:'Tap the ring to explore the plan'
 const choose=i=>{this.pick=i>=Math.max(0,live)&&i<r.length?i:null;this.draw()}
 el('svg').onclick=e=>{
 const box=el('svg').getBoundingClientRect(),x=(e.clientX-box.left)*360/box.width-180,y=(e.clientY-box.top)*360/box.height-180
 if(Math.hypot(x,y)<108||Math.hypot(x,y)>163)return
 const target=a+((Math.atan2(x,-y)/(2*Math.PI)+1)%1)*(b-a)
 choose(r.findIndex(q=>Date.parse(q[0])<=target&&target<Date.parse(q[1])))
 }
 el('#now').onclick=()=>choose(-1)
 el('#prev').onclick=()=>choose((this.pick??live)-1)
 el('#plus').onclick=()=>choose(Math.min(r.length-1,(this.pick??live)+1))
 }
}
if(!customElements.get('hsem-energy-clock-card'))customElements.define('hsem-energy-clock-card',HsemEnergyClockCard)

window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==="hsem-energy-clock-card"))window.customCards.push({type:"hsem-energy-clock-card",name:"Energy Clock",description:"Explore the HSEM schedule for today and tomorrow."});
