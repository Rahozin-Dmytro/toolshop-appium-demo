/** `+02:00` → 120; the offset of the device clock from UTC, as UiAutomator2 `mobile: getDeviceTime` formats it. */
function offsetMinutes(offset: string): number {
  const match = /^([+-])(\d{2}):(\d{2})$/.exec(offset);
  if (!match) throw new Error(`Unexpected UTC offset from the device: "${offset}"`);
  const [, sign, hours, minutes] = match;
  return (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes));
}

/**
 * The API keeps times in UTC without a zone (`2026-12-14 17:07:55`). Returns that moment as the device's clock reads
 * it, in the same `YYYY-MM-DD HH:mm:ss` form. A device that runs in UTC reads both the same, so a check that compares
 * them would prove nothing: this throws there (the AVD runs Europe/Bucharest; an emulator takes `-timezone <zone>`).
 */
export async function toDeviceTime(utc: string): Promise<string> {
  const offset = offsetMinutes(
    await driver.execute<string, [{ format: string }]>('mobile: getDeviceTime', { format: 'Z' }),
  );
  if (offset === 0) {
    throw new Error(
      'The device runs in UTC: its local time equals UTC, so a time zone check cannot fail here',
    );
  }
  const moment = Date.parse(`${utc.replace(' ', 'T')}Z`);
  if (Number.isNaN(moment)) throw new Error(`Not a "YYYY-MM-DD HH:mm:ss" time: "${utc}"`);
  return new Date(moment + offset * 60_000).toISOString().replace('T', ' ').slice(0, 19);
}
