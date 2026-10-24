// @upfork layout=full-page background=plain
"use client"

import { useEffect, useState } from "react"
import { Toaster } from "sonner"
import { EventCalendar } from "../components/calendar/event-calendar"

// The month: continuous multi-day bars, chips with times, + N more, Sarah's calendar overlaid, the week's busiest days. Toasts (create, move, delete… with Undo) need one sonner <Toaster /> in your app.
export default function DaybookMonth() {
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
			<EventCalendar syncUrl={false} persist={false} defaultView="month" />
			<Toaster position="bottom-right" closeButton theme={dark ? "dark" : "light"} />
		</div>
	)
}
