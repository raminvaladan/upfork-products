// @upfork layout=full-page background=plain
"use client"

import { Suspense, useEffect, useState } from "react"
import { Toaster } from "sonner"
import { ChatLayout } from "../components/chat/chat-layout"

// The workspace with the Product Team group open: list, conversation and group details. Toasts (pin, mute, clear… with Undo) need one sonner <Toaster /> in your app.
export default function ParleyChat() {
	const [dark, setDark] = useState(false)
	useEffect(() => {
		const el = document.documentElement
		const update = () => setDark(el.classList.contains("dark"))
		update()
		const observer = new MutationObserver(update)
		observer.observe(el, { attributes: true, attributeFilter: ["class"] })
		return () => observer.disconnect()
	}, [])
	return (
		<div className="h-dvh bg-background sm:p-4 lg:p-6">
			<Suspense>
				<ChatLayout defaultConversationId="product-team" />
			</Suspense>
			<Toaster position="bottom-right" closeButton theme={dark ? "dark" : "light"} />
		</div>
	)
}
