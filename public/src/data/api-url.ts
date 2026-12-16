const productionApiUrl = "https://server.anikacranes.com";

export function getApiUrl(): string {
  const configuredApiUrl = process.env.ANIKA_API_URL;
  const apiUrl = configuredApiUrl ?? (process.env.NODE_ENV === "production" ? productionApiUrl : "http://localhost:4000");
  return apiUrl.replace(/\/$/, "");
}
