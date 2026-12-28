import * as React from 'react'
import { Action, BRAND, BrandLayout, Details, Note, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  journey?: string
  destination?: string
  dates?: string
  journeyUrl?: string
}

const AccessActivatedEmail = ({ name, journey, destination, dates, journeyUrl }: Props) => (
  <BrandLayout preview="Your journey is now open in Golden Key Privé" heading="Your journey is ready to view">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>Your journey is now open in your private portal. Your itinerary, reservations and travel documents are waiting for you there.</Paragraph>
    <Details rows={[['Journey', journey], ['Destination', destination], ['Dates', dates]]} />
    <Action href={journeyUrl || BRAND.portal} label="View your journey" />
    <Note>You will be asked to sign in. Details may still be refined by your concierge as your travel date approaches.</Note>
  </BrandLayout>
)

export const template = {
  component: AccessActivatedEmail,
  subject: 'Your journey is ready to view — Golden Key Privé',
  displayName: 'Journey access activated',
  previewData: {
    name: 'Amelia Sample',
    journey: 'The Golden Escape — Sample Journey',
    destination: 'St. Maarten',
    dates: '14 – 21 February 2027',
    journeyUrl: 'https://goldenkeyjourney.com/trips',
  },
} satisfies TemplateEntry
