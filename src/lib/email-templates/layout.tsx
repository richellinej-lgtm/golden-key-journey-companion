import * as React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Img, Link, Preview, Section, Text } from '@react-email/components'

/** Shared Golden Key Privé presentation for every email. Brand values live here only. */
export const BRAND = {
  name: 'Golden Key Privé',
  by: 'by Golden Key Concierge',
  tagline: 'One Key. Endless Experiences.',
  portal: 'https://goldenkeyjourney.com',
  portalLabel: 'goldenkeyjourney.com',
  supportEmail: 'support@goldenkeysxm.com',
  whatsappLabel: '+1 (721) 584-0828',
  whatsappUrl: 'https://wa.me/17215840828',
  logo: 'https://goldenkeyjourney.com/brand/logo-600.jpg',
  // Official Golden Key Concierge Google Review link, supplied by the owner.
  reviewUrl: 'https://g.page/r/CWTCrkVchVFREBI/review',
} as const

const NAVY = '#010F2C'
const INK = '#16213F'
const GOLD = '#C9A14A'
const CHAMPAGNE = '#EFE3CB'
const IVORY = '#FBF8F1'
const MUTED = '#5C6379'
const SERIF = "'Cormorant Garamond', Georgia, 'Times New Roman', serif"
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif"

interface LayoutProps {
  preview: string
  heading: string
  children: React.ReactNode
}

export const BrandLayout = ({ preview, heading, children }: LayoutProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Img src={BRAND.logo} width="168" height="168" alt="Golden Key Concierge" style={logo} />
          <Text style={eyebrow}>GOLDEN KEY PRIVÉ</Text>
        </Section>
        <Section style={panel}>
          <Heading style={h1}>{heading}</Heading>
          <Hr style={rule} />
          {children}
        </Section>
        <Section style={footer}>
          <Text style={tagline}>{BRAND.tagline}</Text>
          <Text style={footerText}>
            <Link href={`mailto:${BRAND.supportEmail}`} style={footerLink}>{BRAND.supportEmail}</Link>
            <br />
            WhatsApp <Link href={BRAND.whatsappUrl} style={footerLink}>{BRAND.whatsappLabel}</Link>
            <br />
            <Link href={BRAND.portal} style={footerLink}>{BRAND.portalLabel}</Link>
          </Text>
          <Text style={footerSmall}>{BRAND.name} {BRAND.by}</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export const Paragraph = ({ children }: { children: React.ReactNode }) => <Text style={text}>{children}</Text>
export const Note = ({ children }: { children: React.ReactNode }) => <Text style={note}>{children}</Text>

/** Gold call-to-action plus the same link in plain text for mail apps that hide buttons. */
export const Action = ({ href, label }: { href: string; label: string }) => (
  <>
    <Section style={buttonWrap}>
      <Button href={href} style={button}>{label}</Button>
    </Section>
    <Text style={note}>
      If the button does not open, copy this link into your browser:
      <br />
      <Link href={href} style={plainLink}>{href}</Link>
    </Text>
  </>
)

/** Label and value rows for a payment, journey or request summary. Empty values are left out. */
export const Details = ({ rows }: { rows: Array<[string, string | undefined | null]> }) => {
  const shown = rows.filter((r): r is [string, string] => Boolean(r[1]))
  if (!shown.length) return null
  return (
    <Section style={details}>
      {shown.map(([label, value]) => (
        <Text key={label} style={detailRow}>
          <span style={detailLabel}>{label}</span>
          <br />
          {value}
        </Text>
      ))}
    </Section>
  )
}

/** How to reach the concierge of this journey; falls back to the official Golden Key Concierge contact. */
export const Concierge = ({ name, whatsappUrl, whatsappLabel }: { name?: string | undefined; whatsappUrl?: string | undefined; whatsappLabel?: string | undefined }) => (
  <Text style={text}>
    {name ? `Your concierge, ${name}, is` : 'Your concierge is'} one message away on WhatsApp:{' '}
    <Link href={whatsappUrl || BRAND.whatsappUrl} style={plainLink}>{whatsappLabel || BRAND.whatsappLabel}</Link>.
  </Text>
)

export const greeting = (name?: string) => (name ? `Dear ${name},` : 'Dear guest,')

export const Code = ({ children }: { children: React.ReactNode }) => <Text style={code}>{children}</Text>

const main = { backgroundColor: '#ffffff', fontFamily: SANS, margin: '0', padding: '24px 0' }
const container = { maxWidth: '560px', width: '100%', margin: '0 auto' }
const header = { backgroundColor: NAVY, padding: '20px 24px 22px', textAlign: 'center' as const }
const logo = { display: 'block', margin: '0 auto' }
const eyebrow = { color: GOLD, fontFamily: SANS, fontSize: '11px', letterSpacing: '4px', margin: '6px 0 0', textAlign: 'center' as const }
const panel = { backgroundColor: IVORY, border: `1px solid ${CHAMPAGNE}`, borderTop: 'none', padding: '36px 28px 28px' }
const h1 = { color: INK, fontFamily: SERIF, fontSize: '30px', fontWeight: 500, lineHeight: '1.2', margin: '0', textAlign: 'center' as const }
const rule = { borderColor: GOLD, borderTopWidth: '1px', margin: '20px auto 26px', width: '56px' }
const text = { color: INK, fontSize: '16px', lineHeight: '1.65', margin: '0 0 18px' }
const note = { color: MUTED, fontSize: '13px', lineHeight: '1.6', margin: '0 0 14px' }
const buttonWrap = { margin: '10px 0 26px', textAlign: 'center' as const }
const button = { backgroundColor: GOLD, borderRadius: '2px', color: NAVY, display: 'inline-block', fontFamily: SANS, fontSize: '14px', fontWeight: 600, letterSpacing: '1.5px', padding: '15px 30px', textDecoration: 'none', textTransform: 'uppercase' as const }
const plainLink = { color: INK, textDecoration: 'underline', wordBreak: 'break-all' as const }
const details = { backgroundColor: '#ffffff', border: `1px solid ${CHAMPAGNE}`, borderLeft: `3px solid ${GOLD}`, margin: '4px 0 24px', padding: '16px 18px 4px' }
const detailRow = { color: INK, fontSize: '16px', lineHeight: '1.5', margin: '0 0 12px' }
const detailLabel = { color: MUTED, fontSize: '11px', letterSpacing: '1.5px', textTransform: 'uppercase' as const }
const code = { backgroundColor: '#ffffff', border: `1px solid ${GOLD}`, color: INK, fontFamily: SERIF, fontSize: '34px', letterSpacing: '8px', margin: '6px 0 24px', padding: '16px 8px', textAlign: 'center' as const }
const footer = { backgroundColor: NAVY, padding: '26px 24px 24px', textAlign: 'center' as const }
const tagline = { color: GOLD, fontFamily: SERIF, fontSize: '19px', fontStyle: 'italic' as const, margin: '0 0 14px', textAlign: 'center' as const }
const footerText = { color: IVORY, fontSize: '13px', lineHeight: '1.9', margin: '0 0 14px', textAlign: 'center' as const }
const footerLink = { color: IVORY, textDecoration: 'underline' }
const footerSmall = { color: '#A9B0C4', fontSize: '11px', letterSpacing: '1px', margin: '0', textAlign: 'center' as const }
