const MONTHS: Record<string, number> = {
  // Deutsch
  januar: 0,
  jänner: 0,
  februar: 1,
  märz: 2,
  maerz: 2,
  april: 3,
  mai: 4,
  juni: 5,
  juli: 6,
  august: 7,
  september: 8,
  oktober: 9,
  november: 10,
  dezember: 11,
  // Englisch
  january: 0,
  february: 1,
  march: 2,
  may: 4,
  june: 5,
  july: 6,
  october: 9,
  december: 11,
}

function monthIndex(name: string): number | undefined {
  const key = name.toLowerCase()
  if (key in MONTHS) return MONTHS[key]
  // Abkürzungen wie "Jan", "Sept", "Okt"
  if (key.length >= 3) {
    const hit = Object.keys(MONTHS).find((m) => m.startsWith(key))
    if (hit) return MONTHS[hit]
  }
  return undefined
}

function build(
  year: string,
  month: number | undefined,
  day: string,
  hour: string,
  minute: string,
  second: string | undefined,
  ampm: string | undefined,
): Date | undefined {
  if (month === undefined) return undefined
  let h = Number(hour)
  if (ampm) {
    const pm = ampm.toUpperCase() === 'PM'
    if (pm && h < 12) h += 12
    if (!pm && h === 12) h = 0
  }
  const date = new Date(Number(year), month, Number(day), h, Number(minute), Number(second ?? 0))
  return Number.isNaN(date.getTime()) ? undefined : date
}

const TIME = String.raw`(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([AaPp][Mm]))?`

// "Samstag, 14. Mai 2016 14:03:23" und "Mittwoch, 6. November 2019 um 10:12:33 Uhr"
const GERMAN = new RegExp(String.raw`(\d{1,2})\.\s*(\p{L}+)\.?\s+(\d{4})\s*(?:um\s+)?` + TIME, 'u')
// "Sunday, 2 February 2020 10:00:00"
const ENGLISH_DMY = new RegExp(String.raw`(\d{1,2})\s+(\p{L}+)\.?\s+(\d{4})\s+` + TIME, 'u')
// "Sunday, February 2, 2020 10:00:00 PM"
const ENGLISH_MDY = new RegExp(String.raw`(\p{L}+)\.?\s+(\d{1,2}),?\s+(\d{4})\s+` + TIME, 'u')

/** Liest das Datum aus dem Teil nach "Hinzugefügt am" bzw. "Added on". */
export function parseKindleDate(text: string): Date | undefined {
  let m = GERMAN.exec(text)
  if (m) return build(m[3]!, monthIndex(m[2]!), m[1]!, m[4]!, m[5]!, m[6], m[7])
  m = ENGLISH_DMY.exec(text)
  if (m) return build(m[3]!, monthIndex(m[2]!), m[1]!, m[4]!, m[5]!, m[6], m[7])
  m = ENGLISH_MDY.exec(text)
  if (m) return build(m[3]!, monthIndex(m[1]!), m[2]!, m[4]!, m[5]!, m[6], m[7])
  return undefined
}
