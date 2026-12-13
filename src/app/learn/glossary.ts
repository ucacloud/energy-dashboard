/**
 * Glossary used by Learn mode (tooltips + side panel).
 *
 * `ref` names the SPP governing document an analyst would check.
 * Section-level citations get added as each page's content is built out.
 */
export interface GlossaryEntry {
  term: string;
  name: string;
  short: string;
  body: string[];
  analyst: string;
  ref: string;
}

export const GLOSSARY = {
  LMP: {
    term: 'LMP',
    name: 'Locational Marginal Price',
    short: 'The cost to serve one more MWh of load at a specific pricing node.',
    body: [
      'An LMP is the price of energy at a specific location (a pricing node or settlement location) for a specific market interval, in $/MWh.',
      'SPP builds every LMP from three parts: LMP = MEC + MCC + MLC. The energy part is the same everywhere in the footprint; the congestion and loss parts are what make prices differ by location.',
    ],
    analyst:
      'Breaking an LMP into its components tells you why a node is expensive: system-wide supply and demand, a binding transmission constraint, or losses.',
    ref: 'SPP Market Protocols (Integrated Marketplace): LMP calculation',
  },
  MEC: {
    term: 'MEC',
    name: 'Marginal Energy Component',
    short: 'The system-wide energy price. Identical at every node in an interval.',
    body: [
      'The MEC is the marginal cost of energy at the system reference, before congestion and losses.',
      'Because it is the same at every node for a given interval, differences between two LMPs in the same interval always come from MCC and MLC.',
    ],
    analyst: 'Track MEC to see the overall price level driven by load, wind output and fuel prices.',
    ref: 'SPP Market Protocols (Integrated Marketplace): LMP calculation',
  },
  MCC: {
    term: 'MCC',
    name: 'Marginal Congestion Component',
    short: 'The part of the LMP caused by binding transmission constraints. Can be negative.',
    body: [
      'When a transmission constraint binds, the market has to redispatch generation around it. The MCC reflects the cost of that constraint at each node, weighted by the node\'s shift factor to the constraint.',
      'Nodes on the "export" side of a constraint often see negative MCC, while nodes on the "import" side see positive MCC.',
    ],
    analyst:
      'MCC drives most of the price separation across SPP, and it is the component that TCRs hedge.',
    ref: 'SPP Market Protocols (Integrated Marketplace): LMP calculation; transmission constraint management',
  },
  MLC: {
    term: 'MLC',
    name: 'Marginal Loss Component',
    short: 'The part of the LMP that reflects marginal transmission losses to reach the node.',
    body: [
      'Moving power over transmission lines loses some of it as heat. The MLC prices the marginal losses of serving load at a node relative to the reference.',
      'MLC is usually a small share of the LMP, but it can be noticeable at nodes far from generation.',
    ],
    analyst: 'A persistent MLC difference between two nodes hints at their electrical distance from supply.',
    ref: 'SPP Market Protocols (Integrated Marketplace): LMP calculation',
  },
  DA: {
    term: 'DA',
    name: 'Day-Ahead Market',
    short: 'Clears hourly, financially binding schedules the day before the operating day.',
    body: [
      'Market participants submit offers and bids the day before. SPP clears the Day-Ahead Market with security-constrained unit commitment and economic dispatch, producing hourly LMPs and cleared schedules.',
      'Day-Ahead results are financially binding: any difference from what happens in real time settles at real-time prices.',
    ],
    analyst: 'The DA vs RT spread is a core metric. It shows how well the day-ahead forecast matched real conditions.',
    ref: 'SPP Market Protocols (Integrated Marketplace): Day-Ahead Market',
  },
  RT: {
    term: 'RT',
    name: 'Real-Time Balancing Market (RTBM)',
    short: 'Balances supply and demand every 5 minutes. Deviations from Day-Ahead settle here.',
    body: [
      'The Real-Time Balancing Market dispatches resources every five minutes to match actual load, producing 5-minute LMPs.',
      'Quantities that differ from Day-Ahead schedules settle at real-time prices, so RT volatility directly affects participants\' settlements.',
    ],
    analyst: 'Price spikes, ramps and wind forecast errors show up first in RT prices.',
    ref: 'SPP Market Protocols (Integrated Marketplace): Real-Time Balancing Market',
  },
  TCR: {
    term: 'TCR',
    name: 'Transmission Congestion Right',
    short: 'A financial right that pays the Day-Ahead MCC difference between a source and a sink.',
    body: [
      'A TCR pays (or charges) its holder the difference in Day-Ahead congestion components between its sink and its source, times the MW amount.',
      'TCRs let participants hedge congestion costs. They are obtained through SPP\'s Auction Revenue Rights (ARR) allocation and TCR auctions.',
    ],
    analyst: 'Valuing TCRs means forecasting which constraints will bind, so it ties congestion analysis directly to money.',
    ref: 'SPP Market Protocols (Integrated Marketplace): TCR and ARR markets',
  },
  SETTLEMENT: {
    term: 'Settlement',
    name: 'Market Settlement',
    short: 'Turns market results into charges and credits on participant statements.',
    body: [
      'After each operating day, SPP calculates charges and credits for every market participant from Day-Ahead and Real-Time results, then publishes settlement statements on a set schedule with later resettlements.',
      'Each line item is a charge type, such as Day-Ahead energy, Real-Time energy deviations or congestion.',
    ],
    analyst: 'Settlement analysts validate statements against their own shadow settlement and file disputes when they differ.',
    ref: 'SPP Market Protocols (Integrated Marketplace): Settlements',
  },
} satisfies Record<string, GlossaryEntry>;

export type GlossaryKey = keyof typeof GLOSSARY;
