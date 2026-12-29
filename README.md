# Autohome

A Home Assistant dashboard that automatically organizes your devices by room and function. One JavaScript module generates native Sections views, compact tiles, room lights, alerts, and history graphs. It uses your existing theme. No backend integration, token, external service, template helper, additional frontend plugin, or JavaScript build step is required.

## Try it locally

1. Use a recent Home Assistant frontend with dashboard strategies, Sections, tile cards and area controls. Copy `dist/autohome.js` into `/config/www/autohome.js`. If you create the www directory for the first time, restart Home Assistant.
2. With advanced mode enabled, open **Settings → Dashboards → ⋮ → Resources**. Add `/local/autohome.js?v=2.0.1` as a JavaScript module. If resources are managed in YAML, register that URL with type `module` in your existing Lovelace resource list instead.
3. Refresh the browser. Under **Settings → Dashboards → Add dashboard**, choose **Autohome** under community dashboards when available. Choose a new URL such as `autohome`. Leave your current default alone.
4. If the picker is unavailable, create a **new empty dashboard**, open its raw configuration editor and replace the entire contents of that new dashboard with the following code. Save and reload.

```yaml
strategy:
  type: custom:autohome
```

Use a dedicated dashboard. Do not paste the strategy into a card or replace another dashboard. To undo, remove just the new dashboard and its resource if no other dashboard uses it.

## Install from Marketplace or HACS

In Home Assistant Marketplace or HACS, open Custom repositories and, add `https://github.com/silviuk/autohome` as a Dashboard (plugin), download Autohome and reload. Check Resources for `/hacsfiles/autohome/autohome.js` in module mode if it did not appear automatically. Use steps 3–4 above. Load only one copy of the module. Remove a manual resource entry before switching to HACS.

## What appears

| View | Content |
| --- | --- |
| Overview | Detector and equipment warnings, unlocked badges, selected weather, indoor air, power, vehicle, comfort and up to eight room shortcuts |
| Alarms | Active alarms, missing detector readings, smoke, gas, moisture and device faults |
| Energy | Storage, solar, grid, other power readings, energy meters and recent history when applicable |
| Car | Vehicle and charger telemetry grouped by device, with power history when available |
| Climate | Thermostats, fans, water heaters, weather and room readings by floor and area |
| Lights | Room lights, brightness sliders where supported, outlets and recognized USB outputs |
| Security | Locks, openings, covers, cameras, detectors, presence and motion |
| Maintenance | Unavailable entities, unknown key states, faults, battery thresholds, vacuums and updates |

| Household | Media, cleaning, shades, water and gas, garden equipment, air purifiers, appliances, printers and network devices when detected |
| Discovery | Source review, preferred readings, search and corrections for the current browser |

Overview always exists. Other tabs appear only when relevant entities are found. Entity states and conditional cards update live. When Home Assistant permits registry events, changes to devices, entities, areas, floors or labels trigger a debounced page reload on this dashboard. The refresh waits while Discovery is open or the page is hidden. Reload manually if events are unavailable or the integration only changes state metadata. A removed detector disappears on rebuild. An unavailable registered detector can still warn. The dashboard cannot establish that devices are safe or replace independent alarms.

Room shortcuts on Overview use two equal columns, including rooms with several lights. Detail tabs pair short tiles within each group. Long labels, dropdowns, graphs and expandable lists get extra space. The same energy readings use matching icons across tabs. Lights, locks and door contacts keep their native state icons.

### Day-to-day setup

Assign devices to areas and areas to floors. An entity area overrides the device area. Unassigned devices still appear in applicable detail views. Hidden, disabled and configuration entities are skipped. The strategy reads the registries and states supplied to the current browser. No administrative API calls are required.

## Discovery in 2.0

Open **Discovery** to inspect Overview and the calculation sources. **Review** shows one candidate per device for unplaced controls and possible extra meters. Search by entity ID, room or name across the visible inventory. Under **Preferred readings**, choose the main weather, room, vehicle and energy readings. Use the per-entity dropdowns for categories and energy roles. **Save** reloads this dashboard. **Automatic** clears an individual choice. **Reset** clears this user's choices for the dashboard in this browser.

Choices stay in local browser storage, separately for each Home Assistant account and dashboard path. For shared settings, use Home Assistant labels or the strategy options below. The editor cannot change device settings or grant access to entities. Hide only readings you have checked. Hiding an alarm removes its dashboard warnings too.

The interface follows the Home Assistant language for core labels in English, German, Romanian, French and Spanish. Names supplied by integrations are preserved. Some explanatory text and specialized labels remain in English. Discovery combines entity metadata, device information, areas and common terms in these languages. Use manual assignments for unfamiliar terms.

### Energy calculations

**Live totals** uses the states visible to this client. It normalizes W, kW and MW, and Wh, kWh and MWh. Review sources after installation, especially if several integrations report the same hardware. The strategy prefers house totals and avoids common phase, pack, limit, channel and mirror readings. It generally selects one reading per device per role. Two integrations with distinct device IDs can still describe the same physical meter. Use **Exclude from totals** to remove a duplicate.

- Assign **Solar** to independent inverter production meters. A detected site total takes precedence.
- Choose **Grid direction** for a signed meter if its positive direction is unknown. Alternatively assign separate **Grid import** and **Grid export** meters. Positive import means power taken from the utility.
- **Battery + charge** means a signed reading where positive power charges the battery. **Battery + discharge** means the opposite. For separate positive power readings use **Battery in** and **Battery out**. Paired DC input and output on the same bank use their difference, so pass-through power is not counted twice. DC-derived values are estimates and may include conversion losses.
- For weighted charge, pair each bank's percentage and full energy capacity on the same device. Stored kWh is the sum of capacity times charge fraction. A dedicated stored-energy sensor takes precedence.
- A house consumption meter takes precedence. Otherwise load uses solar plus import and discharge minus export and charge when the required terms are available. Missing inputs suppress dependent calculations. Historical graphs use actual recorded entities. Client calculations do not create new recorder history or backend sensors.

Optional shared settings under `strategy` include `language: de`, `grid_direction: import` or `export`, `auto_refresh: false`, and `discovery: false`. Use `assign` to map entity IDs to roles such as `solar`, `grid`, `load`, `charge`, `discharge`, `netIn`, `netOut`, `input`, `output`, `stored`, `capacity`, `soc`, `skip`, `primary`, `car`, `outlet` or `hide`. These settings are optional.


## Navigation and door contacts

On Overview, tap a tile icon to open its matching view. Battery, Solar and Grid open Energy. Car and Wallbox open Car. Door and garage icons open Security. Room lights open Lights, where individual light icons toggle the lights. Tap the reading for entity details. Battery trends appear on Energy. Tap a battery reading for its native details and history. Tap a 24-hour history chart to enlarge it on supported frontends. Close it with × or Escape. Device icons on detail pages open device settings for administrators when available.

The strategy detects the dashboard URL. Set `dashboard_path` to the dashboard slug if you use a custom path. Configure a mechanical lock and its physical contact under the strategy as shown below.

```yaml
strategy:
  type: custom:autohome
  doors:
    lock.entry:
      name: Entry door
      contact: binary_sensor.entry_contact
      warn_unlocked: false
```

The contact tile shows the physical door state and highlights an open door. The lock stays available in Security. Unlocked warnings default to enabled for each lock. Jammed locks always show a warning.

Dimmable lights get sliders. For several lights in a room, Overview can show a native area control. This operates multiple lights. Review the membership of existing light groups, which may include additional devices. Set `area_controls: false` for single-light shortcuts instead. Locks, garage doors and switches open details. Camera previews are off by default. Display filters do not change Home Assistant permissions.

### Fine-tune discovery without editing code

The strategy uses domains, device classes, units, areas, device information and common English naming patterns. Names can be ambiguous, especially for chargers, temperature sensors and power meters. Use labels in Home Assistant for devices with nonstandard or translated names. Apply these label IDs to individual entities for the narrowest effect. Device labels apply to every eligible child.

| Label ID | Effect |
| --- | --- |
| `autohome_primary` | Prioritize a matching reading or room light |
| `autohome_hide` | Omit from generated tiles and lists |
| `autohome_car` | Identify a vehicle or charger |
| `autohome_energy` | Identify home storage battery readings |
| `autohome_solar` | Identify a solar power reading |
| `autohome_grid` | Identify a grid power reading |
| `autohome_outlet` | Treat a switch or light as an outlet |

Energy automatically includes a house battery output power sensor when available. Set `prefer.battery_power` to the entity ID of your combined power sensor to override discovery. The graph uses the recorded total directly, so individual packs and inverter mirrors are not added a second time. An output-only sensor shows discharge, while a signed net sensor also shows charging.

Prefer real power sensors in W or kW for Solar and Grid. Energy readings are shown individually to avoid adding overlapping meters. No import/export sign convention or total production is assumed. The optional label aliases `sem_primary`, `sem_ev`, `sem_solar` and `sem_grid` are also recognized.

### Optional configuration

See [customized.yaml](examples/customized.yaml). Everything except the strategy type may be omitted. Use entity IDs, area IDs and label IDs, not display names. Explicit preferred entities must match their role and remain visible. Missing choices fall back to discovery. `favorites` adds eligible tiles to Overview. `hide_views` uses lowercase view paths and leaves Overview intact. The battery threshold defaults to 30 percent. Set `camera_previews: true` only if you want camera images on Security.

### Troubleshooting

- **Unknown strategy** — Check that the module URL opens as JavaScript, check for duplicate resources and refresh the browser cache. Bump the query version when replacing a local file.
- **Missing room** — Check the area assignment and hidden or diagnostic status. Only rooms with recognized entities appear. Some older frontends expose less registry metadata.
- **Unexpected sensor** — Label the preferred candidate or use the example's `prefer` options. Use `exclude` to remove individual entities.
- **Long lists** — Apply exclusions, hide unused tabs or label nonessential devices. Select a summary to expand its readings. Long lists scroll within the card. Selecting a row opens entity details.

## Development and distribution

Run `node --test test/strategy.test.mjs` with Node.js 22+ from the repository root. Tests use synthetic installations and a simulated browser registry. One optional test reads a compatible, privately held inventory from the path in `AUTOHOME_AUDIT`. No household inventory is packaged. These tests do not render Home Assistant's frontend.

[Home Assistant dashboard strategies](https://contributors.home-assistant.io/frontend/custom-ui/strategy/) · [HACS plugin layout](https://www.hacs.xyz/docs/publish/plugin/)
