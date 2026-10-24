"use client"

import * as React from "react"
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { BoldIcon, ItalicIcon, LinkIcon, ListIcon, ListOrderedIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { asHtml, proseClass } from "./rich-text"

/** The description field: bold, italic, links and lists (TipTap, loaded only when the full editor opens). */
export default function DescriptionEditor({ value, onChange, id }: { value: string; onChange: (html: string) => void; id?: string }) {
  const [linking, setLinking] = React.useState(false)
  const [href, setHref] = React.useState("")
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false,
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", protocols: ["mailto"] },
      }),
    ],
    content: asHtml(value),
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        "aria-label": "Description",
        "aria-multiline": "true",
        role: "textbox",
        class: cn(proseClass, "min-h-24 px-3 py-2 outline-none"),
      },
      handleKeyDown: (_view, e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
          e.preventDefault()
          openLink()
          return true
        }
        return false
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  })
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      link: editor?.isActive("link") ?? false,
      bullet: editor?.isActive("bulletList") ?? false,
      ordered: editor?.isActive("orderedList") ?? false,
      empty: editor ? editor.isEmpty : false,
    }),
  })

  function openLink() {
    setHref((editor?.getAttributes("link").href as string | undefined) ?? "")
    setLinking(true)
  }
  function applyLink() {
    const url = href.trim()
    const chain = editor?.chain().focus().extendMarkRange("link")
    if (!url) chain?.unsetLink().run()
    else chain?.setLink({ href: /^(https?:|mailto:)/i.test(url) ? url : `https://${url}` }).run()
    setLinking(false)
  }

  const tool = (label: string, active: boolean | undefined, onClick: () => void, Icon: typeof BoldIcon, kbd?: string) => (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={kbd ? `${label} (${kbd})` : label}
      title={kbd ? `${label} (${kbd})` : label}
      aria-pressed={!!active}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn("text-muted-foreground", active && "bg-accent text-foreground")}
    >
      <Icon />
    </Button>
  )

  return (
    <div className="rounded-lg border border-input bg-transparent transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
      <div role="toolbar" aria-label="Formatting" className="flex items-center gap-0.5 border-b px-1 py-1">
        {tool("Bold", state?.bold, () => editor?.chain().focus().toggleBold().run(), BoldIcon, "Ctrl+B")}
        {tool("Italic", state?.italic, () => editor?.chain().focus().toggleItalic().run(), ItalicIcon, "Ctrl+I")}
        {tool("Link", state?.link, openLink, LinkIcon, "Ctrl+K")}
        <span aria-hidden className="mx-1 h-4 w-px bg-border" />
        {tool("Bulleted list", state?.bullet, () => editor?.chain().focus().toggleBulletList().run(), ListIcon)}
        {tool("Numbered list", state?.ordered, () => editor?.chain().focus().toggleOrderedList().run(), ListOrderedIcon)}
      </div>
      {linking && (
        <div className="flex items-center gap-1.5 border-b px-2 py-1.5">
          <Input
            autoFocus
            value={href}
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                applyLink()
              }
              if (e.key === "Escape") {
                e.preventDefault()
                e.stopPropagation()
                setLinking(false)
                editor?.commands.focus()
              }
            }}
            placeholder="Paste or type a link"
            aria-label="Link address"
            className="h-7 text-[13px]"
          />
          <Button type="button" size="sm" onClick={applyLink}>
            Apply
          </Button>
          {state?.link && (
            <Button type="button" size="sm" variant="ghost" onClick={() => (setHref(""), editor?.chain().focus().unsetLink().run(), setLinking(false))}>
              Remove
            </Button>
          )}
        </div>
      )}
      <div className="relative">
        {state?.empty && <span className="pointer-events-none absolute top-2 left-3 text-[13px] text-muted-foreground">Add a description, notes or an agenda</span>}
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
