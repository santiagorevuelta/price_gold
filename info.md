# Project Brief: BullionDesk Financial Dashboard

## Project Overview
BullionDesk is an institutional-grade financial monitoring platform designed to transform dense, raw market data into a high-clarity, actionable dashboard. The project focuses on real-time bullion (Gold) pricing, currency exchange rates, and complex liquidity projections.

## Problem Statement
The original data source was visually fatiguing, lacked clear hierarchy, and made it difficult for users to distinguish between critical market updates and secondary projection data. The objective is to create a professional interface that reduces cognitive load and supports rapid decision-making.

## Design Vision & Identity
- **Brand Name:** BullionDesk
- **Design System:** *Deep Liquidity System*
- **Visual Aesthetic:** Professional, institutional, and focused.
- **Theme:** High-contrast Dark Mode (Deep Navy/Slate) to reduce eye strain during prolonged monitoring.
- **Key Colors:**
    - Primary: Golden accents for gold-related metrics.
    - Secondary: Crisp whites and grises for secondary data.
    - Status: Semantic greens and ambers for performance factors.

## Core Features
1.  **Metric Hero Cards:** Top-level visibility for critical KPIs:
    - Gold Spot Price (USD/OZ)
    - Dollar Exchange Rate (USD)
    - Consolidated Real Price
2.  **Market Quotations Feed:** Real-time table showing pricing from various entities (Kitco, Banco de Bogotá, etc.) with volume and timestamp tracking.
3.  **Account Liquidity Management:** A dedicated module for tracking account balances, cash on hand, and calculating projected net estimates.
4.  **Tiered Closing Projections:** A structured data grid for "Proyección de Cierre Escalonada," providing detailed breakdowns of account nets, cash nets, and performance factors.

## Technical Constraints
- **Layout:** Responsive Desktop-first design.
- **Composition:** Focused content-first layout (Side/Top navigation removed per user preference to maximize data real estate).
- **Interactivity:** Real-time data simulation and projection recalculation triggers.

## Success Metrics
- **Visual Clarity:** Immediate identification of key price movements.
- **Reduced Latency in Understanding:** Users should be able to interpret complex "Factor" yields in under 2 seconds.
- **User Comfort:** Dark mode implementation that allows for multi-hour monitoring without fatigue.
