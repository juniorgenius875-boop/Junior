// UI-only formatting. Civil dates are deliberately not converted to UTC instants.
export const pad = n => String(n).padStart(2, "0");
export const dateString = (y,m,d) => `${y}-${pad(m+1)}-${pad(d)}`;
export function splitValue(type, value) {
  if (type === "time") return {date:"", time:value || ""};
  if (type === "datetime-local") { const [date,time] = (value || "").split("T"); return {date:date || "",time:time || ""}; }
  return {date:value || "",time:""};
}
export function formatFieldValue(type, value) {
  if (!value) return "";
  const {date,time} = splitValue(type,value);
  const d = date ? new Date(`${date.length===7 ? date+"-01" : date}T00:00:00Z`) : null;
  const dateLabel = d && !Number.isNaN(d.getTime()) ? new Intl.DateTimeFormat("en-GB", {day:type==="month"?undefined:"numeric",month:type==="month"?"long":"short",year:"numeric",timeZone:"UTC"}).format(d) : "";
  const [h,m] = time.split(":").map(Number);
  const timeLabel = time && Number.isFinite(h) && Number.isFinite(m) ? `${pad(h%12 || 12)}:${pad(m)} ${h>=12?"PM":"AM"}` : "";
  return [dateLabel,timeLabel].filter(Boolean).join(", ");
}
export function formatCivilDate(value) { return formatFieldValue("date",value) || "—"; }
export function formatTime(value) { return formatFieldValue("time",value) || "—"; }
export function formatTimestampDate(value, timeZone) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",...(timeZone ? {timeZone}: {})}).format(date);
}
