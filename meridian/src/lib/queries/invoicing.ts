"use client"

import { invoiceView, invoicesSummary, recurringSummary, remindersDueToday } from "@/lib/data/selectors"
import { getTeam } from "@/lib/data/workspace"
import { useEntityQuery } from "@/lib/queries/client"

/** Invoicing (§12.17–§12.21) and the workspace team (§12.1 Team & access). */

export function useInvoices() {
  return useEntityQuery("invoices", [], (data) => ({
    ...invoicesSummary(data),
    clientsById: new Map(data.clients.map((client) => [client.id, client])),
  }))
}

/** One invoice by its number (#5099) in the selected entity, with its client and reminders. */
export function useInvoice(number: number) {
  return useEntityQuery("invoice", [number], (data) => {
    const invoice = data.invoices.find((candidate) => candidate.number === number)
    if (!invoice) return null
    return {
      ...invoiceView(invoice, data.today),
      client: data.clients.find((client) => client.id === invoice.clientId)!,
      reminders: data.reminders.filter((reminder) => reminder.invoiceId === invoice.id),
    }
  })
}

export const useClients = () => useEntityQuery("clients", [], (data) => data.clients)

export function useRecurringInvoices() {
  return useEntityQuery("recurring", [], (data) => ({ schedules: data.recurring, summary: recurringSummary(data) }))
}

export function useReminders() {
  return useEntityQuery("reminders", [], (data) => ({ reminders: data.reminders, dueToday: remindersDueToday(data) }))
}

/**
 * The workspace team is shared by all entities; the key still carries the entity, which costs nothing. A copy, so an
 * invite (which adds to the shared list in place) reaches the table as new data.
 */
export const useTeam = () => useEntityQuery("team", [], (data) => [...getTeam(data.now)])
