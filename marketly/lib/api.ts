/**
 * The data layer, as a real backend would expose it. Every function is async and returns the typed mock JSON from
 * `/data`; swap the bodies for fetches (Binance, CoinGecko, Finnhub …) and no component changes.
 */
import type {
  Broker, CalendarEvent, CountryInflation, Idea, IpoEvent, MarketCategoryData, MarketSummaryData, NewsItem, Plan, Symbol,
} from "@/data/types";
import marketSummary from "@/data/market-summary.json";
import ipos from "@/data/ipos.json";
import ideas from "@/data/ideas.json";
import news from "@/data/news.json";
import usStocks from "@/data/markets/us-stocks.json";
import crypto from "@/data/markets/crypto.json";
import futures from "@/data/markets/futures.json";
import forex from "@/data/markets/forex.json";
import economy from "@/data/economy.json";
import brokers from "@/data/brokers.json";
import plans from "@/data/plans.json";
import search from "@/data/search.json";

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
