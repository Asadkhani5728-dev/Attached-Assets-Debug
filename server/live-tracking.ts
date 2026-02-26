import type { Response } from "express";
import { haversineDistance } from "./platform-data";

interface LiveLocation {
  lat: number;
  lng: number;
  updatedAt: number;
}

const providerLocations = new Map<string, LiveLocation>();
const sseClients = new Map<string, Set<Response>>();

export function updateProviderLocation(providerId: string, lat: number, lng: number) {
  providerLocations.set(providerId, { lat, lng, updatedAt: Date.now() });
  const bookingClients = sseClients.get(providerId);
  if (bookingClients) {
    const data = JSON.stringify({ lat, lng, updatedAt: Date.now() });
    for (const client of Array.from(bookingClients)) {
      try {
        client.write(`data: ${data}\n\n`);
      } catch {
        bookingClients.delete(client);
      }
    }
  }
}

export function getProviderLocation(providerId: string): LiveLocation | undefined {
  return providerLocations.get(providerId);
}

export function addSSEClient(providerId: string, res: Response) {
  if (!sseClients.has(providerId)) {
    sseClients.set(providerId, new Set());
  }
  sseClients.get(providerId)!.add(res);

  res.on("close", () => {
    sseClients.get(providerId)?.delete(res);
    if (sseClients.get(providerId)?.size === 0) {
      sseClients.delete(providerId);
    }
  });
}

export function computeETA(providerLat: number, providerLng: number, customerLat: number, customerLng: number): { distanceKm: number; etaMinutes: number } {
  const distanceKm = haversineDistance(providerLat, providerLng, customerLat, customerLng);
  const avgSpeedKmH = 30;
  const etaMinutes = Math.max(1, Math.round((distanceKm / avgSpeedKmH) * 60));
  return { distanceKm, etaMinutes };
}
