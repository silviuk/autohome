// AutoHome Dashboard · 1.0.0 · standalone Home Assistant dashboard strategy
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
const vehicle = /\b(tesla|evcc|wallbox|wall box|evse|electric vehicle|electric car|car charger|car charging|car battery|car range|ev charger|ev charging|ev battery|ev range|vehicle|charge point|charging station|traction battery|odometer|tyre pressure|tire pressure|fuel level)\b/;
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
function tile(e, name, extra={}) {
  const dim = light(e) && array(e.attrs.supported_color_modes).some(m=>!["onoff","unknown"].includes(m));
  return {type:"tile",entity:e.id,...(name ? {name} : {}),
    tap_action:more,icon_tap_action:light(e) ? {action:"toggle"} : more,
    ...(dim ? {features:[{type:"light-brightness"}],features_position:"bottom"} : {}),
    grid_options:{columns:6,rows:"auto"},...extra};
}
function rows(items,title) {
  return {type:"entities",...(title?{title}:{}),show_header_toggle:false,
    entities:items.map(e=>({entity:e.id,type:"simple-entity",tap_action:more})),
    grid_options:{columns:12,rows:"auto"}};
}
function filter(title,items,conditions) {
  if(!items.length) return null;
  return {type:"entity-filter",entities:items.map(e=>({entity:e.id,type:"simple-entity",tap_action:more})),
    conditions,show_empty:false,card:{type:"entities",title,show_header_toggle:false},
    grid_options:{columns:12,rows:"auto"}};
}
const on = [{condition:"state",state:"on"}];
const offline = [{condition:"or",conditions:["unknown","unavailable"].map(state=>({condition:"state",state}))}];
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
  const result=items.slice(0,limit).map(e=>tile(e));
  if(items.length>limit)result.push(rows(items.slice(limit)));
  return result;
}
const byRoom = (items,icon) => group(items,e=>e.areaId).map(g=>section(roomTitle(g[0]),icon,cards(g)));
const history = (title, items) => items.length ? {type:"history-graph",title,hours_to_show:24,
  entities:items.slice(0,5).map(e=>e.id),grid_options:{columns:12,rows:"auto"}} : null;
const message = content => ({type:"markdown",content});
function compact(items) {
  return {type:"grid",columns:Math.min(3,items.length),square:false,
    grid_options:{columns:12,rows:"auto"},cards:items.map(([e,name,options])=>{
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
  const safetyCards=()=>[
    filter("Active detectors",detectors,on),
    filter("Detectors not reporting",detectors,offline),
    filter("Alarm triggered",alarms,[{condition:"state",state:"triggered"}]),
    filter("Equipment alerts",problems,on)
  ];
  const stats=[
    [weather,"Outside",weather?.attrs.temperature!=null ? {state_content:["temperature"]}:{}],
    [indoor("temperature"),"Indoor",{color:"amber"}],
    [indoor("humidity"),"Humidity",{color:"blue"}],
    [indoor("carbon_dioxide"),"CO₂",{color:"green"}],
    [stateOfCharge,"Battery",{color:"green"}],[roof,"Solar",{color:"amber"}],
    [meter,"Grid"],[vehicleBattery,"Car"],[covers.find(e=>e.kind==="garage"),"Garage"]
  ].filter(([e])=>e);
  const groups=group(lights,e=>e.areaId);
  const visibleLights=new Set(lights.map(e=>e.id));
  const roomCards=groups.map(g=>{
    const lead=g.find(e=>e.priority) || g.find(e=>e.group) || g[0];
    // Never label a single lamp as a whole room when several are available.
    if(!lead.areaId || g.length===1 || lead.group || lead.priority || config.area_controls===false)
      return tile(lead,g.length===1 && lead.areaId ? lead.room : lead.name);
    const excluded=Object.keys(hass.states).filter(id=>{
      if(!id.startsWith("light.") || visibleLights.has(id))return false;
      const r=hass.entities?.[id];
      return (r?.area_id || hass.devices?.[r?.device_id]?.area_id)===lead.areaId;
    });
    return {type:"area",area:lead.areaId,display_type:"compact",alert_classes:["moisture","smoke"],
      sensor_classes:[],exclude_entities:excluded,features:[{type:"area-controls",controls:["light"]}],
      grid_options:{columns:12,rows:"auto"}};
  });
  const result={title:config.title||"AutoHome Dashboard",views:[]};
  const add=(path,sections,badges=[])=>{
    const [,title,icon]=views.find(v=>v[0]===path);
    const populated=sections.filter(Boolean);
    if(path!=="overview" && (array(config.hide_views).includes(path)||!populated.length))return;
    if(!populated.length)populated.push(section("Welcome","home",[message("No matching entities yet. Assign devices to rooms, then reload this dashboard.")]));
    result.views.push({type:"sections",title,path,icon:"mdi:"+icon,max_columns:4,
      header:{layout:"responsive",badges_position:"bottom",badges_wrap:"wrap"},badges,sections:populated});
  };
  const badges=locks.map(e=>({type:"entity",entity:e.id,show_name:true,tap_action:more,
    visibility:[{condition:"state",entity:e.id,state:"unlocked"}]}));
  const statRows=[];
  for(let i=0;i<stats.length;i+=3)statRows.push(compact(stats.slice(i,i+3)));
  const headline=section("Home","home-outline",[...safetyCards(),...statRows,
    ...(!statRows.length ? cards([...detectors,...alarms,...problems].slice(0,4)):[])],2);
  const favorites=all.filter(e=>array(config.favorites).includes(e.id) && oneOf(e.domain,"sensor binary_sensor light lock climate fan weather switch cover media_player vacuum person"));
  add("overview",[
    headline, section("Favorites","star-outline",cards(favorites)),
    section("Comfort","home-thermometer",cards(controls.slice(0,4))),
    section("Rooms","lightbulb-group",roomCards.slice(0,8)),
    !headline && !lights.length && !controls.length && !favorites.length ?
      section("At home","home",cards(distinct([...locks,...openings,...outlets,...domain("person"),...power,...rooms,...all.filter(sensor),...all]).slice(0,8))) : null
  ],badges);
  add("alarms",[
    section(null,null,safetyCards()),
    section("Alarm systems","shield-lock",cards(alarms)),
    section("Smoke & gas","smoke-detector",cards(detectors.filter(e=>e.kind!=="moisture"))),
    section("Water leaks","water-alert",cards(detectors.filter(e=>e.kind==="moisture"))),
    section("Equipment","alert-circle-outline",cards(problems))
  ]);
  const mainPower=distinct([meter,roof,...power.filter(e=>e.priority)].filter(Boolean));
  add("energy",[
    section("Batteries","home-battery",cards(storage)),
    section("Energy now","transmission-tower",[...cards(mainPower),history("Power · 24 h",mainPower)]),
    section("Solar","solar-power-variant",cards(solar.filter(e=>!mainPower.includes(e)))),
    section("Power readings","flash",cards(power.filter(e=>!solar.includes(e)&&!mainPower.includes(e)),4)),
    section("Energy meters","meter-electric-outline",cards(usage,4))
  ]);
  add("car",group(ev,e=>e.deviceId || e.areaId).map(g=>section(g[0].deviceName || "Vehicle & charging","car-electric",[
    ...cards(g,8), history("Charging · 24 h",g.filter(e=>power.includes(e)))
  ])));
  add("climate",[
    section("Comfort","home-thermometer",cards(controls)),
    section("Weather","weather-partly-cloudy",domain("weather").map(e=>tile(e,undefined,e.attrs.temperature!=null?{state_content:["state","temperature"]}:{}))),
    ...byRoom(rooms,"thermometer")
  ]);
  add("lights",[...byRoom(lights,"lightbulb-group"),section("Sockets","power-socket",cards(outlets))]);
  add("security",[
    section("Access","lock",cards([...locks,...covers,...alarms])),
    section("Doors & windows","door",cards(openings)),
    section("Cameras","cctv",cameras.map(e=>config.camera_previews===true ?
      {type:"picture-entity",entity:e.id,camera_view:"auto",tap_action:more}:tile(e))),
    section("Smoke & water","shield-alert",[filter("Not reporting",detectors,offline),...cards(detectors)]),
    section("Presence & motion","motion-sensor",cards([...domain("person"),...motion]))
  ]);
  const tracked=all.filter(e=>!e.diagnostic && oneOf(e.domain,"light lock alarm_control_panel switch cover climate fan vacuum sensor binary_sensor camera water_heater humidifier"));
  const low=Number.isFinite(config.battery_threshold)?Math.max(1,Math.min(100,config.battery_threshold)):30;
  const important=distinct([...detectors,...locks,...controls,...alarms,...lights,...outlets,...covers,...cameras]);
  add("maintenance",[
    section("Device health","heart-pulse",[
      tracked.length?message("Monitoring **"+tracked.length+"** entities across **"+new Set(tracked.map(e=>e.deviceId).filter(Boolean)).size+"** registered devices."):null,
      filter("Unavailable",tracked,[{condition:"state",state:"unavailable"}]),
      filter("Unknown",important,[{condition:"state",state:"unknown"}]),
      filter("Problems",problems,on),filter("Available updates",updates,on)
    ]),
    section("Batteries","battery-medium",[
      filter("Below "+low+"%",batteries,[{condition:"numeric_state",below:low}]),
      filter("Low battery",batteryWarnings,on),...(batteries.length?[rows(batteries)]:[])
    ]),
    section("Cleaning","robot-vacuum",cards(domain("vacuum"))),
    section("Updates","update",updates.length?[rows(updates)]:[])
  ]);
  return result;
}

export class AutoHomeDashboard extends HTMLElement {
  static generate(config,hass) {return generateDashboard(config,hass);}
  static getCreateSuggestions(){return {title:"AutoHome Dashboard",icon:"mdi:home-variant-outline"};}
}
const tag="ll-strategy-dashboard-autohome-dashboard";
if(!customElements.get(tag))customElements.define(tag,AutoHomeDashboard);
window.customStrategies ||= [];
if(!window.customStrategies.some(s=>s.type==="autohome-dashboard"&&s.strategyType==="dashboard"))
  window.customStrategies.push({type:"autohome-dashboard",strategyType:"dashboard",name:"AutoHome Dashboard",
    description:"Build a room-based dashboard from the devices in your home."});
