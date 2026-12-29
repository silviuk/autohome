// Autohome · 1.2.3 · standalone Home Assistant dashboard strategy
const views = [
  ["overview","Overview","home"], ["alarms","Alarms","alarm-light"],
  ["energy","Energy","solar-power-variant"], ["car","Car","car-electric"],
  ["climate","Climate","home-thermometer"], ["lights","Lights","lightbulb-group"],
  ["security","Security","shield-home"], ["maintenance","Maintenance","tools"]
];
const sensor = e => e.domain === "sensor";
const binary = e => e.domain === "binary_sensor";
const oneOf = (value, words) => words.split(" ").includes(value);
const match = (e, re) => re.test(e.words);
const light = e => e.domain === "light" && !e.accessory;
const array = v => Array.isArray(v) ? v : [];
const distinct = items => [...new Set(items)];
const compare = (a,b) => a.localeCompare(b, undefined, {numeric:true,sensitivity:"base"});
const more = {action:"more-info"};
const unit = e => e.attrs.unit_of_measurement;
const isDetector = e => binary(e) && oneOf(e.kind,"smoke moisture carbon_monoxide gas safety");
const fault = e => binary(e) && oneOf(e.kind,"problem tamper");
const entry = e => binary(e) && oneOf(e.kind,"door garage_door opening window lock");
const air = e => sensor(e) && oneOf(e.kind,"temperature humidity carbon_dioxide pm25 pm10 volatile_organic_compounds air_quality_index atmospheric_pressure");
const equipment = /\b(cpu|processor|mcu|battery|gpu|inverter|device|disk|drive|nozzle|printer|extruder|heatsink|chip|boiler|supply|return|exhaust|coolant|pipe|setpoint|target|ignition|board|hot water|pv|solar|freezer|fridge|refrigerator|ventilation|heat pump|heatpump|rack|chamber|power station)\b/;
const vehicle = /\b(tesla|evcc|wallbox|wall box|evse|electric vehicle|charger id ne|electric car|car charger|car charging|car battery|car range|ev charger|ev charging|ev battery|ev range|vehicle|charge point|charging station|traction battery|odometer|tyre pressure|tire pressure|fuel level)\b/;
const energyDevice = /\b(inverter|solar|pv|photovoltaic|grid|mains|home battery|house battery|battery storage|powerwall|power station|battery bank|storage system|ess)\b/;
function inventory(config,hass) {
  const hidden = new Set(array(config.exclude));
  const ignoredAreas = new Set(array(config.exclude_areas));
  const ignoredLabels = new Set(["autohome_hide",...array(config.exclude_labels)]);
  const result = [];
  for (const [id,state] of Object.entries(hass.states || {})) {
    const reg = hass.entities?.[id] || {};
    const device = hass.devices?.[reg.device_id] || {};
    const areaId = reg.area_id || device.area_id;
    const area = hass.areas?.[areaId];
    const labels = distinct([...array(reg.labels),...array(device.labels)]);
    if (!state || hidden.has(id) || ignoredAreas.has(areaId) ||
        reg.hidden || reg.hidden_by || reg.disabled_by || device.disabled_by ||
        reg.entity_category === "config" || labels.some(l => ignoredLabels.has(l))) continue;
    const [domain,key] = id.split(".");
    if (!key) continue;
    const attrs = state.attributes || {};
    const name = attrs.friendly_name || key.replaceAll("_"," ");
    const normalize = s => s.toLowerCase().replace(/[_./-]+/g," ");
    const signal = normalize(key+" "+name);
    const words = normalize([key,name,device.manufacturer,device.model,
      device.name_by_user || device.name].filter(Boolean).join(" "));
    const e = {id,domain,attrs,name,words,signal,kind:attrs.device_class,labels,areaId:area?areaId:undefined,
      reporting:!["unknown","unavailable"].includes(state.state),
      room:area?.name || "Unassigned",floor:hass.floors?.[area?.floor_id]?.name || "",
      deviceId:reg.device_id,deviceName:device.name_by_user || device.name,
      diagnostic:reg.entity_category === "diagnostic", group:Array.isArray(attrs.entity_id)};
    e.car = id===config.prefer?.car || labels.includes("autohome_car") || labels.includes("sem_ev") || vehicle.test(words) ||
      /^(tesla_fleet|tesla_ble|evcc|wallbox|renault|volvooncall|bmw_connected_drive)$/.test(reg.platform);
    if(/^(ev )?charger\s*\(id:/i.test(e.deviceName||""))e.car=true;
    e.storage = !e.car && (id===config.prefer?.battery || energyDevice.test(words) || labels.includes("autohome_energy") ||
      /\b(batteries|battery soc|battery state of charge|battery capacity kwh)\b/.test(words));
    e.priority = labels.includes("autohome_primary") || labels.includes("sem_primary");
    e.accessory = domain==="light" && (labels.includes("autohome_outlet") ||
      /\b(usb switch|usb port|usb outlet|usb socket|usb charger|switch usb)\b/.test(signal));
    result.push(e);
  }
  return result.sort((a,b)=>Number(b.priority)-Number(a.priority) ||
    compare(a.floor,b.floor) || compare(a.room,b.room) || compare(a.name,b.name) || compare(a.id,b.id));
}
// Zoom is optional. The dashboard renders all charts as ordinary HA cards.
function enableZoom() {
  if (!window.addEventListener || window.autohomeZoom) return;
  window.autohomeZoom = new Set();
  window.addEventListener("click", event => {
    if (!window.autohomeZoom.has(window.location.pathname.split("/")[1])) return;
    const path = event.composedPath();
    if (path.some(el => ["button","a","dialog","ha-icon-button"].includes(el.localName))) return;
    const chart = path.find(el => el.localName === "hui-history-graph-card");
    const config = chart?.config ?? chart?._config;
    if (!config?.autohome_zoom || !chart.hass) return;
    // Keep the subscribed HA card in its own tree. A detached clone loses history context.
    if (!chart.showPopover || !chart.shadowRoot || chart.hasAttribute("popover")) return;
    const style=document.createElement("style");
    style.textContent=":host(:popover-open){position:fixed!important;inset:0!important;margin:auto!important;box-sizing:border-box!important;width:min(94vw,1200px)!important;height:fit-content!important;max-height:92dvh!important;overflow:auto!important;padding:46px 12px 12px!important;background:var(--card-background-color)!important;color:var(--primary-text-color)!important;border:0!important;border-radius:16px!important;display:block!important}:host::backdrop{background:rgba(0,0,0,.58)}";
    const close=document.createElement("button");
    close.textContent="×";
    close.setAttribute("aria-label","Close enlarged graph");
    close.style.cssText="position:absolute;top:0;right:8px;background:none;color:inherit;border:0;font-size:24px;width:44px;height:44px;cursor:pointer";
    close.onclick=()=>chart.hidePopover();
    const restore=()=>{
      chart.removeEventListener("beforetoggle",onToggle);
      chart.removeAttribute("popover");
      close.remove();
      style.remove();
    };
    const onToggle=e=>{if(e.newState==="closed")queueMicrotask(restore);};
    chart.shadowRoot.append(style,close);
    chart.addEventListener("beforetoggle",onToggle);
    chart.setAttribute("popover","auto");
    try { chart.showPopover(); close.focus({preventScroll:true}); }
    catch { restore(); }
  },true);
}

function tile(e, name, extra={}) {
  const dim = light(e) && array(e.attrs.supported_color_modes).some(m=>!["onoff","unknown"].includes(m));
  return {type:"tile",entity:e.id,...(name ? {name} : {}),
    tap_action:more,icon_tap_action:light(e) ? {action:"toggle"} : more,
    ...(dim ? {features:[{type:"light-brightness"}],features_position:"bottom"} : {}),
    grid_options:{columns:(name||e.name).length>22?12:6,rows:"auto"},...extra};
}
// A bounded details list keeps large registries from pushing the other sections off screen.
export function listItems(config,states) {
  const {mode,entities}=config;
  const items=entities.filter(({entity})=>{
    const value=states[entity]?.state ?? "unavailable";
    if(mode==="offline" || mode==="devices")return ["unknown","unavailable"].includes(value);
    if(mode==="on")return value==="on";
    if(mode==="available")return !["unknown","unavailable"].includes(value);
    if(mode==="low")return value.trim()!=="" && Number(value)<config.threshold;
    return true;
  });
  if(mode!=="devices")return items;
  return group(items,e=>e.device || e.entity).map(g=>({...g[0],count:g.length}));
}
class AutohomeList extends HTMLElement {
  constructor(){
    super();
    const root=this.attachShadow({mode:"open"});
    root.innerHTML=`<style>
      :host{display:block;min-width:0}
      ha-card{overflow:hidden}
      summary{cursor:pointer;line-height:1.45;padding:15px 16px;font-weight:500;overflow-wrap:anywhere}
      summary.warn{color:var(--primary-text-color);background:var(--warning-color,#ff9800);background:color-mix(in srgb,var(--warning-color,#ff9800) 14%,transparent);border-inline-start:4px solid var(--warning-color,#ff9800)}
      summary.alert{border-inline-start:4px solid var(--error-color,#db4437)}
      summary:hover,button:hover{background-color:var(--secondary-background-color)}
      div{max-height:340px;overflow:auto}
      button{color:inherit;font:inherit;width:100%;text-align:start;cursor:pointer;background:none;border:0;border-top:1px solid var(--divider-color);
        display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px;min-height:44px;overflow-wrap:anywhere}
      small{font-size:inherit;color:var(--secondary-text-color);text-align:end;flex:none;max-width:45%}
    </style><ha-card><details><summary></summary><div></div></details></ha-card>`;
    this.details=root.querySelector("details");
    this.summary=root.querySelector("summary");
    this.body=root.querySelector("div");
    this.details.ontoggle=()=>this.draw();
  }
  getCardSize(){return this.details.open?6:1;}
  getGridOptions(){return {columns:12,rows:"auto"};}
  setConfig(config){this.config=config;this.previous=null;this.update();}
  set hass(value){this.current=value;this.update();}
  update(){
    if(!this.config || !this.current)return;
    const {entities,mode,title}=this.config;
    const states=this.current.states;
    if(this.previous && entities.every(e=>this.previous[e.entity]===states[e.entity]))return;
    this.previous=states;
    this.items=listItems(this.config,states);
    const n=this.items.length;
    this.details.hidden=mode==="available" && n===0;
    this.summary.className=n && mode==="on"?"alert":n && ["low","offline","devices"].includes(mode)?"warn":"";
    this.summary.textContent=mode==="offline" ? n+" of "+entities.length+" "+title :
      mode==="devices"?n+" devices with missing readings":title+" · "+n;
    if(this.details.open)this.draw();
  }
  draw(){
    if(!this.details.open || !this.items)return;
    const top=this.body.scrollTop;
    const focus=this.shadowRoot.activeElement?.dataset.id;
    const fragment=document.createDocumentFragment();
    for(const entry of this.items){
      const state=this.current.states[entry.entity];
      const button=document.createElement("button");
      button.type="button";
      button.dataset.id=entry.entity;
      button.textContent=entry.name;
      const reading=document.createElement("small");
      reading.textContent=entry.count>1?entry.count+" readings":
        state?(this.current.formatEntityState?.(state)??state.state):"Unavailable";
      button.append(reading);
      button.onclick=()=>this.dispatchEvent(new CustomEvent("hass-more-info",{
        bubbles:true,composed:true,detail:{entityId:entry.entity}}));
      fragment.append(button);
    }
    if(!this.items.length)fragment.append(document.createTextNode("No matching readings"));
    this.body.replaceChildren(fragment);
    if(focus)Array.from(this.body.children).find(el=>el.dataset.id===focus)?.focus({preventScroll:true});
    this.body.scrollTop=top;
  }
}
if(!customElements.get("autohome-list"))customElements.define("autohome-list",AutohomeList);
function fold(title,items,mode="all",threshold){
  if(!items.length)return null;
  return {type:"custom:autohome-list",title,mode,threshold,
    entities:items.map(e=>({entity:e.id,name:mode==="devices"?e.deviceName||e.name:e.name,
      ...(mode==="devices"?{device:e.deviceId}:{})})),grid_options:{columns:12,rows:"auto"}};
}
function label(e){
  const n=e.name.replace(/\s*\(ID:.*?\)/gi,"").replace(/\s+sensor(?:\s+WiFi)?\s+smoke$/i," smoke")
    .replace(/smoke smoke$/i,"smoke")
    .replace(/\s+sensor(?:\s+WiFi)?\s+(moisture|water leak)$/i,"").replace(/\s+thermostat$/i,"")
    .replace(/\bBattery (\d+) (Host Battery|Extra (\d+) Battery) /i,(_,n,part,x)=>n+(x?" ext "+x:"")+" ")
    .replace(/\s+(state of capacity|battery percentage|battery soc|soc|percentage)$/i,"")
    .replace(/\s+\(local\)$/i,"").replace(/\s+Door 1$/i,"")
    .replace(/\bRS485\s+/gi,"").trim();
  return n || e.name;
}

function filter(title,items,conditions) {
  if(!items.length) return null;
  return {type:"entity-filter",entities:items.map(e=>({entity:e.id,type:"simple-entity",tap_action:more})),
    conditions,show_empty:false,card:{type:"entities",title,show_header_toggle:false},
    grid_options:{columns:12,rows:"auto"}};
}
const on = [{condition:"state",state:"on"}];
// Complete a pair before a wide tile, without crossing headings or charts.
function pairTiles(cards){
  let pending=false;
  for(let i=0;i<cards.length;i++){
    if(cards[i].type!=="tile"){pending=false;continue;}
    if(pending && cards[i].grid_options.columns===12){
      let j=i+1;
      while(cards[j]?.type==="tile" && cards[j].grid_options.columns===12)j++;
      if(cards[j]?.type==="tile")cards.splice(i,0,cards.splice(j,1)[0]);
    }
    pending=cards[i].grid_options.columns===6 && !pending;
  }
}
function section(title,icon,cards,span=1) {
  const content=cards.filter(Boolean);
  if(!content.length) return null;
  return {type:"grid",column_span:span,cards:[
    ...(title?[{type:"heading",heading:title,icon:"mdi:"+icon,heading_style:"title"}]:[]),...content]};
}
function group(items,key) {
  const map=new Map();
  for(const item of items) {
    const id=key(item);
    if(!map.has(id))map.set(id,[]);
    map.get(id).push(item);
  }
  return [...map.values()];
}
const roomTitle = e => [e.floor,e.room].filter(Boolean).join(" · ");
function cards(items,limit=8) {
  const visible=items.slice(0,limit);
  const names=visible.map(label);
  const result=visible.map((e,i)=>{
    const peers=visible.filter((_,j)=>names[j]===names[i]);
    if(peers.length===1)return tile(e,names[i]);
    // Keep numbering stable when availability changes the display order.
    peers.sort((a,b)=>a.id.localeCompare(b.id,"en",{numeric:true}));
    return tile(e,names[i]+" "+(peers.indexOf(e)+1));
  });
  if(items.length>limit)result.push(fold("More readings",items.slice(limit)));
  return result;
}
function byRoom(items,icon){
  const rooms=group(items,e=>e.areaId);
  const roomSections=rooms.map(g=>section(roomTitle(g[0]),icon,cards(g)));
  if(rooms.length<=4)return roomSections;
  // Stack small rooms on the same floor to avoid empty space between rows.
  return group(rooms,g=>g[0].floor||g[0].areaId).map(floor=>
    section(null,null,floor.flatMap(g=>section(roomTitle(g[0]),icon,cards(g)).cards)));
}
const history = (title, items, rename=label) => items.length ? {type:"history-graph",title,hours_to_show:24,
  entities:items.slice(0,5).map(e=>({entity:e.id,name:rename(e)})),grid_options:{columns:12,rows:"auto"}} : null;
const message = content => ({type:"markdown",content,grid_options:{columns:12,rows:"auto"}});
function compact(items) {
  return {type:"grid",columns:Math.max(2,Math.min(3,items.length)),square:false,
    grid_options:{columns:"full",rows:"auto"},cards:items.map(([e,name,options])=>{
      const c=tile(e,name,options);
      delete c.grid_options;
      return c;
    })};
}

export function generateDashboard(config={},hass={}) {
  const all=inventory(config,hass);
  const domain=d=>all.filter(e=>e.domain===d);
  const detectors=all.filter(isDetector), problems=all.filter(fault);
  const alarms=domain("alarm_control_panel"), locks=domain("lock");
  const lights=all.filter(light), outlets=all.filter(e=>e.accessory || (e.domain==="switch" && !e.diagnostic &&
    (e.kind==="outlet" || e.labels.includes("autohome_outlet") || match(e,/\b(plug|socket|outlet)\b/))));
  const controls=all.filter(e=>oneOf(e.domain,"climate fan humidifier water_heater"));
  const rooms=all.filter(e=>air(e) && !e.car && (e.priority || (!e.diagnostic && !equipment.test(e.words) &&
    !/\b(min|max|minimum|maximum|outlet|inlet|b2500|marstek|charger|charging|power meter|router|motor|hotend|set point|thermostat target)\b/.test(e.words))));
  const ev=all.filter(e=>e.car && !e.diagnostic && oneOf(e.domain,"sensor binary_sensor switch select number lock climate cover device_tracker") &&
    !oneOf(e.kind,"timestamp data_size data_rate") && !match(e,/\b(cpu|memory|newest version|auto sync|pre release|firmware)\b/));
  const power=all.filter(e=>sensor(e) && !e.diagnostic && (e.kind==="power" || oneOf(unit(e),"W kW MW")) &&
    !match(e,/\b(target|limit|rated|max|maximum|peak|setpoint|threshold|forecast)\b/));
  const solar=power.filter(e=>e.id!==config.prefer?.grid && (e.id===config.prefer?.solar ||
    e.labels.includes("autohome_solar") || e.labels.includes("sem_solar") ||
    (/\b(solar|pv|photovoltaic|inverter (local )?input|power production)\b/.test(e.signal) &&
    !/\b(grid|battery|meter|to house|to home|to load)\b/.test(e.signal))));
  const grid=power.filter(e=>/\b(grid|mains|net power|power meter (local )?active power)\b/.test(e.signal) ||
    e.id===config.prefer?.grid || e.labels.includes("autohome_grid") || e.labels.includes("sem_grid"));
  const storage=all.filter(e=>sensor(e) && e.storage && !e.diagnostic &&
    (e.kind==="battery" || match(e,/\b(soc|state of charge|state of capacity|battery percentage)\b/)));
  const usage=all.filter(e=>sensor(e) && !e.diagnostic && e.kind==="energy" && !e.car);
  const batteries=all.filter(e=>!e.car && !e.storage && e.kind==="battery" && sensor(e) && unit(e)==="%");
  const batteryWarnings=all.filter(e=>binary(e)&&e.kind==="battery");
  const motion=all.filter(e=>binary(e)&&oneOf(e.kind,"motion occupancy presence vibration"));
  const openings=all.filter(e=>!e.car&&entry(e));
  const covers=domain("cover").filter(e=>!e.car);
  const cameras=domain("camera");
  const updates=domain("update");
  // Keep explicit choices stable even while unavailable. Automatic choices favor live readings.
  function get(role,items,score=()=>0) {
    const preferred=items.find(e=>e.id===config.prefer?.[role]);
    const rank=e=>100*Number(e.priority)+20*Number(e.reporting)+score(e);
    return preferred || items.reduce((best,e)=>!best || rank(e)>rank(best)?e:best,null);
  }
  const weather=get("weather",domain("weather"));
  const indoor=kind=>get(kind,rooms.filter(e=>e.kind===kind &&
    !/\b(outside|outdoor|forecast|garden|balcony|terrace|weather|roof)\b/i.test(e.words+" "+e.room)),
    e=>Number(!!e.areaId)*3 + Number(match(e,/\b(air quality|indoor|living|room)\b/))*4);
  const stateOfCharge=get("battery",storage,e=>match(e,/\b(home|house|total) battery\b/)?5:0);
  const roof=get("solar",solar,e=>/\b(pv|solar|inverter)\b/.test(e.signal)?3:0);
  const meter=get("grid",grid.filter(e=>!solar.includes(e)),e=>
    /\b(phase|l1|l2|l3|channel|clip|ct|individual)\b/.test(e.signal)?-5:
    /\b(grid power|power meter (local )?active power|net power)\b/.test(e.signal)?4:0);
  const vehicleBattery=get("car",ev.filter(e=>sensor(e)&&e.kind==="battery"));
  const coverage=()=>fold("detectors not reporting",detectors,"offline");
  const immediate=()=>[
    filter("Active detectors",detectors,on),
    filter("Alarm triggered",alarms,[{condition:"state",state:"triggered"}])
  ];
  const limitFlags=problems.filter(e=>/\b(depth of discharge|dod)\b/.test(e.signal));
  const faults=problems.filter(e=>!limitFlags.includes(e));
  const alerts=()=>[...immediate(),coverage(),fold("Active equipment faults",faults,"on")];
  const charger=get("charger",power.filter(e=>ev.includes(e)),e=>match(e,/\bwallbox\b/)?5:0);
  const aqi=get("aqi",all.filter(e=>sensor(e)&&(e.kind==="air_quality_index"||/\baqi\b/.test(e.signal))));
  const outsideHumidity=get("outdoor_humidity",all.filter(e=>sensor(e)&&e.kind==="humidity"&&
    /\b(outside|outdoor|weather)\b/.test(e.signal)));
  // Reuse the same visual cues wherever a reading appears.
  const roles=new Map([[stateOfCharge,"home-battery"],[roof,"solar-power"],[meter,"transmission-tower"],
    [vehicleBattery,"car-electric"],[charger,"ev-station"]].filter(([e])=>e));
  const airIcons={temperature:"thermometer",humidity:"water-percent",carbon_dioxide:"molecule-co2",
    pm25:"blur",pm10:"blur",volatile_organic_compounds:"air-filter",air_quality_index:"air-filter",
    atmospheric_pressure:"gauge"};
  const comfortName=e=>match(e,/\bventilation\b/)?(e.domain==="fan"?"Fan":"Ventilation"):label(e);
  const stats=[
    [weather,"Outside",weather?.attrs.temperature!=null ? {state_content:["temperature"],color:"green"}:{}],
    [outsideHumidity,"Humidity",{color:"blue"}],[aqi,"AQI",{color:"amber",icon:"mdi:air-filter"}],
    [indoor("temperature"),"Indoor",{color:"amber"}],[indoor("humidity"),"Humidity",{color:"blue"}],
    [indoor("carbon_dioxide"),"CO₂",{color:"green"}],
    [stateOfCharge,"Battery"],[roof,"Solar"],
    [meter,"Grid"],[vehicleBattery,"Car"],
    [charger,"Wallbox"],[covers.find(e=>e.kind==="garage"),"Garage"]
  ].filter(([e])=>e);
  const ordered=items=>[...items].sort((a,b)=>Number(b.priority)-Number(a.priority)||
    Number(b.reporting)-Number(a.reporting)||Number(!!b.floor)-Number(!!a.floor)||
    Number(!!b.areaId)-Number(!!a.areaId));
  const groups=group(ordered(lights.filter(e=>e.areaId)),e=>e.areaId);
  const visibleLights=new Set(lights.map(e=>e.id));
  const groupLights=ordered(lights.filter(e=>e.group&&!e.areaId));
  const roomCards=groupLights.map(e=>tile(e,e.name.replace(/\s+lights?$/i,"")));
  for(const g of groups){
    const lead=g.find(e=>e.priority) || g.find(e=>e.group) || g[0];
    const represented=groupLights.some(e=>g.some(member=>e.attrs.entity_id.includes(member.id)) ||
      e.name.toLowerCase().startsWith(lead.room.toLowerCase()+" "));
    if(represented && !lead.priority)continue;
    if(g.length===1 || lead.group || lead.priority || config.area_controls===false){
      roomCards.push(tile(lead,g.length===1 ? lead.room : lead.name));
      continue;
    }
    const excluded=Object.keys(hass.states).filter(id=>{
      if(!id.startsWith("light.") || visibleLights.has(id))return false;
      const r=hass.entities?.[id];
      return (r?.area_id || hass.devices?.[r?.device_id]?.area_id)===lead.areaId;
    });
    roomCards.push({type:"area",area:lead.areaId,display_type:"compact",alert_classes:["moisture","smoke"],
      sensor_classes:[],exclude_entities:excluded,features:[{type:"area-controls",controls:["light"]}]});
  }
  if(!roomCards.length)roomCards.push(...ordered(lights).slice(0,6).map(e=>tile(e)));
  for(const card of roomCards)card.grid_options={columns:6,rows:2};
  const result={title:config.title||"Autohome",views:[]};
  const add=(path,sections,badges=[])=>{
    const [,title,icon]=views.find(v=>v[0]===path);
    const populated=sections.filter(Boolean);
    if(path!=="overview" && (array(config.hide_views).includes(path)||!populated.length))return;
    if(!populated.length)populated.push(section("Welcome","home",[message("No matching entities yet. Assign devices to rooms, then reload this dashboard.")]));
    result.views.push({type:"sections",title,path,icon:"mdi:"+icon,max_columns:4,dense_section_placement:true,
      header:{layout:"responsive",badges_position:"bottom",badges_wrap:"wrap"},badges,sections:populated});
  };
  const doorRules=config.doors || {};
  const contacts=new Map();
  for(const lock of locks){
    const rule=doorRules[lock.id];
    const contact=openings.find(e=>e.id===rule?.contact && e.kind!=="lock");
    if(contact)contacts.set(contact,rule.name || label(contact));
  }
  const badges=locks.map(e=>({type:"entity",entity:e.id,show_name:true,tap_action:more,
    visibility:[{condition:"state",entity:e.id,state:doorRules[e.id]?.warn_unlocked===false ? "jammed" : ["unlocked","jammed"]}]}));
  for(const [contact,name] of contacts){
    stats.push([contact,name,{color:"red"}]);
  }
  const statRows=[];
  for(let i=0;i<stats.length;){
    // Split the last four tiles into pairs so the final tile never spans a row.
    const count=stats.length-i===4?2:3;
    statRows.push(compact(stats.slice(i,i+count)));
    i+=count;
  }
  const headline=section(null,null,[...immediate(),...statRows],2);
  const favorites=all.filter(e=>array(config.favorites).includes(e.id) && oneOf(e.domain,"sensor binary_sensor light lock climate fan weather switch cover media_player vacuum person"));
  const thermal=all.filter(e=>sensor(e)&&/\b(hot water temperature|heatpump operating state|heat pump operating state)\b/.test(e.signal)&&!match(e,/\b(target|minimum|maximum|setpoint)\b/));
  const comfort=ordered(controls.filter(e=>!e.car));
  const highlights=distinct([...comfort.filter(e=>e.reporting).slice(0,2),...thermal,...comfort]).slice(0,4);
  const thermalName=e=>e.kind==="temperature"?"Hot water":"Heat pump";
  add("overview",[
    headline, section("Favorites","star-outline",cards(favorites)),
    section(highlights.length?"Comfort":"Status","home-thermometer",[
      ...highlights.map(e=>tile(e,thermal.includes(e)?thermalName(e):comfortName(e),
        e.attrs.fan_mode && match(e,/\bventilation\b/)?{state_content:["state","fan_mode"]}:{})),coverage(),fold("Active equipment faults",faults,"on")]),
    section("Rooms","lightbulb-group",roomCards.slice(0,8)),
    !headline && !lights.length && !controls.length && !favorites.length ?
      section("At home","home",cards(distinct([...locks,...openings,...outlets,...domain("person"),...power,...rooms,...all.filter(sensor),...all]).slice(0,8))) : null
  ],badges);
  add("alarms",[
    section("Active now","alarm-light",alerts()),
    section("Alarm systems","shield-lock",cards(alarms)),
    section("Smoke & gas","smoke-detector",cards(detectors.filter(e=>e.kind!=="moisture"))),
    section("Water leaks","water-alert",cards(detectors.filter(e=>e.kind==="moisture"))),
    section("Equipment","alert-circle-outline",[fold("Equipment status",faults),fold("Discharge limits active",limitFlags,"on")])
  ]);
  const batteryPower=get("battery_power",power.filter(e=>!e.car && (
    e.id===config.prefer?.battery_power ||
    /\b(?:house|home|total) batter(?:y|ies) (?:output |discharge |net )?power\b/.test(e.signal)
  )));
  const mainPower=distinct([meter,roof,batteryPower,charger,...power.filter(e=>e.priority)].filter(Boolean));
  const packs=group(storage,e=>e.deviceId||e.id).map(g=>get("battery",g,e=>/\bextra\b/.test(e.signal)?-5:/\bhost\b/.test(e.signal)?0:4));
  const totals=distinct([stateOfCharge,...packs.sort((a,b)=>compare(label(a),label(b)))].filter(Boolean));
  const packTiles=totals.slice(0,8).map(e=>tile(e,e===stateOfCharge&&storage.length>1?"House battery":label(e).replace(/ Battery (\d+)/i," $1"),
    {icon:"mdi:home-battery",features:[{type:"trend-graph",hours_to_show:24}]}));
  const namePower=e=>e===batteryPower?(/\b(output|discharge)\b/.test(e.signal)?"Battery out":"Battery power"):e===meter?"Grid":e===roof?"Solar":e===charger?"Wallbox":label(e);
  add("energy",[
    section("Energy now","transmission-tower",[...mainPower.slice(0,6).map(e=>tile(e,namePower(e))),
      history("Power · 24 h",mainPower,namePower)]),
    section("Batteries","home-battery",[...packTiles,fold("Other battery readings",storage.filter(e=>!totals.slice(0,8).includes(e)))],totals.length>2?2:1),
    section("Meters","meter-electric-outline",[
      fold("Solar",solar.filter(e=>!mainPower.includes(e))),fold("Power readings",power.filter(e=>!mainPower.slice(0,6).includes(e)&&!solar.includes(e))),
      fold("Energy readings",usage)])
  ]);
  const online=e=>({condition:"state",entity:e.id,state_not:["unknown","unavailable"]});
  add("car",group(ordered(ev),e=>e.deviceId || e.areaId).map(g=>{
    const name=(g[0].deviceName||"Vehicle & charging").replace(/\s*\(ID:.*?\)/i,"");
    const focus=distinct([vehicleBattery,charger,...g.filter(e=>/\b(session|energy charged|charging duration|output power)\b/.test(e.signal)),...g.filter(e=>/\b(range|charge limit|charging state|status|session|locked|energy charged|duration)\b/.test(e.signal)),...g].filter(e=>g.includes(e)&&!match(e,/\b(rated output power|bluetooth name|serial number|mac address)\b/))).slice(0,8);
    const graph=g.includes(charger)?history("Charging · 24 h",[charger],namePower):null;
    return section(name,g.includes(charger)||/charger|wallbox/i.test(name)?"ev-station":"car-electric",[
      fold("readings offline",g,"offline"),
      ...focus.map(e=>tile(e,(label(e).replace(name,"").trim()||label(e)).replace(/Charging Duration \(s\)/i,"Duration").replace(/Last Session /i,"Last "),{visibility:[online(e)]})),
      graph,fold("Other live readings",g.filter(e=>!focus.includes(e)),"available")
    ]);
  }));
  const assigned=rooms.filter(e=>e.areaId && !/\bsoil\b/.test(e.signal));
  const readings=group(ordered(assigned),e=>e.areaId).flatMap(g=>group(g,e=>e.kind).map(set=>set[0]));
  const liveRooms=readings.filter(e=>e.reporting);
  add("climate",[
    section("Comfort","home-thermometer",comfort.map(e=>tile(e,comfortName(e),
      e.domain==="climate" && e.attrs.fan_modes?.length ? {features:[{type:"climate-fan-modes",fan_modes:e.attrs.fan_modes,style:"dropdown"}],grid_options:{columns:12,rows:"auto"}}:{}))),
    section("Heating","water-thermometer",[...thermal.map(e=>tile(e,thermalName(e))),history("Hot water · 24 h",thermal.filter(e=>e.kind==="temperature"),thermalName)]),
    section("Rooms","thermometer",[
      ...liveRooms.slice(0,16).map(e=>tile(e,e.room)),
      fold("Other sensors",rooms.filter(e=>!liveRooms.slice(0,16).includes(e))) ]),
    section("Weather","weather-partly-cloudy",domain("weather").map(e=>tile(e,undefined,e.attrs.temperature!=null?{state_content:["state","temperature"]}:{})))
  ]);
  add("lights",[
    ...byRoom(ordered(lights.filter(e=>e.areaId)), "lightbulb-group"),
    section("Sockets","power-socket",cards(ordered(outlets))),
    section("Unassigned","lightbulb-outline",cards(ordered(lights.filter(e=>!e.areaId)),4))
  ]);
  add("security",[
    section(null,null,[
      ...(section("Access","lock",cards([...locks,...covers,...alarms]))?.cards||[]),
      ...(section("Doors & windows","door",cards(openings))?.cards||[])
    ]),
    section("Cameras","cctv",cameras.map(e=>config.camera_previews===true ?
      {type:"picture-entity",entity:e.id,camera_view:"auto",tap_action:more,grid_options:{columns:12,rows:"auto"}}:tile(e))),
    section("Safety detectors","shield-alert",[coverage(),...cards(detectors,12)]),
    section("Presence & motion","motion-sensor",cards([...domain("person"),...motion]))
  ]);
  const tracked=all.filter(e=>!e.diagnostic && oneOf(e.domain,"light lock alarm_control_panel switch cover climate fan vacuum sensor binary_sensor camera water_heater humidifier"));
  const low=Number.isFinite(config.battery_threshold)?Math.max(1,Math.min(100,config.battery_threshold)):30;
  const service=all.filter(e=>sensor(e)&&match(e,/\b(lifespan|filter remaining|service counter|last successful backup|filter life)\b/));
  add("maintenance",[
    section("Device health","heart-pulse",[
      tracked.length?message("Monitoring **"+tracked.length+"** entities across **"+new Set(tracked.map(e=>e.deviceId).filter(Boolean)).size+"** registered devices."):null,
      fold("Devices",tracked.filter(e=>e.deviceId),"devices"),
      fold("readings missing",tracked,"offline"),fold("Equipment faults",faults,"on"),fold("Discharge limits active",limitFlags,"on")
    ]),
    section("Batteries","battery-medium",[
      filter("Below "+low+"%",batteries,[{condition:"numeric_state",below:low}]),
      filter("Low battery",batteryWarnings,on),fold("All batteries",batteries)
    ]),
    section("Service","tools",[...cards(domain("vacuum")),...service.slice(0,6).map(e=>tile(e,label(e).replace(/ lifespan$/i,""))),fold("Other service readings",service.slice(6))]),
    section("Updates","update",[fold("Available updates",updates,"on")])
  ]);
  const targets=new Map();
  const link=(path,items)=>{
    if(result.views.some(view=>view.path===path)){
      for(const item of items)targets.set(item.id,path);
    }
  };
  link("maintenance",[...batteries,...batteryWarnings,...service,...updates,...domain("vacuum")]);
  link("climate",[...rooms,...comfort,...thermal,...domain("weather"),outsideHumidity,aqi].filter(Boolean));
  link("energy",[...storage,...power,...usage]);
  link("lights",[...lights,...outlets]);
  link("security",[...locks,...openings,...covers,...cameras,...motion,...domain("person")]);
  link("alarms",[...detectors,...faults,...alarms]);
  link("car",ev);
  const base=(config.dashboard_path || window.location?.pathname.split("/")[1] || "autohome").replace(/^\/+|\/+$/g,"");
  enableZoom();
  window.autohomeZoom?.add(base);
  const byId=new Map(all.map(e=>[e.id,e]));
  function interactive(card,view){
    if(card.cards)card.cards=card.cards.map(child=>interactive(child,view));
    const overview=view==="overview";
    if(card.type==="area" && overview && result.views.some(v=>v.path==="lights")){
      card.tap_action={action:"navigate",navigation_path:"/"+base+"/lights"};
    }
    if(card.type==="history-graph")card.autohome_zoom=true;
    if(card.type!=="tile")return card;
    const entity=byId.get(card.entity);
    const role=roles.get(entity);
    if(role)card.icon="mdi:"+role;
    else if(air(entity))card.icon ??= entity.attrs.icon || "mdi:"+airIcons[entity.kind];
    if(entity===roof)card.color="amber";
    if(storage.includes(entity))card.color="green";
    if(entity.kind==="humidity" && sensor(entity))card.color="blue";
    if(entity.accessory)card.icon="mdi:usb-port";
    const target=targets.get(card.entity);
    if(overview && target){
      card.icon_tap_action={action:"navigate",navigation_path:"/"+base+"/"+target};
    }else if(!light(entity) && entity.deviceId && hass.user?.is_admin){
      card.icon_tap_action={action:"navigate",navigation_path:"/config/devices/device/"+entity.deviceId};
    }
    if(contacts.has(entity)){
      if(card.grid_options)card.grid_options.columns=contacts.get(entity).length>22?12:6;
      card.name=contacts.get(entity);
      card.color="red";
    }
    if(doorRules[entity.id]?.warn_unlocked===false)card.color="grey";
    return card;
  }
  for(const view of result.views){
    for(const section of view.sections){
      section.cards=section.cards.map(card=>interactive(card,view.path));
      if(view.path!=="overview")pairTiles(section.cards);
    }
  }
  return result;
}
export class Autohome extends HTMLElement {
  static generate(config,hass) {return generateDashboard(config,hass);}
  static getCreateSuggestions(){return {title:"Autohome",icon:"mdi:home-variant-outline"};}
}
const tag="ll-strategy-dashboard-autohome";
if(!customElements.get(tag))customElements.define(tag,Autohome);
window.customStrategies ||= [];
if(!window.customStrategies.some(s=>s.type==="autohome"&&s.strategyType==="dashboard"))
  window.customStrategies.push({type:"autohome",strategyType:"dashboard",name:"Autohome",
    description:"Build a room-based dashboard from the devices in your home."});
