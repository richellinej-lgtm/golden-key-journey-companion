import * as React from 'react'
import { Action, BRAND, BrandLayout, Concierge, Details, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'

export interface JourneyEmailProps {
  name?: string
  journey?: string
  destination?: string
  dates?: string
  startDate?: string
  conciergeName?: string
  whatsappUrl?: string
  whatsappLabel?: string
  journeyUrl?: string
}

const JourneySevenDaysEmail = ({ name, journey, destination, dates, conciergeName, whatsappUrl, whatsappLabel, journeyUrl }: JourneyEmailProps) => (
  <BrandLayout preview="One week until your journey begins" heading="Your journey begins in one week">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>
      In seven days{journey ? `, ${journey} begins` : ' your journey begins'}. Every detail is being prepared with care, so that all you need to do is look forward to it.
    </Paragraph>
    <Details rows={[['Journey', journey], ['Destination', destination], ['Dates', dates]]} />
    <Paragraph>
      This is a good moment to look through your itinerary and travel documents in your private portal, and to tell us about anything you would still like arranged.
    </Paragraph>
    <Action href={journeyUrl || BRAND.portal} label="View your journey" />
    <Concierge name={conciergeName} whatsappUrl={whatsappUrl} whatsappLabel={whatsappLabel} />
  </BrandLayout>
)

export const template = {
  component: JourneySevenDaysEmail,
  subject: (data: Record<string, any>) => (data['journey'] ? `One week until ${data['journey']}` : 'Your journey begins in one week — Golden Key Privé'),
  displayName: 'Seven days before arrival',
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
