import { useEffect, useState } from "react";
import { fetchReports } from "../lib/api/metar";
import { fetchForecast } from "../lib/api/openMeteo";
import { fetchVedur } from "../lib/api/vedur";
import type { ForecastBundle, MetarBundle, VedurReport } from "../types";

export function useWeather(lat: number, lon: number) {
  const [bundle, setBundle] = useState<ForecastBundle | null>(null);
  const [vedur, setVedur] = useState<VedurReport | null>(null);
  const [reports, setReports] = useState<MetarBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchedAt, setFetchedAt] = useState<Date | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [token, setToken] = useState(0);

  useEffect(() => {
    setBundle(null);
    setVedur(null);
    setReports(null);
    setFetchedAt(null);
  }, [lat, lon]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setProblem(null);
    Promise.all([
      fetchForecast(lat, lon, controller.signal),
      fetchVedur(lat, lon, controller.signal),
      fetchReports(lat, lon, controller.signal),
    ])
      .then(([forecast, vedurReport, metar]) => {
        if (controller.signal.aborted) return;
        setBundle(forecast);
        setVedur(vedurReport);
        setReports(metar);
        setFetchedAt(new Date());
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) return;
        setProblem("Ekki tókst að sækja veðurgögn.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [lat, lon, token]);

  return {
    bundle,
    vedur,
    reports,
    loading,
    fetchedAt,
    problem,
    reload: () => setToken((value) => value + 1),
  };
}
