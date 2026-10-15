"use client"

import * as React from "react"
import Image from "@tiptap/extension-image"
import { Placeholder } from "@tiptap/extensions"
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import {
  BoldIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  PaperclipIcon,
  UnderlineIcon,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { modKey } from "./keys"
import { EDITOR_CLASSES, Hint } from "./parts"

export interface RichTextHandle {
  focus: () => void
  clear: () => void
  setContent: (html: string) => void
  isEmpty: () => boolean
  getHTML: () => string
}

export interface RichTextProps {
  ref?: React.Ref<RichTextHandle>
  initialHTML?: string
  placeholder: string
  ariaLabel: string
  /** "full": B I U · lists · link, image. "mini": B I · link, attach. */
  toolbar: "full" | "mini"
  toolbarPosition: "top" | "bottom"
  /** Put beside a bottom toolbar (the reply box's switch and Send). */
  footer?: React.ReactNode
  onChange?: (html: string, empty: boolean) => void
  onAttach?: () => void
  /** ⌘↵ / Ctrl+↵ */
  onSubmit?: () => void
  onEscape?: () => void
  autoFocus?: boolean
  className?: string
  contentClassName?: string
}

/** Rich text for Compose and the reply box: TipTap with the toolbar wired to it. Loaded on demand (editor.tsx). */
export default function RichText({
  ref,
  initialHTML = "",
  placeholder,
  ariaLabel,
  toolbar,
  toolbarPosition,
  footer,
  onChange,
  onAttach,
  onSubmit,
  onEscape,
  autoFocus,
  className,
  contentClassName,
}: RichTextProps) {
  const callbacks = React.useRef({ onChange, onSubmit, onEscape })
  React.useEffect(() => {
    callbacks.current = { onChange, onSubmit, onEscape }
  })

  const editor = useEditor({
    // The mail renders on the client only, so the editor can exist from the first render and take focus at once.
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    autofocus: autoFocus ? "end" : false,
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        code: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Image.configure({ inline: false, allowBase64: false }),
      Placeholder.configure({ placeholder }),
    ],
    content: initialHTML,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": ariaLabel,
        class: "min-h-[inherit]",
      },
      handleKeyDown: (_view, event) => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          callbacks.current.onSubmit?.()
          return true
        }
        if (event.key === "Escape" && callbacks.current.onEscape) {
          callbacks.current.onEscape()
          return true
        }
        return false
      },
    },
    onUpdate: ({ editor }) => callbacks.current.onChange?.(editor.getHTML(), editor.isEmpty),
  })

  React.useImperativeHandle(
    ref,
    () => ({
      focus: () => editor?.commands.focus("end"),
      clear: () => editor?.commands.clearContent(true),
      setContent: (html: string) => editor?.commands.setContent(html, { emitUpdate: true }),
      isEmpty: () => editor?.isEmpty ?? true,
      getHTML: () => (editor && !editor.isEmpty ? editor.getHTML() : ""),
    }),
    [editor],
  )

  const bar = editor ? <Toolbar editor={editor} kind={toolbar} onAttach={onAttach} /> : <ToolbarPlaceholder kind={toolbar} />
  const content = (
    <EditorContent
      editor={editor}
      className={cn(EDITOR_CLASSES, "cursor-text", contentClassName)}
      onClick={() => editor?.commands.focus()}
    />
  )

  if (toolbarPosition === "top")
    return (
      <div className={cn("flex min-h-0 flex-col", className)}>
        {bar}
        {content}
      </div>
    )
  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      {content}
      <div className="flex items-center gap-1 pt-2">
        {bar}
        {footer}
      </div>
    </div>
  )
}

type Tool = { id: string; label: string; icon: LucideIcon; keys?: string; run: () => void; active?: boolean }

function Toolbar({ editor, kind, onAttach }: { editor: Editor; kind: "full" | "mini"; onAttach?: () => void }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      ordered: e.isActive("orderedList"),
      bullet: e.isActive("bulletList"),
      link: e.isActive("link"),
    }),
  })
  const [link, setLink] = React.useState({ open: false, href: "", id: 0 })
  const openLink = () =>
    setLink((l) => ({ open: true, href: (editor.getAttributes("link").href as string | undefined) ?? "", id: l.id + 1 }))
  const imageInput = React.useRef<HTMLInputElement>(null)
  const mod = modKey()
  const chain = () => editor.chain().focus()

  const tools: Record<string, Tool> = {
    bold: { id: "bold", label: "Bold", icon: BoldIcon, keys: `${mod} B`, active: state.bold, run: () => chain().toggleBold().run() },
    italic: {
      id: "italic",
      label: "Italic",
      icon: ItalicIcon,
      keys: `${mod} I`,
      active: state.italic,
      run: () => chain().toggleItalic().run(),
    },
    underline: {
      id: "underline",
      label: "Underline",
      icon: UnderlineIcon,
      keys: `${mod} U`,
      active: state.underline,
      run: () => chain().toggleUnderline().run(),
    },
    ordered: {
      id: "ordered",
      label: "Ordered list",
      icon: ListOrderedIcon,
      keys: `${mod} ⇧ 7`,
      active: state.ordered,
      run: () => chain().toggleOrderedList().run(),
    },
    bullet: {
      id: "bullet",
      label: "Bullet list",
      icon: ListIcon,
      keys: `${mod} ⇧ 8`,
      active: state.bullet,
      run: () => chain().toggleBulletList().run(),
    },
    link: { id: "link", label: "Link", icon: LinkIcon, keys: `${mod} K`, active: state.link, run: openLink },
    image: { id: "image", label: "Image", icon: ImageIcon, run: () => imageInput.current?.click() },
    attach: { id: "attach", label: "Attach files", icon: PaperclipIcon, run: () => onAttach?.() },
  }
  const groups =
    kind === "full"
      ? [
          ["bold", "italic", "underline"],
          ["ordered", "bullet"],
          ["link", "image"],
        ]
      : [["bold", "italic", "link"], ["attach"]]

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex items-center gap-0.5"
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
          e.preventDefault()
          openLink()
        }
      }}
    >
      {groups.map((group, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span aria-hidden className="mx-1 h-4 w-px bg-border" />}
          {group.map((id) => {
            const tool = tools[id]
            const button = <ToolButton key={id} tool={tool} toggle={id !== "image" && id !== "attach" && id !== "link"} />
            if (id !== "link") return button
            return (
              <LinkPopover
                key={id}
                editor={editor}
                open={link.open}
                initial={link.href}
                formKey={link.id}
                onOpenChange={(open) => setLink((l) => ({ ...l, open }))}
              >
                {button}
              </LinkPopover>
            )
          })}
        </React.Fragment>
      ))}
      <input
        ref={imageInput}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file)
            chain()
              .setImage({ src: URL.createObjectURL(file), alt: file.name })
              .run()
          e.target.value = ""
        }}
      />
    </div>
  )
}

function ToolButton({ tool, toggle }: { tool: Tool; toggle: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={tool.label}
          aria-pressed={toggle ? !!tool.active : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={tool.run}
          className={cn("size-8 text-muted-foreground hover:text-foreground", tool.active && "bg-accent text-foreground dark:bg-accent")}
        >
          <tool.icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">
        <Hint label={tool.label} keys={tool.keys} />
      </TooltipContent>
    </Tooltip>
  )
}

function ToolbarPlaceholder({ kind }: { kind: "full" | "mini" }) {
  const n = kind === "full" ? 7 : 4
  return (
    <div aria-hidden className="flex items-center gap-0.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="size-8" />
      ))}
    </div>
  )
}

function LinkPopover({
  editor,
  open,
  initial,
  formKey,
  onOpenChange,
  children,
}: {
  editor: Editor
  open: boolean
  initial: string
  formKey: number
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor asChild>
        <span className="inline-flex">{children}</span>
      </PopoverAnchor>
      <PopoverContent side="top" align="start" className="w-72 p-2" onOpenAutoFocus={(e) => e.preventDefault()}>
        <LinkForm key={formKey} editor={editor} initial={initial} onDone={() => onOpenChange(false)} />
      </PopoverContent>
    </Popover>
  )
}

/** Add, change or (emptied) remove the link under the cursor. */
function LinkForm({ editor, initial, onDone }: { editor: Editor; initial: string; onDone: () => void }) {
  const [href, setHref] = React.useState(initial)

  const apply = (event: React.FormEvent) => {
    event.preventDefault()
    const value = href.trim()
    if (!value) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run()
    } else {
      const url = /^(https?:|mailto:|tel:)/i.test(value)
        ? value
        : value.includes("@") && !value.includes("/")
          ? `mailto:${value}`
          : `https://${value}`
      if (editor.state.selection.empty && !editor.isActive("link")) {
        editor
          .chain()
          .focus()
          .insertContent({ type: "text", text: value, marks: [{ type: "link", attrs: { href: url } }] })
          .run()
      } else {
        editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run()
      }
    }
    onDone()
  }

  return (
    <form onSubmit={apply} className="flex items-center gap-2">
      <Input
        autoFocus
        value={href}
        onChange={(e) => setHref(e.target.value)}
        placeholder="Paste or type a link"
        aria-label="Link address"
        className="h-8"
      />
      <Button type="submit" size="sm">
        {initial && !href.trim() ? "Remove" : "Apply"}
      </Button>
    </form>
  )
}
