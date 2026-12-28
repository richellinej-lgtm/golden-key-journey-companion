import * as React from 'react'
import { BrandLayout, Details, Note, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  experience?: string
  preferredDate?: string
  guests?: string
  journey?: string
}

const RequestAcknowledgementEmail = ({ name, experience, preferredDate, guests, journey }: Props) => (
  <BrandLayout preview="We have received your experience request" heading="We have received your request">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>Thank you. Your request has reached Golden Key Concierge, and your concierge will be in touch personally with availability and pricing.</Paragraph>
    <Details rows={[['Experience', experience], ['Preferred date', preferredDate], ['Guests', guests], ['Journey', journey]]} />
    <Note>This message acknowledges your request. It is not a booking confirmation; nothing is reserved or charged until your concierge confirms it with you.</Note>
  </BrandLayout>
)

export const template = {
  component: RequestAcknowledgementEmail,
  subject: 'We have received your request — Golden Key Privé',
  displayName: 'Request acknowledgement',
  previewData: {
    name: 'Amelia Sample',
    experience: 'Private Sunset Catamaran Charter',
    preferredDate: '16 February 2027',
    guests: '4',
    journey: 'The Golden Escape — Sample Journey',
  },
} satisfies TemplateEntry
