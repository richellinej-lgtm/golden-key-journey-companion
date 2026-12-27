import * as React from 'react'
import { Action, BrandLayout, Note, Paragraph } from './layout'

interface SignupEmailProps {
  siteName?: string
  siteUrl?: string
  recipient: string
  confirmationUrl: string
}

export const SignupEmail = ({ recipient, confirmationUrl }: SignupEmailProps) => (
  <BrandLayout preview="Confirm your email address for Golden Key Privé" heading="Confirm your email address">
    <Paragraph>Please confirm that {recipient} is the address you wish to use for Golden Key Privé.</Paragraph>
    <Action href={confirmationUrl} label="Confirm my email" />
    <Note>If you did not ask for this, you may ignore this email.</Note>
  </BrandLayout>
)

export default SignupEmail
