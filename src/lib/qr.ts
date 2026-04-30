import QRCode from 'qrcode'

export async function qrSvg(text: string, size = 320): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    margin: 1,
    width: size,
    color: { dark: '#171717', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  })
}

export function menuUrlForToken(qrToken: string): string {
  const base = process.env.NEXT_PUBLIC_QR_BASE_URL ?? 'https://scaneat.ma/menu'
  return `${base}/${qrToken}`
}
