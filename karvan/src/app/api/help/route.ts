import { contentApi } from "@/lib/api/operations"
import { blockWords } from "@/lib/reading-time"
import { foldText } from "@/lib/site/text-search"

/**
 * The help search's index: every article's title and summary in both languages, and its body folded to one searchable string. A static file, fetched the moment someone reaches for the box, so /help loads without it and with no book.
 * Both languages are in it because a Persian reader may type "visa" and an English one may paste «ویزا». A page shows its own language's words: the client takes them from here.
 */
export const dynamic = "force-static"
export const revalidate = 86_400

export async function GET() {
  const { articles } = await contentApi.help()
  return Response.json(
    articles.map((article) => ({
      slug: article.slug,
      category: article.category,
      title: article.title,
      summary: article.summary,
      text: foldText(article.blocks.map((block) => `${blockWords(block, "en")} ${blockWords(block, "fa")}`).join(" ")),
    })),
  )
}
