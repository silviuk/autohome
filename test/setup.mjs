globalThis.HTMLElement=class {};
globalThis.window={};
globalThis.customElements=new Map();
customElements.define=customElements.set;
export const {generateDashboard,Autohome}=await import("../dist/autohome.js");
export function fromAudit(a) {
  if(a.states)return a;
  const states={};
  for(const [id,e] of Object.entries(a.entities)){
    if(!e.status)continue;
    states[id]={state:e.status==="present"?"off":e.status,attributes:{device_class:e.device_class,
      unit_of_measurement:({power:"W",energy:"kWh",battery:"%"})[e.device_class]}};
  }
  return {states,entities:a.entities,areas:a.areas,devices:a.devices};
}
