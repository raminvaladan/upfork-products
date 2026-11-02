"use client"

import { AlertCircle, Check, CheckCircle2, Clock, Heart, Search, SearchX, Users } from "lucide-react"
import { useTranslations } from "next-intl"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DatePicker } from "@/components/ui/date-picker"
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Toggle } from "@/components/ui/toggle"
import { cn } from "@/lib/utils"

import { Block, Section } from "./primitives"

const STATES = [
  "default",
  "hover",
  "focus",
  "active",
  "selected",
  "disabled",
  "loading",
  "error",
  "empty",
  "success",
] as const
type State = (typeof STATES)[number]
type Tiles = Partial<Record<State, React.ReactNode>>

function StateGrid({ title, note, tiles }: { title: string; note?: string; tiles: Tiles }) {
  const t = useTranslations("designSystem.states")
  const shown = STATES.filter((state) => tiles[state] !== undefined)
  return (
    <Block title={title} note={note} className="border-t pt-8 first:border-t-0 first:pt-0">
      <ul className="grid grid-cols-1 gap-3 xs:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {shown.map((state) => (
          <li key={state} className="flex min-w-0 flex-col gap-2 rounded-xl border border-dashed p-3">
            <span className="type-overline text-muted-foreground">{t(`names.${state}`)}</span>
            <div className="flex min-h-14 flex-1 items-center">{tiles[state]}</div>
          </li>
        ))}
      </ul>
    </Block>
  )
}

function Ok({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1.5 flex items-center gap-1 type-caption text-success-text">
      <CheckCircle2 className="size-3.5" />
      {children}
    </p>
  )
}

function CardTile({
  className,
  force,
  disabled,
  children,
}: {
  className?: string
  force?: string
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <div
      tabIndex={force === "focus" ? 0 : undefined}
      data-force={force}
      aria-disabled={disabled || undefined}
      className={cn("w-full lift rounded-control border bg-card p-3 shadow-xs", disabled && "opacity-50", className)}
    >
      {children}
    </div>
  )
}

function SampleSelect({
  t,
  force,
  value,
  disabled,
  invalid,
  loading,
  empty,
}: {
  t: ReturnType<typeof useTranslations<"designSystem.states">>
  force?: string
  value?: string
  disabled?: boolean
  invalid?: boolean
  loading?: boolean
  empty?: boolean
}) {
  return (
    <Select
      defaultValue={value}
      disabled={disabled}
      items={{ kyoto: t("sample.kyoto"), isfahan: t("sample.isfahan"), cusco: t("sample.cusco") }}
    >
      <SelectTrigger
        data-force={force}
        aria-invalid={invalid || undefined}
        className="w-full"
        aria-label={t("sample.destination")}
      >
        <SelectValue placeholder={empty ? t("sample.noOptions") : t("sample.destination")} />
        {loading ? <Spinner /> : null}
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="kyoto">{t("sample.kyoto")}</SelectItem>
        <SelectItem value="isfahan">{t("sample.isfahan")}</SelectItem>
        <SelectItem value="cusco">{t("sample.cusco")}</SelectItem>
      </SelectContent>
    </Select>
  )
}

export function SectionStates() {
  const t = useTranslations("designSystem.states")
  const sections = useTranslations("designSystem.sections")
  const book = t("sample.book")
  const date = new Date(2026, 10, 18)

  const input = (props: React.ComponentProps<typeof Input>) => (
    <Input aria-label={t("sample.email")} placeholder={t("sample.emailPlaceholder")} {...props} />
  )

  return (
    <Section id="states" index={7} title={sections("states")} lede={t("lede")}>
      <p className="-mt-6 max-w-2xl type-body-sm text-muted-foreground">{t("how")}</p>

      <StateGrid
        title={t("rows.button")}
        tiles={{
          default: <Button>{book}</Button>,
          hover: <Button data-force="hover">{book}</Button>,
          focus: <Button data-force="focus">{book}</Button>,
          active: <Button data-force="active">{book}</Button>,
          selected: <Button aria-pressed>{book}</Button>,
          disabled: <Button disabled>{book}</Button>,
          loading: <Button loading>{book}</Button>,
          error: (
            <Button variant="destructive-soft">
              <AlertCircle data-icon="inline-start" />
              {t("sample.retry")}
            </Button>
          ),
          success: (
            <Button variant="success">
              <Check data-icon="inline-start" />
              {t("sample.booked")}
            </Button>
          ),
        }}
      />

      <Block title={t("rows.variants")} className="border-t pt-8">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
          <Button>{t("variants.primary")}</Button>
          <Button variant="accent">{t("variants.accent")}</Button>
          <Button variant="secondary">{t("variants.secondary")}</Button>
          <Button variant="outline">{t("variants.outline")}</Button>
          <Button variant="ghost">{t("variants.ghost")}</Button>
          <Button variant="destructive">{t("variants.destructive")}</Button>
          <Button variant="link">{t("variants.link")}</Button>
          <Button size="sm">{t("variants.small")}</Button>
          <Button size="lg">{t("variants.large")}</Button>
          <Button size="icon" aria-label={t("sample.search")}>
            <Search />
          </Button>
        </div>
      </Block>

      <StateGrid
        title={t("rows.iconButton")}
        tiles={{
          default: (
            <Button variant="outline" size="icon" aria-label={t("sample.save")}>
              <Heart />
            </Button>
          ),
          hover: (
            <Button variant="outline" size="icon" data-force="hover" aria-label={t("sample.save")}>
              <Heart />
            </Button>
          ),
          focus: (
            <Button variant="outline" size="icon" data-force="focus" aria-label={t("sample.save")}>
              <Heart />
            </Button>
          ),
          active: (
            <Button variant="outline" size="icon" data-force="active" aria-label={t("sample.save")}>
              <Heart />
            </Button>
          ),
          selected: (
            <Button variant="outline" size="icon" aria-pressed aria-label={t("sample.save")}>
              <Heart className="fill-current" />
            </Button>
          ),
          disabled: (
            <Button variant="outline" size="icon" disabled aria-label={t("sample.save")}>
              <Heart />
            </Button>
          ),
          loading: (
            <Button variant="outline" size="icon" loading aria-label={t("sample.save")}>
              <Heart />
            </Button>
          ),
        }}
      />

      <StateGrid
        title={t("rows.input")}
        tiles={{
          default: input({}),
          hover: input({ "data-force": "hover" } as React.ComponentProps<typeof Input>),
          focus: input({ "data-force": "focus" } as React.ComponentProps<typeof Input>),
          active: input({ defaultValue: t("sample.emailValue") }),
          selected: input({ defaultValue: t("sample.emailValue"), className: "border-primary bg-primary-soft" }),
          disabled: input({ disabled: true, defaultValue: t("sample.emailValue") }),
          loading: (
            <InputGroup>
              <InputGroupInput aria-label={t("sample.email")} defaultValue={t("sample.emailValue")} readOnly />
              <InputGroupAddon align="inline-end">
                <Spinner label={t("sample.checking")} />
              </InputGroupAddon>
            </InputGroup>
          ),
          error: (
            <Field data-invalid className="gap-1">
              {input({ "aria-invalid": true, defaultValue: t("sample.emailBad") })}
              <FieldError>{t("sample.emailError")}</FieldError>
            </Field>
          ),
          empty: input({ placeholder: t("sample.emptyHint") }),
          success: (
            <div className="w-full">
              <InputGroup>
                <InputGroupInput aria-label={t("sample.email")} defaultValue={t("sample.emailValue")} readOnly />
                <InputGroupAddon align="inline-end">
                  <CheckCircle2 className="text-success-text" />
                </InputGroupAddon>
              </InputGroup>
              <Ok>{t("sample.emailOk")}</Ok>
            </div>
          ),
        }}
      />

      <StateGrid
        title={t("rows.textarea")}
        tiles={{
          default: <Textarea aria-label={t("sample.notes")} placeholder={t("sample.notesPlaceholder")} />,
          focus: (
            <Textarea aria-label={t("sample.notes")} data-force="focus" placeholder={t("sample.notesPlaceholder")} />
          ),
          hover: (
            <Textarea aria-label={t("sample.notes")} data-force="hover" placeholder={t("sample.notesPlaceholder")} />
          ),
          active: <Textarea aria-label={t("sample.notes")} defaultValue={t("sample.notesValue")} />,
          disabled: <Textarea aria-label={t("sample.notes")} disabled placeholder={t("sample.notesPlaceholder")} />,
          error: <Textarea aria-label={t("sample.notes")} aria-invalid defaultValue={t("sample.notesBad")} />,
          empty: <Textarea aria-label={t("sample.notes")} placeholder={t("sample.emptyHint")} />,
          success: (
            <div className="w-full">
              <Textarea aria-label={t("sample.notes")} defaultValue={t("sample.notesValue")} />
              <Ok>{t("sample.notesOk")}</Ok>
            </div>
          ),
        }}
      />

      <StateGrid
        title={t("rows.select")}
        tiles={{
          default: <SampleSelect t={t} />,
          hover: <SampleSelect t={t} force="hover" />,
          focus: <SampleSelect t={t} force="focus" />,
          selected: <SampleSelect t={t} value="kyoto" />,
          disabled: <SampleSelect t={t} disabled />,
          loading: <SampleSelect t={t} loading />,
          error: <SampleSelect t={t} invalid />,
          empty: <SampleSelect t={t} empty disabled />,
          success: (
            <div className="w-full">
              <SampleSelect t={t} value="isfahan" />
              <Ok>{t("sample.selectOk")}</Ok>
            </div>
          ),
        }}
      />

      <StateGrid
        title={t("rows.date")}
        note={t("rows.dateNote")}
        tiles={{
          default: <DatePicker placeholder={t("sample.departure")} aria-label={t("sample.departure")} />,
          hover: (
            <DatePicker placeholder={t("sample.departure")} aria-label={t("sample.departure")} data-force="hover" />
          ),
          focus: (
            <DatePicker placeholder={t("sample.departure")} aria-label={t("sample.departure")} data-force="focus" />
          ),
          selected: <DatePicker placeholder={t("sample.departure")} aria-label={t("sample.departure")} value={date} />,
          disabled: <DatePicker placeholder={t("sample.departure")} aria-label={t("sample.departure")} disabled />,
          loading: <DatePicker placeholder={t("sample.departure")} aria-label={t("sample.departure")} loading />,
          error: <DatePicker placeholder={t("sample.departure")} aria-label={t("sample.departure")} invalid />,
          success: (
            <div className="w-full">
              <DatePicker placeholder={t("sample.departure")} aria-label={t("sample.departure")} value={date} />
              <Ok>{t("sample.dateOk")}</Ok>
            </div>
          ),
        }}
      />

      <StateGrid
        title={t("rows.checkbox")}
        tiles={{
          default: <Checkbox aria-label={t("sample.insurance")} />,
          hover: <Checkbox aria-label={t("sample.insurance")} data-force="hover" />,
          focus: <Checkbox aria-label={t("sample.insurance")} data-force="focus" />,
          active: <Checkbox aria-label={t("sample.insurance")} data-force="active" />,
          selected: (
            <div className="flex gap-3">
              <Checkbox aria-label={t("sample.insurance")} defaultChecked />
              <Checkbox aria-label={t("sample.partly")} indeterminate />
            </div>
          ),
          disabled: <Checkbox aria-label={t("sample.insurance")} disabled />,
          error: <Checkbox aria-label={t("sample.insurance")} aria-invalid />,
        }}
      />

      <StateGrid
        title={t("rows.radio")}
        tiles={{
          default: (
            <RadioGroup aria-label={t("sample.room")}>
              <RadioGroupItem value="a" aria-label={t("sample.room")} />
            </RadioGroup>
          ),
          hover: (
            <RadioGroup aria-label={t("sample.room")}>
              <RadioGroupItem value="a" aria-label={t("sample.room")} data-force="hover" />
            </RadioGroup>
          ),
          focus: (
            <RadioGroup aria-label={t("sample.room")}>
              <RadioGroupItem value="a" aria-label={t("sample.room")} data-force="focus" />
            </RadioGroup>
          ),
          active: (
            <RadioGroup aria-label={t("sample.room")}>
              <RadioGroupItem value="a" aria-label={t("sample.room")} data-force="active" />
            </RadioGroup>
          ),
          selected: (
            <RadioGroup aria-label={t("sample.room")} defaultValue="a">
              <RadioGroupItem value="a" aria-label={t("sample.room")} />
            </RadioGroup>
          ),
          disabled: (
            <RadioGroup aria-label={t("sample.room")} disabled>
              <RadioGroupItem value="a" aria-label={t("sample.room")} />
            </RadioGroup>
          ),
          error: (
            <RadioGroup aria-label={t("sample.room")}>
              <RadioGroupItem value="a" aria-label={t("sample.room")} aria-invalid />
            </RadioGroup>
          ),
        }}
      />

      <StateGrid
        title={t("rows.switch")}
        tiles={{
          default: <Switch aria-label={t("sample.alerts")} />,
          hover: <Switch aria-label={t("sample.alerts")} data-force="hover" />,
          focus: <Switch aria-label={t("sample.alerts")} data-force="focus" />,
          active: <Switch aria-label={t("sample.alerts")} data-force="active" />,
          selected: <Switch aria-label={t("sample.alerts")} defaultChecked />,
          disabled: <Switch aria-label={t("sample.alerts")} disabled defaultChecked />,
          loading: (
            <div className="flex items-center gap-2">
              <Switch aria-label={t("sample.alerts")} defaultChecked disabled />
              <Spinner label={t("sample.saving")} />
            </div>
          ),
          error: <Switch aria-label={t("sample.alerts")} aria-invalid />,
        }}
      />

      <StateGrid
        title={t("rows.slider")}
        tiles={{
          default: <Slider aria-label={t("sample.budget")} defaultValue={[40]} />,
          hover: <Slider aria-label={t("sample.budget")} defaultValue={[40]} thumbForce="hover" />,
          focus: <Slider aria-label={t("sample.budget")} defaultValue={[40]} thumbForce="focus" />,
          active: <Slider aria-label={t("sample.budget")} defaultValue={[40]} thumbForce="active" />,
          selected: (
            <Slider
              aria-label={t("sample.budget")}
              thumbLabels={[t("sample.budgetFrom"), t("sample.budgetTo")]}
              defaultValue={[25, 70]}
            />
          ),
          disabled: <Slider aria-label={t("sample.budget")} defaultValue={[40]} disabled />,
        }}
      />

      <StateGrid
        title={t("rows.chip")}
        tiles={{
          default: <Toggle variant="outline">{t("sample.smallGroups")}</Toggle>,
          hover: (
            <Toggle variant="outline" data-force="hover">
              {t("sample.smallGroups")}
            </Toggle>
          ),
          focus: (
            <Toggle variant="outline" data-force="focus">
              {t("sample.smallGroups")}
            </Toggle>
          ),
          active: (
            <Toggle variant="outline" data-force="active">
              {t("sample.smallGroups")}
            </Toggle>
          ),
          selected: (
            <Toggle variant="outline" defaultPressed>
              {t("sample.smallGroups")}
            </Toggle>
          ),
          disabled: (
            <Toggle variant="outline" disabled>
              {t("sample.smallGroups")}
            </Toggle>
          ),
        }}
      />

      <StateGrid
        title={t("rows.tabs")}
        tiles={{
          default: (
            <Tabs defaultValue="b">
              <TabsList>
                <TabsTrigger value="a">{t("sample.itinerary")}</TabsTrigger>
                <TabsTrigger value="b">{t("sample.stays")}</TabsTrigger>
              </TabsList>
            </Tabs>
          ),
          hover: (
            <Tabs defaultValue="b">
              <TabsList>
                <TabsTrigger value="a" data-force="hover">
                  {t("sample.itinerary")}
                </TabsTrigger>
                <TabsTrigger value="b">{t("sample.stays")}</TabsTrigger>
              </TabsList>
            </Tabs>
          ),
          focus: (
            <Tabs defaultValue="b">
              <TabsList>
                <TabsTrigger value="a" data-force="focus">
                  {t("sample.itinerary")}
                </TabsTrigger>
                <TabsTrigger value="b">{t("sample.stays")}</TabsTrigger>
              </TabsList>
            </Tabs>
          ),
          active: (
            <Tabs defaultValue="b">
              <TabsList>
                <TabsTrigger value="a" data-force="active">
                  {t("sample.itinerary")}
                </TabsTrigger>
                <TabsTrigger value="b">{t("sample.stays")}</TabsTrigger>
              </TabsList>
            </Tabs>
          ),
          selected: (
            <Tabs defaultValue="a">
              <TabsList>
                <TabsTrigger value="a">{t("sample.itinerary")}</TabsTrigger>
                <TabsTrigger value="b">{t("sample.stays")}</TabsTrigger>
              </TabsList>
            </Tabs>
          ),
          disabled: (
            <Tabs defaultValue="b">
              <TabsList>
                <TabsTrigger value="a" disabled>
                  {t("sample.itinerary")}
                </TabsTrigger>
                <TabsTrigger value="b">{t("sample.stays")}</TabsTrigger>
              </TabsList>
            </Tabs>
          ),
        }}
      />

      <StateGrid
        title={t("rows.card")}
        note={t("rows.cardNote")}
        tiles={{
          default: <CardTile>{t("sample.tour")}</CardTile>,
          hover: <CardTile force="hover">{t("sample.tour")}</CardTile>,
          focus: <CardTile force="focus">{t("sample.tour")}</CardTile>,
          active: <CardTile force="active">{t("sample.tour")}</CardTile>,
          selected: (
            <CardTile className="border-primary bg-primary-soft text-primary-soft-foreground">
              {t("sample.tour")}
            </CardTile>
          ),
          disabled: <CardTile disabled>{t("sample.tour")}</CardTile>,
          loading: (
            <div className="grid w-full gap-2 rounded-control border p-3">
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ),
          error: (
            <CardTile className="flex items-center gap-2 border-destructive/40 bg-destructive-soft text-destructive-text">
              <AlertCircle className="size-4 shrink-0" />
              {t("sample.cardError")}
            </CardTile>
          ),
          empty: (
            <CardTile className="flex items-center gap-2 border-dashed bg-transparent text-muted-foreground shadow-none">
              <SearchX className="size-4 shrink-0" />
              {t("sample.cardEmpty")}
            </CardTile>
          ),
          success: (
            <CardTile className="flex items-center gap-2 border-success/40 bg-success-soft text-success-text">
              <CheckCircle2 className="size-4 shrink-0" />
              {t("sample.cardSuccess")}
            </CardTile>
          ),
        }}
      />

      <Block title={t("rows.badges")} note={t("rows.badgesNote")} className="border-t pt-8">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-4">
          <Badge>{t("badges.confirmed")}</Badge>
          <Badge variant="soft">{t("badges.signature")}</Badge>
          <Badge variant="accent">{t("badges.bestSeller")}</Badge>
          <Badge variant="accent-soft">{t("badges.fewLeft")}</Badge>
          <Badge variant="highlight">{t("badges.discount")}</Badge>
          <Badge variant="highlight-soft">{t("badges.lastMinute")}</Badge>
          <Badge variant="lapis">{t("badges.visaFree")}</Badge>
          <Badge variant="success">
            <CheckCircle2 data-icon="inline-start" />
            {t("badges.paid")}
          </Badge>
          <Badge variant="warning">
            <Clock data-icon="inline-start" />
            {t("badges.pending")}
          </Badge>
          <Badge variant="destructive">{t("badges.cancelled")}</Badge>
          <Badge variant="info">{t("badges.draft")}</Badge>
          <Badge variant="secondary">
            <Users data-icon="inline-start" />
            {t("badges.group")}
          </Badge>
          <Badge variant="outline">{t("badges.private")}</Badge>
        </div>
      </Block>

      <Block title={t("rows.form")} note={t("rows.formNote")} className="border-t pt-8">
        <div className="grid max-w-xl gap-5 rounded-card border bg-card p-6">
          <Field>
            <FieldLabel htmlFor="ds-name">{t("sample.fullName")}</FieldLabel>
            <Input id="ds-name" placeholder={t("sample.namePlaceholder")} />
            <FieldDescription>{t("sample.nameHint")}</FieldDescription>
          </Field>
          <Field data-invalid>
            <FieldLabel htmlFor="ds-email">{t("sample.email")}</FieldLabel>
            <Input id="ds-email" aria-invalid aria-describedby="ds-email-error" defaultValue={t("sample.emailBad")} />
            <FieldError id="ds-email-error">{t("sample.emailError")}</FieldError>
          </Field>
          <Button className="justify-self-start">{t("sample.continue")}</Button>
        </div>
      </Block>
    </Section>
  )
}
