# Autohome

A Home Assistant dashboard that automatically organizes your devices by room and function. One JavaScript module generates native Sections views, compact tiles, room lights, alerts, and history graphs. It uses your existing theme. No backend integration, token, external service, template helper, additional frontend plugin, or JavaScript build step is required.

## Try it locally

1. Use a recent Home Assistant frontend with dashboard strategies, Sections, tile cards and area controls. Copy `dist/autohome.js` into `/config/www/autohome.js`. If you create the www directory for the first time, restart Home Assistant.
2. With advanced mode enabled, open **Settings → Dashboards → ⋮ → Resources**. Add `/local/autohome.js?v=1.2.3` as a JavaScript module. If resources are managed in YAML, register that URL with type `module` in your existing Lovelace resource list instead.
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

Overview always exists. Other tabs appear only when relevant entities are found. Entity states and conditional cards update live. **Reload the dashboard after adding, removing, moving, renaming or labelling devices** so the strategy rebuilds the layout. There is no background job. A removed detector disappears on rebuild. An unavailable registered detector can still warn. The dashboard cannot establish that devices are safe or replace independent alarms.

Room shortcuts on Overview use two equal columns, including rooms with several lights. Detail tabs pair short tiles within each group. Long labels, dropdowns, graphs and expandable lists get extra space. The same energy readings use matching icons across tabs. Lights, locks and door contacts keep their native state icons.

### Day-to-day setup

Assign devices to areas and areas to floors. An entity area overrides the device area. Unassigned devices still appear in applicable detail views. Hidden, disabled and configuration entities are skipped. The strategy reads the registries and states supplied to the current browser. No administrative API calls are required.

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
