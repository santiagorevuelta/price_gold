import type { NextApiRequest, NextApiResponse } from 'next';

interface UsdData {
    usd: string[];
    image: string | null;
    fecha: string | null;
    fetchedAt: string;
}

let cache: { data: UsdData; ts: number } | null = null;
const TTL = 60_000;

const BASE = process.env.GOLD_API_BASE || 'https://gold-data-api.fly.dev';
const API_KEY = process.env.GOLD_API_KEY || 'santi.dev';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }
    try {
        if (cache && Date.now() - cache.ts < TTL) {
            res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
            return res.status(200).json({ usd: cache.data.usd });
        }

        const response = await fetch(`${BASE}/api/usd`, {
            headers: { 'x-api-key': API_KEY },
            signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data: UsdData = await response.json();
        cache = { data, ts: Date.now() };
        res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
        return res.status(200).json({ usd: data.usd });

    } catch (error) {
        console.error('Error fetching USD:', error);
        if (cache) {
            res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
            return res.status(200).json({ usd: cache.data.usd });
        }
        return res.status(503).json({ error: 'Service temporarily unavailable' });
    }
}
