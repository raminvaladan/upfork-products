"use client"

import { keepPreviousData } from "@tanstack/react-query"

import { useApiMutation, useApiQuery } from "./hooks"
import { consoleApi, reportsApi, type DashboardPart, type Period } from "./operations"

/**
 * The console's reads (P7a). Each dashboard widget is its own query, so one can fail, empty or refresh without the others; a range change keeps
 * the last answer on screen until the new one arrives (`keepPreviousData`), so the cards never fall back to skeletons on a tab press.
 */

export const useDashboardPart = <K extends DashboardPart>(part: K, period: Period) =>
  useApiQuery(["reports", "part", part, period.from, period.to], () => reportsApi.part(part, period), { placeholderData: keepPreviousData })

export const useConsoleBadges = () => useApiQuery(["console", "badges"], () => consoleApi.badges())
export const useConsoleSearchIndex = (enabled: boolean) => useApiQuery(["console", "searchIndex"], () => consoleApi.searchIndex(), { enabled, staleTime: 60_000 })
export const useStaffInbox = (staffId: string, enabled = true) => useApiQuery(["console", "inbox", staffId], () => consoleApi.inbox(staffId), { enabled })
export const useBookingRows = () => useApiQuery(["console", "bookingRows"], () => consoleApi.bookingRows())

export const useApproveRefund = () => useApiMutation(({ refundId, staffId }: { refundId: string; staffId: string }) => consoleApi.approveRefund(refundId, staffId))
export const useMarkStaffRead = () => useApiMutation(({ staffId, ids }: { staffId: string; ids?: string[] }) => consoleApi.markRead(staffId, ids))
