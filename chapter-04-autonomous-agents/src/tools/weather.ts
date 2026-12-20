// src/tools/weather.ts: uses the free Open-Meteo API (no key)
import * as z from 'zod/v4';
import type { Tool } from '../tools.js';

const Args = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180)
});

export const weather: Tool<typeof Args> = {
  name: 'current-weather',
  description: 'Current temperature (°C) and wind (km/h) for a coordinate. If the user gives only a city name, use `geocode` first. Read-only.',
  args: Args,
  async run({ latitude, longitude }) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`;
    const signal = AbortSignal.timeout(8000);                 // timeout: never wait forever
    const r = await fetch(url, { signal });
    if (!r.ok) throw new Error(`Weather API responded HTTP ${r.status}`);
    const j: any = await r.json();
    return `Temperature ${j.current.temperature_2m} °C, wind ${j.current.wind_speed_10m} km/h.`;
  }
};
