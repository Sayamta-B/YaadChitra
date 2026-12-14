const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
})

export function formatEventDate(isoString: string): string {
  const date = new Date(isoString)
  return Number.isNaN(date.getTime())
    ? isoString
    : dateTimeFormatter.format(date)
}
