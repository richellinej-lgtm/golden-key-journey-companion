import * as React from 'react'
import { Action, BRAND, BrandLayout, Details, Note, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  journey?: string
  dates?: string
  journeyUrl?: string
}

const ItineraryUpdateEmail = ({ name, journey, dates, journeyUrl }: Props) => (
  <BrandLayout preview="Your itinerary has been updated" heading="Your itinerary has been updated">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>Your concierge has updated the itinerary for your journey. The latest confirmed details are in your private portal.</Paragraph>
    <Details rows={[['Journey', journey], ['Dates', dates]]} />
    <Action href={journeyUrl || BRAND.portal} label="View your itinerary" />
    <Note>For your privacy, the details are shown only in the portal after you sign in. If you have a question about a change, reply to this email or message your concierge.</Note>
  </BrandLayout>
)

export const template = {
  component: ItineraryUpdateEmail,
  subject: 'Your itinerary has been updated — Golden Key Privé',
  displayName: 'Itinerary update',
  previewData: {
    name: 'Amelia Sample',
    journey: 'The Golden Escape — Sample Journey',
    dates: '14 – 21 February 2027',
    journeyUrl: 'https://goldenkeyjourney.com/trips',
  },
} satisfies TemplateEntry
