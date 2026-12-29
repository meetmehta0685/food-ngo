const TIME_ZONE = "Asia/Kolkata"

const dateTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: TIME_ZONE,
})

const time = new Intl.DateTimeFormat("en-IN", {
  timeStyle: "medium",
  timeZone: TIME_ZONE,
})

export const formatDateTime = (value: Date) => dateTime.format(value)

export const formatTime = (value: Date) => time.format(value)
