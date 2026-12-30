/** The text phones read from a Wi-Fi QR code to join a network. `\ ; , : "` are escaped with a backslash. */
export function wifiQrText({ ssid, security, password }: { ssid: string; security: string; password: string | null }): string {
  const escape = (s: string) => s.replace(/([\\;,:"])/g, "\\$1")
  return password
    ? `WIFI:T:${security};S:${escape(ssid)};P:${escape(password)};;`
    : `WIFI:T:nopass;S:${escape(ssid)};;`
}
