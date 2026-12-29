import * as React from 'react'
import { Action, BRAND, BrandLayout, Details, Note, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'
import type { JourneyEmailProps } from './journey-seven-days'

const JourneyReviewEmail = ({ name, journey, destination, dates }: JourneyEmailProps) => (
  <BrandLayout preview="Thank you for travelling with Golden Key Concierge" heading="Thank you for travelling with us">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>
      It was a privilege to look after you{journey ? ` during ${journey}` : ''}. We hope you have returned with memories you will keep for a long time.
    </Paragraph>
    <Details rows={[['Journey', journey], ['Destination', destination], ['Dates', dates]]} />
    <Paragraph>
      Golden Key Concierge would love your feedback. If you have a moment, a few words on our Google profile would mean a great deal to our team and to the travellers who come after you.
    </Paragraph>
    <Action href={BRAND.reviewUrl} label="Post a review" />
    <Note>Leaving a review is entirely optional. The button opens Google, where Google's own terms and privacy policy apply; we do not send your details to Google.</Note>
    <Paragraph>Whenever you are ready for your next journey, your concierge is one message away.</Paragraph>
  </BrandLayout>
)

export const template = {
  component: JourneyReviewEmail,
  subject: 'Thank you for travelling with Golden Key Concierge',
  displayName: 'Post-departure review invitation',
  previewData: {
    name: 'Amelia Sample',
    journey: 'The Golden Escape — Sample Journey',
    destination: 'St. Maarten',
    dates: '14 – 21 February 2027',
  },
} satisfies TemplateEntry
