"use client"

import {
  AlertCircle,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  Info,
  LifeBuoy,
  Map,
  MoreHorizontal,
  RefreshCw,
  Search,
  SearchX,
  Settings,
  TriangleAlert,
  WifiOff,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { TravelIcon } from "@/components/icons/travel"
import { ChevronNext } from "@/components/icons/directional"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button, buttonVariants } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Kbd } from "@/components/ui/kbd"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Progress } from "@/components/ui/progress"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Link } from "@/lib/i18n/navigation"

import { Block, Ltr, Section } from "./primitives"

function FeedbackPanels() {
  const t = useTranslations("designSystem.overlays")
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-4">
      <li className="flex">
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyMedia>
              <TravelIcon name="suitcase" className="size-12 text-primary-text" />
            </EmptyMedia>
            <EmptyTitle className="type-h4">{t("panels.emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("panels.emptyBody")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => toast.info(t("toast.infoTitle"))}>{t("panels.emptyAction")}</Button>
          </EmptyContent>
        </Empty>
      </li>
      <li className="flex">
        <Empty className="border bg-card">
          <EmptyHeader>
            <EmptyMedia>
              <SearchX className="size-12 text-muted-foreground" strokeWidth={1.4} />
            </EmptyMedia>
            <EmptyTitle className="type-h4">{t("panels.noResultsTitle")}</EmptyTitle>
            <EmptyDescription>{t("panels.noResultsBody")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => toast.info(t("toast.filtersCleared"))}>
              {t("panels.noResultsAction")}
            </Button>
          </EmptyContent>
        </Empty>
      </li>
      <li className="flex">
        <Empty className="border border-destructive/30 bg-destructive-soft">
          <EmptyHeader>
            <EmptyMedia>
              <WifiOff className="size-12 text-destructive-text" strokeWidth={1.4} />
            </EmptyMedia>
            <EmptyTitle className="type-h4">{t("panels.errorTitle")}</EmptyTitle>
            <EmptyDescription className="text-foreground">{t("panels.errorBody")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => toast.success(t("toast.reconnected"))}>
              <RefreshCw data-icon="inline-start" />
              {t("panels.errorAction")}
            </Button>
          </EmptyContent>
        </Empty>
      </li>
      <li className="flex">
        <Empty className="border border-success/30 bg-success-soft">
          <EmptyHeader>
            <EmptyMedia>
              <CheckCircle2 className="size-12 text-success-text" strokeWidth={1.4} />
            </EmptyMedia>
            <EmptyTitle className="type-h4">{t("panels.successTitle")}</EmptyTitle>
            <EmptyDescription className="text-foreground">{t("panels.successBody")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => toast.success(t("toast.voucher"))}>
              {t("panels.successAction")}
            </Button>
          </EmptyContent>
        </Empty>
      </li>
    </ul>
  )
}

function DestinationCombobox() {
  const t = useTranslations("designSystem.overlays")
  const items = [
    t("combo.kyoto"),
    t("combo.isfahan"),
    t("combo.shiraz"),
    t("combo.cusco"),
    t("combo.marrakech"),
    t("combo.reykjavik"),
  ]
  return (
    <Combobox items={items}>
      <ComboboxInput placeholder={t("combo.placeholder")} aria-label={t("combo.label")} showClear />
      <ComboboxContent>
        <ComboboxEmpty>{t("combo.empty")}</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

/**
 * The palette opens in a dialog, never inline on a long page: cmdk scrolls its selected item into view on mount, and
 * that moves the window too (docs/LESSONS.md P1).
 */
function CommandSample() {
  const t = useTranslations("designSystem.overlays")
  const [open, setOpen] = useState(false)
  const pick = (label: string) => {
    setOpen(false)
    toast(label)
  }
  return (
    <>
      <Button
        variant="outline"
        className="w-full justify-between font-normal text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-2">
          <Search />
          {t("command.placeholder")}
        </span>
        <Kbd>
          <Ltr>{"Ctrl K"}</Ltr>
        </Kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t("command.title")}
        description={t("command.description")}
      >
        <Command>
          <CommandInput placeholder={t("command.placeholder")} />
          <CommandList>
            <CommandEmpty>{t("command.empty")}</CommandEmpty>
            <CommandGroup heading={t("command.group")}>
              <CommandItem onSelect={() => pick(t("command.tours"))}>
                <Map />
                {t("command.tours")}
                <CommandShortcut>
                  <Ltr>{"T"}</Ltr>
                </CommandShortcut>
              </CommandItem>
              <CommandItem onSelect={() => pick(t("command.dates"))}>
                <CalendarDays />
                {t("command.dates")}
                <CommandShortcut>
                  <Ltr>{"D"}</Ltr>
                </CommandShortcut>
              </CommandItem>
              <CommandItem onSelect={() => pick(t("command.help"))}>
                <LifeBuoy />
                {t("command.help")}
                <CommandShortcut>
                  <Ltr>{"?"}</Ltr>
                </CommandShortcut>
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}

export function SectionOverlays() {
  const t = useTranslations("designSystem.overlays")
  const sections = useTranslations("designSystem.sections")
  const [flexible, setFlexible] = useState(true)

  return (
    <Section id="overlays" index={8} title={sections("overlays")} lede={t("lede")}>
      <Block title={t("layersTitle")} note={t("layersNote")}>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-5">
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>{t("dialog.open")}</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="type-h3">{t("dialog.title")}</DialogTitle>
                <DialogDescription>{t("dialog.body")}</DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>{t("cancel")}</DialogClose>
                <DialogClose render={<Button />} onClick={() => toast.success(t("toast.saved"))}>
                  {t("dialog.confirm")}
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <AlertDialog>
            <AlertDialogTrigger render={<Button variant="destructive-soft" />}>{t("alert.open")}</AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("alert.title")}</AlertDialogTitle>
                <AlertDialogDescription>{t("alert.body")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("alert.keep")}</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => toast.error(t("toast.cancelled"))}>
                  {t("alert.confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Sheet>
            <SheetTrigger render={<Button variant="outline" />}>{t("sheet.start")}</SheetTrigger>
            <SheetContent side="start">
              <SheetHeader>
                <SheetTitle className="type-h3">{t("sheet.startTitle")}</SheetTitle>
                <SheetDescription>{t("sheet.startBody")}</SheetDescription>
              </SheetHeader>
            </SheetContent>
          </Sheet>

          <Sheet>
            <SheetTrigger render={<Button variant="outline" />}>{t("sheet.end")}</SheetTrigger>
            <SheetContent side="end">
              <SheetHeader>
                <SheetTitle className="type-h3">{t("sheet.endTitle")}</SheetTitle>
                <SheetDescription>{t("sheet.endBody")}</SheetDescription>
              </SheetHeader>
              <SheetFooter>
                <Button onClick={() => toast.success(t("toast.saved"))}>{t("sheet.apply")}</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>

          <Drawer>
            <DrawerTrigger render={<Button variant="outline" />}>{t("drawer.open")}</DrawerTrigger>
            <DrawerContent>
              <div className="mx-auto w-full max-w-md">
                <DrawerHeader>
                  <DrawerTitle className="type-h3">{t("drawer.title")}</DrawerTitle>
                  <DrawerDescription>{t("drawer.body")}</DrawerDescription>
                </DrawerHeader>
                <DrawerFooter>
                  <DrawerClose render={<Button />}>{t("drawer.action")}</DrawerClose>
                </DrawerFooter>
              </div>
            </DrawerContent>
          </Drawer>

          <Popover>
            <PopoverTrigger render={<Button variant="outline" />}>{t("popover.open")}</PopoverTrigger>
            <PopoverContent>
              <PopoverHeader>
                <PopoverTitle>{t("popover.title")}</PopoverTitle>
                <PopoverDescription>{t("popover.body")}</PopoverDescription>
              </PopoverHeader>
            </PopoverContent>
          </Popover>

          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" />}>
              {t("menu.open")}
              <MoreHorizontal data-icon="inline-end" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t("menu.label")}</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => toast(t("menu.view"))}>
                  <Map />
                  {t("menu.view")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => toast(t("menu.settings"))}>
                  <Settings />
                  {t("menu.settings")}
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={flexible} onCheckedChange={setFlexible}>
                {t("menu.flexible")}
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => toast.error(t("toast.cancelled"))}>
                {t("menu.cancel")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger render={<Button variant="outline" size="icon" aria-label={t("tooltip.label")} />}>
              <Info />
            </TooltipTrigger>
            <TooltipContent>{t("tooltip.body")}</TooltipContent>
          </Tooltip>

          <HoverCard>
            <HoverCardTrigger render={<Link href="/design-system" className={buttonVariants({ variant: "link" })} />}>
              {t("hover.trigger")}
            </HoverCardTrigger>
            <HoverCardContent className="w-72">
              <div className="flex gap-3">
                <Avatar>
                  <AvatarFallback>{t("hover.initial")}</AvatarFallback>
                </Avatar>
                <div className="grid gap-1">
                  <p className="type-h6">{t("hover.name")}</p>
                  <p className="type-caption text-muted-foreground">{t("hover.body")}</p>
                </div>
              </div>
            </HoverCardContent>
          </HoverCard>
        </div>
      </Block>

      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("toastTitle")} note={t("toastNote")}>
          <div className="flex flex-1 flex-wrap content-start gap-3 rounded-xl border bg-card p-5">
            <Button
              variant="outline"
              onClick={() => toast.success(t("toast.successTitle"), { description: t("toast.successBody") })}
            >
              <CheckCircle2 data-icon="inline-start" className="text-success-text" />
              {t("toast.success")}
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.info(t("toast.infoTitle"), { description: t("toast.infoBody") })}
            >
              <Info data-icon="inline-start" className="text-info-text" />
              {t("toast.info")}
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.warning(t("toast.warningTitle"), { description: t("toast.warningBody") })}
            >
              <TriangleAlert data-icon="inline-start" className="text-warning-text" />
              {t("toast.warning")}
            </Button>
            <Button
              variant="outline"
              onClick={() => toast.error(t("toast.errorTitle"), { description: t("toast.errorBody") })}
            >
              <AlertCircle data-icon="inline-start" className="text-destructive-text" />
              {t("toast.error")}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast.promise(new Promise((resolve) => setTimeout(resolve, 1600)), {
                  loading: t("toast.loadingTitle"),
                  success: t("toast.successTitle"),
                  error: t("toast.errorTitle"),
                })
              }
            >
              <RefreshCw data-icon="inline-start" />
              {t("toast.loading")}
            </Button>
          </div>
        </Block>
        <Block title={t("searchTitle")} note={t("searchNote")}>
          <div className="grid gap-4">
            <DestinationCombobox />
            <CommandSample />
          </div>
        </Block>
      </div>

      <Block title={t("navTitle")} note={t("navNote")}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border bg-card p-5">
            <NavigationMenu>
              <NavigationMenuList>
                <NavigationMenuItem>
                  <NavigationMenuTrigger>{t("nav.tours")}</NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul className="grid w-56 gap-1">
                      {(["byRegion", "byStyle", "signature"] as const).map((key) => (
                        <li key={key}>
                          <NavigationMenuLink render={<Link href="/design-system" />}>
                            {t(`nav.${key}`)}
                          </NavigationMenuLink>
                        </li>
                      ))}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
                <NavigationMenuItem>
                  <NavigationMenuLink render={<Link href="/design-system" />}>{t("nav.journal")}</NavigationMenuLink>
                </NavigationMenuItem>
              </NavigationMenuList>
            </NavigationMenu>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <Collapsible>
              <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>
                {t("nav.collapsibleTitle")}
              </CollapsibleTrigger>
              <CollapsibleContent>
                <p className="mt-2 px-3 type-body-sm text-muted-foreground">{t("nav.collapsibleBody")}</p>
              </CollapsibleContent>
            </Collapsible>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <ScrollArea className="h-28" tabIndex={0} role="group" aria-label={t("nav.days")}>
              <ol className="grid gap-2 pe-4">
                {(["dayOne", "dayTwo", "dayThree", "dayFour", "dayFive"] as const).map((key, index, all) => (
                  <li key={key} className="grid gap-2">
                    <span className="type-body-sm">{t(`nav.${key}`)}</span>
                    {index < all.length - 1 ? <Separator /> : null}
                  </li>
                ))}
              </ol>
            </ScrollArea>
          </div>
        </div>
      </Block>

      <Block title={t("panelsTitle")} note={t("panelsNote")}>
        <FeedbackPanels />
      </Block>

      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("alertsTitle")}>
          <div className="grid gap-3">
            <Alert className="border-info/30 bg-info-soft text-foreground">
              <Info className="text-info-text" />
              <AlertTitle>{t("alerts.infoTitle")}</AlertTitle>
              <AlertDescription className="text-foreground">{t("alerts.infoBody")}</AlertDescription>
            </Alert>
            <Alert className="border-warning/30 bg-warning-soft text-foreground">
              <TriangleAlert className="text-warning-text" />
              <AlertTitle>{t("alerts.warningTitle")}</AlertTitle>
              <AlertDescription className="text-foreground">{t("alerts.warningBody")}</AlertDescription>
            </Alert>
            <Alert className="border-destructive/30 bg-destructive-soft text-foreground">
              <AlertCircle className="text-destructive-text" />
              <AlertTitle>{t("alerts.errorTitle")}</AlertTitle>
              <AlertDescription className="text-foreground">{t("alerts.errorBody")}</AlertDescription>
            </Alert>
          </div>
        </Block>
        <Block title={t("loadingTitle")} note={t("loadingNote")}>
          <div className="grid gap-5 rounded-xl border bg-card p-5">
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-control" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-4/5" />
              </div>
            </div>
            <div className="grid gap-2">
              <p className="type-caption text-muted-foreground">{t("progressLabel")}</p>
              <Progress value={64} aria-label={t("progressLabel")} />
            </div>
          </div>
        </Block>
      </div>

      <div className="grid grid-cols-1 gap-x-8 gap-y-12 lg:grid-cols-2">
        <Block title={t("structureTitle")}>
          <div className="grid gap-4 rounded-xl border bg-card p-5">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/" />}>{t("crumbs.home")}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator>
                  <ChevronNext />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href="/design-system" />}>{t("crumbs.japan")}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator>
                  <ChevronNext />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbPage>{t("crumbs.kyoto")}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <Accordion defaultValue={["included"]}>
              <AccordionItem value="included">
                <AccordionTrigger>{t("accordion.oneTitle")}</AccordionTrigger>
                <AccordionContent>{t("accordion.oneBody")}</AccordionContent>
              </AccordionItem>
              <AccordionItem value="visa">
                <AccordionTrigger>{t("accordion.twoTitle")}</AccordionTrigger>
                <AccordionContent>{t("accordion.twoBody")}</AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </Block>
        <Block title={t("detailsTitle")} note={t("detailsNote")}>
          <div className="grid gap-4 rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Kbd>
                <Ltr>{"Ctrl"}</Ltr>
              </Kbd>
              <Kbd>
                <Ltr>{"K"}</Ltr>
              </Kbd>
              <span className="type-caption text-muted-foreground">{t("details.kbd")}</span>
            </div>
            <div className="grid gap-2">
              <p className="type-caption text-muted-foreground">{t("details.otp")}</p>
              <div dir="ltr" className="w-fit">
                <InputOTP maxLength={6} defaultValue="4072" aria-label={t("details.otp")}>
                  <InputOTPGroup>
                    {[0, 1, 2, 3, 4, 5].map((slot) => (
                      <InputOTPSlot key={slot} index={slot} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => toast(t("details.sorted"))}>
                <ArrowUpDown data-icon="inline-start" />
                {t("details.sort")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => toast(t("details.searching"))}>
                <Search data-icon="inline-start" />
                {t("details.search")}
              </Button>
            </div>
          </div>
        </Block>
      </div>
    </Section>
  )
}
