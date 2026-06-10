import type { NextApiRequest, NextApiResponse } from 'next';

let cache: { mid: number; ts: number } | null = null;
const TTL = 30_000;

const BASE = process.env.GOLD_API_BASE || 'https://gold-data-api.fly.dev';
const API_KEY = process.env.GOLD_API_KEY || 'santi.dev';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }
    try {
        if (cache && Date.now() - cache.ts < TTL) {
            res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=30, stale-while-revalidate=120');
            return res.status(200).json({ mid: cache.mid });
        }

        const response = await fetch(`${BASE}/api/kitco`, {
            headers: { 'x-api-key': API_KEY },
            signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        const mid: number = Number(String(data.value).replaceAll(',', ''));

        cache = { mid, ts: Date.now() };
        res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=30, stale-while-revalidate=120');
        return res.status(200).json({ mid });

    } catch (error) {
        console.error('Error fetching Kitco:', error);
        if (cache) {
            res.setHeader('Cache-Control', 'public, max-age=20, s-maxage=30, stale-while-revalidate=120');
            return res.status(200).json({ mid: cache.mid });
        }
        return res.status(503).json({ error: 'Service temporarily unavailable' });
    }
}
