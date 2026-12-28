# HSEM Energy Clock Card

See when your battery will charge, hold or discharge over the next two calendar days. The white marker shows the current time. Tap a future segment to see the expected battery level at the end of that interval, the planned mode and the import price. Use **−** and **+** to move one interval at a time, or **Now** to return to live readings.

![Energy Clock with an example schedule](preview.svg)

This independent, read-only Home Assistant dashboard card uses [HSEM](https://github.com/woopstar/hsem). It sends no commands to your battery and makes no external requests. The preview uses fictional data.

## Install

<!-- HACS: start -->
1. Set up HSEM and check that your working mode sensor exposes `hourly_recommendations` for today and tomorrow. The card expects a two-day schedule starting at local midnight and import prices in EUR/kWh.
2. [Open in Marketplace or HACS](https://my.home-assistant.io/redirect/hacs_repository/?owner=CharlyMikeGolf&repository=hsem-energy-clock-card&category=plugin). Alternatively, open **Settings → Marketplace → Add from link** and paste `https://github.com/CharlyMikeGolf/hsem-energy-clock-card`. Select **Dashboard** if prompted. Adding a custom repository requires an administrator and a GitHub connection.
3. Download the card, reload Home Assistant in your browser or reopen the Companion app, then edit your dashboard and choose **Add card → Manual**.

For manual installation, copy [the JavaScript file](dist/hsem-energy-clock-card.js) to `config/www/hsem-energy-clock-card.js`, register `/local/hsem-energy-clock-card.js` as a JavaScript module in Dashboard Resources, then reload. Use only one installation method.
<!-- HACS: end -->

## Configure

Paste this YAML and replace the example entity IDs with yours. You can find them under **Developer Tools → States**.

```yaml
type: custom:hsem-energy-clock-card
entity: sensor.hsem_workingmode_sensor
soc_entity: sensor.batteries_state_of_capacity
battery_entity: sensor.batteries_charge_discharge_power
solar_entity: sensor.inverter_input_power
grid_entity: sensor.p1_meter_power
invert_grid: false
invert_battery: false
```

The example shows the defaults. The four live readings are optional. Missing values appear as a dash. Use percent for the state of charge (SOC) and W or kW for power. Positive grid power means import and positive battery power means charging. Set the corresponding inversion option to `true` if your meter uses the opposite sign.

The right half shows today and the left half shows tomorrow on a standard 48-hour schedule. Grey means elapsed time. The ring scales to the supplied time range, so hour ticks can shift on daylight-saving weekends. HSEM supplies the forecast and price for each interval.

If the plan is empty, check the configured HSEM entity and its `hourly_recommendations` attribute. Entries need ISO timestamps in `start` and `end`, plus `recommendation`. Forecasts use `estimated_battery_soc_pct` and `import_price`.

## Development

The file in `dist/` is the complete card. No build step is required. Run `node tests/card.cjs` to check the main interactions.

[MIT license](LICENSE)
