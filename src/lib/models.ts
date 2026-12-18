import { angDist } from './direction';

export interface ModelWind {
  id: string;
  label: string;
  wind: number | null;
  gust: number | null;
  dir: number | null;
}

/** ECMWF, GFS and ICON disagree when speed differs by 2.5 m/s or direction by 40°. */
export function modelsDisagree(models: ModelWind[]): boolean {
  const winds = models.map((model) => model.wind).filter((value): value is number => value != null && Number.isFinite(value));
  if (winds.length >= 2 && Math.max(...winds) - Math.min(...winds) >= 2.5) return true;
  const dirs = models.map((model) => model.dir).filter((value): value is number => value != null && Number.isFinite(value));
  for (let i = 0; i < dirs.length; i += 1) {
    for (let j = i + 1; j < dirs.length; j += 1) {
      if (angDist(dirs[i], dirs[j]) >= 40) return true;
    }
  }
  return false;
}
