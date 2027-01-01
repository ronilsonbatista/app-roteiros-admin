import api from '@/lib/axios';
import {
  CatalogDestination,
  CatalogSnapshot,
  findCatalogDestination,
  normalizeCatalogSnapshot,
  toCatalogDestinationWritePayload,
} from '@/lib/blog-destination';

export type { CatalogDestination, CatalogSnapshot } from '@/lib/blog-destination';

export async function listCatalogDestinations(): Promise<CatalogSnapshot> {
  const res = await api.get('/admin/blog/destinations');
  return normalizeCatalogSnapshot(res.data);
}

export async function getCatalogDestination(id: string): Promise<CatalogDestination> {
  const snapshot = await listCatalogDestinations();
  return findCatalogDestination(snapshot.destinations, id);
}

export async function upsertCatalogDestination(form: CatalogDestination) {
  const payload = toCatalogDestinationWritePayload(form);
  const res = await api.put(`/admin/blog/destinations/${encodeURIComponent(payload.id)}`, payload);
  return res.data;
}
