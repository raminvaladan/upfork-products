"use client"

import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Bold, Heading2, Italic, List, ListOrdered, Quote, Redo2, Undo2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, type RefObject } from "react"

import { cn } from "@/lib/utils"

/** Tiptap behind the rich-text field: loaded on intent, the field's own chunk. */
export function RichTextEditor({ id, value, onChange, placeholder, dir, seedRef, label }: { id: string; value: string; onChange: (html: string) => void; placeholder: string; dir: "ltr" | "rtl"; seedRef: RefObject<string>; label: string }) {
  const t = useTranslations("admin.form.rich")
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: false })],
    content: value || "",
    immediatelyRender: false,
    editorProps: {
      attributes: { id, class: "kit-rich kit-rich-editor", dir, role: "textbox", "aria-multiline": "true", "aria-label": label, "data-placeholder": placeholder },
    },
    onUpdate: ({ editor: current }) => onChange(current.isEmpty ? "" : current.getHTML()),
  })
  // What was typed while the editor was on its way goes in first, then focus stays where the person was.
  useEffect(() => {
    if (!editor) return
    const text = seedRef.current
    seedRef.current = ""
    editor.chain().focus("end").insertContent(text).run()
  }, [editor, seedRef])
  const tools = [
    { id: "bold", Icon: Bold, active: editor?.isActive("bold"), run: () => editor?.chain().focus().toggleBold().run() },
    { id: "italic", Icon: Italic, active: editor?.isActive("italic"), run: () => editor?.chain().focus().toggleItalic().run() },
    { id: "heading", Icon: Heading2, active: editor?.isActive("heading", { level: 2 }), run: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
    { id: "bullets", Icon: List, active: editor?.isActive("bulletList"), run: () => editor?.chain().focus().toggleBulletList().run() },
    { id: "numbers", Icon: ListOrdered, active: editor?.isActive("orderedList"), run: () => editor?.chain().focus().toggleOrderedList().run() },
    { id: "quote", Icon: Quote, active: editor?.isActive("blockquote"), run: () => editor?.chain().focus().toggleBlockquote().run() },
    { id: "undo", Icon: Undo2, active: false, run: () => editor?.chain().focus().undo().run() },
    { id: "redo", Icon: Redo2, active: false, run: () => editor?.chain().focus().redo().run() },
  ] as const
  return (
    <div className="kit-rich-wrap" data-rich-ready={editor ? "" : undefined}>
      <div role="toolbar" aria-label={t("toolbar")} aria-controls={id} className="kit-rich-tools">
        {tools.map((tool) => (
          <button key={tool.id} type="button" className={cn("kit-rich-tool", tool.active && "is-active")} aria-pressed={tool.id === "undo" || tool.id === "redo" ? undefined : Boolean(tool.active)} aria-label={t(tool.id)} onClick={tool.run} disabled={!editor} data-rich-tool={tool.id}>
            <tool.Icon aria-hidden="true" className="size-4" />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
