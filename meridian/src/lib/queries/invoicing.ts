"use client"

import { previousRange } from "@/lib/data/dates"
import { invoiceView, invoicesSummary, recurringBilled, recurringRun, recurringSummary, remindersDueToday } from "@/lib/data/selectors"
import { getTeam, type EntityData } from "@/lib/data/workspace"
import { useEntityQuery, usePeriodRange } from "@/lib/queries/client"

/** Invoicing (§12.17–§12.21) and the workspace team (§12.1 Team & access). */

/** Where client payments go and what an invoice prints under "Bill to": the entity's primary bank account. */
function payee(data: EntityData) {
  const account = data.accounts.find((candidate) => candidate.primary && candidate.group === "bank") ?? data.accounts.find((candidate) => candidate.group === "bank")
  return account ? { accountId: account.id, bank: account.institution, iban: account.iban ?? "", swift: account.swift ?? "", country: data.currency === "EUR" ? "Germany" : "United States" } : null
}

export function useInvoices() {
  return useEntityQuery("invoices", [], (data) => ({
    ...invoicesSummary(data),
    clientsById: new Map(data.clients.map((client) => [client.id, client])),
    /** Scheduled reminders per invoice id (the table's "Send reminder" skips invoices that already have one today). */
    reminderCount: data.reminders.reduce((counts, reminder) => counts.set(reminder.invoiceId, (counts.get(reminder.invoiceId) ?? 0) + 1), new Map<string, number>()),
  }))
}

/** One invoice by its number (#5099) in the selected entity, with its client, reminders and the payee's details. */
export function useInvoice(number: number) {
  return useEntityQuery("invoice", [number], (data) => {
    const invoice = data.invoices.find((candidate) => candidate.number === number)
    if (!invoice) return null
    const client = data.clients.find((candidate) => candidate.id === invoice.clientId)!
    const billed = data.invoices.filter((candidate) => candidate.clientId === client.id).map((candidate) => invoiceView(candidate, data.today))
    return {
      ...invoiceView(invoice, data.today),
      client,
      /** Lifetime billed to the client (sent invoices, not voided) and how many invoices. */
      lifetime: { total: billed.filter((view) => view.state !== "draft" && view.state !== "void").reduce((sum, view) => sum + view.total, 0), count: billed.length },
      reminders: data.reminders.filter((reminder) => reminder.invoiceId === invoice.id),
      payee: payee(data),
    }
  })
}

export const useClients = () => useEntityQuery("clients", [], (data) => data.clients)

/** What the invoice form needs: clients, the team (salespeople), the next number, the payee and existing invoices. */
export function useInvoiceSetup() {
  return useEntityQuery("invoice-setup", [], (data) => ({
    clients: data.clients,
    nextNumber: Math.max(...data.invoices.map((invoice) => invoice.number)) + 1,
    payee: payee(data),
    salespeople: getTeam(data.now).filter((member) => member.status === "active" && member.role !== "Viewer").map((member) => member.name),
    invoices: data.invoices,
  }))
}

/** Recurring schedules (§12.20) with their next run, and what they billed over the global period vs the same days before. */
export function useRecurringInvoices() {
  const range = usePeriodRange()
  return useEntityQuery("recurring", [range.from, range.to], (data) => ({
    schedules: data.recurring.map((schedule) => ({ schedule, run: recurringRun(schedule, data.today), client: data.clients.find((client) => client.id === schedule.clientId) })),
    summary: recurringSummary(data),
    billed: { current: recurringBilled(data, range), previous: recurringBilled(data, previousRange(range)) },
    clients: data.clients,
    invoices: data.invoices,
  }))
}

export function useReminders() {
  return useEntityQuery("reminders", [], (data) => {
    const invoices = new Map(data.invoices.map((invoice) => [invoice.id, invoice]))
    const clients = new Map(data.clients.map((client) => [client.id, client]))
    return {
      reminders: data.reminders.flatMap((reminder) => {
        const invoice = invoices.get(reminder.invoiceId)
        if (!invoice) return []
        return [{ reminder, invoice: invoiceView(invoice, data.today), client: clients.get(invoice.clientId) }]
      }),
      dueToday: remindersDueToday(data),
      rules: data.reminderRules,
      /** Invoices a reminder can be about: sent and still owed. */
      open: data.invoices.map((invoice) => invoiceView(invoice, data.today)).filter((view) => view.balance > 0 && view.state !== "draft" && view.state !== "void"),
      clientsById: clients,
    }
  })
}

/**
 * The workspace team is shared by all entities; the key still carries the entity, which costs nothing. A copy, so an
 * invite (which adds to the shared list in place) reaches the table as new data.
 */
export const useTeam = () => useEntityQuery("team", [], (data) => [...getTeam(data.now)])
