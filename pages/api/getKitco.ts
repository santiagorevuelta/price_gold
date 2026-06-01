import type { NextApiRequest, NextApiResponse } from 'next';

let cache: { bid: number; ts: number } | null = null;
const TTL = 60_000;

const BASE = process.env.GOLD_API_BASE || 'https://gold-data-api.fly.dev';
const API_KEY = process.env.GOLD_API_KEY || '';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }
    try {
        if (cache && Date.now() - cache.ts < TTL) {
            res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
            return res.status(200).json({ bid: cache.bid });
        }

        const response = await fetch(`${BASE}/api/gold`, {
            headers: { 'x-api-key': API_KEY },
            signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        const bid: number = data.goldUsdOz;

        cache = { bid, ts: Date.now() };
        res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
        return res.status(200).json({ bid });

    } catch (error) {
        console.error('Error fetching Kitco (via gold-data-api):', error);
        if (cache) {
            res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60, stale-while-revalidate=300');
            return res.status(200).json({ bid: cache.bid });
        }
        return res.status(503).json({ error: 'Service temporarily unavailable' });
    }
}
