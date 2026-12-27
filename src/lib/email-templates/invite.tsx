import * as React from 'react'
import { Action, BrandLayout, Note, Paragraph } from './layout'

interface InviteEmailProps {
  siteName?: string
  siteUrl?: string
  confirmationUrl: string
}

export const InviteEmail = ({ confirmationUrl }: InviteEmailProps) => (
  <BrandLayout preview="Your private invitation to Golden Key Privé" heading="Your private invitation">
    <Paragraph>
      Golden Key Concierge has prepared your private client portal, Golden Key Privé. It is where your journeys, reservations and travel documents are kept for you.
    </Paragraph>
    <Paragraph>Accept your invitation to choose your password and enter the portal.</Paragraph>
    <Action href={confirmationUrl} label="Accept your invitation" />
    <Note>This invitation is personal to you. If you were not expecting it, you may ignore this email or write to your concierge.</Note>
  </BrandLayout>
)

export default InviteEmail
