// Autohome · 2.0.1 · standalone Home Assistant dashboard strategy
const views = [
  ["overview","Overview","home"], ["alarms","Alarms","alarm-light"],
  ["energy","Energy","solar-power-variant"], ["car","Car","car-electric"],
  ["climate","Climate","home-thermometer"], ["lights","Lights","lightbulb-group"],
  ["security","Security","shield-home"], ["maintenance","Maintenance","tools"],
  ["household","Household","home-outline"],["discovery","Discovery","compass-outline"]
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

const dictionaries={};
function phrases(keys,de,ro,fr,es){
  const words=keys.split("|");
  for(const [lang,line] of Object.entries({de,ro,fr,es})){
    const labels=line.split("|");
    if(labels.length!==words.length)throw Error("Autohome translation count");
    dictionaries[lang]??={};
    words.forEach((key,i)=>dictionaries[lang][key]=labels[i]);
  }
}
phrases("Overview|Alarms|Energy|Car|Climate|Lights|Security|Maintenance|Household|Discovery|Outside|Humidity|Indoor|Battery|Solar|Grid|Garage|Rooms|Comfort|Weather|Heating|Favorites|Sockets|Unassigned|Access|Doors & windows|Cameras|Presence & motion|Device health|Batteries|Updates|Service",
"Übersicht|Alarme|Energie|Auto|Klima|Licht|Sicherheit|Wartung|Haushalt|Erkennung|Außen|Luftfeuchte|Innen|Akku|Solar|Netz|Garage|Räume|Komfort|Wetter|Heizung|Favoriten|Steckdosen|Nicht zugeordnet|Zugang|Türen & Fenster|Kameras|Anwesenheit & Bewegung|Gerätestatus|Batterien|Updates|Service",
"Acasă|Alarme|Energie|Mașină|Climatizare|Lumini|Securitate|Întreținere|Gospodărie|Detectare|Exterior|Umiditate|Interior|Baterie|Solar|Rețea|Garaj|Camere|Confort|Vreme|Încălzire|Favorite|Prize|Neatribuite|Acces|Uși și ferestre|Camere video|Prezență și mișcare|Stare dispozitive|Baterii|Actualizări|Service",
"Accueil|Alarmes|Énergie|Voiture|Climat|Éclairage|Sécurité|Entretien|Maison|Détection|Extérieur|Humidité|Intérieur|Batterie|Solaire|Réseau|Garage|Pièces|Confort|Météo|Chauffage|Favoris|Prises|Sans pièce|Accès|Portes et fenêtres|Caméras|Présence et mouvement|État des appareils|Batteries|Mises à jour|Entretien",
"Inicio|Alarmas|Energía|Coche|Clima|Luces|Seguridad|Mantenimiento|Hogar|Detección|Exterior|Humedad|Interior|Batería|Solar|Red|Garaje|Habitaciones|Confort|Tiempo|Calefacción|Favoritos|Enchufes|Sin asignar|Acceso|Puertas y ventanas|Cámaras|Presencia y movimiento|Estado de dispositivos|Baterías|Actualizaciones|Servicio");
phrases("Energy now|Meters|Battery in|Battery out|Stored|House load|Grid import|Grid export|Power · 24 h|Charging · 24 h|House battery|Battery power|Live totals|Media|Cleaning|Shades|Water & gas|Garden|Air purifiers|Appliances|Printers|Network|Active now|Alarm systems|Smoke & gas|Water leaks|Equipment|Safety detectors|Power readings|Energy readings|Other sensors|More readings",
"Energie aktuell|Zähler|Laden|Entladen|Gespeichert|Hausverbrauch|Netzbezug|Einspeisung|Leistung · 24 h|Laden · 24 h|Hausspeicher|Akkuleistung|Live-Summen|Medien|Reinigung|Beschattung|Wasser & Gas|Garten|Luftreiniger|Hausgeräte|Drucker|Netzwerk|Jetzt aktiv|Alarmanlagen|Rauch & Gas|Wasserlecks|Geräte|Gefahrenmelder|Leistungswerte|Energiewerte|Weitere Sensoren|Weitere Werte",
"Energie acum|Contoare|Încărcare|Descărcare|Stocată|Consum casă|Import rețea|Export rețea|Putere · 24 h|Încărcare · 24 h|Bateria casei|Putere baterie|Totaluri live|Media|Curățenie|Jaluzele|Apă și gaz|Grădină|Purificatoare|Electrocasnice|Imprimante|Rețea|Active acum|Sisteme de alarmă|Fum și gaz|Scurgeri de apă|Echipamente|Detectoare|Putere|Energie|Alți senzori|Alte valori",
"Énergie actuelle|Compteurs|Charge|Décharge|Stockage|Consommation|Importation|Injection|Puissance · 24 h|Charge · 24 h|Batterie maison|Puissance batterie|Totaux en direct|Médias|Nettoyage|Stores|Eau et gaz|Jardin|Purificateurs|Électroménager|Imprimantes|Réseau|En cours|Systèmes d’alarme|Fumée et gaz|Fuites d’eau|Équipement|Détecteurs|Puissances|Énergies|Autres capteurs|Autres valeurs",
"Energía actual|Contadores|Carga|Descarga|Almacenada|Consumo|Importación|Exportación|Potencia · 24 h|Carga · 24 h|Batería doméstica|Potencia batería|Totales en vivo|Multimedia|Limpieza|Persianas|Agua y gas|Jardín|Purificadores|Electrodomésticos|Impresoras|Red|Activos|Sistemas de alarma|Humo y gas|Fugas de agua|Equipos|Detectores|Potencias|Energías|Otros sensores|Más valores");
phrases("Automatic|Save|Reset|Search|Language|Grid direction|Positive import|Positive export|Sources|Review|Show all|Hide|Devices|Active equipment faults|detectors not reporting|Other battery readings|Available updates|Low battery|All batteries|Status|Hot water|Heat pump|Ventilation|Other live readings|readings offline|readings missing|devices with missing readings",
"Automatisch|Speichern|Zurücksetzen|Suchen|Sprache|Netzrichtung|Bezug positiv|Einspeisung positiv|Quellen|Prüfen|Alle anzeigen|Ausblenden|Geräte|Aktive Gerätefehler|Melder ohne Daten|Weitere Akkuwerte|Verfügbare Updates|Batterie schwach|Alle Batterien|Status|Warmwasser|Wärmepumpe|Lüftung|Weitere Livewerte|Werte offline|Werte fehlen|Geräte mit Datenlücken",
"Automat|Salvează|Resetează|Caută|Limbă|Sens rețea|Import pozitiv|Export pozitiv|Surse|Verifică|Arată tot|Ascunde|Dispozitive|Erori active|detectoare fără date|Alte valori baterii|Actualizări disponibile|Baterie slabă|Toate bateriile|Stare|Apă caldă|Pompă de căldură|Ventilație|Alte valori live|valori indisponibile|valori lipsă|dispozitive cu date lipsă",
"Automatique|Enregistrer|Réinitialiser|Rechercher|Langue|Sens du réseau|Import positif|Export positif|Sources|Vérifier|Tout afficher|Masquer|Appareils|Défauts actifs|détecteurs sans données|Autres valeurs batterie|Mises à jour disponibles|Batterie faible|Toutes les batteries|État|Eau chaude|Pompe à chaleur|Ventilation|Autres valeurs|valeurs hors ligne|valeurs manquantes|appareils sans données",
"Automático|Guardar|Restablecer|Buscar|Idioma|Dirección de red|Importación positiva|Exportación positiva|Fuentes|Revisar|Mostrar todo|Ocultar|Dispositivos|Fallos activos|detectores sin datos|Otras lecturas|Actualizaciones disponibles|Batería baja|Todas las baterías|Estado|Agua caliente|Bomba de calor|Ventilación|Otros valores|valores sin conexión|valores ausentes|dispositivos sin datos");
phrases("This browser only|Overrides|Primary|Exclude from totals|Battery + charge|Battery + discharge|DC input|DC output|Capacity|No matching readings|Preferred readings|Active detectors|Alarm triggered|Equipment status|Equipment faults|Discharge limits active|Other service readings|Hot water · 24 h",
"Nur in diesem Browser|Zuordnungen|Bevorzugt|Von Summen ausschließen|Akku + Laden|Akku + Entladen|DC-Eingang|DC-Ausgang|Kapazität|Keine passenden Werte|Bevorzugte Werte|Aktive Melder|Alarm ausgelöst|Gerätestatus|Gerätefehler|Aktive Entladegrenzen|Weitere Servicewerte|Warmwasser · 24 h",
"Doar în acest browser|Atribuiri|Prioritar|Exclude din totaluri|Baterie + încărcare|Baterie + descărcare|Intrare DC|Ieșire DC|Capacitate|Nu există valori|Valori preferate|Detectoare active|Alarmă declanșată|Stare echipament|Erori echipament|Limite descărcare active|Alte valori de service|Apă caldă · 24 h",
"Ce navigateur uniquement|Affectations|Prioritaire|Exclure des totaux|Batterie + charge|Batterie + décharge|Entrée CC|Sortie CC|Capacité|Aucune valeur|Mesures préférées|Détecteurs actifs|Alarme déclenchée|État des équipements|Défauts|Limites de décharge actives|Autres valeurs de service|Eau chaude · 24 h",
"Solo en este navegador|Asignaciones|Principal|Excluir de totales|Batería + carga|Batería + descarga|Entrada CC|Salida CC|Capacidad|Sin lecturas|Lecturas preferidas|Detectores activos|Alarma activada|Estado de equipos|Fallos de equipos|Límites de descarga activos|Otras lecturas de servicio|Agua caliente · 24 h");
const translate=(lang,key)=>Object.hasOwn(dictionaries[lang]||{},key)?dictionaries[lang][key]:key;
const vocabulary=[
  [/netzbezug|import reseau|consum din retea|importacion de red/g,"grid import"],
  [/netzeinspeisung|einspeisung|injection reseau|injectie in retea|vertido a red/g,"grid export"],
  [/netzleistung|puissance reseau|putere retea|potencia de red/g,"grid power"],
  [/hausverbrauch|consommation maison|consum casa|consumo de casa/g,"house consumption"],
  [/wechselrichter|onduleur|invertor|inversor/g,"inverter"],
  [/photovoltaik|pv leistung|solarleistung|fotovoltaic\w*|solaire|productie solara/g,"solar power"],
  [/entladeleistung|puissance de decharge|putere descarcare|potencia de descarga/g,"battery discharge power"],
  [/ladeleistung|puissance de charge|putere incarcare|potencia de carga/g,"charge power"],
  [/ladezustand|batteriestand|etat de charge|estado de carga|nivel baterie/g,"battery soc"],
  [/hausspeicher|heimspeicher|baterie casa/g,"house battery"],
  [/batterie(?!s)|bateria|akku|stromspeicher/g,"battery"],
  [/kapazitat|capacite|capacitate|capacidad/g,"capacity"],
  [/ladestation|borne de recharge|statie de incarcare|cargador de coche|elektroauto/g,"ev charger"],
  [/steckdose|priza|prise electrique|enchufe/g,"outlet"],
  [/aussen|exterior|exterieur/g,"outside"],
  [/warmwasser|apa calda|eau chaude|agua caliente/g,"hot water"],
  [/waschmaschine|maschine a laver|lave linge|masina de spalat|lavadora/g,"washer"],
  [/geschirrspuler|lave vaisselle|lavavajillas/g,"dishwasher"],
  [/trockner|seche linge|uscator|secadora/g,"dryer"],
  [/drucker|imprimanta|imprimante|impresora/g,"printer"],
  [/bewasserung|irigare|arrosage|riego/g,"irrigation"],
  [/luftreiniger|purificateur|purificator|purificador/g,"air purifier"]
];
function normalize(s){
  const plain=s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/[_./-]+/g," ");
  if(!vocabulary.some(([re])=>plain.search(re)>=0))return plain;
  let normalized=plain;
  for(const [pattern,word] of vocabulary)normalized=normalized.replace(pattern," "+word+" ");
  return normalized===plain?plain:plain+" "+normalized.replace(/\s+/g," ").trim();
}



// Resolve sources once at layout time. Recalculate values on state updates only.
const watts={W:1,kW:1000,MW:1e6}, kwh={Wh:.001,kWh:1,MWh:1000};
const powerRoles=["solar","grid","import","export","load","charge","discharge","netIn","netOut","input","output"];
const energyRoles=[...powerRoles,"soc","capacity","stored"];
const aggregateName=/\b((house|home|site|system|combined|whole) (battery|batteries|solar|pv|grid|load|consumption|power)|total (battery|batteries|solar|pv|grid)|all batteries|plant total)\b/;
const component=/\b(phase|l[123]|mppt|channel|clip|ct|pack|cell|host|extra|string|module|inverted|virtual|flow|mirror|forecast|target|limit|rated power|maximum|peak|setpoint|threshold|daily|today)\b/;
function sourceRole(e){
  const s=e.signal;
  if(!sensor(e)||e.car||e.diagnostic||e.override==="skip")return;
  if(energyRoles.includes(e.override))return e.override;
  if(component.test(s))return;
  const bank=/\b(battery|batteries|storage|powerwall|ess)\b/.test(s)||e.labels.includes("autohome_energy");
  if(bank && e.storage && unit(e)==="%" && (e.kind==="battery"||/\b(soc|state of charge|state of capacity|percentage)\b/.test(s)))return "soc";
  if(bank && kwh[unit(e)]){
    if(/\b(stored|remaining energy|remaining capacity)\b/.test(s))return "stored";
    if(/\bcapacity\b/.test(s)&&!/\b(usable now|remaining|available)\b/.test(s))return "capacity";
  }
  if(!watts[unit(e)]||/\b(rated|max|minimum|nominal|set|configuration)\b/.test(s))return;
  if(e.platform==="huawei_solar"){
    if(/\bbatteries (local )?charge discharge power\b/.test(s))return "netIn";
    if(/\bpower meter (local )?active power\b/.test(s))return "grid";
    if(/\bbattery \d+ (local )?charge discharge power\b/.test(s))return;
  }
  if(/\b(house|home|household|site) (consumption|load|demand|usage)\b/.test(s))return "load";
  if(bank){
    if(/\b(charge discharge|discharge charge|net)\b/.test(s))return;
    if(/\b(discharging|discharge)\b/.test(s))return "discharge";
    if(/\b(charging|charge)\b/.test(s))return "charge";
    if(/\btotal input power\b/.test(s))return "input";
    if(/\btotal output power\b/.test(s)&&!aggregateName.test(s))return "output";
    if(/\boutput power\b/.test(s))return "discharge";
    if(/\binput power\b/.test(s))return "charge";
    return;
  }
  if(e.labels.includes("autohome_grid")||/\b(grid|mains|net power|power meter (local )?active power)\b/.test(s)){
    if(/\b(import|purchased|from grid|draw)\b/.test(s))return "import";
    if(/\b(export|feed in|to grid)\b/.test(s))return "export";
    return "grid";
  }
  if(e.labels.includes("autohome_solar")||(/\b(solar|pv|photovoltaic|inverter (local )?input)\b/.test(s)&&!/\b(to house|to home|to load|consumption|meter)\b/.test(s)))return "solar";
}
export function planEnergy(all,config={}){
  const candidates=all.map(e=>{
    const pinned=sensor(e)&&watts[unit(e)]&&["grid","solar"].find(role=>config.prefer?.[role]===e.id);
    return {e,role:(e.override==="skip"?null:pinned||sourceRole(e))};
  }).filter(x=>x.role);
  const pinned=all.find(e=>e.id===config.prefer?.battery_power&&sensor(e)&&watts[unit(e)]);
  if(pinned&&!pinned.override){
    for(const item of candidates)if(["discharge","charge","input","output","netIn","netOut"].includes(item.role)&&item.e!==pinned)item.role=null;
  }
  const plan={};
  for(const role of energyRoles){
    let rows=candidates.filter(x=>x.role===role).map(x=>x.e);
    const chosen=rows.filter(e=>e.override===role);
    const totals=rows.filter(e=>aggregateName.test(e.signal));
    const priority=rows.filter(e=>e.priority||e.id===config.prefer?.[role]).sort((a,b)=>Number(b.id===config.prefer?.[role])-Number(a.id===config.prefer?.[role]));
    if(chosen.length)rows=chosen.some(e=>aggregateName.test(e.signal))?[chosen.find(e=>aggregateName.test(e.signal))]:chosen;
    else if(priority.length)rows=priority.slice(0,1);
    else if(totals.length)rows=totals.slice(0,1);
    else if(rows.length>1){
      // Unknown identity or duplicate integration feeds need a user choice.
      if(rows.some(e=>!e.deviceId))continue;
      if(role!=="solar"&&rows.some(e=>/\bbatteries\b/.test(e.signal))&&rows.some(e=>!/\bbatteries\b/.test(e.signal)))continue;
      if(role==="grid"||role==="load"||role==="import"||role==="export")continue;
    }
    const parts=group(rows,e=>e.deviceId||e.id).map(g=>g.find(e=>/\btotal\b/.test(e.signal))||g[0]);
    if(parts.length)plan[role]=parts.map(e=>({id:e.id,key:e.deviceId||e.id,
      factor:watts[unit(e)]||kwh[unit(e)]||1,total:aggregateName.test(e.signal)}));
  }
  if(plan.soc?.[0]?.total&&plan.stored)delete plan.capacity;
  if(plan.grid&&plan.grid.length>1)delete plan.grid;
  const gridMeter=all.find(e=>e.id===plan.grid?.[0].id);
  const sign=config.grid_direction||(gridMeter?.platform==="huawei_solar"?"export":null);
  if(!["import","export"].includes(sign)||!plan.grid)delete plan.grid;
  else plan.gridSign=sign==="export"?-1:1;
  return plan;
}
export function energyValues(p,states){
  const out={};
  const read=r=>{
    const v=states[r.id]?.state;
    return v==null||String(v).trim()===""?NaN:Number(v)*r.factor;
  };
  const sum=rows=>rows?.length?rows.reduce((n,r)=>n+read(r),0):NaN;
  const put=(key,v)=>{if(Number.isFinite(v))out[key]=v;};
  put("Solar",sum(p.solar));
  put("Stored",sum(p.stored));
  const capacities=p.capacity||[],soc=p.soc||[];
  if(soc.length===1)put("Battery",read(soc[0]));
  if(soc.length && capacities.length===soc.length){
    const paired=soc.map(r=>[read(r),read(capacities.find(c=>c.key===r.key)||
      (soc.length===1?capacities[0]:{}))]);
    if(paired.every(([v,c])=>v>=0&&v<=100&&c>0)){
      const stored=paired.reduce((n,[v,c])=>n+v*c/100,0);
      if(!p.stored)put("Stored",stored);
      put("Battery",100*stored/sum(capacities));
    }
  }
  if(p.grid){
    const g=sum(p.grid)*p.gridSign;
    put("Grid import",Math.max(g,0));put("Grid export",Math.max(-g,0));
  }else{
    put("Grid import",sum(p.import));put("Grid export",sum(p.export));
  }
  // Prefer one representation per physical bank. Split pass-through DC on paired ports.
  const flows=new Map();
  for(const role of ["netIn","netOut","charge","discharge","input","output"]){
    for(const row of p[role]||[]){
      if(row.total&&(role==="charge"||role==="discharge"))continue;
      const f=flows.get(row.key)||{};
      f[role]=read(row);flows.set(row.key,f);
    }
  }
  const incoming=[],outgoing=[];
  for(const f of flows.values()){
    const net=f.netIn??(f.netOut!=null?-f.netOut:
      f.charge==null&&f.discharge==null&&f.input!=null&&f.output!=null?f.input-f.output:null);
    if(net!=null){incoming.push(Math.max(0,net));outgoing.push(Math.max(0,-net));}
    else {
      incoming.push(f.charge??NaN);
      outgoing.push(f.discharge??f.output??NaN);
    }
  }
  for(const [role,title,series] of [["charge","Battery in",incoming],["discharge","Battery out",outgoing]]){
    const total=p[role]?.find(r=>r.total);
    if(total)put(title,read(total));
    else if(series.length)put(title,series.reduce((a,b)=>a+b,0));
  }
  put("House load",sum(p.load));
  const hasStorage=flows.size||soc.length||p.charge||p.discharge;
  if(!p.load && p.solar){
    const net=hasStorage?out["Battery out"]-out["Battery in"]:0;
    const load=out.Solar+out["Grid import"]-out["Grid export"]+net;
    if(load>=0)put("House load",load);
  }
  return out;
}
function utility(e){
  if(houseGroups.includes(e.override))return e.override;
  if(e.car||e.diagnostic)return;
  if(e.domain==="media_player")return "Media";
  if(e.domain==="vacuum")return "Cleaning";
  if(e.domain==="cover"&&oneOf(e.kind,"blind curtain shutter shade awning"))return "Shades";
  if(sensor(e)&&oneOf(e.kind,"gas water"))return "Water & gas";
  if(oneOf(e.domain,"valve lawn_mower")||match(e,/\b(irrigation|sprinkler|garden pump)\b/))return "Garden";
  if(e.domain==="fan"&&match(e,/\b(air purifier|air cleaner)\b/))return "Air purifiers";
  if(match(e,/\b(dishwasher|washing machine|washer|dryer|laundry|oven|refrigerator|freezer)\b/))return "Appliances";
  if(match(e,/\b(printer|toner|ink level|3d print)\b/))return "Printers";
  if(match(e,/\b(router|access point|network switch|modem|gateway|wi fi mesh)\b/))return "Network";
}



const houseGroups=["Media","Cleaning","Shades","Water & gas","Garden","Air purifiers","Appliances","Printers","Network"];
const sourceNames={solar:"Solar",grid:"Grid",import:"Grid import",export:"Grid export",load:"House load",
  charge:"Battery in",discharge:"Battery out",netIn:"Battery + charge",netOut:"Battery + discharge",
  input:"DC input",output:"DC output",soc:"Battery",capacity:"Capacity",stored:"Stored",
  car:"Car",outlet:"Sockets",hide:"Hide",primary:"Primary",skip:"Exclude from totals"};
function choices(e){
  const list=["","primary","hide"];
  if(oneOf(e.domain,"light switch"))list.push("outlet");
  if(oneOf(e.domain,"sensor switch binary_sensor device_tracker lock climate select number"))list.push("car");
  if(sensor(e)&&!e.diagnostic){
    if(watts[unit(e)])list.push(...powerRoles,"skip");
    if(unit(e)==="%")list.push("soc","skip");
    if(kwh[unit(e)])list.push("capacity","stored","skip");
  }
  if(oneOf(e.domain,"sensor binary_sensor switch media_player fan cover vacuum valve lawn_mower"))list.push(...houseGroups);
  return list;
}
function preferenceKey(hass,base){return "autohome:2:"+base+":"+hass.user.id;}
function readPrefs(key){
  try{return JSON.parse(window.localStorage.getItem(key))||{};}catch{return {};}
}
let watcher;
export function observeRegistry(hass,base,enabled){
  const conn=hass.connection;
  if(!conn?.subscribeEvents||!window.location)return;
  if(watcher?.conn===conn&&watcher.base===base&&enabled)return;
  watcher?.stop();
  if(!enabled)return;
  let timer,stopped=false;
  const off=[];
  const refresh=()=>{
    if(stopped||window.location.pathname.split("/")[1]!==base)return;
    if(document.hidden||window.autohomeEditing||document.querySelector("dialog[open]")||
      /[?&]edit(?:[=&]|$)/.test(window.location.search)||window.location.pathname.endsWith("/discovery")){
      timer=setTimeout(refresh,10000);return;
    }
    const key="autohome:last:"+base;
    try{
      if(Date.now()-Number(sessionStorage.getItem(key))<60000){timer=setTimeout(refresh,60000);return;}
      sessionStorage.setItem(key,String(Date.now()));
    }catch{}
    window.location.reload();
  };
  const changed=event=>{
    if(event?.data?.action==="update"&&event.data.changes&&
      Object.keys(event.data.changes).every(k=>["modified_at","last_seen","sw_version","hw_version"].includes(k)))return;
    clearTimeout(timer);
    timer=setTimeout(refresh,4500);
  };
  watcher={conn,base,stop(){stopped=true;clearTimeout(timer);off.forEach(fn=>fn());watcher=null;}};
  for(const name of ["entity","device","area","floor","label"]){
    Promise.resolve(conn.subscribeEvents(changed,name+"_registry_updated")).then(fn=>{
      if(stopped)fn();else off.push(fn);
    }).catch(()=>{ /* Restricted users can always reload manually. */ });
  }
}
function element(parent,tag,text){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  parent.append(el);
  return el;
}
class Panel extends HTMLElement {
  constructor(){super();this.attachShadow({mode:"open"});}
  getGridOptions(){return {columns:12,rows:"auto"};}
  getCardSize(){return 4;}
  init(c){
    this.config=c;this.t=k=>translate(c.lang,k);
    this.shadowRoot.replaceChildren();
    element(this.shadowRoot,"style",DisplayCSS);
    this.panel=element(this.shadowRoot,"ha-card");
  }
}
const DisplayCSS=':host{display:block;min-width:0}ha-card{display:block;padding:14px 16px;color:var(--primary-text-color)}label,.line,header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0;min-width:0}label,.line{border-bottom:1px solid var(--divider-color)}span,small{display:block;overflow-wrap:anywhere;min-width:0}small{color:var(--secondary-text-color);font-size:12px;margin:4px 0;line-height:1.45}button,select,input{font:inherit;color:inherit;background:var(--secondary-background-color);border:1px solid var(--divider-color);border-radius:10px;padding:9px;min-height:40px;box-sizing:border-box}option{color:var(--primary-text-color);background:var(--card-background-color)}input{width:100%;margin-bottom:6px}select{max-width:48%}button,select,summary{cursor:pointer}button:first-child{background:var(--primary-color);color:var(--text-primary-color,white)}b{white-space:nowrap;font-variant-numeric:tabular-nums}summary{padding:10px 0;color:var(--primary-color)}details{overflow-wrap:anywhere}.items{max-height:52vh;overflow:auto}';
class Discovery extends Panel {
  disconnectedCallback(){if(window.autohomeEditing===this)window.autohomeEditing=null;}
  setConfig(c){
    this.init(c);
    const box=this.panel,t=this.t,prefs=readPrefs(c.key),assign={...prefs.assign};
    const select=(parent,title,options,value,change,sub)=>{
      const row=element(parent,"label");
      const name=element(row,"span",title);
      if(sub)element(name,"small",sub);
      const input=element(row,"select");
      for(const [id,text] of options)element(input,"option",t(text)).value=id;
      input.value=value||"";
      input.onchange=()=>{window.autohomeEditing=this;change(input.value);};
      return input;
    };
    select(box,t("Language"),[["","Automatic"],["en","English"],["de","Deutsch"],["ro","Română"],["fr","Français"],["es","Español"]],prefs.language,v=>prefs.language=v);
    select(box,t("Grid direction"),[["","Automatic"],["import","Positive import"],["export","Positive export"]],prefs.grid_direction,v=>prefs.grid_direction=v);
    const preferred=element(box,"details");
    element(preferred,"summary",t("Preferred readings"));
    const prefer={...prefs.prefer};
    for(const [role,title,ids] of c.pickers){
      const allowed=new Set(ids);
      const opts=c.rows.filter(r=>allowed.has(r.id)).map(r=>[r.id,r.name+" · "+r.id]);
      if(opts.length)select(preferred,t(title),[["","Automatic"],...opts],prefer[role],v=>{
        if(v)prefer[role]=v;else delete prefer[role];
      });
    }
    const bar=element(box,"header");
    const save=element(bar,"button",t("Save"));
    const reset=element(bar,"button",t("Reset"));
    const note=element(box,"small",t("This browser only"));
    const commit=value=>{
      try{
        if(value)window.localStorage.setItem(c.key,JSON.stringify(value));
        else window.localStorage.removeItem(c.key);
        window.autohomeEditing=null;
        window.location.reload();
      }catch{note.textContent="Browser storage unavailable";}
    };
    save.onclick=()=>commit({...prefs,assign,prefer});
    reset.onclick=()=>{if(window.confirm(t("Reset")+"?"))commit(null);};
    const search=element(box,"input");search.type="search";search.placeholder=t("Search")+" · "+c.rows.length;
    search.setAttribute("aria-label",t("Search"));
    const filter=element(box,"select");
    for(const [v,k] of [["review","Review"],["all","Show all"],["overrides","Overrides"]])
      element(filter,"option",t(k)).value=v;
    filter.setAttribute("aria-label",t("Review"));
    if(!c.rows.some(r=>r.review))filter.value="all";
    const summary=element(box,"small");
    const results=element(box,"div");results.className="items";
    let count=40;
    const draw=()=>{
      const q=search.value.toLowerCase().trim();
      const matches=c.rows.filter(r=>q?(r.name+" "+r.id+" "+r.room).toLowerCase().includes(q):
        filter.value==="review"?r.review:filter.value==="all"||assign[r.id]);
      summary.textContent=Math.min(count,matches.length)+" / "+matches.length;
      results.replaceChildren();
      for(const r of matches.slice(0,count)){
        select(results,r.name,r.options.map(k=>[k,k?(sourceNames[k]||k):(t("Automatic")+" · "+t(r.auto))]),
          assign[r.id],v=>{if(v)assign[r.id]=v;else delete assign[r.id];},r.room+" · "+r.id);
      }
      if(matches.length>count)element(results,"button","+ 40").onclick=()=>{count+=40;draw();};
    };
    search.oninput=filter.onchange=()=>{count=40;results.scrollTop=0;draw();};
    draw();
  }
}
class Totals extends Panel {
  setConfig(c){
    this.init(c);this.ids=Object.values(c.plan).flatMap(rows=>array(rows).map(r=>r.id));
    this.last=null;this.render();
  }
  set hass(h){this.h=h;this.render();}
  render(){
    if(!this.h||!this.ids)return;
    const states=this.h.states;
    if(this.last&&this.ids.every(id=>this.last[id]===states[id]))return;
    this.last=states;
    const values=energyValues(this.config.plan,states);
    this.panel.replaceChildren();
    for(const [key,n] of Object.entries(values)){
      const line=element(this.panel,"div");line.className="line";
      element(line,"span",this.t(key));
      const suffix=key==="Battery"?"%":key==="Stored"?"kWh":"W";
      element(line,"b",n.toLocaleString(this.config.lang,{maximumFractionDigits:suffix==="W"?0:2})+" "+suffix);
    }
    if(!Object.keys(values).length)element(this.panel,"small",this.t("No matching readings"));
    if(this.ids.some(id=>!Number.isFinite(Number(states[id]?.state))))element(this.panel,"small",this.t("readings missing"));
  }
}
for(const [name,ctor] of [["autohome-discovery",Discovery],["autohome-totals",Totals]])
  if(!customElements.get(name))customElements.define(name,ctor);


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
    const override=config.assign?.[id];
    const signal = normalize(key+" "+name);
    const words = normalize([key,name,device.manufacturer,device.model,reg.platform,reg.translation_key,
      device.name_by_user || device.name].filter(Boolean).join(" "));
    const e = {id,domain,attrs,name,words,signal,override,platform:reg.platform,kind:attrs.device_class||reg.device_class||reg.original_device_class,labels,areaId:area?areaId:undefined,
      reporting:!["unknown","unavailable"].includes(state.state),
      room:area?.name || "Unassigned",floor:hass.floors?.[area?.floor_id]?.name || "",
      deviceId:reg.device_id,deviceName:device.name_by_user || device.name,
      diagnostic:reg.entity_category === "diagnostic", group:Array.isArray(attrs.entity_id)};
    e.car = id===config.prefer?.car || labels.includes("autohome_car") || labels.includes("sem_ev") || vehicle.test(words) ||
      /^(ocpp|easee|goecharger|kia_uvo|volkswagen_we_connect_id|tesla_fleet|tesla_ble|evcc|wallbox|renault|volvooncall|bmw_connected_drive)$/.test(reg.platform);
    if(/^(ev )?charger\s*\(id:/i.test(e.deviceName||""))e.car=true;
    e.storage = !e.car && (id===config.prefer?.battery || energyDevice.test(words) || labels.includes("autohome_energy") ||
      /\b(batteries|battery soc|battery state of charge|battery capacity kwh)\b/.test(words));
    e.priority = labels.includes("autohome_primary") || labels.includes("sem_primary");
    e.accessory = domain==="light" && (labels.includes("autohome_outlet") ||
      /\b(usb switch|usb port|usb outlet|usb socket|usb charger|switch usb)\b/.test(signal));
    if(override==="car")e.car=true;
    if(energyRoles.includes(override))e.car=false;
    if(!e.labels.includes("autohome_energy")&&id!==config.prefer?.battery&&
      (reg.platform==="mobile_app"||/\b(phone|tablet|watch|mobile|laptop|headset|earbuds|remote control)\b/.test(words)))e.storage=false;
    if(override==="soc")e.storage=true;
    if(override==="primary")e.priority=true;
    if(override==="outlet"){e.accessory=true;e.car=false;}
    if(override==="solar"||override==="grid")e.labels=[...labels,"autohome_"+override];
    result.push(e);
  }
  // A generic percentage belongs to storage only with evidence from the same device.
  const banks=new Set(result.filter(e=>e.deviceId&&!e.car&&kwh[unit(e)]&&
    /\bbattery capacity\b/.test(e.signal)).map(e=>e.deviceId));
  for(const e of result)if(banks.has(e.deviceId)&&unit(e)==="%"&&!e.car&&
    /\b(battery percentage|soc|state of capacity)\b/.test(e.signal))e.storage=true;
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
      mode==="devices"?n+" "+translate(this.config.lang,"devices with missing readings"):title+" · "+n;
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
    if(!this.items.length)fragment.append(document.createTextNode(translate(this.config.lang,"No matching readings")));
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
  const base=(config.dashboard_path || window.location?.pathname.split("/")[1] || "autohome").replace(/^\/+|\/+$/g,"");
  const key=hass.user?.id?preferenceKey(hass,base):null;
  const prefs=key?readPrefs(key):{};
  const locale=String(prefs.language||config.language||hass.language||"en").split("-")[0].toLowerCase();
  const lang=Object.hasOwn(dictionaries,locale)?locale:"en";
  const t=k=>translate(lang,k);
  config={...config,prefer:{...config.prefer,...prefs.prefer},assign:{...config.assign,...prefs.assign},grid_direction:prefs.grid_direction||config.grid_direction};
  const visible=inventory(config,hass);
  const all=visible.filter(e=>e.override!=="hide");
  const plan=planEnergy(all,config);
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
  const solar=power.filter(e=>!e.car && (!e.override||["primary","solar"].includes(e.override)) && e.id!==config.prefer?.grid && (e.id===config.prefer?.solar ||
    e.labels.includes("autohome_solar") || e.labels.includes("sem_solar") ||
    (/\b(solar|pv|photovoltaic|inverter (local )?input|power production)\b/.test(e.signal) &&
    !/\b(grid|battery|meter|to house|to home|to load)\b/.test(e.signal))));
  const grid=power.filter(e=>!e.car && (!e.override||["primary","grid"].includes(e.override)) && (/\b(grid|mains|net power|power meter (local )?active power)\b/.test(e.signal) ||
    e.id===config.prefer?.grid || e.labels.includes("autohome_grid") || e.labels.includes("sem_grid")));
  const storage=all.filter(e=>sensor(e) && (e.override==="soc" || (e.storage && !e.diagnostic &&
    (e.kind==="battery" || match(e,/\b(soc|state of charge|state of capacity|battery percentage)\b/)))));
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
  const stateOfCharge=get("battery",storage.filter(e=>!storage.some(x=>x.override==="soc")||e.override==="soc"),e=>match(e,/\b(home|house|total) battery\b/)?5:0);
  const roof=get("solar",solar.filter(e=>!solar.some(x=>x.override==="solar")||e.override==="solar"),e=>/\b(pv|solar|inverter)\b/.test(e.signal)?3:0);
  const meter=get("grid",grid.filter(e=>!solar.includes(e)&&(!grid.some(x=>x.override==="grid")||e.override==="grid")),e=>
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
    [stateOfCharge,plan.soc?.length>1?label(stateOfCharge):"Battery"],[roof,plan.solar?.length>1?label(roof):"Solar"],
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
  const batteryPower=get("battery_power",power.filter(e=>!e.car && e.override!=="skip" && (
    ["netIn","netOut","discharge"].includes(e.override) || e.id===config.prefer?.battery_power ||
    (!e.override && /\b(?:house|home|total) batter(?:y|ies) (?:output |discharge |net )?power\b/.test(e.signal))
  )),e=>e.override?50:0);
  const selectedIds=Object.values(plan).flatMap(rows=>array(rows).map(r=>r.id));
  const sources=all.filter(e=>selectedIds.includes(e.id));
  const live={type:"custom:autohome-totals",plan,lang,grid_options:{columns:12,rows:"auto"}};
  const mixed=plan.solar?.length>1 || plan.soc?.length>1;
  if(mixed&&headline)headline.cards.push(live);
  const mainPower=distinct([meter,roof,batteryPower,charger,...sources.filter(e=>power.includes(e)&&(!batteryPower||[...array(plan.solar),...array(plan.load),...array(plan.import),...array(plan.export)].some(r=>r.id===e.id))),...power.filter(e=>e.priority)].filter(Boolean));
  const packs=group(storage,e=>e.deviceId||e.id).map(g=>get("battery",g,e=>/\bextra\b/.test(e.signal)?-5:/\bhost\b/.test(e.signal)?0:4));
  const totals=distinct([stateOfCharge,...packs.sort((a,b)=>compare(label(a),label(b)))].filter(Boolean));
  const packTiles=totals.slice(0,8).map(e=>tile(e,e===stateOfCharge&&storage.length>1&&aggregateName.test(e.signal)?"House battery":label(e).replace(/ Battery (\d+)/i," $1"),
    {icon:"mdi:home-battery",features:[{type:"trend-graph",hours_to_show:24}]}));
  const namePower=e=>e===batteryPower?(/\b(output|discharge)\b/.test(e.signal)?"Battery out":"Battery power"):e===meter?"Grid":e===roof?(plan.solar?.length>1?label(e):"Solar"):e===charger?"Wallbox":label(e);
  add("energy",[
    section("Energy now","transmission-tower",[...mainPower.slice(0,6).map(e=>tile(e,namePower(e))),
      history("Power · 24 h",mainPower,namePower)]),
    section("Batteries","home-battery",[...packTiles,fold("Other battery readings",storage.filter(e=>!totals.slice(0,8).includes(e)))],totals.length>2?2:1),
    section("Meters","meter-electric-outline",[
      ...(selectedIds.length?[{type:"heading",heading:"Live totals",icon:"mdi:calculator",heading_style:"subtitle"},live]:[]),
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
  const domestic=all.filter(e=>oneOf(e.domain,"sensor binary_sensor switch media_player fan cover vacuum valve lawn_mower")&&utility(e));
  const icons={"Media":"speaker","Cleaning":"robot-vacuum","Shades":"blinds","Garden":"sprout","Printers":"printer",
    "Network":"lan","Water & gas":"water","Appliances":"washing-machine","Air purifiers":"air-purifier"};
  add("household",group(ordered(domestic),utility).map(g=>{
    const title=utility(g[0]);
    const items=cards(g,6);
    for(const card of items)if(card.type==="tile"){
      card.name=card.name.replace(/[_ ]S\/N[: ].*$/i,"").trim()||card.name;
      if(card.name.length>13||g.length===1)card.grid_options.columns=12;
    }
    return section(title,icons[title],items);
  }));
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
  if(key && config.discovery!==false){
    const used=new Map();
    for(const view of result.views){
      for(const section of view.sections)for(const card of section.cards){
        for(const row of [card,...array(card.cards),...array(card.entities)]){
          if(row.entity&&!used.has(row.entity)&&view.path!=="maintenance")used.set(row.entity,view.title);
        }
      }
    }
    const reviewed=new Set();
    const rows=visible.map(e=>{
      const role=sourceRole({...e,override:null});
      const auto=sourceNames[role]||utility(e)||used.get(e.id)||e.domain;
      const needsRole=power.includes(e)&&!e.car&&!component.test(e.signal)&&
        !selectedIds.includes(e.id)&&!mainPower.includes(e)&&
        (role||e.storage||e.labels.includes("autohome_grid")||e.labels.includes("autohome_solar"));
      const unplaced=!used.has(e.id)&&!e.diagnostic&&oneOf(e.domain,"switch fan vacuum media_player valve lawn_mower cover light climate lock");
      const identity=e.deviceId||e.id;
      const review=!!(!e.override&&e.reporting&&(needsRole||unplaced)&&!reviewed.has(identity));
      if(review)reviewed.add(identity);
      return {id:e.id,name:e.name,room:e.room,auto,options:choices(e),
        review};
    });
    const selections=[["Solar",roof],["Grid",meter],["Battery",stateOfCharge],["Battery power",batteryPower],
      ["Wallbox",charger],["Car",vehicleBattery],["Indoor",indoor("temperature")],["Humidity",indoor("humidity")],["Weather",weather]];
    const short=e=>label(e).replace(/\s*\(local\)/ig,"").replace(/\b(total|battery) (input|output) power\b/i,"$2").replace(/charge\/discharge power/i,"").trim();
    const selected=selections.filter(([,e])=>e).map(([name,e])=>tile(e,t(name)+" · "+short(e),{grid_options:{columns:12,rows:"auto"}}));
    const details=Object.entries(plan).flatMap(([name,entries])=>array(entries).map(r=>{
      const e=sources.find(x=>x.id===r.id);
      return tile(e,t(sourceNames[name])+" · "+short(e),{grid_options:{columns:12,rows:"auto"}});
    }));
    const pickers=[["temperature","Indoor",rooms.filter(e=>e.kind==="temperature")],
      ["humidity","Humidity",rooms.filter(e=>e.kind==="humidity")],
      ["weather","Weather",domain("weather")],["battery","Battery",storage],
      ["solar","Solar",power],["grid","Grid",power],["battery_power","Battery power",power],
      ["charger","Wallbox",ev.filter(e=>power.includes(e))],["car","Car",ev.filter(e=>e.kind==="battery")]]
      .map(([k,title,list])=>[k,title,list.map(e=>e.id)]);
    add("discovery",[
      section("Discovery","compass-outline",[{type:"custom:autohome-discovery",key,rows,lang,pickers,grid_options:{columns:"full",rows:"auto"}}],2),
      section("Overview","home",selected),section("Sources","calculator",details)
    ]);
  }
  observeRegistry(hass,base,config.auto_refresh!==false);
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
  if(lang!=="en"){
    function localize(c){
      for(const field of ["heading","title","name"])if(c[field]&&c[field]!==hass.states?.[c.entity]?.attributes?.friendly_name)c[field]=t(c[field]);
      if(c.type==="custom:autohome-list")c.lang=lang;
      for(const child of [...array(c.cards),...array(c.sections),...array(c.entities)])localize(child);
    }
    result.views.forEach(localize);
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
