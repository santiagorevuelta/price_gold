// Consulta directa al backend central desde el navegador (sin pasar por
// pages/api): menos saltos y la app sigue viva aunque el server Next esté frío.
const GOLD_API = process.env.NEXT_PUBLIC_GOLD_API_URL ?? 'https://gold-api.santirev.com';
const GOLD_API_KEY = process.env.NEXT_PUBLIC_GOLD_API_KEY ?? 'santi.dev';

const apiHeaders = { 'x-api-key': GOLD_API_KEY };

const api = {
    bancodebogota: async (signal?: AbortSignal) => {
        const result = { mid: 0 };
        try {
            const response = await fetch(`${GOLD_API}/api/usd`, { signal, headers: apiHeaders });
            if (!response.ok) return result;
            const data = await response.json();
            if (typeof data.value === 'number' && data.value > 0) {
                result.mid = data.value;
            } else if (data.usd?.[0]) {
                result.mid = Number(data.usd[0].split(':')[1].trim().replaceAll(',', '.'));
            }
            return result;
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (e) {
            return result;
        }
    },
    kitco: async (signal?: AbortSignal) => {
        const res = { mid: 0 };
        try {
            const response = await fetch(`${GOLD_API}/api/kitco`, { signal, headers: apiHeaders });
            if (!response.ok) return res;
            const result = await response.json();
            res.mid = Number(String(result.value ?? '').replaceAll(',', '')) || 0;
            return res;
        } catch (e) {
            console.error(e);
            return res;
        }
    },
    other: async (signal?: AbortSignal) => {
        const res = { mid: 0 };
        try {
            const response = await fetch(`${GOLD_API}/api/gold`, { signal, headers: apiHeaders });
            if (!response.ok) return res;
            const result = await response.json();
            // xauCop ya viene en COP/gramo desde el backend
            res.mid = Number(Number(result.xauCop ?? 0).toFixed(2));
            return res;
        } catch (e) {
            console.error(e);
            return res;
        }
    },
    config: async (app: string): Promise<{ purities?: string[]; enabled?: boolean } | null> => {
        try {
            const response = await fetch(`${GOLD_API}/api/config/${app}`);
            if (!response.ok) return null;
            return await response.json();
        } catch {
            return null;
        }
    },
}


export default api
