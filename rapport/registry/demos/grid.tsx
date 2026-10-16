// @upfork layout=full-page background=plain
"use client"

import { useEffect, useState } from "react"
import { Toaster } from "sonner"
import { Contacts } from "../components/contacts/contacts"

// The same book as cards, with Grace Hall open. Toasts (favourite, spam, delete… with Undo) need one sonner <Toaster /> in your app.
export default function RapportGrid() {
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
			<Contacts syncUrl={false} defaultView="grid" defaultContactId="grace-hall" />
			<Toaster position="bottom-right" closeButton theme={dark ? "dark" : "light"} />
		</div>
	)
}
