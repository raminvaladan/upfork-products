/**
 * The data layer, as a real backend would expose it. Every function is async and returns the typed mock data from
 * lib/marketly/data/mock.ts; swap the bodies for fetches (Binance, CoinGecko, Finnhub …) and no component changes.
 */
import type {
  Broker, CalendarEvent, CountryInflation, Idea, IpoEvent, MarketCategoryData, MarketSummaryData, NewsItem, Plan, Symbol,
} from "@/lib/marketly/data/types";
import { marketSummary, ipos, ideas, news, usStocks, crypto, futures, forex, economy, brokers, plans, search } from "@/lib/marketly/data/mock";

export type NewsCategory = keyof typeof news;
export type MarketId = "us-stocks" | "crypto" | "futures" | "forex";

const marketFiles: Record<MarketId, unknown> = { "us-stocks": usStocks, crypto, futures, forex };
const marketNews: Record<MarketId, NewsCategory> = { "us-stocks": "stocks", crypto: "crypto", futures: "futures", forex: "forex" };

export async function getMarketSummary(): Promise<MarketSummaryData> {
  return marketSummary as MarketSummaryData;
}

export async function getFeaturedIpos(): Promise<IpoEvent[]> {
  return ipos as IpoEvent[];
}

export async function getCommunityIdeas(): Promise<{ editorsPicks: Idea[]; popular: Idea[] }> {
  return ideas.community as { editorsPicks: Idea[]; popular: Idea[] };
}

export async function getIndicators(): Promise<{ editorsPicks: Idea[]; popular: Idea[] }> {
  return ideas.indicators as { editorsPicks: Idea[]; popular: Idea[] };
}

export async function getNews(category: NewsCategory = "top"): Promise<NewsItem[]> {
  return news[category] as NewsItem[];
}

export async function getMarketCategory(id: MarketId): Promise<MarketCategoryData> {
  const data = marketFiles[id] as MarketCategoryData;
  return { ...data, news: news[marketNews[id]] as NewsItem[] };
}

export async function getAllMarketCategories(): Promise<MarketCategoryData[]> {
  return Promise.all((["us-stocks", "crypto", "futures", "forex"] as MarketId[]).map(getMarketCategory));
}

export async function getInflation(): Promise<CountryInflation[]> {
  return economy.inflation as CountryInflation[];
}

export async function getEconomicCalendar(): Promise<CalendarEvent[]> {
  return economy.calendar as CalendarEvent[];
}

export async function getBrokers(): Promise<Broker[]> {
  return brokers as Broker[];
}

export async function getPlans(): Promise<{ plans: Plan[]; comparison: { feature: string; values: string[] }[]; faq: { q: string; a: string }[] }> {
  return plans as { plans: Plan[]; comparison: { feature: string; values: string[] }[]; faq: { q: string; a: string }[] };
}

export async function getSearchData(): Promise<{ tabs: string[]; recent: Symbol[]; trending: Symbol[] }> {
  return search as { tabs: string[]; recent: Symbol[]; trending: Symbol[] };
}

/** Every idea on the site, for the Ideas page. */
export async function getAllIdeas(): Promise<Idea[]> {
  const categories = await getAllMarketCategories();
  const all = [
    ...ideas.community.editorsPicks, ...ideas.community.popular,
    ...ideas.indicators.editorsPicks, ...ideas.indicators.popular,
    ...categories.flatMap((c) => c.ideas),
  ] as Idea[];
  const seen = new Set<string>();
  return all.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}
