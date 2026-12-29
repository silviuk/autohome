import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {generateDashboard as generate,Autohome,fromAudit} from "./setup.mjs";

function house() {
  const h={states:{},devices:{hub:{area_id:"office"}},entities:{},
    areas:{office:{name:"Office",floor_id:"up"},kitchen:{name:"Kitchen"}},floors:{up:{name:"Upstairs"}}};
  h.add=(id,device_class,reg={},attrs={},state="off")=>{
    h.states[id]={state,attributes:{device_class,...attrs}};
    h.entities[id]={...reg};
  };
  return h;
}
const paths=d=>d.views.map(v=>v.path);
const find=(d,path)=>d.views.find(v=>v.path===path);
const flatten=v=>v.sections.flatMap(s=>s.cards).flatMap(c=>c.cards||c);
const overview=d=>flatten(find(d,"overview"));
function verify(d,h){
  assert.equal(new Set(paths(d)).size,d.views.length);
  assert.equal(paths(d)[0],"overview");
  for(const v of d.views){
    assert.equal(v.type,"sections");
    assert.ok(v.sections.length);
    for(const s of v.sections){
      assert.equal(s.type,"grid");
      assert.ok(s.cards.length);
      for(const c of s.cards)assert.ok(c?.type);
    }
  }
  function walk(o){
    if(!o || typeof o!=="object")return;
    if(o.entity)assert.ok(h.states[o.entity],"Missing "+o.entity);
    if(o.area)assert.ok(h.areas[o.area]);
    if(o.action==="toggle")assert.fail("Unexpected direct control");
    if(o.type==="tile"&&o.entity.startsWith("light.")&&o.icon_tap_action.action==="toggle"){
      assert.equal(o.icon_tap_action.action,"toggle");
      const {icon_tap_action,...rest}=o;
      return Object.values(rest).forEach(walk);
    }
    for(const x of Object.values(o))walk(x);
  }
  walk(d);
}
test("single module registers the dashboard once",async()=>{
  await import("../dist/autohome.js?again");
  assert.equal(customElements.get("ll-strategy-dashboard-autohome"),Autohome);
  assert.equal(window.customStrategies.length,1);
  assert.equal(Autohome.getCreateSuggestions().title,"Autohome");
  const hacs=JSON.parse(readFileSync(new URL("../hacs.json",import.meta.url)));
  assert.equal(hacs.filename,"autohome.js");
});
test("empty, restricted and minimal installations",()=>{
  assert.deepEqual(paths(Autohome.generate({},{})),["overview"]);
  const h=house();
  h.add("sensor.outdoor","temperature",{hidden_by:"user"});
  h.add("sensor.disabled","temperature",{disabled_by:"integration"});
  h.add("switch.setting",null,{entity_category:"config"});
  h.add("camera.private",null,{labels:["autohome_hide"]});
  h.add("sensor.secrets","temperature",{area_id:"office"});
  h.add("light.test",null,{hidden:true});
  assert.deepEqual(paths(generate({exclude_areas:["office"]},h)),["overview"]);
  const lone={states:{"lock.front":{state:"locked",attributes:{}}}};
  const d=generate({},lone);
  assert.deepEqual(paths(d),["overview","security","maintenance"]);
  verify(d,lone);
});
test("new lights, brightness, moving areas, renaming and removal",()=>{
  const h=house();
  h.add("light.lamp",null,{device_id:"hub"},{supported_color_modes:["brightness"]});
  let d=generate({},h);
  const lamp=overview(d).find(c=>c.entity==="light.lamp");
  assert.equal(lamp.features[0].type,"light-brightness");
  assert.equal(lamp.name,"Office");
  assert.equal(find(d,"lights").sections[0].cards[0].heading,"Upstairs · Office");
  h.add("light.second",null,{area_id:"office"});
  h.add("light.ignored",null,{area_id:"office",hidden:true});
  d=generate({},h);
  const area=overview(d).find(c=>c.type==="area");
  assert.deepEqual(area.exclude_entities,["light.ignored"]);
  assert.deepEqual(area.features[0].controls,["light"]);
  assert.deepEqual(lamp.grid_options,{columns:6,rows:2});
  assert.deepEqual(area.grid_options,lamp.grid_options);
  assert.ok(!overview(generate({area_controls:false},h)).some(c=>c.type==="area"));
  h.entities["light.lamp"].area_id="kitchen";
  h.areas.kitchen.name="Cuisine";
  delete h.states["light.second"];
  d=generate({},h);
  assert.ok(overview(d).some(c=>c.name==="Cuisine"));
  assert.ok(!JSON.stringify(d).includes("light.second"));
  verify(d,h);
});
test("classification avoids phone chargers, grid phases, battery thermometers and stale readings",()=>{
  const h=house();
  h.add("sensor.phone_charger_type");
  h.add("sensor.battery_temperature","temperature");
  h.add("sensor.attic","temperature",{},{},"unavailable");
  h.add("sensor.office","temperature",{device_id:"hub"});
  h.add("sensor.grid_phase_a","power");
  h.add("sensor.grid_power","power",{platform:"huawei_solar"});
  h.add("sensor.pv_forecast","power");
  h.add("sensor.pv_output","power");
  const d=generate({},h);
  const stat=name=>overview(d).find(c=>c.name===name)?.entity;
  assert.equal(stat("Indoor"),"sensor.office");
  assert.equal(stat("Grid"),"sensor.grid_power");
  assert.equal(stat("Solar"),"sensor.pv_output");
  assert.ok(!find(d,"car"));
  verify(d,h);
});
test("labels, overrides and exclusions work without English names",()=>{
  const h=house();
  h.devices.auto={labels:["autohome_car"]};
  h.add("sensor.akku","battery",{device_id:"auto"});
  h.add("sensor.strom","power");
  h.add("sensor.soleil","power",{labels:["autohome_solar"]});
  h.add("switch.priza",null,{labels:["autohome_outlet"]});
  h.add("sensor.fuite","moisture");
  h.add("camera.entree");
  const d=generate({prefer:{grid:"sensor.strom"},hide_views:["security"],exclude:["sensor.fuite"]},h);
  assert.ok(find(d,"car") && find(d,"lights") && !find(d,"security"));
  assert.equal(overview(d).find(c=>c.name==="Grid").entity,"sensor.strom");
  assert.equal(overview(d).find(c=>c.name==="Solar").entity,"sensor.soleil");
  assert.ok(!JSON.stringify(d).includes("sensor.fuite"));
  verify(d,h);
});
test("all eight views, diagnostic batteries, offline detectors and guarded actions",()=>{
  const h=house();
  h.add("sensor.ev_range","distance");
  h.add("binary_sensor.fire","smoke",{},{},"unavailable");
  h.add("binary_sensor.tap","moisture");
  h.add("sensor.door_cell","battery",{entity_category:"diagnostic"},{unit_of_measurement:"%"});
  h.add("sensor.panel","power");
  h.add("light.yellow");
  h.add("climate.central");
  h.add("cover.garage","garage");
  h.add("lock.entry");
  h.add("camera.door");
  const before=JSON.stringify(h);
  const d=generate({battery_threshold:22},h);
  assert.equal(JSON.stringify(h),before);
  assert.deepEqual(paths(d),["overview","alarms","energy","car","climate","lights","security","maintenance"]);
  assert.equal(overview(d).find(c=>c.title==="detectors not reporting").entities.length,2);
  assert.ok(flatten(find(d,"maintenance")).some(c=>c.conditions?.[0]?.below===22));
  assert.ok(!JSON.stringify(d).includes("picture-entity"));
  assert.ok(JSON.stringify(generate({camera_previews:true},h)).includes("picture-entity"));
  verify(d,h);
});
test("large installations keep overflow readings and deterministic output",()=>{
  const h=house();
  for(let n=0;n<1500;n++)h.add("sensor.power_"+n,"power");
  const d=generate({},h);
  assert.ok(JSON.stringify(find(d,"energy")).includes("sensor.power_1499"));
  assert.deepEqual(generate({},h),d);
  verify(d,h);
});
test("optional external inventory check",{skip:!process.env.AUTOHOME_AUDIT},()=>{
  const h=fromAudit(JSON.parse(readFileSync(process.env.AUTOHOME_AUDIT)));
  const d=generate({},h);
  verify(d,h);
  console.log("Generated views",paths(d).join(", "));
});
test("USB outputs stay out of automatic room lighting",()=>{
  const h=house();
  h.add("light.a",null,{area_id:"office"});
  h.add("light.b",null,{area_id:"office"});
  h.add("light.usb_switch_1",null,{area_id:"office"});
  const d=generate({},h);
  assert.deepEqual(overview(d).find(c=>c.type==="area").exclude_entities,["light.usb_switch_1"]);
  assert.equal(flatten(find(d,"lights")).find(c=>c.entity==="light.usb_switch_1").icon_tap_action.action,"more-info");
});
test("roomy overview, bounded detail lists and device-level outage counts",async()=>{
  const {listItems}=await import("../dist/autohome.js");
  const h=house();
  h.add("sensor.grid_power","power");
  h.add("sensor.room","temperature");
  h.add("binary_sensor.kitchen_smoke","smoke",{}, {friendly_name:"Kitchen smoke sensor Smoke"},"unavailable");
  h.add("sensor.phase_1","power",{device_id:"hub"},{},"unknown");
  h.add("sensor.phase_2","power",{device_id:"hub"},{},"unavailable");
  h.add("binary_sensor.battery_depth_of_discharge","problem",{},{},"on");
  const d=generate({},h);
  const grids=find(d,"overview").sections.flatMap(s=>s.cards).filter(c=>c.type==="grid");
  assert.ok(grids.length&&grids.every(c=>c.grid_options.columns==="full"));
  const summary=overview(d).find(c=>c.mode==="offline");
  assert.equal(listItems(summary,h.states).length,1);
  h.states["binary_sensor.kitchen_smoke"].state="off";
  assert.equal(listItems(summary,h.states).length,0);
  assert.ok(!JSON.stringify(d).includes("Kitchen smoke smoke"));
  const maintenance=flatten(find(d,"maintenance"));
  const missing=listItems(maintenance.find(c=>c.mode==="devices"),h.states);
  assert.equal(missing.length,1);
  assert.equal(missing[0].count,2);
  assert.ok(maintenance.some(c=>c.title==="Discharge limits active"));
});
test("prefer the primary pack and keep charging data visible when the car sleeps",()=>{
  const h=house();
  h.add("sensor.bank_extra_1_battery_soc","battery",{device_id:"bank"});
  h.add("sensor.bank_host_battery_soc","battery",{device_id:"bank"});
  h.add("sensor.wallbox_power","power");
  h.add("sensor.vehicle_range","distance",{},{},"unavailable");
  const d=generate({},h);
  const car=flatten(find(d,"car"));
  assert.ok(car.some(c=>c.mode==="offline"));
  assert.ok(car.find(c=>c.entity==="sensor.vehicle_range").visibility);
  assert.ok(overview(d).some(c=>c.name==="Wallbox"));
  assert.ok(flatten(find(d,"energy")).some(c=>c.entity==="sensor.bank_host_battery_soc" && c.features));
});
test("an off AC shows its actual state and wallbox mirrors share one history graph",()=>{
  const h=house();
  h.add("climate.ac",null,{}, {fan_mode:"High"},"off");
  h.add("sensor.wallbox_power","power",{device_id:"wall"});
  h.add("sensor.ev_charger_power","power",{device_id:"other"});
  const d=generate({},h);
  const ac=overview(d).find(c=>c.entity==="climate.ac");
  assert.ok(ac && (!ac.state_content || ac.state_content.includes("state")));
  assert.equal(flatten(find(d,"car")).filter(c=>c.type==="history-graph").length,1);
});
test("floor grouping preserves every light and puts motion alongside access",()=>{
  const h=house();
  for(let i=0;i<6;i++){
    h.areas[i]={name:"Room "+i,floor_id:"up"};
    h.add("light.room_"+i,null,{area_id:String(i)});
  }
  h.add("lock.entry");
  h.add("binary_sensor.door","door");
  h.add("binary_sensor.motion","motion");
  h.add("binary_sensor.fire","smoke");
  h.add("camera.outside");
  const d=generate({},h);
  assert.equal(find(d,"lights").sections.length,1);
  assert.equal(flatten(find(d,"lights")).filter(c=>c.type==="tile").length,6);
  assert.equal(find(d,"security").sections.length,4);
  verify(d,h);
});
test("identically named USB outputs stay distinct across state changes",()=>{
  const h=house();
  for(const id of ["light.usb_switch_2","light.usb_switch"])
    h.add(id,null,{}, {friendly_name:"USB switch"});
  const names=()=>flatten(find(generate({},h),"lights")).filter(c=>c.type==="tile").sort((a,b)=>a.entity.localeCompare(b.entity)).map(c=>c.name);
  assert.deepEqual(names(),["USB switch 1","USB switch 2"]);
  h.states["light.usb_switch"].state="unavailable";
  assert.deepEqual(names(),["USB switch 1","USB switch 2"]);
});
test("overview routes, graph targets, and per-door warning rules",()=>{
  const h=house();
  h.add("sensor.home_battery_soc","battery",{device_id:"hub"},{unit_of_measurement:"%"});
  h.add("sensor.grid_power","power",{},{unit_of_measurement:"W"});
  h.add("cover.garage","garage");
  h.add("lock.entry",null,{},{},"unlocked");
  h.add("lock.garage");
  h.add("binary_sensor.contact","door");
  h.add("light.office",null,{area_id:"office"});
  const cfg={dashboard_path:"/house",doors:{"lock.entry":{warn_unlocked:false,contact:"binary_sensor.contact",name:"Entry"}}};
  const d=generate(cfg,h);
  const items=overview(d);
  const rows=d.views[0].sections[0].cards.filter(c=>c.type==="grid");
  assert.deepEqual(rows.map(c=>c.columns),[2,2]);
  assert.deepEqual(rows.at(-1).cards.map(c=>c.name),["Garage","Entry"]);
  const battery=items.find(c=>c.name==="Battery");
  assert.equal(battery.type,"tile");
  assert.equal(battery.features,undefined);
  const energy=flatten(find(d,"energy"));
  assert.ok(energy.some(c=>c.type==="tile" && c.entity===battery.entity && c.features?.[0].type==="trend-graph"));
  assert.ok(energy.some(c=>c.type==="history-graph" && c.autohome_zoom));
  assert.ok(!JSON.stringify(d).includes("custom:autohome-graph"));
  assert.equal(battery.icon_tap_action.navigation_path,"/house/energy");
  assert.equal(battery.tap_action.action,"more-info");
  assert.equal(items.find(c=>c.name==="Entry").icon_tap_action.navigation_path,"/house/security");
  assert.equal(items.find(c=>c.entity==="light.office").icon_tap_action.navigation_path,"/house/lights");
  assert.equal(d.views[0].badges.find(c=>c.entity==="lock.entry").visibility[0].state,"jammed");
  assert.ok(d.views[0].badges.find(c=>c.entity==="lock.garage").visibility[0].state.includes("unlocked"));
  assert.equal(flatten(find(d,"security")).find(c=>c.entity==="lock.entry").color,"grey");
  const hidden=generate({...cfg,hide_views:["energy"]},h);
  assert.equal(overview(hidden).find(c=>c.name==="Battery").icon_tap_action.action,"more-info");
  verify(d,h);
});

test("shared icons, distinct ventilation controls and compact detail rows",()=>{
  const h=house();
  h.add("sensor.solar_power","power");
  h.add("sensor.grid_power","power");
  h.add("sensor.wallbox_power","power");
  h.add("climate.ventilation");
  h.add("fan.ventilation");
  for(const name of ["Alpha","Bravo with a very long name","Charlie"])
    h.add("light."+name.split(" ")[0].toLowerCase(),null,{area_id:"office"},{friendly_name:name});
  const d=generate({},h);
  for(const [entity,icon] of [["sensor.solar_power","mdi:solar-power"],["sensor.grid_power","mdi:transmission-tower"],["sensor.wallbox_power","mdi:ev-station"]]){
    const tiles=d.views.flatMap(flatten).filter(c=>c.entity===entity);
    assert.ok(tiles.length>=2 && tiles.every(c=>c.icon===icon));
  }
  for(const tab of ["overview","climate"]){
    const tiles=flatten(find(d,tab));
    assert.equal(tiles.find(c=>c.entity==="climate.ventilation").name,"Ventilation");
    assert.equal(tiles.find(c=>c.entity==="fan.ventilation").name,"Fan");
  }
  const lights=flatten(find(d,"lights")).filter(c=>c.type==="tile");
  assert.deepEqual(lights.map(c=>c.grid_options.columns),[6,6,12]);
  verify(d,h);
});
test("power chart includes combined battery output once and honors a net meter override",()=>{
  const h=house();
  for(const id of ["grid_power","solar_power","wallbox_power","inverter_battery_power","house_battery_output_power","bank_net"])
    h.add("sensor."+id,"power",{}, {unit_of_measurement:"W"},"123");
  const graph=config=>flatten(find(generate(config,h),"energy")).find(c=>c.type==="history-graph");
  const g=graph({});
  assert.ok(g.autohome_zoom);
  assert.deepEqual(g.entities.filter(e=>e.entity.includes("battery")),[{entity:"sensor.house_battery_output_power",name:"Battery out"}]);
  const override=graph({prefer:{battery_power:"sensor.bank_net"}});
  assert.ok(override.entities.some(e=>e.entity==="sensor.bank_net"));
  assert.ok(!override.entities.some(e=>e.entity.includes("battery")));
});
