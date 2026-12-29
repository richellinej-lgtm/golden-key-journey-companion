import * as React from 'react'
import { Action, BRAND, BrandLayout, Concierge, Details, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'
import type { JourneyEmailProps } from './journey-seven-days'

const JourneyTomorrowEmail = ({ name, journey, destination, startDate, dates, conciergeName, whatsappUrl, whatsappLabel, journeyUrl }: JourneyEmailProps) => (
  <BrandLayout preview="Your journey begins tomorrow" heading="Your journey begins tomorrow">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>
      Tomorrow{journey ? `, ${journey} begins` : ' your journey begins'}. Everything is in place, and we are looking forward to looking after you.
    </Paragraph>
    <Details rows={[['Journey', journey], ['Destination', destination], ['Begins', startDate ?? dates]]} />
    <Paragraph>
      Your itinerary, reservations and travel documents are in your private portal, ready whenever you need them. Should your plans change on the way, a message to your concierge is all it takes.
    </Paragraph>
    <Action href={journeyUrl || BRAND.portal} label="Open your itinerary" />
    <Concierge name={conciergeName} whatsappUrl={whatsappUrl} whatsappLabel={whatsappLabel} />
  </BrandLayout>
)

export const template = {
  component: JourneyTomorrowEmail,
  subject: (data: Record<string, any>) => (data['journey'] ? `Tomorrow: ${data['journey']}` : 'Your journey begins tomorrow — Golden Key Privé'),
  displayName: 'Day before arrival',
  previewData: {
    name: 'Amelia Sample',
    journey: 'The Golden Escape — Sample Journey',
    destination: 'St. Maarten',
    dates: '14 – 21 February 2027',
    startDate: '14 February 2027',
    conciergeName: 'Richelline',
    journeyUrl: 'https://goldenkeyjourney.com/trips',
  },
} satisfies TemplateEntry
