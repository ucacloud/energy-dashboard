/** Plain-English orientation shown at the top of each page (always available, collapsible). */
export interface PageGuide {
  looking: string;
  checks: string[];
  tryThis: string[];
}

export const PAGE_GUIDES = {
  prices: {
    looking:
      'The price of electricity at every SPP settlement location for the most recent 5-minute interval. Each row is a place on the grid. The LMP is what it costs, in $/MWh, to deliver one more megawatt-hour to that spot right now.',
    checks: [
      'Are the two hub prices normal for this time of day, or is something unusual happening?',
      'Are there price spikes or negative prices? Negative prices usually mean too much cheap (often wind) power stuck behind a transmission limit.',
      'Is one area separating from the rest? A big gap in the "vs North Hub" column usually points to congestion.',
    ],
    tryThis: [
      'Click the LMP header to sort, then look at the highest and lowest locations.',
      'Type HUB in the filter box to find the trading hubs.',
      'Open LMP Breakdown to see why the extreme prices are extreme.',
    ],
  },
  breakdown: {
    looking:
      'The same real-time prices, split into three parts. Energy is the same everywhere in SPP for a given interval. Congestion and losses are the local parts, and they explain why prices differ between locations.',
    checks: [
      'Which locations have the most congestion? The table starts sorted that way.',
      'Is congestion positive (the expensive, import-constrained side) or negative (the cheap, export-constrained side)?',
      'Is a price high because energy is expensive everywhere, or because of a local constraint?',
    ],
    tryThis: [
      'Click the top row, then the bottom row, and compare their bars.',
      'Turn on Learn mode for a plain-English explanation of the selected location.',
    ],
  },
  dart: {
    looking:
      'For one location and one day: the price the market expected the day before (Day-Ahead) against what actually happened (Real-Time), hour by hour. SPP posts the full-day Real-Time file about five days later, so the page opens on the latest day that has both.',
    checks: [
      'Where do the two lines separate, and why? Usual suspects are wind or load forecast misses and unexpected outages.',
      'Is Real-Time consistently above or below Day-Ahead? A steady bias matters to anyone buying or selling in the Day-Ahead market.',
      'Which hours have the widest spread? Morning and evening ramps are common trouble spots.',
    ],
    tryThis: [
      'Switch between SPP North Hub and SPP South Hub for the same day.',
      'Pick a few different days and see how the evening peak changes.',
    ],
  },
  settlements: {
    looking:
      'What a market participant\'s daily bill from the RTO looks like. Every market activity turns into a line item, either a charge (they pay) or a credit (they get paid). This statement is a made-up example.',
    checks: [
      'Do the energy lines match what the participant scheduled and actually used or produced?',
      'Did the hedges (TCRs and ARRs) pay roughly what was expected?',
      'Are the uplift charges in a normal range? Anything that doesn\'t match the participant\'s own records gets disputed.',
    ],
    tryThis: [
      'Click each line to see how it\'s calculated.',
      'Compare the size of the Day-Ahead energy lines with the Real-Time deviation lines.',
    ],
  },
} satisfies Record<string, PageGuide>;

export type PageGuideKey = keyof typeof PAGE_GUIDES;
