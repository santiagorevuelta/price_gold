import type { NextApiRequest, NextApiResponse } from 'next';

interface GoldData {
    xauPrice: string | number;
    xauCop: number;
    xagCopKg: number;
    goldUsdOz: number;
    silverUsdOz: number;
    fetchedAt: string;
    stale?: boolean;
}

let cache: { data: GoldData; ts: number } | null = null;
const TTL = 60_000;

const BASE = process.env.GOLD_API_BASE || 'https://gold-data-api.fly.dev';
const API_KEY = process.env.GOLD_API_KEY || '';

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }
    try {
        if (cache && Date.now() - cache.ts < TTL) {
            res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
            return res.status(200).json(cache.data);
        }

        const response = await fetch(`${BASE}/api/gold`, {
            headers: { 'x-api-key': API_KEY },
            signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data: GoldData = await response.json();
        cache = { data, ts: Date.now() };
        res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
        return res.status(200).json(data);

    } catch (error) {
        console.error('Error fetching Gold price:', error);
        if (cache) {
            res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
            return res.status(200).json(cache.data);
        }
        return res.status(503).json({ error: 'Service temporarily unavailable' });
    }
}

export default handler;
