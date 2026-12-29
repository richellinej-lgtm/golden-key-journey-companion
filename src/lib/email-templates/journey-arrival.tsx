import * as React from 'react'
import { Action, BRAND, BrandLayout, Concierge, Details, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'
import type { JourneyEmailProps } from './journey-seven-days'

const JourneyArrivalEmail = ({ name, journey, destination, dates, conciergeName, whatsappUrl, whatsappLabel, journeyUrl }: JourneyEmailProps) => (
  <BrandLayout preview="Welcome — your journey begins today" heading="Welcome — your journey begins today">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>
      Today{journey ? `, ${journey} begins` : ' your journey begins'}, and it is our pleasure to welcome you. From this moment, Golden Key Concierge is at your side for anything you may wish, large or small.
    </Paragraph>
    <Details rows={[['Journey', journey], ['Destination', destination], ['Dates', dates]]} />
    <Concierge name={conciergeName} whatsappUrl={whatsappUrl} whatsappLabel={whatsappLabel} />
    <Paragraph>Your itinerary and reservations are always at hand in your private portal.</Paragraph>
    <Action href={journeyUrl || BRAND.portal} label="Open your itinerary" />
  </BrandLayout>
)

export const template = {
  component: JourneyArrivalEmail,
  subject: (data: Record<string, any>) => (data['journey'] ? `Welcome — ${data['journey']} begins today` : 'Welcome — your journey begins today'),
  displayName: 'Arrival-day welcome',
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
