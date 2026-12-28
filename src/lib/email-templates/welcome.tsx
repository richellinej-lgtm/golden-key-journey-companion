import * as React from 'react'
import { Action, BRAND, BrandLayout, Note, Paragraph, greeting } from './layout'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
}

const WelcomeEmail = ({ name }: Props) => (
  <BrandLayout preview="Welcome to Golden Key Privé" heading="Welcome to Golden Key Privé">
    <Paragraph>{greeting(name)}</Paragraph>
    <Paragraph>
      Your private portal is ready. It is where Golden Key Concierge keeps your journeys, reservations and travel documents, and where you can ask for experiences from our Signature Collections.
    </Paragraph>
    <Paragraph>Your concierge is one message away whenever you need anything arranged.</Paragraph>
    <Action href={BRAND.portal} label="Enter your portal" />
    <Note>A journey appears in your portal once your concierge has published it and your deposit has been verified.</Note>
  </BrandLayout>
)

export const template = {
  component: WelcomeEmail,
  subject: 'Welcome to Golden Key Privé',
  displayName: 'Welcome',
  previewData: { name: 'Amelia Sample' },
} satisfies TemplateEntry
