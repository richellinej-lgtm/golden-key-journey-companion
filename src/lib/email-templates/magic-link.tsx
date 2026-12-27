import * as React from 'react'
import { Action, BrandLayout, Note, Paragraph } from './layout'

interface MagicLinkEmailProps {
  siteName?: string
  confirmationUrl: string
}

export const MagicLinkEmail = ({ confirmationUrl }: MagicLinkEmailProps) => (
  <BrandLayout preview="Your Golden Key Privé sign-in link" heading="Your sign-in link">
    <Paragraph>Use the button below to sign in to Golden Key Privé. The link can be used once and expires shortly.</Paragraph>
    <Action href={confirmationUrl} label="Sign in" />
    <Note>If you did not ask for this link, you may ignore this email.</Note>
  </BrandLayout>
)

export default MagicLinkEmail
